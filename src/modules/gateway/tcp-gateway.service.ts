import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { createServer, Server as NetServer, Socket } from 'net';
import { CommandMessage, InboundNodeMessage } from './protocol.types';

// Servidor TCP (canal de datos y comandos): cada nodo abre una conexión persistente,
// envía mensajes "reading" (y eventualmente "ack") delimitados por "\n", y el servidor
// puede empujarle un "command" en cualquier momento sobre la misma conexión.
// El primer "reading" recibido en un socket es lo que asocia ese socket a un nodeId.
@Injectable()
export class TcpGatewayService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TcpGatewayService.name);
  private readonly connections = new Map<string, Socket>();
  private readonly socketNodeIds = new WeakMap<Socket, string>();
  private server: NetServer | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  onModuleInit() {
    const port = this.configService.get<number>('TCP_GATEWAY_PORT');
    this.server = createServer((socket) => this.handleConnection(socket));
    this.server.listen(port, () => {
      this.logger.log(`Servidor TCP escuchando en el puerto ${port}`);
    });
  }

  onModuleDestroy() {
    this.server?.close();
  }

  private handleConnection(socket: Socket) {
    let buffer = '';

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf-8');
      let newlineIndex: number;
      while ((newlineIndex = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newlineIndex).trim();
        buffer = buffer.slice(newlineIndex + 1);
        if (line) {
          this.handleLine(socket, line);
        }
      }
    });

    socket.on('close', () => this.removeConnectionBySocket(socket));
    socket.on('error', (err) => this.logger.warn(`Error en socket TCP: ${err.message}`));
  }

  private handleLine(socket: Socket, line: string) {
    let message: InboundNodeMessage;
    try {
      message = JSON.parse(line);
    } catch {
      this.logger.warn(`Mensaje TCP no es JSON válido: ${line}`);
      return;
    }

    switch (message.type) {
      case 'reading':
        if (!this.socketNodeIds.has(socket)) {
          this.registerConnection(message.nodeId, socket);
        }
        this.logger.log(
          `Reading de ${message.nodeId}: ${message.distanceCm}cm, occupied=${message.occupied}`,
        );
        this.eventEmitter.emit('node.reading', message);
        break;
      case 'ack':
        this.logger.log(`Ack recibido: ${message.action} -> ${message.status}`);
        break;
      default:
        this.logger.warn(`Tipo de mensaje TCP no reconocido: ${(message as { type?: string }).type}`);
    }
  }

  // Asocia un nodeId a su conexión TCP activa (usado internamente al llegar el primer "reading").
  registerConnection(nodeId: string, socket: Socket) {
    this.connections.set(nodeId, socket);
    this.socketNodeIds.set(socket, nodeId);
    this.logger.log(`Nodo ${nodeId} conectado por TCP (${socket.remoteAddress})`);
  }

  removeConnection(nodeId: string) {
    const socket = this.connections.get(nodeId);
    if (socket) {
      this.socketNodeIds.delete(socket);
    }
    this.connections.delete(nodeId);
  }

  private removeConnectionBySocket(socket: Socket) {
    const nodeId = this.socketNodeIds.get(socket);
    if (nodeId) {
      this.logger.log(`Nodo ${nodeId} desconectado`);
      this.removeConnection(nodeId);
    }
  }

  // Usado por NodesController (POST /nodes/:nodeId/command).
  sendCommand(nodeId: string, action: string): boolean {
    const socket = this.connections.get(nodeId);
    if (!socket) {
      this.logger.warn(`No hay conexión TCP activa para el nodo ${nodeId}`);
      return false;
    }
    const message: CommandMessage = { type: 'command', action };
    socket.write(JSON.stringify(message) + '\n');
    return true;
  }
}
