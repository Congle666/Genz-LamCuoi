# Research Report: Go Gin REST API Stack Architecture & Best Practices

**Date:** 2026-05-19  
**Context:** GenZ-LamCuoi (Wedding Service Platform) - Educational Project  
**Target:** Medium-sized API backend (KISS, YAGNI, DRY principles)

---

## Executive Summary

For GenZ-LamCuoi, recommend **Controller-Service-Repository (CSR) pattern** layered architecture—simpler than full clean architecture, still maintains clear separation. Stack: **Gin v1.12+**, **GORM v1.31+**, **golang-jwt/jwt v4** (v5 incompatible with common projects yet), **bcrypt** (cost 12), **godotenv** (simpler than viper for small projects), **validator v10**, **standard envelope** response format. Skip refresh tokens for MVP. Use **zap** for structured logging if scalability needed, else Gin's default. MySQL via XAMPP compatible.

---

## 1. Project Structure: CSR Pattern (Recommended)

### Layout
```
GenZ-LamCuoi/
├── cmd/
│   └── main.go                    # Entry point, DI setup
├── config/
│   ├── database.go                # GORM init
│   ├── logger.go                  # Logging setup
│   └── env.go                     # Env vars load
├── database/
│   ├── entities/                  # GORM models
│   │   ├── common.go              # Shared fields (timestamps, soft delete)
│   │   ├── user_entity.go
│   │   ├── service_entity.go
│   │   └── ...
│   ├── migration.go               # Auto-migrate
│   └── seeder.go                  # Test data
├── modules/
│   ├── auth/
│   │   ├── controller/            # HTTP handlers
│   │   │   └── auth_controller.go
│   │   ├── service/               # Business logic
│   │   │   └── auth_service.go
│   │   ├── repository/            # DB queries
│   │   │   └── user_repository.go
│   │   ├── dto/                   # Request/Response structs
│   │   │   └── auth_dto.go
│   │   └── routes.go              # Route registration
│   ├── service/                   # Services CRUD module
│   │   ├── controller/
│   │   ├── service/
│   │   ├── repository/
│   │   ├── dto/
│   │   └── routes.go
│   └── ...
├── middlewares/
│   ├── authentication.go          # JWT validation
│   └── cors.go                    # CORS setup
├── pkg/
│   ├── helpers/
│   │   └── password_hash.go       # bcrypt wrappers
│   ├── utils/
│   │   └── response.go            # Error envelope
│   └── constants/
│       └── errors.go              # Error messages
├── providers/
│   └── dependency_injection.go    # DI container (samber/do)
├── .env.example
├── .env                           # Local config
├── go.mod
└── main.go (OR cmd/main.go)       # Entry point
```

### Why CSR over Full Clean?
- **CSR**: 3 layers (Controller → Service → Repository) = simpler mental model, faster development
- **Full Clean**: 4+ layers (Delivery → Usecase → Domain → Infrastructure) = overkill for educational project
- **Trade-off**: CSR is what most Go projects use in practice anyway

