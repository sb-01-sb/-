import {
  LIMITS,
  SUPPORTED_DOC_FORMATS,
  type DocumentFormat,
  type SiteDocument,
} from '../types/site';

export interface ParsedLocalDocument {
  title: string;
  fileName: string;
  format: DocumentFormat;
  sizeBytes: number;
  content: string;
  excerpt: string;
  contentHash: string;
}

export type DuplicateMatch =
  | { kind: 'exact'; existing: SiteDocument }
  | { kind: 'name'; existing: SiteDocument }
  | null;

export interface ImportValidationResult {
  ok: true;
  parsed: ParsedLocalDocument;
}

export interface ImportValidationFailure {
  ok: false;
  reason: string;
  code: 'format' | 'size' | 'empty' | 'encoding' | 'corrupted' | 'read';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function getExtension(fileName: string): string {
  const parts = fileName.trim().toLowerCase().split('.');
  return parts.length > 1 ? parts.pop() || '' : '';
}

function stripExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx > 0 ? fileName.slice(0, idx) : fileName;
}

function hasBinaryControlChars(text: string): boolean {
  if (text.includes('\u0000')) return true;
  let badCount = 0;
  const sampleLen = Math.min(text.length, 4000);
  for (let i = 0; i < sampleLen; i++) {
    const code = text.charCodeAt(i);
    // Allow tab (9), LF (10), CR (13), and printable characters
    if (code < 32 && code !== 9 && code !== 10 && code !== 13) {
      badCount += 1;
    }
  }
  return sampleLen > 0 && badCount / sampleLen > 0.02;
}

function extractTitle(
  fileName: string,
  format: DocumentFormat,
  content: string,
): string {
  const fallback = stripExtension(fileName).trim() || fileName;
  if (format === 'md') {
    const headingMatch = content.match(/^#\s+(.+)$/m);
    if (headingMatch?.[1]) {
      return headingMatch[1].trim().slice(0, LIMITS.docTitle);
    }
  }
  if (format === 'json') {
    try {
      const obj = JSON.parse(content) as Record<string, unknown>;
      if (obj && typeof obj === 'object' && typeof obj.title === 'string') {
        const t = obj.title.trim();
        if (t) return t.slice(0, LIMITS.docTitle);
      }
    } catch {
      // handled earlier
    }
  }
  if (format === 'html') {
    const titleMatch = content.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (titleMatch?.[1]) {
      const t = titleMatch[1].trim();
      if (t) return t.slice(0, LIMITS.docTitle);
    }
  }
  return fallback.slice(0, LIMITS.docTitle);
}

function extractPlainExcerpt(format: DocumentFormat, content: string): string {
  let plain = content;
  if (format === 'html') {
    plain = content
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ');
  } else if (format === 'md') {
    plain = content
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/^#+\s*/gm, '')
      .replace(/[*_`~>[\]()!]/g, '');
  }
  return plain
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LIMITS.docExcerpt);
}

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (window.crypto?.subtle) {
    const hashBuf = await window.crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic 64-hex fallback only if SubtleCrypto is unavailable
  const bytes = new Uint8Array(buffer);
  const state = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  for (let i = 0; i < bytes.length; i++) {
    const idx = i & 7;
    state[idx] = Math.imul(state[idx] ^ bytes[i], 0x01000193) >>> 0;
  }
  return Array.from(state)
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

export async function validateAndParseLocalFile(
  file: File,
  onProgress?: (percent: number, stage: string) => void,
): Promise<ImportValidationResult | ImportValidationFailure> {
  onProgress?.(12, '校验文件格式与大小');

  const safeName = (file.name || '').trim().slice(0, LIMITS.docFileName);
  const ext = getExtension(safeName);
  if (!SUPPORTED_DOC_FORMATS.includes(ext as DocumentFormat)) {
    return {
      ok: false,
      code: 'format',
      reason: `不支持 .${ext || '未知'} 格式，仅支持 ${SUPPORTED_DOC_FORMATS.map((f) => `.${f}`).join('、')}`,
    };
  }
  const format = ext as DocumentFormat;

  if (file.size === 0) {
    return {
      ok: false,
      code: 'empty',
      reason: '文件内容为空（0 B），无法导入。',
    };
  }

  if (file.size > LIMITS.docMaxBytes) {
    return {
      ok: false,
      code: 'size',
      reason: `文件大小超过上限 ${formatBytes(LIMITS.docMaxBytes)}（当前 ${formatBytes(file.size)}）。`,
    };
  }

  onProgress?.(40, '读取文件内容');
  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    return {
      ok: false,
      code: 'read',
      reason: '无法读取本地文件，请检查文件是否被占用或已损坏。',
    };
  }

  onProgress?.(62, '检测编码与完整性');
  let text: string;
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    text = decoder.decode(buffer);
  } catch {
    return {
      ok: false,
      code: 'encoding',
      reason: '文件不是有效的 UTF-8 文本编码，可能为二进制或已损坏文件。',
    };
  }

  if (hasBinaryControlChars(text)) {
    return {
      ok: false,
      code: 'corrupted',
      reason: '检测到异常二进制控制字符，请确认上传的是纯文本文档。',
    };
  }

  if (!text.trim()) {
    return {
      ok: false,
      code: 'empty',
      reason: '文档仅包含空白字符，没有可导入的有效内容。',
    };
  }

  if (text.length > LIMITS.docContent) {
    return {
      ok: false,
      code: 'size',
      reason: `文档字符数超过 ${LIMITS.docContent.toLocaleString()} 上限。`,
    };
  }

  if (format === 'json') {
    try {
      JSON.parse(text);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '语法无效';
      return {
        ok: false,
        code: 'corrupted',
        reason: `JSON 解析失败：${msg}`,
      };
    }
  }

  onProgress?.(82, '生成内容指纹查重');
  const contentHash = await computeSha256Hex(buffer);

  return {
    ok: true,
    parsed: {
      title: extractTitle(safeName, format, text),
      fileName: safeName,
      format,
      sizeBytes: file.size,
      content: text,
      excerpt: extractPlainExcerpt(format, text),
      contentHash,
    },
  };
}

export function detectDuplicateDocument(
  parsed: ParsedLocalDocument,
  existingDocs: SiteDocument[],
): DuplicateMatch {
  const exact = existingDocs.find((d) => d.contentHash === parsed.contentHash);
  if (exact) return { kind: 'exact', existing: exact };

  const normalizedName = parsed.fileName.trim().toLowerCase();
  const sameName = existingDocs.find(
    (d) => d.fileName.trim().toLowerCase() === normalizedName,
  );
  if (sameName) return { kind: 'name', existing: sameName };

  return null;
}

export function downloadDocumentFile(docItem: SiteDocument): void {
  const mimeMap: Record<DocumentFormat, string> = {
    md: 'text/markdown;charset=utf-8',
    txt: 'text/plain;charset=utf-8',
    json: 'application/json;charset=utf-8',
    csv: 'text/csv;charset=utf-8',
    html: 'text/plain;charset=utf-8',
  };
  const blob = new Blob([docItem.content], { type: mimeMap[docItem.format] });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = docItem.fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
