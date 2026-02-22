/**
 * FileSystemManager — Motor del sistema de archivos virtual.
 *
 * Recibe un árbol JSON (cargado desde `data/filesystem/`) y expone operaciones
 * de navegación y lectura idénticas a un shell UNIX simplificado.
 * Es completamente agnóstico al renderizado: ninguna referencia a Phaser ni al DOM.
 *
 * @module core/FileSystemManager
 */

export class FileSystemManager {
    /**
     * Inicializa el manager con un árbol de archivos vacío.
     * Usar `loadFilesystem()` para hidratar con datos JSON.
     */
    constructor() {
        /** @type {object} Árbol completo del filesystem activo. */
        this._tree = {};

        /** @type {string} Ruta absoluta actual (e.g. "/", "/logs"). */
        this._currentPath = '/';
    }

    // ─── Carga de Datos ──────────────────────────────────────────

    /**
     * Hidrata el sistema de archivos con datos de un nodo específico.
     * Resetea la ruta al directorio raíz.
     *
     * @param {object} filesystemData — Objeto JSON con la propiedad `tree`.
     */
    loadFilesystem(filesystemData) {
        this._tree = filesystemData.tree || {};
        this._currentPath = '/';
    }

    // ─── Consultas ───────────────────────────────────────────────

    /**
     * Devuelve la ruta actual en el sistema de archivos.
     * @returns {string}
     */
    getCurrentPath() {
        return this._currentPath;
    }

    /**
     * Lista las entradas del directorio actual.
     * Cada entrada incluye nombre y tipo (`file` o `dir`).
     *
     * @returns {{ name: string, type: string }[]} Array de entradas.
     */
    listDir() {
        const dir = this._tree[this._currentPath];
        if (!dir) return [];

        return Object.entries(dir).map(([name, entry]) => ({
            name,
            type: entry.type,
        }));
    }

    /**
     * Lee el contenido textual de un archivo en la ruta actual.
     *
     * @param {string} filename — Nombre del archivo a leer.
     * @returns {{ success: boolean, content?: string, error?: string }}
     */
    readFile(filename) {
        const dir = this._tree[this._currentPath];
        if (!dir || !dir[filename]) {
            return { success: false, error: `${filename}: Archivo no encontrado` };
        }
        if (dir[filename].type !== 'file') {
            return { success: false, error: `${filename}: No es un archivo` };
        }
        return { success: true, content: dir[filename].content };
    }

    /**
     * Cambia el directorio de trabajo actual.
     * Soporta rutas relativas, ".." para subir, y "." o vacío para no-op.
     *
     * @param {string} dirName — Nombre del directorio destino o "..".
     * @returns {{ success: boolean, newPath?: string, error?: string }}
     */
    changeDir(dirName) {
        // No-op
        if (!dirName || dirName === '.') {
            return { success: true, newPath: this._currentPath };
        }

        // Subir al padre
        if (dirName === '..') {
            if (this._currentPath === '/') {
                return { success: true, newPath: '/' };
            }
            const parts = this._currentPath.split('/').filter(Boolean);
            parts.pop();
            this._currentPath = '/' + parts.join('/');
            return { success: true, newPath: this._currentPath };
        }

        // Bajar a un subdirectorio
        const targetPath = this._currentPath === '/'
            ? `/${dirName}`
            : `${this._currentPath}/${dirName}`;

        // Verificar que el directorio existe en el árbol
        const currentDir = this._tree[this._currentPath];
        if (currentDir && currentDir[dirName] && currentDir[dirName].type === 'dir') {
            this._currentPath = targetPath;
            return { success: true, newPath: this._currentPath };
        }

        // También aceptar si el path existe como clave directa del árbol
        if (this._tree[targetPath]) {
            this._currentPath = targetPath;
            return { success: true, newPath: this._currentPath };
        }

        return { success: false, error: `${dirName}: No es un directorio` };
    }

    /**
     * Verifica si un archivo existe en el directorio actual.
     *
     * @param {string} filename — Nombre del archivo.
     * @returns {boolean}
     */
    fileExists(filename) {
        const dir = this._tree[this._currentPath];
        return !!(dir && dir[filename] && dir[filename].type === 'file');
    }
}
