<div align="center">

# Task Graph

**Mira qué está haciendo el agente: la jerarquía de subagentes de la sesión en pantalla, en vivo, como grafo de tarjetas, árbol o línea de tiempo.**

[![Release](https://img.shields.io/github/v/release/anak1n-twelf/rune-taskgraph?label=release)](https://github.com/anak1n-twelf/rune-taskgraph/releases/latest)
[![CI](https://github.com/anak1n-twelf/rune-taskgraph/actions/workflows/ci.yml/badge.svg)](https://github.com/anak1n-twelf/rune-taskgraph/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![OpenCode Desktop](https://img.shields.io/badge/OpenCode%20Desktop-contract%201.22-6f42c1)](https://opencode.ai/docs/build/plugins/gui/)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-2ea44f)](taskgraph/README.es.md#compatibilidad)

[Tour de funciones](#tour-de-funciones) · [Instalar](#instalar) · [Instalar con un agente](#instalar-con-un-agente) · [Actualizar](#actualizar) · [Repositorio](#estructura-del-repositorio) · [Docs](#documentación-del-proyecto) · [English](README.md)

</div>

## Inicio rápido

1. Instala: `opencode plugin add github:anak1n-twelf/rune-taskgraph#main`
2. Reinicia OpenCode Desktop, o recarga el plugin en **Settings › Extensions › Plugins**.
3. Abre una sesión con subagentes y ejecuta **Abrir grafo de tareas** desde la paleta (`Ctrl+Alt+Shift+T`), o deja que se abra solo cuando empieza un subagente.

Una sesión que lanza subagentes se convierte en un árbol que no ves: el agente principal reparte trabajo entre dos o tres
más, ellos lo pasan adelante, y el transcript solo muestra las llamadas. Task graph dibuja ese árbol, en vivo, desde la
sesión que la pestaña ya está mostrando.

Es una vista, no un segundo runtime: sin cola de tareas, sin agente extra, sin base de datos. El grafo se construye con
los mensajes y llamadas a herramientas que el servidor de OpenCode ya tiene, así que lo que ves es lo que pasó.

- **En vivo.** Los nodos aparecen cuando arranca un subagente, cambian de estado mientras trabaja y se asientan al terminar.
- **Tres lecturas.** Un grafo de tarjetas para el contenido de cada tarea, un árbol para la forma del trabajo y una línea de tiempo para ver qué corrió a la vez.
- **Nada que configurar.** Sigue la sesión que tienes delante, incluida una segunda ventana con su propia sesión.

## Tour de funciones

<img src="taskgraph/docs/images/panel.png" alt="El panel Tasks, con el grafo de una sesión" width="470" align="right">

### La jerarquía, en vivo

El panel lista la sesión principal y cada subagente debajo, con el título de la tarea, el modelo de cada uno, la vista
previa del prompt, el uso de tokens y el tiempo transcurrido. Haz clic en un nodo para ver su detalle; su botón con
flecha entra en la conversación en la misma pestaña, igual que al pulsar un subagente en el chat (`Esc` vuelve). Padre e
hijo se leen de los datos de la sesión, no se adivinan por el nombre.

### Tres vistas, un estado

**Grafo** muestra cada tarea como tarjeta con su modelo, vista previa del prompt y estado; **Árbol** sirve para leer
quién delega en quién; **Tiempo** da a cada subagente una línea y una barra fina, agrupadas en tandas con cuándo
corrieron y cuántos subagentes tenían, para ver qué corrió a la vez y qué retrasó al resto. Cambiar de vista conserva la
selección, la posición de desplazamiento y el estado de plegado. La vista por defecto es un ajuste.

### Estados que salen de la sesión

Un nodo está **en curso** mientras la sesión está ocupada, **hecho** cuando terminó con éxito, **error** cuando falló,
**detenido** cuando se interrumpió e **inactivo** en el resto de casos. Un subagente que espera un permiso o una
respuesta muestra **te necesita** en ámbar y en los recuentos. Nada se deduce del texto de una tarea. Cada nodo muestra
también su uso de tokens y el tiempo transcurrido, así un subagente atascado se ve de un vistazo.

### Sigue la sesión y la ventana

El plugin lee la sesión enrutada, así que una segunda ventana muestra su propio grafo. **Ajustar el grafo
automáticamente** reajusta cuando aparecen tareas o cambia el panel hasta que haces zoom, después desplaza las tareas
nuevas a la vista; **Plegar completados** agrupa las ramas terminadas en una tarjeta por padre. En una ventana estrecha
no se abre solo, y puede abrir **Tareas** cuando empieza un subagente si quieres verlo desde el primer segundo. Una tira
compacta encima del composer y una insignia en la barra de título muestran los recuentos de subagentes y abren el
panel; las menciones `@task:` listan los subagentes de la sesión, y **Resumir subagentes** inserta en el prompt un
resumen de los terminados.

## Instalar

```sh
opencode plugin add github:anak1n-twelf/rune-taskgraph#main
```

Con `#main`, OpenCode Desktop comprueba actualizaciones al arrancar y cada 24 horas, instala la nueva versión y recarga
el plugin; si la nueva no carga, la anterior sigue funcionando.

Al primer arranque, OpenCode Desktop pide permiso para las capabilities que declara `taskgraph/plugin.toml`.

Para quitarlo: `opencode plugin remove github:anak1n-twelf/rune-taskgraph#main`. Para desactivarlo sin quitarlo, usa
**Settings › Extensions › Plugins** (el interruptor apaga solo la UI de escritorio; **Reload** lo recarga tras un
fallo), o añade `-taskgraph` a `"plugins"` en `opencode.jsonc`.

Requisitos: **OpenCode Desktop** con contrato de plugin 1.22, en Windows, macOS o Linux (probado en Windows). Si
instalaste antes una copia manual de este plugin en la carpeta antigua de plugins, borra esa carpeta después de
instalarlo con el comando de arriba. Guía completa, tabla de módulos y solución de problemas en
[`taskgraph/README.es.md`](taskgraph/README.es.md).

Instalación manual: clona el repositorio dentro de `~/.config/opencode/plugins/` (en Windows:
`%USERPROFILE%\.config\opencode\plugins\`), o añade su ruta local a `"plugins"` en
`~/.config/opencode/opencode.jsonc`.

## Instalar con un agente

Copia este prompt en OpenCode (o en cualquier agente con acceso a shell):

```text
Instala el plugin Task graph para OpenCode Desktop:

opencode plugin add github:anak1n-twelf/rune-taskgraph#main

Ejecuta solo ese comando. No toques ningún otro plugin ni arranques o reinicies OpenCode Desktop.
Si funciona, dime que recargue el plugin en Settings > Extensions > Plugins, o que reinicie OpenCode Desktop.
Si falla, para y muéstrame el error.
```

El agente necesita una terminal con la CLI `opencode` y acceso a la red; sin permisos de administrador.

## Actualizar

Con `#main` en el origen, OpenCode Desktop comprueba actualizaciones al arrancar y cada 24 horas, instala la nueva
versión y recarga el plugin; si la nueva no carga, la anterior sigue funcionando.

Sin `#main` (`github:anak1n-twelf/rune-taskgraph`), el plugin se queda en la versión instalada y
`opencode plugin update` lo actualiza. En un checkout manual, ejecuta `git pull` en la carpeta y recárgalo en
**Settings › Extensions › Plugins**.

## Estructura del repositorio

| Ruta | Qué es |
| --- | --- |
| `taskgraph/` | El plugin: `plugin.toml`, módulos JS, locales, README (EN/ES), CHANGELOG |
| `taskgraph/init.js` | Mitad de ventana: panel, popover, diálogo, comandos, ajustes, slots |
| `taskgraph/family.js` | Carga la familia de sesiones; estados en vivo, prompts, detalles de actividad y polling |
| `taskgraph/hierarchy.js` | Cargador recursivo de sesiones con concurrencia acotada |
| `taskgraph/graph.js` · `view.js` | Disposición de tarjetas y matemática de cámara; panel y sus vistas grafo, árbol y tiempo |
| `taskgraph/timeline.js` | Rondas y tandas de la línea de tiempo |
| `taskgraph/activity.js` · `model.js` · `text.js` | Actividad y vistas previas; árbol de tareas y estados; ayudas de texto |
| `taskgraph/test/` | Tests en Node del cargador de familias, modelo, vistas, línea de tiempo y host de ventana |
| `dev/verify.mjs` | Comprobación de paquete, manifiesto, sintaxis, locales y fuentes |
| `dev/check.ps1` | Carga el plugin en una instancia aislada de OpenCode Desktop e imprime lo que registra el host |
| `plugin.schema.json` | Esquema de `plugin.toml` (ayuda del editor) |
| `.github/` | Plantillas de issues y PR, workflows de CI, release y gitleaks |

## Documentación del proyecto

- [Manual del plugin](taskgraph/README.es.md) — funciones, compatibilidad, módulos, solución de problemas ([English](taskgraph/README.md)).
- [README en inglés](README.md).
- [Seguridad](SECURITY.md) — qué lee el plugin y cómo reportar una vulnerabilidad.
- [Contribuir](CONTRIBUTING.md) — licencia de las contribuciones, locales y plan de pruebas.
- [Código de conducta](CODE_OF_CONDUCT.md).
- [Changelog](taskgraph/CHANGELOG.md).

## Desarrollo

Comprobaciones locales:

```sh
node dev/verify.mjs
node --test taskgraph/test/*.test.js
```

`node dev/verify.mjs` comprueba el paquete, el manifiesto, la sintaxis, los locales y que no se empaquetan fuentes;
`node --test taskgraph/test/*.test.js` ejecuta los tests unitarios de `taskgraph/test/`. Con pnpm, `pnpm verify` y `pnpm test`
ejecutan las mismas comprobaciones. El CI ejecuta ambas. Para cargar el plugin en una instancia aislada de OpenCode
Desktop y leer lo que registra el host:

```powershell
powershell -ExecutionPolicy Bypass -File dev/check.ps1 -Only taskgraph -Root "$env:TEMP\taskgraph-check"
```

Usa un `-Root` distinto en cada ejecución. Añade `-Exe D:/path/to/opencode-desktop.exe` para otra build. La instancia
aislada reemplaza el servicio en segundo plano de OpenCode mientras corre, así que no lo lances desde dentro de la app
que estás usando.

Hay tests unitarios en `taskgraph/test` pero no hay tests de UI automatizados: carga el plugin y mira la app. Cada
módulo es JavaScript para OpenCode Desktop (contrato 1.22); cada texto visible para el usuario va en los dos locales.

## Licencia

MIT. Ver [`LICENSE`](LICENSE).