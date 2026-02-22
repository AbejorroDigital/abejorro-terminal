/**
 * SoundManager — Controlador del sistema de audio.
 *
 * Gestiona la reproducción de música de fondo (BGM) mediante una lista
 * de pistas recursiva y provee métodos para disparar efectos de sonido (SFX).
 * Diseñado para ser agnóstico a la escena, aunque requiere acceso al SoundManager de Phaser.
 *
 * @module core/SoundManager
 */

export class SoundManager {
    /**
     * @param {Phaser.Sound.BaseSoundManager} soundManager — El gestor de sonido de la escena activa.
     */
    constructor(soundManager) {
        this._sound = soundManager;
        this._musicPlaylist = [];
        this._currentMusicIndex = 0;
        /** @type {Phaser.Sound.BaseSound|null} */
        this._currentTrack = null;

        /** @type {number} Volumen maestro para música. */
        this.musicVolume = 0.4;
        /** @type {number} Volumen maestro para SFX. */
        this.sfxVolume = 0.5;
    }

    /**
     * Configura la lista de reproducción recursiva.
     * @param {string[]} keys — Array de keys de audio cargadas en Phaser.
     */
    setPlaylist(keys) {
        this._musicPlaylist = keys;
        this._currentMusicIndex = 0;
    }

    /**
     * Inicia la reproducción de la playlist.
     * Si una canción termina, comienza automáticamente la siguiente.
     */
    playPlaylist() {
        if (this._musicPlaylist.length === 0) return;
        this._playNextTrack();
    }

    /**
     * Detiene la música actual.
     */
    stopMusic() {
        if (this._currentTrack) {
            this._currentTrack.stop();
        }
    }

    /**
     * Reproduce un efecto de sonido puntual.
     * @param {string} key — Key del audio.
     */
    playSFX(key) {
        this._sound.play(key, { volume: this.sfxVolume });
    }

    /**
     * Lógica interna para la transición entre pistas de la playlist.
     * @private
     */
    _playNextTrack() {
        const key = this._musicPlaylist[this._currentMusicIndex];

        if (this._currentTrack) {
            this._currentTrack.stop();
        }

        this._currentTrack = this._sound.add(key, { volume: this.musicVolume });

        this._currentTrack.once('complete', () => {
            this._currentMusicIndex = (this._currentMusicIndex + 1) % this._musicPlaylist.length;
            this._playNextTrack();
        });

        this._currentTrack.play();
        console.log(`[SoundManager] Reproduciendo track: ${key}`);
    }
}
