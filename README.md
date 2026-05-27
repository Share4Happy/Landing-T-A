# Landing T&A Lab

## Tổng quan

Đây là dự án landing page tĩnh cho **T&A Lab** với mục tiêu trình bày hồ sơ năng lực và kêu gọi tham gia. Dự án được xây dựng bằng HTML/CSS/JavaScript và đã trải qua nhiều tối ưu hoá hiệu suất để đảm bảo tải nhanh và vận hành ổn định.

## Nội dung chính

- `index.html`: Trang đích chính với menu điều hướng tới các phần như Trang Chủ, Chương Trình, Video, Hình Ảnh, Map và Tham gia.
- `assets/`: Thư mục chứa tài nguyên tĩnh, gồm CSS, JS, fonts, ảnh, scss và svg.
- `Dockerfile`: Cấu hình để đóng gói ứng dụng thành container Node.js sử dụng `serve` để phục vụ nội dung tĩnh.
- `docker-compose.yml`: Docker Compose sample cho container web và mạng `nginx_proxy`.
- `agent.html` / `agent_result.html`: Trang hỗ trợ agent phân tích và hiển thị kết quả.
- `archive/`: Lưu trữ các phiên bản cũ và tài nguyên thử nghiệm.
- `OPTIMIZATION_SUMMARY.md`, `PERFORMANCE_OPTIMIZATION.md`, `ADVANCED_OPTIMIZATION_SUMMARY.md`: Tài liệu tối ưu hoá performance và cải tiến.

## Công nghệ và thư viện sử dụng

- HTML5, CSS3, JavaScript
- Bootstrap 4.5.2
- jQuery
- Slick Slider
- Magnific Popup
- WOW.js
- LineIcons
- Node.js + `serve` (để chạy container)

## Tính năng nổi bật

- Responsive landing page chuẩn mobile và desktop
- Menu điều hướng mượt mà với smooth scroll
- Popup video và thư viện ảnh
- Slider testimonial tối ưu
- Chatbot hỗ trợ tương tác
- Tối ưu resource hints: preconnect, dns-prefetch
- Tối ưu CSS/JS để giảm số lượng request và cải thiện tốc độ tải
- Docker hóa ứng dụng để triển khai nhanh chóng

## Cấu trúc thư mục

- `index.html`
- `Dockerfile`
- `docker-compose.yml`
- `assets/`
  - `css/`
  - `js/`
  - `fonts/`
  - `images/`
  - `scss/`
  - `svgs/`
- `archive/` - lưu trữ bản cũ và phiên bản thử nghiệm
- `agent.html` - trang agent onboarding
- `agent_result.html` - trang hiển thị kết quả phân tích

## Chạy thử cục bộ

### Mở trực tiếp

1. Mở `index.html` trong trình duyệt.

### Dùng Python HTTP server

```bash
python -m http.server 8080
```
Truy cập: `http://localhost:8080`

### Dùng Docker

```bash
docker build -t talab-landing-web .
docker run --rm -p 8000:8000 talab-landing-web
```

Truy cập: `http://localhost:8000`

### Dùng Docker Compose

```bash
docker compose up -d
```

> Lưu ý: `docker-compose.yml` sử dụng mạng external `nginx_proxy`.

## Giao tiếp và tối ưu hoá

- `index.html` đã tích hợp các resource hints (preconnect, dns-prefetch) để cải thiện hiệu suất tải tài nguyên.
- CSS được giữ nguyên với thứ tự nạp an toàn để tránh FOUC.
- JavaScript được tối ưu hoá bằng cách gộp các file nhỏ và giữ đúng thứ tự tải phụ thuộc.
- Các chức năng như chatbot, slideshow, popup và dynamic content loading được giữ nguyên.

## Gợi ý mở rộng

- Nén ảnh thêm và chuyển sang định dạng WebP
- Inline critical CSS cho phần nội dung đầu trang
- Tự động hoá build asset bằng Gulp/Parcel/Webpack nếu cần mở rộng tính năng
- Kích hoạt gzip/brotli trên server tập trung
- Kiểm tra Core Web Vitals với PageSpeed Insights

## Lưu ý

- Dự án hiện tại là một trang landing tĩnh.
- Các file tối ưu vẫn giữ nguyên tính năng hiện tại, tránh thay đổi lớn đồng thời bảo toàn trải nghiệm người dùng.
- Các nội dung bổ sung như `agent.html` và `agent_result.html` dùng cho chức năng phân tích/agent riêng.
