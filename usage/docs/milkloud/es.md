# Guía de Token Milkloud

> Con un token de Milkloud puedes importar tus registros Best 20 directamente en MilthmCalc sin extraer `saves.db` manualmente.

## 1. Elige tu región y crea un token

Abre el enlace correspondiente a tu cuenta de Milkloud (los permisos necesarios vienen preseleccionados):

- **Global (`milkloud.milthm.com`)**:
  [Crear token en milkloud.milthm.com](https://milkloud.milthm.com/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)
- **China continental (`milkloud.milthm.cn`)**:
  [Crear token en milkloud.milthm.cn](https://milkloud.milthm.cn/settings/tokens/new?scopes=profile%20milthm:stats:best_performance)

Asegúrate de marcar ambos permisos (Scopes):
- `profile` (leer perfil básico)
- `milthm:stats:best_performance` (leer los mejores 20 resultados)

Escribe un nombre y pulsa **«Create Token»**.

## 2. Copia el encabezado Authorization

Haz clic en **«Copy Authorization Header»**.

MilthmCalc acepta cualquiera de estos formatos:
- Encabezado completo: `Authorization: Basic <credencial>`
- Con prefijo: `Basic <credencial>`
- Solo credencial: `<credencial>`

## 3. Añade y verifica el token

1. Vuelve a la [página principal de MilthmCalc](../index.html).
2. En la tarjeta **«Token de Milkloud»**, pulsa **«Gestionar tokens»**.
3. Selecciona en **«Dirección API»** el mismo servidor donde creaste el token (`milkloud.milthm.com` o `milkloud.milthm.cn`).
4. Pega el contenido y pulsa **«Añadir y verificar»**.

> **Privacidad:** el token se guarda solo en el `localStorage` de tu navegador y se envía únicamente a la API oficial de Milkloud.

## 4. Elige la preferencia y obtén tus registros

| Modo | Comportamiento |
|-|-|
| **Automático** | Compara el Reality táctil y de teclado y elige el más alto |
| **Táctil** | Solo registros B20 táctiles (Touch) |
| **Teclado** | Solo registros B20 de teclado (Keyboard) |
| **Mixto** | Combina ambos (conservando la mejor puntuación por chart) y toma el top 20 |

Pulsa **«Obtener registros de juego»** en la página principal para importar y analizar tus puntuaciones automáticamente.

## Solución de problemas

- **401 / fallo de verificación**: comprueba que el servidor API (`.com` o `.cn`) coincida y que el token siga activo.
- **No hay registros B20**: verifica el permiso `milthm:stats:best_performance` o cambia la preferencia de modo.
