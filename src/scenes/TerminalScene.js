/**
 * TerminalScene — Escena principal del simulador de hacking.
 *
 * Renderiza la consola interactiva completa utilizando objetos Text de Phaser 3.
 * Captura el input de teclado, delega comandos al CommandParser y coordina
 * las interacciones entre FileSystemManager, NetworkManager y GameStateManager.
 *
 * La interfaz opera con coordenadas relativas para el soporte completo
 * de pantalla dinámica, y aplica un overlay CRT con scanlines y flicker.
 *
 * @module scenes/TerminalScene
 */
import { CommandParser } from '@core/CommandParser.js';
import { FileSystemManager } from '@core/FileSystemManager.js';
import { GameStateMachine, GameStates } from '@core/GameStateMachine.js';
import { GameStateManager } from '@core/GameStateManager.js';
import { NetworkManager } from '@core/NetworkManager.js';
import { SoundManager } from '@core/SoundManager.js';
import Phaser from 'phaser';

export class TerminalScene extends Phaser.Scene {
    constructor() {
        super({ key: 'TerminalScene' });
    }

    create() {
        const { width, height } = this.scale;

        // ─── Inicializar Core Managers ────────────────────────────
        this._initManagers();

        // ─── Estado Visual ───────────────────────────────────────
        /** @type {string[]} Líneas renderizadas en el terminal. */
        this._outputLines = [];

        /** @type {string} Texto actual de entrada del usuario. */
        this._inputBuffer = '';

        /** @type {boolean} Si está esperando input de contraseña. */
        this._awaitingPassword = false;

        /** @type {string|null} IP pendiente de autenticación. */
        this._pendingIp = null;

        /** @type {number} Scroll offset para navegación vertical. */
        this._scrollOffset = 0;

        // ─── Configuración Tipográfica ───────────────────────────
        this._fontSize = Math.max(14, Math.min(18, width * 0.013));
        this._lineHeight = this._fontSize * 1.5;
        this._padding = { x: width * 0.025, y: height * 0.02 };
        this._maxVisibleLines = Math.floor((height - this._padding.y * 2 - this._lineHeight * 2) / this._lineHeight);

        // ─── Fondo CRT ───────────────────────────────────────────
        this._createBackground(width, height);
        this._createScanlines(width, height);

        // ─── Textos de Output y Prompt ───────────────────────────
        this._outputText = this.add.text(this._padding.x, this._padding.y, '', {
            fontFamily: '"SUSE Mono", monospace',
            fontSize: `${this._fontSize}px`,
            color: '#ffb000',
            wordWrap: { width: width - this._padding.x * 2 },
            lineSpacing: 4,
        }).setDepth(10);

        this._promptText = this.add.text(this._padding.x, height - this._padding.y - this._lineHeight, '', {
            fontFamily: '"SUSE Mono", monospace',
            fontSize: `${this._fontSize}px`,
            color: '#88ff88',
        }).setDepth(10);

        this._cursorVisible = true;
        this.time.addEvent({
            delay: 530,
            loop: true,
            callback: () => { this._cursorVisible = !this._cursorVisible; this._renderPrompt(); },
        });

        // ─── Input de Teclado ────────────────────────────────────
        this.input.keyboard.on('keydown', this._handleKeyDown, this);

        // ─── Scroll con rueda del mouse ──────────────────────────
        this.input.on('wheel', (pointer, gameObjects, deltaX, deltaY) => {
            this._scrollOffset = Phaser.Math.Clamp(
                this._scrollOffset + (deltaY > 0 ? 3 : -3),
                0,
                Math.max(0, this._outputLines.length - this._maxVisibleLines)
            );
            this._renderOutput();
        });

        // ─── Secuencia de Boot ───────────────────────────────────
        this._playBootSequence();

        // ─── Resize Handler ──────────────────────────────────────
        this.scale.on('resize', this._handleResize, this);

        // Fade in
        this.cameras.main.fadeIn(400, 0, 0, 0);
    }

    // ═══════════════════════════════════════════════════════════
    //  INICIALIZACIÓN DEL CORE
    // ═══════════════════════════════════════════════════════════

