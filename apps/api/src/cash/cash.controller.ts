import { Body, Controller, Get, Headers, Post, Query } from '@nestjs/common';
import { requireOrganizationId } from '../common/tenant';
import { OpenCashDto } from './dto/open-cash.dto';
import { CloseCashDto } from './dto/close-cash.dto';
import { CashService } from './cash.service';

@Controller('cash')
export class CashController {
  constructor(private readonly cash: CashService) {}
  @Get('sessions')
  sessions(@Headers('x-organization-id') org?: string, @Query('siteId') siteId?: string) {
    return this.cash.sessions(requireOrganizationId(org), siteId);
  }
  @Post('open')
  open(@Headers('x-organization-id') org: string | undefined, @Body() dto: OpenCashDto) {
    return this.cash.open(requireOrganizationId(org), dto);
  }
  @Post('close')
  close(@Headers('x-organization-id') org: string | undefined, @Body() dto: CloseCashDto) {
    return this.cash.close(requireOrganizationId(org), dto);
  }
}
