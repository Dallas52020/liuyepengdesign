import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Glass, SegmentedControl, Select, Slider, Switch } from "glisse";

const LS = {
  alpha: "lpf.glass.alpha",
  blur: "lpf.glass.blur",
  dark: "lpf.glass.dark",
  theme: "lpf.theme.dark",
  nav: "lpf.nav.style",
  home: "lpf.home.version",
  bg: "lpf.bg.preset",
  pass: "lpf.dev.pass",
  wheel: "lpf.dev.wheel",
  backend: "lpf.dev.backend",
};

const BLUR_STEPS = [0, 4, 7, 10];
const NAV_LIST = ["standard", "compact", "minimal", "float"];
const ACCENT = "#D2352C";

const PRESETS = [
  { id: "crease", label: "皱纸" },
  { id: "ascii", label: "云雾" },
  { id: "paper", label: "纯白" },
  { id: "warm", label: "米白" },
  { id: "grid", label: "细网格" },
  { id: "glow", label: "柔光" },
  { id: "papergrain", label: "纸纹" },
  { id: "linen", label: "亚麻" },
  { id: "bloom", label: "光晕" },
  { id: "mist", label: "冷雾" },
  { id: "hills", label: "山雾" },
  { id: "cloud", label: "字符云" },
];

const SWATCH = {
  crease: "linear-gradient(145deg,#F7F4ED 0%,#EDE7DA 55%,#E2DACB 100%)",
  ascii: "linear-gradient(150deg,#F2F3F1 0%,#DDE0DC 60%,#C9CDC8 100%)",
  paper: "linear-gradient(150deg,#FFFFFF 0%,#FBFBFB 100%)",
  warm: "linear-gradient(150deg,#FBF8F1 0%,#F3EDE1 100%)",
  grid: "repeating-linear-gradient(0deg,rgba(16,16,16,.10) 0 1px,transparent 1px 7px),repeating-linear-gradient(90deg,rgba(16,16,16,.10) 0 1px,transparent 1px 7px),linear-gradient(150deg,#FFFFFF,#F7F7F7)",
  glow: "radial-gradient(120% 90% at 22% 18%,#FFFFFF 0%,#F1EDE6 55%,#E5DFD4 100%)",
  papergrain: "repeating-linear-gradient(38deg,rgba(120,105,80,.10) 0 1px,transparent 1px 4px),linear-gradient(150deg,#FAF7F0,#EFE9DD)",
  linen: "repeating-linear-gradient(45deg,rgba(120,110,90,.10) 0 1px,transparent 1px 5px),repeating-linear-gradient(-45deg,rgba(120,110,90,.08) 0 1px,transparent 1px 5px),linear-gradient(150deg,#F6F2E9,#E8E1D3)",
  bloom: "radial-gradient(60% 60% at 30% 25%,#FFF3E8 0%,#F2E4DA 45%,#DFD2C8 100%)",
  mist: "linear-gradient(160deg,#EEF2F4 0%,#DCE3E6 55%,#C7D0D4 100%)",
  hills: "linear-gradient(160deg,#EFF1EC 0%,#D8DCD3 45%,#B9C0B5 100%)",
  cloud: "linear-gradient(150deg,#F6F7F4 0%,#E3E6E1 50%,#CDD2CC 100%)",
};

function ls(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}
function lsSet(key, val) {
  try {
    localStorage.setItem(key, String(val));
  } catch (e) {}
}

function readAlpha() {
  const v = ls(LS.alpha, null);
  if (v !== null) return Number(v);
  const old = ls("lpf.card.alpha", ls("lpf.nav.alpha", null));
  return old === null ? 55 : Number(old);
}

function applyAlpha(n) {
  const r = document.documentElement.style;
  r.setProperty("--card-alpha", (n / 100).toFixed(2));
  r.setProperty("--nav-alpha", (n / 100).toFixed(2));
}
function applyBlur(px) {
  const use = nearestBlur(px);
  const sat = (100 + 50 * (use / BLUR_STEPS[BLUR_STEPS.length - 1])).toFixed(0) + "%";
  const r = document.documentElement.style;
  r.setProperty("--card-blur", use + "px");
  r.setProperty("--nav-blur", use + "px");
  r.setProperty("--card-sat", sat);
  r.setProperty("--nav-sat", sat);
}
function nearestBlur(px) {
  const val = isNaN(Number(px)) ? 7 : Number(px);
  let best = Infinity;
  let hit = 22;
  BLUR_STEPS.forEach((s) => {
    const d = Math.abs(s - val);
    if (d < best) {
      best = d;
      hit = s;
    }
  });
  return hit;
}
function ensureCloudFrame() {
  if (document.querySelector(".bg-cloud-frame")) return;
  const inSub = /\/(category|project)\//.test(location.pathname);
  const fr = document.createElement("iframe");
  fr.className = "bg-cloud-frame";
  fr.setAttribute("aria-hidden", "true");
  fr.setAttribute("tabindex", "-1");
  fr.setAttribute("title", "字符云背景");
  fr.src = (inSub ? "../" : "") + "styles/ascii-cloud.html";
  document.body.appendChild(fr);
}

