/**
 * server/index.js — Backend Express para Terminal Breach.
 *
 * No es un simple host: actúa como capa de seguridad para evitar
 * restricciones CORS del navegador y como cimiento para futuras
 * funciones de red (persistencia de partidas, leaderboards).
 *
 * @module server
 */
import cors from 'cors';
import express from 'express';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ──────────────────────────────────────────────

/** CORS habilitado para permitir requests desde Vite dev server. */
app.use(cors());

/** Parser JSON para futuras rutas de API. */
app.use(express.json());

// ─── Archivos Estáticos ─────────────────────────────────────

/**
 * Sirve el build de producción de Vite (carpeta dist/).
 * En desarrollo se usa `npm run dev` (Vite dev server) en su lugar.
 */
app.use(express.static(join(__dirname, '..', 'dist')));

// ─── Rutas de API ───────────────────────────────────────────

/** Endpoint de verificación de estado del servidor. */
app.get('/api/health', (req, res) => {
    res.json({
        status: 'online',
        service: 'Terminal Breach: Nexus Cipher',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
    });
});

/**
 * Fallback: cualquier ruta no reconocida devuelve index.html
 * (SPA routing para Phaser).
 */
app.get('*', (req, res) => {
    res.sendFile(join(__dirname, '..', 'dist', 'index.html'));
});

// ─── Inicialización ─────────────────────────────────────────

app.listen(PORT, () => {
    console.log(`[Terminal Breach] Servidor activo en http://localhost:${PORT}`);
    console.log(`[Terminal Breach] Health check: http://localhost:${PORT}/api/health`);
});
