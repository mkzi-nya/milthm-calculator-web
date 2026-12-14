# Guida all'uso di MilthmCalc

> MilthmCalc è un calcolatore fan-made per Milthm e non è affiliato con Morizero.
> Tutta l'analisi dei salvataggi avviene localmente nel browser: i tuoi file non vengono caricati su alcun server.
>
> *Questa traduzione potrebbe essere leggermente meno recente rispetto alla [versione in cinese semplificato](./usage.html?lang=zh).*

## Indice

- [Avvio rapido](#avvio-rapido)
- [Formati di file supportati](#formati-di-file-supportati)
- [Percorsi dei file di salvataggio](#percorsi-dei-file-di-salvataggio)
- [Percorsi di salvataggio legacy](#percorsi-di-salvataggio-legacy)
- [Generazione delle immagini punteggio](#generazione-delle-immagini-punteggio)
- [Calcolo del Reality](#calcolo-del-reality)
- [Tabella di riferimento Reality](#tabella-di-riferimento-reality)
- [Domande frequenti](#domande-frequenti)
- [Privacy](#privacy)
- [Meccaniche di gioco (Milthm Wiki)](#meccaniche-di-gioco-milthm-wiki)
- [Contatti](#contatti)

---



## Avvio rapido

La homepage offre tre modi per importare i tuoi punteggi:

1. **Carica file di salvataggio (consigliato)**: clicca **«Carica file»** e seleziona `saves.db` dalla cartella dati del gioco.
2. **Token Milkloud**: nella scheda «Token Milkloud», clicca **«Gestisci token»**, aggiungi il token e poi clicca **«Ottieni record di gioco»** per recuperare online il tuo B20. Vedi la [Guida al Token Milkloud](./milkloud.html?lang=it).
3. **Incolla dati**: incolla il JSON di salvataggio (contenente `SongRecordsV3`) nella casella di testo e clicca **«Analizza»**.

Al termine vengono mostrati nome giocatore, Reality e schede ordinate per Reality singolo. Usa **«Aumenta / Riduci colonna»** per regolare le colonne.

---

## Formati di file supportati

| File | Origine | Note |
|-|-|-|
| `saves.db` | Cartella dati del gioco | **Consigliato**. Legge `PlayerFileV2` / `PlayerFile` dalla tabella `kv` |
| `data.db` | Cartella dati del gioco | Cronologia partite. Genera anche grafico andamento Reality e radar abilità |
| `.png` | Schede generate da questo sito | I dati sono incorporati in coda al PNG e possono essere ricaricati |
| `.json` / `.txt` | Esportazione manuale | JSON di salvataggio contenente `SongRecordsV3` |
| `.xml` | Android `shared_prefs` (legacy) | Legge `<string name="PlayerFile">` |
| `prefs` | Linux (legacy) | Legge `PlayerFile` in Base64 |
| `.reg` | Registro di Windows (legacy) | Legge `PlayerFile_h…` in esadecimale |

> **Nota:** `data.db` contiene solo partite registrate dopo l'aggiornamento `3.2` e non distingue i punteggi V3 (Milthm 4.0+). Preferisci `saves.db`.

---

## Percorsi dei file di salvataggio

> La cartella seguente è indicata come `MilthmDataDirectory`. Dalla versione 3.2+, avvia il gioco almeno una volta per crearla.

- **Android (TapTap)**
  ```text
  /storage/emulated/0/Android/data/game.taptap.morizero.milthm/files/data/
  ```
- **Android (Google Play)**
  ```text
  /storage/emulated/0/Android/data/com.morizero.milthm/files/data/
  ```
- **iOS / iPadOS**: apri la cartella Milthm in «Su iPhone» nell'app [File](https://support.apple.com/102570):
  ```text
  /data/
  ```
  > Se «Su iPhone» non è visibile, riattivalo dal menu `···` nella schermata iniziale di File.
- **Windows**: inserisci nella barra degli indirizzi di Esplora file:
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

Video dimostrativi: [Android](https://mkzi-nya.github.io/milthm-calculator-web/files/android.mp4) · [iOS](https://mkzi-nya.github.io/milthm-calculator-web/files/ios.mp4)

### File nella cartella dati

| File | Contenuto |
|-|-|
| `saves.db` | Salvataggio di gioco: progressi e migliori punteggi per chart (JSON nella tabella `kv`) |
| `data.db` | Ogni partita inviata correttamente; fonte della classifica locale |

---

## Percorsi di salvataggio legacy

Se il salvataggio attuale non viene analizzato, prova a estrarre manualmente dai percorsi precedenti:

| Piattaforma | Percorso |
|-|-|
| Android (TapTap) | `/data/user/0/game.taptap.morizero.milthm/shared_prefs/` |
| Android (Google Play) | `/data/user/0/com.morizero.milthm/shared_prefs/` |
| iOS | `Milthm/Data/Library/Preferences` |
| Windows | Registro `HKEY_CURRENT_USER\Software\Morizero\Milthm\` (esporta `.reg`) |
| macOS | `~/Library/Preferences` |
| Linux | `~/.config/unity3d/Morizero/Milthm/` (file `prefs`) |

> L'accesso a `/data/user/0/` su Android richiede solitamente root o ADB.

---

## Generazione delle immagini punteggio

Dopo l'analisi sono disponibili due stili:

- **Genera immagine**: tema MilAerno (progettato da xzadudu179). Apre una pagina interattiva in una nuova scheda con:
  - Cambio sfondo e regolazione oscuramento
  - Controlli di scala e larghezza
  - Modalità compatibile (risolve i blocchi sfumati sui punteggi AP / R in alcuni browser)
  - Stampa / copia dati utente / esportazione PNG ad alta risoluzione
- **Genera immagine (legacy)**: stile Canvas classico scaricato direttamente come PNG.

### Impostazioni immagine

Clicca **«Impostazioni»** per personalizzare:

| Opzione | Descrizione |
|-|-|
| Numero di carte | Numero di chart mostrati (predefinito 22; i primi 20 sono B20, il resto in OVERFLOW) |
| Cambia immagine di sfondo | Usa un'immagine locale come sfondo |
| Mostra chart esclusi dal Reality | Aggiunge chart con costante 0 (es. SP) nella sezione EXTRAS |
| Costanti Pesce d'Aprile | Mostra costanti dell'evento e Reality ×20 |
| Mostra solo AP | Mostra solo punteggi All Perfect o teorici |

### Come leggere una scheda

- `CB 12.3 > 13.80`: difficoltà, costante chart e Reality singolo
- `>> Goal: 1003500`: punteggio richiesto per aumentare di +0.01 il Reality mostrato (2 decimali); `No remaining` indica che il chart non può più aumentarlo
- I PNG generati contengono i dati del salvataggio e possono essere ricaricati qui o nell'[Editor salvataggi](../prefedit.html)

---

## Calcolo del Reality

Il Reality del giocatore è la media dei 20 migliori Reality singoli (B20); gli slot mancanti valgono 0:

$$
\text{Reality} = \frac{1}{20}\sum_{i=1}^{20} \text{rlt}_i
$$

Reality singolo (Score V3; $s$ = punteggio, $c$ = costante):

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

> - I chart `SP` e speciali (costante 0) non concorrono al Reality.
> - Viene usato solo `SongRecordsV3` (Milthm 4.0+); i record V2 precedenti vengono ignorati.
> - Per la formula V2 e l'algoritmo Score V3 consulta la [Milthm Wiki](../wiki/index.html#/).

---

## Tabella di riferimento Reality

Inserisci una costante chart per visualizzare il punteggio minimo per ciascun valore di Reality:

<div id="reality-calculator-widget"></div>

---

## Domande frequenti

### Non succede nulla cliccando «Genera immagine»

- Verifica la connessione e riprova.
- Il browser potrebbe bloccare l'apertura della nuova scheda: consenti i pop-up per questo sito.
- Usa Chrome, Edge, Firefox o Safari aggiornati.

### Non trovo il file o la cartella di salvataggio

Controlla [Percorsi dei file di salvataggio](#percorsi-dei-file-di-salvataggio) e assicurati che il gioco sia alla versione 3.2+ e sia stato avviato almeno una volta.

### Android segnala permessi negati

- Usa [MT Manager](https://mt2.cn/) inserendo il percorso direttamente nella barra superiore.
- In alternativa copia la cartella `data` nella memoria interna tramite l'app «File» di sistema.
- Se bloccato, collega il dispositivo a un PC o usa [Shizuku](https://shizuku.rikka.app/download/) per ADB wireless (Android 11+).

### iOS: la cartella Milthm non compare

Verifica che «Su iPhone» non sia nascosto nell'app File.

### Come fare backup / ripristino del salvataggio

- **Backup**: copia l'intera cartella `data` altrove.
- **Ripristino**: sovrascrivi i file originali con la copia di backup.
- **Da un PNG**: carica l'immagine nell'[Editor salvataggi](../prefedit.html) e scarica `saves.db` (i progressi della storia non sono inclusi).

---

## Privacy

- Salvataggi, JSON e immagini vengono elaborati esclusivamente in locale nel tuo browser.
- I token Milkloud restano nel `localStorage` del browser e vengono inviati solo all'API ufficiale di Milkloud.
- Il sito utilizza Google Analytics per le statistiche di visita.

---

## Meccaniche di gioco (Milthm Wiki)

La [Milthm Wiki](../wiki/index.html#/) integrata (attualmente in cinese) raccoglie la documentazione completa:

- [Formule Reality e algoritmo Score V3](../wiki/index.html#/)
- Giudizi note, valutazioni, stati di completamento
- Sweet Dream, Garden e sblocco canzoni nascoste
- [Tabella costanti](../wiki/index.html#/table) · [Brani](../wiki/index.html#/songs) · [Artisti](../wiki/index.html#/artist) · [Charter](../wiki/index.html#/charter) · [Illustratori](../wiki/index.html#/illustrator) · [Brani esclusivi](../wiki/index.html#/original)

Risorse esterne: [Wiki ufficiale (English)](https://milthm.com/wiki/en/manual/features) · [Fandom](https://milthm.fandom.com/wiki/Game_Mechanics) · [Wikiwiki (JP)](https://wikiwiki.jp/milthm/)

Supporta lo sviluppo di Milthm: [GitHub Sponsors](https://github.com/sponsors/morizerodev/) · [Afdian](https://afdian.com/a/morizero)

---

## Contatti

- **Gruppo QQ Mhtlim#√-1**: [375882310](https://qm.qq.com/q/Utb6sNDvki)
- **Gruppo QQ Milthm#Φ**: [678471942](https://qm.qq.com/q/fIErsKKz3a)
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
- **GitHub**: [mkzi-nya/milthm-calculator-web](https://github.com/mkzi-nya/milthm-calculator-web) (traduzioni in `usage/docs/`)
