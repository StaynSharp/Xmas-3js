const stylesheet = new URL('./style.css', import.meta.url).href;

const copy = {
  en: {
    lang: '中文',
    kicker: 'CHRISTMAS  /  2026',
    title: 'I thought of you\nthis Christmas.',
    intro: 'Send a letter across the snow to their city skyline, or draw a snowflake that blooms into their name.',
    windowEyebrow: '01  /  TO YOUR WINDOW',
    windowTitle: 'Christmas, delivered.',
    windowText: 'Write a personal note, pick any city in the world, and let Santa fly it straight to their window.',
    windowCta: 'Send a Christmas card',
    lightEyebrow: '02  /  A LITTLE LIGHT',
    lightTitle: 'Draw a little wish.',
    lightText: 'Sketch with your finger and watch every stroke bloom into a six-fold crystal and Christmas tree.',
    lightCta: 'Draw a snowflake',
    agentEyebrow: '03  /  WITH YOUR AI',
    agentTitle: 'Send to everyone you miss.',
    agentText: 'Give your AI agent a few nicknames. Review every personal card, then copy or deliver in one batch.',
    agentCta: 'Open AI agent studio',
    story: 'Our story',
    agents: 'AI agents',
    map: 'Global map',
    guideEyebrow: 'THREE WAYS TO SEND A WISH',
    guideTitle: 'Choose how to send it.',
    craftLine: '100% procedural Three.js · Zero 3D model files · 155+ city skylines · Zero stored messages · Open source',
    privacyTitle: 'A quiet promise',
    privacyLead: 'We never store your contacts or readable messages—short links are encrypted in your browser before saving.',
    privacyToggle: 'Privacy details',
    privacyDetail: 'Single cards use end-to-end encrypted short links (?g=id#k=key): the server stores only ciphertext, while the decryption key stays in your link fragment. AI batch links (#w=) carry the card directly in the fragment. Anyone with a link can open it, so share privately. We keep only anonymous aggregate totals and coarse 5° (~550 km) region counts for the public map (shown at 3+ opens).',
    creator: 'Created by Staynsharp',
    footer: 'Built with procedural Three.js + AI',
  },
  zh: {
    lang: 'English',
    kicker: '圣诞邮局　/　2026',
    title: '这个圣诞，\n我想起了你。',
    intro: '写一封乘雪橇远行的信，飞越那座熟悉的城市；或亲手画一片只属于他、亮着名字的雪花。',
    windowEyebrow: '01　/　飞到你窗前',
    windowTitle: '飞越风雪的一封信',
    windowText: '写几句心里话，挑一座他在的城市，让圣诞老人穿过漫天飞雪送到窗前。',
    windowCta: '写一张圣诞卡',
    lightEyebrow: '02　/　一束小小的光',
    lightTitle: '指尖绽放的雪花',
    windowShort: '写张圣诞卡',
    lightText: '随手画下一笔心意，看它绕着中心绽成世上独一无二的冰晶与圣诞树。',
    lightCta: '画一片雪花',
    agentEyebrow: '03　/　AI 圣诞邮局',
    agentTitle: '惦记的人，一个不落',
    agentText: '告诉你的 AI 助手几个昵称，一起斟酌每份祝福；确认无误后一键复制或交由助手寄出。',
    agentCta: '用 AI 批量写信',
    story: '创作故事',
    agents: 'AI 邮局',
    map: '星光地图',
    guideEyebrow: '冬夜心意',
    guideTitle: '选一种方式，把想念寄出去',
    craftLine: '100% 代码实时绘制 Three.js · 零 3D 模型文件 · 155+ 城市地标 · 零消息存库 · MIT 开源',
    privacyTitle: '一个安静的承诺',
    privacyLead: '我们不保存你的联系人或可读正文——短链接会在浏览器本地加密，解密密钥只留在链接中。',
    privacyToggle: '查看隐私细则',
    privacyDetail: '单张贺卡使用端到端加密短链接（?g=编号#k=密钥），服务器只存密文且无法读取内容；AI 批量链接（#w=）则完全随链接本身传递。拿到链接的人都能拆开这封信，请私下分享。本站仅保留匿名汇总计数与粗粒度 5° 匿名区域微光（满 3 次才显示）。',
    creator: '由 Staynsharp 创作',
    footer: '实时 Three.js 与 AI 共创',
  },
};

