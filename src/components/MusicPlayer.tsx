import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { AMBIENT_TRACKS } from '../data/defaults';
import type { SiteConfig } from '../types/site';

interface MusicPlayerProps {
  config: SiteConfig;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  fallbackNotice: boolean;
  onTogglePlay: () => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
}

export function MusicPlayer({
  config,
  isPlaying,
  volume,
  isMuted,
  fallbackNotice,
  onTogglePlay,
  onVolumeChange,
  onToggleMute,
}: MusicPlayerProps) {
  const [expanded, setExpanded] = useState(false);

  if (!config.musicEnabled) return null;

  const ambientInfo = AMBIENT_TRACKS.find(
    (t) => t.id === config.ambientTrackId,
  );
  const displayTitle =
    config.musicSource === 'url' && config.musicTitle
      ? config.musicTitle
      : config.musicTitle || ambientInfo?.title || '雨夜编译';
  const displayArtist =
    config.musicSource === 'url' && config.musicArtist
      ? config.musicArtist
      : config.musicArtist || ambientInfo?.artist || 'Lo-Fi Focus Track';

  return (
    <div className="fixed bottom-4 left-4 z-40 max-w-[calc(100vw-2rem)]">
      <div
        className="glass-panel border border-[var(--hairline-strong)] shadow-[0_12px_36px_rgba(0,0,0,0.22)] dark:shadow-[0_16px_44px_rgba(0,0,0,0.55)] transition-colors"
        style={{ borderRadius: '12px' }}
      >
        <div className="flex items-center gap-3 px-3 py-2">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? '暂停背景音乐' : '播放背景音乐'}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_4px_16px_-4px_var(--accent)] hover:opacity-92 active:scale-95 transition-all cursor-pointer shrink-0"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current translate-x-[1px]" />
            )}
          </button>

          <div className="min-w-0 flex-1 pr-1">
            <div className="flex items-center gap-2">
              <p className="text-xs font-medium text-[var(--ink)] truncate max-w-[130px] sm:max-w-[160px]">
                {displayTitle}
              </p>
              {isPlaying && (
                <div
                  className="flex items-end gap-[2px] h-3 shrink-0"
                  aria-hidden="true"
                >
                  <span className="w-[2px] h-3 bg-[var(--accent)] eq-bar-1" />
                  <span className="w-[2px] h-3 bg-[var(--accent)] eq-bar-2" />
                  <span className="w-[2px] h-3 bg-[var(--accent)] eq-bar-3" />
                </div>
              )}
            </div>
            <p className="text-[11px] text-[var(--ink-muted)] truncate max-w-[140px] sm:max-w-[170px]">
              {fallbackNotice ? '音频链接不可用 · 已切换环境音' : displayArtist}
            </p>
          </div>

          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-[var(--hairline)]">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? '取消静音' : '静音'}
              className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              aria-label="音量调节"
              className="studio-range w-16"
            />
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? '收起音乐面板' : '展开音量控制'}
            className="sm:hidden p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            {expanded ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </button>
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden sm:hidden border-t border-[var(--hairline)]"
            >
              <div className="flex items-center gap-3 px-4 py-3">
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={isMuted ? '取消静音' : '静音'}
                  className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                  aria-label="音量调节"
                  className="studio-range flex-1"
                />
                <span className="font-mono-num text-[11px] text-[var(--ink-muted)] w-8 text-right">
                  {Math.round((isMuted ? 0 : volume) * 100)}%
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
