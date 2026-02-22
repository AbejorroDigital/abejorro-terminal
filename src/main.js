/**
 * main.js — Punto de ignición de la aplicación Terminal Breach.
 *
 * Instancia el motor Phaser con la configuración definida en config.js.
 * El flujo de escenas comienza en BootScene → MenuScene → TerminalScene.
 *
 * @module main
 */
import Phaser from 'phaser';
import { gameConfig } from './config.js';

/**
 * Instancia global del juego Phaser.
 * Registrada en window para facilitar depuración durante desarrollo.
 */
const game = new Phaser.Game(gameConfig);

// Exponer en desarrollo para inspección desde la consola del navegador
const isDev = (typeof import.meta.env !== 'undefined' && import.meta.env.DEV) ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

if (isDev) {
    window.__PHASER_GAME__ = game;
}
