# Guía de uso de MilthmCalc

> MilthmCalc es una calculadora creada por fans para Milthm y no está afiliada con Morizero.
> Todo el procesamiento de partidas guardadas se realiza localmente en tu navegador; nunca se suben archivos a ningún servidor.
>
> *Esta traducción puede ir ligeramente por detrás de la [versión en chino simplificado](./usage.html?lang=zh).*

## Índice

- [Inicio rápido](#inicio-rápido)
- [Formatos de archivo compatibles](#formatos-de-archivo-compatibles)
- [Ubicación de los archivos de guardado](#ubicación-de-los-archivos-de-guardado)
- [Rutas de guardado antiguas](#rutas-de-guardado-antiguas)
- [Generar imágenes de resultados](#generar-imágenes-de-resultados)
- [Cómo se calcula Reality](#cómo-se-calcula-reality)
- [Tabla de referencia de Reality](#tabla-de-referencia-de-reality)
- [Preguntas frecuentes](#preguntas-frecuentes)
- [Privacidad](#privacidad)
- [Mecánicas del juego (Milthm Wiki)](#mecánicas-del-juego-milthm-wiki)
- [Contacto](#contacto)

---



## Inicio rápido

La página principal ofrece tres formas de importar tus puntuaciones:

1. **Subir archivo de guardado (recomendado)**: haz clic en **«Subir archivo»** y selecciona `saves.db` desde la carpeta de datos del juego.
2. **Token de Milkloud**: en la tarjeta «Token de Milkloud», haz clic en **«Gestionar tokens»**, añade tu token y pulsa **«Obtener registros de juego»** para descargar tu B20 en línea. Consulta la [Guía de Token Milkloud](./milkloud.html?lang=es).
3. **Pegar datos**: pega el JSON de guardado (con `SongRecordsV3`) en el cuadro de texto y pulsa **«Analizar»**.

Tras el análisis, verás tu nombre, Reality y las tarjetas ordenadas por Reality individual. Usa **«Aumentar / Reducir columna»** para ajustar el diseño.

---

## Formatos de archivo compatibles

| Archivo | Origen | Notas |
|-|-|-|
| `saves.db` | Carpeta de datos del juego | **Recomendado**. Lee `PlayerFileV2` / `PlayerFile` en la tabla `kv` |
| `data.db` | Carpeta de datos del juego | Historial de partidas. También genera gráfico de evolución de Reality y radar |
| `.png` | Imágenes generadas en este sitio | Incluyen los datos incrustados al final y se pueden volver a subir |
| `.json` / `.txt` | Exportación manual | JSON de guardado con `SongRecordsV3` |
| `.xml` | Android `shared_prefs` (antiguo) | Lee `<string name="PlayerFile">` |
| `prefs` | Linux (antiguo) | Lee `PlayerFile` codificado en Base64 |
| `.reg` | Registro de Windows (antiguo) | Lee `PlayerFile_h…` en hexadecimal |

> **Nota:** `data.db` solo guarda partidas posteriores a la actualización `3.2` y no distingue puntuaciones V3 (Milthm 4.0+). Usa `saves.db` siempre que sea posible.

---

## Ubicación de los archivos de guardado

> La carpeta siguiente se denomina `MilthmDataDirectory`. En la versión 3.2+, inicia el juego al menos una vez para que se cree.

- **Android (TapTap)**
  ```text
  /storage/emulated/0/Android/data/game.taptap.morizero.milthm/files/data/
  ```
- **Android (Google Play)**
  ```text
  /storage/emulated/0/Android/data/com.morizero.milthm/files/data/
  ```
- **iOS / iPadOS**: abre la carpeta Milthm dentro de «En mi iPhone» en la app [Archivos](https://support.apple.com/102570):
  ```text
  /data/
  ```
  > Si no aparece «En mi iPhone», actívalo desde el menú `···` en la pantalla principal de Archivos.
- **Windows**: pega esto en la barra de direcciones del Explorador:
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

Vídeos de demostración: [Android](https://mkzi-nya.github.io/milthm-calculator-web/files/android.mp4) · [iOS](https://mkzi-nya.github.io/milthm-calculator-web/files/ios.mp4)

### Archivos en la carpeta de datos

| Archivo | Contenido |
|-|-|
| `saves.db` | Partida guardada: progreso y mejores puntuaciones por chart (JSON en la tabla `kv`) |
| `data.db` | Cada partida enviada correctamente; fuente del marcador local |

---

## Rutas de guardado antiguas

Si el guardado actual no puede analizarse, prueba a extraer datos de las rutas antiguas:

| Plataforma | Ubicación |
|-|-|
| Android (TapTap) | `/data/user/0/game.taptap.morizero.milthm/shared_prefs/` |
| Android (Google Play) | `/data/user/0/com.morizero.milthm/shared_prefs/` |
| iOS | `Milthm/Data/Library/Preferences` |
| Windows | Registro `HKEY_CURRENT_USER\Software\Morizero\Milthm\` (exportar `.reg`) |
| macOS | `~/Library/Preferences` |
| Linux | `~/.config/unity3d/Morizero/Milthm/` (archivo `prefs`) |

> El acceso a `/data/user/0/` en Android suele requerir root o ADB.

---

## Generar imágenes de resultados

Tras analizar tus datos, hay dos estilos disponibles:

- **Generar imagen**: tema MilAerno (diseñado por xzadudu179). Abre una página interactiva en una pestaña nueva con:
  - Cambio y oscurecimiento de fondo
  - Controles de escala y ancho
  - Modo compatible (evita bloques degradados en puntuaciones AP / R en ciertos navegadores)
  - Imprimir / copiar datos / guardar PNG en alta resolución
- **Generar imagen (versión anterior)**: estilo Canvas clásico descargado directamente como PNG.

### Ajustes de la imagen

Pulsa **«Configuración»** para ajustar:

| Opción | Descripción |
|-|-|
| Cantidad de tarjetas | Número de charts mostrados (por defecto 22; los 20 primeros son tu B20 y el resto aparece en OVERFLOW) |
| Cambiar imagen de fondo | Usa una imagen local como fondo |
| Mostrar charts fuera de Reality | Añade charts con constante 0 (como SP) en EXTRAS |
| Constantes de April Fools | Muestra constantes del evento y Reality ×20 |
| Mostrar solo AP | Dibuja únicamente puntuaciones All Perfect o teóricas |

### Cómo leer cada tarjeta

- `CB 12.3 > 13.80`: dificultad, constante del chart y Reality individual
- `>> Goal: 1003500`: puntuación necesaria para subir +0.01 tu Reality mostrado (2 decimales); `No remaining` indica que ya no puede subirlo más
- Los PNG generados contienen tus datos al final y pueden volver a subirse aquí o al [Editor de guardados](../prefedit.html)

---

## Cómo se calcula Reality

El Reality del jugador es el promedio de tus 20 mejores valores individuales (B20); los espacios vacíos cuentan como 0:

$$
\text{Reality} = \frac{1}{20}\sum_{i=1}^{20} \text{rlt}_i
$$

Reality individual (Score V3; $s$ = puntuación, $c$ = constante):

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

> - Los charts `SP` y especiales (constante 0) no cuentan para Reality.
> - Solo se usa `SongRecordsV3` (Milthm 4.0+); los registros V2 antiguos se ignoran.
> - Para la fórmula V2 y el algoritmo Score V3, consulta la [Milthm Wiki](../wiki/index.html#/).

---

## Tabla de referencia de Reality

Introduce una constante para ver la puntuación mínima necesaria para cada Reality individual:

<div id="reality-calculator-widget"></div>

---

## Preguntas frecuentes

### No pasa nada al pulsar «Generar imagen»

- Comprueba tu conexión e inténtalo de nuevo.
- Es posible que el navegador bloquee la pestaña nueva; permite las ventanas emergentes.
- Usa Chrome, Edge, Firefox o Safari actualizados.

### No encuentro el archivo o carpeta de guardado

Revisa [Ubicación de los archivos de guardado](#ubicación-de-los-archivos-de-guardado) y confirma que el juego es versión 3.2+ y se ha iniciado al menos una vez.

### Android indica que no tengo permisos de acceso

- Usa [MT Manager](https://mt2.cn/) escribiendo la ruta directamente en su barra superior.
- También puedes abrir la app «Archivos» del sistema y copiar la carpeta `data` al almacenamiento interno.
- Si sigue bloqueado, conecta el teléfono a un PC o usa [Shizuku](https://shizuku.rikka.app/download/) con ADB inalámbrico (Android 11+).

### iOS: no aparece la carpeta Milthm

Asegúrate de que «En mi iPhone» no esté oculto en la app Archivos.

### Cómo respaldar / restaurar tu guardado

- **Copia de seguridad**: copia toda la carpeta `data` a otro lugar.
- **Restaurar**: sobrescribe los archivos originales con tu copia.
- **Desde un PNG**: sube la imagen al [Editor de guardados](../prefedit.html) y descarga `saves.db` (no incluye progreso de historia).

---

## Privacidad

- El análisis de archivos, JSON e imágenes se realiza 100 % en tu navegador.
- Los tokens de Milkloud se guardan únicamente en el `localStorage` del navegador y solo se envían a la API oficial de Milkloud.
- El sitio utiliza Google Analytics para contar visitas.

---

## Mecánicas del juego (Milthm Wiki)

La [Milthm Wiki](../wiki/index.html#/) integrada (actualmente en chino) ofrece información detallada:

- [Fórmulas de Reality y algoritmo Score V3](../wiki/index.html#/)
- Juicios de notas, rangos y estados de completado
- Sweet Dream, Garden y desbloqueo de canciones ocultas
- [Tabla de constantes](../wiki/index.html#/table) · [Canciones](../wiki/index.html#/songs) · [Artistas](../wiki/index.html#/artist) · [Charters](../wiki/index.html#/charter) · [Ilustradores](../wiki/index.html#/illustrator) · [Exclusivas](../wiki/index.html#/original)

Recursos externos: [Wiki oficial (English)](https://milthm.com/wiki/en/manual/features) · [Fandom](https://milthm.fandom.com/wiki/Game_Mechanics) · [Wikiwiki (JP)](https://wikiwiki.jp/milthm/)

Apoya el desarrollo de Milthm: [GitHub Sponsors](https://github.com/sponsors/morizerodev/) · [Afdian](https://afdian.com/a/morizero)

---

## Contacto

- **Grupo QQ Mhtlim#√-1**: [375882310](https://qm.qq.com/q/Utb6sNDvki)
- **Grupo QQ Milthm#Φ**: [678471942](https://qm.qq.com/q/fIErsKKz3a)
- **Discord**: [mkzi_nya](https://discordapp.com/users/1135097559891853435)
- **GitHub**: [mkzi-nya/milthm-calculator-web](https://github.com/mkzi-nya/milthm-calculator-web) (traducciones en `usage/docs/`)
