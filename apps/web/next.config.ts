import type { NextConfig } from 'next';
import { resolve } from 'node:path';

const config: NextConfig = {
  // self-contained server bundle for the Docker image
  output: 'standalone',
  // monorepo: trace files from the repo root so the standalone output includes workspace dependencies
  outputFileTracingRoot: resolve(import.meta.dirname, '../..'),
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default config;