    /**
     * Instancia y conecta los managers del Core con los datos JSON
     * cargados por BootScene y almacenados en el registry de Phaser.
     * @private
     */
    _initManagers() {
        // Intentar recuperar managers existentes para preservar estado tras resize
        this._gameState = this._gameState || new GameStateManager();
        this._fileSystem = this._fileSystem || new FileSystemManager();
        this._network = this._network || new NetworkManager(this._fileSystem, this._gameState);
        this._parser = this._parser || new CommandParser();
        this._fsm = this._fsm || new GameStateMachine();
        this._soundControl = this._soundControl || new SoundManager(this.sound);

        // Si ya están inicializados, no recargar datos base
        if (this.registry.get('managersInitialized')) {
            return;
        }

        // Configurar playlist
        this._soundControl.setPlaylist(['music_01', 'music_02', 'music_03', 'music_04', 'music_05']);
        this._soundControl.playPlaylist();

        // Transicionar a estado TERMINAL
        this._fsm.transitionTo(GameStates.TERMINAL);

        // Cargar datos del nivel
        const levelData = this.registry.get('levelData');
        this._network.loadLevel(levelData);

        // Registrar filesystems por nodo
        this._network.registerFilesystem('gateway', this.registry.get('fs_gateway'));
        this._network.registerFilesystem('node_01', this.registry.get('fs_node01'));
        this._network.registerFilesystem('mainframe', this.registry.get('fs_mainframe'));

        // Cargar filesystem inicial (Gateway)
        this._fileSystem.loadFilesystem(this.registry.get('fs_gateway'));

        // Diálogos
        this._dialogues = this.registry.get('dialogues');

        // Registrar los comandos
        this._registerCommands();

        this.registry.set('managersInitialized', true);
    }

