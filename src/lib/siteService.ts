import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_MODULES,
  DEFAULT_SITE_CONFIG,
  DEFAULT_WORKS,
} from '../data/defaults';
import {
  ALL_SECTIONS,
  clampNumber,
  LIMITS,
  MOOD_OPTIONS,
  sanitizeHexColor,
  sanitizeSafeUrl,
  SUPPORTED_DOC_FORMATS,
  type AmbientTrackId,
  type DocumentFormat,
  type FontStyle,
  type GuestbookMessage,
  type GuestbookMood,
  type ModuleType,
  type PageModule,
  type SectionKey,
  type SiteConfig,
  type SiteDocument,
  type ThemeMode,
  type WorkItem,
  type WorkLayout,
} from '../types/site';
import { db, handleFirestoreError, OperationType } from './firebase';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function toTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export function normalizeSiteConfig(raw: Partial<SiteConfig>): SiteConfig {
  const themeMode: ThemeMode = raw.themeMode === 'light' ? 'light' : 'dark';
  const fontStyle: FontStyle = raw.fontStyle === 'serif' ? 'serif' : 'sans';
  const musicSource = raw.musicSource === 'url' ? 'url' : 'ambient';
  const ambientTrackId: AmbientTrackId =
    raw.ambientTrackId === 'morning_mist' || raw.ambientTrackId === 'quiet_tide'
      ? raw.ambientTrackId
      : 'rainy_vinyl';

  const validOrder = Array.isArray(raw.sectionOrder)
    ? raw.sectionOrder.filter((s): s is SectionKey => ALL_SECTIONS.includes(s))
    : [];
  const mergedOrder: SectionKey[] = [
    ...Array.from(new Set(validOrder)),
    ...ALL_SECTIONS.filter((s) => !validOrder.includes(s)),
  ].slice(0, 6);

  const visibleSections: SectionKey[] = Array.isArray(raw.visibleSections)
    ? Array.from(
        new Set(
          raw.visibleSections.filter((s): s is SectionKey =>
            ALL_SECTIONS.includes(s),
          ),
        ),
      ).slice(0, 6)
    : [...DEFAULT_SITE_CONFIG.visibleSections];

  return {
    brandName:
      (raw.brandName ?? DEFAULT_SITE_CONFIG.brandName)
        .trim()
        .slice(0, LIMITS.brandName) || DEFAULT_SITE_CONFIG.brandName,
    themeMode,
    backgroundColor: sanitizeHexColor(
      raw.backgroundColor ?? '',
      themeMode === 'dark' ? '#0A0E14' : '#F4F7FA',
    ),
    backgroundImageUrl: sanitizeSafeUrl(raw.backgroundImageUrl ?? ''),
    backgroundOverlayOpacity: clampNumber(
      raw.backgroundOverlayOpacity ?? DEFAULT_SITE_CONFIG.backgroundOverlayOpacity,
      0,
      0.92,
    ),
    backgroundBlur: Boolean(raw.backgroundBlur),
    backgroundParallax:
      raw.backgroundParallax !== undefined
        ? Boolean(raw.backgroundParallax)
        : true,
    accentColor: sanitizeHexColor(
      raw.accentColor ?? '',
      DEFAULT_SITE_CONFIG.accentColor,
    ),
    fontStyle,
    musicEnabled:
      raw.musicEnabled !== undefined ? Boolean(raw.musicEnabled) : true,
    musicSource,
    ambientTrackId,
    musicUrl: sanitizeSafeUrl(raw.musicUrl ?? ''),
    musicTitle: (raw.musicTitle ?? DEFAULT_SITE_CONFIG.musicTitle)
      .trim()
      .slice(0, LIMITS.musicTitle),
    musicArtist: (raw.musicArtist ?? DEFAULT_SITE_CONFIG.musicArtist)
      .trim()
      .slice(0, LIMITS.musicArtist),
    musicDefaultVolume: clampNumber(
      raw.musicDefaultVolume ?? DEFAULT_SITE_CONFIG.musicDefaultVolume,
      0,
      1,
    ),
    heroKicker: (raw.heroKicker ?? DEFAULT_SITE_CONFIG.heroKicker)
      .trim()
      .slice(0, LIMITS.heroKicker),
    heroTitle:
      (raw.heroTitle ?? DEFAULT_SITE_CONFIG.heroTitle)
        .trim()
        .slice(0, LIMITS.heroTitle) || DEFAULT_SITE_CONFIG.heroTitle,
    heroSubtitle: (raw.heroSubtitle ?? DEFAULT_SITE_CONFIG.heroSubtitle)
      .trim()
      .slice(0, LIMITS.heroSubtitle),
    heroLocation: (raw.heroLocation ?? DEFAULT_SITE_CONFIG.heroLocation)
      .trim()
      .slice(0, LIMITS.heroLocation),
    heroCtaLabel: (raw.heroCtaLabel ?? DEFAULT_SITE_CONFIG.heroCtaLabel)
      .trim()
      .slice(0, LIMITS.heroCtaLabel),
    heroImageUrl: sanitizeSafeUrl(
      raw.heroImageUrl ?? DEFAULT_SITE_CONFIG.heroImageUrl,
    ),
    metrics: Array.isArray(raw.metrics)
      ? raw.metrics.slice(0, LIMITS.maxMetrics).map((m) => ({
          value: String(m?.value ?? '').trim().slice(0, 24),
          label: String(m?.label ?? '').trim().slice(0, 40),
        }))
      : DEFAULT_SITE_CONFIG.metrics,
    marqueeItems: Array.isArray(raw.marqueeItems)
      ? raw.marqueeItems
          .map((item) => String(item ?? '').trim().slice(0, 32))
          .filter(Boolean)
          .slice(0, LIMITS.maxMarquee)
      : DEFAULT_SITE_CONFIG.marqueeItems,
    aboutKicker: (raw.aboutKicker ?? DEFAULT_SITE_CONFIG.aboutKicker)
      .trim()
      .slice(0, LIMITS.aboutKicker),
    aboutTitle:
      (raw.aboutTitle ?? DEFAULT_SITE_CONFIG.aboutTitle)
        .trim()
        .slice(0, LIMITS.aboutTitle) || DEFAULT_SITE_CONFIG.aboutTitle,
    aboutParagraphs: Array.isArray(raw.aboutParagraphs)
      ? raw.aboutParagraphs
          .map((p) => String(p ?? '').trim().slice(0, 600))
          .filter(Boolean)
          .slice(0, LIMITS.maxAboutParagraphs)
      : DEFAULT_SITE_CONFIG.aboutParagraphs,
    contactEmail: (raw.contactEmail ?? DEFAULT_SITE_CONFIG.contactEmail)
      .trim()
      .slice(0, LIMITS.contactEmail),
    footerCopyright: (raw.footerCopyright ?? DEFAULT_SITE_CONFIG.footerCopyright)
      .trim()
      .slice(0, LIMITS.footerCopyright),
    sectionOrder: mergedOrder,
    visibleSections,
    guestbookTitle: (raw.guestbookTitle ?? DEFAULT_SITE_CONFIG.guestbookTitle)
      .trim()
      .slice(0, LIMITS.guestbookTitle),
    guestbookSubtitle: (
      raw.guestbookSubtitle ?? DEFAULT_SITE_CONFIG.guestbookSubtitle
    )
      .trim()
      .slice(0, LIMITS.guestbookSubtitle),
  };
}

