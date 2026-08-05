import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type NodeDeviceDocument = HydratedDocument<NodeDevice>;

@Schema({ timestamps: true })
export class NodeDevice {
  @Prop({ required: true, unique: true })
  nodeId: string;

  @Prop({ required: true })
  zone: string;

  @Prop({ required: true })
  sensorType: string;

  @Prop()
  ip?: string;

  @Prop({ type: Boolean, default: null })
  lastOccupied: boolean | null;

  @Prop({ type: Number, default: null })
  lastDistanceCm: number | null;

  @Prop({ type: Date, default: null })
  lastSeen: Date | null;
}

export const NodeDeviceSchema = SchemaFactory.createForClass(NodeDevice);
