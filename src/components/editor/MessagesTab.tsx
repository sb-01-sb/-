import { Eye, EyeOff, MessageSquare, Pin, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { LIMITS, type GuestbookMessage } from '../../types/site';

interface MessagesTabProps {
  messages: GuestbookMessage[];
  isAdmin: boolean;
  onModerate: (
    id: string,
    updates: { isHidden?: boolean; isPinned?: boolean; ownerReply?: string },
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

type FilterKey = 'all' | 'visible' | 'hidden' | 'pinned';

export function MessagesTab({
  messages,
  isAdmin,
  onModerate,
  onDelete,
}: MessagesTabProps) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = messages.filter((m) => {
    if (filter === 'visible') return !m.isHidden;
    if (filter === 'hidden') return m.isHidden;
    if (filter === 'pinned') return m.isPinned;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-1 p-1 bg-[var(--surface)] rounded-lg">
        {(
          [
            { id: 'all', label: '全部' },
            { id: 'visible', label: '公开' },
            { id: 'hidden', label: '隐藏' },
            { id: 'pinned', label: '置顶' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer ${
              filter === tab.id
                ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center text-xs text-[var(--ink-muted)]">
          当前筛选条件下暂无留言。
        </div>
      ) : (
        <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
          {filtered.map((msg) => (
            <div key={msg.id} className="py-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--ink)]">
                    {msg.authorName}
                    {msg.location ? ` · ${msg.location}` : ''}
                    <span className="ml-2 text-[var(--ink-muted)] font-normal">
                      {msg.mood}
                    </span>
                    {msg.isPinned && (
                      <span className="ml-2 text-[var(--accent)]">置顶</span>
                    )}
                    {msg.isHidden && (
                      <span className="ml-2 text-[var(--ink-muted)]">已隐藏</span>
                    )}
                  </p>
                  <p className="text-xs text-[var(--ink)]/85 leading-relaxed mt-1.5 whitespace-pre-line">
                    {msg.content}
                  </p>
                </div>
              </div>

              {msg.ownerReply && replyingId !== msg.id && (
                <div className="px-3 py-2 rounded bg-[var(--surface)] text-[11px] text-[var(--ink-muted)]">
                  <span className="text-[var(--accent)] font-medium mr-1">
                    回复：
                  </span>
                  {msg.ownerReply}
                </div>
              )}

              {replyingId === msg.id && (
                <div className="space-y-2 pt-1">
                  <textarea
                    rows={2}
                    maxLength={LIMITS.ownerReply}
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                    placeholder="输入站长回复…"
                    className="w-full px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-lg text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] resize-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!isAdmin}
                      onClick={async () => {
                        await onModerate(msg.id, { ownerReply: replyDraft });
                        setReplyingId(null);
                      }}
                      className="px-3 py-1.5 text-[11px] font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded cursor-pointer"
                    >
                      保存回复
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyingId(null)}
                      className="px-2 py-1.5 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      取消
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => onModerate(msg.id, { isPinned: !msg.isPinned })}
                  className={`inline-flex items-center gap-1 text-[11px] cursor-pointer disabled:opacity-40 ${
                    msg.isPinned
                      ? 'text-[var(--accent)] font-medium'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Pin className="w-3 h-3" />
                  {msg.isPinned ? '取消置顶' : '置顶'}
                </button>
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => onModerate(msg.id, { isHidden: !msg.isHidden })}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-40"
                >
                  {msg.isHidden ? (
                    <>
                      <Eye className="w-3 h-3" /> 恢复显示
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3 h-3" /> 隐藏
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => {
                    setReplyingId(msg.id);
                    setReplyDraft(msg.ownerReply);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-40"
                >
                  <MessageSquare className="w-3 h-3" />
                  {msg.ownerReply ? '编辑回复' : '回复'}
                </button>
                {confirmDeleteId === msg.id ? (
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={async () => {
                      await onDelete(msg.id);
                      setConfirmDeleteId(null);
                    }}
                    className="text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    确认删除
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => setConfirmDeleteId(msg.id)}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer disabled:opacity-40"
                  >
                    <Trash2 className="w-3 h-3" /> 删除
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
