import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model } from 'mongoose';
import { Reading, ReadingDocument } from './schemas/reading.schema';
import { CreateReadingDto } from './dto/create-reading.dto';

@Injectable()
export class ReadingsService {
  constructor(
    @InjectModel(Reading.name) private readonly readingModel: Model<ReadingDocument>,
  ) {}

  // El caller (OccupancyService) pasa una sesión activa para que esta escritura
  // y la actualización del estado del nodo se confirmen o reviertan juntas.
  //
  // El "ts" que manda el dispositivo (dto.ts) NO se usa para persistir: en el
  // ESP32 es solo el uptime en segundos (no tiene RTC/NTP), así que confiar en
  // él guardaría todo el histórico con fecha cercana a 1970. Se usa la hora de
  // recepción del servidor, que sí es confiable.
  async create(dto: CreateReadingDto, session?: ClientSession): Promise<ReadingDocument> {
    const [doc] = await this.readingModel.create(
      [
        {
          nodeId: dto.nodeId,
          distanceCm: dto.distanceCm,
          occupied: dto.occupied,
          ts: new Date(),
        },
      ],
      { session },
    );
    return doc;
  }

  findByNode(nodeId: string, limit = 100): Promise<ReadingDocument[]> {
    return this.readingModel.find({ nodeId }).sort({ ts: -1 }).limit(limit).exec();
  }

  // Usado por AnalyticsService para el job de tipo MapReduce (horas pico).
  findAll(): Promise<ReadingDocument[]> {
    return this.readingModel.find().exec();
  }
}
