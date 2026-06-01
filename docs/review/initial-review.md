# Code Review — GenZ-LamCuoi Backend

**Ngày:** 2026-05-19  
**Reviewer:** code-review agent  
**Build:** `go build ./...` PASS | `go vet ./...` PASS  
**Tests:** 53 pass, coverage 70.1% (integration với MySQL thật)

---

## Scope

- Files reviewed: 26 files (~1 700 LOC)
- Review focus: toàn bộ codebase (full review theo yêu cầu)
- Updated plans: `plans/260519-genz-lamcuoi-backend/plan.md` — 6/6 phases đều được implement; không có task còn "Not started"

---

## Overall Assessment

Codebase sạch, có cấu trúc tốt, đúng tinh thần KISS/YAGNI/DRY cho đồ án học tập. Không có lỗi compile, không có vet warning. Các vấn đề bảo mật nghiêm trọng gần như được xử lý đúng (password không leak, authorization scoped). Tuy nhiên có **2 bug HIGH** ảnh hưởng đến tính đúng đắn và **4 vấn đề MEDIUM** cần chú ý trước khi demo/nộp.

---

## CRITICAL Issues

Không có lỗi CRITICAL thực sự. Các mục thường critical đã được xử lý:
- Password: `json:"-"` trên `User.Password` — không leak qua bất kỳ response nào.
- JWT: `ParseToken` kiểm tra `t.Method.(*jwt.SigningMethodHMAC)` — chặn alg confusion attack.
- Mass assignment: `UpdateProfile` dùng whitelist map tường minh — không cho escalate role/email.
- SQL injection: tất cả query đều dùng parameterized (`Where("x = ?", val)`) — LIKE cũng parameterized.
- Authorization: project/favorite/review đều scope theo `user_id` từ JWT claims.
- CORS: `*` chỉ là default, configurable qua `CORS_ALLOW_ORIGINS` env — xem ghi chú MEDIUM bên dưới.

---

## HIGH Priority Findings

### H1 — `handlers/service.go:120-132` — Update service trả về dữ liệu cũ (stale response)

**Vấn đề:** `h.DB.Model(&s).Updates(...)` cập nhật DB nhưng không reload `s` từ DB. Hàm trả về `utils.OK(c, s)` với struct `s` chứa giá trị **trước khi update** (GORM `Updates` không tự mutate receiver khi dùng `map[string]interface{}`).

```go
// service.go:120
if err := h.DB.Model(&s).Updates(map[string]interface{}{...}).Error; err != nil { ... }
utils.OK(c, s)  // BUG: s vẫn là giá trị cũ
```

**Fix:**
```go
if err := h.DB.First(&s, s.ID).Error; err != nil { ... }
utils.OK(c, s)
```
Tương tự tồn tại ở `handlers/project.go:118-128` — `Update` trả về `p` cũ sau `Updates(map...)`.

---

### H2 — `handlers/project.go:171-180` — Không validate `Quantity > 0` trước khi tính `TotalPrice`

**Vấn đề:** DTO `AddServiceToProjectRequest` có `binding:"required,gt=0,lte=1000"` cho `Quantity` — đây là đúng. Tuy nhiên nếu `Quantity = 0` lọt qua (ví dụ: client gửi `quantity: 0` với `Content-Type` lạ), `TotalPrice = 0 * price = 0` ghi vào DB mà không có lỗi. Thực tế validator chặn được — nhưng không có test case `quantity=0` để xác nhận 422.

**Risk:** Low nếu validator chạy đúng; HIGH nếu `ShouldBindJSON` bỏ qua vì client gửi string `"0"`.

**Fix:** Thêm test `TestProjects_AddService_ZeroQuantity_422`.

---

### H3 — `handlers/review.go:52-64` — Race condition trong upsert review

**Vấn đề:** `FirstOrCreate` rồi `Save` là 2 câu SQL riêng biệt. Trong môi trường concurrent (2 request cùng lúc từ cùng 1 user cho cùng 1 service), cả 2 đều `FirstOrCreate` thành công với cùng ID, sau đó đều `Save` — tuy nhiên do UNIQUE constraint `uniq_user_service` ở DB, `FirstOrCreate` đã đảm bảo chỉ 1 row tồn tại. Race condition thực tế **không gây data corruption** nhờ constraint, nhưng có thể gây 500 cho request thứ 2 thay vì 201.

