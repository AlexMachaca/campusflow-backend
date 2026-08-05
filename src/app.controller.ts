import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

// La ruta raíz "/" la sirve el dashboard estático (public/index.html vía
// ServeStaticModule); este controlador solo expone un health check.
@Controller('api')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  getHello(): string {
    return this.appService.getHello();
  }
}
