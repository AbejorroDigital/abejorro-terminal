/**
 * config.js — Configuración central del motor Phaser 3.
 *
 * Define los parámetros de renderizado para el simulador de terminal.
 * El modo RESIZE y el autoCenter garantizan que la interfaz se adapte
 * dinámicamente a cualquier resolución, abandonando el estándar estático 800x600.
 *
 * @module config
 */
import { BootScene } from '@scenes/BootScene.js';
import { GameOverScene } from '@scenes/GameOverScene.js';
import { MenuScene } from '@scenes/MenuScene.js';
import { TerminalScene } from '@scenes/TerminalScene.js';
import Phaser from 'phaser';

/** @type {Phaser.Types.Core.GameConfig} */
export const gameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',

    /**
     * Escalado dinámico: el canvas se redimensiona con la ventana,
     * ocupando el 100% del viewport sin barras negras ni distorsiones.
     */
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: window.innerWidth,
        height: window.innerHeight,
    },

    backgroundColor: '#000000',

    scene: [BootScene, MenuScene, TerminalScene, GameOverScene],

    /**
     * Desactivamos la física: un simulador de terminal no requiere
     * motores de colisión ni gravedad.
     */
    physics: {
        default: false,
    },

    /**
     * Render config: anti-aliasing desactivado para mantener
     * la estética monospace/pixel-perfect del terminal CRT.
     */
    render: {
        pixelArt: false,
        antialias: true,
    },
};
