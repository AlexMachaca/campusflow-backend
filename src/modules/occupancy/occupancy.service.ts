import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { NodesService } from '../nodes/nodes.service';
import { ReadingsService } from '../readings/readings.service';
import type { ReadingMessage } from '../gateway/protocol.types';

// Transacción distribuida: registrar el histórico en "readings" y actualizar el
// estado actual del nodo en "nodes" son dos escrituras en colecciones distintas
// que deben confirmarse (o revertirse) juntas, para que el estado "actual" de un
// espacio nunca quede desincronizado de su propio histórico.
@Injectable()
export class OccupancyService {
  private readonly logger = new Logger(OccupancyService.name);

  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly nodesService: NodesService,
    private readonly readingsService: ReadingsService,
  ) {}

  @OnEvent('node.reading')
  async handleReading(payload: ReadingMessage): Promise<void> {
    const session = await this.connection.startSession();
    try {
      await session.withTransaction(async () => {
        await this.readingsService.create(payload, session);
        await this.nodesService.updateLastState(
          payload.nodeId,
          payload.occupied,
          payload.distanceCm,
          session,
        );
      });
    } catch (err) {
      this.logger.error(
        `Transacción de ocupación falló para ${payload.nodeId}: ${(err as Error).message}`,
      );
    } finally {
      await session.endSession();
    }
  }
}