const SNOWFLAKE_SVG = `<svg class="welcome__flake-svg" viewBox="0 0 200 200" fill="none" aria-hidden="true">
  <defs>
    <radialGradient id="flakeGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#c6f5ff" stop-opacity=".55"/>
      <stop offset="55%" stop-color="#69d2ee" stop-opacity=".16"/>
      <stop offset="100%" stop-color="#69d2ee" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="100" cy="100" r="88" fill="url(#flakeGlow)"/>
  <g stroke="#d8f8ff" stroke-linecap="round" stroke-width="2.1" opacity=".92">
    ${[0, 60, 120, 180, 240, 300].map(a => `<g transform="rotate(${a} 100 100)">
      <line x1="100" y1="100" x2="100" y2="24"/>
      <polyline points="88,46 100,34 112,46"/>
      <polyline points="84,68 100,54 116,68"/>
      <path d="M100 84 C91 74 87 64 100 58 C113 64 109 74 100 84 Z" stroke="#ffdfa6" stroke-width="1.8"/>
    </g>`).join('')}
    <circle cx="100" cy="100" r="7" fill="#fff4d2" stroke="#ffdfa6" stroke-width="1.5"/>
  </g>
</svg>`;

const $ = (selector, root) => root.querySelector(selector);
const esc = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

