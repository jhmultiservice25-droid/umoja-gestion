import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'umoja-gestion-api', timestamp: new Date().toISOString() };
  }
}
