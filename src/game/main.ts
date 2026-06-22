import Phaser from 'phaser';
import { EventBus } from './EventBus';
import { PreloadScene } from './scenes/PreloadScene';
import { HubScene } from './scenes/HubScene';
import { PillarScene } from './scenes/PillarScene';
import { RoomScene } from './scenes/RoomScene';

// ============================================================================
// INMUNIZACIÓN A NIVEL DE PROTOTIPO (PANTALLA MORADA)
// ============================================================================
// Phaser vincula internamente los métodos onBlur/onFocus/onHidden/onVisible 
// usando `.bind(this)` durante su fase de inicialización síncrona ("boot").
// Para evitar de raíz que el juego se autopause o congele cuando se cierra el 
// teclado y se desmonta la pantalla de registro (blur de ventana), sobreescribimos 
// preventivamente estos métodos en el prototipo general ANTES de instanciar nada.
if (typeof window !== 'undefined' && Phaser.Game) {
  const gamePrototype = Phaser.Game.prototype as any;
  gamePrototype.onBlur = function (this: any) {
    this.hasFocus = true;
    if (this.loop) {
      this.loop.focus();
    }
  };
  gamePrototype.onFocus = function (this: any) {
    this.hasFocus = true;
    if (this.loop) {
      this.loop.focus();
    }
  };
  gamePrototype.onHidden = function () {
    // No pausar el bucle principal de render/lógica bajo ninguna circunstancia
  };
  gamePrototype.onVisible = function (this: any) {
    if (this.loop) {
      this.loop.resume();
    }
  };
}

// Hacemos lo mismo con los gestores de sonido nativos de Phaser para evitar cortes de audio
if (typeof window !== 'undefined' && (Phaser as any).Sound) {
  const soundNamespace = (Phaser as any).Sound;
  if (soundNamespace.BaseSoundManager) {
    soundNamespace.BaseSoundManager.prototype.onGameBlur = function () {};
    soundNamespace.BaseSoundManager.prototype.onGameFocus = function () {};
  }
}

/**
 * Configuración base del juego Phaser 4.
 *
 * Notas de diseño:
 *  - `scale.RESIZE` + `autoCenter.CENTER_BOTH` permite que el canvas
 *    se adapte al contenedor React (mobile + desktop).
 *  - `activePointers: 3` habilita multitouch básico.
 *  - `pixelArt: false` porque el branding de Ágata Puig es
 *    vectorial/premium, no retro (mantener coherencia con la marca).
 *  - Las escenas se registran en el array `scene: []`.
 *    Se cargarán dinámicamente cuando se creen en `src/game/scenes/`.
 *  - Color de fondo: púrpura corporativo (`#705893`) para evitar
 *    flash blanco en el primer frame.
 */
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  backgroundColor: '#705893',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    parent: 'phaser-container',
    width: '100%',
    height: '100%',
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: false,
  },
  fps: {
    target: 60,
    forceSetTimeOut: false,
  },
  input: {
    activePointers: 3,
  },
  autoFocus: true,
  banner: false,
  audio: {
    disableWebAudio: false,
  },
  scene: [PreloadScene, HubScene, PillarScene, RoomScene],
};

/**
 * Crea e inicializa una nueva instancia del juego Phaser.
 *
 * @param containerId - ID del elemento DOM (generado por el componente
 *                      React `<PhaserGame />`) donde se montará el canvas.
 * @returns Instancia de `Phaser.Game` lista para funcionar.
 *
 * Tras crear el juego, emite el evento `game-ready` en el EventBus
 * para notificar al componente React que puede registrar listeners
 * de escenas (`current-scene-ready`).
 */
export default function StartGame(containerId: string): Phaser.Game {
  const game = new Phaser.Game({
    ...config,
    parent: containerId,
  });

  // Limpieza redundante de listeners e instancias
  game.events.off('blur');
  game.events.off('focus');
  (game as any).onBlur = () => {};
  (game as any).onHidden = () => {};
  (game as any).onFocus = () => {};
  (game as any).onVisible = () => {};

  if (game.sound) {
    (game.sound as any).pauseOnBlur = false;
  }

  EventBus.emit('game-ready', game);

  return game;
}
