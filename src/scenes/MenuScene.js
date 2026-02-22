/**
 * MenuScene — Pantalla de inicio del simulador.
 *
 * Reproduce la estética CRT ámbar del terminal con efecto glitch en el
 * título y un botón interactivo para iniciar la partida.
 * Usa coordenadas relativas (porcentajes del viewport) para soportar
 * pantalla completa sin distorsiones.
 *
 * @module scenes/MenuScene
 */
import { GameStateMachine, GameStates } from '@core/GameStateMachine.js';
import { SoundManager } from '@core/SoundManager.js';
import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
    constructor() {
        super({ key: 'MenuScene' });
    }

    create() {
        const { width, height } = this.scale;

        // ─── Inicializar Managers ───────────────────────────────
        this._initManagers();

        this.cameras.main.fadeIn(500, 0, 0, 0);

        // ─── Fondo con gradiente radial simulado ─────────────────
        this._createBackground(width, height);

        // ─── Efecto scanlines (overlay) ──────────────────────────
        this._createScanlines(width, height);

        // ─── Título con efecto glitch ────────────────────────────
        this._titleText = this.add.text(width * 0.5, height * 0.35, 'Abejorro Digital - Terminal', {
            fontFamily: '"ZenDots-Regular", sans-serif',
            fontSize: `${Math.max(24, width * 0.03)}px`,
            color: '#ffb000',
            align: 'center',
        }).setOrigin(0.5);

        // Efecto glitch periódico sobre el título
        this.time.addEvent({
            delay: 100,
            loop: true,
            callback: () => {
                if (Math.random() > 0.85) {
                    this._titleText.setX(width * 0.5 + Phaser.Math.Between(-3, 3));
                    this.time.delayedCall(50, () => this._titleText.setX(width * 0.5));
                }
            },
        });

        // ─── Subtítulo ───────────────────────────────────────────
        this.add.text(width * 0.5, height * 0.45, 'ESTABLECIENDO CONEXIÓN SEGURA...', {
            fontFamily: '"Fira Code", monospace',
            fontSize: `${Math.max(12, width * 0.012)}px`,
            color: '#ffb000',
            alpha: 0.5,
            align: 'center',
        }).setOrigin(0.5);

        // ─── Botón de inicio ─────────────────────────────────────
        this._createStartButton(width, height);

        // ─── Responsive resize ───────────────────────────────────
        this.scale.on('resize', this._handleResize, this);
    }

    /**
     * Crea un fondo oscuro con brillo central simulando un monitor CRT.
     * @private
     */
    _createBackground(w, h) {
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 1);
        bg.fillRect(0, 0, w, h);

        // Brillo central sutil
        bg.fillStyle(0x1a0f00, 0.6);
        bg.fillCircle(w * 0.5, h * 0.5, Math.min(w, h) * 0.5);
    }

    /**
     * Overlay de scanlines horizontales simulando un CRT.
     * @private
     */
    _createScanlines(w, h) {
        const scanlines = this.add.graphics();
        scanlines.setAlpha(0.08);
        for (let y = 0; y < h; y += 4) {
            scanlines.fillStyle(0x000000, 1);
            scanlines.fillRect(0, y, w, 2);
        }
        scanlines.setDepth(100);
    }

    /**
     * Botón "INICIAR SECUENCIA" con efectos hover/click.
     * @private
     */
    _createStartButton(w, h) {
        const btnY = h * 0.6;
        const btnW = Math.max(200, w * 0.2);
        const btnH = 40;

        // Borde del botón
        const btnBorder = this.add.graphics();
        btnBorder.lineStyle(1, 0xffb000, 1);
        btnBorder.strokeRect(w * 0.5 - btnW / 2, btnY - btnH / 2, btnW, btnH);

        // Texto del botón
        const btnText = this.add.text(w * 0.5, btnY, 'INICIAR SECUENCIA', {
            fontFamily: '"Fira Code", monospace',
            fontSize: `${Math.max(14, w * 0.014)}px`,
            color: '#ffb000',
            align: 'center',
        }).setOrigin(0.5);

        // Zona interactiva
        const hitZone = this.add.zone(w * 0.5, btnY, btnW, btnH).setInteractive({ useHandCursor: true });

        hitZone.on('pointerover', () => {
            btnBorder.clear();
            btnBorder.fillStyle(0xffb000, 1);
            btnBorder.fillRect(w * 0.5 - btnW / 2, btnY - btnH / 2, btnW, btnH);
            btnText.setColor('#000000');
        });

        hitZone.on('pointerout', () => {
            btnBorder.clear();
            btnBorder.lineStyle(1, 0xffb000, 1);
            btnBorder.strokeRect(w * 0.5 - btnW / 2, btnY - btnH / 2, btnW, btnH);
            btnText.setColor('#ffb000');
        });

        hitZone.on('pointerdown', () => {
            this._soundControl.playSFX('sfx_success');
            this.cameras.main.fadeOut(400, 0, 0, 0);
            this.cameras.main.once('camerafadeoutcomplete', () => {
                this.scene.start('TerminalScene', {
                    persistedManagers: {
                        soundControl: this._soundControl,
                        fsm: this._fsm
                    }
                });
            });
        });
    }

    /**
     * Handler de redimensionamiento. Reconstruye la escena en la nueva resolución.
     * @param {Phaser.Structs.Size} gameSize
     * @private
     */
    _handleResize(gameSize) {
        const { width, height } = gameSize;
        this.cameras.main.setViewport(0, 0, width, height);
        // Reinicializar la escena al redimensionar para redibujar coordenadas
        this.scene.restart();
    }

    /**
     * Instancia los managers necesarios para el sonido y el estado.
     * @private
     */
    _initManagers() {
        // Solo instanciar si no existen (evita bucles en restarts por resize)
        if (this._soundControl) return;

        this._soundControl = new SoundManager(this.sound);
        this._fsm = new GameStateMachine();

        // Configurar playlist
        this._soundControl.setPlaylist(['music_01', 'music_02', 'music_03', 'music_04', 'music_05']);
        this._soundControl.playPlaylist();

        // Transicionar a estado MENU
        this._fsm.transitionTo(GameStates.MENU);
    }

    shutdown() {
        this.scale.off('resize', this._handleResize, this);
    }
}