**Severity thực tế:** MEDIUM cho học tập; HIGH nếu production.

**Fix cho production:** Dùng `ON DUPLICATE KEY UPDATE` native qua raw SQL hoặc transaction.

---

## MEDIUM Priority Findings

### M1 — `config/config.go:40` — `CORS_ALLOW_ORIGINS` mặc định `"*"` nguy hiểm khi deploy production

**Vấn đề:** Default `*` trong `getEnv("CORS_ALLOW_ORIGINS", "*")` nghĩa là nếu quên set env ở production, API sẽ cho phép mọi origin. Với `AllowCredentials: false` thì không đủ nguy hiểm để thành CRITICAL, nhưng vẫn là practice xấu.

**Fix:** Đổi default thành `""` và fail-fast nếu `APP_ENV == "production"` mà `CORS_ALLOW_ORIGINS == "*"`.

---

### M2 — `handlers/service.go:67-78` — `c.Param("id")` không validate là số nguyên

**Vấn đề:** `h.DB.First(&s, id)` với `id` là string từ URL path. GORM xử lý được khi `id = "abc"` (trả về 0 result → 404). Nhưng `id = "1 OR 1=1"` cũng không gây SQL injection vì GORM parameterize. Tuy nhiên GORM log sẽ in chuỗi lạ, và behavior có thể khác nhau giữa các driver version.

**Fix thống nhất:** Parse tất cả `:id` param bằng `strconv.ParseUint` (như `favorite.go` đã làm đúng) thay vì truyền raw string vào GORM.

```go
// Hiện tại (service.go, project.go):
h.DB.First(&s, c.Param("id"))

// Nên:
id, err := strconv.ParseUint(c.Param("id"), 10, 64)
if err != nil || id == 0 {
    utils.BadRequest(c, "invalid id")
    return
}
h.DB.First(&s, id)
```

Ảnh hưởng: `handlers/service.go` (Get, Update, Delete), `handlers/project.go` (Get, Update, Delete, AddService, RemoveService).

---

### M3 — `utils/response.go:44-46` — `NoContent` trả HTTP 200 thay vì 204

**Vấn đề:** Hàm `NoContent` gọi `c.JSON(200, ...)` nhưng 204 No Content theo đúng RFC không có body. Hiện tại hàm này không được gọi ở đâu trong codebase (không có route nào dùng 204), nhưng nếu thêm sau sẽ gây nhầm lẫn.

```go
// utils/response.go:44
func NoContent(c *gin.Context) {
    c.JSON(200, Envelope{...})  // Sai: nên là c.Status(204) không có body
}
```

---

### M4 — `handlers/user.go:42-49` — `Updates` với map có thể bỏ qua zero-value fields

**Vấn đề:** `Updates(map[string]interface{}{"name": req.Name, "phone": req.Phone, "address": req.Address})` — khi user muốn xóa phone (gửi `phone: ""`), GORM **bỏ qua** empty string trong map update. Field `phone` sẽ không được clear.

**Fix:**
```go
// Dùng Select để force update kể cả zero value:
h.DB.Model(&models.User{}).Where("id = ?", uid).
    Select("name", "phone", "address").
    Updates(models.User{Name: req.Name, Phone: req.Phone, Address: req.Address})
```

---

### M5 — `internal/config/database.go:37` — Log in thông tin kết nối DB (DBUser, host, port, DBName)

**Vấn đề:** `log.Printf("[db] connected to %s@%s:%s/%s", cfg.DBUser, cfg.DBHost, cfg.DBPort, cfg.DBName)` — lộ username và DB topology ra log. Trong production môi trường tập trung log (Datadog, ELK...) đây là thông tin nhạy cảm.

**Fix:** Chỉ log `DBName` hoặc mask username: `[db] connected, db=%s`.

---

### M6 — `tests/setup_test.go:94-97` — `resetDB` dùng string concatenation cho table name

