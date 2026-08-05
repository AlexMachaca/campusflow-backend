const nodesGrid = document.getElementById('nodes-grid');
const nodesEmpty = document.getElementById('nodes-empty');
const peakHoursEl = document.getElementById('peak-hours');
const statusEl = document.getElementById('connection-status');

const OFFLINE_THRESHOLD_MS = 15000; // ~5 ciclos de lectura (cada 3s) sin reportar

// nodeId -> { nodeId, zone, sensorType, lastOccupied, lastDistanceCm, lastSeen, _offline }
const nodes = new Map();

function computeState(node, now) {
  const lastSeenMs = node.lastSeen ? new Date(node.lastSeen).getTime() : null;
  if (lastSeenMs == null || now - lastSeenMs > OFFLINE_THRESHOLD_MS) return 'offline';
  if (node.lastOccupied === true) return 'occupied';
  if (node.lastOccupied === false) return 'free';
  return 'unknown';
}

const STATE_META = {
  occupied: { icon: '🚗', label: 'Ocupado', className: 'node-state--occupied' },
  free: { icon: '🅿️', label: 'Libre', className: 'node-state--free' },
  unknown: { icon: '❔', label: 'Sin datos', className: 'node-state--unknown' },
  offline: { icon: '🚫', label: 'Sin señal', className: 'node-state--offline' },
};

function formatRelativeTime(iso) {
  if (!iso) return 'sin datos';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `hace ${diffSec}s`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `hace ${diffMin}m`;
  const diffHour = Math.floor(diffMin / 60);
  return `hace ${diffHour}h`;
}

function groupByZone() {
  const zones = new Map();
  for (const node of nodes.values()) {
    const zone = node.zone || 'zona desconocida';
    if (!zones.has(zone)) zones.set(zone, []);
    zones.get(zone).push(node);
  }
  return zones;
}

function zoneSummary(zoneNodes, now) {
  let free = 0;
  let occupied = 0;
  let offline = 0;
  let unknown = 0;
  for (const node of zoneNodes) {
    const state = computeState(node, now);
    if (state === 'free') free++;
    else if (state === 'occupied') occupied++;
    else if (state === 'offline') offline++;
    else unknown++;
  }
  const known = free + occupied;
  let text = known > 0 ? `${free} libres de ${known}` : 'sin datos de ocupación';
  const extras = [];
  if (offline > 0) extras.push(`${offline} sin señal`);
  if (unknown > 0) extras.push(`${unknown} sin datos`);
  if (extras.length) text += ` · ${extras.join(' · ')}`;
  return text;
}

function renderCard(node, now) {
  const state = computeState(node, now);
  node._offline = state === 'offline';
  const meta = STATE_META[state];
  const distance = node.lastDistanceCm != null ? `${node.lastDistanceCm} cm` : 'sin datos';
  const lastSeenIso = node.lastSeen ? new Date(node.lastSeen).toISOString() : '';

  return `
    <div class="node-card node-card--${state}" data-node-id="${node.nodeId}" data-last-seen="${lastSeenIso}">
      <div class="node-card__top">
        <span class="node-icon">${meta.icon}</span>
        <div>
          <div class="node-id">${node.nodeId}</div>
          <div class="node-meta">Distancia: ${distance}</div>
        </div>
      </div>
      <span class="node-state ${meta.className}">${meta.label}</span>
      <div class="node-meta">
        Última señal:
        <span class="relative-time" data-ts="${lastSeenIso}">${formatRelativeTime(lastSeenIso)}</span>
      </div>
      <button data-action="open_gate" data-node-id="${node.nodeId}">Abrir barrera</button>
    </div>
  `;
}

function renderAll() {
  if (nodes.size === 0) {
    nodesGrid.innerHTML = '';
    nodesGrid.appendChild(nodesEmpty);
    return;
  }

  const now = Date.now();
  const zones = groupByZone();
  const sortedZones = Array.from(zones.keys()).sort((a, b) => a.localeCompare(b));

  nodesGrid.innerHTML = sortedZones
    .map((zone) => {
      const zoneNodes = zones.get(zone).sort((a, b) => a.nodeId.localeCompare(b.nodeId));
      const cards = zoneNodes.map((node) => renderCard(node, now)).join('');
      return `
        <div class="zone-section">
          <div class="zone-header">
            <h3>${zone}</h3>
            <span class="zone-summary">${zoneSummary(zoneNodes, now)}</span>
          </div>
          <div class="zone-grid">${cards}</div>
        </div>
      `;
    })
    .join('');
}

