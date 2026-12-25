import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function BrandLogo({
  to = '/',
  variant = 'full',
  className,
}: {
  to?: string;
  variant?: 'full' | 'circle';
  className?: string;
}) {
  return (
    <Link to={to} className={cn('inline-flex items-center gap-2.5 focus:outline-none', className)}>
      <img
        src={variant === 'circle' ? '/images/logo-circle.png' : '/images/logo-mark.png'}
        alt="MenuMedia logo"
        className={cn('h-9 w-9 object-contain', variant === 'circle' && 'rounded-full')}
      />
      <div className="flex flex-col leading-none">
        <span className="font-display text-lg font-extrabold tracking-tight text-brand-600">
          Menu<span className="text-crimson-600">Media</span>
        </span>
        <span className="text-[10px] font-medium tracking-wide text-slate-500">
          Your menu. One scan away.
        </span>
      </div>
    </Link>
  );
}
