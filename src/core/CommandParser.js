/**
 * CommandParser — Motor de parseo y despacho de comandos de terminal.
 *
 * Descompone la entrada de texto del usuario en un objeto estructurado
 * `{ command, args }` y delega la ejecución al handler registrado.
 * El registro dinámico de handlers permite que la capa de presentación
 * (Phaser) extienda los comandos disponibles sin modificar este módulo.
 *
 * @module core/CommandParser
 */

export class CommandParser {
    /**
     * Inicializa el parser con un registro de comandos vacío.
     */
    constructor() {
        /** @type {Map<string, { handler: Function, description: string }>} */
        this._commands = new Map();
    }

    // ─── Registro ────────────────────────────────────────────────

    /**
     * Registra un comando con su handler y descripción para el help.
     *
     * @param {string} name — Nombre del comando (e.g. "ls", "cd").
     * @param {Function} handler — Función ejecutada al invocar el comando.
     *   Recibe `(args: string[], context: object)` y retorna `string[]` con líneas de salida.
     * @param {string} description — Texto descriptivo para el listado de help.
     */
    registerCommand(name, handler, description = '') {
        this._commands.set(name.toLowerCase(), { handler, description });
    }

    // ─── Parseo ──────────────────────────────────────────────────

    /**
     * Descompone una cadena de entrada en comando y argumentos.
     *
     * @param {string} input — Texto crudo del usuario.
     * @returns {{ command: string, args: string[] } | null} — Objeto parseado, o `null` si la entrada es vacía.
     */
    parse(input) {
        const trimmed = (input || '').trim();
        if (!trimmed) return null;

        const parts = trimmed.split(/\s+/);
        return {
            command: parts[0].toLowerCase(),
            args: parts.slice(1),
        };
    }

    // ─── Ejecución ───────────────────────────────────────────────

    /**
     * Ejecuta un comando parseado dentro del contexto proporcionado.
     *
     * @param {{ command: string, args: string[] }} parsed — Resultado de `parse()`.
     * @param {object} context — Objeto con los managers (gameState, fileSystem, network).
     * @returns {{ lines: string[], type?: string }} — Líneas de salida y tipo estilístico opcional.
     */
    execute(parsed, context) {
        if (!parsed) {
            return { lines: [] };
        }

        const entry = this._commands.get(parsed.command);
        if (!entry) {
            return {
                lines: [`Comando no reconocido: ${parsed.command}. Escriba 'help' para ayuda.`],
                type: 'error',
            };
        }

        return entry.handler(parsed.args, context);
    }

    // ─── Consultas ───────────────────────────────────────────────

    /**
     * Devuelve la lista de comandos registrados con sus descripciones.
     * Útil para el comando `help`.
     *
     * @returns {{ name: string, description: string }[]}
     */
    getCommandList() {
        const list = [];
        for (const [name, { description }] of this._commands) {
            list.push({ name, description });
        }
        return list;
    }

    /**
     * Verifica si un comando está registrado.
     *
     * @param {string} name — Nombre del comando.
     * @returns {boolean}
     */
    hasCommand(name) {
        return this._commands.has(name.toLowerCase());
    }
}
