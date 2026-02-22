
---

# Abejorro Terminal (v.1.0.0)


## Documentación Técnica y Guía de Infiltración

Este documento detalla la arquitectura, el sistema de archivos virtual y los protocolos de resolución para el simulador de hacking **Abejorro Terminal**. Ha sido diseñado para servir de contexto operativo a agentes de IA y usuarios con privilegios elevados.

---

### 1. Arquitectura del Entorno

El videojuego se define como una simulación de terminal basada en eventos, la cual opera sobre un sistema de archivos virtualizado y una red compuesta por tres nodos fundamentales:

* **Gateway (127.0.0.1):** Constituye el punto de entrada inicial del jugador. En su estructura residen los registros de acceso y las trazas necesarias para identificar la red interna.
* **Node_01 (192.168.1.55):** Un nodo de seguridad intermedia. El acceso a este segmento requiere credenciales específicas, las cuales se encuentran filtradas de forma inadvertida en los registros del Gateway.
* **Mainframe (10.0.0.1):** Representa el núcleo del sistema. Este nodo implementa un cifrado de alto nivel y custodia la base de datos final, el objetivo último de la incursión.

---

### 2. Repertorio de Comandos (API de Usuario)

Para interactuar con el entorno, el operador dispone de las siguientes funciones de consola:

| Comando | Descripción Operativa |
| --- | --- |
| `ls` | Enumera las entidades (archivos y directorios) en la ruta actual. |
| `cd [dir]` | Modifica el puntero de ubicación en el sistema de archivos. |
| `cat [archivo]` | Vuelca el flujo de datos de un archivo directamente en la consola. |
| `ssh [ip]` | Inicia un protocolo de conexión remota. Activa una solicitud de credenciales si el nodo es seguro. |
| `download [archivo]` | Transfiere un objeto del servidor remoto al inventario local del jugador. |
| `hack [objetivo]` | Ejecuta una rutina de fuerza bruta. Solo es efectivo contra el Mainframe si se posee la clave adecuada. |
| `inventory` | Despliega los datos persistentes y objetos recolectados durante la sesión. |

---

### 3. Secuencia Lógica hacia la Victoria (Walkthrough)

La extracción exitosa de la base de datos requiere la ejecución estricta de la siguiente cadena de eventos:

#### Fase I: Recolección de Inteligencia

El inicio de la operación tiene lugar en el **Gateway**. El operador debe navegar hacia el directorio de registros para localizar las credenciales del nodo adyacente.

1. `cd logs`
2. `cat connection.log`

* **Resultado:** Obtención de la IP `192.168.1.55` y la contraseña `blue_phoenix_2024`.

#### Fase II: Infiltración en el Nodo de Seguridad

Se debe realizar un salto lateral hacia el **Node_01** para asegurar la llave criptográfica necesaria para el vector de ataque final.

1. `ssh 192.168.1.55` (Ingresar la contraseña obtenida previamente).
2. `ls`
3. `download secret_key.txt`

* **Resultado:** El inventario local se actualiza con el fragmento `0x88AF1`, componente indispensable para el bypass del Mainframe.

#### Fase III: Vulneración del Núcleo

Provisto de la llave, el jugador procede a encarar el servidor central.

1. `ssh 10.0.0.1`
2. `hack mainframe`

* **Resultado:** El sistema valida el fragmento en el inventario y genera la contraseña maestra: `0x88AF1_ROOT`.

#### Fase IV: Extracción Final

La fase de post-explotación culmina con el acceso total a los activos críticos.

1. `ssh 10.0.0.1` (Utilizando la credencial `0x88AF1_ROOT`).
2. `ls`
3. `cat DATABASE_SECURE.db`

* **Resultado:** Acceso total a los datos y conclusión exitosa de la misión.

---

### 4. Consideraciones de Diseño

* **Interfaz:** Se ha implementado una estética **CRT ámbar**, enriquecida con efectos de parpadeo y líneas de escaneo para profundizar la inmersión táctica del usuario.
* **Gestión de Estado:** El motor del juego administra un objeto global denominado `gameState`. Este se encarga de rastrear el nivel de acceso y el contenido del inventario en tiempo real, garantizando que las acciones ejecutadas en un nodo alteren dinámicamente las posibilidades de interacción en el resto de la red.

---