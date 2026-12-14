# Milkloud Token Guide

> Using a Milkloud token lets you fetch your Best 20 play records directly inside MilthmCalc without manually extracting `saves.db`.

## 1. Choose Your Region & Create a Token

Open the token creation page for your Milkloud region (the required scopes are pre-selected):

- **Global (`milkloud.milthm.com`)**:
  [Create Token on milkloud.milthm.com](https://milkloud.milthm.com/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)
- **Mainland China (`milkloud.milthm.cn`)**:
  [Create Token on milkloud.milthm.cn](https://milkloud.milthm.cn/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)

Make sure both scopes are checked:
- `profile` (read basic account info)
- `milthm:stats:best_performance` (read Best 20 performance records)

Enter a token name and click **"Create Token"**.

## 2. Copy the Authorization Header

After creating the token, click **"Copy Authorization Header"**.

MilthmCalc accepts any of the following formats:
- Full header: `Authorization: Basic <credential>`
- With prefix: `Basic <credential>`
- Raw credential only: `<credential>`

## 3. Add & Verify the Token

1. Return to the [MilthmCalc Homepage](../index.html).
2. In the **"Milkloud Token"** card, click **"Manage token"**.
3. Set **API Address** to match the region where you created the token (`milkloud.milthm.com` or `milkloud.milthm.cn`).
4. Paste the copied header into the input field and click **"Add and verify"**.

> **Privacy:** Tokens are saved only in your browser's `localStorage` and are sent directly to the official Milkloud API — never to any third-party server. You can delete a token here or revoke it on Milkloud at any time.

## 4. Select Play Record Preference & Fetch Records

| Mode | Behavior |
|-|-|
| **Auto** | Compares Touch and Keyboard Reality and picks whichever is higher |
| **Touch** | Uses Touch B20 records only |
| **Keyboard** | Uses Keyboard B20 records only |
| **Mixed** | Merges Touch and Keyboard records (keeping the best score per chart) and takes the top 20 |

Click **"Get play records"** on the homepage. Your data will be imported and parsed automatically so you can generate score sheets right away.

## Troubleshooting

- **HTTP 401 / verification failed**: Confirm that the selected API host (`.com` vs `.cn`) matches the site where the token was created and that it has not been revoked.
- **No available B20 records**: Check that `milthm:stats:best_performance` was enabled when creating the token, or try switching your play record preference.
- **Network timeout**: Wait a moment and retry; the client automatically retries transient errors up to 3 times.
