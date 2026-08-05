import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { OnEvent } from '@nestjs/event-emitter';
import { ClientSession, Model } from 'mongoose';
import { NodeDevice, NodeDeviceDocument } from './schemas/node.schema';
import { RegisterNodeDto } from './dto/register-node.dto';
import type { HelloMessage } from '../gateway/protocol.types';

@Injectable()
export class NodesService {
  private readonly logger = new Logger(NodesService.name);

  constructor(
    @InjectModel(NodeDevice.name) private readonly nodeModel: Model<NodeDeviceDocument>,
  ) {}

  @OnEvent('node.hello')
  async handleHello(payload: HelloMessage & { ip: string }): Promise<void> {
    await this.registerOrUpdate(payload, payload.ip);
    this.logger.log(`Nodo registrado/actualizado por UDP: ${payload.nodeId} (${payload.zone})`);
  }

  async registerOrUpdate(dto: RegisterNodeDto, ip?: string): Promise<NodeDeviceDocument> {
    return this.nodeModel.findOneAndUpdate(
      { nodeId: dto.nodeId },
      { $set: { zone: dto.zone, sensorType: dto.sensorType, ip, lastSeen: new Date() } },
      { upsert: true, returnDocument: 'after' },
    );
  }

  // El caller (OccupancyService) pasa una sesión activa para que esta escritura
  // y la del histórico en "readings" se confirmen o reviertan juntas.
  async updateLastState(
    nodeId: string,
    occupied: boolean,
    distanceCm: number,
    session?: ClientSession,
  ): Promise<void> {
    await this.nodeModel.updateOne(
      { nodeId },
      { $set: { lastOccupied: occupied, lastDistanceCm: distanceCm, lastSeen: new Date() } },
      { session },
    );
  }

  findAll(): Promise<NodeDeviceDocument[]> {
    return this.nodeModel.find().exec();
  }

  async findOne(nodeId: string): Promise<NodeDeviceDocument> {
    const node = await this.nodeModel.findOne({ nodeId }).exec();
    if (!node) {
      throw new NotFoundException(`Nodo ${nodeId} no encontrado`);
    }
    return node;
  }
}
