# Содержание

- Игровые механики
  - [Официальное руководство](https://milthm.com/wiki/en/manual/features)
  - [Формула Reality](#reality-calculation)
  - [Score V3 и судейство](#note-judgement)
  - [Lustrous Dream и Сад](#garden)
  - [Разблокировка скрытых треков](#hidden-song-unlock)
  - [Основные обновления](#version-highlights)
- Разделы
  - [Список треков](./index.html#/songs) · [Таблица констант](./index.html#/table) · [По константе](./index.html#/table-c) · [Таблица Reality](./index.html#/reality)
  - [Оригиналы](./index.html#/original) · [Исполнители](./index.html#/artist) · [Чартеры](./index.html#/charter) · [Иллюстраторы](./index.html#/illustrator)
- [Сайты](#milthm-related-sites) · [Файлы сохранений](#save-file-info) · [Контакты](#contact-us)

---

### Формула Reality <a id="reality-calculation"></a>

Итоговый Reality — среднее 20 лучших результатов (`Best 20`):

$$
rlt = \sum_{i=1}^{20} \frac{single.rlt(i)}{20}
$$

- **Правила v4.0+ / v6.0+**: результаты до v4.0 не учитываются. Начиная с **v6.0.1**, многопальцевые чарты **Mania** выделены в отдельную систему констант и исключены из Reality V3.
- **Онлайн-Reality**: в **Milkloud** статистика разделена на `TouchMode` и `KeyboardMode`.
- **Значки AP**: `< 6.0` (0★), `6.0–<9.0` (1★), `9.0–<12.0` (2★), `≥ 12.0` (3★).

---

### Score V3 и судейство <a id="note-judgement"></a>

| Exact | Perfect | Great | Good | Bad | Miss |
|-|-|-|-|-|-|
| ±35ms | ±35–70ms | ±70–105ms | ±105–140ms | ±140–155ms | >155ms |

- **Ноты-молнии (Lightning Notes, v6.0.1+)**: касание или удержание в зоне до/на линии судейства даёт **Lightning Miss**; если не касаться ноты до `+32 мс`, засчитывается **Lightning Exact**.

---

### Lustrous Dream и Сад <a id="garden"></a>

- В **v6.0.1** максимальный уровень Сада повышен до **26**, лимит капель — до **5.5**, добавлена механика **мутаций** и новые растения (Lv.23 / Lv.25).
- [Планировщик сада](./garden.html)

---

### Разблокировка скрытых треков <a id="hidden-song-unlock"></a>

- **Regnaissance**: в *HYPER MEMORIES* не нажимайте ноты при появлении чёрно-белой Susan; когда она станет цветной, доиграйте со счётом > 0.
- **Contrasty Angeles**: прочитайте гл. 1 разд. 6, затем держите Full Combo на чёрно-белой Susan в *HYPER MEMORIES*; после покраснения пропускайте ноты, сохранив счёт > 0.
- **Dogbite (SP)**: получите A+ на *Dogbite [CB]*, затем пройдите кошачью секцию *Oiiaioooooiai* на Full Combo.
- **靈**: сыграйте *Sakuyahime* в режиме Lustrous Dream за **Asagi Honoka (浅仪洸花)**.
- **Fantasia Sonata Arcadia**: откройте *Brightened Demonios* и *Myth compiler*, прочитайте эпилог.
- **La Fouldre**: пройдите *Σquinoχ* и продвиньтесь по сюжету 2-й главы.

---

### Основные обновления <a id="version-highlights"></a>

- **v6.0.1 – v6.0.5** (июль 2026): 2-я глава сюжета **An Arcadia Born of You**, *Daisy*, *Tsukuyomi*, Сад Lv.26 и мутации, **ноты-молнии**, **онлайн-Reality**, система **Mania**, перенос *九蓮寶燈* в *Void Reflection*, удаление *逆飛雨* и *瑠璃色*.
- **v5.3.0**: *九蓮寶燈*, *白色の夢で。*, *Class Memories*, *KAEDE*, Сад Lv.22.
- **v4.0 – v4.3.0**: 1-я побочная глава, Lustrous Dream и Сад, Score V3 / Reality V3, Milkloud, *Void Reflection*.

---

### Сайты, сохранения и контакты <a id="milthm-related-sites"></a> <a id="save-file-info"></a> <a id="contact-us"></a>

- **[Официальная Wiki](https://milthm.com/wiki/en/manual/features)** · **[Fandom](https://milthm.fandom.com/wiki/Game_Mechanics)** · **[Moegirlpedia](https://mzh.moegirl.org.cn/Milthm)** · **[Wikiwiki](https://wikiwiki.jp/milthm/)**
- **Калькулятор Milthm**: [mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- `saves.db` (таблица `kv`) / `data.db` (таблица `scores`)
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
