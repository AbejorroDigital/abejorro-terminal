/**
 * GameStateManager — Módulo de gestión de estado global del simulador.
 *
 * Centraliza el estado mutable de la partida (posición en el sistema de archivos,
 * inventario, nodo conectado, nivel de acceso) y expone un sistema de eventos
 * ligero (Observer) para que las capas de presentación reaccionen a cambios
 * sin acoplar la lógica del Core a Phaser ni al DOM.
 *
 * @module core/GameStateManager
 */

export class GameStateManager {
    /**
     * Construye el estado inicial del juego.
     * Los valores representan una sesión nueva en el nodo Gateway.
     */
    constructor() {
        /** @type {string} Ruta actual dentro del sistema de archivos virtual. */
        this.currentPath = '/';

        /** @type {string} Nombre del nodo de red al que el jugador está conectado. */
        this.connectedTo = 'Gateway';

        /** @type {string} Nombre de usuario mostrado en el prompt. */
        this.username = 'Abejorro';

        /** @type {number} Nivel de acceso (0=Abejorro, 1=operator, 2=admin). */
        this.accessLevel = 0;

        /** @type {string[]} Archivos descargados por el jugador. */
        this.inventory = [];

        /** @type {string[]} Historial de comandos ejecutados. */
        this.history = [];

        /** @type {Map<string, Function[]>} Listeners registrados por evento. */
        this._listeners = new Map();
    }

    // ─── Inventario ──────────────────────────────────────────────

    /**
     * Agrega un archivo al inventario si no existe previamente.
     * @param {string} item — Nombre del archivo a añadir.
     * @returns {boolean} `true` si se añadió, `false` si ya existía.
     */
    addToInventory(item) {
        if (this.inventory.includes(item)) return false;
        this.inventory.push(item);
        this._emit('inventoryChange', { item, inventory: [...this.inventory] });
        return true;
    }

    /**
     * Verifica si un archivo está en el inventario.
     * @param {string} item — Nombre del archivo a buscar.
     * @returns {boolean}
     */
    hasItem(item) {
        return this.inventory.includes(item);
    }

    // ─── Navegación ──────────────────────────────────────────────

    /**
     * Actualiza la ruta actual y emite el evento correspondiente.
     * @param {string} newPath — Ruta absoluta en el filesystem virtual.
     */
    setCurrentPath(newPath) {
        this.currentPath = newPath;
        this._emit('pathChange', { path: newPath });
    }

    // ─── Conexión de Red ─────────────────────────────────────────

    /**
     * Cambia el nodo activo, actualiza el username y resetea la ruta.
     * @param {string} nodeName — Nombre del nodo destino.
     * @param {string} username — Usuario asignado al nodo.
     */
    switchNode(nodeName, username) {
        this.connectedTo = nodeName;
        this.username = username;
        this.currentPath = '/';
        this._emit('nodeChange', { node: nodeName, username });
    }

    // ─── Historial ───────────────────────────────────────────────

    /**
     * Registra un comando en el historial de la sesión.
     * @param {string} command — Texto completo del comando ejecutado.
     */
    pushHistory(command) {
        this.history.push(command);
    }

    // ─── Reset ───────────────────────────────────────────────────

    /**
     * Reinicia el estado completo a los valores por defecto de una sesión nueva.
     */
    reset() {
        this.currentPath = '/';
        this.connectedTo = 'Gateway';
        this.username = 'Abejorro';
        this.accessLevel = 0;
        this.inventory = [];
        this.history = [];
        this._emit('reset', {});
    }

    // ─── Sistema de Eventos (Observer) ───────────────────────────

    /**
     * Suscribe una función a un evento nombrado.
     * @param {string} event — Nombre del evento.
     * @param {Function} callback — Función invocada al emitir.
     */
    on(event, callback) {
        if (!this._listeners.has(event)) this._listeners.set(event, []);
        this._listeners.get(event).push(callback);
    }

    /**
     * Emite un evento, invocando todos los listeners registrados.
     * @param {string} event — Nombre del evento.
     * @param {object} data — Payload del evento.
     * @private
     */
    _emit(event, data) {
        const handlers = this._listeners.get(event);
        if (handlers) handlers.forEach(fn => fn(data));
    }
}
