/**
 * GameStateMachine — Máquina de estados finitos para el flujo global.
 *
 * Controla en qué fase de la experiencia se encuentra el usuario, permitiendo
 * transiciones lógicas y emitiendo eventos para que otros managers (como SoundManager)
 * reaccionen al contexto (ej. cambiar música en HACKING).
 *
 * @module core/GameStateMachine
 */

export const GameStates = {
    BOOTING: 'BOOTING',
    MENU: 'MENU',
    TERMINAL: 'TERMINAL',
    HACKING: 'HACKING',
    VICTORY: 'VICTORY',
    GAME_OVER: 'GAME_OVER'
};

export class GameStateMachine {
    constructor() {
        this._currentState = GameStates.BOOTING;
        this._listeners = new Map();
    }

    /**
     * Obtiene el estado actual.
     * @returns {string}
     */
    get state() {
        return this._currentState;
    }

    /**
     * Intenta transicionar a un nuevo estado.
     * @param {string} newState — Uno de los valores de GameStates.
     * @returns {boolean} `true` si la transición fue exitosa.
     */
    transitionTo(newState) {
        if (!GameStates[newState]) {
            console.error(`[FSM] Estado inválido: ${newState}`);
            return false;
        }

        const oldState = this._currentState;
        this._currentState = newState;

        console.log(`[FSM] Transición: ${oldState} -> ${newState}`);
        this._emit('stateChange', { oldState, newState });
        return true;
    }

    /**
     * Sistema de eventos simple para observar cambios de estado.
     */
    on(event, callback) {
        if (!this._listeners.has(event)) this._listeners.set(event, []);
        this._listeners.get(event).push(callback);
    }

    _emit(event, data) {
        const handlers = this._listeners.get(event);
        if (handlers) handlers.forEach(fn => fn(data));
    }
}
