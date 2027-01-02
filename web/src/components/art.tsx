export type ArtName =
  | 'server'
  | 'database'
  | 'cloud'
  | 'container'
  | 'shield'
  | 'bell'
  | 'siren'
  | 'chip'
  | 'layers'
  | 'pulse'
  | 'rules'
  | 'folder'
  | 'users'
  | 'user';

// Decorative 3D pictures rendered in Blender. The text beside them carries the meaning.
export function Art({ name, className = 'size-10' }: { name: ArtName; className?: string }) {
  return (
    <img
      src={`/art/${name}.webp`}
      alt=""
      width={480}
      height={480}
      decoding="async"
      draggable={false}
      className={`shrink-0 select-none ${className}`}
    />
  );
}

// Picks the object that looks like what the machine does, from its name.
export function artForServer(name: string): 'server' | 'database' | 'container' | 'chip' {
  if (/(k8s|kube|docker|container|node)/i.test(name)) return 'container';
  if (/(etl|worker|job|batch|queue|cron)/i.test(name)) return 'chip';
  if (/(^|[^a-z])(db|sql|postgres|mongo|redis|data|cache)([^a-z]|$)/i.test(name)) return 'database';
  return 'server';
}
