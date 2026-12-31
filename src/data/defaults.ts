import type {
  AmbientTrackId,
  PageModule,
  SiteConfig,
  WorkItem,
} from '../types/site';

export const ADMIN_EMAIL = 'lewislewadna10238@gmail.com';

export const GENERATED_IMAGES = {
  heroPortrait: '/src/assets/images/hero_studio_portrait_1798682740954.jpg',
  spatialPavilion: '/src/assets/images/work_spatial_pavilion_1798682740897.jpg',
  lightInstallation: '/src/assets/images/work_light_installation_1798682740221.jpg',
  editorialBook: '/src/assets/images/work_editorial_book_1798682740759.jpg',
  kineticObject: '/src/assets/images/work_kinetic_object_1798682741256.jpg',
} as const;

export const BACKGROUND_PRESETS = [
  { label: '无背景图', url: '' },
  { label: '架构光影', url: GENERATED_IMAGES.spatialPavilion },
  { label: '暗调光束', url: GENERATED_IMAGES.lightInstallation },
  { label: '几何纸面', url: GENERATED_IMAGES.editorialBook },
  { label: '金属器物', url: GENERATED_IMAGES.kineticObject },
] as const;

export const COLOR_PRESETS_LIGHT = [
  { label: '纸本终端', value: '#F4F7FA' },
  { label: '极光纯白', value: '#F9FBFD' },
  { label: '冷雾浅灰', value: '#EBF0F5' },
  { label: '钛银文档', value: '#E6EBF1' },
  { label: '青岚薄荷', value: '#ECF4F1' },
] as const;

export const COLOR_PRESETS_DARK = [
  { label: '碳灰 IDE', value: '#0A0E14' },
  { label: '深空终端', value: '#080B10' },
  { label: '石墨代码', value: '#0D1117' },
  { label: '午夜钢蓝', value: '#0D1321' },
  { label: '冷杉暗调', value: '#091312' },
] as const;

export const ACCENT_PRESETS = [
  { label: '终端翠绿', value: '#34D399' },
  { label: '编译钴蓝', value: '#60A5FA' },
  { label: '冰川青色', value: '#22D3EE' },
  { label: '琥珀语法', value: '#F59E0B' },
  { label: '紫晶函数', value: '#A78BFA' },
] as const;

export const AMBIENT_TRACKS: {
  id: AmbientTrackId;
  title: string;
  artist: string;
  description: string;
}[] = [
  {
    id: 'rainy_vinyl',
    title: '雨夜编译',
    artist: 'Lo-Fi Focus Track',
    description: '舒缓的低通和弦铺底，适合深夜写代码',
  },
  {
    id: 'quiet_tide',
    title: '静谧潮汐',
    artist: 'Deep Work Ambient',
    description: '缓慢呼吸的氛围泛音，保持专注心流',
  },
  {
    id: 'morning_mist',
    title: '晨雾键盘',
    artist: 'Studio Minimal Piano',
    description: '清透轻柔的五声音阶电钢琴泛音',
  },
];

export const TECH_STACK_GROUPS = [
  {
    group: '前端与交互',
    items: ['TypeScript', 'React 19', 'Next.js', 'Tailwind CSS', 'Vite', 'Framer Motion'],
  },
  {
    group: '后端与数据',
    items: ['Go', 'Node.js', 'Rust', 'PostgreSQL', 'Redis', 'Firestore'],
  },
  {
    group: '云原生与工程',
    items: ['Docker', 'Kubernetes', 'GitHub Actions', 'Nginx', 'Linux', 'Playwright'],
  },
  {
    group: '架构与效能',
    items: ['WebAssembly', 'Web Audio', 'Observability', 'RBAC', 'Design System'],
  },
] as const;

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  brandName: 'chenyu.dev',
  themeMode: 'dark',
  backgroundColor: '#0A0E14',
  backgroundImageUrl: '',
  backgroundOverlayOpacity: 0.82,
  backgroundBlur: false,
  backgroundParallax: true,
  accentColor: '#34D399',
  fontStyle: 'sans',
  musicEnabled: true,
  musicSource: 'ambient',
  ambientTrackId: 'rainy_vinyl',
  musicUrl: '',
  musicTitle: '雨夜编译',
  musicArtist: 'Lo-Fi Focus Track',
  musicDefaultVolume: 0.38,
  heroKicker: '全栈工程 · 系统架构 · 开源作者',
  heroTitle: '用清晰的代码构筑可靠的数字产品',
  heroSubtitle:
    '我是陈屿，常驻杭州的全栈工程师。长期深耕 TypeScript、Go 与高性能 Web 应用，关注简洁架构、可维护的工程体系与克制流畅的交互体验。',
  heroLocation: '杭州 · UTC+8',
  heroCtaLabel: '浏览项目作品',
  heroImageUrl: GENERATED_IMAGES.heroPortrait,
  metrics: [
    { value: '08+', label: '年全栈与系统开发经验' },
    { value: '36', label: '已开源与上线工程项目' },
    { value: '4.2k+', label: 'GitHub Stars 累计获得' },
    { value: '64', label: '技术博客与架构复盘笔记' },
  ],
  marqueeItems: [
    'TypeScript',
    'React',
    'Go',
    'Rust',
    'PostgreSQL',
    'Docker',
    'WebAssembly',
    'Open Source',
  ],
  aboutKicker: '关于与技术栈',
  aboutTitle: '追求可预测的复杂性管理，让每一行代码都经得起时间检验',
  aboutParagraphs: [
    '从浏览器渲染管线到后端存储引擎，我喜欢端到端理解问题，在性能、可读性与交付效率之间做出清醒的权衡。',
    '业余时间我持续维护开源工具与组件库，也会把踩坑经验、系统设计与底层原理整理为 Markdown 学习笔记归档在这里，欢迎翻阅与交流。',
  ],
  contactEmail: 'dev@chenyu.dev',
  footerCopyright: '© 2026 chenyu.dev · 所有内容与配置均可通过可视化编辑器自由更新',
  sectionOrder: ['hero', 'metrics', 'works', 'about', 'modules', 'guestbook'],
  visibleSections: ['hero', 'metrics', 'works', 'about', 'modules', 'guestbook'],
  guestbookTitle: '联系与留言交流',
  guestbookSubtitle: '无论是技术探讨、开源协作还是项目咨询，欢迎直接留言或通过邮箱联系我。',
};

