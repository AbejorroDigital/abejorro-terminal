---

## Estructura Arquitectural: Abejorro Terminal (v.1.0.0)

La organización del proyecto se rige por el principio de **separación de intereses**, asegurando que el contenido narrativo y los datos del sistema residan en su propio ecosistema, listos para ser procesados por los módulos del `core`.

### Jerarquía de Directorios Refinada

* **`abejorro-terminal/`**
* **`.agent/skills/my-skill/`**
* `SKILL.md` — *El manifiesto de comportamiento y reglas de desarrollo para la IA.*


* **`assets/`** — *Recursos binarios de alta fidelidad.*
* `fonts/`, `sfx/`, `music/`, `images/`
* `shaders/` — *Implementaciones de GLSL para el post-procesado CRT y distorsiones de señal.*


* **`data/`** — *La capa de persistencia estática y definición de niveles.*
* `levels/` — *Configuraciones JSON para cada escenario de hacking.*
* `filesystem/` — *Estructura predefinida de carpetas y archivos para el simulador.*
* `dialogues/` — *Árboles de decisión y textos para las secuencias narrativas.*


* **`src/`** — *Núcleo operativo del cliente (Vite + Phaser).*
* **`core/`** — *Lógica agnóstica al renderizado (FileSystem, NetworkManager, CommandParser).*
* **`scenes/`** — *Orquestación visual y estados de juego (Boot, Menu, Terminal).*
* `config.js` — *Parámetros del motor para escalado dinámico y fullscreen.*
* `main.js` — *Punto de ignición de la aplicación.*


* **`tests/`** — *Validación de integridad mediante Vitest.*
* **`server/`** — *Backend en Node.js/Express para hosting y bypass de restricciones del navegador.*
* `package.json`, `vite.config.js`, `vitest.config.js` — *Configuraciones de entorno.*

---
