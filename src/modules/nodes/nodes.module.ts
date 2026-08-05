import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { NodesService } from './nodes.service';
import { NodesController } from './nodes.controller';
import { NodeDevice, NodeDeviceSchema } from './schemas/node.schema';
import { GatewayModule } from '../gateway/gateway.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: NodeDevice.name, schema: NodeDeviceSchema }]),
    GatewayModule,
  ],
  providers: [NodesService],
  controllers: [NodesController],
  exports: [NodesService],
})
export class NodesModule {}
