import { Loader2 } from 'lucide-react';

export interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  inline?: boolean;
  centered?: boolean;
  label?: string;
  tone?: 'primary' | 'light';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-9 h-9',
};

export function LoadingSpinner({
  size = 'md',
  inline = false,
  centered = false,
  label,
  tone = 'primary',
  className = '',
}: LoadingSpinnerProps) {
  const sizeClass = SIZE_CLASSES[size];
  const colorClass = tone === 'light' ? 'text-white' : 'text-blue-700';

  if (inline) {
    return (
      <span
        role="status"
        aria-live="polite"
        data-testid="loading-spinner"
        className={`inline-flex items-center justify-center shrink-0 ${className}`}
      >
        <Loader2 className={`${sizeClass} animate-spin ${colorClass}`} aria-hidden="true" />
        <span className="sr-only">{label ?? 'Loading...'}</span>
      </span>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="loading-spinner"
      className={`flex flex-col items-center justify-center gap-2.5 ${centered ? 'py-10 sm:py-14' : ''} ${className}`}
    >
      <Loader2 className={`${sizeClass} animate-spin ${colorClass}`} aria-hidden="true" />
      {label ? (
        <span className="text-xs sm:text-sm font-medium text-slate-600">{label}</span>
      ) : (
        <span className="sr-only">Loading...</span>
      )}
    </div>
  );
}
