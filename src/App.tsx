import {
  AnimatePresence,
  motion,
  MotionConfig,
  useScroll,
  useTransform,
} from 'framer-motion';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Mail,
  Menu,
  SlidersHorizontal,
  Terminal,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DeveloperHeroPanel } from './components/DeveloperHeroPanel';
import { DocumentViewerModal } from './components/DocumentViewerModal';
import { GuestbookSection } from './components/GuestbookSection';
import { ModulesSection } from './components/ModulesSection';
import { MusicPlayer } from './components/MusicPlayer';
import { SafeImage } from './components/SafeImage';
import {
  VisualEditorDrawer,
  type EditorTabKey,
} from './components/VisualEditorDrawer';
import { WorkLightbox } from './components/WorkLightbox';
import {
  DEFAULT_MODULES,
  DEFAULT_SITE_CONFIG,
  DEFAULT_WORKS,
  TECH_STACK_GROUPS,
} from './data/defaults';
import { StudioAudioEngine } from './lib/audioEngine';
import type { ParsedLocalDocument } from './lib/documentImporter';
import {
  auth,
  checkIsAdmin,
  formatErrorMessage,
  signInWithGoogle,
  signOutOwner,
  testConnection,
} from './lib/firebase';
import {
  deleteGuestbookMessage,
  deleteModule,
  deleteSiteDocument,
  deleteWork,
  fetchDocuments,
  fetchMessages,
  fetchModules,
  fetchSiteConfig,
  fetchWorks,
  moderateGuestbookMessage,
  saveModule,
  saveSiteConfig,
  saveSiteDocument,
  saveWork,
  seedInitialContent,
} from './lib/siteService';
import type {
  GuestbookMessage,
  PageModule,
  SectionKey,
  SiteConfig,
  SiteDocument,
  WorkItem,
} from './types/site';

