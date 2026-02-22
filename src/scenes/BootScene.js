/**
 * BootScene — Escena de precarga e inicialización.
 *
 * Carga todos los assets JSON de la capa `data/` como recursos de Phaser,
 * inicializa los managers del Core con los datos cargados y transiciona
 * hacia MenuScene. Actúa como el puente entre los datos estáticos y la
 * lógica de dominio.
 *
 * @module scenes/BootScene
 */
import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    /**
     * Precarga de assets: JSON de niveles, filesystems, diálogos y fuentes.
     * Phaser cachea automáticamente cada recurso bajo su key.
     */
    preload() {
        // ─── JSON Data Layer ─────────────────────────────────────
        this.load.json('level_01', 'data/levels/level_01.json');
        this.load.json('fs_gateway', 'data/filesystem/gateway.json');
        this.load.json('fs_node01', 'data/filesystem/node01.json');
        this.load.json('fs_mainframe', 'data/filesystem/mainframe.json');
        this.load.json('dialogues_intro', 'data/dialogues/intro.json');

        // ─── Audio Assets ────────────────────────────────────────
        this.load.audio('sfx_error', 'assets/music/error.ogg');
        this.load.audio('sfx_success', 'assets/music/exito.ogg');
        this.load.audio('sfx_gameover', 'assets/music/gameover.ogg');
        this.load.audio('music_01', 'assets/music/musica (1).ogg');
        this.load.audio('music_02', 'assets/music/musica (2).ogg');
        this.load.audio('music_03', 'assets/music/musica (3).ogg');
        this.load.audio('music_04', 'assets/music/musica (4).ogg');
        this.load.audio('music_05', 'assets/music/musica (5).ogg');

        // ─── Indicador de carga (feedback visual mínimo) ─────────
        const { width, height } = this.scale;
        const barWidth = width * 0.4;
        const barHeight = 4;
        const barX = (width - barWidth) / 2;
        const barY = height / 2;

        const progressBar = this.add.graphics();
        const progressBg = this.add.graphics();

        progressBg.fillStyle(0x332200, 0.8);
        progressBg.fillRect(barX, barY, barWidth, barHeight);

        this.load.on('progress', (value) => {
            progressBar.clear();
            progressBar.fillStyle(0xffb000, 1);
            progressBar.fillRect(barX, barY, barWidth * value, barHeight);
        });

        this.load.on('complete', () => {
            progressBar.destroy();
            progressBg.destroy();
        });
    }

    /**
     * Una vez cargados los datos, los inyecta en el registro global
     * y transiciona a la pantalla de menú.
     */
    create() {
        // Almacenar los datos cargados en el registro del juego
        // para que las demás escenas puedan accederlos vía this.registry
        this.registry.set('levelData', this.cache.json.get('level_01'));
        this.registry.set('fs_gateway', this.cache.json.get('fs_gateway'));
        this.registry.set('fs_node01', this.cache.json.get('fs_node01'));
        this.registry.set('fs_mainframe', this.cache.json.get('fs_mainframe'));
        this.registry.set('dialogues', this.cache.json.get('dialogues_intro'));

        // Transición suave a MenuScene
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('MenuScene');
        });
    }
}
