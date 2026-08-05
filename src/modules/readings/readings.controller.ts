import { Controller, Get, Param, Query } from '@nestjs/common';
import { ReadingsService } from './readings.service';

@Controller('readings')
export class ReadingsController {
  constructor(private readonly readingsService: ReadingsService) {}

  @Get(':nodeId')
  findByNode(@Param('nodeId') nodeId: string, @Query('limit') limit?: string) {
    return this.readingsService.findByNode(nodeId, limit ? Number(limit) : undefined);
  }
}
