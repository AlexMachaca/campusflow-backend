import { Module } from '@nestjs/common';
import { UdpDiscoveryService } from './udp-discovery.service';
import { TcpGatewayService } from './tcp-gateway.service';

@Module({
  providers: [UdpDiscoveryService, TcpGatewayService],
  exports: [UdpDiscoveryService, TcpGatewayService],
})
export class GatewayModule {}