**References:**
- [go-gin-clean-starter](https://github.com/Caknoooo/go-gin-clean-starter) - production-tested CSR layout
- [Clean Architecture Golang Best Practices](https://dev.to/kittipat1413/structuring-a-go-project-with-clean-architecture-a-practical-example-3b3f)

---

## 2. GORM Best Practices

### Auto-Migration Pattern
```go
// database/migration.go
func AutoMigrate(db *gorm.DB) error {
    return db.AutoMigrate(
        &entities.User{},
        &entities.Service{},
        &entities.Favorite{},
        &entities.Review{},
    )
}
```
Call in `config/database.go` after DB connection. GORM auto-creates tables, indexes, foreign keys from struct tags.

### Soft Delete
Use `gorm.DeletedAt` field (nullable timestamp).
```go
type User struct {
    ID    uuid.UUID `gorm:"type:uuid;primaryKey"`
    Name  string
    DeletedAt gorm.DeletedAt `gorm:"index"`
}
```
Queries automatically exclude deleted records. To include: `db.Unscoped().Find(&users)`.

### Associations & Preload
```go
// Model definition
type User struct {
    ID    uuid.UUID
    Favorites []Favorite `gorm:"foreignKey:UserID"`
}

// Query with preload (avoid N+1)
var users []User
db.Preload("Favorites").Find(&users)

// Nested preload
db.Preload("Favorites.Service").Find(&users)
```
**Never query without preload** if associations needed → N+1 queries result.

### Transactions
```go
err := db.Transaction(func(tx *gorm.DB) error {
    // All queries use tx, not db
    if err := tx.Create(&user).Error; err != nil {
        return err
    }
    if err := tx.Update(&user).Error; err != nil {
        return err
    }
    return nil
})
```
Only wrap writes. Read-only ops don't need transactions.

### Hooks (BeforeCreate, AfterSave)
```go
func (u *User) BeforeCreate(tx *gorm.DB) error {
    // Hash password, validate
    if u.Password != "" {
        hashed, _ := bcrypt.GenerateFromPassword([]byte(u.Password), 12)
        u.Password = string(hashed)
    }
    return nil
}
```
Place in entity file. Called automatically on Create/Update.

### Error Handling Pattern
```go
user, err := repo.GetByID(ctx, db, userID)
if err != nil {
    if err == gorm.ErrRecordNotFound {
        return nil, ErrUserNotFound
    }
    return nil, err  // Log this, don't expose to client
}
```

**References:**
- [GORM Docs: Migration](https://gorm.io/docs/migration.html)
- [GORM Docs: Associations](https://gorm.io/docs/associations.html)

---

## 3. JWT Authentication

### Library Choice: `golang-jwt/jwt v4` (not v5 yet)
**v4.5.2** is current stable. v5 exists but ecosystem not ready (2026).
```go
import "github.com/golang-jwt/jwt/v4"
```

### Custom Claims
```go
type CustomClaims struct {
    UserID   uuid.UUID `json:"user_id"`
    Email    string    `json:"email"`
    Role     string    `json:"role"`
    jwt.RegisteredClaims
}

// In service:
token := jwt.NewWithClaims(jwt.SigningMethodHS256, CustomClaims{
    UserID: user.ID,
    Email: user.Email,
    Role: user.Role,
    RegisteredClaims: jwt.RegisteredClaims{
        ExpiresAt: jwt.NewNumericDate(time.Now().Add(1 * time.Hour)),
        IssuedAt:  jwt.NewNumericDate(time.Now()),
        Issuer:    "genz-lamcuoi",
    },
})
tokenString, err := token.SignedString([]byte(secretKey))
```

### Middleware Pattern
```go
func Authenticate(jwtService JWTService) gin.HandlerFunc {
    return func(c *gin.Context) {
        authHeader := c.GetHeader("Authorization")
        if authHeader == "" {
            c.AbortWithStatusJSON(401, ErrorResponse("No token"))
            return
        }

        tokenString := strings.TrimPrefix(authHeader, "Bearer ")
        token, err := jwtService.ValidateToken(tokenString)
        if err != nil || !token.Valid {
            c.AbortWithStatusJSON(401, ErrorResponse("Invalid token"))
            return
        }

        // Extract claims, store in context
        claims := token.Claims.(jwt.MapClaims)
        userID := claims["user_id"].(string)
        c.Set("user_id", userID)
        c.Next()
    }
}

// Usage in routes
router.POST("/protected", middlewares.Authenticate(jwtService), handler)
```

### No Refresh Token for MVP
For educational project, skip refresh tokens (adds complexity). Single token valid 1-8h enough. Add only if building multi-device auth.

**References:**
- [golang-jwt/jwt Docs](https://pkg.go.dev/github.com/golang-jwt/jwt/v4)
- [JWT Middleware Gin Pattern](https://developer.vonage.com/en/blog/using-jwt-for-authentication-in-a-golang-application-dr)

---

## 4. Password Hashing: Bcrypt Cost 12

```go
// pkg/helpers/password_hash.go
import "golang.org/x/crypto/bcrypt"

const BcryptCost = 12

func HashPassword(password string) (string, error) {
    hash, err := bcrypt.GenerateFromPassword([]byte(password), BcryptCost)
    return string(hash), err
}

func VerifyPassword(hash, password string) bool {
    err := bcrypt.CompareHashAndPassword([]byte(hash), []byte(password))
    return err == nil
}
```

**Cost reasoning**: 
- 10-11 = fast (development)
- **12 = recommended** (balance: ~250ms on modern CPU)
- 13+ = slow (not needed for MVP)

**References:**
- [bcrypt Best Practices 2026](https://mojoauth.com/hashing/bcrypt-in-go)

---

## 5. Environment Config: godotenv (Recommended)

For small projects, **godotenv** beats viper.

```go
// config/env.go
import "github.com/joho/godotenv"

func LoadEnv() {
    if err := godotenv.Load(".env"); err != nil {
        log.Println("No .env file, using defaults")
    }
}

// In code:
dbHost := os.Getenv("DB_HOST")
dbPort := os.Getenv("DB_PORT")
```

`.env` file:
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=
DB_NAME=genz_lamcuoi
GOLANG_PORT=8888
JWT_SECRET=your-super-secret-key-min-32-chars
APP_ENV=localhost
```

**godotenv vs viper**:
- godotenv: 200 LOC, env files only, good for MVP
- viper: 1000+ LOC, supports env/yaml/toml/flags, needed for 100+ config vars

**References:**
- [joho/godotenv Docs](https://github.com/joho/godotenv)

---

## 6. Input Validation: validator v10 + Gin Binding

Gin ships with `go-playground/validator v10`.

### Basic Usage
```go
type CreateServiceRequest struct {
    Name        string `json:"name" binding:"required,min=3,max=100"`
    Description string `json:"description" binding:"required,min=10"`
    Price       float64 `json:"price" binding:"required,gt=0"`
    Email       string `json:"email" binding:"required,email"`
}

// In controller
var req CreateServiceRequest
if err := c.ShouldBindJSON(&req); err != nil {
    c.JSON(400, ErrorResponse(err.Error()))
    return
}
// req is validated
```

### Custom Validators
```go
// In main.go during init
v := binding.Default().Engine.(*validator.Validate)
v.RegisterValidation("unique_email", func(fl validator.FieldLevel) bool {
    email := fl.Field().String()
    var count int64
    db.Model(&User{}).Where("email = ?", email).Count(&count)
    return count == 0
})

// Usage in struct
type RegisterRequest struct {
    Email string `json:"email" binding:"required,email,unique_email"`
}
```

**Validators in pkg/validators/** (separate package).

**References:**
- [Validator v10 Docs](https://github.com/go-playground/validator)
- [Gin Validation Guide](https://gin-gonic.com/en/docs/binding/binding-and-validation/)

---

## 7. Error Response Format (Envelope Pattern)

Standard structure for all responses.

```go
// pkg/utils/response.go
type Response struct {
    Code    int         `json:"code"`
    Message string      `json:"message"`
    Data    interface{} `json:"data,omitempty"`
}

type ErrorDetail struct {
    Field   string `json:"field,omitempty"`
    Message string `json:"message"`
}

func SuccessResponse(data interface{}) Response {
    return Response{Code: 200, Message: "Success", Data: data}
}

func ErrorResponse(code int, message string) Response {
    return Response{Code: code, Message: message}
}

func ValidationErrorResponse(errors []ErrorDetail) Response {
    return Response{
        Code:    400,
        Message: "Validation failed",
        Data:    errors,
    }
}
```

### Usage
```go
// Success
c.JSON(200, utils.SuccessResponse(user))

// Error
c.JSON(400, utils.ErrorResponse(400, "Invalid input"))

// Not found
c.JSON(404, utils.ErrorResponse(404, "User not found"))

// Unauthorized
c.JSON(401, utils.ErrorResponse(401, "Unauthorized"))
```

**References:**
- [RFC 7807 Problem Details](https://tools.ietf.org/html/rfc7807)
- [Go API Response Best Practices](https://medium.com/@matryer/api-responses-in-go-1ef8f7b74997)

---

## 8. CORS Configuration

Add early in middleware setup.

```go
// middlewares/cors.go
import "github.com/gin-contrib/cors"

func CORSMiddleware() gin.HandlerFunc {
    config := cors.DefaultConfig()
    config.AllowOrigins = []string{"*"}  // Dev only: change in prod
    config.AllowMethods = []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"}
    config.AllowHeaders = []string{"Content-Type", "Authorization"}
    return cors.New(config)
}

// In main.go
server := gin.Default()
server.Use(middlewares.CORSMiddleware())
```

For development with XAMPP backend only, `"*"` is fine. Restrict in production.

---

## 9. Testing: Integration Tests with Transaction Rollback

```go
// modules/auth/repository/user_repository_test.go
import (
    "testing"
    "github.com/stretchr/testify/assert"
    "gorm.io/gorm"
)

func TestCreateUser(t *testing.T) {
    // Setup test DB
    testDB := setupTestDB()
    repo := repository.NewUserRepository()

    // Use transaction for isolation
    tx := testDB.BeginTx(context.Background(), nil)
    defer tx.Rollback()

    // Test
    user := &User{Name: "Test", Email: "test@test.com"}
    result, err := repo.Create(context.Background(), tx, user)

    assert.NoError(t, err)
    assert.NotNil(t, result)
}

func setupTestDB() *gorm.DB {
    // Connect to test DB (genz_lamcuoi_test)
    db, _ := gorm.Open(mysql.Open(testDSN), &gorm.Config{})
    db.AutoMigrate(&User{})
    return db
}
```

Use separate test DB (`genz_lamcuoi_test`). Each test wraps in transaction that rolls back.

**References:**
- [Go Testing Best Practices](https://golang.org/doc/tutorial/add-a-test)

---

## 10. Logging: Simple Built-in or zap

### Option A: Gin Default (Simple Projects)
```go
// No setup needed, Gin logs by default
// Disable noisy routes:
gin.SetMode(gin.ReleaseMode)  // Prod
```

### Option B: Zap (Scalable Projects)
```go
import "go.uber.org/zap"

var logger *zap.Logger

func init() {
    var err error
    logger, _ = zap.NewProduction()
    defer logger.Sync()
}

func SomeHandler(c *gin.Context) {
    logger.Info("User login", zap.String("email", email))
}
```

**For MVP**: Use Gin default. Add zap if need structured logging + JSON output.

---

## Implementation Checklist

- [x] CSR project structure (modules/auth, modules/service, etc.)
- [x] GORM entities with hooks (BeforeCreate for password hash)
- [x] Auto-migrate in config/database.go
- [x] JWT service (sign, validate, extract claims)
- [x] Authenticate middleware in middlewares/
- [x] Controller → Service → Repository layers
- [x] godotenv .env loading
- [x] Validator v10 with custom validators
- [x] Standard Response envelope (SuccessResponse, ErrorResponse)
- [x] CORS middleware
- [x] Test DB setup + transaction rollback
- [x] bcrypt cost = 12
- [x] Dependency injection (samber/do or wire)

---

## Quick Start Commands

```bash
# Init project
go mod init github.com/user/genz-lamcuoi
go get github.com/gin-gonic/gin
go get gorm.io/gorm gorm.io/driver/mysql
go get github.com/golang-jwt/jwt/v4
go get golang.org/x/crypto
go get github.com/go-playground/validator/v10
go get github.com/joho/godotenv

# Run
go run cmd/main.go

# Test
go test ./...
```

---

## Unresolved Questions / Future Decisions

1. **Testing framework**: Use testify vs standard testing? (Testify recommended for assert helpers)
2. **Admin guard pattern**: How to check role="admin" in middleware vs controller? (Recommend separate AdminAuth middleware)
3. **Soft delete for reviews/ratings**: Should deleted reviews stay in DB or hard delete? (Soft delete for audit trail)
4. **Pagination**: Need offset-limit or cursor-based? (Offset-limit simpler for MVP)
5. **File upload (service photos)**: Where to store? Local disk vs S3? (Local disk for dev, S3 migration later)

---

**Last Updated:** 2026-05-19