export default function App() {
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Saved vs live-preview draft config
  const [savedConfig, setSavedConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [draftConfig, setDraftConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [cloudInitialized, setCloudInitialized] = useState(false);

  // Collections
  const [works, setWorks] = useState<WorkItem[]>(DEFAULT_WORKS);
  const [modules, setModules] = useState<PageModule[]>(DEFAULT_MODULES);
  const [documents, setDocuments] = useState<SiteDocument[]>([]);
  const [messages, setMessages] = useState<GuestbookMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(true);

  // Interactive UI state
  const [activeCategory, setActiveCategory] = useState<string>('全部');
  const [selectedWork, setSelectedWork] = useState<WorkItem | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<SiteDocument | null>(
    null,
  );
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorTabKey>('appearance');
  const [savingConfig, setSavingConfig] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [scrolledHeader, setScrolledHeader] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  // Audio state
  const audioRef = useRef<StudioAudioEngine | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(DEFAULT_SITE_CONFIG.musicDefaultVolume);
  const [isMuted, setIsMuted] = useState(false);
  const [audioFallbackNotice, setAudioFallbackNotice] = useState(false);

  // Scroll motion
  const { scrollY, scrollYProgress } = useScroll();
  const bgImageY = useTransform(scrollY, [0, 1400], [0, 80]);

  const activeConfig = draftConfig;
  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(savedConfig) !== JSON.stringify(draftConfig),
    [savedConfig, draftConfig],
  );

  // Startup connection check & audio engine lifecycle
  useEffect(() => {
    void testConnection();
    const engine = new StudioAudioEngine();
    engine.setVolume(DEFAULT_SITE_CONFIG.musicDefaultVolume, false);
    audioRef.current = engine;
    return () => {
      engine.destroy();
      audioRef.current = null;
    };
  }, []);

  // Track scroll depth for subtle header surface separation
  useEffect(() => {
    const onScroll = () => setScrolledHeader(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Sync audio engine configuration when music settings change
  useEffect(() => {
    audioRef.current?.configure(
      activeConfig.musicSource,
      activeConfig.ambientTrackId,
      activeConfig.musicUrl,
    );
  }, [
    activeConfig.musicSource,
    activeConfig.ambientTrackId,
    activeConfig.musicUrl,
  ]);

  useEffect(() => {
    audioRef.current?.setVolume(volume, isMuted);
  }, [volume, isMuted]);

  // Sync theme mode, custom background color, and accent color into root CSS vars
  useEffect(() => {
    const root = document.documentElement;
    if (activeConfig.themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.setProperty('--canvas', activeConfig.backgroundColor);
    root.style.setProperty('--accent', activeConfig.accentColor);
    // Keep accent foreground readable against light vs dark accents
    const hex = activeConfig.accentColor.replace('#', '');
    if (hex.length === 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      root.style.setProperty('--accent-ink', luma > 0.62 ? '#111113' : '#FFFFFF');
    }
    document.title = `${activeConfig.brandName} · 开发者主页`;
  }, [
    activeConfig.themeMode,
    activeConfig.backgroundColor,
    activeConfig.accentColor,
    activeConfig.brandName,
  ]);

  // Load site data (public or admin-inclusive)
  const loadAllData = useCallback(async (adminFlag: boolean) => {
    try {
      const [siteRes, worksRes, modsRes] = await Promise.all([
        fetchSiteConfig(),
        fetchWorks(adminFlag),
        fetchModules(adminFlag),
      ]);
      if (siteRes.exists) {
        setSavedConfig(siteRes.config);
        setDraftConfig(siteRes.config);
        setVolume(siteRes.config.musicDefaultVolume);
        setCloudInitialized(true);
      } else {
        setCloudInitialized(false);
      }
      if (worksRes.length > 0 || siteRes.exists) {
        setWorks(worksRes);
      }
      if (modsRes.length > 0 || siteRes.exists) {
        setModules(modsRes);
      }
    } catch {
      // Keep graceful built-in defaults visible if Firestore read encounters an issue
    }

    setMessagesLoading(true);
    try {
      const [msgs, docsRes] = await Promise.all([
        fetchMessages(adminFlag),
        fetchDocuments(adminFlag).catch(() => [] as SiteDocument[]),
      ]);
      setMessages(msgs);
      setDocuments((prev) => {
        const localItems = prev.filter((d) => d.localOnly);
        return [...localItems, ...docsRes];
      });
    } catch {
      setMessages([]);
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      const adminFlag = await checkIsAdmin(nextUser);
      setIsAdmin(adminFlag);
      setAuthLoading(false);
      await loadAllData(adminFlag);
    });
    return unsubscribe;
  }, [loadAllData]);

  // Temporary status banner auto-dismiss
  const showStatus = useCallback((type: 'ok' | 'error', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr?.text === text ? null : curr));
    }, 3600);
  }, []);

  // Audio handlers
  const handleTogglePlay = async () => {
    const engine = audioRef.current;
    if (!engine) return;
    if (isPlaying) {
      engine.pause();
      setIsPlaying(false);
    } else {
      const result = await engine.play();
      setAudioFallbackNotice(result.fallbackUsed);
      setIsPlaying(result.ok);
    }
  };

  // Editor handlers
  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  const handleSignOut = async () => {
    await signOutOwner();
    showStatus('ok', '已退出登录。');
  };

  const handleSeedCloud = async () => {
    try {
      await seedInitialContent();
      setCloudInitialized(true);
      await loadAllData(true);
      showStatus('ok', '初始作品、文案与模块已写入云端。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  const handleSaveConfig = async () => {
    if (!isAdmin) return;
    setSavingConfig(true);
    try {
      await saveSiteConfig(draftConfig);
      setSavedConfig(draftConfig);
      setCloudInitialized(true);
      showStatus('ok', '全站设置已发布并同步至云端。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveWork = async (work: WorkItem, isNew: boolean) => {
    try {
      const saved = await saveWork(work, isNew);
      setWorks((prev) => {
        const next = isNew
          ? [...prev, saved]
          : prev.map((w) => (w.id === saved.id ? saved : w));
        return next.sort((a, b) => a.sortOrder - b.sortOrder);
      });
      showStatus('ok', isNew ? '新作品已添加。' : '作品已更新。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  const handleDeleteWork = async (id: string) => {
    try {
      await deleteWork(id);
      setWorks((prev) => prev.filter((w) => w.id !== id));
      showStatus('ok', '作品已删除。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  const handleMoveWork = async (id: string, dir: -1 | 1) => {
    const idx = works.findIndex((w) => w.id === id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= works.length) return;
    const swapped = [...works];
    [swapped[idx], swapped[target]] = [swapped[target], swapped[idx]];
    const reindexed = swapped.map((w, i) => ({ ...w, sortOrder: i }));
    setWorks(reindexed);
    try {
      await Promise.all([
        saveWork(reindexed[idx], false),
        saveWork(reindexed[target], false),
      ]);
      showStatus('ok', '作品顺序已更新。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  const handleSaveModule = async (mod: PageModule, isNew: boolean) => {
    try {
      const saved = await saveModule(mod, isNew);
      setModules((prev) => {
        const next = isNew
          ? [...prev, saved]
          : prev.map((m) => (m.id === saved.id ? saved : m));
        return next.sort((a, b) => a.sortOrder - b.sortOrder);
      });
      showStatus('ok', isNew ? '自定义模块已添加。' : '模块已更新。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  const handleDeleteModule = async (id: string) => {
    try {
      await deleteModule(id);
      setModules((prev) => prev.filter((m) => m.id !== id));
      showStatus('ok', '模块已删除。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  const handleModerateMessage = async (
    id: string,
    updates: { isHidden?: boolean; isPinned?: boolean; ownerReply?: string },
  ) => {
    try {
      await moderateGuestbookMessage(id, updates);
      setMessages((prev) =>
        prev
          .map((m) => (m.id === id ? { ...m, ...updates } : m))
          .sort((a, b) => {
            if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
            return b.createdAtMs - a.createdAtMs;
          }),
      );
      showStatus('ok', '留言状态已更新。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  const handleDeleteMessage = async (id: string) => {
    try {
      await deleteGuestbookMessage(id);
      setMessages((prev) => prev.filter((m) => m.id !== id));
      showStatus('ok', '留言已永久删除。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  // Document import & management handlers
  const handleImportDocument = async (
    parsed: ParsedLocalDocument,
    overwriteId?: string,
  ): Promise<SiteDocument> => {
    const existingTarget = overwriteId
      ? documents.find((d) => d.id === overwriteId)
      : undefined;

    if (isAdmin && !existingTarget?.localOnly) {
      const saved = await saveSiteDocument(
        {
          ...parsed,
          isVisible: existingTarget ? existingTarget.isVisible : true,
        },
        overwriteId,
      );
      setDocuments((prev) => {
        const filtered = prev.filter((d) => d.id !== saved.id);
        return [saved, ...filtered];
      });
      showStatus(
        'ok',
        overwriteId ? `已覆盖更新文档「${saved.title}」。` : `已导入文档「${saved.title}」。`,
      );
      return saved;
    }

    // Local session preview fallback for non-admin / unauthenticated users
    const now = Date.now();
    const localDoc: SiteDocument = {
      id: overwriteId || `local-${now}-${Math.random().toString(36).slice(2, 7)}`,
      ...parsed,
      isVisible: existingTarget ? existingTarget.isVisible : true,
      createdAtMs: existingTarget?.createdAtMs ?? now,
      updatedAtMs: now,
      localOnly: true,
    };
    setDocuments((prev) => {
      const filtered = prev.filter((d) => d.id !== localDoc.id);
      return [localDoc, ...filtered];
    });
    showStatus(
      'ok',
      `已在本地会话导入「${localDoc.title}」（登录站长账号可保存云端）。`,
    );
    return localDoc;
  };

  const handleToggleDocumentVisibility = async (docItem: SiteDocument) => {
    const nextVisible = !docItem.isVisible;
    if (docItem.localOnly) {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docItem.id ? { ...d, isVisible: nextVisible } : d,
        ),
      );
      return;
    }
    try {
      const updated = await saveSiteDocument(
        {
          title: docItem.title,
          fileName: docItem.fileName,
          format: docItem.format,
          sizeBytes: docItem.sizeBytes,
          content: docItem.content,
          excerpt: docItem.excerpt,
          contentHash: docItem.contentHash,
          isVisible: nextVisible,
        },
        docItem.id,
      );
      setDocuments((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d)),
      );
      showStatus('ok', nextVisible ? '文档已设为公开展示。' : '文档已设为仅站长可见。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  const handleDeleteDocument = async (docId: string) => {
    const target = documents.find((d) => d.id === docId);
    if (target?.localOnly) {
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      showStatus('ok', '本地文档已移除。');
      return;
    }
    try {
      await deleteSiteDocument(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      showStatus('ok', '文档已删除。');
    } catch (error) {
      showStatus('error', formatErrorMessage(error));
    }
  };

  const handleUseDocumentAsModule = async (docItem: SiteDocument) => {
    if (!isAdmin) return;
    const excerptBody = (docItem.excerpt || docItem.content).slice(0, 1400);
    await handleSaveModule(
      {
        id: '',
        type: 'quote',
        kicker: `文档摘录 · ${docItem.format.toUpperCase()}`,
        title: docItem.title.slice(0, 100),
        body: excerptBody,
        imageUrl: '',
        entries: [],
        sortOrder: modules.length,
        isVisible: true,
      },
      true,
    );
  };

  // Filtered visible portfolio items
  const visibleWorks = useMemo(
    () => works.filter((w) => w.isVisible),
    [works],
  );
  const categories = useMemo(
    () => ['全部', ...Array.from(new Set(visibleWorks.map((w) => w.category)))],
    [visibleWorks],
  );
  const filteredWorks = useMemo(
    () =>
      activeCategory === '全部'
        ? visibleWorks
        : visibleWorks.filter((w) => w.category === activeCategory),
    [visibleWorks, activeCategory],
  );
  const visibleModules = useMemo(
    () => modules.filter((m) => m.isVisible),
    [modules],
  );
  const visibleDocuments = useMemo(
    () => documents.filter((d) => d.isVisible),
    [documents],
  );

  const headingClass =
    activeConfig.fontStyle === 'serif' ? 'font-display-serif' : 'font-body-sans';

  const scrollToSection = (id: string) => {
    setMobileNavOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyEmail = async (email: string) => {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      showStatus('error', '复制失败，请手动选中邮箱地址。');
    }
  };

  // Render sections in owner-configured order
  const renderSection = (key: SectionKey) => {
    if (!activeConfig.visibleSections.includes(key)) return null;

    switch (key) {
      case 'hero':
        return (
          <section
            key="hero"
            id="hero"
            className="pt-28 sm:pt-36 pb-16 sm:pb-24 px-6 sm:px-10 lg:px-16 max-w-[1280px] mx-auto"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7 flex flex-col justify-between gap-10"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-num tracking-wide text-[var(--ink-muted)] mb-7">
                    <span
                      aria-hidden="true"
                      className="text-[var(--accent)] font-semibold select-none"
                    >
                      &gt;_
                    </span>
                    <span className="font-body-sans">{activeConfig.heroKicker}</span>
                    {activeConfig.heroLocation && (
                      <>
                        <span aria-hidden="true" className="opacity-40">
                          ·
                        </span>
                        <span>{activeConfig.heroLocation}</span>
                      </>
                    )}
                  </div>

                  <h1
                    className={`${headingClass} text-[clamp(2.2rem,4.5vw,4.15rem)] font-semibold tracking-[-0.03em] leading-[1.16] text-balance text-[var(--ink)]`}
                  >
                    {activeConfig.heroTitle}
                  </h1>

                  <p className="mt-7 text-[15px] sm:text-[17px] leading-[1.82] tracking-[0.005em] text-[var(--ink-muted)] max-w-[54ch]">
                    {activeConfig.heroSubtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-[var(--hairline)]">
                  <button
                    type="button"
                    onClick={() => scrollToSection('works')}
                    className="group inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded-lg shadow-[0_6px_24px_-6px_var(--accent)] hover:opacity-92 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>{activeConfig.heroCtaLabel || '浏览项目作品'}</span>
                    <ArrowDownRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollToSection('guestbook')}
                    className="text-sm font-medium text-[var(--ink)] hover:text-[var(--accent)] border-b border-[var(--hairline-strong)] hover:border-[var(--accent)] pb-1 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    联系与留言
                  </button>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: 0.72,
                  delay: 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="lg:col-span-5"
              >
                <DeveloperHeroPanel
                  config={activeConfig}
                  works={works}
                  onNavigate={scrollToSection}
                />
              </motion.div>
            </div>
          </section>
        );

      case 'metrics':
        return (
          <section
            key="metrics"
            className="px-6 sm:px-10 lg:px-16 max-w-[1280px] mx-auto pb-16"
          >
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-2 lg:grid-cols-4 border-t border-b border-[var(--hairline)] bg-[var(--surface-elevated)]/30 backdrop-blur-sm"
            >
              {activeConfig.metrics.map((m, idx) => (
                <div
                  key={idx}
                  className={`py-8 sm:py-10 px-4 sm:px-8 space-y-2 transition-colors hover:bg-[var(--surface)]/50 ${
                    idx % 2 === 1 ? 'border-l border-[var(--hairline)]' : ''
                  } ${
                    idx >= 2
                      ? 'border-t border-[var(--hairline)] lg:border-t-0 lg:border-l'
                      : ''
                  }`}
                >
                  <p className="font-mono-num text-[11px] text-[var(--accent)] opacity-80">
                    {String(idx + 1).padStart(2, '0')}
                  </p>
                  <p
                    className={`${headingClass} font-mono-num text-3xl sm:text-4xl font-semibold text-[var(--ink)] tracking-tight`}
                  >
                    {m.value}
                  </p>
                  <p className="text-xs sm:text-[13px] text-[var(--ink-muted)] leading-snug">
                    {m.label}
                  </p>
                </div>
              ))}
            </motion.div>
          </section>
        );

      case 'works':
        return (
          <section key="works" id="works" className="py-16 sm:py-24">
            {/* Minimal Geometric Marquee Divider */}
            {activeConfig.marqueeItems.length > 0 && (
              <div className="overflow-hidden border-t border-b border-[var(--hairline)] bg-[var(--surface-elevated)]/25 py-3.5 mb-20 select-none">
                <div className="animate-marquee gap-10 pr-10">
                  {[
                    ...activeConfig.marqueeItems,
                    ...activeConfig.marqueeItems,
                    ...activeConfig.marqueeItems,
                    ...activeConfig.marqueeItems,
                  ].map((item, i) => (
                    <span
                      key={i}
                      className="text-xs tracking-[0.08em] text-[var(--ink-muted)] whitespace-nowrap flex items-center gap-10"
                    >
                      <span>{item}</span>
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rotate-45 border border-[var(--accent)]/60 inline-block"
                      />
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="px-6 sm:px-10 lg:px-16 max-w-[1280px] mx-auto">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
                <div>
                  <p className="text-xs font-mono-num tracking-wide text-[var(--accent)] mb-3">
                    01 · 项目与开源
                  </p>
                  <h2
                    className={`${headingClass} text-3xl sm:text-4xl font-semibold tracking-[-0.025em]`}
                  >
                    项目作品
                  </h2>
                </div>

                {categories.length > 2 && (
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--surface)] border border-[var(--hairline)] rounded-lg self-start sm:self-auto">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          activeCategory === cat
                            ? 'bg-[var(--surface-elevated)] text-[var(--ink)] border border-[var(--hairline)] shadow-sm'
                            : 'text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {filteredWorks.length === 0 ? (
                <div className="py-20 text-center text-sm text-[var(--ink-muted)] border border-[var(--hairline)] rounded-xl">
                  暂无可展示的项目，可在「可视化编辑 → 作品」中添加。
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  <AnimatePresence mode="popLayout">
                    {filteredWorks.map((work, idx) => {
                      const isFeatured =
                        work.layout === 'featured' && activeCategory === '全部';
                      return (
                        <motion.article
                          layout
                          key={work.id}
                          initial={{ opacity: 0, y: 18 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.97 }}
                          transition={{
                            duration: 0.4,
                            delay: Math.min(idx * 0.05, 0.2),
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          onClick={() => setSelectedWork(work)}
                          className={`group reticle-frame cursor-pointer flex flex-col p-3.5 rounded-xl border border-[var(--hairline)] bg-[var(--surface-elevated)]/45 backdrop-blur-sm hover:border-[var(--accent)]/45 hover:-translate-y-0.5 transition-all duration-300 ${
                            isFeatured ? 'md:col-span-2 lg:col-span-2' : ''
                          }`}
                        >
                          <span
                            className="reticle-corner reticle-tl"
                            aria-hidden="true"
                          />
                          <span
                            className="reticle-corner reticle-tr"
                            aria-hidden="true"
                          />
                          <span
                            className="reticle-corner reticle-bl"
                            aria-hidden="true"
                          />
                          <span
                            className="reticle-corner reticle-br"
                            aria-hidden="true"
                          />

                          <div
                            className={`relative rounded-lg overflow-hidden bg-[var(--surface)] mb-4 ${
                              isFeatured ? 'aspect-[16/9]' : 'aspect-[4/3]'
                            }`}
                          >
                            <SafeImage
                              src={work.imageUrl}
                              alt={work.title}
                              fallbackLabel={work.title}
                              className="w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                            />
                            <div
                              aria-hidden="true"
                              className="card-sheen absolute inset-0 pointer-events-none"
                            />
                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/18 transition-colors duration-300" />
                            <span className="absolute top-3.5 right-3.5 w-9 h-9 rounded-lg bg-[var(--canvas)]/88 backdrop-blur-md border border-[var(--hairline-strong)] text-[var(--ink)] flex items-center justify-center opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-250">
                              <Code2 className="w-4 h-4 text-[var(--accent)]" />
                            </span>
                          </div>

                          <div className="px-1 flex-1 flex flex-col">
                            <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)] mb-2.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span>{work.category}</span>
                                <span aria-hidden="true" className="opacity-40">
                                  ·
                                </span>
                                <span className="font-mono-num">{work.year}</span>
                                {work.client && (
                                  <>
                                    <span
                                      aria-hidden="true"
                                      className="opacity-40"
                                    >
                                      ·
                                    </span>
                                    <span className="truncate">
                                      {work.client}
                                    </span>
                                  </>
                                )}
                              </div>
                              <span className="font-mono-num text-[11px] text-[var(--accent)]/85 shrink-0">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                            </div>

                            <h3
                              className={`${headingClass} text-lg sm:text-xl font-semibold tracking-tight text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors mb-1.5`}
                            >
                              {work.title}
                            </h3>

                            {work.subtitle && (
                              <p className="text-sm text-[var(--ink-muted)] leading-relaxed line-clamp-2">
                                {work.subtitle}
                              </p>
                            )}
                          </div>
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </section>
        );

      case 'about':
        return (
          <section
            key="about"
            id="about"
            className="py-20 sm:py-28 px-6 sm:px-10 lg:px-16 max-w-[1280px] mx-auto border-t border-[var(--hairline)]"
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16"
            >
              <div className="lg:col-span-5 flex flex-col justify-between gap-8">
                <div>
                  <p className="text-xs font-mono-num tracking-wide text-[var(--accent)] mb-4">
                    02 · {activeConfig.aboutKicker}
                  </p>
                  <h2
                    className={`${headingClass} text-3xl sm:text-4xl font-semibold tracking-[-0.025em] leading-[1.24] text-balance`}
                  >
                    {activeConfig.aboutTitle}
                  </h2>
                </div>

                {activeConfig.contactEmail && (
                  <div className="pt-6 border-t border-[var(--hairline)] flex flex-wrap items-center gap-4">
                    <a
                      href={`mailto:${activeConfig.contactEmail}`}
                      className="group inline-flex items-center gap-2.5 text-sm font-medium text-[var(--ink)] hover:text-[var(--accent)] transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[var(--accent)]" />
                      <span className="font-mono-num">
                        {activeConfig.contactEmail}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail(activeConfig.contactEmail)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono-num text-[var(--ink-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                    >
                      {emailCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                          <span className="text-[var(--accent)]">已复制</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>复制</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 space-y-8">
                <div className="space-y-5">
                  {activeConfig.aboutParagraphs.map((para, i) => (
                    <p
                      key={i}
                      className="text-[15px] sm:text-base leading-[1.9] text-[var(--ink)]/88 max-w-[62ch]"
                    >
                      {para}
                    </p>
                  ))}
                </div>

                <div className="pt-6 border-t border-[var(--hairline)]">
                  <h3 className="text-xs font-mono-num tracking-wide text-[var(--accent)] mb-4">
                    核心技术栈
                  </h3>
                  <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
                    {TECH_STACK_GROUPS.map((stack) => (
                      <div
                        key={stack.group}
                        className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-4 items-baseline"
                      >
                        <span className="sm:col-span-4 text-xs font-medium text-[var(--ink)]">
                          {stack.group}
                        </span>
                        <p className="sm:col-span-8 text-xs sm:text-[13px] font-mono-num text-[var(--ink-muted)] leading-relaxed">
                          {stack.items.join(' · ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </section>
        );

      case 'modules':
        return (
          <ModulesSection
            key="modules"
            modules={visibleModules}
            documents={visibleDocuments}
            fontStyle={activeConfig.fontStyle}
            onOpenDocument={(docItem) => setSelectedDocument(docItem)}
          />
        );

      case 'guestbook':
        return (
          <GuestbookSection
            key="guestbook"
            config={activeConfig}
            messages={messages}
            loading={messagesLoading}
            onMessageCreated={(msg) =>
              setMessages((prev) =>
                [msg, ...prev].sort((a, b) => {
                  if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
                  return b.createdAtMs - a.createdAtMs;
                }),
              )
            }
          />
        );

      default:
        return null;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[var(--canvas)] text-[var(--ink)] transition-colors duration-300 overflow-x-clip">
        {/* Precision Orthogonal Grid & Optical Atmospheric Halo */}
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none optical-halo"
        />
        <div
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none precision-grid"
        />

        {/* Optional Customizable Global Background Image Layer */}
        {activeConfig.backgroundImageUrl && (
          <div
            aria-hidden="true"
            className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
          >
            <motion.img
              src={activeConfig.backgroundImageUrl}
              alt=""
              referrerPolicy="no-referrer"
              style={activeConfig.backgroundParallax ? { y: bgImageY } : undefined}
              className={`w-full h-[112%] -mt-[4%] object-cover ${
                activeConfig.backgroundBlur ? 'blur-md scale-105' : ''
              }`}
            />
            <div
              className="absolute inset-0 transition-colors duration-300"
              style={{
                backgroundColor: activeConfig.backgroundColor,
                opacity: activeConfig.backgroundOverlayOpacity,
              }}
            />
          </div>
        )}

        {/* Top Scroll Progress Hairline */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: scrollYProgress, transformOrigin: '0% 50%' }}
          className="fixed top-0 left-0 right-0 h-[2px] bg-[var(--accent)] shadow-[0_0_12px_var(--accent)] z-50 pointer-events-none"
        />

        {/* Strict 3-Zone Top Bar Contract */}
        <header
          className={`fixed top-0 inset-x-0 z-40 transition-all duration-250 ${
            scrolledHeader
              ? 'glass-panel border-b border-[var(--hairline)]'
              : 'bg-transparent border-b border-transparent'
          }`}
        >
          <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-16 h-16 flex items-center justify-between gap-6">
            {/* Zone 1: Single-line Brand Wordmark */}
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="font-mono-num text-[15px] sm:text-base font-semibold tracking-tight text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2.5"
            >
              <span className="w-7 h-7 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface-elevated)] flex items-center justify-center shrink-0">
                <Terminal className="w-3.5 h-3.5 text-[var(--accent)]" />
              </span>
              <span>{activeConfig.brandName}</span>
            </button>

            {/* Zone 2: 4 Clean Single-Line Nav Links */}
            <nav
              aria-label="主导航"
              className="hidden md:flex items-center gap-8 text-sm text-[var(--ink-muted)]"
            >
              {[
                { id: 'works', label: '项目' },
                { id: 'about', label: '技术栈' },
                { id: 'modules', label: '笔记' },
                { id: 'guestbook', label: '联系' },
              ].map((nav) => (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => scrollToSection(nav.id)}
                  className="hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer relative after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-1 after:h-px after:bg-[var(--accent)] after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-left"
                >
                  {nav.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: Primary Action + Mobile Menu Trigger */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMobileNavOpen(false);
                  setEditorTab('appearance');
                  setEditorOpen(true);
                }}
                className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-medium bg-[var(--surface-elevated)] text-[var(--ink)] border border-[var(--hairline-strong)] hover:border-[var(--accent)] rounded-lg active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-[inset_0_1px_0_0_var(--sheen)]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span className="hidden sm:inline">可视化编辑</span>
                <span className="sm:hidden">编辑</span>
              </button>

              <button
                type="button"
                onClick={() => setMobileNavOpen((prev) => !prev)}
                aria-label={mobileNavOpen ? '收起导航菜单' : '打开导航菜单'}
                aria-expanded={mobileNavOpen}
                className="md:hidden w-9 h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--surface-elevated)] text-[var(--ink)] flex items-center justify-center hover:border-[var(--accent)] transition-colors cursor-pointer shrink-0"
              >
                {mobileNavOpen ? (
                  <X className="w-4 h-4" />
                ) : (
                  <Menu className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {mobileNavOpen && (
              <motion.nav
                aria-label="移动端导航"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="md:hidden overflow-hidden border-t border-[var(--hairline)] glass-panel"
              >
                <div className="px-6 py-3 flex items-center justify-between gap-2">
                  {[
                    { id: 'works', label: '项目' },
                    { id: 'about', label: '技术栈' },
                    { id: 'modules', label: '笔记' },
                    { id: 'guestbook', label: '联系' },
                  ].map((nav) => (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => scrollToSection(nav.id)}
                      className="flex-1 py-2 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer text-center whitespace-nowrap"
                    >
                      {nav.label}
                    </button>
                  ))}
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        {/* Main Content Canvas */}
        <main className="relative z-10">
          {activeConfig.sectionOrder.map((key) => renderSection(key))}
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="relative z-10 mt-12 border-t border-[var(--hairline)] px-6 sm:px-10 lg:px-16 py-12 pb-28 sm:pb-16">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--ink-muted)]">
            <p>{activeConfig.footerCopyright}</p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => scrollToSection('guestbook')}
                className="hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
              >
                联系留言
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditorTab('documents');
                  setEditorOpen(true);
                }}
                className="hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
              >
                导入文档
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditorTab('messages');
                  setEditorOpen(true);
                }}
                className="hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
              >
                管理后台
              </button>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
              >
                回到顶部
              </button>
            </div>
          </div>
        </footer>

        {/* Floating Minimalist Background Music Player */}
        <MusicPlayer
          config={activeConfig}
          isPlaying={isPlaying}
          volume={volume}
          isMuted={isMuted}
          fallbackNotice={audioFallbackNotice}
          onTogglePlay={() => void handleTogglePlay()}
          onVolumeChange={(v) => {
            setVolume(v);
            if (v > 0 && isMuted) setIsMuted(false);
          }}
          onToggleMute={() => setIsMuted((prev) => !prev)}
        />

        {/* Fullscreen Project Lightbox */}
        <WorkLightbox
          work={selectedWork}
          fontStyle={activeConfig.fontStyle}
          onClose={() => setSelectedWork(null)}
        />

        {/* Fullscreen Imported Document Viewer */}
        <DocumentViewerModal
          documentItem={selectedDocument}
          onClose={() => setSelectedDocument(null)}
        />

        {/* Slide-Over Visual Editor Drawer */}
        <VisualEditorDrawer
          open={editorOpen}
          initialTab={editorTab}
          user={user}
          isAdmin={isAdmin}
          cloudInitialized={cloudInitialized}
          authLoading={authLoading}
          draft={draftConfig}
          hasUnsavedChanges={hasUnsavedChanges}
          savingConfig={savingConfig}
          works={works}
          modules={modules}
          documents={documents}
          messages={messages}
          isPlaying={isPlaying}
          statusMessage={statusMessage}
          onClose={() => setEditorOpen(false)}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onSeedCloud={handleSeedCloud}
          onChangeDraft={(patch) =>
            setDraftConfig((prev) => ({ ...prev, ...patch }))
          }
          onSaveConfig={handleSaveConfig}
          onResetDraft={() => setDraftConfig(savedConfig)}
          onTogglePlay={() => void handleTogglePlay()}
          onPreviewVolume={(v) => {
            setVolume(v);
            if (v > 0 && isMuted) setIsMuted(false);
          }}
          onSaveWork={handleSaveWork}
          onDeleteWork={handleDeleteWork}
          onMoveWork={handleMoveWork}
          onSaveModule={handleSaveModule}
          onDeleteModule={handleDeleteModule}
          onImportDocument={handleImportDocument}
          onToggleDocumentVisibility={handleToggleDocumentVisibility}
          onDeleteDocument={handleDeleteDocument}
          onViewDocument={(docItem) => setSelectedDocument(docItem)}
          onUseDocumentAsModule={handleUseDocumentAsModule}
          onModerateMessage={handleModerateMessage}
          onDeleteMessage={handleDeleteMessage}
        />
      </div>
    </MotionConfig>
  );
}
