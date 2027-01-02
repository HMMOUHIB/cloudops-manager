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
