"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import styles from "./ProductSection.module.css";
import { useI18n } from "@/components/LanguageProvider";
import type { Locale } from "@/lib/i18n";

type T3 = Record<Locale, string>;

interface ProductItem {
  key: string;
  index: string;
  name: T3;
  description: T3;
  tags: T3[];
  link?: string;
  terminalTitle: string;
  backTitle: string;
  backCode: string;
  middleTitle: string;
  middleCode: string;
  output: T3;
}

const PRODUCTS: ProductItem[] = [
  {
    key: "decomposer",
    index: "01",
    name: {
      zh: "视频拆解 Skill",
      hk: "影片拆解 Skill",
      en: "Video Decomposer Skill",
    },
    description: {
      zh: "从视频、音频或逐字稿中建立证据包，再完成结构、内容、表达和创作策略拆解。",
      hk: "由影片、音訊或者逐字稿建立證據包，再完成結構、內容、表達同創作策略拆解。",
      en: "Build an evidence pack from video, audio or transcript, then break down structure, content, delivery and strategy.",
    },
    tags: [
      { zh: "整体定位", hk: "整體定位", en: "Positioning" },
      { zh: "爆款结构", hk: "爆款結構", en: "Viral structure" },
      { zh: "内容与表达", hk: "內容同表達", en: "Content & delivery" },
      { zh: "视听语言", hk: "視聽語言", en: "Audiovisual language" },
      { zh: "创作策略", hk: "創作策略", en: "Creation strategy" },
    ],
    link: "https://github.com/Vvv1940905115/skill-update",
    terminalTitle: "ll-video-decomposer",
    backTitle: "workflow.json",
    backCode: "evidence → analysis → report",
    middleTitle: "skill.config",
    middleCode: "mode: structured-output",
    output: {
      zh: [
        "$ ll-video-decomposer ./sample.mp4",
        "",
        "[01] 正在读取逐字稿与关键帧...",
        "✓ 视频证据包已建立",
        "",
        "[02] 整体定位与受众判断",
        "[03] 爆款结构与节奏拆解",
        "[04] 内容表达与信息密度",
        "[05] 视听语言与镜头证据",
        "[06] 可迁移的创作策略",
        "",
        "✓ 五层拆解报告已生成",
      ].join("\n"),
      hk: [
        "$ ll-video-decomposer ./sample.mp4",
        "",
        "[01] 而家讀緊逐字稿同關鍵幀...",
        "✓ 影片證據包已建立",
        "",
        "[02] 整體定位同受眾判斷",
        "[03] 爆款結構同節奏拆解",
        "[04] 內容表達同資訊密度",
        "[05] 視聽語言同鏡頭證據",
        "[06] 可遷移嘅創作策略",
        "",
        "✓ 五層拆解報告已生成",
      ].join("\n"),
      en: [
        "$ ll-video-decomposer ./sample.mp4",
        "",
        "[01] Reading transcript and keyframes...",
        "✓ Video evidence pack created",
        "",
        "[02] Positioning and audience",
        "[03] Viral structure and pacing",
        "[04] Content delivery and density",
        "[05] Audiovisual language and shots",
        "[06] Transferable strategies",
        "",
        "✓ Five-layer breakdown report generated",
      ].join("\n"),
    },
  },
  {
    key: "humanizer",
    index: "02",
    name: {
      zh: "去AI 味 Skill",
      hk: "去 AI 味 Skill",
      en: "AI-tone Humanizer Skill",
    },
    description: {
      zh: "保留原本观点和信息，减少说教感、替读者下结论和过度总结等 AI 写作痕迹。",
      hk: "保留原本觀點同資訊，減少說教感、替讀者落結論同過度總結等 AI 寫作痕跡。",
      en: "Keeps your original ideas and info while removing AI writing tells like preaching, concluding for the reader and over-summarizing.",
    },
    tags: [
      { zh: "检查说教感", hk: "檢查說教感", en: "Preaching check" },
      { zh: "减少替读者发言", hk: "減少替讀者發言", en: "Less speaking for readers" },
      { zh: "删除过度总结", hk: "刪走過度總結", en: "Cut over-summarizing" },
      { zh: "保留个人表达", hk: "保留個人表達", en: "Keep personal voice" },
    ],
    link: "https://github.com/Vvv1940905115/my-gzh",
    terminalTitle: "ll-humanizer-zh",
    backTitle: "rewrite-rules.md",
    backCode: "keep meaning → remove AI tone",
    middleTitle: "humanizer.config",
    middleCode: "voice: natural-chinese",
    output: {
      zh: [
        "$ ll-humanizer-zh ./draft.md",
        "",
        "[01] 扫描说教感与权威姿态...",
        "[02] 检查替读者发言...",
        "[03] 标记过度总结与空泛连接...",
        "",
        "发现 3 处 AI 写作痕迹",
        "保留原观点与信息结构",
        "正在改写...",
        "",
        "✓ 更自然的中文版本已生成",
      ].join("\n"),
      hk: [
        "$ ll-humanizer-zh ./draft.md",
        "",
        "[01] 掃描說教感同權威姿態...",
        "[02] 檢查有冇替讀者發言...",
        "[03] 標記過度總結同空泛連接...",
        "",
        "發現 3 處 AI 寫作痕跡",
        "保留原本觀點同資訊結構",
        "而家改寫緊...",
        "",
        "✓ 更自然嘅中文版本已生成",
      ].join("\n"),
      en: [
        "$ ll-humanizer-zh ./draft.md",
        "",
        "[01] Scanning for preaching and authority stance...",
        "[02] Checking for speaking for the reader...",
        "[03] Flagging over-summary and vague transitions...",
        "",
        "Found 3 AI writing tells",
        "Original ideas and structure preserved",
        "Rewriting...",
        "",
        "✓ More natural version generated",
      ].join("\n"),
    },
  },
  {
    key: "fingerprint-browser",
    index: "03",
    name: {
      zh: "指纹浏览器",
      hk: "指紋瀏覽器",
      en: "Fingerprint Browser",
    },
    link: "https://github.com/Vvv1940905115/fingerprint-browser",
    description: {
      zh: "为多账号运营提供独立浏览器环境，统一管理指纹参数、代理线路和登录状态。",
      hk: "為多帳號營運提供獨立瀏覽器環境，統一管理指紋參數、代理線路同登入狀態。",
      en: "Isolated browser environments for multi-account operations, managing fingerprints, proxies and login states in one place.",
    },
    tags: [
      { zh: "多账号隔离", hk: "多帳號隔離", en: "Multi-account isolation" },
      { zh: "指纹配置", hk: "指紋設定", en: "Fingerprint config" },
      { zh: "代理线路", hk: "代理線路", en: "Proxy routing" },
      { zh: "登录状态", hk: "登入狀態", en: "Login state" },
    ],
    terminalTitle: "fingerprint-browser",
    backTitle: "browser.profile",
    backCode: "canvas → webgl → timezone",
    middleTitle: "proxy.config",
    middleCode: "route: per-profile",
    output: {
      zh: [
        "$ fingerprint-browser profile create",
        "",
        "[01] 创建独立浏览器环境...",
        "✓ 指纹参数已生成",
        "",
        "[02] 绑定代理线路",
        "[03] 隔离 Cookie 与本地存储",
        "[04] 校验时区、语言与画布指纹",
        "",
        "✓ 浏览器环境已就绪",
      ].join("\n"),
      hk: [
        "$ fingerprint-browser profile create",
        "",
        "[01] 建立獨立瀏覽器環境...",
        "✓ 指紋參數已生成",
        "",
        "[02] 綁定代理線路",
        "[03] 隔離 Cookie 同本地儲存",
        "[04] 校驗時區、語言同畫布指紋",
        "",
        "✓ 瀏覽器環境已就緒",
      ].join("\n"),
      en: [
        "$ fingerprint-browser profile create",
        "",
        "[01] Creating isolated browser environment...",
        "✓ Fingerprint params generated",
        "",
        "[02] Binding proxy route",
        "[03] Isolating cookies and local storage",
        "[04] Verifying timezone, language and canvas fingerprint",
        "",
        "✓ Browser environment ready",
      ].join("\n"),
    },
  },
  {
    key: "desktop-node-manager",
    index: "04",
    name: {
      zh: "桌面端节点管理",
      hk: "桌面端節點管理",
      en: "Desktop Node Manager",
    },
    link: "https://github.com/Vvv1940905115/mihomo-desktop",
    description: {
      zh: "集中查看桌面端节点状态，支持启动、停止、配置检查和运行日志定位。",
      hk: "集中睇桌面端節點狀態，支持啟動、停止、設定檢查同運行日誌定位。",
      en: "Central view of desktop node status with start/stop, config checks and log tracing.",
    },
    tags: [
      { zh: "节点状态", hk: "節點狀態", en: "Node status" },
      { zh: "启动停止", hk: "啟動停止", en: "Start / stop" },
      { zh: "配置检查", hk: "設定檢查", en: "Config check" },
      { zh: "日志查看", hk: "日誌查看", en: "Log viewer" },
    ],
    terminalTitle: "desktop-node-manager",
    backTitle: "nodes.json",
    backCode: "nodes → health → actions",
    middleTitle: "desktop.config",
    middleCode: "mode: local-control",
    output: {
      zh: [
        "$ desktop-node-manager status",
        "",
        "[01] 扫描桌面端节点...",
        "✓ 节点列表已加载",
        "",
        "[02] 检查连接健康度",
        "[03] 读取本地运行配置",
        "[04] 支持启动与停止操作",
        "",
        "✓ 节点管理面板已打开",
      ].join("\n"),
      hk: [
        "$ desktop-node-manager status",
        "",
        "[01] 掃描桌面端節點...",
        "✓ 節點列表已載入",
        "",
        "[02] 檢查連接健康度",
        "[03] 讀取本地運行設定",
        "[04] 支持啟動同停止操作",
        "",
        "✓ 節點管理面板已打開",
      ].join("\n"),
      en: [
        "$ desktop-node-manager status",
        "",
        "[01] Scanning desktop nodes...",
        "✓ Node list loaded",
        "",
        "[02] Checking connection health",
        "[03] Reading local runtime config",
        "[04] Start and stop supported",
        "",
        "✓ Node manager panel opened",
      ].join("\n"),
    },
  },
  {
    key: "premiere-auto-edit",
    index: "05",
    name: {
      zh: "PR自动剪辑",
      hk: "PR 自動剪輯",
      en: "PR Auto Edit",
    },
    link: "https://github.com/Vvv1940905115/Adobe-Premiere-Pro-AutoEdit",
    description: {
      zh: "接入 Adobe Premiere Pro 工作流，按脚本和素材标记自动生成时间线，快速完成粗剪。",
      hk: "接入 Adobe Premiere Pro 工作流，跟腳本同素材標記自動生成時間線，快速完成粗剪。",
      en: "Hooks into Adobe Premiere Pro to auto-build timelines from scripts and media markers for fast rough cuts.",
    },
    tags: [
      { zh: "自动粗剪", hk: "自動粗剪", en: "Auto rough cut" },
      { zh: "时间线生成", hk: "時間線生成", en: "Timeline generation" },
      { zh: "素材整理", hk: "素材整理", en: "Media organizing" },
      { zh: "节奏标记", hk: "節奏標記", en: "Pacing markers" },
    ],
    terminalTitle: "pr-autoedit",
    backTitle: "sequence.xml",
    backCode: "script → clips → timeline",
    middleTitle: "edit.config",
    middleCode: "preset: fast-rough-cut",
    output: {
      zh: [
        "$ pr-autoedit ./project ./script.md",
        "",
        "[01] 读取脚本与素材清单...",
        "✓ 素材索引已建立",
        "",
        "[02] 自动切割并归类片段",
        "[03] 生成 Premiere 时间线",
        "[04] 标记节奏点与留白",
        "",
        "✓ PR 粗剪工程已导出",
      ].join("\n"),
      hk: [
        "$ pr-autoedit ./project ./script.md",
        "",
        "[01] 讀取腳本同素材清單...",
        "✓ 素材索引已建立",
        "",
        "[02] 自動切割同歸類片段",
        "[03] 生成 Premiere 時間線",
        "[04] 標記節奏點同留白",
        "",
        "✓ PR 粗剪工程已匯出",
      ].join("\n"),
      en: [
        "$ pr-autoedit ./project ./script.md",
        "",
        "[01] Reading script and media list...",
        "✓ Media index created",
        "",
        "[02] Auto-cutting and sorting clips",
        "[03] Generating Premiere timeline",
        "[04] Marking pacing points and pauses",
        "",
        "✓ PR rough-cut project exported",
      ].join("\n"),
    },
  },
  {
    key: "sound-library",
    index: "06",
    name: {
      zh: "AE/PR音效库",
      hk: "AE/PR 音效庫",
      en: "AE/PR Sound Library",
    },
    link: "https://github.com/Vvv1940905115/soundlib",
    description: {
      zh: "为 AE 和 PR 剪辑工作流整理音效素材，支持分类检索、快速试听和常用音色复用。",
      hk: "為 AE 同 PR 剪輯工作流整理音效素材，支持分類檢索、快速試聽同常用音色復用。",
      en: "Organized sound assets for AE and PR workflows with category search, quick preview and reuse of favorite tones.",
    },
    tags: [
      { zh: "音效分类", hk: "音效分類", en: "Sound categories" },
      { zh: "快速试听", hk: "快速試聽", en: "Quick preview" },
      { zh: "素材复用", hk: "素材復用", en: "Asset reuse" },
      { zh: "剪辑工作流", hk: "剪輯工作流", en: "Editing workflow" },
    ],
    terminalTitle: "soundlib",
    backTitle: "library.json",
    backCode: "sounds → categories → preview",
    middleTitle: "soundlib.config",
    middleCode: "mode: pr-ae-assets",
    output: {
      zh: [
        "$ soundlib search whoosh",
        "",
        "[01] 读取本地音效索引...",
        "✓ 音效库已加载",
        "",
        "[02] 按分类筛选音效",
        "[03] 标记常用音色",
        "[04] 导出 PR/AE 可用素材路径",
        "",
        "✓ 音效检索结果已生成",
      ].join("\n"),
      hk: [
        "$ soundlib search whoosh",
        "",
        "[01] 讀取本地音效索引...",
        "✓ 音效庫已載入",
        "",
        "[02] 按分類篩選音效",
        "[03] 標記常用音色",
        "[04] 匯出 PR/AE 可用素材路徑",
        "",
        "✓ 音效檢索結果已生成",
      ].join("\n"),
      en: [
        "$ soundlib search whoosh",
        "",
        "[01] Reading local sound index...",
        "✓ Sound library loaded",
        "",
        "[02] Filtering by category",
        "[03] Marking frequently used tones",
        "[04] Exporting PR/AE asset paths",
        "",
        "✓ Sound search results generated",
      ].join("\n"),
    },
  },
];

