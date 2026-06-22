# Checkpoint de Memoria - Museo de los Horrores (v2)

Este archivo sirve como memoria y checkpoint para futuras conversaciones en este espacio de trabajo.

## Estado del Proyecto y Mejoras Recientes

1. **Flujo de Juego y Bloqueo de Portales**:
   - **Regla del Juego**: El usuario solo realiza **una marca por cada pilar**. Una vez completada una sola tumba/marca de un pilar, el pilar entero se marca como completado y se bloquea definitivamente. Al completar 1 marca por cada uno de los 4 pilares (4 pilares completados en total), se transiciona automáticamente a la pantalla final.
   - **Bloqueo de Re-entrada**: Se blindó el sistema para evitar re-entrar en pilares ya completados:
     - En **Phaser (Desktop)**: Se almacena el hitbox del portal en una propiedad directa (`Portal.hitbox`) y se llama a `disableInteractive()` inmediatamente al completarse. Además, en `HubScene.ts` se verifica `this.pillarsCompleted.includes(pillarId)` en `handlePortalClick` para descartar cualquier acción redundante.
     - En **React Overlay (Móvil)**: Los botones correspondientes en `MobilePortalsOverlay.tsx` se deshabilitan explícitamente (`disabled={isCompleted}`, `onClick={undefined}`) y se estilizan en CSS con `pointer-events: none; opacity: 0.65; cursor: default;` para evitar cualquier interacción.

2. **Corrección de Solapamientos en Móvil (Holística)**:
   - **PillarScene (Cripta)**: Se implementó un diseño en triángulo para las lápidas en móvil (una arriba al 16% y dos al 40%) liberando el espacio inferior para la burbuja de diálogo de Ágata.
   - **RoomScene (Detalle de Marca)**: Se corrigió el posicionamiento de la lápida/altar única en móvil, elevándola al **22% de la altura de juego** (`y = playBounds.y + playBounds.height * 0.22`), asegurando que la burbuja de texto de Ágata (que se expande hacia arriba desde el final de la pantalla) **nunca** la cubra ni la tape.
   - **HubScene (Pantalla Principal)**: En móvil, los portales se renderizan como un overlay de React (`MobilePortalsOverlay`) en formato grid de dos columnas en la parte superior (`top: 60px`), evitando cualquier conflicto con Ágata y su diálogo en la parte inferior.
   - **Responsive Adaptativo**: Se implementó una función `updatePositions` en `RoomScene` que reposiciona dinámicamente todos los elementos visuales al detectar cambios de tamaño/rotación (`resize`).

3. **Detalles Finos de UI y UX en Móvil**:
   - Se inhabilitaron los "sticky hovers" en dispositivos móviles usando media queries de CSS (`@media (hover: hover)`).
   - Se blindaron los eventos de clic en móvil (`mobile-portal-clicked`) para asegurar transiciones de escena fluidas y sin errores de audio / desfases de carga.

4. **Arquitectura Técnica**:
   - **Phaser**: Controla el renderizado de los escenarios de juego en 2D (`HubScene`, `PillarScene`, `RoomScene`).
   - **React Overlay**: Gestiona las interfaces HTML encima del canvas (`AgataDialogueOverlay`, `MobilePortalsOverlay`), permitiendo alta fidelidad, excelente legibilidad y diseño premium "anti-slop" en cualquier resolución móvil.

## Checkpoint - Correcciones de Diseño y Retorno de Diálogos (v2.1)

1. **Eliminación Completa de Elementos Invasivos**:
   - Se removió por completo el componente `<ProgressBar />` (Header/HUD superior) de `src/App.tsx`.
   - Con esto, se recupera el 100% de la altura vertical de pantalla (`100dvh`), eliminando el encogimiento del canvas de Phaser en dispositivos móviles y resolviendo solapamientos de UI.
   - El overlay móvil (`.fi-mobile-portals-overlay`) se reposicionó a `top: 16px` para ajustarse perfectamente al borde superior en ausencia del header.

2. **Restauración del Diálogo de Ágata al Volver al Hub**:
   - Se implementó un flujo dinámico y premium para cuando el usuario completa un pilar y regresa al Hub.
   - En `HubScene.ts`, si hay pilares completados, se emite el evento `'start-hub-return'` con la cantidad de pilares completados (`completedCount`), controlado por una variable defensiva `returnDialoguePlayed` para evitar disparadores múltiples en una misma carga.
   - En `AgataDialogueOverlay.tsx`, se gestiona este evento y se muestra un diálogo dinámico donde Ágata felicita al jugador y le indica cuántos pilares le restan para purificar el Museo (1, 2 o 3 pilares restantes), dándole una experiencia viva y de alta calidad.

