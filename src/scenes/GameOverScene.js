/**
 * GameOverScene — Escena de conclusión de la partida.
 *
 * Se muestra al completar la extracción de DATABASE_SECURE.db.
 * Presenta un mensaje de victoria con estética terminal y la opción
 * de reiniciar la partida.
 *
 * @module scenes/GameOverScene
 */
import Phaser from 'phaser';

export class GameOverScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameOverScene' });
    }

    /**
     * @param {{ victory: boolean }} data — Datos pasados desde TerminalScene.
     */
    create(data) {
        const { width, height } = this.scale;
        const isVictory = data?.victory ?? false;

        this.cameras.main.fadeIn(500, 0, 0, 0);

        // Reproducir sonido de fin de partida
        this.sound.play('sfx_gameover', { volume: 0.6 });

        // ─── Fondo ───────────────────────────────────────────────
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 1);
        bg.fillRect(0, 0, width, height);

        // ─── Scanlines ───────────────────────────────────────────
        const scanlines = this.add.graphics();
        scanlines.setAlpha(0.06);
        for (let y = 0; y < height; y += 4) {
            scanlines.fillStyle(0x000000, 1);
            scanlines.fillRect(0, y, width, 2);
        }
        scanlines.setDepth(100);

        // ─── Contenido ───────────────────────────────────────────
        const titleColor = isVictory ? '#55ff55' : '#ff5555';
        const titleText = isVictory ? 'MISIÓN COMPLETADA' : 'CONEXIÓN PERDIDA';
        const subtitleText = isVictory
            ? 'Extracción de datos exitosa. Los archivos han sido asegurados.'
            : 'La sesión ha expirado. Intente de nuevo.';

        // Borde decorativo
        const borderText = '█'.repeat(Math.floor(width * 0.04));
        this.add.text(width * 0.5, height * 0.25, borderText, {
            fontFamily: '"Fira Code", monospace',
            fontSize: `${Math.max(16, width * 0.016)}px`,
            color: titleColor,
        }).setOrigin(0.5);

        // Título
        this.add.text(width * 0.5, height * 0.38, titleText, {
            fontFamily: '"Fira Code", monospace',
            fontSize: `${Math.max(28, width * 0.035)}px`,
            color: titleColor,
            align: 'center',
        }).setOrigin(0.5);

        // Subtítulo
        this.add.text(width * 0.5, height * 0.48, subtitleText, {
            fontFamily: '"Fira Code", monospace',
            fontSize: `${Math.max(13, width * 0.013)}px`,
            color: '#ffb000',
            alpha: 0.8,
            align: 'center',
            wordWrap: { width: width * 0.7 },
        }).setOrigin(0.5);

        // Borde decorativo inferior
        this.add.text(width * 0.5, height * 0.58, borderText, {
            fontFamily: '"Fira Code", monospace',
            fontSize: `${Math.max(16, width * 0.016)}px`,
            color: titleColor,
        }).setOrigin(0.5);

        // ─── Botón Reiniciar ─────────────────────────────────────
        const btnY = height * 0.72;
        const btnW = Math.max(220, width * 0.2);
        const btnH = 40;

        const btnBorder = this.add.graphics();
        btnBorder.lineStyle(1, 0xffb000, 1);
        btnBorder.strokeRect(width * 0.5 - btnW / 2, btnY - btnH / 2, btnW, btnH);

        const btnText = this.add.text(width * 0.5, btnY, 'REINICIAR SECUENCIA', {
            fontFamily: '"Fira Code", monospace',
            fontSize: `${Math.max(13, width * 0.013)}px`,
            color: '#ffb000',
            align: 'center',
        }).setOrigin(0.5);

        const hitZone = this.add.zone(width * 0.5, btnY, btnW, btnH).setInteractive({ useHandCursor: true });

        hitZone.on('pointerover', () => {
            btnBorder.clear();
            btnBorder.fillStyle(0xffb000, 1);
            btnBorder.fillRect(width * 0.5 - btnW / 2, btnY - btnH / 2, btnW, btnH);
            btnText.setColor('#000000');
        });

        hitZone.on('pointerout', () => {
            btnBorder.clear();
            btnBorder.lineStyle(1, 0xffb000, 1);
            btnBorder.strokeRect(width * 0.5 - btnW / 2, btnY - btnH / 2, btnW, btnH);
            btnText.setColor('#ffb000');
        });

        hitZone.on('pointerdown', () => {
            this.cameras.main.fadeOut(400, 0, 0, 0);
            this.cameras.main.once('camerafadeoutcomplete', () => {
                this.scene.start('BootScene');
            });
        });

        // ─── Resize ──────────────────────────────────────────────
        this.scale.on('resize', () => this.scene.restart(data), this);
    }

    shutdown() {
        this.scale.off('resize');
    }
}
