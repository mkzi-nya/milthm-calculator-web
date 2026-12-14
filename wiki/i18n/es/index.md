# Índice

- Mecánicas del juego
  - [Manual oficial](https://milthm.com/wiki/en/manual/features)
  - [Fórmula de Reality](#reality-calculation)
  - [Score V3 y Juicio de notas](#note-judgement)
  - [Lustrous Dream y Jardín](#garden)
  - [Desbloqueo de canciones ocultas](#hidden-song-unlock)
  - [Actualizaciones recientes](#version-highlights)
- Directorios
  - [Canciones](./index.html#/songs) · [Constantes](./index.html#/table) · [Por constante](./index.html#/table-c) · [Tabla Reality](./index.html#/reality)
  - [Originales](./index.html#/original) · [Artistas](./index.html#/artist) · [Charters](./index.html#/charter) · [Ilustradores](./index.html#/illustrator)
- [Sitios relacionados](#milthm-related-sites) · [Archivos de guardado](#save-file-info) · [Contacto](#contact-us)

---

### Fórmula de Reality <a id="reality-calculation"></a>

El Reality total es el promedio de tus 20 mejores puntuaciones individuales (`Best 20`):

$$
rlt = \sum_{i=1}^{20} \frac{single.rlt(i)}{20}
$$

- **Reglas v4.0+ / v6.0+**: las puntuaciones anteriores a v4.0 ya no cuentan. Desde **v6.0.1**, los charts **Mania** (multidedo) tienen constantes separadas y no cuentan para Reality V3.
- **Reality en línea**: con **Milkloud**, se separa entre `TouchMode` y `KeyboardMode`.
- **Estrellas AP**: `< 6.0` (0★), `6.0–<9.0` (1★), `9.0–<12.0` (2★), `≥ 12.0` (3★).

---

### Score V3 y Juicio de notas <a id="note-judgement"></a>

| Exact | Perfect | Great | Good | Bad | Miss |
|-|-|-|-|-|-|
| ±35ms | ±35–70ms | ±70–105ms | ±105–140ms | ±140–155ms | >155ms |

- **Notas Relámpago (Lightning Notes, v6.0.1+)**: tocar antes/en la línea registra **Lightning Miss**; no tocarlas hasta `+32 ms` otorga **Lightning Exact**.

---

### Lustrous Dream y Jardín <a id="garden"></a>

- En **v6.0.1**, el nivel máximo del Jardín subió a **26**, la capacidad de gotas a **5.5**, y se añadió la mecánica de **Mutación** con nuevos cultivos (Nv.23 / Nv.25).
- [Planificador del Jardín](./garden.html)

---

### Desbloqueo de canciones ocultas <a id="hidden-song-unlock"></a>

- **Regnaissance**: en *HYPER MEMORIES*, no golpees ninguna nota mientras Susan está en blanco y negro; al volver a color, termina con puntuación > 0.
- **Contrasty Angeles**: lee Cap. 1 Sec. 6, mantén Full Combo durante Susan en blanco y negro en *HYPER MEMORIES*, y tras volverse roja falla el resto manteniendo puntuación > 0.
- **Dogbite (SP)**: obtén A+ en *Dogbite [CB]* y logra Full Combo en la sección de gatos de *Oiiaioooooiai*.
- **靈**: juega *Sakuyahime* en modo Lustrous Dream con **Asagi Honoka (浅仪洸花)**.
- **Fantasia Sonata Arcadia**: desbloquea *Brightened Demonios* y *Myth compiler* y lee el Epílogo.
- **La Fouldre**: completa *Σquinoχ* y avanza en la historia del Cap. 2.

---

### Actualizaciones recientes <a id="version-highlights"></a>

- **v6.0.1 – v6.0.5** (julio 2026): Cap. 2 **An Arcadia Born of You**, *Daisy*, *Tsukuyomi*, Jardín Nv.26 y mutaciones, **Lightning Notes**, **Reality en línea**, constantes **Mania**, *九蓮寶燈* movida a *Void Reflection*, retirada de *逆飛雨* y *瑠璃色*.

---

### Sitios relacionados, guardados y contacto <a id="milthm-related-sites"></a> <a id="save-file-info"></a> <a id="contact-us"></a>

- **[Wiki oficial](https://milthm.com/wiki/en/manual/features)** · **[Fandom](https://milthm.fandom.com/wiki/Game_Mechanics)** · **[Moegirlpedia](https://mzh.moegirl.org.cn/Milthm)** · **[Wikiwiki](https://wikiwiki.jp/milthm/)**
- **Calculadora Milthm**: [mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- `saves.db` (tabla `kv`) / `data.db` (tabla `scores`)
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
