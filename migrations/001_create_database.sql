-- Chạy file này 1 lần trong phpMyAdmin (XAMPP) hoặc MySQL CLI trước khi start app.
-- App sẽ tự AutoMigrate các table sau khi DB này tồn tại.

CREATE DATABASE IF NOT EXISTS genz_lamcuoi
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Optional: database riêng cho integration tests
CREATE DATABASE IF NOT EXISTS genz_lamcuoi_test
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
