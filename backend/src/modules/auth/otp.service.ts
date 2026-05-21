import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { createHash, randomInt, timingSafeEqual } from 'crypto';
import { RedisService } from '../../redis/redis.service';
import {
  SMS_PROVIDER,
  type SmsProvider,
} from '../sms/sms-provider.interface';
import { normalizeVnPhone } from './utils/phone';

const OTP_TTL_SEC = 5 * 60; // 5 phút
const BURST_TTL_SEC = 60; // 1 OTP / 60s
const HOUR_TTL_SEC = 60 * 60;
const HOUR_LIMIT = 5;
const MAX_ATTEMPTS = 5;

export type OtpPurpose = 'login' | 'register';

interface OtpPayload {
  codeHash: string;
  attempts: number;
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    private readonly redis: RedisService,
    @Inject(SMS_PROVIDER) private readonly sms: SmsProvider,
  ) {}

  async requestOtp(rawPhone: string, purpose: OtpPurpose) {
    const phone = normalizeVnPhone(rawPhone);
    if (!phone) {
      throw new BadRequestException('Số điện thoại không hợp lệ');
    }

    const client = this.redis.getClient();
    const burstKey = `otp:rate:burst:${phone}`;
    const hourKey = `otp:rate:hour:${phone}`;

    // Atomic counter + expiry
    const results = await client
      .multi()
      .incr(burstKey)
      .expire(burstKey, BURST_TTL_SEC)
      .incr(hourKey)
      .expire(hourKey, HOUR_TTL_SEC)
      .exec();

    if (!results) {
      throw new BadRequestException('Hệ thống tạm thời bận, vui lòng thử lại');
    }
    const burst = Number(results[0][1]);
    const hour = Number(results[2][1]);

    if (burst > 1) {
      throw new BadRequestException(
        'Vui lòng đợi 60 giây trước khi xin mã mới',
      );
    }
    if (hour > HOUR_LIMIT) {
      throw new BadRequestException(
        'Bạn đã xin OTP quá nhiều lần, vui lòng thử lại sau 1 giờ',
      );
    }

    const code = String(randomInt(100000, 1000000)); // 6 chữ số
    const codeHash = this.hash(code);
    const payload: OtpPayload = { codeHash, attempts: 0 };
    await this.redis.setJson(this.otpKey(phone, purpose), payload, OTP_TTL_SEC);

    await this.sms.send(
      phone,
      `Mã xác thực bankhoahoc: ${code}. Có hiệu lực 5 phút.`,
    );

    return {
      ok: true as const,
      retryAfterSec: BURST_TTL_SEC,
      phone,
    };
  }

  // Trả về SĐT đã chuẩn hóa nếu OTP đúng; throw nếu sai/hết hạn.
  async verifyOtp(
    rawPhone: string,
    code: string,
    purpose: OtpPurpose,
  ): Promise<string> {
    const phone = normalizeVnPhone(rawPhone);
    if (!phone) {
      throw new BadRequestException('Số điện thoại không hợp lệ');
    }

    const key = this.otpKey(phone, purpose);
    const payload = await this.redis.getJson<OtpPayload>(key);
    if (!payload) {
      throw new BadRequestException('OTP không hợp lệ hoặc đã hết hạn');
    }
    if (payload.attempts >= MAX_ATTEMPTS) {
      await this.redis.del(key);
      throw new BadRequestException('Quá số lần thử, vui lòng xin mã mới');
    }

    const inputHash = this.hash(code);
    const ok =
      inputHash.length === payload.codeHash.length &&
      timingSafeEqual(
        Buffer.from(inputHash, 'hex'),
        Buffer.from(payload.codeHash, 'hex'),
      );

    if (!ok) {
      const ttl = await this.redis.getClient().ttl(key);
      const next: OtpPayload = {
        ...payload,
        attempts: payload.attempts + 1,
      };
      await this.redis.setJson(key, next, Math.max(ttl, 1));
      throw new BadRequestException('OTP không đúng');
    }

    await this.redis.del(key);
    return phone;
  }

  private otpKey(phone: string, purpose: OtpPurpose): string {
    return `otp:${purpose}:${phone}`;
  }

  private hash(code: string): string {
    return createHash('sha256').update(code).digest('hex');
  }
}
