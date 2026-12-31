import { AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import {
  Check,
  Database,
  FileText,
  Layers,
  LogIn,
  LogOut,
  MessageSquareText,
  Music,
  Palette,
  Save,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ParsedLocalDocument } from '../lib/documentImporter';
import type {
  GuestbookMessage,
  PageModule,
  SiteConfig,
  SiteDocument,
  WorkItem,
} from '../types/site';
import { AppearanceTab } from './editor/AppearanceTab';
import { DocumentsTab } from './editor/DocumentsTab';
import { MessagesTab } from './editor/MessagesTab';
import { ModulesTab } from './editor/ModulesTab';
import { MusicTab } from './editor/MusicTab';
import { ProfileTab } from './editor/ProfileTab';
import { WorksTab } from './editor/WorksTab';

export type EditorTabKey =
  | 'appearance'
  | 'music'
  | 'profile'
  | 'works'
  | 'modules'
  | 'documents'
  | 'messages';

interface VisualEditorDrawerProps {
  open: boolean;
  initialTab?: EditorTabKey;
  user: User | null;
  isAdmin: boolean;
  cloudInitialized: boolean;
  authLoading: boolean;
  draft: SiteConfig;
  hasUnsavedChanges: boolean;
  savingConfig: boolean;
  works: WorkItem[];
  modules: PageModule[];
  documents: SiteDocument[];
  messages: GuestbookMessage[];
  isPlaying: boolean;
  statusMessage: { type: 'ok' | 'error'; text: string } | null;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSeedCloud: () => Promise<void>;
  onChangeDraft: (patch: Partial<SiteConfig>) => void;
  onSaveConfig: () => Promise<void>;
  onResetDraft: () => void;
  onTogglePlay: () => void;
  onPreviewVolume: (val: number) => void;
  onSaveWork: (work: WorkItem, isNew: boolean) => Promise<void>;
  onDeleteWork: (id: string) => Promise<void>;
  onMoveWork: (id: string, dir: -1 | 1) => Promise<void>;
  onSaveModule: (mod: PageModule, isNew: boolean) => Promise<void>;
  onDeleteModule: (id: string) => Promise<void>;
  onImportDocument: (
    parsed: ParsedLocalDocument,
    overwriteId?: string,
  ) => Promise<SiteDocument>;
  onToggleDocumentVisibility: (docItem: SiteDocument) => Promise<void>;
  onDeleteDocument: (docId: string) => Promise<void>;
  onViewDocument: (docItem: SiteDocument) => void;
  onUseDocumentAsModule: (docItem: SiteDocument) => Promise<void>;
  onModerateMessage: (
    id: string,
    updates: { isHidden?: boolean; isPinned?: boolean; ownerReply?: string },
  ) => Promise<void>;
  onDeleteMessage: (id: string) => Promise<void>;
}

const TABS: { key: EditorTabKey; label: string; icon: typeof Palette }[] = [
  { key: 'appearance', label: '外观', icon: Palette },
  { key: 'music', label: '音乐', icon: Music },
  { key: 'profile', label: '文案', icon: UserRound },
  { key: 'works', label: '作品', icon: Layers },
  { key: 'modules', label: '模块', icon: Database },
  { key: 'documents', label: '文档', icon: FileText },
  { key: 'messages', label: '留言', icon: MessageSquareText },
];

export function VisualEditorDrawer({
  open,
  initialTab = 'appearance',
  user,
  isAdmin,
  cloudInitialized,
  authLoading,
  draft,
  hasUnsavedChanges,
  savingConfig,
  works,
  modules,
  documents,
  messages,
  isPlaying,
  statusMessage,
  onClose,
  onSignIn,
  onSignOut,
  onSeedCloud,
  onChangeDraft,
  onSaveConfig,
  onResetDraft,
  onTogglePlay,
  onPreviewVolume,
  onSaveWork,
  onDeleteWork,
  onMoveWork,
  onSaveModule,
  onDeleteModule,
  onImportDocument,
  onToggleDocumentVisibility,
  onDeleteDocument,
  onViewDocument,
  onUseDocumentAsModule,
  onModerateMessage,
  onDeleteMessage,
}: VisualEditorDrawerProps) {
  const [activeTab, setActiveTab] = useState<EditorTabKey>(initialTab);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  const showConfigFooter =
    isAdmin &&
    (activeTab === 'appearance' ||
      activeTab === 'music' ||
      activeTab === 'profile' ||
      activeTab === 'modules');

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="editor-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]"
          />

          <motion.aside
            key="editor-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-[440px] flex flex-col glass-panel border-l border-[var(--hairline-strong)] shadow-[-20px_0_60px_rgba(0,0,0,0.28)] dark:shadow-[-24px_0_72px_rgba(0,0,0,0.65)]"
            role="dialog"
            aria-label="可视化编辑器"
          >
            {/* Header */}
            <div className="px-6 py-4 flex items-center justify-between border-b border-[var(--hairline)] shrink-0">
              <div>
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  可视化编辑器
                </h2>
                <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                  {isAdmin
                    ? '实时预览中 · 保存后全站游客同步生效'
                    : '外观与音乐可本地试玩 · 保存需站长登录'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭编辑器"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Auth / Ownership Bar */}
            <div className="px-6 py-3 bg-[var(--surface)] border-b border-[var(--hairline)] flex items-center justify-between gap-3 shrink-0">
              {authLoading ? (
                <span className="text-xs text-[var(--ink-muted)]">
                  正在验证身份…
                </span>
              ) : user ? (
                <>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--ink)] truncate">
                      {user.displayName || user.email}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      {isAdmin ? '站长权限已开启' : '访客账号（仅预览，不可保存）'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    退出
                  </button>
                </>
              ) : (
                <>
                  <p className="text-xs text-[var(--ink-muted)]">
                    登录站长账号以保存修改与管理留言
                  </p>
                  <button
                    type="button"
                    onClick={() => void onSignIn()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--ink)] text-[var(--canvas)] rounded-md hover:opacity-90 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Google 登录
                  </button>
                </>
              )}
            </div>

            {/* One-time Cloud Initialization Prompt for Owner */}
            {isAdmin && !cloudInitialized && (
              <div className="px-6 py-3 border-b border-[var(--hairline)] bg-[var(--surface-elevated)] flex items-center justify-between gap-3 shrink-0">
                <p className="text-[11px] text-[var(--ink-muted)] leading-snug">
                  云端尚未写入初始内容，点击一键初始化默认作品与模块。
                </p>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={async () => {
                    setSeeding(true);
                    try {
                      await onSeedCloud();
                    } finally {
                      setSeeding(false);
                    }
                  }}
                  className="px-3 py-1.5 text-[11px] font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded-md shrink-0 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  {seeding ? '初始化中…' : '初始化云端'}
                </button>
              </div>
            )}

            {/* Tabs */}
            <div className="px-3 py-2.5 border-b border-[var(--hairline)] grid grid-cols-7 gap-0.5 shrink-0">
              {TABS.map(({ key, label, icon: Icon }) => {
                const active = activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveTab(key)}
                    className={`flex flex-col items-center gap-1 py-2 rounded-lg text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[var(--surface)] text-[var(--accent)]'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {statusMessage && (
                <div
                  role="status"
                  className={`mb-5 px-3.5 py-2.5 rounded-lg text-xs flex items-center gap-2 border ${
                    statusMessage.type === 'ok'
                      ? 'border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink)]'
                      : 'border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--accent)]'
                  }`}
                >
                  {statusMessage.type === 'ok' && (
                    <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}

              {activeTab === 'appearance' && (
                <AppearanceTab draft={draft} onChange={onChangeDraft} />
              )}
              {activeTab === 'music' && (
                <MusicTab
                  draft={draft}
                  isPlaying={isPlaying}
                  onChange={onChangeDraft}
                  onTogglePlay={onTogglePlay}
                  onPreviewVolume={onPreviewVolume}
                />
              )}
              {activeTab === 'profile' && (
                <ProfileTab draft={draft} onChange={onChangeDraft} />
              )}
              {activeTab === 'works' && (
                <WorksTab
                  works={works}
                  isAdmin={isAdmin}
                  onSaveWork={onSaveWork}
                  onDeleteWork={onDeleteWork}
                  onMoveWork={onMoveWork}
                />
              )}
              {activeTab === 'modules' && (
                <ModulesTab
                  draft={draft}
                  modules={modules}
                  isAdmin={isAdmin}
                  onChangeConfig={onChangeDraft}
                  onSaveModule={onSaveModule}
                  onDeleteModule={onDeleteModule}
                />
              )}
              {activeTab === 'documents' && (
                <DocumentsTab
                  documents={documents}
                  isAdmin={isAdmin}
                  onImportDocument={onImportDocument}
                  onToggleVisibility={onToggleDocumentVisibility}
                  onDeleteDocument={onDeleteDocument}
                  onViewDocument={onViewDocument}
                  onUseAsModule={onUseDocumentAsModule}
                />
              )}
              {activeTab === 'messages' && (
                <MessagesTab
                  messages={messages}
                  isAdmin={isAdmin}
                  onModerate={onModerateMessage}
                  onDelete={onDeleteMessage}
                />
              )}
            </div>

            {/* Footer Save Bar */}
            {showConfigFooter && (
              <div className="px-6 py-4 border-t border-[var(--hairline)] bg-[var(--surface-elevated)] flex items-center justify-between gap-3 shrink-0">
                <button
                  type="button"
                  disabled={!hasUnsavedChanges || savingConfig}
                  onClick={onResetDraft}
                  className="px-3.5 py-2 text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  撤销未保存更改
                </button>
                <button
                  type="button"
                  disabled={savingConfig || !hasUnsavedChanges}
                  onClick={() => void onSaveConfig()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded-lg hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingConfig ? '保存中…' : '发布并保存'}</span>
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
