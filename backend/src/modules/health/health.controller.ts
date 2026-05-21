import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisService } from '../../redis/redis.service';

@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  health() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }

  @Get('db')
  @HttpCode(HttpStatus.OK)
  async db() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', service: 'postgres' };
    } catch (err) {
      throw new ServiceUnavailableException({
        status: 'error',
        service: 'postgres',
        message: (err as Error).message,
      });
    }
  }

  @Get('redis')
  @HttpCode(HttpStatus.OK)
  async redisHealth() {
    try {
      const pong = await this.redis.ping();
      return { status: 'ok', service: 'redis', pong };
    } catch (err) {
      throw new ServiceUnavailableException({
        status: 'error',
        service: 'redis',
        message: (err as Error).message,
      });
    }
  }
}
