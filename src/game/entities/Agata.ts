import Phaser from 'phaser';
import { AgataGuide } from './AgataGuide';


/** @deprecated Usar AgataGuide directamente. Wrapper mínimo para escenas legacy. */
export class Agata {
  private readonly guide: AgataGuide;

  constructor(scene: Phaser.Scene) {
    this.guide = new AgataGuide(scene);
  }

  public show(): void {
    this.guide.showCharacter();
  }

  public hide(): void {
    this.guide.playState('idle');
  }

  public playDialogue(): void {}

  public destroy(): void {
    this.guide.destroy();
  }
}
