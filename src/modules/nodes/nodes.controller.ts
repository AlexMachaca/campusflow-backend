import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { NodesService } from './nodes.service';
import { TcpGatewayService } from '../gateway/tcp-gateway.service';
import { SendCommandDto } from './dto/send-command.dto';

@Controller('nodes')
export class NodesController {
  constructor(
    private readonly nodesService: NodesService,
    private readonly tcpGatewayService: TcpGatewayService,
  ) {}

  @Get()
  findAll() {
    return this.nodesService.findAll();
  }

  @Get(':nodeId')
  findOne(@Param('nodeId') nodeId: string) {
    return this.nodesService.findOne(nodeId);
  }

  @Post(':nodeId/command')
  sendCommand(@Param('nodeId') nodeId: string, @Body() dto: SendCommandDto) {
    // TcpGatewayService.sendCommand se implementa en la Fase 1 (servidor TCP real).
    return { sent: this.tcpGatewayService.sendCommand(nodeId, dto.action) };
  }
}
