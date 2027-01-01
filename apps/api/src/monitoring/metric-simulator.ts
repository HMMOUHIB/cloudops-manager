// Deterministic metric simulation. NO real server is measured: every value below is generated from a
// seeded pseudo-random function of (server id, 30-second tick), so the same server at the same instant
// always yields the same sample. This makes demos and tests reproducible.
import type { SimulationProfile } from '../generated/prisma/client.js';

export const SAMPLE_STEP_MS = 30_000;

export interface SimServer {
  id: string;
  simulationProfile: SimulationProfile;
}

export interface Sample {
  cpuUsage: number;
  memoryUsage: number;
  storageUsage: number;
  isAvailable: boolean;
  responseTimeMs: number | null;
}

/** FNV-1a string hash -> unsigned 32-bit integer */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 PRNG: returns a function producing floats in [0, 1) */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number) => Math.min(100, Math.max(0, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

export function simulateSample(server: SimServer, at: Date): Sample {
  const ms = at.getTime();
  const tick = Math.floor(ms / SAMPLE_STEP_MS);
  const seed = hashString(server.id);
  const rnd = mulberry32(seed ^ tick);
  const noise = () => rnd() * 2 - 1; // [-1, 1)

  const hourOfDay = (ms / 3_600_000) % 24;
  const daily = (Math.sin(((hourOfDay - 6) / 24) * 2 * Math.PI) + 1) / 2; // 0..1, peaks in the afternoon
  const baseCpu = 18 + (seed % 15);
  const baseMem = 35 + ((seed >>> 4) % 20);
  const storage = clamp(30 + ((seed >>> 8) % 40) + (tick % 100000) * 0.00002 + noise() * 0.05);

  let cpu = baseCpu + 20 * daily + noise() * 4;
  let mem = baseMem + 10 * daily + noise() * 2;
  let responseTimeMs: number | null = Math.round(60 + rnd() * 60);
  let isAvailable = true;

  switch (server.simulationProfile) {
    case 'HIGH_CPU':
      cpu = 90 + noise() * 2;
      mem = baseMem + 15 + noise() * 2;
      responseTimeMs = Math.round(300 + rnd() * 300);
      break;
    case 'MEMORY_LEAK': {
      // memory climbs from 55% to 98% over a 2-hour cycle, then "restarts"
      const phase = (ms % 7_200_000) / 7_200_000;
      mem = 55 + 43 * phase + noise() * 0.5;
      cpu += 10;
      break;
    }
    case 'FLAKY':
      // unreachable during the first 4 minutes of every hour (one alert per hour, no flapping noise)
      isAvailable = ms % 3_600_000 >= 240_000;
      break;
    case 'DOWN':
      isAvailable = false;
      break;
  }

  if (!isAvailable) {
    return { cpuUsage: 0, memoryUsage: 0, storageUsage: round2(storage), isAvailable: false, responseTimeMs: null };
  }
  return {
    cpuUsage: round2(clamp(cpu)),
    memoryUsage: round2(clamp(mem)),
    storageUsage: round2(storage),
    isAvailable: true,
    responseTimeMs,
  };
}
