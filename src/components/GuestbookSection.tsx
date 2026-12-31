import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Mail, Pin, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { formatErrorMessage } from '../lib/firebase';
import { submitGuestbookMessage } from '../lib/siteService';
import {
  LIMITS,
  MOOD_OPTIONS,
  type GuestbookMessage,
  type GuestbookMood,
  type SiteConfig,
} from '../types/site';

interface GuestbookSectionProps {
  config: SiteConfig;
  messages: GuestbookMessage[];
  loading: boolean;
  onMessageCreated: (msg: GuestbookMessage) => void;
}

function formatDateLabel(ms: number): string {
  const date = new Date(ms);
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`;
}

export function GuestbookSection({
  config,
  messages,
  loading,
  onMessageCreated,
}: GuestbookSectionProps) {
  const [authorName, setAuthorName] = useState('');
  const [location, setLocation] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<GuestbookMood>('问候');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const visibleMessages = messages.filter((m) => !m.isHidden);
  const headingClass =
    config.fontStyle === 'serif' ? 'font-display-serif' : 'font-body-sans';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !content.trim()) {
      setFeedback({ type: 'error', text: '请先填写你的称呼和留言内容。' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const created = await submitGuestbookMessage({
        authorName,
        location,
        content,
        mood,
      });
      onMessageCreated(created);
      setAuthorName('');
      setLocation('');
      setContent('');
      setFeedback({ type: 'success', text: '留言已成功发布，感谢你的造访。' });
    } catch (error) {
      setFeedback({ type: 'error', text: formatErrorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="guestbook"
      className="py-20 sm:py-28 px-6 sm:px-10 lg:px-16 max-w-[1280px] mx-auto border-t border-[var(--hairline)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left: Visitor Submission Form */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5"
        >
          <p className="text-xs font-mono-num tracking-wide text-[var(--accent)] mb-4">
            03 · 联系与交流 · 无需登录即可留言
          </p>
          <h2
            className={`${headingClass} text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-balance mb-4`}
          >
            {config.guestbookTitle}
          </h2>
          <p className="text-[15px] leading-relaxed text-[var(--ink-muted)] mb-5">
            {config.guestbookSubtitle}
          </p>
          {config.contactEmail && (
            <a
              href={`mailto:${config.contactEmail}`}
              className="group inline-flex items-center gap-2 text-xs font-mono-num text-[var(--ink-muted)] hover:text-[var(--accent)] transition-colors mb-7"
            >
              <Mail className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{config.contactEmail}</span>
              <ArrowUpRight className="w-3 h-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-5 p-6 rounded-xl border border-[var(--hairline)] bg-[var(--surface-elevated)]/40 backdrop-blur-sm"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="gb-author"
                  className="block text-xs text-[var(--ink-muted)] mb-2"
                >
                  你的称呼 *
                </label>
                <input
                  id="gb-author"
                  type="text"
                  maxLength={LIMITS.authorName}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="例如：林间"
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--canvas)]/70 border border-[var(--hairline)] rounded-lg text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15 transition-all"
                />
              </div>
              <div>
                <label
                  htmlFor="gb-location"
                  className="block text-xs text-[var(--ink-muted)] mb-2"
                >
                  城市 / 身份（选填）
                </label>
                <input
                  id="gb-location"
                  type="text"
                  maxLength={LIMITS.location}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="例如：上海 · 后端工程师"
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--canvas)]/70 border border-[var(--hairline)] rounded-lg text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15 transition-all"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs text-[var(--ink-muted)] mb-2">
                留言类型
              </span>
              <div className="inline-flex items-center gap-1 p-1 bg-[var(--surface)] rounded-lg">
                {MOOD_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMood(option)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-all cursor-pointer whitespace-nowrap ${
                      mood === option
                        ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-sm'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="gb-content"
                  className="text-xs text-[var(--ink-muted)]"
                >
                  留言内容 *
                </label>
                <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                  {content.length}/{LIMITS.messageContent}
                </span>
              </div>
              <textarea
                id="gb-content"
                rows={4}
                maxLength={LIMITS.messageContent}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="聊聊技术问题、项目合作或你的想法……"
                className="w-full px-3.5 py-3 text-sm bg-[var(--canvas)]/70 border border-[var(--hairline)] rounded-lg text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/15 transition-all resize-none leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded-lg shadow-[0_4px_18px_-6px_var(--accent)] hover:opacity-92 disabled:opacity-60 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? '提交中…' : '发布留言'}</span>
              </button>
              {feedback && (
                <p
                  role="status"
                  className={`text-xs ${
                    feedback.type === 'success'
                      ? 'text-[var(--ink)]'
                      : 'text-[var(--accent)]'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </div>
          </form>
        </motion.div>

        {/* Right: Public Guestbook Stream */}
        <div className="lg:col-span-7">
          <div className="flex items-baseline justify-between pb-4 border-b border-[var(--hairline)] mb-2">
            <h3 className="text-sm font-medium text-[var(--ink)]">精选留言</h3>
            <span className="font-mono-num text-xs text-[var(--ink-muted)]">
              共 {visibleMessages.length} 条
            </span>
          </div>

          {loading ? (
            <div className="py-12 space-y-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="animate-pulse space-y-2 pb-6 border-b border-[var(--hairline)]"
                >
                  <div className="h-3 w-36 bg-[var(--surface)] rounded" />
                  <div className="h-4 w-full bg-[var(--surface)] rounded" />
                  <div className="h-4 w-2/3 bg-[var(--surface)] rounded" />
                </div>
              ))}
            </div>
          ) : visibleMessages.length === 0 ? (
            <div className="py-16 text-center text-sm text-[var(--ink-muted)]">
              还没有访客留言，来写下第一条吧。
            </div>
          ) : (
            <div className="divide-y divide-[var(--hairline)]">
              <AnimatePresence initial={false}>
                {visibleMessages.map((msg) => (
                  <motion.article
                    key={msg.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="py-7"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                        <span className="text-sm font-medium text-[var(--ink)]">
                          {msg.authorName}
                        </span>
                        {msg.location && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{msg.location}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{msg.mood}</span>
                        {msg.isPinned && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[var(--accent)] font-medium">
                              <Pin className="w-3 h-3" />
                              置顶
                            </span>
                          </>
                        )}
                      </div>
                      <time className="font-mono-num text-xs text-[var(--ink-muted)]">
                        {formatDateLabel(msg.createdAtMs)}
                      </time>
                    </div>

                    <p className="text-[15px] leading-[1.8] text-[var(--ink)]/90 whitespace-pre-line">
                      {msg.content}
                    </p>

                    {msg.ownerReply && (
                      <div className="mt-4 pt-3.5 px-4 pb-3.5 rounded-lg border border-[var(--hairline)] bg-[var(--surface-elevated)]/65">
                        <p className="text-xs font-mono-num font-medium text-[var(--accent)] mb-1">
                          &gt; {config.brandName} 回复
                        </p>
                        <p className="text-sm leading-relaxed text-[var(--ink-muted)] whitespace-pre-line">
                          {msg.ownerReply}
                        </p>
                      </div>
                    )}
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
