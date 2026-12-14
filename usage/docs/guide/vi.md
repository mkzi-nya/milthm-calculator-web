# Hướng dẫn sử dụng MilthmCalc

> MilthmCalc là công cụ tính điểm Milthm do người hâm mộ phát triển và không liên kết với Morizero.
> Toàn bộ quá trình phân tích dữ liệu lưu được thực hiện cục bộ trên trình duyệt của bạn — tệp lưu không bao giờ được tải lên máy chủ.
>
> *Bản dịch này có thể cập nhật chậm hơn một chút so với [bản tiếng Trung giản thể](./usage.html?lang=zh).*

## Mục lục

- [Bắt đầu nhanh](#bắt-đầu-nhanh)
- [Các định dạng tệp được hỗ trợ](#các-định-dạng-tệp-được-hỗ-trợ)
- [Đường dẫn tệp lưu](#đường-dẫn-tệp-lưu)
- [Đường dẫn tệp lưu phiên bản cũ](#đường-dẫn-tệp-lưu-phiên-bản-cũ)
- [Tạo ảnh bảng điểm](#tạo-ảnh-bảng-điểm)
- [Cách tính Reality](#cách-tính-reality)
- [Bảng tra cứu Reality](#bảng-tra-cứu-reality)
- [Câu hỏi thường gặp](#câu-hỏi-thường-gặp)
- [Quyền riêng tư](#quyền-riêng-tư)
- [Cơ chế trò chơi (Milthm Wiki)](#cơ-chế-trò-chơi-milthm-wiki)
- [Liên hệ](#liên-hệ)

---



## Bắt đầu nhanh

Trang chủ cung cấp ba cách nhập thành tích của bạn:

1. **Tải tệp lưu lên (khuyến nghị)**: nhấn **«Tải tệp lên»** và chọn `saves.db` trong thư mục dữ liệu game.
2. **Token Milkloud**: trong thẻ «Token Milkloud», nhấn **«Quản lý token»**, thêm token rồi nhấn **«Lấy lịch sử chơi»** để tải B20 trực tuyến. Xem [Hướng dẫn Token Milkloud](./milkloud.html?lang=vi).
3. **Dán dữ liệu**: dán chuỗi JSON tệp lưu (chứa `SongRecordsV3`) vào ô nhập liệu và nhấn **«Phân tích»**.

Sau khi phân tích, trang sẽ hiển thị tên người chơi, Reality và các thẻ điểm sắp xếp theo Reality từng bài. Dùng **«Tăng / Giảm cột»** để đổi bố cục.

---

## Các định dạng tệp được hỗ trợ

| Tệp | Nguồn | Ghi chú |
|-|-|-|
| `saves.db` | Thư mục dữ liệu game | **Khuyến nghị**. Đọc `PlayerFileV2` / `PlayerFile` từ bảng `kv` |
| `data.db` | Thư mục dữ liệu game | Lịch sử chơi. Xuất thêm biểu đồ biến thiên Reality và biểu đồ radar kỹ năng |
| `.png` | Ảnh bảng điểm tạo từ trang này | Dữ liệu lưu được gắn ở cuối ảnh PNG và có thể tải lên lại |
| `.json` / `.txt` | Xuất thủ công | JSON lưu trữ có chứa `SongRecordsV3` |
| `.xml` | Android `shared_prefs` (cũ) | Đọc `<string name="PlayerFile">` |
| `prefs` | Linux (cũ) | Đọc `PlayerFile` mã hóa Base64 |
| `.reg` | Registry Windows (cũ) | Đọc `PlayerFile_h…` mã hóa hex |

> **Lưu ý:** `data.db` chỉ chứa lịch sử sau khi cập nhật bản `3.2` và không phân biệt chính xác điểm V3 (Milthm 4.0+). Hãy ưu tiên dùng `saves.db`.

---

## Đường dẫn tệp lưu

> Thư mục dữ liệu bên dưới được gọi tắt là `MilthmDataDirectory`. Ở phiên bản 3.2+, cần mở game ít nhất một lần để thư mục được tạo.

- **Android (TapTap)**
  ```text
  /storage/emulated/0/Android/data/game.taptap.morizero.milthm/files/data/
  ```
- **Android (Google Play)**
  ```text
  /storage/emulated/0/Android/data/com.morizero.milthm/files/data/
  ```
- **iOS / iPadOS**: mở thư mục Milthm trong «Trên iPhone của tôi» bằng ứng dụng [Tệp](https://support.apple.com/102570):
  ```text
  /data/
  ```
  > Nếu không thấy «Trên iPhone của tôi», hãy bỏ ẩn trong menu `···` ở góc trên bên phải màn hình chính ứng dụng Tệp.
- **Windows**: nhập vào thanh địa chỉ File Explorer:
  ```text
  %AppData%\..\LocalLow\Morizero\Milthm\data\
  ```
- **macOS**
  ```text
  ~/Library/Application Support/Morizero/Milthm/data/
  ```
- **Linux**
  ```text
  ~/.config/unity3d/Morizero/Milthm/data/
  ```

Video hướng dẫn: [Android](https://mkzi-nya.github.io/milthm-calculator-web/files/android.mp4) · [iOS](https://mkzi-nya.github.io/milthm-calculator-web/files/ios.mp4)

### Các tệp trong thư mục dữ liệu

| Tệp | Nội dung |
|-|-|
| `saves.db` | Dữ liệu lưu game: tiến độ và điểm cao nhất mỗi chart (JSON lưu trong bảng `kv`) |
| `data.db` | Mọi lượt chơi gửi thành công; nguồn cho bảng xếp hạng cục bộ |

---

## Đường dẫn tệp lưu phiên bản cũ

Nếu tệp lưu mới không thể phân tích, bạn có thể trích xuất thủ công từ các đường dẫn cũ:

| Nền tảng | Đường dẫn |
|-|-|
| Android (TapTap) | `/data/user/0/game.taptap.morizero.milthm/shared_prefs/` |
| Android (Google Play) | `/data/user/0/com.morizero.milthm/shared_prefs/` |
| iOS | `Milthm/Data/Library/Preferences` |
| Windows | Registry `HKEY_CURRENT_USER\Software\Morizero\Milthm\` (xuất `.reg`) |
| macOS | `~/Library/Preferences` |
| Linux | `~/.config/unity3d/Morizero/Milthm/` (tệp `prefs`) |

> Truy cập `/data/user/0/` trên Android thường cần quyền root hoặc ADB.

---

## Tạo ảnh bảng điểm

Sau khi phân tích, có hai phong cách ảnh bảng điểm:

- **Tạo ảnh**: chủ đề MilAerno (thiết kế bởi xzadudu179). Mở trang tương tác trong tab mới với:
  - Đổi hình nền và chỉnh độ tối nền
  - Điều chỉnh tỷ lệ thu phóng và chiều rộng
  - Chế độ tương thích (khắc phục lỗi hiển thị khung màu gradient ở điểm AP / R trên một số trình duyệt)
  - In trang / sao chép dữ liệu / lưu ảnh PNG độ phân giải cao
- **Tạo ảnh (bản cũ)**: kiểu Canvas cổ điển, tải thẳng xuống dưới dạng PNG.

### Cài đặt ảnh bảng điểm

Nhấn **«Cài đặt»** để tùy chỉnh:

| Tùy chọn | Mô tả |
|-|-|
| Số lượng thẻ | Số bài hiển thị (mặc định 22; 20 bài đầu là B20, phần còn lại nằm ở OVERFLOW) |
| Đổi hình nền | Dùng ảnh từ thiết bị làm hình nền |
| Vẽ bài không tính Reality | Hiển thị thêm các chart hằng số 0 (như SP) ở mục EXTRAS |
| Hằng số Cá tháng Tư | Hiển thị hằng số sự kiện và Reality ×20 |
| Chỉ hiển thị điểm AP | Chỉ vẽ các thành tích All Perfect hoặc lý thuyết |

### Cách đọc thẻ điểm

- `CB 12.3 > 13.80`: độ khó, hằng số chart và Reality từng bài
- `>> Goal: 1003500`: điểm cần đạt để tăng Reality hiển thị (2 chữ số thập phân) thêm +0.01; `No remaining` nghĩa là bài này không thể kéo Reality tăng thêm
- Tệp PNG tạo ra chứa sẵn dữ liệu lưu và có thể tải lại lên đây hoặc vào [Trình chỉnh sửa tệp lưu](../prefedit.html)

---

## Cách tính Reality

Reality của người chơi là trung bình cộng 20 bài có Reality đơn cao nhất (B20); nếu chưa đủ 20 bài vẫn chia cho 20:

$$
\text{Reality} = \frac{1}{20}\sum_{i=1}^{20} \text{rlt}_i
$$

Reality đơn (Score V3; $s$ = điểm số, $c$ = hằng số chart):

$$
\text{rlt}(s, c) =
\begin{cases}
c + 1.5, & s \ge 1000000 \\[4pt]
c + \dfrac{s - 850000}{100000}, & 850000 \le s < 1000000 \\[8pt]
\max\!\left(0,\; c\left(0.5 + \dfrac{s - 700000}{300000}\right) + \dfrac{s - 850000}{100000}\right), & 700000 \le s < 850000 \\[8pt]
\max\!\left(0,\; (c - 3)\dfrac{s - 600000}{200000}\right), & 600000 \le s < 700000 \\[6pt]
0, & s < 600000
\end{cases}
$$

```js
function reality(score, c) {
  if (c < 1e-3) return 0;
  if (score >= 1000000) return c + 1.5;
  if (score >= 850000) return c + (score - 850000) / 100000;
  if (score >= 700000) return Math.max(0, c * (0.5 + (score - 700000) / 300000) + (score - 850000) / 100000);
  if (score >= 600000) return Math.max(0, (c - 3) * (score - 600000) / 200000);
  return 0;
}
```

> - Các chart `SP` và chart đặc biệt (hằng số 0) không được tính vào Reality.
> - Chỉ tính `SongRecordsV3` (Milthm 4.0+); thành tích V2 cũ sẽ bị bỏ qua.
> - Xem công thức Reality V2 cũ và thuật toán Score V3 tại [Milthm Wiki](../wiki/index.html#/).

---

## Bảng tra cứu Reality

Nhập hằng số chart để xem điểm tối thiểu cần đạt cho từng mức Reality đơn:

<div id="reality-calculator-widget"></div>

---

## Câu hỏi thường gặp

### Nhấn «Tạo ảnh» nhưng không có phản hồi

- Kiểm tra kết nối mạng và thử lại sau.
- Trình duyệt có thể đang chặn cửa sổ bật lên (tab mới); hãy cho phép pop-up cho trang này.
- Nên dùng phiên bản mới của Chrome, Edge, Firefox hoặc Safari.

### Không tìm thấy tệp hoặc thư mục lưu

Xem lại [Đường dẫn tệp lưu](#đường-dẫn-tệp-lưu) và đảm bảo game từ bản 3.2+ trở lên và đã được mở ít nhất một lần.

### Android báo không có quyền truy cập

- Khuyến nghị dùng [MT Manager](https://mt2.cn/) và dán trực tiếp đường dẫn vào thanh địa chỉ.
- Hoặc mở ứng dụng «Tệp» gốc của hệ thống để sao chép thư mục `data` ra bộ nhớ trong.
- Nếu vẫn bị hạn chế, hãy kết nối máy tính hoặc dùng [Shizuku](https://shizuku.rikka.app/download/) để cấp quyền ADB không dây (Android 11+).

### iOS: không thấy thư mục Milthm

Kiểm tra trong ứng dụng Tệp xem mục «Trên iPhone của tôi» có đang bị ẩn không.

### Cách sao lưu / khôi phục tệp lưu

- **Sao lưu**: sao chép toàn bộ thư mục `data` sang vị trí khác.
- **Khôi phục**: chép đè bản sao lưu vào thư mục gốc.
- **Khôi phục từ ảnh PNG**: tải ảnh bảng điểm lên [Trình chỉnh sửa tệp lưu](../prefedit.html) và nhấn tải về để tạo `saves.db` (không bao gồm tiến độ cốt truyện).

---

## Quyền riêng tư

- Tệp lưu, JSON và ảnh bảng điểm đều được xử lý cục bộ hoàn toàn trong trình duyệt.
- Token Milkloud chỉ lưu trong `localStorage` của trình duyệt và chỉ gửi trực tiếp tới API chính thức của Milkloud.
- Trang web sử dụng Google Analytics để thống kê lượt truy cập.

---

## Cơ chế trò chơi (Milthm Wiki)

[Milthm Wiki](../wiki/index.html#/) tích hợp sẵn (hiện bằng tiếng Trung) cung cấp thông tin chi tiết hơn:

- [Công thức Reality và thuật toán Score V3](../wiki/index.html#/)
- Phán định nốt, xếp hạng, trạng thái hoàn thành
- Sweet Dream, Garden, cách mở khóa bài hát ẩn
- [Bảng hằng số](../wiki/index.html#/table) · [Thông tin bài hát](../wiki/index.html#/songs) · [Thống kê nhạc sĩ](../wiki/index.html#/artist) · [Thống kê charter](../wiki/index.html#/charter) · [Thống kê họa sĩ](../wiki/index.html#/illustrator) · [Bài hát độc quyền](../wiki/index.html#/original)

Tài nguyên ngoài: [Wiki chính thức (English)](https://milthm.com/wiki/en/manual/features) · [Fandom](https://milthm.fandom.com/wiki/Game_Mechanics) · [Wikiwiki (JP)](https://wikiwiki.jp/milthm/)

Ủng hộ phát triển Milthm: [GitHub Sponsors](https://github.com/sponsors/morizerodev/) · [Afdian](https://afdian.com/a/morizero)

---

## Liên hệ

- **Nhóm QQ Mhtlim#√-1**: [375882310](https://qm.qq.com/q/Utb6sNDvki)
- **Nhóm QQ Milthm#Φ**: [678471942](https://qm.qq.com/q/fIErsKKz3a)
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
- **GitHub**: [mkzi-nya/milthm-calculator-web](https://github.com/mkzi-nya/milthm-calculator-web) (bản dịch nằm tại `usage/docs/`)
