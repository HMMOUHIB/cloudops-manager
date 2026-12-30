export type ArtName =
  | 'server' | 'database' | 'cloud' | 'container' | 'shield' | 'bell' | 'siren' | 'chip' | 'rocket' | 'key'
  | 'layers' | 'pulse' | 'rules' | 'folder' | 'users' | 'user';

/** Decorative 3D icon, rendered from src/three/models.ts by scripts/render-art.mjs. The text next to it carries the meaning. */
export function Art({ name, className = 'size-10' }: { name: ArtName; className?: string }) {
  return <img src={`/art/${name}.webp`} alt="" width={384} height={384} decoding="async" className={`shrink-0 select-none ${className}`} draggable={false} />;
}

/** Picks the object that looks like what the machine does, from its name; anything unknown is a server. */
export function artForServer(name: string): 'server' | 'database' | 'container' | 'chip' {
  if (/(^|[^a-z])(db|sql|postgres|mongo|redis|data|cache)([^a-z]|$)/i.test(name)) return 'database';
  if (/(k8s|kube|docker|container|node)/i.test(name)) return 'container';
  if (/(etl|worker|job|batch|queue|cron)/i.test(name)) return 'chip';
  return 'server';
}
