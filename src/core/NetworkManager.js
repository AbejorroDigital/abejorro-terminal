/**
 * NetworkManager — Controlador de la topología de red virtual.
 *
 * Gestiona la definición de nodos de la red (cargados desde `data/levels/`),
 * la autenticación al conectar y la carga del filesystem correspondiente en
 * el FileSystemManager activo. Desacoplado del renderizado.
 *
 * @module core/NetworkManager
 */

export class NetworkManager {
    /**
     * @param {import('./FileSystemManager').FileSystemManager} fileSystemManager
     * @param {import('./GameStateManager').GameStateManager} gameState
     */
    constructor(fileSystemManager, gameState) {
        /** @type {import('./FileSystemManager').FileSystemManager} */
        this._fs = fileSystemManager;

        /** @type {import('./GameStateManager').GameStateManager} */
        this._state = gameState;

        /** @type {Map<string, object>} Mapa de IP → datos del nodo. */
        this._nodesByIp = new Map();

        /** @type {Map<string, object>} Mapa de nombre → datos del nodo. */
        this._nodesByName = new Map();

        /** @type {Map<string, object>} Filesystems cargados por nodeId. */
        this._filesystems = new Map();
    }

    // ─── Carga de Datos ──────────────────────────────────────────

    /**
     * Carga la definición de nivel con sus nodos.
     * Debe llamarse después de que Phaser cargue el JSON del nivel.
     *
     * @param {object} levelData — JSON de `data/levels/level_XX.json`.
     */
    loadLevel(levelData) {
        this._nodesByIp.clear();
        this._nodesByName.clear();

        for (const node of levelData.nodes) {
            this._nodesByIp.set(node.ip, node);
            this._nodesByName.set(node.name, node);
        }
    }

    /**
     * Registra el filesystem cargado para un nodo específico.
     *
     * @param {string} nodeId — Identificador del nodo (e.g. "gateway").
     * @param {object} fsData — Objeto JSON del filesystem.
     */
    registerFilesystem(nodeId, fsData) {
        this._filesystems.set(nodeId, fsData);
    }

    // ─── Conexiones ──────────────────────────────────────────────

    /**
     * Intenta conectar a un nodo por IP.
     *
     * @param {string} ip — Dirección IP del nodo destino.
     * @param {string|null} password — Contraseña proporcionada (null si no se pide).
     * @returns {{ success: boolean, nodeName?: string, requiresAuth?: boolean, error?: string }}
     */
    connect(ip, password = null) {
        const node = this._nodesByIp.get(ip);
        if (!node) {
            return { success: false, error: 'Host inalcanzable.' };
        }

        // Nodo sin seguridad: acceso libre
        if (node.securityLevel === 0) {
            this._activateNode(node);
            return { success: true, nodeName: node.name };
        }

        // Nodo con seguridad: se necesita contraseña
        if (password === null) {
            return { success: false, requiresAuth: true, nodeName: node.name };
        }

        if (password === node.password) {
            this._activateNode(node);
            return { success: true, nodeName: node.name };
        }

        return { success: false, error: 'Acceso denegado. Contraseña incorrecta.' };
    }

    /**
     * Desconecta del nodo actual y regresa al Gateway.
     *
     * @returns {{ success: boolean, message: string }}
     */
    disconnect() {
        const currentNode = this._nodesByName.get(this._state.connectedTo);
        if (currentNode && currentNode.isStartNode) {
            return { success: false, message: 'No puedes cerrar la sesión base.' };
        }

        // Volver al nodo de inicio
        const startNode = [...this._nodesByName.values()].find(n => n.isStartNode);
        if (startNode) {
            this._activateNode(startNode);
        }
        return { success: true, message: `Cerrando conexión con ${this._state.connectedTo}...` };
    }

    /**
     * Devuelve los datos del nodo actualmente conectado.
     * @returns {object|undefined}
     */
    getCurrentNode() {
        return this._nodesByName.get(this._state.connectedTo);
    }

    /**
     * Busca un nodo por nombre.
     * @param {string} name — Nombre del nodo.
     * @returns {object|undefined}
     */
    getNodeByName(name) {
        return this._nodesByName.get(name);
    }

    // ─── Hacking ─────────────────────────────────────────────────

    /**
     * Ejecuta una rutina de hack contra un objetivo nombrado.
     *
     * @param {string} targetName — Nombre del objetivo (e.g. "mainframe").
     * @returns {{ success: boolean, message: string, revealedPassword?: string }}
     */
    hack(targetName) {
        const node = this._nodesByName.get(
            // Buscar case-insensitive
            [...this._nodesByName.keys()].find(
                k => k.toLowerCase() === targetName.toLowerCase()
            )
        );

        if (!node) {
            return { success: false, message: 'Objetivo no encontrado en la red.' };
        }

        if (!node.hackable) {
            return { success: false, message: 'Hack fallido: Objetivo no vulnerable a este método.' };
        }

        if (node.hackRequires && !this._state.hasItem(node.hackRequires)) {
            return { success: false, message: 'ERROR: No se pudo romper el cifrado. Faltan llaves lógicas.' };
        }

        return {
            success: true,
            message: `Fragmento detectado. Clave bypass generada: '${node.hackReveals}'`,
            revealedPassword: node.hackReveals,
        };
    }

    // ─── Internos ────────────────────────────────────────────────

    /**
     * Activa un nodo: carga su filesystem y actualiza el estado global.
     * @param {object} node — Datos del nodo desde el levelData.
     * @private
     */
    _activateNode(node) {
        const fsData = this._filesystems.get(node.id);
        if (fsData) {
            this._fs.loadFilesystem(fsData);
        }
        this._state.switchNode(node.name, fsData?.defaultUsername || 'Abejorro');
    }
}
