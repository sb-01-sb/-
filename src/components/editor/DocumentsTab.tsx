import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  FolderOpen,
  Loader2,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState, type DragEvent } from 'react';
import {
  detectDuplicateDocument,
  downloadDocumentFile,
  formatBytes,
  validateAndParseLocalFile,
  type DuplicateMatch,
  type ParsedLocalDocument,
} from '../../lib/documentImporter';
import { formatErrorMessage } from '../../lib/firebase';
import {
  LIMITS,
  SUPPORTED_DOC_FORMATS,
  type DocumentFormat,
  type SiteDocument,
} from '../../types/site';

interface DocumentsTabProps {
  documents: SiteDocument[];
  isAdmin: boolean;
  onImportDocument: (
    parsed: ParsedLocalDocument,
    overwriteId?: string,
  ) => Promise<SiteDocument>;
  onToggleVisibility: (docItem: SiteDocument) => Promise<void>;
  onDeleteDocument: (docId: string) => Promise<void>;
  onViewDocument: (docItem: SiteDocument) => void;
  onUseAsModule: (docItem: SiteDocument) => Promise<void>;
}

type QueueStatus =
  | 'validating'
  | 'duplicate'
  | 'saving'
  | 'success'
  | 'skipped'
  | 'error';

interface ImportQueueItem {
  id: string;
  fileName: string;
  sizeBytes: number;
  progress: number;
  stage: string;
  status: QueueStatus;
  errorReason?: string;
  parsed?: ParsedLocalDocument;
  duplicate?: DuplicateMatch;
  savedTitle?: string;
}

