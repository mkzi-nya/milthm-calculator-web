# Guida al Token Milkloud

> Un token Milkloud permette di recuperare i tuoi migliori 20 punteggi direttamente in MilthmCalc senza estrarre manualmente `saves.db`.

## 1. Scegli la regione e crea un token

Apri il link corrispondente al tuo account Milkloud (i permessi richiesti sono già selezionati):

- **Globale (`milkloud.milthm.com`)**:
  [Crea token su milkloud.milthm.com](https://milkloud.milthm.com/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)
- **Cina continentale (`milkloud.milthm.cn`)**:
  [Crea token su milkloud.milthm.cn](https://milkloud.milthm.cn/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)

Verifica che entrambi gli scope siano selezionati:
- `profile` (lettura profilo base)
- `milthm:stats:best_performance` (lettura migliori 20 punteggi)

Inserisci un nome e clicca **«Create Token»**.

## 2. Copia l'intestazione Authorization

Clicca **«Copy Authorization Header»**.

MilthmCalc accetta uno qualsiasi di questi formati:
- Intestazione completa: `Authorization: Basic <credenziale>`
- Con prefisso: `Basic <credenziale>`
- Solo credenziale: `<credenziale>`

## 3. Aggiungi e verifica il token

1. Torna alla [homepage di MilthmCalc](../index.html).
2. Nella scheda **«Token Milkloud»**, clicca **«Gestisci token»**.
3. Imposta **«Indirizzo API»** sullo stesso server usato al punto 1 (`milkloud.milthm.com` o `milkloud.milthm.cn`).
4. Incolla il token e clicca **«Aggiungi e verifica»**.

> **Privacy:** i token vengono salvati esclusivamente nel `localStorage` del tuo browser e inviati solo all'API ufficiale di Milkloud.

## 4. Scegli la preferenza e scarica i record

| Modalità | Comportamento |
|-|-|
| **Auto** | Confronta il Reality Touch e Tastiera e seleziona il più alto |
| **Touch** | Solo i record B20 Touch |
| **Tastiera** | Solo i record B20 da tastiera (Keyboard) |
| **Misto** | Unisce entrambi (mantenendo il miglior punteggio per chart) e prende i primi 20 |

Clicca **«Ottieni record di gioco»** nella homepage: i dati verranno importati e analizzati automaticamente.

## Risoluzione problemi

- **401 / verifica fallita**: controlla che l'indirizzo API (`.com` / `.cn`) corrisponda e che il token non sia stato revocato.
- **Nessun record B20 disponibile**: verifica lo scope `milthm:stats:best_performance` o cambia la preferenza di modalità.
