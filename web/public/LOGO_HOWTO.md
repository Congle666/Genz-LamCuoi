# Cách thay Logo gốc vào website

Hiện tại website dùng **SVG inline** (vẽ lại bằng code) match style logo của bạn.
Nếu muốn dùng file ảnh PNG/SVG **gốc** (chất lượng cao hơn, exact identical):

## Bước 1: Đặt file logo vào folder `web/public/`

```
web/public/
├── logo-icon.png     ← chỉ icon "GZ monogram + ring" (recommend 200x200 PNG, transparent bg)
└── logo-full.png     ← logo đầy đủ (optional)
```

## Bước 2: Bật `useImage` ở chỗ dùng Logo

Mở các file sau và thêm prop `useImage`:

### Navbar (`src/components/layout/Navbar.tsx`)
```tsx
<Logo useImage />
```

### Footer (`src/components/layout/Footer.tsx`)
```tsx
<Logo useImage />
```

### Auth pages (Login/Register)
```tsx
<Logo variant="stacked" showTagline useImage />
```

## Tips về file logo

- **PNG transparent background** sẽ hiển thị tốt cả light + dark mode
- **SVG** tốt hơn PNG (vector, scale infinite, dark mode dễ adapt)
- Logo icon nên là **square (1:1)**, kích thước >= 200x200
- Đặt tên file đúng `logo-icon.png` để code tự pick up
