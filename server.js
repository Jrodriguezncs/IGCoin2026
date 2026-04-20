// ──────────────────────────────────────────────────────────────
//  server.js — API HTTP de IGCoin
// ──────────────────────────────────────────────────────────────
//  Este archivo expone la blockchain a través de endpoints HTTP
//  para que los equipos A (Wallets) y B (Ranking) puedan usarla.
//
//  Para correrlo:
//    1. Instalar dependencias:  npm install
//    2. Iniciar el servidor:    node server.js
//    3. Abrir en el navegador:  http://localhost:3000
// ──────────────────────────────────────────────────────────────

const express = require('express');
const fs = require('fs');
const path = require('path');
const { Blockchain } = require('./blockchain');

const app = express();
const PORT = 3000;
const LEDGER_FILE = path.join(__dirname, 'blockchain.json');

// Middleware: permite recibir y enviar JSON
app.use(express.json());

// Middleware: permite que otros módulos (desde otras IPs de la red)
// llamen a esta API sin que el navegador bloquee las peticiones.
// Esto es crítico para que los equipos A y B puedan conectarse.
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Archivos estáticos: el panel de visualización está en /public
app.use(express.static(path.join(__dirname, 'public')));

// ── Creamos la blockchain ────────────────────────────────────
const igcoin = new Blockchain();

// Si existe un archivo guardado del ledger, lo cargamos.
// Así la blockchain persiste entre reinicios del servidor.
if (fs.existsSync(LEDGER_FILE)) {
  try {
    const datos = JSON.parse(fs.readFileSync(LEDGER_FILE, 'utf8'));
    igcoin.chain = datos.chain;
    igcoin.transaccionesPendientes = datos.transaccionesPendientes || [];
    console.log(`✓ Cadena cargada del archivo (${igcoin.chain.length} bloques)`);
  } catch (e) {
    console.log('⚠ No se pudo cargar el archivo, usando cadena nueva');
  }
}

// Función que guarda la cadena en archivo.
// La llamamos después de cada cambio.
function guardarLedger() {
  fs.writeFileSync(LEDGER_FILE, JSON.stringify({
    chain: igcoin.chain,
    transaccionesPendientes: igcoin.transaccionesPendientes
  }, null, 2));
}

// ══════════════════════════════════════════════════════════════
//  ENDPOINTS DE LA API
//  Los equipos A y B consumen estos endpoints desde su frontend.
// ══════════════════════════════════════════════════════════════

// GET /chain
// Devuelve la cadena completa de bloques.
// Lo usan: Equipo B (para calcular ranking) y el panel de visualización.
app.get('/chain', (req, res) => {
  res.json({
    chain: igcoin.chain,
    length: igcoin.chain.length
  });
});

// GET /chain/valid
// Verifica si la cadena está íntegra o fue alterada.
// Lo usa: el panel de visualización (demo de manipulación).
app.get('/chain/valid', (req, res) => {
  res.json(igcoin.esValida());
});

