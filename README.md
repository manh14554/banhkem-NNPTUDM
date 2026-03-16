# Bánh Kem Shop (Node.js + MongoDB)

Website bán bánh kem với phân quyền **user/admin**, front-end HTML/CSS (gọi API bằng `fetch`), back-end Node.js (Express), database MongoDB `banhkem`.

## Yêu cầu
- Node.js 18+
- MongoDB (local hoặc Atlas)

## Cài đặt
```bash
npm install
copy .env.example .env
```
Nếu PowerShell chặn `npm` (execution policy), dùng `npm.cmd` (Windows).

## Chạy server
```bash
npm run dev
```
Mặc định: `http://localhost:3000`

## Seed dữ liệu (tạo admin + sample products)
```bash
npm run seed
```

## Tài khoản admin
Lấy từ `.env`:
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

Trang admin: `/admin/login.html`

## Upload ảnh sản phẩm (admin)
Trong trang admin, mục **Tạo / Sửa sản phẩm** có thể **chọn ảnh từ máy** để upload, hệ thống sẽ lưu file vào `public/uploads` và tự điền URL vào danh sách ảnh.
