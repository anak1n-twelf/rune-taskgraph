# Task graph — manual del plugin

La jerarquía de subagentes de la sesión en pantalla, en vivo, como grafo de tarjetas, árbol o línea de tiempo.

- [Qué hace](#qué-hace)
- [Instalar](#instalar) · [Desinstalar](#desinstalar)
- [Compatibilidad](#compatibilidad)
- [Comandos y ajustes](#comandos-y-ajustes)
- [Cómo lee una sesión](#cómo-lee-una-sesión)
- [Módulos](#módulos)
- [Datos y privacidad](#datos-y-privacidad)
- [Problemas](#problemas)
- [Changelog](CHANGELOG.md)

## Qué hace

![El panel Tasks](docs/images/panel.png)

Una sesión que lanza subagentes es un árbol que el transcript no muestra. El plugin lee la sesión enrutada del servidor
de OpenCode y dibuja ese árbol en un panel **Tasks**:

- **Nodos.** La sesión principal y cada subagente debajo, con el título de la tarea, el modelo, la vista previa del
  prompt, el uso de tokens y el tiempo transcurrido; el popover de detalle añade el agente y el proveedor.
- **Estados.** En curso, hecho, error, detenido e inactivo, tomados de la actividad en vivo y del resultado de la sesión.
- **Dos vistas.** Árbol para la forma del trabajo, grafo para el contenido de cada tarea.
- **Un botón hasta la conversación.** La flecha de una tarjeta o una fila entra en ese subagente en la misma pestaña,
  igual que al pulsarlo en el chat; `Esc` vuelve a la sesión principal. Pulsar el nodo abre su detalle. En un host
  sin `Tabs.Open`, **Abrir conversación**, en el detalle, usa el panel del plugin Side chat.
- **Plegado y auto-ajuste.** Las ramas terminadas pueden plegarse en una tarjeta por padre, y el auto-ajuste sigue el
  grafo hasta que haces zoom, después desplaza las tareas nuevas a la vista.
- **En el composer.** Cuando la sesión tiene subagentes, una tira compacta sobre el composer muestra cuántos hay y
  cuántos están en curso, y abre el panel Tasks. Las menciones `@task:` listan los subagentes de la sesión, y
  **Resumir subagentes** en el menú `+` del composer inserta un resumen de los terminados en el prompt.
- **En la barra de título.** Mientras haya algún subagente en curso o fallido, una insignia compacta
  "N en curso / M fallidos" abre el panel Tasks.

Es una vista de solo lectura: nunca arranca, para ni edita una sesión.

## Instalar

```sh
opencode plugin add github:anak1n-twelf/rune-taskgraph#main
```

Con `#main`, OpenCode Desktop comprueba actualizaciones al arrancar y cada 24 horas, instala la nueva versión y recarga
el plugin; si la nueva no carga, la anterior sigue funcionando. Sin `#main`, el plugin se queda en la versión instalada y
`opencode plugin update` lo actualiza.

Al primer arranque, OpenCode Desktop muestra su tarjeta de confianza para el plugin: activa **Task graph**. Abre una
sesión con subagentes. El panel vive en la región lateral; **Abrir grafo de tareas** en la paleta lo abre
(`Ctrl+Alt+Shift+T`).

Para desactivarlo sin desinstalar, usa **Settings › Extensions › Plugins** (el interruptor apaga solo la UI de
escritorio; **Reload** lo recarga tras un fallo). En una instalación de paquete también puedes añadir `-rune-taskgraph` a
`"plugins"` en `opencode.jsonc` (el nombre del paquete, no el id del manifiesto `taskgraph`). Un zip o una carpeta
copiada no es una entrada de `"plugins"`: en las pruebas ni `-taskgraph` ni `-rune-taskgraph` lo desactivaron, así que
usa el interruptor o borra la carpeta.

**¿Vienes de un zip o de una copia manual?** Bórrala antes de instalar el paquete: `%APPDATA%\rune-opencode\plugins\taskgraph`
(zip), o la carpeta que copiaste o añadiste a `"plugins"` en `opencode.jsonc` (instalación manual). Con el paquete y una
copia local presentes a la vez, **Settings › Extensions › Plugins** mostró la copia local como **Installed** con la ruta de
su carpeta y no mostró ninguna fila del paquete ni el error `Duplicate plugin ID`; la tarjeta del paquete seguía
apareciendo en **Available to all projects**. Borra la copia que no uses para que quede claro cuál se ejecuta.

### Instalación manual (zip o copia)

Descarga `taskgraph-*.zip` de la [última versión publicada](https://github.com/anak1n-twelf/rune-taskgraph/releases/latest)
y extráelo en `%APPDATA%\rune-opencode\plugins` (o en una carpeta pasada a `--plugin-dir`), de modo que
`taskgraph/plugin.toml` quede dentro. Reinicia Rune y activa **Task graph** en **Settings › Extensions › Plugins**.
`dev/update.ps1` actualiza solo esta copia zip; borra el paquete primero si cambias.

También puedes clonar este repositorio y copiar `taskgraph/` en `~/.config/opencode/plugins/` (en Windows:
`%USERPROFILE%\.config\opencode\plugins\`), o añadir su ruta local a `"plugins"` en `~/.config/opencode/opencode.jsonc`.

### Desinstalar

Ejecuta `opencode plugin remove github:anak1n-twelf/rune-taskgraph#main`. En una instalación zip o manual, borra la
carpeta. No guarda datos fuera del store del plugin; desactivarlo deja ese store intacto.

## Compatibilidad

| Build | Qué carga | Notas |
| --- | --- | --- |
| OpenCode Desktop (contrato 1.22) y posteriores | `init.js` y los módulos `.js` | Contrato de plugin 1.22; el runtime es JavaScript (Psychoscript, CommonJS) |
| OpenCode Rune 1.13 (Luau) | retirado el 2026-12-08 | el árbol `.luau` se eliminó; solo se distribuye `init.js` |

Corre en Windows, macOS y Linux (probado en Windows); `plugin.toml` no declara ninguna restricción `os`. Usa solo APIs
oficiales del host: `Sessions`, `Server`, `Layout`, `Tabs`, `Composer`, el Store, `ui.*`, paneles, slots, menús y el
proveedor de menciones `@`.

## Comandos y ajustes

| Elemento | Id | Qué hace |
| --- | --- | --- |
| Abrir grafo de tareas | `taskgraph.open` | Abre el panel en la región lateral (`Ctrl+Alt+Shift+T`) |
| Ajustes del grafo de tareas | `taskgraph.settings` | Salta a **Settings › Tareas** |
| Panel Tasks | `taskgraph.tasks` | El grafo, sin lanzador |
| Popover de detalle | `taskgraph.detail` | Al pulsar una tarjeta o fila: agente, modelo, proveedor, prompt, estado y tiempos |
| Composer `+` › Resumir subagentes | `taskgraph.summarize` | Inserta un resumen de los subagentes terminados en el composer |
| Mención `@task:` | `taskgraph.subagents` | Lista los subagentes de la sesión cargada en el selector del composer |
| Tira del composer / insignia de título | `taskgraph.composer-strip`, `taskgraph.titlebar-badge` | Abren el panel Tasks; solo se muestran si hay subagentes que informar |

Ajustes:

- **Vista por defecto** — `graph`, `tree` o `time`.
- **Plegar completados** — agrupa los subagentes terminados en una tarjeta por padre.
- **Ajustar el grafo automáticamente** — reajusta cuando aparecen tareas o cambia el panel, hasta que haces zoom;
  después las tareas nuevas se desplazan a la vista.
- **Abrir Tareas cuando empieza un subagente** — abre el panel con el primer hijo.
- **No abrir en ventanas estrechas** — no abrir solo cuando la ventana es pequeña.
- **Mostrar la tira de subagentes encima del composer** — muestra u oculta la tira de `composer.before` (activada por
  defecto).
- **Mostrar el contador de subagentes en la barra de título** — muestra u oculta la insignia de `titlebar.end` (activada
  por defecto).

## Cómo lee una sesión

El plugin pide al servidor de OpenCode la sesión enrutada y sus hijas, y agrupa mensajes y partes por sesión. Un hijo
es una sesión cuyo padre es el id de otra; el agente sale de los datos de la sesión. Los estados salen de la actividad en
vivo y del resultado de la sesión: una sesión marcada como ocupada está **en curso**; al terminar, `succeeded` es
**hecho**, `failed` es **error**, `interrupted` es **detenido** y cualquier otro es **inactivo**. La línea de actividad
sale de los mensajes del asistente más recientes: una herramienta en marcha o en streaming, un bloque de razonamiento o
un resumen de las herramientas usadas.

Nada se deduce del nombre ni del texto de una tarea.

## Módulos

| Archivo | Papel |
| --- | --- |
| `init.js` | Mitad de ventana: panel, popover, diálogo, comandos, ajustes, slots |
| `family.js` | Carga la familia de sesiones; estados en vivo, prompts, detalles de actividad y polling |
| `hierarchy.js` | Cargador recursivo de sesiones con concurrencia acotada |
| `graph.js` | Disposición de tarjetas, plegado y matemática de cámara |
| `timeline.js` | Rondas y tandas de la línea de tiempo |
| `view.js` | Panel, vistas Árbol y Grafo, slots, popover de detalle y diálogo de prompt |
| `activity.js` | Línea de actividad y vista previa de respuesta desde los mensajes del asistente |
| `model.js` | Árbol de tareas, estados, estadísticas y ayudas de registros de sesión |
| `text.js` | Ayudas de texto (recorte, limpieza de etiquetas, formato de tokens y duración) |

## Datos y privacidad

El grafo se construye con la sesión que la app ya tiene abierta. El plugin guarda solo sus ajustes (vista, plegado,
auto-ajuste, apertura automática, ventanas estrechas, visibilidad de la tira y la insignia de título) en el store de
plugins de OpenCode Desktop. No escribe archivos, no guarda historial y no envía nada a ningún sitio.

## Problemas

- **El panel está vacío.** La sesión no tiene subagentes todavía, o la pestaña es un borrador. Abre una sesión cuyo
  agente haya llamado a `task` y los nodos aparecen según arrancan.
- **No se abre solo.** Revisa **Abrir Tareas cuando empieza un subagente** y, en ventana pequeña, **No abrir en
  ventanas estrechas**.
- **Estado viejo tras actualizar a mano.** Un plugin se carga al arrancar: dale a **Reload** en Settings › Extensions ›
  Plugins.
- **Errores.** Menú del plugin (⋯) › **Inspect** para ver su log y su heap, como en cualquier plugin de OpenCode Desktop.

## Licencia

MIT. Ver [`../LICENSE`](../LICENSE).
