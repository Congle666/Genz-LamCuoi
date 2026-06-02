// Package ws — WebSocket hub đẩy thông báo realtime tới client theo user_id.
package ws

import (
	"net/http"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

const (
	writeWait  = 10 * time.Second
	pongWait   = 60 * time.Second
	pingPeriod = (pongWait * 9) / 10
	sendBuffer = 16
)

// Default — hub dùng chung toàn app (push từ handlers).
var Default = NewHub()

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	// Dev: cho mọi origin (vite proxy same-origin). Prod nên siết theo CORS.
	CheckOrigin: func(r *http.Request) bool { return true },
}

// Hub giữ các kết nối đang mở, nhóm theo user_id (1 user có thể mở nhiều tab).
type Hub struct {
	mu      sync.RWMutex
	clients map[uint]map[*Client]bool
}

func NewHub() *Hub {
	return &Hub{clients: make(map[uint]map[*Client]bool)}
}

func (h *Hub) add(c *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.clients[c.userID] == nil {
		h.clients[c.userID] = make(map[*Client]bool)
	}
	h.clients[c.userID][c] = true
}

func (h *Hub) remove(c *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if set := h.clients[c.userID]; set != nil {
		delete(set, c)
		if len(set) == 0 {
			delete(h.clients, c.userID)
		}
	}
}

// PushToUser gửi msg tới mọi kết nối của 1 user (non-blocking; bỏ nếu buffer đầy).
func (h *Hub) PushToUser(userID uint, msg []byte) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	for c := range h.clients[userID] {
		select {
		case c.send <- msg:
		default: // client chậm → bỏ message này, tránh chặn
		}
	}
}

func (h *Hub) PushToUsers(userIDs []uint, msg []byte) {
	for _, id := range userIDs {
		h.PushToUser(id, msg)
	}
}

// Broadcast gửi msg tới TẤT CẢ client đang kết nối (vd: dịch vụ thay đổi → mọi admin cập nhật).
func (h *Hub) Broadcast(msg []byte) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	for _, set := range h.clients {
		for c := range set {
			select {
			case c.send <- msg:
			default:
			}
		}
	}
}

// OnlineCount — số kết nối của 1 user (dùng cho test/health).
func (h *Hub) OnlineCount(userID uint) int {
	h.mu.RLock()
	defer h.mu.RUnlock()
	return len(h.clients[userID])
}

type Client struct {
	hub    *Hub
	conn   *websocket.Conn
	userID uint
	send   chan []byte
}

// ServeWS nâng cấp HTTP → WebSocket cho userID đã xác thực, đăng ký vào Default hub.
func ServeWS(w http.ResponseWriter, r *http.Request, userID uint) error {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		return err
	}
	c := &Client{hub: Default, conn: conn, userID: userID, send: make(chan []byte, sendBuffer)}
	Default.add(c)
	go c.writePump()
	go c.readPump()
	return nil
}

// readPump đọc (chủ yếu để bắt close/pong) và dọn dẹp khi đóng.
func (c *Client) readPump() {
	defer func() {
		c.hub.remove(c) // bỏ khỏi hub trước (giữ write lock) → không còn ai gửi vào send
		close(c.send)   // báo writePump thoát ngay (an toàn vì đã remove xong)
		_ = c.conn.Close()
	}()
	c.conn.SetReadLimit(512)
	_ = c.conn.SetReadDeadline(time.Now().Add(pongWait))
	c.conn.SetPongHandler(func(string) error {
		_ = c.conn.SetReadDeadline(time.Now().Add(pongWait))
		return nil
	})
	for {
		if _, _, err := c.conn.ReadMessage(); err != nil {
			break
		}
	}
}

// writePump gửi message trong hàng đợi + ping định kỳ giữ kết nối.
func (c *Client) writePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		_ = c.conn.Close()
	}()
	for {
		select {
		case msg, ok := <-c.send:
			_ = c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if !ok {
				_ = c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}
			if err := c.conn.WriteMessage(websocket.TextMessage, msg); err != nil {
				return
			}
		case <-ticker.C:
			_ = c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}
