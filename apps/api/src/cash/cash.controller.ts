import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AuthenticatedRequest } from '../auth/auth.types';
import { OpenCashDto } from './dto/open-cash.dto';
import { CloseCashDto } from './dto/close-cash.dto';
import { CashService } from './cash.service';

@Controller('cash')
@UseGuards(AuthGuard, RolesGuard)
export class CashController {
  constructor(private readonly cash: CashService) {}
  @Get('sessions')
  sessions(@Req() request: AuthenticatedRequest, @Query('siteId') siteId?: string) {
    return this.cash.sessions(request.auth.organizationId, siteId);
  }
  @Post('open')
  @Roles('OWNER', 'ADMIN', 'MANAGER', 'CASHIER')
  open(@Req() request: AuthenticatedRequest, @Body() dto: OpenCashDto) {
    return this.cash.open(request.auth.organizationId, dto, request.auth.userId);
  }
  @Post('close')
  @Roles('OWNER', 'ADMIN', 'MANAGER', 'CASHIER')
  close(@Req() request: AuthenticatedRequest, @Body() dto: CloseCashDto) {
    return this.cash.close(request.auth.organizationId, dto, request.auth.userId);
  }
}
