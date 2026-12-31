import type { NavItem } from './ChatSidebar';
import type { Key } from './i18n';

export const NAV: NavItem[] = [
  { id: 'personality', key: 'personality', icon: 'personality' },
  { id: 'connectors', key: 'connectors', icon: 'server' },
  { id: 'skills', key: 'skills', icon: 'spark' },
  { id: 'plugins', key: 'plugins', icon: 'puzzle' },
  { id: 'models', key: 'models', icon: 'plug' },
];

export const IDEAS: { icon: string; t: Key; p: Key; d: Key }[] = [
  { icon: 'code', t: 'i1t', p: 'i1p', d: 'i1d' },
  { icon: 'pen', t: 'i2t', p: 'i2p', d: 'i2d' },
  { icon: 'search', t: 'i3t', p: 'i3p', d: 'i3d' },
  { icon: 'spark', t: 'i4t', p: 'i4p', d: 'i4d' },
];
