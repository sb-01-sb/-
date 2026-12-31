import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { DEFAULT_SITE_CONFIG } from '../../data/defaults';
import { LIMITS, type SiteConfig } from '../../types/site';

interface ProfileTabProps {
  draft: SiteConfig;
  onChange: (patch: Partial<SiteConfig>) => void;
}

export function ProfileTab({ draft, onChange }: ProfileTabProps) {
  const inputCls =
    'w-full px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-lg text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--accent)]';
  const labelCls = 'block text-xs text-[var(--ink-muted)] mb-1.5';

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--surface)] border border-[var(--hairline)]">
        <span className="text-[11px] text-[var(--ink-muted)]">
          快速填入默认开发者个人站文案
        </span>
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_SITE_CONFIG })}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
        >
          <RotateCcw className="w-3 h-3" />
          应用预设
        </button>
      </div>

      {/* Brand & Hero */}
      <div className="space-y-4">
        <h3 className="text-xs font-medium text-[var(--ink)] pb-2 border-b border-[var(--hairline)]">
          品牌与首屏文案
        </h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>网站名称 / 署名</label>
            <input
              type="text"
              maxLength={LIMITS.brandName}
              value={draft.brandName}
              onChange={(e) => onChange({ brandName: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>所在城市 / 年份</label>
            <input
              type="text"
              maxLength={LIMITS.heroLocation}
              value={draft.heroLocation}
              onChange={(e) => onChange({ heroLocation: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>首屏副标签（用 · 分隔）</label>
          <input
            type="text"
            maxLength={LIMITS.heroKicker}
            value={draft.heroKicker}
            onChange={(e) => onChange({ heroKicker: e.target.value })}
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>主标题</label>
          <input
            type="text"
            maxLength={LIMITS.heroTitle}
            value={draft.heroTitle}
            onChange={(e) => onChange({ heroTitle: e.target.value })}
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>个人简介（首屏）</label>
          <textarea
            rows={3}
            maxLength={LIMITS.heroSubtitle}
            value={draft.heroSubtitle}
            onChange={(e) => onChange({ heroSubtitle: e.target.value })}
            className={`${inputCls} resize-none leading-relaxed`}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>主按钮文案</label>
            <input
              type="text"
              maxLength={LIMITS.heroCtaLabel}
              value={draft.heroCtaLabel}
              onChange={(e) => onChange({ heroCtaLabel: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>公开联系邮箱</label>
            <input
              type="email"
              maxLength={LIMITS.contactEmail}
              value={draft.contactEmail}
              onChange={(e) => onChange({ contactEmail: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>首屏形象照 URL</label>
          <input
            type="url"
            maxLength={LIMITS.url}
            value={draft.heroImageUrl}
            onChange={(e) => onChange({ heroImageUrl: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      {/* Metrics */}
      <div className="space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-[var(--hairline)]">
          <h3 className="text-xs font-medium text-[var(--ink)]">
            核心数字栏（最多 4 项）
          </h3>
          {draft.metrics.length < LIMITS.maxMetrics && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  metrics: [...draft.metrics, { value: '10+', label: '新指标' }],
                })
              }
              className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
            >
              <Plus className="w-3 h-3" /> 添加
            </button>
          )}
        </div>
        {draft.metrics.map((m, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={24}
              value={m.value}
              onChange={(e) => {
                const next = [...draft.metrics];
                next[idx] = { ...next[idx], value: e.target.value };
                onChange({ metrics: next });
              }}
              placeholder="数值"
              className={`${inputCls} w-24 font-mono-num`}
            />
            <input
              type="text"
              maxLength={40}
              value={m.label}
              onChange={(e) => {
                const next = [...draft.metrics];
                next[idx] = { ...next[idx], label: e.target.value };
                onChange({ metrics: next });
              }}
              placeholder="说明文字"
              className={`${inputCls} flex-1`}
            />
            <button
              type="button"
              aria-label="删除指标"
              onClick={() =>
                onChange({
                  metrics: draft.metrics.filter((_, i) => i !== idx),
                })
              }
              className="p-2 text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Marquee Keywords */}
      <div className="space-y-3">
        <label className="block text-xs font-medium text-[var(--ink)] pb-2 border-b border-[var(--hairline)]">
          滚动分隔带关键词（每行一个，最多 8 个）
        </label>
        <textarea
          rows={3}
          value={draft.marqueeItems.join('\n')}
          onChange={(e) =>
            onChange({
              marqueeItems: e.target.value
                .split('\n')
                .map((s) => s.slice(0, 32))
                .slice(0, LIMITS.maxMarquee),
            })
          }
          className={`${inputCls} resize-none leading-relaxed`}
        />
      </div>

      {/* About */}
      <div className="space-y-4">
        <h3 className="text-xs font-medium text-[var(--ink)] pb-2 border-b border-[var(--hairline)]">
          关于我
        </h3>
        <div>
          <label className={labelCls}>小标题</label>
          <input
            type="text"
            maxLength={LIMITS.aboutKicker}
            value={draft.aboutKicker}
            onChange={(e) => onChange({ aboutKicker: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>板块标题</label>
          <input
            type="text"
            maxLength={LIMITS.aboutTitle}
            value={draft.aboutTitle}
            onChange={(e) => onChange({ aboutTitle: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>正文段落（空行或换行分段，最多 6 段）</label>
          <textarea
            rows={5}
            value={draft.aboutParagraphs.join('\n')}
            onChange={(e) =>
              onChange({
                aboutParagraphs: e.target.value
                  .split('\n')
                  .slice(0, LIMITS.maxAboutParagraphs),
              })
            }
            className={`${inputCls} resize-none leading-relaxed`}
          />
        </div>
      </div>

      {/* Guestbook & Footer */}
      <div className="space-y-4">
        <h3 className="text-xs font-medium text-[var(--ink)] pb-2 border-b border-[var(--hairline)]">
          留言板与页脚
        </h3>
        <div>
          <label className={labelCls}>留言板标题</label>
          <input
            type="text"
            maxLength={LIMITS.guestbookTitle}
            value={draft.guestbookTitle}
            onChange={(e) => onChange({ guestbookTitle: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>留言板副标题</label>
          <textarea
            rows={2}
            maxLength={LIMITS.guestbookSubtitle}
            value={draft.guestbookSubtitle}
            onChange={(e) => onChange({ guestbookSubtitle: e.target.value })}
            className={`${inputCls} resize-none`}
          />
        </div>
        <div>
          <label className={labelCls}>页脚版权文案</label>
          <input
            type="text"
            maxLength={LIMITS.footerCopyright}
            value={draft.footerCopyright}
            onChange={(e) => onChange({ footerCopyright: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>
    </div>
  );
}