function Chevron() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
function BackBtn({ onClick, label }) {
  return (
    <button type="button" className="sg-back" onClick={onClick}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {label}
    </button>
  );
}

function BuildCheck() {
  const current = document.documentElement.dataset.build;
  const [status, setStatus] = useState("idle");
  const [available, setAvailable] = useState("");
  if (!current) return null;
  async function check() {
    const url = new URL(location.href);
    if (available) {
      url.searchParams.set("v", available);
      location.assign(url.href);
      return;
    }
    setStatus("checking");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      url.searchParams.set("_check", Date.now());
      const res = await fetch(url, { cache: "no-store", signal: controller.signal });
      if (!res.ok) throw Error();
      const id = /<html[^>]* data-build="([0-9a-f]{10})"/i.exec(await res.text())?.[1];
      if (!id) throw Error();
      if (id !== current) setAvailable(id);
      setStatus(id === current ? "same" : "new");
    } catch {
      setStatus("error");
    } finally {
      clearTimeout(timeout);
    }
  }
  return <>
    <Row label="构建版本"><span className="sg-val">{current}</span></Row>
    <button type="button" className="sg-entry" disabled={status === "checking"} onClick={check}>
      <span aria-live="polite">{{idle:"检查更新",checking:"正在检查…",same:"已是最新版 · 重新检查",new:"发现新版本 · 刷新更新",error:"检查失败 · 重试"}[status]}</span>
      <Chevron />
    </button>
  </>;
}

function Row({ label, value, children }) {
  return (
    <div className="sg-row">
      <span className="sg-lb">{label}</span>
      {value ? <span className="sg-val">{value}</span> : null}
      {children}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="sg-sec">
      <p className="sg-sec-title">{title}</p>
      {children}
    </section>
  );
}

