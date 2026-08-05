// Simula un ESP32 hablando el protocolo de CampusFlow (ver protocol.types.ts).
// Uso:
//   node scripts/simulated-node.js --id=sim-01 --zone=parqueadero-B --host=localhost
//
// Variables disponibles (todas opcionales, con valor por defecto):
//   --id      nodeId del nodo simulado (default: sim-01)
//   --zone    zona/ubicación (default: zona-A)
//   --host    IP/host del servidor NestJS (default: localhost)
//   --udpPort puerto UDP de descubrimiento (default: 5001)
//   --tcpPort puerto TCP de datos/comandos (default: 5000)

const dgram = require('dgram');
const net = require('net');

function parseArgs() {
  const args = {};
  for (const arg of process.argv.slice(2)) {
    const match = arg.match(/^--([^=]+)=(.*)$/);
    if (match) args[match[1]] = match[2];
  }
  return args;
}

const args = parseArgs();
const nodeId = args.id || 'sim-01';
const zone = args.zone || 'zona-A';
const sensorType = 'distance';
const host = args.host || 'localhost';
const udpPort = Number(args.udpPort) || 5001;
const tcpPort = Number(args.tcpPort) || 5000;

const OCCUPIED_THRESHOLD_CM = 50;

function log(...msg) {
  console.log(`[${nodeId}]`, ...msg);
}

// --- 1. Descubrimiento por UDP: se anuncia periódicamente al servidor ---
const udpSocket = dgram.createSocket('udp4');

function sendHello() {
  const hello = { type: 'hello', nodeId, zone, sensorType };
  const buf = Buffer.from(JSON.stringify(hello));
  udpSocket.send(buf, udpPort, host, (err) => {
    if (err) log('Error enviando hello UDP:', err.message);
    else log('hello enviado por UDP');
  });
}

sendHello();
const helloInterval = setInterval(sendHello, 5000);

// --- 2. Canal de datos por TCP: lecturas periódicas + recepción de comandos ---
const socket = net.connect(tcpPort, host, () => {
  log(`conectado por TCP a ${host}:${tcpPort}`);
});

let buffer = '';
socket.on('data', (chunk) => {
  buffer += chunk.toString('utf-8');
  let idx;
  while ((idx = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (!line) continue;
    try {
      const message = JSON.parse(line);
      handleServerMessage(message);
    } catch {
      log('mensaje TCP no es JSON válido:', line);
    }
  }
});

function handleServerMessage(message) {
  if (message.type === 'command') {
    log(`comando recibido: ${message.action} -> simulando ejecución...`);
    const ack = { type: 'ack', action: message.action, status: 'done' };
    socket.write(JSON.stringify(ack) + '\n');
  } else {
    log('mensaje TCP no reconocido:', message);
  }
}

function sendReading() {
  const distanceCm = Math.round(10 + Math.random() * 390);
  const occupied = distanceCm < OCCUPIED_THRESHOLD_CM;
  const reading = {
    type: 'reading',
    nodeId,
    distanceCm,
    occupied,
    ts: Math.floor(Date.now() / 1000),
  };
  socket.write(JSON.stringify(reading) + '\n');
  log(`reading enviado: ${distanceCm}cm, occupied=${occupied}`);
}

socket.on('connect', () => {
  sendReading();
  setInterval(sendReading, 3000);
});

socket.on('close', () => log('conexión TCP cerrada'));
socket.on('error', (err) => log('error TCP:', err.message));

process.on('SIGINT', () => {
  clearInterval(helloInterval);
  udpSocket.close();
  socket.end();
  process.exit(0);
});