    /**
     * Registra todos los comandos disponibles en el CommandParser.
     * Cada handler retorna `{ lines, type }` para renderizar.
     * @private
     */
    _registerCommands() {
        const ctx = () => ({
            gameState: this._gameState,
            fileSystem: this._fileSystem,
            network: this._network,
        });

        this._parser.registerCommand('help', () => {
            const cmds = this._parser.getCommandList();
            const lines = ['COMANDOS DISPONIBLES:', ...cmds.map(c => ` ${c.name.padEnd(15)} - ${c.description}`)];
            return { lines };
        }, 'Muestra esta lista de ayuda');

        this._parser.registerCommand('ls', () => {
            const entries = this._fileSystem.listDir();
            if (entries.length === 0) return { lines: ['Directorio vacío.'] };
            const output = entries.map(e => (e.type === 'dir' ? `[DIR] ${e.name}` : `      ${e.name}`)).join('   ');
            return { lines: [output] };
        }, 'Listar archivos en el directorio actual');

        this._parser.registerCommand('cd', (args) => {
            const result = this._fileSystem.changeDir(args[0]);
            if (!result.success) return { lines: [`cd: ${result.error}`], type: 'error' };
            this._gameState.setCurrentPath(result.newPath);
            return { lines: [] };
        }, 'Cambiar de directorio');

        this._parser.registerCommand('cat', (args) => {
            if (!args[0]) return { lines: ['Uso: cat [archivo]'], type: 'error' };
            const result = this._fileSystem.readFile(args[0]);
            if (!result.success) return { lines: [`cat: ${result.error}`], type: 'error' };

            const lines = [`--- CONTENIDO DE ${args[0]} ---`, ...result.content.split('\n')];

            // Verificar condición de victoria
            const levelData = this.registry.get('levelData');
            if (levelData.victoryCondition.type === 'file_read' && args[0] === levelData.victoryCondition.target) {
                this.time.delayedCall(2000, () => {
                    this.cameras.main.fadeOut(500, 0, 0, 0);
                    this.cameras.main.once('camerafadeoutcomplete', () => {
                        this.scene.start('GameOverScene', { victory: true });
                    });
                });
            }

            return { lines };
        }, 'Leer contenido de un archivo');

        this._parser.registerCommand('clear', () => {
            this._outputLines = [];
            this._scrollOffset = 0;
            return { lines: [] };
        }, 'Limpiar la pantalla');

        this._parser.registerCommand('whoami', () => {
            return { lines: [this._gameState.username] };
        }, 'Mostrar usuario actual');

        this._parser.registerCommand('inventory', () => {
            if (this._gameState.inventory.length === 0) return { lines: ['Inventario vacío.'] };
            return { lines: ['ARCHIVOS EN POSESIÓN:', ...this._gameState.inventory.map(i => `- ${i}`)] };
        }, 'Ver archivos descargados');

        this._parser.registerCommand('download', (args) => {
            if (!args[0]) return { lines: ['Uso: download [archivo]'], type: 'error' };
            if (!this._fileSystem.fileExists(args[0])) {
                return { lines: [`Error: ${args[0]} no existe.`], type: 'error' };
            }
            if (!this._gameState.addToInventory(args[0])) {
                return { lines: ['El archivo ya está en tu inventario.'] };
            }

            // Feedback visual: animación de descarga
            this._printLine(`Descargando ${args[0]}...`, 'info');
            this.time.delayedCall(1000, () => {
                this._printLine(`¡${args[0]} descargado con éxito!`, 'success');
                if (args[0] === 'secret_key.txt') {
                    this._printLine('SISTEMA: Has obtenido un fragmento de clave. Revisa tu inventario.', 'warning');
                }
            });

            return { lines: [] }; // Output se maneja por el delayedCall
        }, 'Descargar archivo al inventario');

        this._parser.registerCommand('ssh', (args) => {
            if (!args[0]) return { lines: ['Uso: ssh [dirección_ip]'], type: 'error' };
            this._printLine(`Intentando conexión con ${args[0]}...`, 'info');

            this.time.delayedCall(1500, () => {
                const result = this._network.connect(args[0]);

                if (result.requiresAuth) {
                    this._awaitingPassword = true;
                    this._pendingIp = args[0];
                    this._printLine(`${result.nodeName} requiere autenticación.`, 'warning');
                    this._printLine('Ingrese contraseña:', 'warning');
                    return;
                }

                if (result.success) {
                    this._printLine(`Conectado a ${result.nodeName}.`, 'success');
                    this._printLine(`--- SESIÓN INICIADA EN ${result.nodeName} ---`, 'success');
                } else {
                    this._printLine(`Fallo en la conexión: ${result.error}`, 'error');
                }
            });

            return { lines: [] };
        }, 'Conectar a otro nodo remoto');

        this._parser.registerCommand('exit', () => {
            const result = this._network.disconnect();
            if (!result.success) return { lines: [result.message] };
            this._printLine(result.message);
            this._printLine(`--- SESIÓN INICIADA EN ${this._gameState.connectedTo} ---`, 'success');
            return { lines: [] };
        }, 'Cerrar conexión actual');

        this._parser.registerCommand('hack', (args) => {
            if (!args[0]) return { lines: ['Uso: hack [target_name]'] };
            this._printLine(`Iniciando Brute Force contra ${args[0]}...`, 'info');

            let progress = 0;
            const interval = this.time.addEvent({
                delay: 400,
                repeat: 4,
                callback: () => {
                    progress += 20;
                    this._printLine(`Progreso: ${progress}%...`);
                    if (progress >= 100) {
                        const result = this._network.hack(args[0]);
                        if (result.success) {
                            this._printLine(`SISTEMA: ${result.message}`, 'success');
                        } else {
                            this._printLine(result.message, 'error');
                        }
                    }
                },
            });

            return { lines: [] };
        }, 'Intentar vulnerar una clave (requiere nivel de acceso)');
    }

    // ═══════════════════════════════════════════════════════════
    //  INPUT DE TECLADO
    // ═══════════════════════════════════════════════════════════

    /**
     * Handler global de keydown. Gestiona escritura, ejecución y controles especiales.
     * @param {KeyboardEvent} event
     * @private
     */
    _handleKeyDown(event) {
        // Ignorar teclas modificadoras puras
        if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab'].includes(event.key)) return;

        if (event.key === 'Enter') {
            this._executeInput();
        } else if (event.key === 'Backspace') {
            this._inputBuffer = this._inputBuffer.slice(0, -1);
        } else if (event.key.length === 1) {
            this._inputBuffer += event.key;
        }

        this._renderPrompt();
    }