export default function SiteSettings() {
  const [view, setView] = useState("main");
  const [siteDark, setSiteDark] = useState(() => document.documentElement.classList.contains("site-dark"));
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("glass-dark"));
  const [alpha, setAlpha] = useState(() => Math.round(readAlpha()));
  const [blur, setBlur] = useState(() => String(nearestBlur(ls(LS.blur, 7))));
  const [navStyle, setNavStyle] = useState(() => {
    const v = document.documentElement.dataset.nav || ls(LS.nav, "float");
    return NAV_LIST.indexOf(v) >= 0 ? v : "float";
  });
  const [homeVer, setHomeVer] = useState(() => (ls(LS.home, "2") === "1" ? "1" : "2"));
  const [applied, setApplied] = useState(() => {
    const v = ls(LS.bg, "crease");
    return PRESETS.some((p) => p.id === v) ? v : "crease";
  });
  const [picked, setPicked] = useState(() => {
    const v = ls(LS.bg, "crease");
    return PRESETS.some((p) => p.id === v) ? v : "crease";
  });
  const [pass, setPass] = useState("");
  const [passErr, setPassErr] = useState(false);
  const [fbType, setFbType] = useState("bug");
  const [fbText, setFbText] = useState("");
  const [fbContact, setFbContact] = useState("");
  const [fbErr, setFbErr] = useState("");
  const [fbOk, setFbOk] = useState("");
  const [sending, setSending] = useState(false);
  const [wheel, setWheel] = useState(() => ls(LS.wheel, "0") === "1");
  const [backend, setBackend] = useState(() => ls(LS.backend, "0") === "1");
  const passRef = useRef(null);

  const labels = useMemo(() => Object.fromEntries(PRESETS.map((p) => [p.id, p.label])), []);
  const changelog = useMemo(() => (Array.isArray(window.SITE_CHANGELOG) ? window.SITE_CHANGELOG : []), []);
  const version = window.SITE_VERSION || "";

  // 从「新版本提示」跳进来时直接打开更新日志
  useEffect(() => {
    if (window.__lpfWantChangelog) {
      window.__lpfWantChangelog = false;
      setView("cl");
    }
    const openLog = () => setView("cl");
    window.addEventListener("lpf:open-changelog", openLog);
    return () => window.removeEventListener("lpf:open-changelog", openLog);
  }, []);

  useEffect(() => {
    applyAlpha(alpha);
  }, []);
  useEffect(() => {
    applyBlur(blur);
  }, []);

  const close = useCallback(() => {
    const btn = document.getElementById("settingsClose");
    if (btn) btn.click();
    else {
      const panel = document.getElementById("settingsPanel");
      if (panel) panel.classList.remove("is-open");
    }
  }, []);

  const currentBg = useRef(applied);
  currentBg.current = applied;
  const bodyRef = useRef(null);
  const lastEntry = useRef(null);
  const mainScroll = useRef(0);
  const enter = (next, event) => {
    mainScroll.current = bodyRef.current.scrollTop;
    lastEntry.current = event.currentTarget.textContent.trim();
    setView(next);
  };

  useEffect(() => {
    const panel = document.getElementById("settingsPanel");
    if (!panel) return;
    const sync = () => {
      if (panel.classList.contains("is-open")) {
        panel.querySelector(".sg-head button")?.focus({ preventScroll: true });
      } else {
        lastEntry.current = null;
        mainScroll.current = 0;
        setView("main");
        setPass("");
        setPassErr(false);
        setPicked(currentBg.current);
        if (bodyRef.current) bodyRef.current.scrollTop = 0;
      }
    };
    const observer = new MutationObserver(sync);
    observer.observe(panel, { attributes: true, attributeFilter: ["aria-hidden"] });
    if (panel.classList.contains("is-open")) sync();
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body || !body.closest(".is-open")) return;
    body.scrollTop = view === "main" ? mainScroll.current : 0;
    if (view !== "main") body.querySelector(".sg-back")?.focus({preventScroll:true});
    else if (lastEntry.current) {
      Array.from(body.querySelectorAll(".sg-entry"))
        .find(el => el.textContent.trim() === lastEntry.current)?.focus({preventScroll:true});
      lastEntry.current = null;
    }
  }, [view]);

  const changeAlpha = (v) => {
    const n = Math.max(0, Math.min(100, Math.round(Number(v))));
    setAlpha(n);
    applyAlpha(n);
    lsSet(LS.alpha, n);
  };
  const changeBlur = (v) => {
    setBlur(v);
    applyBlur(v);
    lsSet(LS.blur, Number(v));
  };
  const changeTheme = (on) => {
    const glass = on || ls(LS.dark, "0") === "1";
    setSiteDark(on);
    setDark(glass);
    document.documentElement.classList.toggle("site-dark", on);
    document.documentElement.classList.toggle("glass-dark", glass);
    lsSet(LS.theme, on ? "1" : "0");
  };
  const changeDark = (on) => {
    setDark(on);
    document.documentElement.classList.toggle("glass-dark", !!on);
    lsSet(LS.dark, on ? "1" : "0");
  };
  const changeNav = (v) => {
    if (NAV_LIST.indexOf(v) < 0) return;
    setNavStyle(v);
    lsSet(LS.nav, v);
    document.documentElement.setAttribute("data-nav", v);
    window.dispatchEvent(new Event("resize"));
  };
  const changeHome = (v) => {
    setHomeVer(v);
    lsSet(LS.home, v);
    document.documentElement.classList.toggle("home-v2", v === "2");
  };
  const applyBg = () => {
    setApplied(picked);
    lsSet(LS.bg, picked);
    document.documentElement.setAttribute("data-bg", picked);
    if (picked === "cloud") ensureCloudFrame();
  };
  useEffect(() => {
    document.documentElement.setAttribute("data-bg", applied);
    if (applied === "cloud") ensureCloudFrame();
  }, []);

  const submitGate = (e) => {
    e.preventDefault();
    const want = ls(LS.pass, "0000");
    if (pass && pass.trim() === want) {
      setPass("");
      setPassErr(false);
      setView("dev");
    } else {
      setPassErr(true);
      if (passRef.current) passRef.current.select();
    }
  };

  const submitFeedback = (e) => {
    e.preventDefault();
    if (!fbText.trim()) {
      setFbOk("");
      setFbErr("先写点内容再提交");
      return;
    }
    setFbErr("");
    setFbOk("");
    if (window.portfolioFeedback && !window.portfolioFeedback.local) {
      setFbOk(window.portfolioFeedback.draft(fbType, fbText.trim(), fbContact.trim()));
      return;
    }
    setSending(true);
    fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: fbType,
        text: fbText.trim(),
        contact: fbContact.trim(),
        page: location.pathname,
        ua: navigator.userAgent,
      }),
    })
      .then((r) => {
        if (!r.ok) throw new Error("status " + r.status);
        return r.json();
      })
      .then((res) => {
        if (!res || !res.ok) throw new Error((res && res.error) || "failed");
        setFbText("");
        setFbContact("");
        setSending(false);
        setFbOk("已收到，谢谢。后台管理页可以看到这条反馈。");
      })
      .catch(() => {
        setSending(false);
        setFbErr("提交失败：需要本地预览服务在运行。");
      });
  };

  const toggleWheel = (on) => {
    setWheel(on);
    lsSet(LS.wheel, on ? "1" : "0");
    const w = document.getElementById("devWheel");
    if (w) {
      if (on) w.removeAttribute("hidden");
      else {
        w.setAttribute("hidden", "");
        w.classList.remove("is-open");
      }
    }
  };
  const toggleBackend = (on) => {
    setBackend(on);
    lsSet(LS.backend, on ? "1" : "0");
    document.documentElement.classList.toggle("backend-hidden", !on);
  };

  const blurItems = [
    { value: "0", label: "关" },
    { value: "4", label: "轻" },
    { value: "7", label: "中" },
    { value: "10", label: "重" },
  ];
  const navItems = [
    { value: "standard", label: "标准" },
    { value: "compact", label: "紧凑" },
    { value: "minimal", label: "极简" },
    { value: "float", label: "悬浮" },
  ];
  const typeItems = [
    { value: "bug", label: "有问题 · 报错" },
    { value: "idea", label: "想加的功能" },
    { value: "other", label: "其它" },
  ];

  const panelStyle = { borderRadius: 26, "--lg-blur": "40px" };

  return (
    <div className="sg-root" data-theme={dark ? "dark" : "light"}>
      <Glass className="sg-panel" style={panelStyle} variant="regular">
        <div className="sg-head">
          <p className="sg-title">{{main:"设置",fb:"意见反馈",cl:"更新日志",gate:"开发者模式",dev:"开发者模式"}[view]}</p>
          <Button
            variant="glass"
            size="sm"
            aria-label="关闭设置"
            icon={<CloseIcon />}
            onClick={close}
          />
        </div>

        <div className="sg-body" ref={bodyRef}>
          {view === "main" ? (
            <>
              <Section title="外观">
                <Row label="全站深色模式">
                  <Switch aria-label="全站深色模式" checked={siteDark} onCheckedChange={changeTheme} />
                </Row>
                {siteDark ? <p className="sg-hint">已同步开启深色玻璃。关闭后恢复原来的玻璃设置。</p> :
                  <Row label="深色玻璃">
                    <Switch aria-label="深色玻璃" checked={dark} onCheckedChange={changeDark} />
                  </Row>}
              </Section>
              <Section title="首页">
                <SegmentedControl aria-label="首页版本"
                  items={[
                    { value: "1", label: "第一版" },
                    { value: "2", label: "第二版" },
                  ]}
                  value={homeVer}
                  onValueChange={changeHome}
                  size="sm"
                />
              </Section>

              <Section title="导航栏">
                <SegmentedControl aria-label="导航栏" items={navItems} value={navStyle} onValueChange={changeNav} size="sm" />
              </Section>

              <Section title="背景">
                <div className="sg-rail">
                  {PRESETS.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      className={"sg-chip" + (picked === p.id ? " is-on" : "") + (applied === p.id ? " is-applied" : "")}
                      onClick={() => setPicked(p.id)}
                      aria-pressed={picked === p.id}
                      aria-current={applied === p.id ? "true" : undefined}
                    >
                      <span className="sg-swatch" style={{ background: SWATCH[p.id] }} />
                      <span className="sg-chip-lb">{p.label}</span>
                    </button>
                  ))}
                </div>
                <div className="sg-actions">
                  <span className="sg-val" role="status">
                    {picked === applied ? "当前背景 · " + labels[applied] : "已选 · " + labels[picked]}
                  </span>
                  <button type="button" className="sg-apply" disabled={picked === applied} onClick={applyBg}>
                    {picked === applied ? "已应用" : "应用背景"}
                  </button>
                </div>
              </Section>

              <Section title="液态玻璃">
                <div className="sg-row">
                  <span className="sg-lb">不透明度</span>
                  <span className="sg-val">{alpha}%</span>
                </div>
                <Slider aria-label="不透明度" value={alpha} onValueChange={changeAlpha} min={0} max={100} step={1} />
                <div className="sg-row is-stack" style={{ marginTop: 16 }}>
                  <span className="sg-lb">模糊强度</span>
                </div>
                <SegmentedControl aria-label="模糊强度" items={blurItems} value={blur} onValueChange={changeBlur} size="sm" />
              </Section>

              <Section title="反馈">
                <button type="button" className="sg-entry" onClick={e => enter("fb", e)}>
                  <span>意见反馈</span>
                  <Chevron />
                </button>
              </Section>

              <Section title="关于">
                <Row label="当前版本">
                  <span className="sg-val">{version || "—"}</span>
                </Row>
                <BuildCheck />
                <button type="button" className="sg-entry" onClick={e => enter("cl", e)}>
                  <span>更新日志</span>
                  <Chevron />
                </button>
                <button
                  type="button"
                  className="sg-entry"
                  onClick={() => {
                    const base = document.body.getAttribute("data-base") || "";
                    window.location.href = base + "admin.html";
                  }}
                >
                  <span>后台管理</span>
                  <Chevron />
                </button>
              </Section>

              <Section title="开发者">
                <button type="button" className="sg-entry" onClick={e => enter("gate", e)}>
                  <span>开发者模式</span>
                  <Chevron />
                </button>
              </Section>
            </>
          ) : null}

          {view === "gate" ? (
            <div className="sg-sub">
              <BackBtn label="设置" onClick={() => setView("main")} />
              <div>
                <p className="sg-sec-title">密码</p>
                <form onSubmit={submitGate}>
                  <input
                    ref={passRef}
                    className="sg-input"
                    type="password"
                    maxLength={12}
                    autoComplete="off"
                    aria-label="开发者密码"
                    value={pass}
                    onChange={(e) => {
                      setPass(e.target.value);
                      setPassErr(false);
                    }}
                  />
                  {passErr ? <p className="sg-err">密码不对，再试一次。</p> : null}
                  <div className="sg-actions">
                    <span className="sg-val" />
                    <Button variant="filled" size="sm" onClick={submitGate}>
                      进入
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          ) : null}

          {view === "fb" ? (
            <div className="sg-sub">
              <BackBtn label="设置" onClick={() => setView("main")} />
              <form onSubmit={submitFeedback}>
                <p className="sg-sec-title">反馈内容</p>
                <Select items={typeItems} value={fbType} onValueChange={setFbType} />
                <textarea
                  className="sg-input sg-area"
                  style={{ marginTop: 10 }}
                  maxLength={1000}
                  placeholder="哪里不对、想要什么，写下来就行"
                  aria-label="反馈内容"
                  value={fbText}
                  onChange={(e) => setFbText(e.target.value)}
                />
                <input
                  className="sg-input"
                  style={{ marginTop: 10 }}
                  maxLength={80}
                  placeholder="联系方式（可不填）"
                  aria-label="联系方式"
                  value={fbContact}
                  onChange={(e) => setFbContact(e.target.value)}
                />
                {fbErr ? <p className="sg-err">{fbErr}</p> : null}
                {fbOk ? <p className="sg-ok">{fbOk}</p> : null}
                <div className="sg-actions">
                  <span className="sg-val" />
                  <Button variant="filled" size="sm" onClick={submitFeedback} loading={sending}>
                    {window.portfolioFeedback?.local ? "提交反馈" : "打开邮件草稿"}
                  </Button>
                </div>
              </form>
            </div>
          ) : null}

          {view === "cl" ? (
            <div className="sg-sub">
              <BackBtn label="设置" onClick={() => setView("main")} />
              <div className="sg-log">
                {changelog.length ? (
                  changelog.map((row, i) => (
                    <article className="sg-log-item" key={(row.version || "") + i}>
                      <div className="sg-log-head">
                        <span className="sg-log-ver">{row.version}</span>
                        {row.latest ? <span className="sg-log-tag">最新</span> : null}
                        <span className="sg-log-date">{row.date}</span>
                      </div>
                      {row.title ? <p className="sg-log-title">{row.title}</p> : null}
                      <ul className="sg-log-items">
                        {(row.items || []).map((t, k) => (
                          <li key={k}>{t}</li>
                        ))}
                      </ul>
                    </article>
                  ))
                ) : (
                  <p className="sg-hint">还没有记录。</p>
                )}
              </div>
            </div>
          ) : null}

          {view === "dev" ? (
            <div className="sg-sub">
              <BackBtn label="设置" onClick={() => setView("main")} />
              <Row label="开发工具轮盘">
                <Switch aria-label="开发工具轮盘" checked={wheel} onCheckedChange={toggleWheel} />
              </Row>
              <Row label="后台入口">
                <Switch aria-label="后台入口" checked={backend} onCheckedChange={toggleBackend} />
              </Row>
              <p className="sg-hint">开发者专用入口将在这里逐步加入。</p>
            </div>
          ) : null}
        </div>
      </Glass>
    </div>
  );
}
