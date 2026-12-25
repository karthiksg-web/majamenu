import { Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { usePwaInstall } from '@/hooks/usePwaInstall';

export function InstallAppButton({
  size = 'sm',
  variant = 'outline',
  className,
}: {
  size?: 'sm' | 'default' | 'lg';
  variant?: 'outline' | 'default' | 'ghost' | 'secondary';
  className?: string;
}) {
  const { canInstall, installApp } = usePwaInstall();
  if (!canInstall) return null;

  return (
    <Button size={size} variant={variant} onClick={() => void installApp()} className={className}>
      <Download className="h-4 w-4" />
      Install App
    </Button>
  );
}
