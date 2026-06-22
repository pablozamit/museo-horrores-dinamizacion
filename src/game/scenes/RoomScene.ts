import Phaser from 'phaser';
import { AgataGuide } from '../entities/AgataGuide';
import { EventBus } from '../EventBus';
import type { Brand } from '../../data/brandData';
import { getSafeZones } from '../utils/layout';

const ROOM_DEPTH = 30;
const UI_DEPTH = 200;

export class RoomScene extends Phaser.Scene {
  private agata: AgataGuide | null = null;
  private brand!: Brand;
  private pillarId!: string;
  private playBounds = new Phaser.Geom.Rectangle(0, 0, 0, 0);
  private exitHint: Phaser.GameObjects.Text | null = null;

  // Elementos visuales declarados como propiedades para permitir reposicionamiento dinámico en resize
  private glow!: Phaser.GameObjects.Graphics;
  private altar!: Phaser.GameObjects.Graphics;
  private initialsText!: Phaser.GameObjects.Text;
  private brandNameText!: Phaser.GameObjects.Text;
  private backBtn!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'RoomScene' });
  }

  init(data: { brand: Brand; pillarId: string }): void {
    this.brand = data.brand;
    this.pillarId = data.pillarId;
  }

  create(): void {
    const zones = getSafeZones(this.scale);
    this.playBounds = zones.playArea;

    this.createRoomDecor(zones);
    this.createBackControl(zones);

    this.agata = new AgataGuide(this);
    this.agata.showCharacter();
    this.time.delayedCall(350, () => {
      EventBus.emit('start-brand-dialogue', this.brand.id);
    });

    EventBus.on('dialogue-finished', this.onDialogueFinished, this);
    EventBus.on('dialogue-exit-request', this.exitRoom, this);

    this.cameras.main.setBackgroundColor('#080408');
    this.cameras.main.fadeIn(500, 0, 0, 0);
    this.scale.on('resize', this.onResize, this);

    this.events.once('shutdown', this.shutdown, this);

    EventBus.emit('current-scene-ready', this);
    EventBus.emit('brand-selected', this.brand);
  }

  private createRoomDecor(zones: ReturnType<typeof getSafeZones>): void {
    const isMobile = zones.isMobile;
    const centerX = this.playBounds.centerX;
    // CRÍTICO: En móvil, posicionamos el altar a un 22% de la altura para dejar todo el espacio inferior a la burbuja de diálogo
    const centerY = this.playBounds.y + this.playBounds.height * (isMobile ? 0.22 : 0.45);

    this.glow = this.add.graphics().setDepth(ROOM_DEPTH);
    this.glow.setPosition(centerX, centerY);
    this.glow.fillStyle(0x705893, 0.12);
    this.glow.fillCircle(0, 0, isMobile ? 110 : 140);

    this.altar = this.add.graphics().setDepth(ROOM_DEPTH + 1);
    this.altar.setPosition(centerX, centerY);
    const aw = isMobile ? 160 : 220;
    const ah = isMobile ? 120 : 150;
    this.altar.fillStyle(0x1a1a2e, 0.85);
    this.altar.fillRoundedRect(-aw / 2, -ah / 2, aw, ah, 12);
    this.altar.lineStyle(2, 0xf6a000, 0.6);
    this.altar.strokeRoundedRect(-aw / 2, -ah / 2, aw, ah, 12);

    const initials = this.brand.name
      .split(' ')
      .map((w) => w.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase();

    this.initialsText = this.add.text(centerX, centerY - (isMobile ? 14 : 20), initials, {
      fontSize: isMobile ? '36px' : '48px',
      fontFamily: 'Montserrat, system-ui, sans-serif',
      color: '#ffffff',
      fontStyle: 'bold'
    }).setOrigin(0.5, 0.5).setDepth(ROOM_DEPTH + 2).setAlpha(0.85);

    this.brandNameText = this.add.text(centerX, centerY + (isMobile ? 24 : 32), this.brand.name.toUpperCase(), {
      fontSize: isMobile ? '14px' : '16px',
      fontFamily: 'Montserrat, system-ui, sans-serif',
      color: '#f6a000',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: aw - 16, useAdvancedWrap: true }
    }).setOrigin(0.5, 0.5).setDepth(ROOM_DEPTH + 2);

    this.tweens.add({
      targets: this.glow,
      alpha: 0.4,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  private createBackControl(zones: ReturnType<typeof getSafeZones>): void {
    const isMobile = zones.isMobile;
    const x = this.playBounds.right - 12;
    const y = this.playBounds.y + (isMobile ? 6 : 12);
    
    this.backBtn = this.add
      .text(x, y, '← Cripta', {
        fontSize: '13px',
        fontFamily: 'Montserrat, system-ui, sans-serif',
        color: '#fff',
        backgroundColor: '#00000088',
        padding: { x: 10, y: 6 },
      })
      .setOrigin(1, 0)
      .setDepth(UI_DEPTH)
      .setInteractive({ useHandCursor: true });
      
    this.backBtn.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev?: Event) => {
      ev?.stopPropagation();
      this.agata?.forceEndDialogue();
      this.exitRoom();
    });

    this.exitHint = this.add
      .text(this.playBounds.centerX, this.playBounds.bottom - 12, '', {
        fontSize: '12px',
        color: '#888',
        fontFamily: 'Montserrat, system-ui, sans-serif',
      })
      .setOrigin(0.5, 1)
      .setVisible(false);
  }

  private updatePositions(zones: ReturnType<typeof getSafeZones>): void {
    const isMobile = zones.isMobile;
    const centerX = this.playBounds.centerX;
    const centerY = this.playBounds.y + this.playBounds.height * (isMobile ? 0.22 : 0.45);
    const aw = isMobile ? 160 : 220;
    const ah = isMobile ? 120 : 150;

    // Reposicionar botón de retorno
    const bx = this.playBounds.right - 12;
    const by = this.playBounds.y + (isMobile ? 6 : 12);
    this.backBtn?.setPosition(bx, by);

    // Reposicionar texto de pista de salida
    this.exitHint?.setPosition(this.playBounds.centerX, this.playBounds.bottom - 12);

    // Re-dibujar y reposicionar el brillo
    if (this.glow) {
      this.glow.setPosition(centerX, centerY);
      this.glow.clear();
      this.glow.fillStyle(0x705893, 0.12);
      this.glow.fillCircle(0, 0, isMobile ? 110 : 140);
    }

    // Re-dibujar y reposicionar el altar
    if (this.altar) {
      this.altar.setPosition(centerX, centerY);
      this.altar.clear();
      this.altar.fillStyle(0x1a1a2e, 0.85);
      this.altar.fillRoundedRect(-aw / 2, -ah / 2, aw, ah, 12);
      this.altar.lineStyle(2, 0xf6a000, 0.6);
      this.altar.strokeRoundedRect(-aw / 2, -ah / 2, aw, ah, 12);
    }

    // Reposicionar texto de iniciales
    if (this.initialsText) {
      this.initialsText.setPosition(centerX, centerY - (isMobile ? 14 : 20));
      this.initialsText.setFontSize(isMobile ? '36px' : '48px');
    }

    // Reposicionar texto de nombre de marca
    if (this.brandNameText) {
      this.brandNameText.setPosition(centerX, centerY + (isMobile ? 24 : 32));
      this.brandNameText.setFontSize(isMobile ? '14px' : '16px');
      this.brandNameText.setWordWrapWidth(aw - 16, true);
    }
  }

  private onDialogueFinished = (): void => {
    if (this.exitHint) {
      this.exitHint.setText('Pulsa ← Cripta para volver');
      this.exitHint.setVisible(true);
    }
  };

  private onResize = (): void => {
    const zones = getSafeZones(this.scale);
    this.playBounds = zones.playArea;
    this.updatePositions(zones);
  };

  private exitRoom = (): void => {
    EventBus.emit('dialogue-finished');
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('HubScene');
    });
  };

  shutdown(): void {
    EventBus.off('dialogue-finished', this.onDialogueFinished, this);
    EventBus.off('dialogue-exit-request', this.exitRoom, this);
    this.scale.off('resize', this.onResize, this);
    this.agata?.destroy();
    this.agata = null;
    this.backBtn?.destroy();
    this.glow?.destroy();
    this.altar?.destroy();
    this.initialsText?.destroy();
    this.brandNameText?.destroy();
  }
}
