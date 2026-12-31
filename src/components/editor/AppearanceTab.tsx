import {
  ACCENT_PRESETS,
  BACKGROUND_PRESETS,
  COLOR_PRESETS_DARK,
  COLOR_PRESETS_LIGHT,
} from '../../data/defaults';
import { LIMITS, type SiteConfig } from '../../types/site';

interface AppearanceTabProps {
  draft: SiteConfig;
  onChange: (patch: Partial<SiteConfig>) => void;
}

export function AppearanceTab({ draft, onChange }: AppearanceTabProps) {
  const colorPresets =
    draft.themeMode === 'dark' ? COLOR_PRESETS_DARK : COLOR_PRESETS_LIGHT;

  return (
    <div className="space-y-8">
      {/* Theme polarity */}
      <div>
        <label className="block text-xs font-medium text-[var(--ink-muted)] mb-3">
          视觉明暗模式
        </label>
        <div className="grid grid-cols-2 gap-2 p-1 bg-[var(--surface)] rounded-lg">
          {(
            [
              { id: 'light', label: '纸本浅色' },
              { id: 'dark', label: '碳灰 IDE' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() =>
                onChange({
                  themeMode: mode.id,
                  backgroundColor: mode.id === 'dark' ? '#0A0E14' : '#F4F7FA',
                })
              }
              className={`py-2 text-xs font-medium rounded-md transition-all cursor-pointer ${
                draft.themeMode === mode.id
                  ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Typography mood */}
      <div>
        <label className="block text-xs font-medium text-[var(--ink-muted)] mb-3">
          标题字体气质
        </label>
        <div className="grid grid-cols-2 gap-2 p-1 bg-[var(--surface)] rounded-lg">
          {(
            [
              { id: 'serif', label: '人文衬线 Serif' },
              { id: 'sans', label: '现代几何 Sans' },
            ] as const
          ).map((style) => (
            <button
              key={style.id}
              type="button"
              onClick={() => onChange({ fontStyle: style.id })}
              className={`py-2 text-xs font-medium rounded-md transition-all cursor-pointer ${
                draft.fontStyle === style.id
                  ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {style.label}
            </button>
          ))}
        </div>
      </div>

      {/* Background Color */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-medium text-[var(--ink-muted)]">
            背景颜色
          </label>
          <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
            {draft.backgroundColor.toUpperCase()}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-2 mb-3">
          {colorPresets.map((preset) => (
            <button
              key={preset.value}
              type="button"
              title={preset.label}
              onClick={() => onChange({ backgroundColor: preset.value })}
              className={`h-10 rounded-lg border transition-transform hover:scale-[1.03] cursor-pointer ${
                draft.backgroundColor.toUpperCase() === preset.value.toUpperCase()
                  ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                  : 'border-[var(--hairline)]'
              }`}
              style={{ backgroundColor: preset.value }}
            />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={draft.backgroundColor}
            onChange={(e) => onChange({ backgroundColor: e.target.value })}
            className="w-10 h-9 rounded border border-[var(--hairline)] bg-transparent cursor-pointer shrink-0"
            aria-label="选择自定义背景色"
          />
          <input
            type="text"
            maxLength={7}
            value={draft.backgroundColor}
            onChange={(e) => onChange({ backgroundColor: e.target.value })}
            placeholder="#F5F4F0"
            className="flex-1 px-3 py-2 font-mono-num text-xs bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-lg text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {/* Accent Color */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <label className="text-xs font-medium text-[var(--ink-muted)]">
            主题强调色
          </label>
          <span className="font-mono-num text-[11px] text-[var(--ink-muted)]">
            {draft.accentColor.toUpperCase()}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-2 mb-3">
          {ACCENT_PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              title={preset.label}
              onClick={() => onChange({ accentColor: preset.value })}
              className={`h-9 rounded-lg border transition-transform hover:scale-[1.03] cursor-pointer ${
                draft.accentColor.toUpperCase() === preset.value.toUpperCase()
                  ? 'border-[var(--ink)] ring-1 ring-[var(--ink)]'
                  : 'border-transparent'
              }`}
              style={{ backgroundColor: preset.value }}
            />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={draft.accentColor}
            onChange={(e) => onChange({ accentColor: e.target.value })}
            className="w-10 h-9 rounded border border-[var(--hairline)] bg-transparent cursor-pointer shrink-0"
            aria-label="选择强调色"
          />
          <input
            type="text"
            maxLength={7}
            value={draft.accentColor}
            onChange={(e) => onChange({ accentColor: e.target.value })}
            className="flex-1 px-3 py-2 font-mono-num text-xs bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-lg text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {/* Background Image */}
      <div className="space-y-3 pt-4 border-t border-[var(--hairline)]">
        <label className="block text-xs font-medium text-[var(--ink-muted)]">
          全局背景图片（可选）
        </label>
        <div className="grid grid-cols-3 gap-2">
          {BACKGROUND_PRESETS.map((preset) => {
            const active = draft.backgroundImageUrl === preset.url;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange({ backgroundImageUrl: preset.url })}
                className={`relative h-16 rounded-lg overflow-hidden border text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                    : 'border-[var(--hairline)] hover:border-[var(--ink-muted)]'
                }`}
              >
                {preset.url ? (
                  <>
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-black/55 text-white py-0.5 truncate px-1">
                      {preset.label}
                    </span>
                  </>
                ) : (
                  <span className="flex items-center justify-center w-full h-full bg-[var(--surface)] text-[var(--ink-muted)]">
                    {preset.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <input
          type="url"
          maxLength={LIMITS.url}
          value={draft.backgroundImageUrl}
          onChange={(e) => onChange({ backgroundImageUrl: e.target.value })}
          placeholder="或粘贴自定义图片 URL（https://...）"
          className="w-full px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-lg text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--accent)]"
        />

        {draft.backgroundImageUrl && (
          <div className="space-y-4 pt-2">
            <div>
              <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] mb-2">
                <span>背景遮罩浓度（保障文字清晰度）</span>
                <span className="font-mono-num">
                  {Math.round(draft.backgroundOverlayOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={0.92}
                step={0.01}
                value={draft.backgroundOverlayOpacity}
                onChange={(e) =>
                  onChange({
                    backgroundOverlayOpacity: parseFloat(e.target.value),
                  })
                }
                className="studio-range w-full"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--ink)]">
              <span>背景柔和模糊</span>
              <input
                type="checkbox"
                checked={draft.backgroundBlur}
                onChange={(e) => onChange({ backgroundBlur: e.target.checked })}
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-[var(--ink)]">
              <span>滚动视差效果</span>
              <input
                type="checkbox"
                checked={draft.backgroundParallax}
                onChange={(e) =>
                  onChange({ backgroundParallax: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
