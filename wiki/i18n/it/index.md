# Indice

- Meccaniche di gioco
  - [Manuale ufficiale](https://milthm.com/wiki/en/manual/features)
  - [Formula Reality](#reality-calculation)
  - [Score V3 e Giudizi](#note-judgement)
  - [Lustrous Dream e Giardino](#garden)
  - [Sblocco brani nascosti](#hidden-song-unlock)
  - [Aggiornamenti recenti](#version-highlights)
- Elenchi
  - [Brani](./index.html#/songs) · [Costanti](./index.html#/table) · [Per costante](./index.html#/table-c) · [Tabella Reality](./index.html#/reality)
  - [Originali](./index.html#/original) · [Artisti](./index.html#/artist) · [Charter](./index.html#/charter) · [Illustratori](./index.html#/illustrator)
- [Siti correlati](#milthm-related-sites) · [Salvataggi](#save-file-info) · [Contatti](#contact-us)

---

### Formula Reality <a id="reality-calculation"></a>

Il Reality totale è la media dei 20 migliori punteggi singoli (`Best 20`):

$$
rlt = \sum_{i=1}^{20} \frac{single.rlt(i)}{20}
$$

- **Regole v4.0+ / v6.0+**: i punteggi precedenti alla v4.0 non contano più. Dalla **v6.0.1**, i chart **Mania** (multi-dito) hanno costanti separate e sono esclusi dal Reality V3.
- **Reality online**: con **Milkloud**, è separato tra `TouchMode` e `KeyboardMode`.
- **Stelle AP**: `< 6.0` (0★), `6.0–<9.0` (1★), `9.0–<12.0` (2★), `≥ 12.0` (3★).

---

### Score V3 e Giudizi <a id="note-judgement"></a>

| Exact | Perfect | Great | Good | Bad | Miss |
|-|-|-|-|-|-|
| ±35ms | ±35–70ms | ±70–105ms | ±105–140ms | ±140–155ms | >155ms |

- **Note Fulmine (Lightning Notes, v6.0.1+)**: toccare nella zona prima/sulla linea registra **Lightning Miss**; non toccare fino a `+32 ms` assegna **Lightning Exact**.

---

### Lustrous Dream e Giardino <a id="garden"></a>

- Nella **v6.0.1**, il livello massimo del Giardino è salito a **26**, il limite gocce a **5.5**, ed è stata aggiunta la meccanica **Mutazione** con nuove colture (Lv.23 / Lv.25).
- [Pianificatore Giardino](./garden.html)

---

### Sblocco brani nascosti <a id="hidden-song-unlock"></a>

- **Regnaissance**: in *HYPER MEMORIES*, non colpire note mentre Susan è in bianco e nero; quando torna a colori, completa con punteggio > 0.
- **Contrasty Angeles**: leggi Cap. 1 Sez. 6, mantieni Full Combo durante Susan in bianco e nero in *HYPER MEMORIES*, poi manca il resto mantenendo punteggio > 0.
- **Dogbite (SP)**: ottieni almeno A su *Dogbite [CB]* e fai Full Combo nella sezione dei gatti di *Oiiaioooooiai*.
- **靈**: gioca *Sakuyahime* in modalità Lustrous Dream con **Asagi Honoka (浅仪洸花)**.
- **Fantasia Sonata Arcadia**: sblocca *Brightened Demonios* e *Myth compiler* e leggi l'Epilogo.
- **La Fouldre**: completa *Σquinoχ* e avanza nella storia del Cap. 2.

---

### Aggiornamenti recenti <a id="version-highlights"></a>

- **v6.0.1 – v6.0.5** (luglio 2026): Cap. 2 **An Arcadia Born of You**, *Daisy*, *Tsukuyomi*, Giardino Lv.26 e mutazioni, **Lightning Notes**, **Reality online**, costanti **Mania**, *九蓮寶燈* spostata in *Void Reflection*, rimozione di *逆飛雨* e *瑠璃色*.

---

### Siti correlati, salvataggi e contatti <a id="milthm-related-sites"></a> <a id="save-file-info"></a> <a id="contact-us"></a>

- **[Wiki ufficiale](https://milthm.com/wiki/en/manual/features)** · **[Fandom](https://milthm.fandom.com/wiki/Game_Mechanics)** · **[Moegirlpedia](https://mzh.moegirl.org.cn/Milthm)** · **[Wikiwiki](https://wikiwiki.jp/milthm/)**
- **Calcolatore Milthm**: [mkzi-nya.github.io](https://mkzi-nya.github.io/milthm-calculator-web/)
- `saves.db` (tabella `kv`) / `data.db` (tabella `scores`)
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
