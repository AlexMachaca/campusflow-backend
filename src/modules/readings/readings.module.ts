import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReadingsService } from './readings.service';
import { ReadingsController } from './readings.controller';
import { Reading, ReadingSchema } from './schemas/reading.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Reading.name, schema: ReadingSchema }])],
  providers: [ReadingsService],
  controllers: [ReadingsController],
  exports: [ReadingsService],
})
export class ReadingsModule {}
