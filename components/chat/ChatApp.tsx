'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Markdown from './Markdown';
import { Think } from './think';
import { Dropdown, IconBtn, ToastStack, field, primary, type Opt, type Toast } from './ui';
import { AssistantOrb, Icon, Logo, Spinner } from './icons';
import { MAX_TOTAL, fromDoc, fromImage, fromVideo, type Att } from './files';
import { makeT, type Key } from './i18n';
import { ModelsPanel, PersonalityPanel, PluginsPanel, SkillsPanel } from './panels';
import ConnectorHub from '@/components/connectors/ConnectorHub';
import { authClient } from '@/lib/auth/client';
import { localMemorySystemBlock } from '@/lib/workspace/chat-system';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { useTheme } from '@/components/theme/ThemeProvider';
import type { Chat, Conn, Level, McpServer, Msg, Prefs, Skill, Stats, Step } from './types';
import './chat.css';
import './extras.css';
import './chat-layout.css';

// NOTE: Full file body follows in next commits if truncated.
export { default } from './ChatAppBody';
