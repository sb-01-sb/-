import { AnimatePresence, motion } from 'framer-motion';
import { Code2, Image as ImageIcon, Terminal } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { TECH_STACK_GROUPS } from '../data/defaults';
import type { SiteConfig, WorkItem } from '../types/site';
import { SafeImage } from './SafeImage';

interface DeveloperHeroPanelProps {
  config: SiteConfig;
  works: WorkItem[];
  onNavigate: (sectionId: string) => void;
}

type PanelTab = 'terminal' | 'code' | 'portrait';

interface TermLine {
  id: string;
  kind: 'cmd' | 'out' | 'accent';
  text: string;
}

const QUICK_COMMANDS = ['whoami', 'stack', 'projects', 'contact'] as const;

export function DeveloperHeroPanel({
  config,
  works,
  onNavigate,
}: DeveloperHeroPanelProps) {
  const [tab, setTab] = useState<PanelTab>('terminal');
  const [input, setInput] = useState('');
  const [lines, setLines] = useState<TermLine[]>([
    { id: 'init-1', kind: 'cmd', text: 'whoami' },
    {
      id: 'init-2',
      kind: 'out',
      text: `${config.brandName} — ${config.heroKicker}`,
    },
    { id: 'init-3', kind: 'cmd', text: 'cat location.txt' },
    {
      id: 'init-4',
      kind: 'accent',
      text: `${config.heroLocation || 'Hangzhou, CN'} · open to collaborate`,
    },
    {
      id: 'init-5',
      kind: 'out',
      text: '输入 help 查看可用指令，或点击下方快捷命令。',
    },
  ]);
  const outputRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [lines, tab]);

  const runCommand = (rawCmd: string) => {
    const cmd = rawCmd.trim();
    if (!cmd) return;
    const lower = cmd.toLowerCase();
    const idBase = `${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

    if (lower === 'clear' || lower === 'cls') {
      setLines([]);
      setInput('');
      return;
    }

    const nextEntries: TermLine[] = [
      { id: `${idBase}-c`, kind: 'cmd', text: cmd },
    ];

    if (lower === 'help') {
      nextEntries.push({
        id: `${idBase}-o`,
        kind: 'out',
        text: 'whoami   显示开发者简介\nstack    查看核心技术栈\nprojects 列出精选项目并跳转\nnotes    跳转至博客与归档文档\ncontact  显示联系方式与留言入口\nclear    清空终端输出',
      });
    } else if (lower === 'whoami') {
      nextEntries.push({
        id: `${idBase}-o`,
        kind: 'out',
        text: `${config.brandName} · ${config.heroKicker}\n${config.heroSubtitle.slice(0, 72)}…`,
      });
    } else if (lower === 'stack') {
      const summary = TECH_STACK_GROUPS.map(
        (g) => `${g.group}: ${g.items.slice(0, 4).join(', ')}`,
      ).join('\n');
      nextEntries.push({ id: `${idBase}-o`, kind: 'out', text: summary });
    } else if (lower === 'projects' || lower === 'ls') {
      const list = works
        .filter((w) => w.isVisible)
        .slice(0, 4)
        .map((w, i) => `0${i + 1}  ${w.title} (${w.year})`)
        .join('\n');
      nextEntries.push({
        id: `${idBase}-o`,
        kind: 'accent',
        text: list || '暂无已公开项目',
      });
      onNavigate('works');
    } else if (lower === 'notes' || lower === 'docs') {
      nextEntries.push({
        id: `${idBase}-o`,
        kind: 'accent',
        text: '已跳转至博客笔记与文档归档区块。',
      });
      onNavigate('modules');
    } else if (lower === 'contact') {
      nextEntries.push({
        id: `${idBase}-o`,
        kind: 'accent',
        text: `email: ${config.contactEmail || '未设置'}\n正在定位到留言交流区…`,
      });
      onNavigate('guestbook');
    } else {
      nextEntries.push({
        id: `${idBase}-o`,
        kind: 'out',
        text: `command not found: ${cmd}（输入 help 查看可用指令）`,
      });
    }

    setLines((prev) => [...prev, ...nextEntries].slice(-24));
    setInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runCommand(input);
  };

  return (
    <div className="reticle-frame flex flex-col h-full min-h-[420px] lg:min-h-[480px] rounded-xl border border-[var(--hairline-strong)] bg-[var(--surface)]/85 backdrop-blur-md shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)] overflow-hidden">
      <span className="reticle-corner reticle-tl" aria-hidden="true" />
      <span className="reticle-corner reticle-tr" aria-hidden="true" />
      <span className="reticle-corner reticle-bl" aria-hidden="true" />
      <span className="reticle-corner reticle-br" aria-hidden="true" />

      {/* IDE / Terminal Window Chrome */}
      <div className="px-4 py-2.5 border-b border-[var(--hairline)] bg-[var(--surface-elevated)]/90 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--hairline-strong)]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--hairline-strong)]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--hairline-strong)]" />
        </div>

        <div className="flex items-center gap-1">
          {(
            [
              { id: 'terminal', label: 'terminal', icon: Terminal },
              { id: 'code', label: 'profile.ts', icon: Code2 },
              { id: 'portrait', label: 'avatar', icon: ImageIcon },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-mono-num transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--canvas)] text-[var(--accent)] border border-[var(--hairline)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] border border-transparent'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 flex flex-col min-h-0 relative bg-[var(--canvas)]/65">
        <AnimatePresence mode="wait">
          {tab === 'terminal' && (
            <motion.div
              key="tab-terminal"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="flex-1 flex flex-col justify-between p-5 font-mono-num text-xs leading-relaxed min-h-0"
            >
              <div
                ref={outputRef}
                className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[300px]"
              >
                {lines.map((line) => (
                  <div key={line.id} className="whitespace-pre-wrap break-words">
                    {line.kind === 'cmd' ? (
                      <div className="flex items-start gap-2">
                        <span className="text-[var(--accent)] select-none shrink-0">
                          $
                        </span>
                        <span className="text-[var(--ink)]">{line.text}</span>
                      </div>
                    ) : (
                      <p
                        className={`pl-4 ${
                          line.kind === 'accent'
                            ? 'text-[var(--syntax-str)]'
                            : 'text-[var(--ink-muted)]'
                        }`}
                      >
                        {line.text}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-4 mt-4 border-t border-[var(--hairline)] space-y-3 shrink-0">
                <form
                  onSubmit={handleSubmit}
                  className="flex items-center gap-2"
                >
                  <span className="text-[var(--accent)] select-none shrink-0">
                    $
                  </span>
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="输入 help、stack、projects…"
                    aria-label="终端命令行输入"
                    className="flex-1 bg-transparent text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)]/60 focus:outline-none min-w-0"
                  />
                  {!input && <span className="terminal-cursor" aria-hidden="true" />}
                </form>

                <div className="flex flex-wrap items-center gap-2">
                  {QUICK_COMMANDS.map((cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() => runCommand(cmd)}
                      className="px-2 py-1 text-[11px] font-mono-num rounded border border-[var(--hairline)] text-[var(--ink-muted)] hover:text-[var(--accent)] hover:border-[var(--accent)]/60 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {tab === 'code' && (
            <motion.div
              key="tab-code"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="flex-1 overflow-auto p-5 font-mono-num text-[12px] leading-[1.85]"
            >
              <pre className="text-[var(--ink)] whitespace-pre-wrap break-words">
                <span className="text-[var(--syntax-comment)]">{'/* 开发者档案 · 随编辑器内容实时更新 */'}</span>
                {'\n'}
                <span className="text-[var(--syntax-key)]">export const</span>{' '}
                <span>developer</span> = {'{\n'}
                {'  '}
                <span className="text-[var(--ink-muted)]">handle</span>:{' '}
                <span className="text-[var(--syntax-str)]">
                  &quot;{config.brandName}&quot;
                </span>
                ,{'\n'}
                {'  '}
                <span className="text-[var(--ink-muted)]">location</span>:{' '}
                <span className="text-[var(--syntax-str)]">
                  &quot;{config.heroLocation || 'Hangzhou'}&quot;
                </span>
                ,{'\n'}
                {'  '}
                <span className="text-[var(--ink-muted)]">focus</span>:{' '}
                <span className="text-[var(--syntax-str)]">
                  &quot;{config.heroKicker}&quot;
                </span>
                ,{'\n'}
                {'  '}
                <span className="text-[var(--ink-muted)]">coreStack</span>: [
                <span className="text-[var(--syntax-str)]">&quot;TypeScript&quot;</span>,{' '}
                <span className="text-[var(--syntax-str)]">&quot;React&quot;</span>,{' '}
                <span className="text-[var(--syntax-str)]">&quot;Go&quot;</span>,{' '}
                <span className="text-[var(--syntax-str)]">&quot;Rust&quot;</span>
                ],{'\n'}
                {'  '}
                <span className="text-[var(--ink-muted)]">projects</span>:{' '}
                <span className="text-[var(--syntax-num)]">
                  {works.filter((w) => w.isVisible).length}
                </span>
                ,{'\n'}
                {'  '}
                <span className="text-[var(--ink-muted)]">email</span>:{' '}
                <span className="text-[var(--syntax-str)]">
                  &quot;{config.contactEmail}&quot;
                </span>
                ,{'\n'}
                {'  '}
                <span className="text-[var(--ink-muted)]">openToWork</span>:{' '}
                <span className="text-[var(--syntax-key)]">true</span>
                ,{'\n'}
                {'}'} <span className="text-[var(--syntax-key)]">as const</span>;
              </pre>
            </motion.div>
          )}

          {tab === 'portrait' && (
            <motion.div
              key="tab-portrait"
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="flex-1 relative min-h-[340px]"
            >
              <SafeImage
                src={config.heroImageUrl}
                alt={config.brandName}
                fallbackLabel={config.brandName}
                loading="eager"
                className="w-full h-full object-cover object-top"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent pointer-events-none"
              />
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between text-[11px] font-mono-num text-white/85 pointer-events-none">
                <span>{config.brandName}</span>
                <span>{config.heroLocation}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
