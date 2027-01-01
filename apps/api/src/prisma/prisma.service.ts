import { Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * Hosted PostgreSQL (Aiven) signs its certificates with a project CA. When DB_SSL_CA holds that PEM, connect over
 * verified TLS with it; node-postgres lets `sslmode` in the URL override the `ssl` object, so it is removed first.
 */
export function pgOptions(url: string, ca?: string) {
  if (!ca?.trim()) return { connectionString: url };
  const u = new URL(url);
  for (const k of ['sslmode', 'sslrootcert', 'sslcert', 'sslkey', 'uselibpqcompat']) u.searchParams.delete(k);
  return { connectionString: u.toString(), ssl: { ca: ca.replace(/\\n/g, '\n'), rejectUnauthorized: true } };
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    super({ adapter: new PrismaPg(pgOptions(config.getOrThrow<string>('DATABASE_URL'), config.get<string>('DB_SSL_CA'))) });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
