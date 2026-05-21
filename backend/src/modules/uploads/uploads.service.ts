import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client as MinioClient } from 'minio';
import { randomUUID } from 'crypto';
import * as path from 'path';

export type UploadBucket =
  | 'course-thumbnails'
  | 'lesson-videos'
  | 'lesson-docs'
  | 'user-avatars'
  | 'blog-covers';

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);
  private client: MinioClient | null = null;
  private readonly publicCdnUrl: string | null;
  private readonly endpoint: string;
  private readonly port: number;
  private readonly useSsl: boolean;
  private readonly accessKey: string;
  private readonly secretKey: string;
  private readonly ensuredBuckets = new Set<string>();

  constructor(config: ConfigService) {
    this.endpoint = config.getOrThrow<string>('MINIO_ENDPOINT');
    this.port = Number(config.get<number>('MINIO_PORT', 9000));
    this.useSsl = config.get<boolean>('MINIO_USE_SSL', false);
    this.accessKey = config.getOrThrow<string>('MINIO_ACCESS_KEY');
    this.secretKey = config.getOrThrow<string>('MINIO_SECRET_KEY');
    this.publicCdnUrl = config.get<string>('PUBLIC_CDN_URL') ?? null;
  }

  private getClient(): MinioClient {
    if (this.client) return this.client;
    this.client = new MinioClient({
      endPoint: this.endpoint,
      port: this.port,
      useSSL: this.useSsl,
      accessKey: this.accessKey,
      secretKey: this.secretKey,
    });
    return this.client;
  }

  private async ensureBucket(bucket: UploadBucket): Promise<void> {
    if (this.ensuredBuckets.has(bucket)) return;
    const client = this.getClient();
    const exists = await client.bucketExists(bucket).catch(() => false);
    if (!exists) {
      await client.makeBucket(bucket);
      // Public read policy cho assets công khai (thumbnail, avatar, doc).
      // Video không set public — luôn dùng presigned URL.
      if (bucket !== 'lesson-videos') {
        const policy = {
          Version: '2012-10-17',
          Statement: [
            {
              Effect: 'Allow',
              Principal: { AWS: ['*'] },
              Action: ['s3:GetObject'],
              Resource: [`arn:aws:s3:::${bucket}/*`],
            },
          ],
        };
        await client.setBucketPolicy(bucket, JSON.stringify(policy));
      }
      this.logger.log(`Created bucket: ${bucket}`);
    }
    this.ensuredBuckets.add(bucket);
  }

  async uploadBuffer(
    bucket: UploadBucket,
    file: Express.Multer.File,
    keyPrefix = '',
  ): Promise<{ key: string; url: string; bucket: UploadBucket }> {
    await this.ensureBucket(bucket);
    const ext = path.extname(file.originalname) || '';
    const key = `${keyPrefix}${randomUUID()}${ext.toLowerCase()}`;

    await this.getClient().putObject(bucket, key, file.buffer, file.size, {
      'Content-Type': file.mimetype,
    });

    return { bucket, key, url: this.publicUrl(bucket, key) };
  }

  publicUrl(bucket: UploadBucket, key: string): string {
    if (this.publicCdnUrl) {
      return `${this.publicCdnUrl.replace(/\/+$/, '')}/${bucket}/${key}`;
    }
    const proto = this.useSsl ? 'https' : 'http';
    return `${proto}://${this.endpoint}:${this.port}/${bucket}/${key}`;
  }
}
