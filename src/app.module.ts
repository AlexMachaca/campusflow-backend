import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { NodesModule } from './modules/nodes/nodes.module';
import { ReadingsModule } from './modules/readings/readings.module';
import { GatewayModule } from './modules/gateway/gateway.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { OccupancyModule } from './modules/occupancy/occupancy.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    EventEmitterModule.forRoot(),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.getOrThrow<string>('MONGODB_URI'),
      }),
    }),
    NodesModule,
    ReadingsModule,
    GatewayModule,
    RealtimeModule,
    AnalyticsModule,
    OccupancyModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