    /**
     * Ejecuta el contenido del buffer de entrada.
     * Maneja dos modos: normal y autenticación por contraseña.
     * @private
     */
    _executeInput() {
        const input = this._inputBuffer.trim();
        this._inputBuffer = '';

        if (!input) return;

        // Modo autenticación
        if (this._awaitingPassword) {
            this._printLine('> ********'); // Ocultar la contraseña
            const result = this._network.connect(this._pendingIp, input);
            this._awaitingPassword = false;
            this._pendingIp = null;

            if (result.success) {
                this._printLine(`Acceso concedido.`, 'success');
                this._printLine(`--- SESIÓN INICIADA EN ${result.nodeName} ---`, 'success');
            } else {
                this._printLine(`Acceso denegado. Contraseña incorrecta.`, 'error');
            }
            return;
        }

        // Modo normal: echo del comando y ejecución
        const promptStr = this._getPromptString();
        this._printLine(`${promptStr} ${input}`);
        this._gameState.pushHistory(input);

        const parsed = this._parser.parse(input);
        const result = this._parser.execute(parsed, {
            gameState: this._gameState,
            fileSystem: this._fileSystem,
            network: this._network,
        });

        // Renderizar líneas de salida con estilo
        if (result.lines && result.lines.length > 0) {
            const hasError = result.type === 'error';
            if (hasError) {
                this._soundControl.playSFX('sfx_error');
            } else if (result.lines.length > 0 && input !== 'ls') {
                // Éxito para comandos que imprimen algo descriptivo
                this._soundControl.playSFX('sfx_success');
            }

            result.lines.forEach(line => this._printLine(line, result.type));
        }
    }

    // ═══════════════════════════════════════════════════════════
    //  RENDERIZADO
    // ═══════════════════════════════════════════════════════════

    /**
     * Agrega una línea al buffer de salida y actualiza la visualización.
     * @param {string} text — Texto de la línea.
     * @param {string} [type=''] — Estilo: 'error', 'success', 'info', 'warning'.
     * @private
     */
    _printLine(text, type = '') {
        this._outputLines.push({ text, type });
        // Auto-scroll al fondo
        this._scrollOffset = Math.max(0, this._outputLines.length - this._maxVisibleLines);
        this._renderOutput();
    }

    /**
     * Renderiza las líneas visibles del output (con scroll aplicado).
     * @private
     */
    _renderOutput() {
        const visible = this._outputLines.slice(this._scrollOffset, this._scrollOffset + this._maxVisibleLines);
        // Construir texto con colores inline (Phaser no soporta estilos parciales fácilmente,
        // así que usamos el color dominante y añadimos prefijos visuales para otros tipos)
        const formatted = visible.map(line => {
            switch (line.type) {
                case 'error': return `[!] ${line.text}`;
                case 'success': return `[+] ${line.text}`;
                case 'info': return `[*] ${line.text}`;
                case 'warning': return `[~] ${line.text}`;
                default: return line.text;
            }
        }).join('\n');

        this._outputText.setText(formatted);
    }

    /**
     * Renderiza la línea de prompt con cursor parpadeante.
     * @private
     */
    _renderPrompt() {
        const cursor = this._cursorVisible ? '█' : ' ';
        if (this._awaitingPassword) {
            this._promptText.setText(`password: ${'*'.repeat(this._inputBuffer.length)}${cursor}`);
        } else {
            this._promptText.setText(`${this._getPromptString()} ${this._inputBuffer}${cursor}`);
        }
    }

    /**
     * Construye la cadena del prompt basada en el estado actual.
     * @returns {string}
     * @private
     */
    _getPromptString() {
        return `${this._gameState.username}@${this._gameState.connectedTo.toLowerCase()}:${this._gameState.currentPath}$`;
    }

    // ═══════════════════════════════════════════════════════════
    //  SECUENCIA DE ARRANQUE
    // ═══════════════════════════════════════════════════════════

