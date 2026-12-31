'use client';

type Prefix = { id: string; label: string };

type Props = {
  prefixes: Prefix[];
  active?: string;
  onSelect: (id: string) => void;
};

/** Horizontal command/prefix chips above the composer. */
export function PrefixChips({ prefixes, active, onSelect }: Props) {
  if (!prefixes.length) return null;
  return (
    <div className="nf-prefix-bar" role="toolbar" aria-label="Command prefixes">
      {prefixes.map((p) => (
        <button
          key={p.id}
          type="button"
          className={active === p.id ? 'is-active' : undefined}
          aria-pressed={active === p.id}
          onClick={() => onSelect(active === p.id ? '' : p.id)}
        >
          /{p.label}
        </button>
      ))}
    </div>
  );
}
