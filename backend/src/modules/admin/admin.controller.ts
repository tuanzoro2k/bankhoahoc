import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { AdminService } from './admin.service';

@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('dashboard/stats')
  stats() {
    return this.admin.dashboardStats();
  }

  @Get('audit-logs')
  audit(@Query('limit') limit?: string) {
    const n = limit ? Number.parseInt(limit, 10) : 50;
    return this.admin.recentAuditLogs(Number.isFinite(n) ? n : 50);
  }
}
