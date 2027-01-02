import type { CSSProperties } from 'react';
import { Logo } from '@/components/chat/icons';
import './workspace-loading.css';

export function SkeletonBlock({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <span className={'nf-skel-block ' + className} style={style} aria-hidden="true" />;
}

/** Full-viewport branded placeholder shown while the auth session resolves. */
export default function WorkspaceLoading({ label = 'Memuat Neftis…' }: { label?: string }) {
  return (
    <main id="main" tabIndex={-1} className="nf-skel-page" aria-busy="true" aria-label={label}>
      <div className="nf-skel-ambient" aria-hidden="true" />
      <header className="nf-skel-appbar">
        <span className="nf-skel-brand"><Logo className="size-6" /><span>Neftis</span></span>
        <span className="nf-skel-tools"><SkeletonBlock className="nf-skel-pill" /><SkeletonBlock className="nf-skel-avatar" /></span>
      </header>
      <div className="nf-skel-frame">
        <aside className="nf-skel-side">
          <div className="nf-skel-account">
            <SkeletonBlock className="nf-skel-avatar nf-skel-avatar-lg" />
            <span><SkeletonBlock className="nf-skel-line is-w60" /><SkeletonBlock className="nf-skel-line is-w80 is-thin" /></span>
          </div>
          {[3, 4, 2].map((count, group) => (
            <div className="nf-skel-navgroup" key={group}>
              <SkeletonBlock className="nf-skel-line is-w35 is-thin" />
              {Array.from({ length: count }, (_, item) => (
                <SkeletonBlock key={item} className={'nf-skel-navitem' + (group === 0 && item === 0 ? ' is-active' : '')} />
              ))}
            </div>
          ))}
        </aside>
        <section className="nf-skel-main">
          <div className="nf-skel-heading">
            <SkeletonBlock className="nf-skel-line is-w18 is-thin" />
            <SkeletonBlock className="nf-skel-title" />
            <SkeletonBlock className="nf-skel-line is-w55" />
          </div>
          <div className="nf-skel-metrics">
            {Array.from({ length: 4 }, (_, index) => (
              <div className="nf-skel-card" key={index}>
                <SkeletonBlock className="nf-skel-line is-w45 is-thin" />
                <SkeletonBlock className="nf-skel-number" />
                <SkeletonBlock className="nf-skel-line is-w65 is-thin" />
              </div>
            ))}
          </div>
          <div className="nf-skel-panels">
            <div className="nf-skel-panel is-wide">
              <SkeletonBlock className="nf-skel-line is-w30" />
              <div className="nf-skel-chart">
                {[42, 64, 38, 78, 54, 88, 62].map((height, index) => (
                  <SkeletonBlock key={index} className="nf-skel-bar" style={{ height: height + '%' }} />
                ))}
              </div>
            </div>
            <div className="nf-skel-panel">
              <SkeletonBlock className="nf-skel-line is-w45" />
              {Array.from({ length: 4 }, (_, index) => (
                <div className="nf-skel-row" key={index}>
                  <SkeletonBlock className="nf-skel-dot" />
                  <span><SkeletonBlock className="nf-skel-line is-w70 is-thin" /><SkeletonBlock className="nf-skel-line is-w45 is-thin" /></span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
      <span className="nf-skel-status" role="status">{label}</span>
    </main>
  );
}

/** Interior skeleton for lists, cards, or charts while account data loads. */
export function SectionSkeleton({ rows = 3, variant = 'list', label = 'Memuat data…' }: { rows?: number; variant?: 'list' | 'cards' | 'chart'; label?: string }) {
  if (variant === 'chart') {
    return (
      <div className="nf-skel-section is-chart" aria-busy="true" aria-label={label}>
        <div className="nf-skel-chart">
          {[36, 58, 44, 72, 50, 84, 62, 46, 70, 34, 56, 66].map((height, index) => (
            <SkeletonBlock key={index} className="nf-skel-bar" style={{ height: height + '%' }} />
          ))}
        </div>
      </div>
    );
  }
  if (variant === 'cards') {
    return (
      <div className="nf-skel-section is-cards" aria-busy="true" aria-label={label}>
        {Array.from({ length: rows }, (_, index) => (
          <div className="nf-skel-mini-card" key={index}>
            <SkeletonBlock className="nf-skel-dot is-square" />
            <SkeletonBlock className="nf-skel-line is-w45" />
            <SkeletonBlock className="nf-skel-line is-w80 is-thin" />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="nf-skel-section" aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <div className="nf-skel-list-card" key={index}>
          <SkeletonBlock className="nf-skel-dot" />
          <span className="nf-skel-grow">
            <SkeletonBlock className={'nf-skel-line ' + (index % 2 ? 'is-w45' : 'is-w35')} />
            <SkeletonBlock className="nf-skel-line is-w85 is-thin" />
            <SkeletonBlock className="nf-skel-line is-w60 is-thin" />
          </span>
          <SkeletonBlock className="nf-skel-pill" />
        </div>
      ))}
    </div>
  );
}
