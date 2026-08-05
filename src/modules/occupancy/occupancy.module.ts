import { Module } from '@nestjs/common';
import { OccupancyService } from './occupancy.service';
import { NodesModule } from '../nodes/nodes.module';
import { ReadingsModule } from '../readings/readings.module';

@Module({
  imports: [NodesModule, ReadingsModule],
  providers: [OccupancyService],
})
export class OccupancyModule {}