function pulseNode(nodeId) {
  const card = nodesGrid.querySelector(`.node-card[data-node-id="${nodeId}"]`);
  if (!card) return;
  card.classList.add('pulse');
  setTimeout(() => card.classList.remove('pulse'), 700);
}

function upsertNode(partial) {
  const existing = nodes.get(partial.nodeId) || { nodeId: partial.nodeId };
  nodes.set(partial.nodeId, { ...existing, ...partial });
  renderAll();
  pulseNode(partial.nodeId);
}

async function loadNodes() {
  const res = await fetch('/nodes');
  const data = await res.json();
  for (const node of data) {
    nodes.set(node.nodeId, node);
  }
  renderAll();
}

async function loadPeakHours() {
  const res = await fetch('/analytics/peak-hours');
  const data = await res.json();
  if (data.length === 0) {
    peakHoursEl.innerHTML = '<p class="empty-message">Todavía no hay suficientes datos.</p>';
    return;
  }
  const rows = data
    .slice(0, 10)
    .map((entry) => {
      const pct = Math.round(entry.avgOccupancyRate * 100);
      return `
        <tr>
          <td>${entry.zone}</td>
          <td>${entry.hour}:00</td>
          <td class="bar-cell">
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </td>
          <td>${pct}%</td>
          <td>${entry.samples}</td>
        </tr>
      `;
    })
    .join('');
  peakHoursEl.innerHTML = `
    <table>
      <thead>
        <tr><th>Zona</th><th>Hora</th><th>Ocupación</th><th></th><th>Muestras</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

nodesGrid.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { nodeId, action } = button.dataset;
  button.disabled = true;
  button.textContent = 'Enviando…';
  try {
    const res = await fetch(`/nodes/${nodeId}/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    });
    const result = await res.json();
    button.textContent = result.sent ? 'Comando enviado ✓' : 'Nodo no conectado';
  } catch {
    button.textContent = 'Error al enviar';
  } finally {
    setTimeout(() => {
      button.disabled = false;
      button.textContent = 'Abrir barrera';
    }, 2000);
  }
});

// Actualiza el tiempo relativo cada segundo sin reconstruir todo el DOM, y
// solo re-renderiza por completo si algún nodo cruza el umbral de "sin señal"
// (para no interrumpir un botón "Enviando…" en pleno vuelo por un refresco).
function tick() {
  const now = Date.now();

  nodesGrid.querySelectorAll('.relative-time').forEach((el) => {
    el.textContent = formatRelativeTime(el.dataset.ts || null);
  });

  let needsFullRender = false;
  for (const node of nodes.values()) {
    const isOffline = computeState(node, now) === 'offline';
    if (isOffline !== !!node._offline) {
      needsFullRender = true;
      break;
    }
  }
  if (needsFullRender) renderAll();
}

const socket = io('/realtime');

socket.on('connect', () => {
  statusEl.textContent = 'Conectado en tiempo real';
  statusEl.className = 'status status--online';
});

socket.on('disconnect', () => {
  statusEl.textContent = 'Desconectado';
  statusEl.className = 'status status--offline';
});

// No confiamos en el "ts" que manda el dispositivo (el ESP32 no tiene RTC/NTP,
// ese campo es solo el uptime en segundos, no la hora real) — usamos la hora
// de recepción del navegador para decidir si el nodo está "en línea".
socket.on('reading', (reading) => {
  upsertNode({
    nodeId: reading.nodeId,
    lastOccupied: reading.occupied,
    lastDistanceCm: reading.distanceCm,
    lastSeen: new Date().toISOString(),
  });
});

socket.on('node-update', (node) => {
  upsertNode({
    nodeId: node.nodeId,
    zone: node.zone,
    sensorType: node.sensorType,
    lastSeen: new Date().toISOString(),
  });
});

loadNodes();
loadPeakHours();
setInterval(loadPeakHours, 15000);
setInterval(tick, 1000);
