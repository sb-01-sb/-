import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Download, FileText, X } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { downloadDocumentFile, formatBytes } from '../lib/documentImporter';
import type { SiteDocument } from '../types/site';

interface DocumentViewerModalProps {
  documentItem: SiteDocument | null;
  onClose: () => void;
}

function formatDateTime(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function parseCsvRows(content: string): string[][] {
  return content
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .slice(0, 120)
    .map((line) => {
      const cells: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQuotes && line[i + 1] === '"') {
            current += '"';
            i += 1;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (ch === ',' && !inQuotes) {
          cells.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      cells.push(current.trim());
      return cells;
    });
}

function extractSafeHtmlText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<(br|\/p|\/div|\/h[1-6]|\/li|\/tr)\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function DocumentViewerModal({
  documentItem,
  onClose,
}: DocumentViewerModalProps) {
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'formatted' | 'raw'>('formatted');

  useEffect(() => {
    if (!documentItem) return;
    setViewMode('formatted');
    setCopied(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [documentItem, onClose]);

  const formattedJson = useMemo(() => {
    if (!documentItem || documentItem.format !== 'json') return '';
    try {
      return JSON.stringify(JSON.parse(documentItem.content), null, 2);
    } catch {
      return documentItem.content;
    }
  }, [documentItem]);

  const csvRows = useMemo(() => {
    if (!documentItem || documentItem.format !== 'csv') return [];
    return parseCsvRows(documentItem.content);
  }, [documentItem]);

  const handleCopy = async () => {
    if (!documentItem) return;
    try {
      await navigator.clipboard.writeText(documentItem.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const renderMarkdownLines = (content: string) => {
    const lines = content.split(/\r?\n/);
    const elements: ReactElement[] = [];
    let inCode = false;
    let codeBuf: string[] = [];

    const flushCode = (key: string) => {
      elements.push(
        <pre
          key={key}
          className="my-4 p-4 rounded-lg bg-[var(--surface)] border border-[var(--hairline)] font-mono-num text-xs leading-relaxed overflow-x-auto text-[var(--ink)]"
        >
          <code>{codeBuf.join('\n')}</code>
        </pre>,
      );
      codeBuf = [];
    };

    lines.forEach((line, i) => {
      if (line.trim().startsWith('```')) {
        if (inCode) {
          flushCode(`code-${i}`);
          inCode = false;
        } else {
          inCode = true;
        }
        return;
      }
      if (inCode) {
        codeBuf.push(line);
        return;
      }
      if (!line.trim()) {
        elements.push(<div key={`sp-${i}`} className="h-3" />);
        return;
      }
      if (line.startsWith('### ')) {
        elements.push(
          <h4
            key={`h3-${i}`}
            className="text-base font-semibold text-[var(--ink)] mt-6 mb-2"
          >
            {line.slice(4)}
          </h4>,
        );
      } else if (line.startsWith('## ')) {
        elements.push(
          <h3
            key={`h2-${i}`}
            className="text-lg font-semibold text-[var(--ink)] mt-7 mb-2.5 pb-1.5 border-b border-[var(--hairline)]"
          >
            {line.slice(3)}
          </h3>,
        );
      } else if (line.startsWith('# ')) {
        elements.push(
          <h2
            key={`h1-${i}`}
            className="text-2xl font-semibold text-[var(--ink)] mt-4 mb-4 tracking-tight"
          >
            {line.slice(2)}
          </h2>,
        );
      } else if (line.startsWith('> ')) {
        elements.push(
          <blockquote
            key={`q-${i}`}
            className="my-3 px-4 py-2.5 rounded-lg bg-[var(--surface)]/70 border border-[var(--hairline)] text-sm text-[var(--ink-muted)] leading-relaxed"
          >
            {line.slice(2)}
          </blockquote>,
        );
      } else if (/^[-*+]\s+/.test(line.trim())) {
        elements.push(
          <div
            key={`li-${i}`}
            className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink)]/90 pl-1"
          >
            <span
              aria-hidden="true"
              className="mt-2 w-1 h-1 rounded-full bg-[var(--accent)] shrink-0"
            />
            <span>{line.trim().replace(/^[-*+]\s+/, '')}</span>
          </div>,
        );
      } else {
        elements.push(
          <p
            key={`p-${i}`}
            className="text-sm leading-[1.85] text-[var(--ink)]/90"
          >
            {line}
          </p>,
        );
      }
    });

    if (inCode && codeBuf.length > 0) {
      flushCode('code-end');
    }

    return elements;
  };

  return (
    <AnimatePresence>
      {documentItem && (
        <motion.div
          key="doc-viewer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={documentItem.title}
        >
          <motion.div
            key={documentItem.id}
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.985 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="reticle-frame w-full max-w-4xl max-h-[88vh] flex flex-col bg-[var(--canvas)] text-[var(--ink)] border border-[var(--hairline-strong)] rounded-xl shadow-[0_28px_80px_rgba(0,0,0,0.55)] overflow-hidden"
          >
            <span className="reticle-corner reticle-tl" aria-hidden="true" />
            <span className="reticle-corner reticle-tr" aria-hidden="true" />
            <span className="reticle-corner reticle-bl" aria-hidden="true" />
            <span className="reticle-corner reticle-br" aria-hidden="true" />

            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--hairline)] flex items-start justify-between gap-4 shrink-0 bg-[var(--surface-elevated)]/60">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)] mb-1.5">
                  <FileText className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span className="font-mono-num uppercase">
                    {documentItem.format}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">
                    {formatBytes(documentItem.sizeBytes)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">
                    {formatDateTime(documentItem.updatedAtMs)}
                  </span>
                  {documentItem.localOnly && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[var(--accent)]">仅本地预览</span>
                    </>
                  )}
                </div>
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight truncate">
                  {documentItem.title}
                </h2>
                <p className="text-[11px] font-mono-num text-[var(--ink-muted)] truncate mt-0.5">
                  {documentItem.fileName}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {documentItem.format !== 'txt' && (
                  <div className="hidden sm:flex items-center gap-0.5 p-0.5 bg-[var(--surface)] border border-[var(--hairline)] rounded-md mr-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('formatted')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                        viewMode === 'formatted'
                          ? 'bg-[var(--surface-elevated)] text-[var(--ink)]'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      排版
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('raw')}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                        viewMode === 'raw'
                          ? 'bg-[var(--surface-elevated)] text-[var(--ink)]'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      原文
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  aria-label="复制全文"
                  className="p-2 rounded-lg border border-[var(--hairline)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-[var(--accent)]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => downloadDocumentFile(documentItem)}
                  aria-label="下载原文件"
                  className="p-2 rounded-lg border border-[var(--hairline)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="关闭文档查看器"
                  className="p-2 rounded-lg border border-[var(--hairline)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6">
              {viewMode === 'raw' || documentItem.format === 'txt' ? (
                <pre className="font-mono-num text-xs sm:text-[13px] leading-[1.85] text-[var(--ink)]/90 whitespace-pre-wrap break-words">
                  {documentItem.content}
                </pre>
              ) : documentItem.format === 'md' ? (
                <div>{renderMarkdownLines(documentItem.content)}</div>
              ) : documentItem.format === 'json' ? (
                <pre className="font-mono-num text-xs leading-[1.75] text-[var(--ink)]/90 whitespace-pre-wrap break-words p-4 rounded-lg bg-[var(--surface)] border border-[var(--hairline)]">
                  {formattedJson}
                </pre>
              ) : documentItem.format === 'csv' ? (
                <div className="overflow-x-auto border border-[var(--hairline)] rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    {csvRows.length > 0 && (
                      <>
                        <thead className="bg-[var(--surface)] border-b border-[var(--hairline)]">
                          <tr>
                            {csvRows[0].map((cell, ci) => (
                              <th
                                key={ci}
                                className="px-3.5 py-2.5 font-medium text-[var(--ink)] whitespace-nowrap"
                              >
                                {cell || `列 ${ci + 1}`}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--hairline)]">
                          {csvRows.slice(1).map((row, ri) => (
                            <tr
                              key={ri}
                              className="hover:bg-[var(--surface)]/40 transition-colors"
                            >
                              {csvRows[0].map((_, ci) => (
                                <td
                                  key={ci}
                                  className="px-3.5 py-2 text-[var(--ink)]/85 font-mono-num whitespace-nowrap"
                                >
                                  {row[ci] ?? ''}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </>
                    )}
                  </table>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    为保障安全，HTML 文档已自动提取纯文本预览。可切换右上角「原文」查看完整代码。
                  </p>
                  <pre className="text-sm leading-[1.85] text-[var(--ink)]/90 whitespace-pre-wrap break-words font-body-sans">
                    {extractSafeHtmlText(documentItem.content)}
                  </pre>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
