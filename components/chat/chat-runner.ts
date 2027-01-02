'use client';

import type { Dispatch, MutableRefObject, SetStateAction } from 'react';
import type { Chat, Conn, Level, Msg, Stats, Step } from './types';
import type { Att } from './files';
import type { View } from './ChatSidebar';
import type { T } from './i18n';
import { readEvents, type Ev } from './stream';

type RunnerDependencies = {
  signedIn: boolean;
  router: { push: (path: string) => void };
  setChats: Dispatch<SetStateAction<Chat[]>>;
  patchConn: (id: string, patch: Partial<Conn>) => void;
  markConn: (id: string, status: number, message: string) => void;
  setActiveId: Dispatch<SetStateAction<string | null>>;
  setView: (view: View) => void;
  setBusy: Dispatch<SetStateAction<boolean>>;
  setEditing: Dispatch<SetStateAction<{ i: number; text: string } | null>>;
  setRunStartedAt: Dispatch<SetStateAction<number>>;
  setNow: Dispatch<SetStateAction<number>>;
  setInput: Dispatch<SetStateAction<string>>;
  setAtts: Dispatch<SetStateAction<Att[]>>;
  abortRef: MutableRefObject<AbortController | null>;
  currentTime: () => number;
  buildSystem: (prefix?: string) => string;
  body: (history: Msg[], system: string, thinking: Level) => string;
  level: Level;
  t: T;
  toast: (message: string) => void;
};

const titleOf = (history: Msg[]) => (history.find((message) => message.role === 'user')?.content ?? 'Chat').slice(0, 40);

