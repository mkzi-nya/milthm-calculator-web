# Hướng dẫn Token Milkloud

> Sử dụng token Milkloud giúp bạn lấy trực tiếp thành tích Best 20 ngay trong MilthmCalc mà không cần trích xuất thủ công tệp `saves.db`.

## 1. Chọn máy chủ và tạo token

Mở liên kết tương ứng với khu vực tài khoản Milkloud của bạn (các quyền cần thiết đã được chọn sẵn):

- **Quốc tế (`milkloud.milthm.com`)**:
  [Tạo token tại milkloud.milthm.com](https://milkloud.milthm.com/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)
- **Trung Quốc đại lục (`milkloud.milthm.cn`)**:
  [Tạo token tại milkloud.milthm.cn](https://milkloud.milthm.cn/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)

Đảm bảo cả hai quyền (Scopes) sau đều được chọn:
- `profile` (đọc thông tin hồ sơ cơ bản)
- `milthm:stats:best_performance` (đọc thành tích Best 20)

Đặt tên cho token và nhấn **«Create Token»**.

## 2. Sao chép tiêu đề Authorization

Sau khi tạo xong, nhấn **«Copy Authorization Header»**.

MilthmCalc hỗ trợ bất kỳ định dạng nào sau đây:
- Đầy đủ tiêu đề: `Authorization: Basic <mã xác thực>`
- Có tiền tố: `Basic <mã xác thực>`
- Chỉ phần mã xác thực: `<mã xác thực>`

## 3. Thêm và xác minh token

1. Quay lại [trang chủ MilthmCalc](../index.html).
2. Trong thẻ **«Token Milkloud»**, nhấn **«Quản lý token»**.
3. Chọn **«Địa chỉ API»** khớp với máy chủ bạn đã tạo token (`milkloud.milthm.com` hoặc `milkloud.milthm.cn`).
4. Dán nội dung vừa sao chép vào ô nhập liệu và nhấn **«Thêm và xác minh»**.

> **Quyền riêng tư:** Token chỉ được lưu trong `localStorage` của trình duyệt hiện tại và chỉ gửi trực tiếp đến API chính thức của Milkloud.

## 4. Chọn ưu tiên lịch sử chơi và tải thành tích

| Chế độ | Cách hoạt động |
|-|-|
| **Tự động** | So sánh Reality giữa cảm ứng và bàn phím, tự động chọn bên cao hơn |
| **Cảm ứng** | Chỉ lấy thành tích B20 cảm ứng (Touch) |
| **Bàn phím** | Chỉ lấy thành tích B20 bàn phím (Keyboard) |
| **Kết hợp** | Gộp cả hai (lấy điểm cao hơn cho mỗi chart) rồi chọn top 20 |

Nhấn **«Lấy lịch sử chơi»** trên trang chủ để nhập và phân tích dữ liệu tự động.

## Khắc phục sự cố

- **Lỗi 401 / xác minh thất bại**: kiểm tra xem địa chỉ API (`.com` hay `.cn`) có khớp với trang tạo token hay không và token còn hiệu lực hay không.
- **Không có bản ghi B20**: đảm bảo đã chọn quyền `milthm:stats:best_performance` hoặc thử đổi chế độ ưu tiên.
