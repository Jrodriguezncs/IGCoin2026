# IGCoin — Backend de blockchain

Sistema de blockchain educativa para **ISC Tech Expo 2026** del Instituto González Catán. Construido para que el Equipo C lo lea, lo entienda y lo extienda a lo largo del año.

> **Importante para el Equipo C:** este código **no es lo que tienen que hacer**. Es el punto de partida. Su tarea es comprenderlo en profundidad, modificarlo y ser capaces de explicarlo al público durante la Expo.

---

## 📂 Estructura del proyecto

```
igcoin-backend/
├── blockchain.js         ← Lógica central: bloques, hashes, cadena
├── server.js             ← API HTTP con Express
├── package.json          ← Dependencias
├── blockchain.json       ← Archivo que guarda el estado (se crea al correr)
├── public/
│   └── index.html        ← Panel de visualización de bloques
└── README.md             ← Este archivo
```

---

## 🚀 Instalación y arranque

### Requisitos
- Node.js instalado (versión 16 o superior)
- Conexión a internet la primera vez (para instalar Express)

### Primera vez
```bash
cd igcoin-backend
npm install
```

### Correr el servidor
```bash
npm start
```

Si todo funciona, vas a ver algo así:
```
╔══════════════════════════════════════════════╗
║   IGCoin Backend corriendo                   ║
║   http://localhost:3000                      ║
╚══════════════════════════════════════════════╝
```

Abrí en el navegador `http://localhost:3000` y tenés el panel de visualización.

---

## 🧠 Conceptos clave — leer antes de tocar el código

### ¿Qué es un bloque?

Un bloque de IGCoin es simplemente un objeto de JavaScript con esta forma:

```javascript
{
  index: 3,
  timestamp: "2026-11-15T14:30:00Z",
  transactions: [
    { sender: "wallet_001", recipient: "proyecto_5", amount: 25 }
  ],
  previousHash: "a3f5...",
  hash: "b7e2..."
}
```

### ¿Qué es un hash?

Un hash es una "huella digital" del bloque. Se calcula aplicando una función matemática (SHA-256) a todos los datos del bloque. Si cambia **una sola letra** del bloque, el hash cambia completamente.

Probalo: modificá el archivo `blockchain.json` con un editor de texto, cambiá el `amount` de alguna transacción, guardá, reiniciá el servidor y entrá al panel. Vas a ver que dice "CADENA ALTERADA".

### ¿Por qué la cadena es "irrompible"?

Cada bloque incluye el hash del bloque anterior (`previousHash`). Si alguien modifica el bloque 3, su hash cambia. Pero el bloque 4 tiene guardado el hash original del 3, así que al verificar la cadena se detecta la inconsistencia.

Para "ocultar" una modificación habría que recalcular todos los bloques siguientes. En una blockchain real con miles de nodos eso es imposible. En IGCoin es posible pero lleva tiempo explicar por qué no se haría en el mundo real.

---

## 📡 Endpoints de la API — documentación para Equipos A y B

Esta es la documentación que el Equipo C debe mantener actualizada para que los otros equipos puedan integrar su módulo.

### `GET /chain`
Devuelve la cadena completa de bloques.

**Respuesta:**
```json
{
  "chain": [
    {
      "index": 0,
      "timestamp": "2026-04-20T10:00:00Z",
      "transactions": [],
      "previousHash": "0",
      "hash": "abc123..."
    }
  ],
  "length": 1
}
```

**Quién lo usa:** Equipo B (ranking), panel de visualización.

---

### `GET /chain/valid`
Verifica si la cadena está íntegra.

**Respuesta:**
```json
{ "valid": true, "razon": "Cadena íntegra" }
```

**Quién lo usa:** panel de visualización, demo de alteración.

---

### `POST /transactions/new`
Registra una nueva transacción y la incluye inmediatamente en un bloque.

**Body requerido:**
```json
{
  "sender": "wallet_001",
  "recipient": "proyecto_5",
  "amount": 25
}
```

**Respuesta exitosa:**
```json
{
  "message": "Transacción registrada en el bloque 4",
  "transaction": { "sender": "wallet_001", "recipient": "proyecto_5", "amount": 25 }
}
```

**Respuesta con error:**
```json
{ "error": "Saldo insuficiente. Tenés 20 IGCoins, querés enviar 25" }
```

**Validaciones automáticas:**
- El `amount` debe ser mayor a cero
- El `sender` debe tener saldo suficiente (excepto si es `"GENESIS"`)

**Quién lo usa:** Equipo A (formulario de invertir).

---

### `GET /wallet/:id/saldo`
Devuelve el saldo actual de una wallet.

**Ejemplo:** `GET /wallet/visitante_042/saldo`

**Respuesta:**
```json
{ "wallet": "visitante_042", "saldo": 75 }
```

