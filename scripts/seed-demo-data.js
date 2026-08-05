// Genera datos históricos falsos (últimos 2 días) para que /analytics/peak-hours
// muestre un patrón de horas pico convincente en la demo/video, sin tener que
// dejar nodos simulados corriendo por horas reales.
// Uso:  node scripts/seed-demo-data.js

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

// --- Carga manual de .env (sin dependencias nuevas) ---
function loadEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  const content = fs.readFileSync(envPath, 'utf-8');
  for (const line of content.split('\n')) {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) process.env[match[1].trim()] = match[2].trim();
  }
}
loadEnv();

const nodeSchema = new mongoose.Schema(
  {
    nodeId: { type: String, required: true, unique: true },
    zone: String,
    sensorType: String,
    ip: String,
    lastOccupied: { type: Boolean, default: null },
    lastDistanceCm: { type: Number, default: null },
    lastSeen: { type: Date, default: null },
  },
  { timestamps: true },
);
const readingSchema = new mongoose.Schema(
  {
    nodeId: { type: String, required: true, index: true },
    distanceCm: Number,
    occupied: Boolean,
    ts: Date,
  },
  { timestamps: true },
);

// Mismos nombres de clase que en src/, para que Mongoose derive la misma
// colección ("nodedevices" / "readings") que usa el backend real.
const NodeDevice = mongoose.model('NodeDevice', nodeSchema);
const Reading = mongoose.model('Reading', readingSchema);

// Zonas de demo con su propio patrón de "hora pico" (0-23h -> probabilidad de ocupado).
const DEMO_NODES = [
  { nodeId: 'demo-parqueadero-a1', zone: 'parqueadero-A', sensorType: 'distance' },
  { nodeId: 'demo-parqueadero-a2', zone: 'parqueadero-A', sensorType: 'distance' },
  { nodeId: 'demo-parqueadero-b1', zone: 'parqueadero-B', sensorType: 'distance' },
  { nodeId: 'demo-biblioteca-1', zone: 'biblioteca-1', sensorType: 'distance' },
];

function occupancyProbability(zone, hour) {
  // Parqueaderos: pico entrada 7-9am y salida 5-7pm (jornada universitaria típica)
  if (zone.startsWith('parqueadero')) {
    if (hour >= 7 && hour <= 9) return 0.85;
    if (hour >= 17 && hour <= 19) return 0.8;
    if (hour >= 10 && hour <= 16) return 0.4;
    return 0.05; // madrugada/noche
  }
  // Biblioteca: pico media mañana y media tarde (horario de estudio)
  if (zone.startsWith('biblioteca')) {
    if (hour >= 10 && hour <= 12) return 0.75;
    if (hour >= 14 && hour <= 17) return 0.7;
    if (hour >= 8 && hour <= 21) return 0.35;
    return 0.02;
  }
  return 0.2;
}

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Conectado a MongoDB, generando datos de demo...');

  await NodeDevice.deleteMany({ nodeId: { $regex: '^demo-' } });
  await Reading.deleteMany({ nodeId: { $regex: '^demo-' } });

  const now = Date.now();
  const HOURS_BACK = 48;
  const readings = [];

  for (const node of DEMO_NODES) {
    let lastReading = null;
    for (let hoursAgo = HOURS_BACK; hoursAgo >= 0; hoursAgo--) {
      const hourTs = new Date(now - hoursAgo * 3600 * 1000);
      const hour = hourTs.getHours();
      const prob = occupancyProbability(node.zone, hour);

      // 2 lecturas por hora, con algo de ruido para que no se vea perfectamente uniforme
      for (let sample = 0; sample < 2; sample++) {
        const ts = new Date(hourTs.getTime() + sample * 25 * 60 * 1000);
        const occupied = Math.random() < prob;
        const distanceCm = occupied
          ? Math.round(5 + Math.random() * 40)
          : Math.round(80 + Math.random() * 300);
        const reading = { nodeId: node.nodeId, distanceCm, occupied, ts };
        readings.push(reading);
        lastReading = reading;
      }
    }

    await NodeDevice.findOneAndUpdate(
      { nodeId: node.nodeId },
      {
        $set: {
          zone: node.zone,
          sensorType: node.sensorType,
          ip: '192.168.1.50',
          lastOccupied: lastReading.occupied,
          lastDistanceCm: lastReading.distanceCm,
          lastSeen: lastReading.ts,
        },
      },
      { upsert: true },
    );
  }

  await Reading.insertMany(readings);
  console.log(`Listo: ${DEMO_NODES.length} nodos y ${readings.length} lecturas históricas insertadas.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Error generando datos de demo:', err);
  process.exit(1);
});
