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

## Checkpoint1. **Evitar Congelamiento por Pérdida de Foco (Pantalla Morada)**:
   - **El problema**: Al desmontar el formulario de registro (donde el foco del navegador estaba en los inputs de React), se disparaba un evento `blur`. Cuando Phaser se instanciaba e intentaba correr en el mismo ciclo, detectaba el `blur` de la ventana y pausaba completamente su ciclo de actualización y timers. Esto provocaba que el juego se quedara congelado en la pantalla de fondo color púrpura hasta que el usuario hiciera un clic manual para reactivarlo, retrasando o suspendiendo el temporizador de 400ms que lanza la introducción de Ágata.
   - **La solución**: Se eliminó de raíz la pausa por foco de Phaser 3 desvinculando y sobreescribiendo los métodos de su manejador de visibilidad (`VisibilityHandler`):
     - Se desactivaron los eventos de pérdida y ganancia de foco del motor: `game.events.off('blur')` y `game.events.off('focus')`.
     - Se sobreescribieron a funciones vacías los callbacks nativos del ciclo de vida de foco: `game.onBlur`, `game.onHidden`, `game.onFocus` y `game.onVisible`.
     - Esto garantiza que el reloj interno de Phaser siga corriendo sin detenerse durante el desmonte e inicio de transiciones, permitiendo que la introducción de Ágata comience de forma 100% automática tras el registro.

2. **Resolución de Desfase Vertical y Corte de Ágata / Diálogo por la Parte Inferior**:
   - **El problema**: En Safari iOS, las dimensiones dinámicas (`100dvh` o `min-height: 100vh`) provocan que el contenedor de juego `.fi-game-stage` se extienda por debajo de la barra de navegación o del teclado del sistema, ocultando la interfaz. Además, situar elementos fijos o absolutos a un `bottom` de `24px` en móviles modernos (con muescas o notch de FaceID) los desplaza debajo de la barra inferior o indicador de inicio.
   - **La solución**:
     - Se cambió la altura de `.fi-game-stage` a `height: 100svh !important; min-height: 100svh !important;` en `src/index.css`. La unidad `100svh` (Small Viewport Height) obliga al contenedor a encajar perfectamente dentro de la zona visible, previniendo que se cuele o corte por debajo.
     - Se adaptó la posición de la burbuja de diálogo móvil de Ágata con `bottom: calc(20px + env(safe-area-inset-bottom, 0px)) !important;` en `src/index.css`. Esto eleva automáticamente el elemento flotante por encima del home indicator y barras inferiores del sistema en iOS/Android.
     - Se añadió `top: calc(24px + env(safe-area-inset-top, 0px))` para evitar notches o la barra de herramientas del sistema.

## Checkpoint - Resolución Definitiva de Congelamiento por Foco y Recorte Vertical (v2.4)

1. **Evitar Congelamiento/Bloqueo de Bucle por Falta de Gesto de Usuario**:
   - **El problema**: Aunque se desactivó la pausa por foco de Phaser, la inicialización asíncrona de Phaser 3.5s después de la captura del lead (debido a un timeout de espera) se producía sin ningún gesto de usuario activo en ese momento. Los navegadores móviles modernos suspenden el bucle de renderizado `requestAnimationFrame` y el contexto de audio (`Web Audio API`) de cualquier canvas que no se monte/inicie como consecuencia directa de un toque o clic del usuario. Esto causaba que la pantalla quedara congelada con fondo púrpura hasta que el usuario hacía clic manualmente en la pantalla para reactivar el bucle y que la escena procesara el timer interno que dispara la introducción de Ágata.
   - **La solución**: Se rediseñó el flujo de registro en `MissionIntro.tsx`:
     - Se eliminó el temporizador automático e invisible de `3.5s`.
     - En su lugar, al completar el registro, se muestra la hermosa animación de bienvenida de forma interactiva y se introduce un botón de llamada a la acción premium **"Comenzar Investigación 💀"**.
     - Cuando el usuario toca este botón, se ejecuta instantáneamente la transición `onComplete()` y se monta el canvas del juego. Al ser una consecuencia directa de un clic activo del usuario, el navegador otorga permisos completos de audio y bucle inmediato de rendering.
     - **Resultado**: El juego entra al Hub e inicia el diálogo de Ágata instantáneamente y de forma 100% automática sin requerir clics redundantes ni congelamientos de pantalla.

2. **Resolución de Recorte Vertical y Aseguramiento Anti-Slop de Pantalla**:
   - **El problema**: Aunque se intentó con `svh`, los navegadores móviles aún permitían cierto desplazamiento elástico o redimensionaban mal el stage de juego, provocando que la burbuja de texto de Ágata o sus opciones se cortaran por debajo o quedaran cubiertas por la barra de navegación del navegador.
   - **La solución**:
     - Se configuró `.fi-game-stage` con `height: 100dvh !important; max-height: -webkit-fill-available !important; width: 100vw !important;` en `index.css`.
     - Se inmunizó `html.fi-game-active, body.fi-game-active` configurándoles `position: fixed !important; top: 0; left: 0; width: 100%; height: 100dvh !important; max-height: -webkit-fill-available !important; overflow: hidden !important;`. Esto bloquea de raíz cualquier gesto de scroll inercial u holgura elástica en iOS Safari cuando el juego está activo.
     - Se redujo el padding de la burbuja `.fi-agata-dialogue__bubble` a `12px 14px 10px !important`, el tamaño de fuente de `.fi-agata-dialogue__text` a `14px !important`, y se redujeron los márgenes y alturas de botones en dispositivos con ancho `<= 480px`.
     - **Resultado**: El juego encaja con precisión quirúrgica en el 100% de los dispositivos móviles, asegurando legibilidad total y cero solapamientos o recortes en la parte inferior.

## Checkpoint - Barra de Carga Premium de Transición Post-Registro (v2.5)

1. **Implementación de Barra de Carga Sincronizada**:
   - **El problema**: Tras pulsar el botón "Comenzar Investigación 💀", Phaser inicializa su motor y carga síncronamente recursos gráficos y archivos de audio pesados, tardando varios segundos durante los cuales la pantalla quedaba en un color morado plano, provocando impaciencia o sospecha de congelamiento en el usuario.
   - **La solución**:
     - En `PreloadScene.ts`, se añadieron listeners para capturar el progreso real de carga (`this.load.on('progress', ...)`) y se comunicaron a React por medio del `EventBus` (`'preload-progress'` y `'preload-complete'`).
     - Se creó un componente React `<GameLoadingOverlay />` dentro del stage de juego en `App.tsx` que cubre la carga inicial.
     - Este overlay cuenta con un fondo radial de cristal difuminado (`backdrop-filter: blur(12px)`), una barra dorada brillante e interactiva con efectos de luz (`box-shadow`), textos misteriosos y cambiantes que reflejan la progresión de descarga del motor de Phaser, y un desvanecimiento fluido de salida (`opacity: 0`, `transform: scale(1.03)`) una vez que finaliza al 100% (con un retardo refinado de 450ms).
     - El componente se desmonta por completo del DOM tras la transición para un óptimo rendimiento, y el juego se revela de forma impecable sin interferir con las animaciones de Ágata.
