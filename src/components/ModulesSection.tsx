import { motion } from 'framer-motion';
import { ArrowUpRight, FileCode2 } from 'lucide-react';
import { formatBytes } from '../lib/documentImporter';
import type { PageModule, SiteDocument } from '../types/site';
import { SafeImage } from './SafeImage';

interface ModulesSectionProps {
  modules: PageModule[];
  documents: SiteDocument[];
  fontStyle: 'serif' | 'sans';
  onOpenDocument: (docItem: SiteDocument) => void;
}

export function ModulesSection({
  modules,
  documents,
  fontStyle,
  onOpenDocument,
}: ModulesSectionProps) {
  if (modules.length === 0 && documents.length === 0) return null;

  const headingClass =
    fontStyle === 'serif' ? 'font-display-serif' : 'font-body-sans';

  return (
    <section
      id="modules"
      className="py-20 sm:py-28 px-6 sm:px-10 lg:px-16 max-w-[1280px] mx-auto space-y-24"
    >
      {modules.map((mod, idx) => (
        <motion.div
          key={mod.id}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{
            duration: 0.6,
            delay: Math.min(idx * 0.06, 0.2),
            ease: [0.16, 1, 0.3, 1],
          }}
          className="border-t border-[var(--hairline)] pt-14"
        >
          <div className="flex items-center gap-3 text-xs font-mono-num tracking-wide text-[var(--accent)] mb-5">
            <span>{String(idx + 3).padStart(2, '0')}</span>
            {mod.kicker && (
              <>
                <span aria-hidden="true" className="w-4 h-px bg-[var(--hairline-strong)]" />
                <span className="font-body-sans text-[var(--ink-muted)]">{mod.kicker}</span>
              </>
            )}
          </div>

          {mod.type === 'quote' && (
            <div className="max-w-4xl">
              <blockquote
                className={`${headingClass} text-2xl sm:text-4xl font-normal leading-[1.45] tracking-[-0.02em] text-balance text-[var(--ink)]`}
              >
                {mod.title}
              </blockquote>
              {mod.body && (
                <p className="mt-8 text-[15px] leading-[1.85] text-[var(--ink-muted)] max-w-2xl whitespace-pre-line">
                  {mod.body}
                </p>
              )}
            </div>
          )}

          {mod.type === 'split' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <h2
                  className={`${headingClass} text-2xl sm:text-4xl font-semibold tracking-[-0.025em] leading-tight text-balance mb-6`}
                >
                  {mod.title}
                </h2>
                {mod.body && (
                  <p className="text-[15px] leading-[1.85] text-[var(--ink-muted)] whitespace-pre-line">
                    {mod.body}
                  </p>
                )}
              </div>
              <div className="lg:col-span-6 reticle-frame p-2 border border-[var(--hairline)] rounded-xl bg-[var(--surface-elevated)]/40">
                <span className="reticle-corner reticle-tl" aria-hidden="true" />
                <span className="reticle-corner reticle-tr" aria-hidden="true" />
                <span className="reticle-corner reticle-bl" aria-hidden="true" />
                <span className="reticle-corner reticle-br" aria-hidden="true" />
                <div className="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[340px] rounded-lg overflow-hidden bg-[var(--surface)]">
                  <SafeImage
                    src={mod.imageUrl}
                    alt={mod.title}
                    fallbackLabel={mod.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          )}

          {mod.type === 'timeline' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-4">
                <h2
                  className={`${headingClass} text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-balance mb-4`}
                >
                  {mod.title}
                </h2>
                {mod.body && (
                  <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
                    {mod.body}
                  </p>
                )}
              </div>
              <div className="lg:col-span-8 divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)] bg-[var(--surface-elevated)]/25 backdrop-blur-sm">
                {mod.entries.map((entry, entryIdx) => (
                  <div
                    key={`${mod.id}-entry-${entryIdx}`}
                    className="py-6 px-3 sm:px-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-baseline group hover:bg-[var(--surface)]/45 transition-colors"
                  >
                    <span className="sm:col-span-3 font-mono-num text-sm text-[var(--accent)]">
                      {entry.label}
                    </span>
                    <div className="sm:col-span-9 flex items-start justify-between gap-4">
                      <p className="text-[15px] leading-relaxed text-[var(--ink)]">
                        {entry.detail}
                      </p>
                      {entry.url && (
                        <a
                          href={entry.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={entry.label}
                          className="text-[var(--ink-muted)] hover:text-[var(--accent)] transition-colors shrink-0 pt-0.5"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mod.type === 'links' && (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                <h2
                  className={`${headingClass} text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-balance`}
                >
                  {mod.title}
                </h2>
                {mod.body && (
                  <p className="text-sm text-[var(--ink-muted)] max-w-md">
                    {mod.body}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {mod.entries.map((entry, entryIdx) => {
                  const content = (
                    <div className="h-full p-5 rounded-xl border border-[var(--hairline)] bg-[var(--surface-elevated)]/40 hover:border-[var(--accent)]/45 hover:bg-[var(--surface)]/50 transition-all flex items-start justify-between gap-4 group">
                      <div className="min-w-0">
                        <h3 className="text-base font-medium text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                          {entry.label}
                        </h3>
                        {entry.detail && (
                          <p className="mt-1.5 text-sm text-[var(--ink-muted)] leading-relaxed">
                            {entry.detail}
                          </p>
                        )}
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[var(--ink-muted)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0 mt-1" />
                    </div>
                  );
                  return entry.url ? (
                    <a
                      key={`${mod.id}-link-${entryIdx}`}
                      href={entry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {content}
                    </a>
                  ) : (
                    <div key={`${mod.id}-link-${entryIdx}`}>{content}</div>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      ))}

      {documents.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="border-t border-[var(--hairline)] pt-14"
        >
          <div className="flex items-center gap-3 text-xs font-mono-num tracking-wide text-[var(--accent)] mb-5">
            <span>{String(modules.length + 3).padStart(2, '0')}</span>
            <span aria-hidden="true" className="w-4 h-px bg-[var(--hairline-strong)]" />
            <span className="font-body-sans text-[var(--ink-muted)]">技术文档与归档</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <h2
              className={`${headingClass} text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-balance`}
            >
              文档与学习笔记
            </h2>
            <p className="text-xs font-mono-num text-[var(--ink-muted)]">
              共 {documents.length} 份
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {documents.map((docItem) => (
              <button
                key={docItem.id}
                type="button"
                onClick={() => onOpenDocument(docItem)}
                className="group text-left p-5 rounded-xl border border-[var(--hairline)] bg-[var(--surface-elevated)]/40 hover:border-[var(--accent)]/50 hover:bg-[var(--surface)]/50 transition-all flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1.5 text-[var(--accent)] uppercase">
                      <FileCode2 className="w-3.5 h-3.5" />
                      {docItem.format}
                    </span>
                    <span>{formatBytes(docItem.sizeBytes)}</span>
                  </div>
                  <h3 className="text-base font-medium text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors line-clamp-1">
                    {docItem.title}
                  </h3>
                  {docItem.excerpt && (
                    <p className="text-xs text-[var(--ink-muted)] leading-relaxed line-clamp-2">
                      {docItem.excerpt}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)] pt-3 border-t border-[var(--hairline)]">
                  <span className="font-mono-num truncate pr-2">
                    {docItem.fileName}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0 group-hover:text-[var(--accent)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </section>
  );
}
