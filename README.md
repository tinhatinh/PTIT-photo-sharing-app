# Photo Sharing App

Ứng dụng web chia sẻ ảnh (Photo Sharing) xây dựng bằng React, Material UI, Express và MongoDB.

- **Sinh viên thực hiện:** Phan Thành Danh
- **Mã sinh viên:** B23DCAT040

## Cấu trúc thư mục

- `photo-sharing-v1/`: Giao diện người dùng (React, React Router, Material UI)
- `photo-sharing-server/`: Backend REST API (Node.js, Express, Mongoose, MongoDB)

## Chức năng chính

- Đăng ký tài khoản mới, đăng nhập và đăng xuất
- Xem danh sách người dùng kèm thống kê số ảnh và số bình luận
- Xem thông tin chi tiết người dùng và danh sách ảnh đã đăng
- Chế độ xem từng ảnh (stepper) có hỗ trợ đường dẫn trực tiếp cho từng ảnh
- Xem danh sách các bình luận theo từng người dùng
- Thêm bình luận mới cho ảnh và tải ảnh mới lên hệ thống

## Hướng dẫn cài đặt và chạy dự án

### 1. Chạy Backend (`photo-sharing-server`)

```bash
cd photo-sharing-server
npm install
cp .env.example .env
```

Mở file `.env` và cập nhật chuỗi kết nối MongoDB vào biến `DB_URL`, sau đó khởi tạo dữ liệu mẫu và chạy server:

```bash
node ./db/dbLoad.js
npm start
```

Server chạy mặc định tại cổng `8081`.

### 2. Chạy Frontend (`photo-sharing-v1`)

Mở một terminal khác:

```bash
cd photo-sharing-v1
npm install
npm start
```

Ứng dụng chạy mặc định tại `http://localhost:3000`.

## Tài khoản mẫu

Sau khi chạy `node ./db/dbLoad.js`, có thể đăng nhập bằng các tài khoản sau (mật khẩu: `weak`):

- `malcolm`
- `ripley`
- `took`
- `kenobi`
- `ludgate`
- `ousterhout`
