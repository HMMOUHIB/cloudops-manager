export interface Sample {
  cpu: number;
  memory: number;
  available: boolean;
}

const move = (value: number, random: number) => {
  const next = value + (random - 0.5) * 20;
  return Math.round(Math.min(99, Math.max(5, next)) * 10) / 10;
};

// Each sample starts from the previous one, so the curve moves like a real server.
export function nextSample(previous?: Sample | null, random = Math.random): Sample {
  return {
    cpu: move(previous?.cpu ?? 40, random()),
    memory: move(previous?.memory ?? 50, random()),
    available: random() > 0.02,
  };
}
