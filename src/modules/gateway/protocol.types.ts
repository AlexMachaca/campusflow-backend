// Contrato de mensajes entre los nodos (ESP32 / nodos simulados) y el backend.
// Ver implementacion.md en la raíz del proyecto para la descripción completa.

export type NodeMessageType = 'hello' | 'reading' | 'command' | 'ack';

// UDP (datagrama dirigido a la IP del servidor, puerto UDP_DISCOVERY_PORT) — descubrimiento / nombramiento
export interface HelloMessage {
  type: 'hello';
  nodeId: string;
  zone: string;
  sensorType: string;
}

// TCP (puerto TCP_GATEWAY_PORT) — lectura periódica del nodo
export interface ReadingMessage {
  type: 'reading';
  nodeId: string;
  distanceCm: number;
  occupied: boolean;
  ts: number;
}

// TCP — comando del servidor hacia el nodo
export interface CommandMessage {
  type: 'command';
  action: string;
}

// TCP — confirmación del nodo tras ejecutar un comando
export interface AckMessage {
  type: 'ack';
  action: string;
  status: 'done' | 'failed';
}

export type InboundNodeMessage = HelloMessage | ReadingMessage | AckMessage;
export type OutboundNodeMessage = CommandMessage;
