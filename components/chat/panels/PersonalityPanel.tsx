'use client';

import { useState } from 'react';
import { Icon } from '../icons';
import { Panel, Switch, field, primary } from '../ui';
import type { T } from '../i18n';
import type { Prefs } from '../types';

export function PersonalityPanel({ t, prefs, setPrefs }: { t: T; prefs: Prefs; setPrefs: (p: Prefs) => void }) {
  const [builder, setBuilder] = useState({ role: '', goal: '', voice: '', format: '', rules: '' });
  const styles = [
    ['default', 'Balanced', 'Natural and adaptable', 'spark'],
    ['friendly', 'Warm', 'Empathetic and encouraging', 'heart'],
    ['concise', 'Concise', 'Direct, minimal, no filler', 'align-left'],
    ['formal', 'Professional', 'Structured and precise', 'briefcase'],
    ['playful', 'Playful', 'Light, expressive, witty', 'smile'],
    ['teacher', 'Tutor', 'Patient, step-by-step', 'graduation-cap'],
    ['coder', 'Engineer', 'Technical, test-minded', 'code'],
    ['analyst', 'Analyst', 'Evidence, trade-offs, caveats', 'chart'],
    ['creative', 'Creative', 'Original ideas and alternatives', 'palette'],
    ['researcher', 'Researcher', 'Source-led and critical', 'search'],
    ['mentor', 'Mentor', 'Strategic and constructive', 'compass'],
    ['storyteller', 'Storyteller', 'Narrative and vivid language', 'book'],
    ['architect', 'Architect', 'Systems, boundaries and trade-offs', 'network'],
    ['security', 'Security', 'Threats, privacy and least privilege', 'lock'],
    ['editor', 'Editor', 'Clarity, rhythm and precision', 'pen'],
    ['strategist', 'Strategist', 'Long-term goals and sequencing', 'compass'],
    ['scientist', 'Scientist', 'Evidence and reproducibility', 'search'],
    ['coach', 'Coach', 'Practice and constructive feedback', 'heart'],
    ['minimalist', 'Minimalist', 'Only the essential details', 'list'],
  ] as const;
  const build = () => {
    const lines = [
      builder.role && 'Role: ' + builder.role,
      builder.goal && 'Primary objective: ' + builder.goal,
      builder.voice && 'Communication style: ' + builder.voice,
      builder.format && 'Preferred output format: ' + builder.format,
      builder.rules && 'Rules and constraints: ' + builder.rules,
    ].filter(Boolean);
    if (lines.length) setPrefs({ ...prefs, custom: [prefs.custom, lines.join('\n')].filter(Boolean).join('\n\n') });
  };
  return (
    <Panel title='Personality studio' sub='Shape how the assistant reasons, communicates, and works with you.' active='personality'>
      <section className='nf-personality-layout nf-bento-panel' data-span={12}>
        <div className='nf-personality-presets'><div className='nf-section-eyebrow'>VOICE PRESETS</div>{styles.map(([id, name, detail, icon]) => <button type='button' key={id} aria-pressed={prefs.preset === id} onClick={() => setPrefs({ ...prefs, preset: id })}><Icon name={icon} /><span><strong>{name}</strong><small>{detail}</small></span>{prefs.preset === id && <Icon name='check' />}</button>)}</div>
        <div className='nf-personality-detail'><div className='nf-section-eyebrow'>ACTIVE PERSONALITY</div><h3>{styles.find((style) => style[0] === prefs.preset)?.[1] ?? 'Balanced'}</h3><p>{styles.find((style) => style[0] === prefs.preset)?.[2] ?? 'Natural and adaptable'}</p>
          <label><span>About you</span><small>Context the assistant can use when relevant.</small><textarea className={field} maxLength={2000} value={prefs.about} placeholder='Your role, interests, experience, preferences…' onChange={(e) => setPrefs({ ...prefs, about: e.target.value })} /></label>
          <label><span>Custom instructions</span><small>Persistent rules that take priority over the selected voice.</small><textarea className={field + ' nf-personality-prompt'} maxLength={6000} value={prefs.custom} placeholder='How should the assistant respond? What should it always or never do?' onChange={(e) => setPrefs({ ...prefs, custom: e.target.value })} /></label>
        </div>
      </section>
      <details className='nf-prompt-builder nf-bento-panel' data-span={12}><summary><Icon name='wand' /> Prompt builder</summary><div className='nf-prompt-grid'><label>Role<input className={field} value={builder.role} placeholder='e.g. Senior product engineer' onChange={(e) => setBuilder({ ...builder, role: e.target.value })} /></label><label>Goal<input className={field} value={builder.goal} placeholder='e.g. Ship reliable features' onChange={(e) => setBuilder({ ...builder, goal: e.target.value })} /></label><label>Voice<input className={field} value={builder.voice} placeholder='e.g. Clear, calm, candid' onChange={(e) => setBuilder({ ...builder, voice: e.target.value })} /></label><label>Output format<input className={field} value={builder.format} placeholder='e.g. Summary, steps, code' onChange={(e) => setBuilder({ ...builder, format: e.target.value })} /></label><label className='nf-prompt-wide'>Rules<textarea className={field} value={builder.rules} placeholder='Constraints, quality bar, things to avoid…' onChange={(e) => setBuilder({ ...builder, rules: e.target.value })} /></label><button type='button' className={primary} onClick={build}><Icon name='plus' />Add to instructions</button></div></details>
      <details className='nf-personality-advanced nf-bento-panel' data-span={12}><summary>Response preferences</summary><div className='nf-personality-toggles'><div><span><strong>Local context</strong><small>Include local date and time in the assistant context.</small></span><Switch on={prefs.plugins.time} label='Local context' onChange={() => setPrefs({ ...prefs, plugins: { ...prefs.plugins, time: !prefs.plugins.time } })} /></div><div><span><strong>Device language</strong><small>Use your language unless the conversation switches.</small></span><Switch on={prefs.plugins.lang} label='Device language' onChange={() => setPrefs({ ...prefs, plugins: { ...prefs.plugins, lang: !prefs.plugins.lang } })} /></div><div><span><strong>Concise answers</strong><small>Prefer shorter responses by default.</small></span><Switch on={prefs.plugins.brief} label='Concise answers' onChange={() => setPrefs({ ...prefs, plugins: { ...prefs.plugins, brief: !prefs.plugins.brief } })} /></div></div></details>
    </Panel>
  );
}
