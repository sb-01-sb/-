export type ThemeMode = 'light' | 'dark';
export type FontStyle = 'serif' | 'sans';
export type MusicSource = 'ambient' | 'url';
export type AmbientTrackId = 'morning_mist' | 'rainy_vinyl' | 'quiet_tide';
export type SectionKey = 'hero' | 'metrics' | 'works' | 'about' | 'modules' | 'guestbook';
export type WorkLayout = 'featured' | 'standard';
export type ModuleType = 'quote' | 'split' | 'timeline' | 'links';
export type GuestbookMood = '共鸣' | '灵感' | '问候' | '合作';

export interface MetricItem {
  value: string;
  label: string;
}

export interface ModuleEntry {
  label: string;
  detail: string;
  url: string;
}

export interface SiteConfig {
  brandName: string;
  themeMode: ThemeMode;
  backgroundColor: string;
  backgroundImageUrl: string;
  backgroundOverlayOpacity: number;
  backgroundBlur: boolean;
  backgroundParallax: boolean;
  accentColor: string;
  fontStyle: FontStyle;
  musicEnabled: boolean;
  musicSource: MusicSource;
  ambientTrackId: AmbientTrackId;
  musicUrl: string;
  musicTitle: string;
  musicArtist: string;
  musicDefaultVolume: number;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroLocation: string;
  heroCtaLabel: string;
  heroImageUrl: string;
  metrics: MetricItem[];
  marqueeItems: string[];
  aboutKicker: string;
  aboutTitle: string;
  aboutParagraphs: string[];
  contactEmail: string;
  footerCopyright: string;
  sectionOrder: SectionKey[];
  visibleSections: SectionKey[];
  guestbookTitle: string;
  guestbookSubtitle: string;
}

export interface WorkItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  year: string;
  client: string;
  description: string;
  imageUrl: string;
  linkUrl: string;
  layout: WorkLayout;
  sortOrder: number;
  isVisible: boolean;
}

export interface PageModule {
  id: string;
  type: ModuleType;
  kicker: string;
  title: string;
  body: string;
  imageUrl: string;
  entries: ModuleEntry[];
  sortOrder: number;
  isVisible: boolean;
}

export interface GuestbookMessage {
  id: string;
  authorName: string;
  location: string;
  content: string;
  mood: GuestbookMood;
  isHidden: boolean;
  isPinned: boolean;
  ownerReply: string;
  createdAtMs: number;
}

export type DocumentFormat = 'md' | 'txt' | 'json' | 'csv' | 'html';

export interface SiteDocument {
  id: string;
  title: string;
  fileName: string;
  format: DocumentFormat;
  sizeBytes: number;
  content: string;
  excerpt: string;
  contentHash: string;
  isVisible: boolean;
  createdAtMs: number;
  updatedAtMs: number;
  localOnly?: boolean;
}

export const SUPPORTED_DOC_FORMATS: DocumentFormat[] = [
  'md',
  'txt',
  'json',
  'csv',
  'html',
];

export const LIMITS = {
  brandName: 30,
  url: 500,
  musicTitle: 80,
  musicArtist: 60,
  heroKicker: 60,
  heroTitle: 80,
  heroSubtitle: 280,
  heroLocation: 60,
  heroCtaLabel: 30,
  aboutKicker: 60,
  aboutTitle: 100,
  contactEmail: 100,
  footerCopyright: 100,
  guestbookTitle: 80,
  guestbookSubtitle: 220,
  workTitle: 80,
  workSubtitle: 120,
  workCategory: 30,
  workYear: 16,
  workClient: 60,
  workDescription: 1200,
  moduleKicker: 60,
  moduleTitle: 100,
  moduleBody: 1500,
  authorName: 40,
  location: 40,
  messageContent: 600,
  ownerReply: 400,
  docTitle: 120,
  docFileName: 160,
  docContent: 200000,
  docExcerpt: 240,
  docMaxBytes: 200 * 1024,
  docMaxBatch: 10,
  maxMetrics: 4,
  maxMarquee: 8,
  maxAboutParagraphs: 6,
  maxEntries: 10,
} as const;

export const ALL_SECTIONS: SectionKey[] = [
  'hero',
  'metrics',
  'works',
  'about',
  'modules',
  'guestbook',
];

export const SECTION_LABELS: Record<SectionKey, string> = {
  hero: '首屏与终端',
  metrics: '核心数字栏',
  works: '项目作品',
  about: '关于与技术栈',
  modules: '博客与笔记',
  guestbook: '联系与留言',
};

export const MOOD_OPTIONS: GuestbookMood[] = ['共鸣', '灵感', '问候', '合作'];

export function sanitizeHexColor(value: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

export function sanitizeSafeUrl(value: string): string {
  const trimmed = value.trim().slice(0, LIMITS.url);
  if (!trimmed) return '';
  if (/^\/src\/assets\/[a-zA-Z0-9_\-/\.]+$/.test(trimmed)) return trimmed;
  if (/^https?:\/\/.+$/.test(trimmed)) return trimmed;
  return '';
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