export async function fetchSiteConfig(): Promise<{
  config: SiteConfig;
  exists: boolean;
}> {
  try {
    const snap = await getDoc(doc(db, 'site', 'main'));
    if (!snap.exists()) {
      return { config: DEFAULT_SITE_CONFIG, exists: false };
    }
    return {
      config: normalizeSiteConfig(snap.data() as Partial<SiteConfig>),
      exists: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site/main');
  }
}

export async function saveSiteConfig(config: SiteConfig): Promise<void> {
  const clean = normalizeSiteConfig(config);
  try {
    await setDoc(doc(db, 'site', 'main'), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'site/main');
  }
}

export async function fetchWorks(includeHidden: boolean): Promise<WorkItem[]> {
  try {
    const q = includeHidden
      ? query(collection(db, 'works'), limit(50))
      : query(
          collection(db, 'works'),
          where('isVisible', '==', true),
          limit(50),
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const layout: WorkLayout =
          data.layout === 'featured' ? 'featured' : 'standard';
        return {
          id: d.id,
          title: String(data.title ?? ''),
          subtitle: String(data.subtitle ?? ''),
          category: String(data.category ?? '精选'),
          year: String(data.year ?? '2026'),
          client: String(data.client ?? ''),
          description: String(data.description ?? ''),
          imageUrl: String(data.imageUrl ?? ''),
          linkUrl: String(data.linkUrl ?? ''),
          layout,
          sortOrder: Number(data.sortOrder ?? 0),
          isVisible: Boolean(data.isVisible),
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'works');
  }
}

export async function saveWork(
  work: WorkItem,
  isNew: boolean,
): Promise<WorkItem> {
  const id = isNew ? makeSafeId('work') : work.id;
  const cleanPayload = {
    title: work.title.trim().slice(0, LIMITS.workTitle) || '未命名作品',
    subtitle: work.subtitle.trim().slice(0, LIMITS.workSubtitle),
    category: work.category.trim().slice(0, LIMITS.workCategory) || '作品',
    year: work.year.trim().slice(0, LIMITS.workYear) || '2026',
    client: work.client.trim().slice(0, LIMITS.workClient),
    description: work.description.trim().slice(0, LIMITS.workDescription),
    imageUrl: sanitizeSafeUrl(work.imageUrl),
    linkUrl: sanitizeSafeUrl(work.linkUrl),
    layout: work.layout === 'featured' ? 'featured' : 'standard',
    sortOrder: clampNumber(Math.round(work.sortOrder), 0, 999),
    isVisible: Boolean(work.isVisible),
  } as const;

  const ref = doc(db, 'works', id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    }
    return { ...cleanPayload, id };
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `works/${id}`,
    );
  }
}