## Checkpoint - Corrección de Escala y Resolución en Móviles (v2.2)

1. **Sincronización Dinámica del Tamaño del Canvas**:
   - **El problema**: En móviles (especialmente al desplegar en producción como Vercel), la primera pantalla del juego aparecía pixelada o "ampliada"/cortada debido a que Phaser se instanciaba síncronamente antes de que el navegador móvil terminara de calcular las dimensiones finales basadas en flexbox y `100dvh`. Al no dispararse un evento global `window.onresize`, Phaser quedaba bloqueado en una resolución inicial incorrecta/pequeña, y el canvas se estiraba mediante CSS, degradando la calidad.
   - **La solución**: Se integró un `ResizeObserver` nativo sobre el div contenedor `#phaser-container` en `PhaserGame.tsx`. 
   - **Mecanismo**: Este observer monitoriza continuamente las dimensiones físicas reales del contenedor en el DOM. Cuando el layout se asienta (por ejemplo, tras pasar de `<MissionIntro />` al juego), captura los valores reales de `width` y `height` y llama a `game.scale.resize(width, height)`. Esto sincroniza y recalcula al instante la resolución de dibujo interna y el escalado de Phaser con total precisión, garantizando nitidez perfecta y coordenadas de hitboxes exactas en cualquier dispositivo móvil.
   - **Limpieza**: Se desconecta el `ResizeObserver` de forma limpia al desmontar el componente para evitar fugas de memoria.

## Checkpoint - Resolución de Congelamiento y Desfase de Pantalla en Safari iOS (v2.3)

1. **Evitar Congelamiento por Pérdida de Foco (Pantalla Morada)**:
   - **El problema**: Al desmontar el formulario de registro (donde el foco del navegador estaba en los inputs de React), se disparaba un evento `blur`. Cuando Phaser se instanciaba e intentaba correr en el mismo ciclo, detectaba el `blur` de la ventana y pausaba completamente su ciclo de actualización y timers. Esto provocaba que el juego se quedara congelado en la pantalla de fondo color púrpura hasta que el usuario hiciera un clic manual para reactivarlo.
   - **La solución**: Se forzó la desactivación de la pausa por foco en Phaser:
     - Programáticamente se configuró `(game as any).disableVisibilityChange = true` y `(game.sound as any).pauseOnBlur = false` en `src/game/main.ts`.
     - Se añadió `autoFocus: true` a la configuración global de Phaser.
     - Se forzó el foco a nivel del DOM en `PhaserGame.tsx` 100ms después del montaje usando `window.focus()` y `game.canvas?.focus()`.
   - **Resultado**: El juego transiciona de forma fluida y completamente automática desde el formulario hasta la aparición de Ágata y los portales sin requerir clics redundantes.

2. **Resolución de Desfase Vertical / Portales Cortados en Safari iOS**:
   - **El problema**: Al abrir el teclado virtual en iOS Safari, el navegador desplaza el viewport hacia arriba para enfocar los inputs de texto. Si el elemento `html` o `body` tiene `position: fixed` activo en CSS, el navegador bloquea la posición de scroll desplazada y no permite que llamadas a `window.scrollTo` la reseteen. Al desmontarse el teclado, la pantalla quedaba desplazada hacia arriba permanentemente, cortando los botones de los portales móviles superiores.
   - **La solución**:
     - Se eliminó `position: fixed !important;` de `html.fi-game-active, body.fi-game-active` en `src/index.css`, manteniendo únicamente `height: 100% !important; overflow: hidden !important;` para retener el bloqueo contra deslizamientos de usuario.
     - Se forzó el desenfoque inmediato del teclado en `MissionIntro.tsx` llamando a `(document.activeElement as HTMLElement)?.blur()` en el submit.
     - En `App.tsx` se implementó un barrido defensivo y secuencial de restauración de scroll (`window.scrollTo(0, 0)`) inmediatamente y tras `50ms`, `150ms` y `350ms` para sincronizarse perfectamente con la animación nativa de bajada del teclado en iOS.
     - Se mejoró la posición superior del overlay móvil (`.fi-mobile-portals-overlay`) en `src/index.css` utilizando `top: calc(24px + env(safe-area-inset-top, 0px))` para evitar notches o la barra de herramientas del sistema.
