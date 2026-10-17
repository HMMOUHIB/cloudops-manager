import type { ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

const base =
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-all disabled:cursor-not-allowed disabled:opacity-50';
const variants: Record<Variant, string> = {
  primary: 'bg-accent-solid text-accent-fg shadow-[0_6px_18px_-6px_var(--accent-solid)] hover:brightness-110 active:scale-[0.98]',
  secondary: 'border border-line bg-raised text-fg hover:border-accent/60',
  ghost: 'text-muted hover:bg-raised hover:text-fg',
  danger: 'border border-crit/50 text-crit hover:bg-crit/10',
};
const sizes: Record<Size, string> = { sm: 'h-8 px-3 text-[13px]', md: 'h-10 px-4' };

export const buttonClass = (variant: Variant = 'secondary', size: Size = 'md') =>
  `${base} ${variants[variant]} ${sizes[size]}`;

export function Button({
  variant = 'secondary',
  size = 'md',
  loading,
  children,
  className = '',
  disabled,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; loading?: boolean }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${buttonClass(variant, size)} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