// POST /transactions/new
// Registra una nueva transacción en la lista de pendientes.
// Body esperado: { sender, recipient, amount }
// Lo usa: Equipo A (formulario de invertir).
app.post('/transactions/new', (req, res) => {
  const { sender, recipient, amount } = req.body;

  // Validaciones
  if (!sender || !recipient || amount === undefined) {
    return res.status(400).json({
      error: 'Faltan datos. Se requieren: sender, recipient, amount'
    });
  }

  // Si no es una carga inicial desde GENESIS, validamos saldo
  if (sender !== 'GENESIS') {
    const saldo = igcoin.calcularSaldo(sender);
    if (saldo < amount) {
      return res.status(400).json({
        error: `Saldo insuficiente. Tenés ${saldo} IGCoins, querés enviar ${amount}`
      });
    }
  }

  try {
    const indiceBloque = igcoin.agregarTransaccion(sender, recipient, amount);

    // Estrategia: minamos automáticamente después de cada transacción
    // para que el sistema responda rápido durante la Expo.
    // En una blockchain real las transacciones se acumulan, pero acá
    // priorizamos que el público vea el cambio al instante.
    igcoin.minarBloque();
    guardarLedger();

    res.json({
      message: `Transacción registrada en el bloque ${indiceBloque}`,
      transaction: { sender, recipient, amount }
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST /mine
// Mina manualmente un bloque con las transacciones pendientes.
// (Normalmente no hace falta llamarlo porque minamos automáticamente
//  en cada transacción, pero queda disponible para demos).
app.post('/mine', (req, res) => {
  const nuevoBloque = igcoin.minarBloque();
  if (!nuevoBloque) {
    return res.json({ message: 'No hay transacciones pendientes para minar' });
  }
  guardarLedger();
  res.json({
    message: 'Bloque minado exitosamente',
    bloque: nuevoBloque
  });
});

// GET /wallet/:id/saldo
// Devuelve el saldo de una wallet.
// Lo usa: Equipo A (para mostrar el saldo del visitante).
app.get('/wallet/:id/saldo', (req, res) => {
  const walletId = req.params.id;
  const saldo = igcoin.calcularSaldo(walletId);
  res.json({ wallet: walletId, saldo });
});

// GET /wallet/:id/historial
// Devuelve el historial de transacciones de una wallet.
// Lo usa: Equipo A (para mostrar las últimas transacciones).
app.get('/wallet/:id/historial', (req, res) => {
  const walletId = req.params.id;
  const historial = igcoin.obtenerHistorial(walletId);
  res.json({ wallet: walletId, historial });
});

// GET /ranking
// Devuelve el ranking de proyectos ordenados por IGCoins recibidas.
// Lo usa: Equipo B (para la pantalla de ranking).
app.get('/ranking', (req, res) => {
  res.json({ ranking: igcoin.obtenerRanking() });
});

// POST /wallet/crear
// Crea una wallet nueva con saldo inicial.
// Se usa desde la página /registro del Equipo A antes del evento.
// Body esperado: { walletId, saldoInicial }
app.post('/wallet/crear', (req, res) => {
  const { walletId, saldoInicial = 100 } = req.body;
  if (!walletId) {
    return res.status(400).json({ error: 'Se requiere walletId' });
  }
  try {
    igcoin.agregarTransaccion('GENESIS', walletId, saldoInicial);
    igcoin.minarBloque();
    guardarLedger();
    res.json({
      message: `Wallet ${walletId} creada con ${saldoInicial} IGCoins`,
      walletId, saldoInicial
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// ══ ENDPOINT DE DEMO ═════════════════════════════════════════
// POST /demo/alterar-bloque
// ⚠ SOLO PARA LA DEMO EN LA EXPO ⚠
// Modifica un bloque arbitrariamente para mostrar cómo el sistema
// detecta la manipulación. En una blockchain real esto es imposible
// porque los nodos no aceptarían la cadena alterada.
app.post('/demo/alterar-bloque', (req, res) => {
  const { indice, nuevoMonto } = req.body;
  if (!igcoin.chain[indice] || !igcoin.chain[indice].transactions[0]) {
    return res.status(400).json({ error: 'Bloque o transacción no encontrados' });
  }
  const valorAnterior = igcoin.chain[indice].transactions[0].amount;
  igcoin.chain[indice].transactions[0].amount = nuevoMonto;
  res.json({
    message: '⚠ Bloque alterado manualmente',
    bloque: indice,
    valorAnterior,
    valorNuevo: nuevoMonto,
    aviso: 'Llamá a GET /chain/valid para ver cómo el sistema detecta la alteración'
  });
});

// ── Arrancamos el servidor ───────────────────────────────────
app.listen(PORT, '0.0.0.0', () => {
  console.log(`
  ╔══════════════════════════════════════════════╗
  ║   IGCoin Backend corriendo                   ║
  ║   http://localhost:${PORT}                        ║
  ║                                              ║
  ║   Panel de visualización:                    ║
  ║   http://localhost:${PORT}/                       ║
  ║                                              ║
  ║   Endpoints disponibles:                     ║
  ║   GET  /chain                                ║
  ║   GET  /chain/valid                          ║
  ║   POST /transactions/new                     ║
  ║   POST /mine                                 ║
  ║   GET  /wallet/:id/saldo                     ║
  ║   GET  /wallet/:id/historial                 ║
  ║   GET  /ranking                              ║
  ║   POST /wallet/crear                         ║
  ╚══════════════════════════════════════════════╝
  `);
});