**Vấn đề:**
```go
testDB.Exec("DELETE FROM " + tbl)
testDB.Exec("ALTER TABLE " + tbl + " AUTO_INCREMENT = 1")
```
`tbl` đến từ hardcoded slice nên không có injection risk thực tế. Nhưng là pattern xấu — nếu ai refactor và thêm dynamic table name thì sẽ nguy hiểm.

**Fix:** Dùng backtick quote: `` "DELETE FROM `" + tbl + "`" `` hoặc `fmt.Sprintf("DELETE FROM `%s`", tbl)`.

---

## LOW Priority Suggestions

### L1 — `dto/service.go` — `ServiceCreateRequest` và `ServiceUpdateRequest` giống hệt nhau (DRY violation)

```go
// Merge thành 1 type ServiceRequest, dùng cho cả create lẫn update.
```

### L2 — `dto/project.go` — `ProjectCreateRequest` và `ProjectUpdateRequest` giống hệt nhau

Tương tự L1.

### L3 — `handlers/auth.go:55` — Nên trả HTTP 201 nhưng `user` object chứa cả role — acceptable cho đồ án, document rõ trong README

### L4 — `utils/response.go` — `OKPaginated` định nghĩa nhưng không được gọi ở đâu (code chết). Tất cả paginated response dùng `Paginated()` thay thế.

### L5 — Context propagation: không có `db.WithContext(c.Request.Context())` trong bất kỳ handler nào. Với đồ án KISS thì chấp nhận được, nhưng cần note nếu nâng cấp sau: timeout/cancellation của HTTP request sẽ không truyền xuống GORM.

### L6 — `go.mod`: `golang.org/x/crypto v0.27.0` và các gói `golang.org/x/*` đã có phiên bản mới hơn (v0.38+). Chạy `go get -u ./...` + `go mod tidy` trước khi nộp.

---

## Positive Observations

1. **Password safety hoàn hảo:** `json:"-"` trên model, `ChangePassword` hash thủ công để tránh double-hash, test `TestRegister_Success` verify không có `"password"` key trong response.

2. **Authorization scoping đúng:** Mọi query project/favorite đều kèm `AND user_id = ?` từ JWT claims; cross-user test đầy đủ (`TestProjects_Get_CrossUser_Returns404`, `TestFavorites_List_OnlyOwn`).

3. **JWT implementation chuẩn:** Kiểm tra HMAC algorithm explicitly, có `NotBefore`, `ExpiresAt`, `IssuedAt` đầy đủ; `JWT_SECRET` bắt buộc >= 32 chars trong config.

4. **Test quality tốt cho integration:** Dùng DB thật, `resetDB` + `AUTO_INCREMENT = 1` để isolation, safety guard `!strings.Contains(cfg.DBName, "_test")` để không wipe production DB.

5. **Idempotency được xử lý đúng:** `FirstOrCreate` cho Favorite, upsert (FirstOrCreate + Save) cho Review — có test verify không duplicate row.

---

## Recommended Actions (ưu tiên)

1. **[H1] Fix stale response** trong `ServiceHandler.Update` và `ProjectHandler.Update` — reload từ DB sau `Updates()`.
2. **[M2] Parse tất cả `:id` params** bằng `strconv.ParseUint` để nhất quán và defensive.
3. **[M4] Fix UpdateProfile** dùng `Select(...).Updates(struct)` để xử lý đúng zero-value clear.
4. **[M3] Fix `NoContent`** trả 204 không body, hoặc xóa đi nếu không dùng.
5. **[L1/L2] Merge duplicate DTOs** — tiết kiệm ~20 LOC.
6. **[L4] Xóa `OKPaginated`** (dead code).
7. **[L6] `go get -u ./... && go mod tidy`** cập nhật indirect deps.

---

## Unresolved Questions

1. **H3 (race condition review upsert):** Đồ án học tập thì MEDIUM/acceptable. Nếu có kế hoạch deploy thật thì cần transaction hoặc `INSERT ... ON DUPLICATE KEY UPDATE`.
2. **`NoContent` (M3):** Hàm này không được gọi ở đâu — có plan dùng không? Nếu không thì xóa luôn.
3. **Plan file:** Các phase trong `plan.md` vẫn ghi `Status: Not started` — nên cập nhật thành `Completed` để tracking chính xác.
