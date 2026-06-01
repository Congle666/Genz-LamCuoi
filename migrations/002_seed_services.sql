SET NAMES utf8mb4;
USE genz_lamcuoi;

DELETE FROM project_services;
DELETE FROM favorites;
DELETE FROM reviews;
DELETE FROM projects;
DELETE FROM services;
ALTER TABLE services AUTO_INCREMENT = 1;

INSERT INTO services (name, description, price, category, provider, image_url, created_at, updated_at) VALUES
('Cổng chào hoa hồng pastel', 'Cổng chào trang trí hoa hồng tươi phong cách pastel sang trọng. Phù hợp đám cưới ngoài trời và trong nhà.', 5500000, 'cong-chao', 'Hoa Tươi Sài Gòn', 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800', NOW(), NOW()),
('Bàn tiệc cổ điển Châu Âu', 'Trang trí bàn tiệc phong cách cổ điển sang trọng với khăn trải bàn thêu tay, hoa tươi và nến thơm. Sức chứa 10 người/bàn.', 12000000, 'ban-tiec', 'Wedding Pro', 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=800', NOW(), NOW()),
('Phòng khách phong cách Boho', 'Trang trí phòng khách Boho-chic với hoa khô, đèn vàng ấm và phụ kiện vintage. Tone màu trắng - kem - hồng đào.', 3800000, 'phong-khach', 'Minimal Decor', 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=800', NOW(), NOW()),
('Phông cưới chữ LOVE LED neon', 'Phông cưới chữ LOVE LED neon, background hoa lụa tone hồng-trắng. Bao gồm setup và tháo dỡ. Kích thước 4m x 2.5m.', 4500000, 'phong-cuoi', 'Lumière Wedding', 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800', NOW(), NOW()),
('Bàn gallery ảnh kỷ niệm', 'Bàn trưng bày ảnh kỷ niệm với khung gỗ tự nhiên, decor hoa khô, đèn fairy light. Phù hợp khu vực sảnh đón khách.', 1800000, 'phu-kien', 'Memory Lane', 'https://images.unsplash.com/photo-1606800052052-a08af7148866?w=800', NOW(), NOW()),
('Bục lễ ngoài trời tre xanh', 'Bục lễ phong cách rustic với khung tre xanh, hoa lan trắng, ribbon lụa. Setup ngoài trời, sức chứa 100 khách.', 7200000, 'buc-le', 'Garden Wedding', 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=800', NOW(), NOW()),
('Xe hoa cô dâu Mercedes E-Class', 'Xe hoa Mercedes E-Class trang trí hoa hồng đỏ + ribbon. Bao gồm tài xế và 30km di chuyển. Đặt trước 7 ngày.', 3500000, 'xe-hoa', 'Luxury Wedding Cars', 'https://images.unsplash.com/photo-1525130413817-d45c1d127c42?w=800', NOW(), NOW()),
('Combo trang trí trọn gói cao cấp', 'Combo full đám cưới: cổng chào + bàn tiệc + phông cưới + bàn gallery. Tiết kiệm 20% so với mua lẻ. Lễ tân hỗ trợ.', 28000000, 'tron-goi', 'GenZ Premium', 'https://images.unsplash.com/photo-1606216794074-735e91aa2c92?w=800', NOW(), NOW()),
('Hoa cầm tay cô dâu hoa hồng', 'Bó hoa cầm tay cô dâu kết từ hoa hồng tươi nhập khẩu, ribbon lụa. Kèm hoa cài áo chú rể.', 1200000, 'hoa-cuoi', 'Hoa Tươi Sài Gòn', 'https://images.unsplash.com/photo-1606216840836-9c9b9d3b1b87?w=800', NOW(), NOW()),
('Trang trí nhà cô dâu tone hồng', 'Trang trí nhà cô dâu phong cách hiện đại tone hồng pastel. Bao gồm cổng vào, bàn lễ và 4 góc phòng khách.', 6500000, 'trang-tri-nha', 'Sweet Home Decor', 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800', NOW(), NOW()),
('Đèn LED dây fairy lights', 'Bộ đèn LED dây fairy lights ánh vàng ấm dài 30m. Phù hợp trang trí cây xanh hoặc treo trần. Chống nước.', 800000, 'phu-kien', 'Bright Wedding', 'https://images.unsplash.com/photo-1467810563316-b5476525c0f9?w=800', NOW(), NOW()),
('Pháo giấy chúc mừng cưới', 'Combo 50 ống pháo giấy confetti chúc mừng đám cưới. An toàn, không tiếng nổ. Nhiều màu sắc.', 350000, 'phu-kien', 'Party Time', 'https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=800', NOW(), NOW());

SELECT 'Inserted services:', COUNT(*) FROM services;
