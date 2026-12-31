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
import { GENERATED_IMAGES } from '../../data/defaults';
import { LIMITS, type WorkItem } from '../../types/site';

interface WorksTabProps {
  works: WorkItem[];
  isAdmin: boolean;
  onSaveWork: (work: WorkItem, isNew: boolean) => Promise<void>;
  onDeleteWork: (id: string) => Promise<void>;
  onMoveWork: (id: string, dir: -1 | 1) => Promise<void>;
}

const EMPTY_WORK: WorkItem = {
  id: '',
  title: '',
  subtitle: '',
  category: '数字体验',
  year: '2026',
  client: '',
  description: '',
  imageUrl: GENERATED_IMAGES.spatialPavilion,
  linkUrl: '',
  layout: 'standard',
  sortOrder: 0,
  isVisible: true,
};

export function WorksTab({
  works,
  isAdmin,
  onSaveWork,
  onDeleteWork,
  onMoveWork,
}: WorksTabProps) {
  const [editing, setEditing] = useState<{ item: WorkItem; isNew: boolean } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const inputCls =
    'w-full px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-lg text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--accent)]';

  const handleSubmit = async () => {
    if (!editing || !editing.item.title.trim()) return;
    setSaving(true);
    try {
      await onSaveWork(editing.item, editing.isNew);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    const item = editing.item;
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
          <h3 className="text-sm font-medium text-[var(--ink)]">
            {editing.isNew ? '新增作品' : '编辑作品'}
          </h3>
          <button
            type="button"
            onClick={() => setEditing(null)}
            className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            返回列表
          </button>
        </div>

        <div>
          <label className="block text-xs text-[var(--ink-muted)] mb-1">
            作品标题 *
          </label>
          <input
            type="text"
            maxLength={LIMITS.workTitle}
            value={item.title}
            onChange={(e) =>
              setEditing({ ...editing, item: { ...item, title: e.target.value } })
            }
            className={inputCls}
          />
        </div>

        <div>
          <label className="block text-xs text-[var(--ink-muted)] mb-1">
            副标题
          </label>
          <input
            type="text"
            maxLength={LIMITS.workSubtitle}
            value={item.subtitle}
            onChange={(e) =>
              setEditing({
                ...editing,
                item: { ...item, subtitle: e.target.value },
              })
            }
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="block text-xs text-[var(--ink-muted)] mb-1">
              分类
            </label>
            <input
              type="text"
              maxLength={LIMITS.workCategory}
              value={item.category}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  item: { ...item, category: e.target.value },
                })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ink-muted)] mb-1">
              年份
            </label>
            <input
              type="text"
              maxLength={LIMITS.workYear}
              value={item.year}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  item: { ...item, year: e.target.value },
                })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--ink-muted)] mb-1">
              版式
            </label>
            <select
              value={item.layout}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  item: {
                    ...item,
                    layout:
                      e.target.value === 'featured' ? 'featured' : 'standard',
                  },
                })
              }
              className={inputCls}
            >
              <option value="featured">宽幅主推</option>
              <option value="standard">标准卡片</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-[var(--ink-muted)] mb-1">
            客户 / 机构
          </label>
          <input
            type="text"
            maxLength={LIMITS.workClient}
            value={item.client}
            onChange={(e) =>
              setEditing({ ...editing, item: { ...item, client: e.target.value } })
            }
            className={inputCls}
          />
        </div>

        <div>
          <label className="block text-xs text-[var(--ink-muted)] mb-1">
            作品封面图 URL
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
            className={inputCls}
          />
          <div className="flex gap-1.5 mt-2">
            {Object.entries(GENERATED_IMAGES).map(([key, url]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  setEditing({ ...editing, item: { ...item, imageUrl: url } })
                }
                className={`w-12 h-9 rounded overflow-hidden border cursor-pointer ${
                  item.imageUrl === url
                    ? 'border-[var(--accent)]'
                    : 'border-[var(--hairline)]'
                }`}
              >
                <img src={url} alt={key} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs text-[var(--ink-muted)] mb-1">
            详细介绍
          </label>
          <textarea
            rows={4}
            maxLength={LIMITS.workDescription}
            value={item.description}
            onChange={(e) =>
              setEditing({
                ...editing,
                item: { ...item, description: e.target.value },
              })
            }
            className={`${inputCls} resize-none leading-relaxed`}
          />
        </div>

        <div>
          <label className="block text-xs text-[var(--ink-muted)] mb-1">
            外部链接（选填）
          </label>
          <input
            type="url"
            maxLength={LIMITS.url}
            value={item.linkUrl}
            onChange={(e) =>
              setEditing({
                ...editing,
                item: { ...item, linkUrl: e.target.value },
              })
            }
            placeholder="https://..."
            className={inputCls}
          />
        </div>

        <label className="flex items-center justify-between text-xs text-[var(--ink)] pt-2">
          <span>在首页公开展示</span>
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
          onClick={handleSubmit}
          className="w-full py-2.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded-lg hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {saving ? '保存中…' : '保存作品'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--ink-muted)]">
          共 {works.length} 件作品
        </span>
        <button
          type="button"
          disabled={!isAdmin}
          onClick={() =>
            setEditing({
              isNew: true,
              item: { ...EMPTY_WORK, sortOrder: works.length },
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded-lg hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> 新增作品
        </button>
      </div>

      <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
        {works.map((work, idx) => (
          <div key={work.id} className="py-3.5 flex items-center gap-3">
            <img
              src={work.imageUrl}
              alt={work.title}
              className="w-14 h-11 object-cover rounded bg-[var(--surface)] shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[var(--ink)] truncate">
                {work.title}
              </p>
              <p className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
                {work.category} · {work.year} · {work.isVisible ? '公开' : '隐藏'}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={!isAdmin || idx === 0}
                onClick={() => onMoveWork(work.id, -1)}
                aria-label="上移"
                className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-30 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!isAdmin || idx === works.length - 1}
                onClick={() => onMoveWork(work.id, 1)}
                aria-label="下移"
                className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-30 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!isAdmin}
                onClick={() =>
                  onSaveWork({ ...work, isVisible: !work.isVisible }, false)
                }
                aria-label={work.isVisible ? '隐藏作品' : '公开作品'}
                className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                {work.isVisible ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                disabled={!isAdmin}
                onClick={() => setEditing({ item: { ...work }, isNew: false })}
                aria-label="编辑作品"
                className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              {confirmDeleteId === work.id ? (
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={async () => {
                    await onDeleteWork(work.id);
                    setConfirmDeleteId(null);
                  }}
                  className="px-2 py-1 text-[11px] text-[var(--accent)] font-medium hover:underline cursor-pointer"
                >
                  确认
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => setConfirmDeleteId(work.id)}
                  aria-label="删除作品"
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
  );
}