function currentLanguage() {
  const query = new URLSearchParams(location.search).get('lang');
  if (query === 'zh' || query === 'en') return query;
  return navigator.language?.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

function route(pathname, language, params = {}) {
  const url = new URL(pathname, location.origin);
  url.searchParams.set('lang', language);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return `${url.pathname}${url.search}${url.hash}`;
}

function ensureStylesheet() {
  if (document.head.querySelector(`link[data-welcome-style="${stylesheet}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = stylesheet;
  link.dataset.welcomeStyle = stylesheet;
  document.head.append(link);
}

function template(language) {
  const text = copy[language];
  return `<section class="welcome" data-language="${language}">
    <div class="welcome__ambient" aria-hidden="true"></div>
    <header class="welcome__nav">
      <a class="welcome__brand" href="${route('/', language)}" aria-label="Staynsharp">Stay<span>n</span>sharp</a>
      <nav class="welcome__links" aria-label="${language === 'zh' ? '导航' : 'Navigation'}">
        <a href="${route('/story/', language)}">${esc(text.story)}</a>
        <a href="${route('/agents/', language)}">${esc(text.agents)}</a>
        <button type="button" data-language-toggle aria-label="${language === 'zh' ? 'Switch to English' : '切换到中文'}">${esc(text.lang)}</button>
      </nav>
    </header>

    <main>
      <section class="welcome__hero" aria-labelledby="welcome-title">
        <div class="welcome__canvas" data-welcome-canvas aria-hidden="true"></div>
        <div class="welcome__hero-copy">
          <p class="welcome__kicker">${esc(text.kicker)}</p>
          <h1 id="welcome-title">${esc(text.title).replace('\n', '<br>')}</h1>
          <p class="welcome__intro">${esc(text.intro)}</p>
          <div class="choices">
            <a class="pill-primary" href="${route('/', language, {window: '1'})}">${esc(text.windowCta)}</a>
            <a class="pill-ghost" href="${route('/light/', language)}">${esc(text.lightCta)}</a>
            <a class="pill-subtle" href="${route('/agents/', language)}">${esc(text.agents)} ↗</a>
          </div>
        </div>
      </section>

      <section class="welcome__choose" id="choose" aria-labelledby="choose-title">
        <div class="welcome__section-head">
          <p class="welcome__kicker">${esc(text.guideEyebrow)}</p>
          <h2 id="choose-title">${esc(text.guideTitle)}</h2>
        </div>
        <div class="welcome__experiences">
          <a class="welcome__experience welcome__experience--window" href="${route('/', language, {window: '1'})}">
            <div class="welcome__experience-art" aria-hidden="true">
              <img src="./story/guangzhou.jpg" alt="" loading="lazy" width="864" height="1080">
            </div>
            <div class="welcome__experience-content">
              <p class="welcome__eyebrow">${esc(text.windowEyebrow)}</p>
              <h3>${esc(text.windowTitle)}</h3>
              <p>${esc(text.windowText)}</p>
              <span class="welcome__cta">${esc(text.windowCta)} <b aria-hidden="true">↗</b></span>
            </div>
          </a>

          <a class="welcome__experience welcome__experience--light" href="${route('/light/', language)}">
            <div class="welcome__experience-art welcome__experience-art--center" aria-hidden="true">
              ${SNOWFLAKE_SVG}
            </div>
            <div class="welcome__experience-content">
              <p class="welcome__eyebrow">${esc(text.lightEyebrow)}</p>
              <h3>${esc(text.lightTitle)}</h3>
              <p>${esc(text.lightText)}</p>
              <span class="welcome__cta">${esc(text.lightCta)} <b aria-hidden="true">↗</b></span>
            </div>
          </a>

          <a class="welcome__experience welcome__experience--agents" href="${route('/agents/', language)}">
            <div class="welcome__experience-art" aria-hidden="true">
              <div class="welcome__post-stack">
                <span class="welcome__card-back"></span>
                <span class="welcome__card-front"><i class="welcome__wax">✦</i></span>
              </div>
            </div>
            <div class="welcome__experience-content">
              <p class="welcome__eyebrow">${esc(text.agentEyebrow)}</p>
              <h3>${esc(text.agentTitle)}</h3>
              <p>${esc(text.agentText)}</p>
              <span class="welcome__cta">${esc(text.agentCta)} <b aria-hidden="true">↗</b></span>
            </div>
          </a>
        </div>
      </section>

      <p class="welcome__craft">${esc(text.craftLine)}</p>

      <aside class="welcome__privacy">
        <div class="welcome__privacy-box">
          <span class="welcome__privacy-mark" aria-hidden="true">✦</span>
          <div>
            <p class="welcome__eyebrow">${esc(text.privacyTitle)}</p>
            <p class="welcome__privacy-lead">${esc(text.privacyLead)}</p>
            <details class="welcome__privacy-more">
              <summary>${esc(text.privacyToggle)}</summary>
              <p>${esc(text.privacyDetail)}</p>
            </details>
          </div>
        </div>
      </aside>
    </main>

    <footer class="welcome__footer">
      <div><strong>${esc(text.creator)}</strong><span>${esc(text.footer)}</span></div>
      <div class="welcome__footer-links">
        <a href="${route('/map/', language)}">${esc(text.map)} ↗</a>
        <a href="${route('/story/', language)}">${esc(text.story)} ↗</a>
        <a href="https://github.com/StaynSharp/Xmas-3js" target="_blank" rel="noopener">GitHub ↗</a>
      </div>
    </footer>
  </section>`;
}

function createProceduralScene(root) {
  const host = root.querySelector('[data-welcome-canvas]');
  let scene, frame, disposed = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const observer = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting && scene) draw(performance.now());
  });
  function draw(now) {
    if (disposed) return;
    scene.draw(now, {elapsed: reduce.matches ? 1.7 : now / 1000});
    if (!reduce.matches) frame = requestAnimationFrame(draw);
  }
  import('../flight.js').then(({createFlight}) => {
    if (disposed) return;
    scene = createFlight(host, []);
    if (scene) observer.observe(host);
  }).catch(() => {});
  return () => { disposed = true; observer.disconnect(); cancelAnimationFrame(frame); scene?.dispose(); };
}

export async function welcome({root = document.querySelector('#app')} = {}) {
  if (!root) throw new Error('Welcome requires an #app root');
  ensureStylesheet();
  root.__welcomeCleanup?.();
  const language = currentLanguage();
  document.documentElement.lang = language === 'zh' ? 'zh-Hans' : 'en';
  document.title = language === 'zh' ? '飞到你窗前 · Staynsharp' : 'Christmas, delivered. · Staynsharp';
  root.innerHTML = template(language);
  const cleanupScene = createProceduralScene(root);
  const toggle = $('[data-language-toggle]', root);
  const onToggle = event => {
    event.preventDefault();
    const next = language === 'zh' ? 'en' : 'zh';
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    history.replaceState(history.state, '', url);
    welcome({root});
  };
  toggle?.addEventListener('click', onToggle);
  const cleanup = () => {
    cleanupScene();
    toggle?.removeEventListener('click', onToggle);
  };
  root.__welcomeCleanup = cleanup;
  return cleanup;
}