interface ProductSectionProps {
  compact?: boolean;
}

export default function ProductSection({ compact = false }: ProductSectionProps) {
  const { t, locale } = useI18n();
  const [activeIndex, setActiveIndex] = useState(0);
  const [displayedProduct, setDisplayedProduct] = useState(0);
  const [copyVisible, setCopyVisible] = useState(true);
  const [terminalText, setTerminalText] = useState(() =>
    PRODUCTS[0].output[locale].split("\n")[0]
  );
  const [statusText, setStatusText] = useState("ready");
  const tokenRef = useRef(0);
  const startedRef = useRef(false);

  const product = PRODUCTS[displayedProduct];

  const typeTerminal = useCallback((output: string, token: number, prefill = "") => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduceMotion) {
      setTerminalText(output);
      setStatusText("complete");
      return;
    }
    let cursor = prefill.length;
    setTerminalText(prefill);
    setStatusText("running");

    function typeChar() {
      if (tokenRef.current !== token) return;
      cursor += 1;
      setTerminalText(output.slice(0, cursor));
      if (cursor >= output.length) {
        setStatusText("complete");
        return;
      }
      const char = output.charAt(cursor - 1);
      const delay =
        char === "\n"
          ? 105
          : /[，。…✓]/.test(char)
            ? 75
            : 26 + Math.random() * 14;
      window.setTimeout(typeChar, delay);
    }

    window.setTimeout(typeChar, 180);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (startedRef.current) return;
      startedRef.current = true;
      tokenRef.current += 1;
      typeTerminal(
        PRODUCTS[0].output[locale],
        tokenRef.current,
        PRODUCTS[0].output[locale].split("\n")[0]
      );
    }, 320);
    return () => window.clearTimeout(timer);
  }, [typeTerminal, locale]);

  const switchProduct = useCallback(
    (nextIndex: number) => {
      if (nextIndex === activeIndex) return;
      setActiveIndex(nextIndex);
      setCopyVisible(false);

      window.setTimeout(() => {
        setDisplayedProduct(nextIndex);
        setCopyVisible(true);
        startedRef.current = true;
        tokenRef.current += 1;
        const nextProduct = PRODUCTS[nextIndex];
        typeTerminal(
          nextProduct.output[locale],
          tokenRef.current,
          nextProduct.output[locale].split("\n")[0]
        );
      }, 300);
    },
    [activeIndex, typeTerminal, locale]
  );

  const stepProduct = useCallback(
    (step: number) => {
      const next = (activeIndex + step + PRODUCTS.length) % PRODUCTS.length;
      switchProduct(next);
    },
    [activeIndex, switchProduct]
  );

  // 横向滑动手势：记录触点起点，抬手时判断横向位移，复用 stepProduct 切换
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = useCallback((e: TouchEvent<HTMLDivElement>) => {
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  }, []);

  const handleTouchEnd = useCallback(
    (e: TouchEvent<HTMLDivElement>) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start) return;
      const deltaX = e.changedTouches[0].clientX - start.x;
      const deltaY = e.changedTouches[0].clientY - start.y;
      // 位移不足 50px 或纵向占优时不触发，避免干扰页面滚动
      if (Math.abs(deltaX) < 50 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
      stepProduct(deltaX < 0 ? 1 : -1);
    },
    [stepProduct]
  );

  return (
    <section
      id="product"
      className={`${styles.section} ${compact ? styles.compact : ""}`}
      aria-labelledby="product-title"
    >
      <div className={styles.heading}>
        <h2 id="product-title">{t("product.sectionTitle")}</h2>
        <p>{t("product.sectionDesc")}</p>
      </div>

      <div
        className={styles.layout}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className={styles.selector}>
          <p className={styles.selectorLabel}>{t("product.selectLabel")}</p>
          <div className={styles.tabs} role="tablist" aria-label={t("product.selectAria")}>
            {PRODUCTS.map((item, i) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={i === activeIndex}
                className={`${styles.tab} ${i === activeIndex ? styles.tabActive : ""}`}
                onClick={() => switchProduct(i)}
              >
                <span>{item.index}</span>
                {item.name[locale]}
              </button>
            ))}
          </div>

          <div
            className={`${styles.copy} ${!copyVisible ? styles.copySwitching : ""}`}
            aria-live="polite"
          >
            <span className={styles.index}>{product.index}</span>
            <h3>{product.name[locale]}</h3>
            <p className={styles.desc}>{product.description[locale]}</p>
            <div className={styles.tags}>
              {product.tags.map((tag) => (
                <span key={tag[locale]} className={styles.tag}>
                  {tag[locale]}
                </span>
              ))}
            </div>
            {product.link && (
              <a
                className={styles.link}
                href={product.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("product.viewGithub")} <span aria-hidden="true">↗</span>
              </a>
            )}
          </div>
        </div>

        <div className={styles.stack} aria-label={t("product.stackAria")}>
          <div className={`${styles.layer} ${styles.layerBack}`}>
            <span>{product.backTitle}</span>
            <code>{product.backCode}</code>
          </div>
          <div className={`${styles.layer} ${styles.layerMiddle}`}>
            <span>{product.middleTitle}</span>
            <code>{product.middleCode}</code>
          </div>

          <div className={styles.main}>
            <div className={styles.top}>
              <span>{product.terminalTitle}</span>
              <div className={styles.status}>
                <i className={styles.statusDot} />
                <b>{statusText}</b>
              </div>
            </div>
            <pre className={styles.output}>
              <code>{terminalText}</code>
            </pre>
            <span className={styles.caret} aria-hidden="true" />
          </div>

          <div className={styles.nav} aria-label={t("product.navAria")}>
            <button
              type="button"
              className={styles.arrow}
              onClick={() => stepProduct(-1)}
              aria-label={t("product.prevAria")}
            >
              ←
            </button>
            <div className={styles.dots} aria-hidden="true">
              {PRODUCTS.map((item, i) => (
                <i
                  key={item.key}
                  className={`${styles.dot} ${i === activeIndex ? styles.dotActive : ""}`}
                />
              ))}
            </div>
            <button
              type="button"
              className={styles.arrow}
              onClick={() => stepProduct(1)}
              aria-label={t("product.nextAria")}
            >
              →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