export async function deleteWork(workId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'works', workId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `works/${workId}`);
  }
}

export async function fetchModules(
  includeHidden: boolean,
): Promise<PageModule[]> {
  try {
    const q = includeHidden
      ? query(collection(db, 'modules'), limit(30))
      : query(
          collection(db, 'modules'),
          where('isVisible', '==', true),
          limit(30),
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const type: ModuleType =
          data.type === 'split' ||
          data.type === 'timeline' ||
          data.type === 'links'
            ? data.type
            : 'quote';
        return {
          id: d.id,
          type,
          kicker: String(data.kicker ?? ''),
          title: String(data.title ?? ''),
          body: String(data.body ?? ''),
          imageUrl: String(data.imageUrl ?? ''),
          entries: Array.isArray(data.entries)
            ? data.entries.slice(0, LIMITS.maxEntries).map((e) => ({
                label: String(e?.label ?? '').slice(0, 60),
                detail: String(e?.detail ?? '').slice(0, 220),
                url: sanitizeSafeUrl(String(e?.url ?? '')),
              }))
            : [],
          sortOrder: Number(data.sortOrder ?? 0),
          isVisible: Boolean(data.isVisible),
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'modules');
  }
}

export async function saveModule(
  mod: PageModule,
  isNew: boolean,
): Promise<PageModule> {
  const id = isNew ? makeSafeId('mod') : mod.id;
  const cleanPayload = {
    type: mod.type,
    kicker: mod.kicker.trim().slice(0, LIMITS.moduleKicker),
    title: mod.title.trim().slice(0, LIMITS.moduleTitle) || '自定义模块',
    body: mod.body.trim().slice(0, LIMITS.moduleBody),
    imageUrl: sanitizeSafeUrl(mod.imageUrl),
    entries: mod.entries.slice(0, LIMITS.maxEntries).map((e) => ({
      label: e.label.trim().slice(0, 60),
      detail: e.detail.trim().slice(0, 220),
      url: sanitizeSafeUrl(e.url),
    })),
    sortOrder: clampNumber(Math.round(mod.sortOrder), 0, 999),
    isVisible: Boolean(mod.isVisible),
  };

  const ref = doc(db, 'modules', id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    }
    return { ...cleanPayload, id };
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `modules/${id}`,
    );
  }
}

export async function deleteModule(moduleId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'modules', moduleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `modules/${moduleId}`);
  }
}

export async function fetchMessages(
  includeHidden: boolean,
): Promise<GuestbookMessage[]> {
  try {
    const q = includeHidden
      ? query(collection(db, 'messages'), limit(100))
      : query(
          collection(db, 'messages'),
          where('isHidden', '==', false),
          limit(100),
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const mood: GuestbookMood = MOOD_OPTIONS.includes(data.mood)
          ? (data.mood as GuestbookMood)
          : '问候';
        return {
          id: d.id,
          authorName: String(data.authorName ?? '访客'),
          location: String(data.location ?? ''),
          content: String(data.content ?? ''),
          mood,
          isHidden: Boolean(data.isHidden),
          isPinned: Boolean(data.isPinned),
          ownerReply: String(data.ownerReply ?? ''),
          createdAtMs: toTimestampMs(data.createdAt),
        };
      })
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.createdAtMs - a.createdAtMs;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'messages');
  }
}