    /**
     * Reproduce la secuencia de textos de boot con un efecto de teletipo.
     * @private
     */
    _playBootSequence() {
        const boot = this._dialogues?.sequences?.boot || [];
        const connected = this._dialogues?.sequences?.connected || [];
        const allLines = [...boot, ...connected];

        let accumulatedDelay = 0;

        allLines.forEach((entry) => {
            const lineDelay = entry.delay || 500;
            accumulatedDelay += lineDelay;

            this.time.delayedCall(accumulatedDelay, () => {
                this._typeLine(entry.text);
            });
        });
    }

    /**
     * Imprime una línea carácter por carácter.
     * @param {string} text
     * @param {string} type
     * @private
     */
    _typeLine(text, type = '') {
        const chars = text.split('');
        let currentText = '';

        // Creamos la entrada en el buffer de salida inmediatamente
        const lineIndex = this._outputLines.length;
        this._outputLines.push({ text: '', type });

        chars.forEach((char, i) => {
            this.time.delayedCall(i * 30, () => {
                currentText += char;
                this._outputLines[lineIndex].text = currentText;
                this._renderOutput();
            });
        });
    }

    // ═══════════════════════════════════════════════════════════
    //  VISUAL CRT
    // ═══════════════════════════════════════════════════════════

    /**
     * Fondo con gradiente radial simulado.
     * @private
     */
    _createBackground(w, h) {
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 1);
        bg.fillRect(0, 0, w, h);

        // Borde interior luminoso (simula reflexión CRT)
        bg.lineStyle(2, 0x332200, 1);
        bg.strokeRect(8, 8, w - 16, h - 16);

        // Brillo central sutil
        bg.fillStyle(0x1a0f00, 0.4);
        bg.fillCircle(w * 0.5, h * 0.5, Math.min(w, h) * 0.45);
    }

    /**
     * Overlay de scanlines horizontales para efecto CRT.
     * @private
     */
    _createScanlines(w, h) {
        const scanlines = this.add.graphics();
        scanlines.setAlpha(0.06);
        for (let y = 0; y < h; y += 4) {
            scanlines.fillStyle(0x000000, 1);
            scanlines.fillRect(0, y, w, 2);
        }
        scanlines.setDepth(100);

        // Flicker sutil
        this.tweens.add({
            targets: scanlines,
            alpha: { from: 0.04, to: 0.08 },
            duration: 150,
            yoyo: true,
            repeat: -1,
        });
    }

    /**
     * Reconstruye la escena al redimensionar la ventana.
     * @private
     */
    _handleResize(gameSize) {
        // Preservar output lines al reiniciar
        const savedLines = [...this._outputLines];
        const savedBuffer = this._inputBuffer;
        const savedAwait = this._awaitingPassword;
        const savedIp = this._pendingIp;

        this.scene.restart();

        // Los datos del Core ahora persisten porque _initManagers los reutiliza de la instancia
        this.scene.restart({
            persistedManagers: {
                gameState: this._gameState,
                fileSystem: this._fileSystem,
                network: this._network,
                parser: this._parser,
                fsm: this._fsm,
                soundControl: this._soundControl,
                outputLines: savedLines,
                inputBuffer: savedBuffer,
                awaitingPassword: savedAwait,
                pendingIp: savedIp
            }
        });
    }

    /**
     * Phaser lifecycle init. Captura los datos persistidos en el resize.
     */
    init(data) {
        if (data && data.persistedManagers) {
            this._gameState = data.persistedManagers.gameState;
            this._fileSystem = data.persistedManagers.fileSystem;
            this._network = data.persistedManagers.network;
            this._parser = data.persistedManagers.parser;
            this._fsm = data.persistedManagers.fsm;
            this._soundControl = data.persistedManagers.soundControl;
            this._outputLines = data.persistedManagers.outputLines;
            this._inputBuffer = data.persistedManagers.inputBuffer;
            this._awaitingPassword = data.persistedManagers.awaitingPassword;
            this._pendingIp = data.persistedManagers.pendingIp;
        }
    }

    shutdown() {
        this.scale.off('resize', this._handleResize, this);
        this.input.keyboard.off('keydown', this._handleKeyDown, this);
    }
}
