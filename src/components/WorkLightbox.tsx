import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import { useEffect } from 'react';
import type { WorkItem } from '../types/site';
import { SafeImage } from './SafeImage';

interface WorkLightboxProps {
  work: WorkItem | null;
  fontStyle?: 'serif' | 'sans';
  onClose: () => void;
}

export function WorkLightbox({
  work,
  fontStyle = 'sans',
  onClose,
}: WorkLightboxProps) {
  const headingClass =
    fontStyle === 'serif' ? 'font-display-serif' : 'font-body-sans';
  useEffect(() => {
    if (!work) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [work, onClose]);

  return (
    <AnimatePresence>
      {work && (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={work.title}
        >
          <motion.div
            key={work.id}
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="reticle-frame relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-[var(--canvas)] text-[var(--ink)] border border-[var(--hairline-strong)] rounded-xl shadow-[0_28px_80px_rgba(0,0,0,0.55)]"
          >
            <span className="reticle-corner reticle-tl" aria-hidden="true" />
            <span className="reticle-corner reticle-tr" aria-hidden="true" />
            <span className="reticle-corner reticle-bl" aria-hidden="true" />
            <span className="reticle-corner reticle-br" aria-hidden="true" />

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭作品详情"
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full flex items-center justify-center glass-panel border border-[var(--hairline-strong)] text-[var(--ink)] hover:border-[var(--accent)] hover:scale-105 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 bg-[var(--surface)] aspect-[4/3] lg:aspect-auto lg:min-h-[520px] overflow-hidden">
                <SafeImage
                  src={work.imageUrl}
                  alt={work.title}
                  fallbackLabel={work.title}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-5 p-6 sm:p-10 flex flex-col justify-between gap-8">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)] mb-5">
                    <span>{work.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{work.year}</span>
                    {work.client && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{work.client}</span>
                      </>
                    )}
                  </div>

                  <h2 className={`${headingClass} text-2xl sm:text-3xl font-semibold tracking-tight leading-tight text-balance mb-3`}>
                    {work.title}
                  </h2>

                  {work.subtitle && (
                    <p className="font-mono-num text-xs sm:text-[13px] text-[var(--accent)] leading-relaxed mb-6">
                      {work.subtitle}
                    </p>
                  )}

                  <div className="h-px bg-[var(--hairline)] my-6" />

                  <p className="text-[15px] leading-[1.8] text-[var(--ink)]/90 whitespace-pre-line">
                    {work.description || '暂无详细文字说明，可在可视化编辑器中补充。'}
                  </p>
                </div>

                {work.linkUrl && (
                  <a
                    href={work.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 transition-opacity rounded-lg self-start"
                  >
                    <span>访问项目 / 源码</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
