import { Module } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';
import { NodesModule } from '../nodes/nodes.module';
import { ReadingsModule } from '../readings/readings.module';

@Module({
  imports: [NodesModule, ReadingsModule],
  providers: [AnalyticsService],
  controllers: [AnalyticsController],
})
export class AnalyticsModule {}
