import { Pause, Play, Volume2 } from 'lucide-react';
import { AMBIENT_TRACKS } from '../../data/defaults';
import { LIMITS, type SiteConfig } from '../../types/site';

interface MusicTabProps {
  draft: SiteConfig;
  isPlaying: boolean;
  onChange: (patch: Partial<SiteConfig>) => void;
  onTogglePlay: () => void;
  onPreviewVolume: (val: number) => void;
}

export function MusicTab({
  draft,
  isPlaying,
  onChange,
  onTogglePlay,
  onPreviewVolume,
}: MusicTabProps) {
  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between pb-4 border-b border-[var(--hairline)]">
        <div>
          <p className="text-sm font-medium text-[var(--ink)]">启用背景音乐播放器</p>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            在页面左下角展示悬浮播控条
          </p>
        </div>
        <input
          type="checkbox"
          checked={draft.musicEnabled}
          onChange={(e) => onChange({ musicEnabled: e.target.checked })}
          className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[var(--ink-muted)] mb-3">
          音源方式
        </label>
        <div className="grid grid-cols-2 gap-2 p-1 bg-[var(--surface)] rounded-lg">
          {(
            [
              { id: 'ambient', label: '内置氛围乐' },
              { id: 'url', label: '自定义音频链接' },
            ] as const
          ).map((src) => (
            <button
              key={src.id}
              type="button"
              onClick={() => onChange({ musicSource: src.id })}
              className={`py-2 text-xs font-medium rounded-md transition-all cursor-pointer ${
                draft.musicSource === src.id
                  ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {src.label}
            </button>
          ))}
        </div>
      </div>

      {draft.musicSource === 'ambient' ? (
        <div className="space-y-2.5">
          <label className="block text-xs font-medium text-[var(--ink-muted)]">
            选择环境声景（实时合成，无需外部链接）
          </label>
          {AMBIENT_TRACKS.map((track) => {
            const active = draft.ambientTrackId === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() =>
                  onChange({
                    ambientTrackId: track.id,
                    musicTitle: track.title,
                    musicArtist: track.artist,
                  })
                }
                className={`w-full text-left p-3.5 rounded-lg border transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--surface)]'
                    : 'border-[var(--hairline)] hover:border-[var(--ink-muted)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[var(--ink)]">
                    {track.title}
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    {track.artist}
                  </span>
                </div>
                <p className="text-xs text-[var(--ink-muted)] mt-1">
                  {track.description}
                </p>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-[var(--ink-muted)] mb-1.5">
              音频文件直链（支持 .mp3 / .ogg / .wav）
            </label>
            <input
              type="url"
              maxLength={LIMITS.url}
              value={draft.musicUrl}
              onChange={(e) => onChange({ musicUrl: e.target.value })}
              placeholder="https://example.com/music.mp3"
              className="w-full px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-lg text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none focus:border-[var(--accent)]"
            />
            <p className="text-[11px] text-[var(--ink-muted)] mt-1.5">
              若链接跨域受限或加载失败，播放器将自动切换回内置氛围乐。
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--ink-muted)] mb-1.5">
                曲目名称
              </label>
              <input
                type="text"
                maxLength={LIMITS.musicTitle}
                value={draft.musicTitle}
                onChange={(e) => onChange({ musicTitle: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-lg text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--ink-muted)] mb-1.5">
                艺术家 / 来源
              </label>
              <input
                type="text"
                maxLength={LIMITS.musicArtist}
                value={draft.musicArtist}
                onChange={(e) => onChange({ musicArtist: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-lg text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
        </div>
      )}

      {/* Default Volume & Preview */}
      <div className="pt-4 border-t border-[var(--hairline)] space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] mb-2">
            <span className="inline-flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5" />
              默认音量
            </span>
            <span className="font-mono-num">
              {Math.round(draft.musicDefaultVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={draft.musicDefaultVolume}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              onChange({ musicDefaultVolume: v });
              onPreviewVolume(v);
            }}
            className="studio-range w-full"
          />
        </div>

        <button
          type="button"
          onClick={onTogglePlay}
          className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-medium bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink)] rounded-lg hover:border-[var(--accent)] transition-colors cursor-pointer"
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              暂停试听
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              立即试听当前背景音乐
            </>
          )}
        </button>
      </div>
    </div>
  );
}
