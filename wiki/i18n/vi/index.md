# Mục lục

- Cơ chế trò chơi
  - [Hướng dẫn chính thức](https://milthm.com/wiki/en/manual/features)
  - [Công thức Reality](#reality-calculation)
  - [Score V3 & Phán quyết](#note-judgement)
  - [Lustrous Dream & Khu vườn](#garden)
  - [Cách mở khóa bài ẩn](#hidden-song-unlock)
  - [Cập nhật nổi bật](#version-highlights)
- Danh mục
  - [Danh sách bài hát](./index.html#/songs) · [Bảng hằng số](./index.html#/table) · [Theo hằng số](./index.html#/table-c) · [Bảng Reality](./index.html#/reality)
  - [Nhạc độc quyền](./index.html#/original) · [Nhạc sĩ](./index.html#/artist) · [Charter](./index.html#/charter) · [Họa sĩ](./index.html#/illustrator)
- [Liên kết](#milthm-related-sites) · [Tệp lưu](#save-file-info) · [Liên hệ](#contact-us)

---

### Công thức Reality <a id="reality-calculation"></a>

Tổng Reality là trung bình 20 bài cao nhất (`Best 20`):

$$
rlt = \sum_{i=1}^{20} \frac{single.rlt(i)}{20}
$$

- **Quy tắc v4.0+ / v6.0+**: điểm trước v4.0 không còn tính vào Reality V3. Từ **v6.0.1**, chart đa ngón **Mania** dùng hệ hằng số riêng và không tính vào Reality V3.
- **Reality trực tuyến**: khi đăng nhập **Milkloud**, tách riêng `TouchMode` và `KeyboardMode`.
- **Huy hiệu sao AP**: `< 6.0` (0★), `6.0–<9.0` (1★), `9.0–<12.0` (2★), `≥ 12.0` (3★).

---

### Score V3 & Phán quyết <a id="note-judgement"></a>

| Exact | Perfect | Great | Good | Bad | Miss |
|-|-|-|-|-|-|
| ±35ms | ±35–70ms | ±70–105ms | ±105–140ms | ±140–155ms | >155ms |

- **Note Sét (Lightning Notes, v6.0.1+)**: chạm vào vùng phán quyết trước/tại vạch sẽ tính **Lightning Miss**; không chạm qua `+32 ms` sẽ tính **Lightning Exact**.

---

### Lustrous Dream & Khu vườn <a id="garden"></a>

- Ở **v6.0.1**, cấp tối đa của Khu vườn tăng lên **26**, giới hạn giọt sương lên **5.5**, bổ sung cơ chế **Đột biến (Mutation)** cùng cây trồng mới (Cấp 23 / Cấp 25).
- [Lập kế hoạch Vườn](./garden.html)

---

### Cách mở khóa bài ẩn <a id="hidden-song-unlock"></a>

- **Regnaissance**: chơi *HYPER MEMORIES*, khi Susan đen trắng xuất hiện hãy **không chạm note nào**; khi chuyển màu trở lại hãy hoàn thành với điểm > 0.
- **Contrasty Angeles**: đọc Chương 1 Mục 6, giữ Full Combo khi Susan đen trắng xuất hiện trong *HYPER MEMORIES*; sau khi chuyển đỏ hãy bỏ qua các note còn lại và giữ điểm > 0.
- **Dogbite (SP)**: đạt A trở lên ở *Dogbite [CB]*, rồi chơi *Oiiaioooooiai* và giữ Full Combo khi note biến thành mèo.
- **靈**: chơi *Sakuyahime* ở chế độ Lustrous Dream với nhân vật **Asagi Honoka (浅仪洸花)**.
- **Fantasia Sonata Arcadia**: mở khóa *Brightened Demonios* và *Myth compiler* rồi đọc phần Kết.
- **La Fouldre**: hoàn thành *Σquinoχ* và tiến triển cốt truyện Chương 2.

---

### Cập nhật nổi bật <a id="version-highlights"></a>

- **v6.0.1 – v6.0.5** (7/2026): Chương 2 **An Arcadia Born of You**, *Daisy*, *Tsukuyomi*, Khu vườn cấp 26 & đột biến, **Lightning Notes**, **Reality trực tuyến**, hệ hằng số **Mania**, chuyển *九蓮寶燈* sang *Void Reflection*, gỡ *逆飛雨* và *瑠璃色*.

---

### Liên kết, tệp lưu & liên hệ <a id="milthm-related-sites"></a> <a id="save-file-info"></a> <a id="contact-us"></a>

- **[Wiki chính thức](https://milthm.com/wiki/en/manual/features)** · **[Fandom](https://milthm.fandom.com/wiki/Game_Mechanics)** · **[Moegirlpedia](https://mzh.moegirl.org.cn/Milthm)** · **[Wikiwiki](https://wikiwiki.jp/milthm/)**
- **Trình tính điểm Milthm**: [mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- `saves.db` (bảng `kv`) / `data.db` (bảng `scores`)
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
