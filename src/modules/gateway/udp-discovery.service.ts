import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { createSocket, Socket as UdpSocket } from 'dgram';
import { HelloMessage } from './protocol.types';

// Socket UDP de descubrimiento/nombramiento: cada nodo envía periódicamente un
// datagrama "hello" a este puerto. Al recibirlo, emitimos "node.hello" para que
// NodesService registre/actualice el nodo (nodeId, zona, tipo de sensor, ip).
@Injectable()
export class UdpDiscoveryService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(UdpDiscoveryService.name);
  private socket: UdpSocket | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  onModuleInit() {
    const port = this.configService.get<number>('UDP_DISCOVERY_PORT');
    this.socket = createSocket('udp4');

    this.socket.on('message', (msg, rinfo) => this.handleMessage(msg, rinfo.address));
    this.socket.on('error', (err) => this.logger.warn(`Error en socket UDP: ${err.message}`));

    this.socket.bind(port, () => {
      this.logger.log(`Servidor UDP de descubrimiento escuchando en el puerto ${port}`);
    });
  }

  onModuleDestroy() {
    this.socket?.close();
  }

  private handleMessage(raw: Buffer, ip: string) {
    let message: HelloMessage;
    try {
      message = JSON.parse(raw.toString('utf-8'));
    } catch {
      this.logger.warn(`Mensaje UDP no es JSON válido: ${raw.toString('utf-8')}`);
      return;
    }

    if (message.type !== 'hello') {
      this.logger.warn(`Tipo de mensaje UDP no reconocido: ${message.type}`);
      return;
    }

    this.eventEmitter.emit('node.hello', { ...message, ip });
  }
}