export async function submitGuestbookMessage(input: {
  authorName: string;
  location: string;
  content: string;
  mood: GuestbookMood;
}): Promise<GuestbookMessage> {
  const id = makeSafeId('msg');
  const authorName = input.authorName.trim().slice(0, LIMITS.authorName);
  const location = input.location.trim().slice(0, LIMITS.location);
  const content = input.content.trim().slice(0, LIMITS.messageContent);
  const mood: GuestbookMood = MOOD_OPTIONS.includes(input.mood)
    ? input.mood
    : '问候';

  if (!authorName || !content) {
    throw new Error('请填写称呼和留言内容。');
  }

  try {
    await setDoc(doc(db, 'messages', id), {
      authorName,
      location,
      content,
      mood,
      isHidden: false,
      isPinned: false,
      ownerReply: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id,
      authorName,
      location,
      content,
      mood,
      isHidden: false,
      isPinned: false,
      ownerReply: '',
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `messages/${id}`);
  }
}

export async function moderateGuestbookMessage(
  messageId: string,
  updates: {
    isHidden?: boolean;
    isPinned?: boolean;
    ownerReply?: string;
  },
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.isHidden !== undefined) {
    payload.isHidden = Boolean(updates.isHidden);
  }
  if (updates.isPinned !== undefined) {
    payload.isPinned = Boolean(updates.isPinned);
  }
  if (updates.ownerReply !== undefined) {
    payload.ownerReply = updates.ownerReply.trim().slice(0, LIMITS.ownerReply);
  }
  try {
    await updateDoc(doc(db, 'messages', messageId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `messages/${messageId}`);
  }
}

export async function deleteGuestbookMessage(messageId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `messages/${messageId}`);
  }
}

export async function fetchDocuments(
  includeHidden: boolean,
): Promise<SiteDocument[]> {
  try {
    const q = includeHidden
      ? query(collection(db, 'documents'), limit(50))
      : query(
          collection(db, 'documents'),
          where('isVisible', '==', true),
          limit(50),
        );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const format: DocumentFormat = SUPPORTED_DOC_FORMATS.includes(
          data.format as DocumentFormat,
        )
          ? (data.format as DocumentFormat)
          : 'txt';
        return {
          id: d.id,
          title: String(data.title ?? ''),
          fileName: String(data.fileName ?? ''),
          format,
          sizeBytes: Number(data.sizeBytes ?? 0),
          content: String(data.content ?? ''),
          excerpt: String(data.excerpt ?? ''),
          contentHash: String(data.contentHash ?? ''),
          isVisible: Boolean(data.isVisible),
          createdAtMs: toTimestampMs(data.createdAt),
          updatedAtMs: toTimestampMs(data.updatedAt),
        };
      })
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'documents');
  }
}

export async function saveSiteDocument(
  docInput: Omit<SiteDocument, 'id' | 'createdAtMs' | 'updatedAtMs' | 'localOnly'>,
  overwriteId?: string,
): Promise<SiteDocument> {
  const id = overwriteId || makeSafeId('doc');
  const cleanPayload = {
    title: docInput.title.trim().slice(0, LIMITS.docTitle) || '未命名文档',
    fileName: docInput.fileName.trim().slice(0, LIMITS.docFileName) || 'document.txt',
    format: docInput.format,
    sizeBytes: clampNumber(Math.round(docInput.sizeBytes), 1, LIMITS.docMaxBytes),
    content: docInput.content.slice(0, LIMITS.docContent),
    excerpt: docInput.excerpt.trim().slice(0, LIMITS.docExcerpt),
    contentHash: docInput.contentHash.toLowerCase(),
    isVisible: Boolean(docInput.isVisible),
  };

  const ref = doc(db, 'documents', id);
  try {
    if (overwriteId) {
      await updateDoc(ref, {
        ...cleanPayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...cleanPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const now = Date.now();
    return {
      ...cleanPayload,
      id,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      overwriteId ? OperationType.UPDATE : OperationType.CREATE,
      `documents/${id}`,
    );
  }
}

export async function deleteSiteDocument(docId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'documents', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `documents/${docId}`);
  }
}

/**
 * Explicit owner-triggered initialization to populate starter content into Firestore once.
 */
export async function seedInitialContent(): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'site', 'main'), {
      ...DEFAULT_SITE_CONFIG,
      updatedAt: serverTimestamp(),
    });
    DEFAULT_WORKS.forEach((w) => {
      const { id, ...rest } = w;
      batch.set(doc(db, 'works', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    DEFAULT_MODULES.forEach((m) => {
      const { id, ...rest } = m;
      batch.set(doc(db, 'modules', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch/seed');
  }
}