export const DEFAULT_WORKS: WorkItem[] = [
  {
    id: 'work-pulsegrid-platform',
    title: 'PulseGrid 配置与灰度发布台',
    subtitle: 'Go · React · PostgreSQL · 毫秒级配置热更新',
    category: '系统架构',
    year: '2026',
    client: '开源项目',
    description:
      '面向中小团队的轻量级分布式配置中心与特性开关平台。支持版本回滚、多环境隔离、基于百分比的灰度放量及完整的变更审计日志，单节点可稳定支撑每秒数万次订阅拉取。',
    imageUrl: GENERATED_IMAGES.spatialPavilion,
    linkUrl: '',
    layout: 'featured',
    sortOrder: 0,
    isVisible: true,
  },
  {
    id: 'work-prism-ui-kit',
    title: 'PrismUI 无障碍组件系统',
    subtitle: 'TypeScript · Tailwind CSS · ARIA 键盘规范',
    category: '开源工具',
    year: '2025',
    client: 'MIT License',
    description:
      '一套注重语义化与可访问性的 React 基础组件库。内置完备的焦点管理、暗色光学对比度 Token 与零运行时样式体积优化，累计被 120+ 个内部与社区项目引用。',
    imageUrl: GENERATED_IMAGES.lightInstallation,
    linkUrl: '',
    layout: 'standard',
    sortOrder: 1,
    isVisible: true,
  },
  {
    id: 'work-notegraph-engine',
    title: 'NoteGraph 本地知识库引擎',
    subtitle: 'Rust · WebAssembly · 全文检索与双链图谱',
    category: '全栈应用',
    year: '2025',
    client: '独立开发',
    description:
      '利用 Rust 编译为 WebAssembly 在浏览器端实现极速 Markdown 解析与倒排索引检索，支持十万级字数瞬时过滤、双向引用与离线加密同步，兼顾隐私与流畅手感。',
    imageUrl: GENERATED_IMAGES.editorialBook,
    linkUrl: '',
    layout: 'standard',
    sortOrder: 2,
    isVisible: true,
  },
  {
    id: 'work-tracelens-profiler',
    title: 'TraceLens 渲染性能剖析器',
    subtitle: 'TypeScript · Chrome DevTools 扩展 · 帧率诊断',
    category: '交互实验',
    year: '2024',
    client: '开发者工具',
    description:
      '轻量级前端运行时分析扩展，可自动捕获长任务、不必要的重渲染链路与内存波动趋势，并以清晰的时间线火焰图帮助开发者迅速定位交互卡顿根因。',
    imageUrl: GENERATED_IMAGES.kineticObject,
    linkUrl: '',
    layout: 'standard',
    sortOrder: 3,
    isVisible: true,
  },
];

export const DEFAULT_MODULES: PageModule[] = [
  {
    id: 'module-engineering-principle',
    type: 'quote',
    kicker: '工程信条',
    title: '“先让它正确，再让它清晰，最后在真正需要的地方让它足够快。”',
    body: '这个个人站本身也是一个持续演进的工程实验——支持无代码可视化编辑、背景音乐合成、本地文档导入校验与云端持久化同步。',
    imageUrl: '',
    entries: [],
    sortOrder: 0,
    isVisible: true,
  },
  {
    id: 'module-career-timeline',
    type: 'timeline',
    kicker: '职业轨迹',
    title: '开发经历与里程碑',
    body: '专注于从架构设计到界面落地的完整工程闭环。',
    imageUrl: '',
    entries: [
      {
        label: '2024–至今',
        detail: '独立全栈开发者与技术顾问，聚焦效率工具、Web 应用架构与设计系统',
        url: '',
      },
      {
        label: '2021–2024',
        detail: '高级前端 / 全栈工程师，主导低代码工作台与多端组件体系重构',
        url: '',
      },
      {
        label: '2018–2021',
        detail: '服务端与前端开发工程师，负责核心 API 性能优化与容器化部署体系',
        url: '',
      },
    ],
    sortOrder: 1,
    isVisible: true,
  },
  {
    id: 'module-tech-notes',
    type: 'links',
    kicker: '博客与学习笔记',
    title: '近期技术文章',
    body: '记录工程实践中的原理拆解、性能排查与踩坑复盘。更多 Markdown 笔记可通过「导入文档」直接归档。',
    imageUrl: '',
    entries: [
      {
        label: 'React 并发渲染与调度机制浅析',
        detail: '拆解 Fiber 时间切片、Transition 优先级与实际交互优化场景',
        url: '',
      },
      {
        label: 'PostgreSQL 索引与慢查询排查实录',
        detail: '从 EXPLAIN ANALYZE 出发定位复合索引失效与回表开销',
        url: '',
      },
      {
        label: '用 Web Audio API 编写低延迟氛围音频引擎',
        detail: '无外部依赖的波形合成、低通滤波与平滑音量包络设计',
        url: '',
      },
    ],
    sortOrder: 2,
    isVisible: true,
  },
];

export const DEFAULT_SECTION_TITLES: Record<string, string> = {
  works: '项目',
  about: '技术栈',
  modules: '笔记',
  guestbook: '联系',
};