export async function runChat(
  id: string,
  history: Msg[],
  existingJobId: string | undefined,
  deps: RunnerDependencies,
) {
  const {
    signedIn, router, setChats, patchConn, markConn, setActiveId, setView, setBusy, setEditing,
    setRunStartedAt, setNow, setInput, setAtts, abortRef, currentTime,
    buildSystem, body, level, t, toast,
  } = deps;
    if (!signedIn) { router.push('/login?next=%2Fdashboard'); return; }
    const stamp = Date.now();
    setChats((cs) => (cs.some((c) => c.id === id)
      ? cs.map((c) => (c.id === id ? { ...c, messages: history, updatedAt: stamp, err: undefined, jobId: existingJobId ?? c.jobId, jobStatus: existingJobId ? 'running' : 'queued' } : c))
      : [{ id, title: titleOf(history), messages: history, updatedAt: stamp, ...(existingJobId ? { jobId: existingJobId, jobStatus: 'running' as const } : {}) }, ...cs]));
    setActiveId(id);
    setView('chat');
    setBusy(true);
    setEditing(null);
    const t0 = currentTime();
    setRunStartedAt(t0);
    setNow(t0);

    const steps: Step[] = [];
    let think = '';
    let text = '';
    let stats: Stats | undefined;
    let failed = '';
    let canceled = false;
    let curId = '';
    let writing = false;
    const s = String;
    const close = () => {
      const e = Date.now() - t0;
      for (const st of steps) if (st.state === 'run') { st.state = 'done'; st.ms = e - st.at; }
    };
    const push = (p: { kind: string; text: string; key?: string; state?: Step['state']; detail?: string }) => {
      steps.push({ id: crypto.randomUUID(), at: Date.now() - t0, state: 'run', ...p });
    };
    const commit = () => setChats((cs) => cs.map((c) => (c.id === id ? {
      ...c,
      updatedAt: Date.now(),
      messages: [...history, { role: 'assistant' as const, content: text, think, steps: steps.map((x) => ({ ...x })), ...(stats ? { stats } : {}) }],
    } : c)));
    let raf = 0;
    const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; commit(); }); };

    const handle = (e: Ev) => {
      switch (e.t) {
        case 'prep':
          push({ kind: 'prep', text: t('sPrep'), state: 'done', detail: Number(e.tools) ? t('nTools', { n: Number(e.tools) }) : undefined });
          break;
        case 'route':
          close();
          curId = s(e.id);
          push({ kind: 'route', key: curId, text: t('sUsing', { name: s(e.label) + ' / ' + s(e.model) }), detail: e.fallback ? t('sFallback', { why: s(e.why).slice(0, 140) }) : undefined });
          break;
        case 'fail': {
          const st = [...steps].reverse().find((x) => x.kind === 'route' && x.state === 'run');
          if (st) { st.state = 'err'; st.ms = Date.now() - t0 - st.at; st.detail = [st.detail, s(e.m)].filter(Boolean).join(' / '); }
          const modelStep = [...steps].reverse().find((x) => x.kind === 'model' && x.state === 'run');
          if (modelStep) { modelStep.state = 'err'; modelStep.ms = Date.now() - t0 - modelStep.at; modelStep.detail = s(e.m).slice(0, 240); }
          markConn(s(e.id), Number(e.status), s(e.m));
          break;
        }
        case 'connected': {
          const st = [...steps].reverse().find((x) => x.kind === 'route');
          if (st) { st.state = 'done'; st.ms = Date.now() - t0 - st.at; st.detail = [st.detail, t('sConn', { ms: Number(e.ms) })].filter(Boolean).join(' / '); }
          if (e.limits) patchConn(curId, { limits: s(e.limits) });
          break;
        }
        case 'activity': {
          if (e.kind === 'context') {
            close();
            push({ kind: 'context', text: t('sContext'), detail: t('sContextDetail') });
            writing = false;
          } else if (e.kind === 'files') {
            close();
            push({ kind: 'files', text: t('sFiles', { n: Number(e.count) || 0 }), detail: t('sFilesDetail') });
            writing = false;
          } else if (e.kind === 'model') {
            close();
            push({ kind: 'model', text: t('sModelRound', { n: Number(e.round) || 1 }), detail: t('sModelRequest') });
            writing = false;
          } else if (e.kind === 'continue') {
            close();
            push({ kind: 'continue', text: t('sContinue'), detail: t('sContinueDetail', { n: Number(e.round) || 1 }) });
            writing = false;
          }
          break;
        }
        case 'think': {
          const lastStep = steps[steps.length - 1];
          if (!(lastStep && lastStep.kind === 'think' && lastStep.state === 'run')) {
            close();
            push({ kind: 'think', text: t('sThink') });
          }
          writing = false;
          break;
        }
        case 'toolprep': {
          const l = steps[steps.length - 1];
          if (!(l && l.kind === 'tool' && !l.key && l.state === 'run')) { close(); push({ kind: 'tool', text: t('sToolPrep') }); }
          writing = false;
          break;
        }
        case 'tool': {
          const tid = s(e.id);
          if (e.state === 'run') {
            const l = steps[steps.length - 1];
            if (l && l.kind === 'tool' && !l.key && l.state === 'run') { l.key = tid; l.text = s(e.name); l.detail = s(e.args); }
            else { close(); push({ kind: 'tool', key: tid, text: s(e.name), detail: s(e.args) }); }
          } else {
            const st = steps.find((x) => x.key === tid);
            if (st) { st.state = e.state === 'err' ? 'err' : 'done'; st.ms = Number(e.ms); st.detail = s(e.out).slice(0, 600); }
          }
          writing = false;
          break;
        }
        case 'text':
          if (!writing) { close(); writing = true; push({ kind: 'write', text: t('sWrite') }); }
          text += s(e.d);
          break;
        case 'done':
          close();
          stats = { ms: Number(e.ms), via: s(e.via), inTok: Number(e.in) || 0, outTok: Number(e.out) || 0, source: e.source === 'estimated' ? 'estimated' : 'provider' };
          break;
        case 'error': {
          const activeStep = [...steps].reverse().find((x) => (x.kind === 'model' || x.kind === 'write') && x.state === 'run');
          if (activeStep) { activeStep.state = 'err'; activeStep.ms = Date.now() - t0 - activeStep.at; activeStep.detail = s(e.m).slice(0, 240); }
          close();
          failed = s(e.m);
          break;
        }
        case 'note':
          toast(s(e.m));
          break;
      }
      schedule();
    };

    const ctl = new AbortController();
    abortRef.current = ctl;
    let jobId = existingJobId ?? '';
    let direct = false;
    try {
      if (!jobId) {
        const queued = await fetch('/api/jobs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: ctl.signal,
          body: body(history, buildSystem(history[history.length - 1]?.prefix), level),
        });
        if (!queued.ok) {
          const data = (await queued.json().catch(() => ({}))) as { code?: string; error?: string };
          if (queued.status === 503 && (data.code === 'JOBS_START_FAILED' || data.code === 'JOBS_CONFIGURATION_MISSING')) {
            direct = true;
          } else {
            throw new Error(data.error || 'Unable to start background job (' + queued.status + ')');
          }
        } else {
          const data = (await queued.json()) as { jobId?: string };
          if (!data.jobId) throw new Error('The server did not return a job ID.');
          jobId = data.jobId;
        }
      }
      if (!direct) {
        setChats((cs) => cs.map((item) => item.id === id ? { ...item, updatedAt: Date.now(), jobId, jobStatus: 'running', err: undefined } : item));

        let cursor = 0;
        while (!ctl.signal.aborted) {
          const res = await fetch('/api/jobs/' + encodeURIComponent(jobId), { cache: 'no-store', signal: ctl.signal });
          if (!res.ok) {
            const data = (await res.json().catch(() => ({}))) as { error?: string };
            throw new Error(data.error || 'Unable to read background job (' + res.status + ')');
          }
          const snapshot = (await res.json()) as {
            status: 'queued' | 'running' | 'completed' | 'failed' | 'canceled';
            events?: Ev[];
            text?: string;
            thinking?: string;
            error?: string | null;
            stats?: Stats | null;
          };
          const events = Array.isArray(snapshot.events) ? snapshot.events : [];
          while (cursor < events.length) handle(events[cursor++]);
          if (typeof snapshot.text === 'string' && snapshot.text.length >= text.length) {
            if (snapshot.text.length > text.length && !writing) { close(); writing = true; push({ kind: 'write', text: t('sWrite') }); }
            text = snapshot.text;
          }
          if (typeof snapshot.thinking === 'string' && snapshot.thinking.trim()) {
            if (!(steps[steps.length - 1]?.kind === 'think' && steps[steps.length - 1]?.state === 'run')) { close(); push({ kind: 'think', text: t('sThink') }); }
            think = snapshot.thinking.slice(-12000);
            writing = false;
          }
          if (snapshot.stats) stats = snapshot.stats;
          schedule();

          if (snapshot.status === 'completed') break;
          if (snapshot.status === 'canceled') { canceled = true; break; }
          if (snapshot.status === 'failed') {
            failed = snapshot.error || t('failed');
            break;
          }
          await new Promise<void>((resolve) => {
            const timer = window.setTimeout(resolve, 600);
            ctl.signal.addEventListener('abort', () => { window.clearTimeout(timer); resolve(); }, { once: true });
          });
        }
      } else {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: ctl.signal,
          body: body(history, buildSystem(history[history.length - 1]?.prefix), level),
        });
        if (!res.ok || !res.body) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || 'Unable to reach the chat service (' + res.status + ')');
        }
        await readEvents(res.body, handle);
        schedule();
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) failed = e instanceof Error ? e.message : t('failed');
    }
    if (raf) cancelAnimationFrame(raf);
    if (ctl.signal.aborted) {
      setChats((cs) => cs.map((item) => item.id === id ? { ...item, updatedAt: Date.now(), jobId, jobStatus: item.jobStatus === 'canceled' || !jobId ? 'canceled' : 'running' } : item));
      setBusy(false);
      abortRef.current = null;
      return;
    }
    close();
    if (failed) {
      push({ kind: 'error', text: failed, state: 'err' });
      const failedUserMessage = [...history].reverse().find((message) => message.role === 'user');
      if (failedUserMessage) {
        setInput(failedUserMessage.content === '...' ? '' : failedUserMessage.content);
        setAtts(failedUserMessage.files ?? []);
      }
    }
    commit();
    setChats((cs) => cs.map((c) => (c.id === id ? { ...c, updatedAt: Date.now(), err: failed || undefined, jobId, jobStatus: canceled ? 'canceled' : failed ? 'failed' : 'completed' } : c)));
    setBusy(false);
    abortRef.current = null;
}