**Quién lo usa:** Equipo A (para mostrar el saldo del visitante).

---

### `GET /wallet/:id/historial`
Devuelve todas las transacciones donde aparece una wallet.

**Respuesta:**
```json
{
  "wallet": "visitante_042",
  "historial": [
    { "sender": "GENESIS", "recipient": "visitante_042", "amount": 100, "bloque": 1 },
    { "sender": "visitante_042", "recipient": "proyecto_3", "amount": 25, "bloque": 3 }
  ]
}
```

**Quién lo usa:** Equipo A (para mostrar las últimas inversiones del visitante).

---

### `GET /ranking`
Devuelve el ranking de proyectos ordenados por IGCoins recibidas.

**Respuesta:**
```json
{
  "ranking": [
    { "wallet": "proyecto_5", "total": 340 },
    { "wallet": "proyecto_2", "total": 275 },
    { "wallet": "proyecto_1", "total": 180 }
  ]
}
```

**Quién lo usa:** Equipo B (pantalla de ranking).

---

### `POST /wallet/crear`
Crea una wallet nueva con saldo inicial. Usar antes del evento para crear las wallets de todos los visitantes.

**Body:**
```json
{ "walletId": "visitante_042", "saldoInicial": 100 }
```

**Quién lo usa:** Equipo A (página `/registro`).

---

### `POST /demo/alterar-bloque` ⚠
**Solo para demo.** Modifica un bloque intencionalmente para mostrar cómo el sistema detecta la alteración.

**Body:**
```json
{ "indice": 2, "nuevoMonto": 9999 }
```

---

## 🧪 Cómo probar la API sin frontend

Desde la terminal, con `curl`:

```bash
# Ver la cadena completa
curl http://localhost:3000/chain

# Crear una wallet
curl -X POST http://localhost:3000/wallet/crear \
  -H "Content-Type: application/json" \
  -d '{"walletId":"test_wallet","saldoInicial":100}'

# Ver saldo
curl http://localhost:3000/wallet/test_wallet/saldo

# Enviar IGCoins
curl -X POST http://localhost:3000/transactions/new \
  -H "Content-Type: application/json" \
  -d '{"sender":"test_wallet","recipient":"proyecto_x","amount":30}'

# Ver ranking
curl http://localhost:3000/ranking

# Verificar integridad
curl http://localhost:3000/chain/valid
```

O desde la consola del navegador (F12 → Consola):

```javascript
// Ver la cadena
fetch('/chain').then(r => r.json()).then(console.log)

// Enviar una transacción
fetch('/transactions/new', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ sender: 'a', recipient: 'b', amount: 10 })
}).then(r => r.json()).then(console.log)
```

---

## 🛠 Tareas para el Equipo C

Lo que deben hacer a lo largo del proyecto:

1. **Semanas 1–2:** leer todo el código de `blockchain.js` y `server.js`. Ser capaces de explicar qué hace cada función. Discutir entre ustedes hasta que quede claro.

2. **Semanas 3–4:** modificar el panel de visualización (`public/index.html`) para que muestre información adicional: cantidad de transacciones del último bloque, wallet con más saldo, gráfico de crecimiento de la cadena.

3. **Semanas 5–6:** mantener actualizada la documentación de la API cada vez que se agregue, cambie o saque un endpoint. Los equipos A y B dependen de este documento.

4. **Semana 7:** preparar el guión de la demo para la Expo. Al menos tiene que incluir:
   - Explicación de qué es un bloque (con el panel a la vista)
   - Envío de una transacción de prueba en vivo
   - Demo de alteración: modificar un bloque y mostrar que el sistema lo detecta
   - Respuesta a las 3 preguntas más comunes del público

5. **Semana 8:** ensayo completo con los otros equipos e integración final.

---

## 🔧 Cómo reiniciar la blockchain desde cero

Si querés empezar con una cadena limpia (útil durante el desarrollo):

1. Parar el servidor (Ctrl+C)
2. Borrar el archivo `blockchain.json`
3. Volver a correr `npm start`

---

## 📚 Para profundizar (opcional)

Si el equipo quiere extender el proyecto más allá del alcance del año:

- **Proof of Work real:** agregar un `nonce` al bloque y requerir que el hash empiece con N ceros antes de aceptar un bloque. Así se simula la "minería" de verdad.
- **Firmas digitales:** cada transacción firmada con una clave privada, verificable con la clave pública. Así solo el dueño de una wallet puede gastar sus IGCoins.
- **Red de nodos:** correr múltiples servidores en distintas PCs del lab y que se sincronicen entre sí. Es el paso que más se acerca a una blockchain real.

Todo esto queda como desafío abierto para el siguiente año.

---

**Proyecto desarrollado en el marco de ISC Tech Expo 2026 — Instituto González Catán**
