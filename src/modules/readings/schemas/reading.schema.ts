import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ReadingDocument = HydratedDocument<Reading>;

@Schema({ timestamps: true })
export class Reading {
  @Prop({ required: true, index: true })
  nodeId: string;

  @Prop({ required: true })
  distanceCm: number;

  @Prop({ required: true })
  occupied: boolean;

  @Prop({ required: true })
  ts: Date;
}

export const ReadingSchema = SchemaFactory.createForClass(Reading);
