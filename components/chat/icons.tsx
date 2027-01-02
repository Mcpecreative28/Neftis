import {
  IconAlignLeft, IconAffiliate, IconArrowRight, IconArrowUp, IconBook, IconBookmark, IconBriefcase, IconDeviceDesktop,
  IconBrandGithub, IconBraces, IconBulb, IconCalculator, IconChartLine, IconCheck,
  IconChevronDown, IconChevronRight, IconChevronLeft, IconChevronUp, IconDotsVertical, IconClock, IconCode, IconCompass, IconCopy, IconDownload,
  IconExternalLink, IconEye, IconEyeOff, IconFileText, IconFolder, IconHeart,
  IconKey, IconLayoutDashboard, IconList, IconLock, IconLogin2, IconMenu2,
  IconMessageCircle, IconMicrophone, IconMoodSmile, IconPalette, IconPaperclip, IconMaximize, IconMinimize, IconBell, IconBellRinging, IconSpeakerphone, IconGift,
  IconPencil, IconPhoto, IconPlug, IconPlus, IconPuzzle, IconRefresh, IconSchool,
  IconSearch, IconServer, IconSettings, IconSparkles, IconSquare, IconSun, IconMoon,
  IconStack2, IconTerminal2, IconTextSize, IconTrash, IconUpload, IconUser,
  IconUserCog, IconVideo, IconVolume2, IconWand, IconX, IconHistory, IconBrain, IconCommand, IconAdjustmentsHorizontal, IconWorld,
} from '@tabler/icons-react';
import type { ComponentType } from 'react';
import type { IconProps } from '@tabler/icons-react';

const icons: Record<string, ComponentType<IconProps>> = {
  menu: IconMenu2,
  plus: IconPlus,
  send: IconArrowUp,
  stop: IconSquare,
  clip: IconPaperclip,
  image: IconPhoto,
  video: IconVideo,
  doc: IconFileText,
  folder: IconFolder,
  bulb: IconBulb,
  plug: IconPlug,
  spark: IconSparkles,
  puzzle: IconPuzzle,
  server: IconServer,
  user: IconUser,
  personality: IconUserCog,
  dashboard: IconLayoutDashboard,
  'log-in': IconLogin2,
  settings: IconSettings,
  chevron: IconChevronDown,
  dots: IconDotsVertical,
  'chevron-right': IconChevronRight,
  'chevron-left': IconChevronLeft,
  'chevron-up': IconChevronUp,
  check: IconCheck,
  x: IconX,
  copy: IconCopy,
  download: IconDownload,
  trash: IconTrash,
  key: IconKey,
  chat: IconMessageCircle,
  code: IconCode,
  pen: IconPencil,
  search: IconSearch,
  eye: IconEye,
  eyeoff: IconEyeOff,
  lock: IconLock,
  mic: IconMicrophone,
  speaker: IconVolume2,
  refresh: IconRefresh,
  format: IconTextSize,
  calculator: IconCalculator,
  clock: IconClock,
  braces: IconBraces,
  network: IconAffiliate,
  list: IconList,
  'arrow-right': IconArrowRight,
  'external-link': IconExternalLink,
  'file-up': IconUpload,
  github: IconBrandGithub,
  layers: IconStack2,
  terminal: IconTerminal2,
  wand: IconWand,
  heart: IconHeart,
  briefcase: IconBriefcase,
  smile: IconMoodSmile,
  'graduation-cap': IconSchool,
  chart: IconChartLine,
  palette: IconPalette,
  compass: IconCompass,
  book: IconBook,
  bookmark: IconBookmark,
  'align-left': IconAlignLeft,
  sun: IconSun,
  moon: IconMoon,
  monitor: IconDeviceDesktop,
  history: IconHistory,
  brain: IconBrain,
  command: IconCommand,
  sliders: IconAdjustmentsHorizontal,
  globe: IconWorld,
  projects: IconFolder,
  edit: IconPencil,
  maximize: IconMaximize,
  minimize: IconMinimize,
  bell: IconBell,
  'bell-ringing': IconBellRinging,
  speakerphone: IconSpeakerphone,
  megaphone: IconSpeakerphone,
  gift: IconGift,
};

export function Icon({ name, className = 'size-5', stroke = 1.6 }: { name: string; className?: string; stroke?: number }) {
  const Glyph = icons[name] ?? IconSparkles;
  return <Glyph className={className} size='1em' stroke={stroke} aria-hidden='true' />;
}

export function Spinner({ className = 'size-4' }: { className?: string }) {
  return <span className={className + ' nf-spin inline-block rounded-full border-2 border-current border-r-transparent'} aria-hidden='true' />;
}


export function Logo({ className = 'size-8' }: { className?: string; spin?: boolean }) {
  return (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' className={className} aria-hidden='true'>
      <path d='M8 38V10h7.2l17.6 20V10H40v28h-7.1L15.2 18V38H8Z' fill='var(--fg)' />
      <path d='M29.5 10H40v10.5L29.5 10Z' fill='var(--acc)' />
      <path d='M8 38h7.2v-7.1L8 38Z' fill='var(--acc2)' />
    </svg>
  );
}

/** Minimal assistant mark; motion is limited to opacity and a short pulse. */
export function ThinkOrb({ className = 'size-5' }: { className?: string }) {
  return <IconSparkles className={className} size='1em' stroke={1.6} aria-hidden='true' />;
}

export function AssistantOrb({ active = false, className = 'size-7' }: { active?: boolean; className?: string }) {
  return (
    <span className={'nf-ai-orb ' + (active ? 'is-active ' : '') + className} aria-hidden='true'>
      <IconSparkles size='1em' stroke={1.6} />
    </span>
  );
}
