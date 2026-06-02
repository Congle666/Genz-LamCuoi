package ws

import (
	"testing"

	"github.com/stretchr/testify/require"
)

// Test logic hub thuần (không cần kết nối thật) — deliver đúng user, multi-client, remove, user lạ.
func TestHubDeliverMultiAndRemove(t *testing.T) {
	h := NewHub()
	c1 := &Client{hub: h, userID: 1, send: make(chan []byte, 4)}
	c2 := &Client{hub: h, userID: 1, send: make(chan []byte, 4)} // user 1 mở 2 tab
	c3 := &Client{hub: h, userID: 2, send: make(chan []byte, 4)}
	h.add(c1)
	h.add(c2)
	h.add(c3)
	require.Equal(t, 2, h.OnlineCount(1))
	require.Equal(t, 1, h.OnlineCount(2))

	// Push tới user 1 → cả 2 tab nhận; user 2 KHÔNG nhận.
	h.PushToUser(1, []byte("hello"))
	require.Equal(t, "hello", string(<-c1.send))
	require.Equal(t, "hello", string(<-c2.send))
	select {
	case <-c3.send:
		t.Fatal("user 2 không được nhận tin của user 1")
	default:
	}

	// Remove 1 tab → tab còn lại vẫn nhận, tab đã remove thì không.
	h.remove(c1)
	require.Equal(t, 1, h.OnlineCount(1))
	h.PushToUser(1, []byte("again"))
	require.Equal(t, "again", string(<-c2.send))
	select {
	case <-c1.send:
		t.Fatal("client đã remove không được nhận")
	default:
	}

	// User không tồn tại → không panic.
	require.NotPanics(t, func() { h.PushToUser(999, []byte("x")) })

	// PushToUsers tới nhiều người.
	h.PushToUser(2, nil) // drain trước
	select {
	case <-c3.send:
	default:
	}
	h.PushToUsers([]uint{1, 2}, []byte("multi"))
	require.Equal(t, "multi", string(<-c2.send))
	require.Equal(t, "multi", string(<-c3.send))
}
