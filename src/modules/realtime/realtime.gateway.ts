import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { OnEvent } from '@nestjs/event-emitter';
import { Server } from 'socket.io';

// Reenvía en tiempo real, por WebSocket, los eventos que emite el gateway
// UDP/TCP (node.hello / node.reading), para que el dashboard no tenga que
// hacer polling al REST API.
@WebSocketGateway({ cors: { origin: '*' }, namespace: '/realtime' })
export class RealtimeGateway {
  @WebSocketServer()
  server: Server;

  @OnEvent('node.reading')
  broadcastReading(reading: unknown) {
    this.server.emit('reading', reading);
  }

  @OnEvent('node.hello')
  broadcastNodeUpdate(node: unknown) {
    this.server.emit('node-update', node);
  }
}
