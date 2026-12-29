export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={['animate-pulse rounded-[var(--radius-md)] bg-[var(--line)]', className]
        .filter(Boolean)
        .join(' ')}
      aria-hidden
    />
  );
}
