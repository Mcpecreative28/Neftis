export function BrandMark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
      <path d="M6 26V6l20 20V6" stroke="currentColor" strokeWidth="4" strokeLinecap="square" strokeLinejoin="miter" />
      <path d="M21 6h5v5" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}
