-- Seed 3 tài khoản demo (admin / leader / staff) + team + hồ sơ lương.
-- LƯU Ý: PHẢI chạy qua MySQL CLI để giữ UTF-8:
--   "C:/xampp/mysql/bin/mysql.exe" -u root genz_lamcuoi < migrations/003_seed_demo_accounts.sql
-- KHÔNG seed bằng cách gõ tiếng Việt thẳng vào lệnh shell trên Windows (sẽ hỏng dấu → ?/�).
-- Mật khẩu: admin1234 / leader1234 / staff1234 (bcrypt cost 12, dùng lại được khi login).
-- Idempotent: chạy nhiều lần an toàn (ON DUPLICATE KEY UPDATE).

SET NAMES utf8mb4;
USE genz_lamcuoi;

-- 1) Users (email là unique key). Set lại tên đúng UTF-8 + role.
INSERT INTO users (id, email, password, name, role, created_at, updated_at) VALUES
  (1, 'admin@genz.vn',  '$2a$12$ZH6hCFT6dS8YRnchiyVCBOf99mx/PQr6OgoHR2aZ8OWcfZxcPZv9q', 'Quản Trị Viên', 'admin',  NOW(), NOW()),
  (2, 'leader@genz.vn', '$2a$12$aSj.RTbBOte3yHblQvkNa.LR466ZMFlkAlWAWgmldTsmj1iW8p4KS', 'Trưởng Nhóm An', 'leader', NOW(), NOW()),
  (3, 'staff@genz.vn',  '$2a$12$39uCnP3W96e5TyPgA/5Th.3Rx6AW83YQJSQHLSoj7SXrtUf8J0Q02', 'Nhân Viên Bình', 'staff',  NOW(), NOW())
ON DUPLICATE KEY UPDATE name = VALUES(name), role = VALUES(role), password = VALUES(password);

-- 2) Team (gán leader = user 2). Tên + mô tả đúng UTF-8.
INSERT INTO teams (id, name, description, leader_user_id, created_at, updated_at) VALUES
  (1, 'Team Trang Trí 1', 'Nhóm decor demo', 2, NOW(), NOW())
ON DUPLICATE KEY UPDATE name = VALUES(name), description = VALUES(description), leader_user_id = VALUES(leader_user_id);

-- 3) Hồ sơ lương + thông tin nhận lương (VietQR). Tên chủ TK in hoa không dấu (chuẩn ngân hàng).
INSERT INTO staff_profiles (user_id, team_id, hourly_rate, ot_multiplier, work_start_hour, work_end_hour, bank_bin, bank_account_no, bank_account_name, joined_at, created_at, updated_at) VALUES
  (2, 1, 80000, 1.5, 9, 18, '970422', '2025551234', 'TRAN THI AN',     NOW(), NOW(), NOW()),
  (3, 1, 50000, 1.5, 9, 18, '970436', '1014567890', 'NGUYEN VAN BINH', NOW(), NOW(), NOW())
ON DUPLICATE KEY UPDATE
  team_id = VALUES(team_id), hourly_rate = VALUES(hourly_rate), ot_multiplier = VALUES(ot_multiplier),
  work_start_hour = VALUES(work_start_hour), work_end_hour = VALUES(work_end_hour),
  bank_bin = VALUES(bank_bin), bank_account_no = VALUES(bank_account_no), bank_account_name = VALUES(bank_account_name);

-- 4) Dọn user probe tạo lúc test encoding (nếu có).
DELETE FROM users WHERE email = 'utf8probe@genz.vn';

SELECT id, email, name, role FROM users WHERE email LIKE '%@genz.vn' ORDER BY id;