export function DocumentsTab({
  documents,
  isAdmin,
  onImportDocument,
  onToggleVisibility,
  onDeleteDocument,
  onViewDocument,
  onUseAsModule,
}: DocumentsTabProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [queue, setQueue] = useState<ImportQueueItem[]>([]);
  const [formatFilter, setFormatFilter] = useState<'all' | DocumentFormat>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyDocId, setBusyDocId] = useState<string | null>(null);

  const updateQueueItem = (
    id: string,
    patch: Partial<ImportQueueItem>,
  ) => {
    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  };

  const commitParsedDoc = async (
    queueId: string,
    parsed: ParsedLocalDocument,
    overwriteId?: string,
  ) => {
    updateQueueItem(queueId, {
      status: 'saving',
      progress: 92,
      stage: overwriteId ? '覆盖更新中…' : '写入文档库…',
    });
    try {
      const saved = await onImportDocument(parsed, overwriteId);
      updateQueueItem(queueId, {
        status: 'success',
        progress: 100,
        stage: overwriteId
          ? '已覆盖更新'
          : saved.localOnly
            ? '已导入（仅本地会话）'
            : '已导入并同步云端',
        savedTitle: saved.title,
      });
    } catch (error) {
      updateQueueItem(queueId, {
        status: 'error',
        progress: 100,
        stage: '导入失败',
        errorReason: formatErrorMessage(error),
      });
    }
  };

  const processSelectedFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    const limited = incoming.slice(0, LIMITS.docMaxBatch);
    const overflowCount = incoming.length - limited.length;

    const batchItems: ImportQueueItem[] = limited.map((file, idx) => ({
      id: `q-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      fileName: file.name || '未命名文件',
      sizeBytes: file.size,
      progress: 4,
      stage: '等待校验',
      status: 'validating',
    }));

    if (overflowCount > 0) {
      batchItems.push({
        id: `q-overflow-${Date.now()}`,
        fileName: `其余 ${overflowCount} 个文件`,
        sizeBytes: 0,
        progress: 100,
        stage: '超出单次限制',
        status: 'error',
        errorReason: `单次最多同时导入 ${LIMITS.docMaxBatch} 个文件，超出部分已忽略。`,
      });
    }

    setQueue((prev) => [...batchItems, ...prev].slice(0, 20));

    // Track docs imported inside this same batch for intra-batch duplicate detection
    const workingDocs = [...documents];

    for (let i = 0; i < limited.length; i++) {
      const file = limited[i];
      const qItem = batchItems[i];
      const result = await validateAndParseLocalFile(file, (pct, stage) => {
        updateQueueItem(qItem.id, { progress: pct, stage });
      });

      if (!result.ok) {
        updateQueueItem(qItem.id, {
          status: 'error',
          progress: 100,
          stage: '校验未通过',
          errorReason: result.reason,
        });
        continue;
      }

      const dup = detectDuplicateDocument(result.parsed, workingDocs);
      if (dup) {
        updateQueueItem(qItem.id, {
          status: 'duplicate',
          progress: 86,
          stage:
            dup.kind === 'exact'
              ? `与「${dup.existing.title}」内容完全重复`
              : `与「${dup.existing.fileName}」文件名相同`,
          parsed: result.parsed,
          duplicate: dup,
        });
        continue;
      }

      await commitParsedDoc(qItem.id, result.parsed);
      workingDocs.unshift({
        id: qItem.id,
        ...result.parsed,
        isVisible: false,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      });
    }

    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      void processSelectedFiles(e.dataTransfer.files);
    }
  };

  const summary = useMemo(() => {
    const ok = queue.filter((i) => i.status === 'success').length;
    const fail = queue.filter((i) => i.status === 'error').length;
    const skip = queue.filter((i) => i.status === 'skipped').length;
    const pending = queue.filter((i) => i.status === 'duplicate').length;
    return { ok, fail, skip, pending };
  }, [queue]);

  const filteredDocs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return documents.filter((d) => {
      if (formatFilter !== 'all' && d.format !== formatFilter) return false;
      if (!term) return true;
      return (
        d.title.toLowerCase().includes(term) ||
        d.fileName.toLowerCase().includes(term) ||
        d.excerpt.toLowerCase().includes(term)
      );
    });
  }, [documents, formatFilter, searchTerm]);

  return (
    <div className="space-y-6">
      {/* Manual File Import Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`reticle-frame p-5 rounded-xl border border-dashed transition-all text-center ${
          dragging
            ? 'border-[var(--accent)] bg-[var(--accent)]/8'
            : 'border-[var(--hairline-strong)] bg-[var(--surface-elevated)]/40 hover:border-[var(--accent)]/60'
        }`}
      >
        <span className="reticle-corner reticle-tl" aria-hidden="true" />
        <span className="reticle-corner reticle-tr" aria-hidden="true" />
        <span className="reticle-corner reticle-bl" aria-hidden="true" />
        <span className="reticle-corner reticle-br" aria-hidden="true" />

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={SUPPORTED_DOC_FORMATS.map((ext) => `.${ext}`).join(',')}
          onChange={(e) => {
            if (e.target.files?.length) {
              void processSelectedFiles(e.target.files);
            }
          }}
          className="hidden"
          aria-label="选择本地文档"
        />

        <Upload
          className="w-5 h-5 mx-auto text-[var(--accent)] mb-2.5"
          strokeWidth={1.75}
        />
        <p className="text-xs font-medium text-[var(--ink)]">
          手动选择或拖拽本地文档到此处
        </p>
        <p className="text-[11px] text-[var(--ink-muted)] mt-1 leading-relaxed">
          支持 {SUPPORTED_DOC_FORMATS.map((f) => `.${f}`).join(' / ')} · 单文件 ≤{' '}
          {formatBytes(LIMITS.docMaxBytes)} · 单次最多 {LIMITS.docMaxBatch} 个
        </p>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded-lg hover:opacity-92 active:scale-[0.98] transition-all cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          选择本地文档
        </button>

        {!isAdmin && (
          <p className="text-[11px] text-[var(--ink-muted)] mt-3">
            当前未登录站长账号，导入的文档仅在本次浏览器会话内临时可用。
          </p>
        )}
      </div>

      {/* Import Progress Queue */}
      {queue.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
            <span className="font-mono-num">
              导入记录 · 成功 {summary.ok} / 失败 {summary.fail}
              {summary.skip > 0 ? ` / 跳过 ${summary.skip}` : ''}
              {summary.pending > 0 ? ` / 待确认 ${summary.pending}` : ''}
            </span>
            <button
              type="button"
              onClick={() => setQueue([])}
              className="hover:text-[var(--ink)] cursor-pointer"
            >
              清空记录
            </button>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
            {queue.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-lg border border-[var(--hairline)] bg-[var(--surface-elevated)]/65 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {(item.status === 'validating' ||
                        item.status === 'saving') && (
                        <Loader2 className="w-3.5 h-3.5 text-[var(--accent)] animate-spin shrink-0" />
                      )}
                      {item.status === 'success' && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      )}
                      {(item.status === 'error' ||
                        item.status === 'duplicate') && (
                        <AlertCircle className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      )}
                      <p className="text-xs font-medium text-[var(--ink)] truncate">
                        {item.fileName}
                      </p>
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                      {item.stage}
                      {item.sizeBytes > 0
                        ? ` · ${formatBytes(item.sizeBytes)}`
                        : ''}
                    </p>
                  </div>
                  <span className="font-mono-num text-[11px] text-[var(--ink-muted)] shrink-0">
                    {item.progress}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="h-[2px] w-full bg-[var(--surface)] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      item.status === 'error'
                        ? 'bg-red-500/80'
                        : item.status === 'skipped'
                          ? 'bg-[var(--ink-muted)]/50'
                          : 'bg-[var(--accent)]'
                    }`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>

                {/* Failure Reason */}
                {item.status === 'error' && item.errorReason && (
                  <p className="text-[11px] text-red-500 dark:text-red-400 leading-relaxed">
                    原因：{item.errorReason}
                  </p>
                )}

                {/* Duplicate Conflict Actions */}
                {item.status === 'duplicate' && item.parsed && item.duplicate && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        void commitParsedDoc(
                          item.id,
                          item.parsed!,
                          item.duplicate!.existing.id,
                        )
                      }
                      className="px-2.5 py-1 text-[11px] font-medium bg-[var(--accent)] text-[var(--accent-ink)] rounded cursor-pointer"
                    >
                      覆盖更新
                    </button>
                    <button
                      type="button"
                      onClick={() => void commitParsedDoc(item.id, item.parsed!)}
                      className="px-2.5 py-1 text-[11px] font-medium border border-[var(--hairline-strong)] text-[var(--ink)] rounded hover:border-[var(--accent)] cursor-pointer"
                    >
                      仍作为新文档
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateQueueItem(item.id, {
                          status: 'skipped',
                          progress: 100,
                          stage: '已跳过重复文档',
                        })
                      }
                      className="px-2 py-1 text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      跳过
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Existing Document Management List */}
      <div className="space-y-3 pt-4 border-t border-[var(--hairline)]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-[var(--ink)]">
            文档库（{documents.length}）
          </h3>
          <div className="relative w-36">
            <Search className="w-3 h-3 text-[var(--ink-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="检索标题…"
              className="w-full pl-7 pr-2.5 py-1.5 text-[11px] bg-[var(--surface-elevated)] border border-[var(--hairline)] rounded-md text-[var(--ink)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        {/* Format Segmented Filter */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--surface)] rounded-lg">
          {(['all', ...SUPPORTED_DOC_FORMATS] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormatFilter(fmt)}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer uppercase ${
                formatFilter === fmt
                  ? 'bg-[var(--surface-elevated)] text-[var(--ink)] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {fmt === 'all' ? '全部' : fmt}
            </button>
          ))}
        </div>

        {filteredDocs.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--ink-muted)]">
            {documents.length === 0
              ? '尚未导入任何文档，选择上方按钮即可开始。'
              : '未找到匹配的文档。'}
          </div>
        ) : (
          <div className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)]">
            {filteredDocs.map((docItem) => (
              <div key={docItem.id} className="py-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onViewDocument(docItem)}
                    className="min-w-0 flex-1 text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      <p className="text-xs font-medium text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors truncate">
                        {docItem.title}
                      </p>
                    </div>
                    <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
                      <span className="font-mono-num uppercase">
                        {docItem.format}
                      </span>{' '}
                      · <span className="font-mono-num">{formatBytes(docItem.sizeBytes)}</span> ·{' '}
                      {docItem.localOnly
                        ? '本地临时'
                        : docItem.isVisible
                          ? '公开展示'
                          : '仅站长可见'}
                    </p>
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={busyDocId === docItem.id}
                      onClick={() => onViewDocument(docItem)}
                      aria-label="查看文档"
                      className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyDocId === docItem.id}
                      onClick={() => downloadDocumentFile(docItem)}
                      aria-label="下载文档"
                      className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={
                        (!isAdmin && !docItem.localOnly) ||
                        busyDocId === docItem.id
                      }
                      onClick={async () => {
                        setBusyDocId(docItem.id);
                        try {
                          await onToggleVisibility(docItem);
                        } finally {
                          setBusyDocId(null);
                        }
                      }}
                      aria-label={
                        docItem.isVisible ? '设为仅站长可见' : '公开展示在首页'
                      }
                      className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-40 cursor-pointer"
                    >
                      {docItem.isVisible ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {confirmDeleteId === docItem.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          setBusyDocId(docItem.id);
                          try {
                            await onDeleteDocument(docItem.id);
                            setConfirmDeleteId(null);
                          } finally {
                            setBusyDocId(null);
                          }
                        }}
                        className="px-2 py-1 text-[11px] font-medium text-[var(--accent)] cursor-pointer"
                      >
                        确认
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={
                          (!isAdmin && !docItem.localOnly) ||
                          busyDocId === docItem.id
                        }
                        onClick={() => setConfirmDeleteId(docItem.id)}
                        aria-label="删除文档"
                        className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--accent)] disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    disabled={busyDocId === docItem.id}
                    onClick={async () => {
                      setBusyDocId(docItem.id);
                      try {
                        await onUseAsModule(docItem);
                      } finally {
                        setBusyDocId(null);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline cursor-pointer disabled:opacity-40"
                  >
                    <FilePlus2 className="w-3 h-3" />
                    引用为页面笔记模块
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
