/**
 * phaser-bridge.js
 * 
 * Este archivo actúa como un puente (proxy) entre el script UMD global de Phaser
 * y el sistema de módulos ESM del navegador. Permite mantener la arquitectura
 * profesional de importaciones sin los problemas de resolución de módulos bare.
 */

if (!window.Phaser) {
    console.error('[Terminal Breach] Error: phaser.js no se ha cargado como script global. Verifique index.html');
}

export default window.Phaser;
export const Scene = window.Phaser?.Scene;
export const Game = window.Phaser?.Game;
// Podríamos exportar más si fuera necesario, pero el objeto default 'Phaser' 
// es el que se usa mayoritariamente en el proyecto.
