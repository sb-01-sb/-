import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  LIMITS,
  SECTION_LABELS,
  type ModuleType,
  type PageModule,
  type SectionKey,
  type SiteConfig,
} from '../../types/site';

interface ModulesTabProps {
  draft: SiteConfig;
  modules: PageModule[];
  isAdmin: boolean;
  onChangeConfig: (patch: Partial<SiteConfig>) => void;
  onSaveModule: (mod: PageModule, isNew: boolean) => Promise<void>;
  onDeleteModule: (id: string) => Promise<void>;
}

const MODULE_TYPE_LABELS: Record<ModuleType, string> = {
  quote: '宣言 / 引言',
  split: '图文双栏',
  timeline: '历程时间线',
  links: '精选链接卡片',
};

const EMPTY_MODULE: PageModule = {
  id: '',
  type: 'quote',
  kicker: '新模块',
  title: '',
  body: '',
  imageUrl: '',
  entries: [],
  sortOrder: 0,
  isVisible: true,
};

export function ModulesTab({
  draft,
  modules,
  isAdmin,
  onChangeConfig,
  onSaveModule,
  onDeleteModule,
}: ModulesTabProps) {
  const [editing, setEditing] = useState<{
    item: PageModule;
    isNew: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const inputCls =
    'w-full px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-lg text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--accent)]';

  const moveSection = (key: SectionKey, dir: -1 | 1) => {
    const order = [...draft.sectionOrder];
    const idx = order.indexOf(key);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= order.length) return;
    [order[idx], order[target]] = [order[target], order[idx]];
    onChangeConfig({ sectionOrder: order });
  };

  const toggleSectionVisibility = (key: SectionKey) => {
    const visible = draft.visibleSections.includes(key)
      ? draft.visibleSections.filter((s) => s !== key)
      : [...draft.visibleSections, key];
    onChangeConfig({ visibleSections: visible });
  };

  if (editing) {
    const item = editing.item;
    const needsEntries = item.type === 'timeline' || item.type === 'links';
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
          <h3 className="text-sm font-medium text-[var(--ink)]">
            {editing.isNew ? '新增自定义模块' : '编辑自定义模块'}
          </h3>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            返回列表
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-[var(--ink-muted)] mb-1">
              模块类型
            </label>
            <select
              value={item.type}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  item: { ...item, type: e.target.value as ModuleType },
                })
              }
              className={inputCls}
            >
              {Object.entries(MODULE_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--ink-muted)] mb-1">
              眉标（Kicker）
            </label>
            <input
              type="text"
              maxLength={LIMITS.moduleKicker}
              value={item.kicker}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  item: { ...item, kicker: e.target.value },
                })
              }
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-[var(--ink-muted)] mb-1">
            模块标题 / 引言正文 *
          </label>
          <input
            type="text"
            maxLength={LIMITS.moduleTitle}
            value={item.title}
            onChange={(e) =>
              setEditing({
                ...editing,
                item: { ...item, title: e.target.value },
              })
            }
            className={inputCls}
          />
        </div>

        <div>
          <label className="block text-xs text-[var(--ink-muted)] mb-1">
            补充描述
          </label>
          <textarea
            rows={3}
            maxLength={LIMITS.moduleBody}
            value={item.body}
            onChange={(e) =>
              setEditing({ ...editing, item: { ...item, body: e.target.value } })
            }
            className={`${inputCls} resize-none leading-relaxed`}
          />
        </div>

        {item.type === 'split' && (
          <div>
            <label className="block text-xs text-[var(--ink-muted)] mb-1">
              配图 URL
            </label>
            <input
              type="url"
              maxLength={LIMITS.url}
              value={item.imageUrl}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  item: { ...item, imageUrl: e.target.value },
                })
              }
              placeholder="https://..."
              className={inputCls}
            />
          </div>
        )}

        {needsEntries && (
          <div className="space-y-3 pt-2 border-t border-[var(--hairline)]">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--ink-muted)]">
                条目列表（最多 10 项）
              </span>
              {item.entries.length < LIMITS.maxEntries && (
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      item: {
                        ...item,
                        entries: [
                          ...item.entries,
                          { label: '2026', detail: '新增内容', url: '' },
                        ],
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> 添加条目
                </button>
              )}
            </div>
            {item.entries.map((entry, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-[var(--surface)] space-y-2"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={60}
                    value={entry.label}
                    onChange={(e) => {
                      const next = [...item.entries];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setEditing({ ...editing, item: { ...item, entries: next } });
                    }}
                    placeholder={item.type === 'timeline' ? '年份 / 标签' : '标题'}
                    className={`${inputCls} w-28`}
                  />
                  <input
                    type="text"
                    maxLength={220}
                    value={entry.detail}
                    onChange={(e) => {
                      const next = [...item.entries];
                      next[idx] = { ...next[idx], detail: e.target.value };
                      setEditing({ ...editing, item: { ...item, entries: next } });
                    }}
                    placeholder="描述"
                    className={`${inputCls} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        item: {
                          ...item,
                          entries: item.entries.filter((_, i) => i !== idx),
                        },
                      })
                    }
                    className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="url"
                  maxLength={LIMITS.url}
                  value={entry.url}
                  onChange={(e) => {
                    const next = [...item.entries];
                    next[idx] = { ...next[idx], url: e.target.value };
                    setEditing({ ...editing, item: { ...item, entries: next } });
                  }}
                  placeholder="可选链接 https://..."
                  className={inputCls}
                />
              </div>
            ))}
          </div>
        )}

        <label className="flex items-center justify-between text-xs text-[var(--ink)] pt-2">
          <span>在页面显示该模块</span>
          <input
            type="checkbox"
            checked={item.isVisible}
            onChange={(e) =>
              setEditing({
                ...editing,
                item: { ...item, isVisible: e.target.checked },
              })
            }
            className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
          />
        </label>

        <button
          type="button"
          disabled={!isAdmin || saving || !item.title.trim()}
          onClick={async () => {
            setSaving(true);
            try {
              await onSaveModule(item, editing.isNew);
              setEditing(null);
            } finally {
              setSaving(false);
            }
          }}
          className="w-full py-2.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded-lg hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {saving ? '保存中…' : '保存模块'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Section order & visibility */}
      <div className="space-y-3">
        <h3 className="text-xs font-medium text-[var(--ink)] pb-2 border-b border-[var(--hairline)]">
          主页面板块排序与显隐
        </h3>
        <div className="divide-y divide-[var(--hairline)] border-b border-[var(--hairline)]">
          {draft.sectionOrder.map((key, idx) => {
            const visible = draft.visibleSections.includes(key);
            return (
              <div
                key={key}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <span
                  className={`text-xs ${
                    visible ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)] line-through'
                  }`}
                >
                  {SECTION_LABELS[key]}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSection(key, -1)}
                    aria-label="上移板块"
                    className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === draft.sectionOrder.length - 1}
                    onClick={() => moveSection(key, 1)}
                    aria-label="下移板块"
                    className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSectionVisibility(key)}
                    aria-label={visible ? '隐藏板块' : '显示板块'}
                    className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    {visible ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom modules list */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-medium text-[var(--ink)]">
            自由扩展模块（{modules.length}）
          </h3>
          <button
            type="button"
            disabled={!isAdmin}
            onClick={() =>
              setEditing({
                isNew: true,
                item: { ...EMPTY_MODULE, sortOrder: modules.length },
              })
            }
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded-lg hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> 新增模块
          </button>
        </div>

        <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
          {modules.map((mod) => (
            <div
              key={mod.id}
              className="py-3 flex items-center justify-between gap-2"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[var(--ink)] truncate">
                  {mod.title}
                </p>
                <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                  {MODULE_TYPE_LABELS[mod.type]} · {mod.isVisible ? '公开' : '隐藏'}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() =>
                    onSaveModule({ ...mod, isVisible: !mod.isVisible }, false)
                  }
                  aria-label="切换显隐"
                  className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  {mod.isVisible ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => setEditing({ item: { ...mod }, isNew: false })}
                  aria-label="编辑模块"
                  className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                {confirmDeleteId === mod.id ? (
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={async () => {
                      await onDeleteModule(mod.id);
                      setConfirmDeleteId(null);
                    }}
                    className="px-2 py-1 text-[11px] text-[var(--accent)] font-medium cursor-pointer"
                  >
                    确认
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => setConfirmDeleteId(mod.id)}
                    aria-label="删除模块"
                    className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
