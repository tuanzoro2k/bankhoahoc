import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../redis/redis.service';
import type { SmsProvider } from './sms-provider.interface';

const DEBUG_KEY_PREFIX = 'otp:debug:';
const DEBUG_TTL_SEC = 300;

@Injectable()
export class MockSmsProvider implements SmsProvider {
  private readonly logger = new Logger('MockSMS');

  constructor(
    private readonly redis: RedisService,
    private readonly config: ConfigService,
  ) {}

  async send(phone: string, message: string): Promise<void> {
    this.logger.log(`-> ${phone}: ${message}`);
    if (this.config.get<string>('NODE_ENV') !== 'production') {
      await this.redis.setJson(
        `${DEBUG_KEY_PREFIX}${phone}`,
        { message, sentAt: new Date().toISOString() },
        DEBUG_TTL_SEC,
      );
    }
  }
}
