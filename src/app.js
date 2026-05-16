// Main app: hash router + page renderers (cinematic dark theme).
import { LEVELS, CARDS } from './data.js';
import { LEVEL_FNS } from './levels.js';
import {
  loadState, markLevelDone, unlockCard, addLog, resetState
} from './storage.js';

let state = loadState();
const app = document.getElementById('app');

function el(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html.trim();
  return tpl.content.firstElementChild;
}
function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

function setActiveNav(hash) {
  document.querySelectorAll('.nav-link').forEach(a => {
    if (a.getAttribute('href') === hash) a.classList.add('active');
    else a.classList.remove('active');
  });
}

function route() {
  const hash = location.hash || '#/';
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  clear(app);
  window.scrollTo(0, 0);
  if (parts.length === 0) return renderHome();
  if (parts[0] === 'cards') return renderCards();
  if (parts[0] === 'log') return renderLog();
  if (parts[0] === 'about') return renderAbout();
  if (parts[0] === 'level') return renderLevel(parts[1]);
  renderHome();
}
window.addEventListener('hashchange', route);

// ============ HOME ============
function renderHome() {
  setActiveNav('#/');
  const completedCount = Object.keys(state.completed).length;
  const cardsCount = Object.keys(state.cards).length;
  const pct = Math.round(completedCount / LEVELS.length * 100);

  // Hero
  const hero = el(`
    <section class="mb-14 fadein relative">
      <div class="hero-eyebrow mb-5">
        <span class="dot gold"></span>
        <span>10 关 · 实战训练场</span>
      </div>
      <h1 class="font-serif text-4xl md:text-6xl leading-[1.1] mb-5 hero-title">
        把博弈论<br/>装进你的肌肉记忆。
      </h1>
      <p class="text-night-100/70 text-[15px] md:text-base leading-relaxed max-w-2xl">
        没有公式、没有讲座。10 个真实场景，10 次"先做，再被反转，再恍然大悟"。
        每过一关，解锁一张永久收藏的<span class="text-gold-300">思维卡</span>。
      </p>

      <div class="mt-10 grid md:grid-cols-3 gap-4 max-w-3xl">
        <div class="glass p-5">
          <div class="text-[10px] tracking-[0.2em] text-night-100/50 uppercase font-mono">进度</div>
          <div class="font-serif text-3xl mt-1 text-gold-300">${completedCount}<span class="text-night-100/40 text-xl">/${LEVELS.length}</span></div>
          <div class="progress-track mt-3">
            <div class="progress-bar" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="glass p-5">
          <div class="text-[10px] tracking-[0.2em] text-night-100/50 uppercase font-mono">已收集思维卡</div>
          <div class="font-serif text-3xl mt-1 text-gold-300">${cardsCount}<span class="text-night-100/40 text-xl">/${LEVELS.length}</span></div>
          <div class="text-xs text-night-100/50 mt-3">完成关卡自动加入</div>
        </div>
        <div class="glass p-5">
          <div class="text-[10px] tracking-[0.2em] text-night-100/50 uppercase font-mono">预计总时</div>
          <div class="font-serif text-3xl mt-1 text-gold-300">~45<span class="text-night-100/40 text-xl">min</span></div>
          <div class="text-xs text-night-100/50 mt-3">可分次进行，进度自动保存</div>
        </div>
      </div>
    </section>
  `);
  app.appendChild(hero);

  // Section heading
  const heading = el(`
    <div class="flex items-end justify-between mb-6">
      <div>
        <div class="text-[10px] tracking-[0.2em] text-gold-400/70 uppercase font-mono mb-1">levels · 1–10</div>
        <h2 class="font-serif text-2xl md:text-3xl">十场博弈，十种思维</h2>
      </div>
      <a href="#/about" class="text-xs text-night-100/50 hover:text-gold-300 transition tracking-wide">怎么用 →</a>
    </div>
  `);
  app.appendChild(heading);

  // Level grid
  const grid = el('<section class="grid md:grid-cols-2 gap-4"></section>');
  LEVELS.forEach((lv, idx) => {
    const done = !!state.completed[lv.id];
    const prev = idx === 0 ? true : !!state.completed[LEVELS[idx - 1].id];
    const cardEl = el(`
      <a href="${prev ? '#/level/'+lv.id : '#/'}" class="card-tilt glass p-5 md:p-6 block ${prev ? '' : 'locked pointer-events-none'} relative group">
        <div class="absolute top-5 right-5">
          ${done
            ? '<span class="chip chip-gold"><span class="dot green"></span>已完成</span>'
            : prev
              ? '<span class="chip chip-gold"><span class="dot gold"></span>开放</span>'
              : '<span class="chip">🔒 待解锁</span>'}
        </div>
        <div class="flex items-start gap-4">
          <div class="lv-icon">${lv.icon}</div>
          <div class="flex-1 min-w-0">
            <div class="lv-no mb-1">LV ${String(idx+1).padStart(2,'0')} · ${lv.chapter}</div>
            <div class="font-serif text-xl leading-tight mb-2 group-hover:text-gold-300 transition">${lv.title}</div>
            <div class="text-sm text-night-100/65 leading-relaxed">${lv.subtitle}</div>
          </div>
        </div>
        <div class="mt-5 pt-4 border-t border-white/5 flex items-center justify-between">
          <div class="text-[11px] text-night-100/50 font-mono">~ ${lv.estMin} MIN</div>
          ${prev ? '<div class="text-[12px] text-gold-400/80 group-hover:text-gold-300 transition flex items-center gap-1">进入 <span class="group-hover:translate-x-1 transition-transform">→</span></div>' : ''}
        </div>
      </a>
    `);
    grid.appendChild(cardEl);
  });
  app.appendChild(grid);

  // Bottom tease
  const tease = el(`
    <section class="mt-14 grid md:grid-cols-3 gap-4">
      <a href="#/cards" class="card-tilt glass p-6 block group">
        <div class="text-[10px] tracking-[0.2em] text-gold-400/70 uppercase font-mono mb-2">deck · ${cardsCount}/${LEVELS.length}</div>
        <div class="font-serif text-xl group-hover:text-gold-300 transition">思维卡牌组</div>
        <div class="text-sm text-night-100/60 mt-2">10 张永久收藏，随时翻阅。</div>
      </a>
      <a href="#/log" class="card-tilt glass p-6 block group">
        <div class="text-[10px] tracking-[0.2em] text-gold-400/70 uppercase font-mono mb-2">replay</div>
        <div class="font-serif text-xl group-hover:text-gold-300 transition">复盘日志</div>
        <div class="text-sm text-night-100/60 mt-2">你的每一个决策都被记录。</div>
      </a>
      <a href="#/about" class="card-tilt glass p-6 block group">
        <div class="text-[10px] tracking-[0.2em] text-gold-400/70 uppercase font-mono mb-2">manual</div>
        <div class="font-serif text-xl group-hover:text-gold-300 transition">使用说明</div>
        <div class="text-sm text-night-100/60 mt-2">学习路径与版权说明。</div>
      </a>
    </section>
  `);
  app.appendChild(tease);
}

// ============ LEVEL ============
function renderLevel(levelId) {
  setActiveNav('#/');
  const lv = LEVELS.find(l => l.id === levelId);
  if (!lv) { location.hash = '#/'; return; }
  const idx = LEVELS.findIndex(l => l.id === levelId);
  if (idx > 0 && !state.completed[LEVELS[idx - 1].id]) {
    app.appendChild(el(`<div class="reveal">请先完成上一关。<a href="#/" class="text-gold-300 underline">返回</a></div>`));
    return;
  }

  const head = el(`
    <section class="mb-8 fadein">
      <a href="#/" class="text-xs text-night-100/50 hover:text-gold-300 transition tracking-wide inline-flex items-center gap-1 mb-5">
        <span>←</span> 全部关卡
      </a>
      <div class="flex items-start gap-5">
        <div class="lv-icon float" style="width:56px;height:56px;font-size:26px;">${lv.icon}</div>
        <div class="flex-1">
          <div class="lv-no mb-1">LV ${String(idx+1).padStart(2,'0')} · ${lv.chapter} · ${lv.estMin} MIN</div>
          <h1 class="font-serif text-3xl md:text-4xl mb-2 hero-title">${lv.title}</h1>
          <div class="text-night-100/65">${lv.subtitle}</div>
        </div>
      </div>
    </section>
  `);
  app.appendChild(head);

  const stage = el('<section class="glass p-6 md:p-8 fadein"></section>');
  app.appendChild(stage);

  const fn = LEVEL_FNS[lv.id];
  if (!fn) {
    stage.appendChild(el(`<div class="text-night-100/60">这一关还没实现。</div>`));
    return;
  }

  const ctx = {
    level: lv,
    onComplete: (extra = {}) => {
      const wasCompleted = !!state.completed[lv.id];
      markLevelDone(state, lv.id, extra);
      unlockCard(state, lv.cardId);
      addLog(state, { levelId: lv.id, levelTitle: lv.title, decision: extra });
      showCardUnlock(lv, wasCompleted);
    }
  };
  fn(stage, ctx);
}

function showCardUnlock(lv, wasCompleted) {
  const card = CARDS[lv.cardId];
  const overlay = el(`
    <div class="modal-mask fadein">
      <div class="modal-card">
        <div class="hero-eyebrow mb-4">
          <span class="dot gold"></span>
          <span>${wasCompleted ? '已收藏' : '思维卡 解锁'} · #${String(card.no).padStart(2,'0')}</span>
        </div>
        <h2 class="font-serif text-3xl mb-4 hero-title">${card.title}</h2>
        <div class="text-[15px] leading-relaxed border-l-2 border-gold-400 pl-4 italic text-gold-300/90 mb-5">
          ${card.one}
        </div>
        <div class="text-[14px] text-night-100/75 leading-relaxed">${card.detail}</div>
        <div class="mt-7 flex flex-wrap gap-2 justify-end">
          <a href="#/cards" class="btn btn-ghost">查看牌组</a>
          <a href="#/" class="btn btn-accent">继续闯关 →</a>
        </div>
      </div>
    </div>
  `);
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove();
  });
  overlay.querySelectorAll('a').forEach(a => a.addEventListener('click', () => overlay.remove()));
}

// ============ CARDS ============
function renderCards() {
  setActiveNav('#/cards');
  const unlockedCount = Object.keys(state.cards).length;
  const head = el(`
    <section class="mb-10 fadein">
      <div class="hero-eyebrow mb-4">
        <span class="dot gold"></span>
        <span>deck · ${unlockedCount}/${LEVELS.length}</span>
      </div>
      <h1 class="font-serif text-4xl md:text-5xl mb-3 hero-title">思维卡牌组</h1>
      <p class="text-night-100/65 max-w-2xl">完成关卡解锁。这些是你以后碰到任何博弈情景时可以随时调用的"思维快捷键"。</p>
    </section>
  `);
  app.appendChild(head);

  const grid = el('<section class="grid md:grid-cols-2 gap-4"></section>');
  LEVELS.forEach(lv => {
    const c = CARDS[lv.cardId];
    const unlocked = !!state.cards[c.id];
    const card = el(`
      <div class="glass p-6 ${unlocked ? '' : 'locked'} relative">
        <div class="flex items-start justify-between gap-3 mb-3">
          <div>
            <div class="lv-no">CARD · #${String(c.no).padStart(2,'0')} · ${lv.chapter}</div>
            <h3 class="font-serif text-xl mt-1.5 ${unlocked ? 'hero-title' : 'text-night-100/40'}">${unlocked ? c.title : '？？？？？？'}</h3>
          </div>
          ${unlocked
            ? '<span class="chip chip-gold"><span class="dot green"></span>已解锁</span>'
            : '<span class="chip">🔒 待解锁</span>'}
        </div>
        ${unlocked ? `
          <div class="text-[15px] leading-relaxed border-l-2 border-gold-400/60 pl-4 italic text-gold-300/90 my-4">${c.one}</div>
          <div class="text-[14px] text-night-100/70 leading-relaxed">${c.detail}</div>
        ` : `
          <div class="text-sm text-night-100/50 mt-2">完成关卡《${lv.title}》解锁。</div>
          <div class="mt-4"><a href="#/level/${lv.id}" class="btn btn-ghost text-xs">去做这一关 →</a></div>
        `}
      </div>
    `);
    grid.appendChild(card);
  });
  app.appendChild(grid);
}

// ============ LOG ============
function renderLog() {
  setActiveNav('#/log');
  const head = el(`
    <section class="mb-8 fadein flex items-end justify-between flex-wrap gap-3">
      <div>
        <div class="hero-eyebrow mb-4">
          <span class="dot gold"></span><span>replay</span>
        </div>
        <h1 class="font-serif text-4xl md:text-5xl mb-2 hero-title">复盘</h1>
        <p class="text-night-100/65">你每一关的决策都被记录下来了。</p>
      </div>
      <button id="reset-btn" class="btn btn-ghost text-xs">⚠ 清除所有进度</button>
    </section>
  `);
  app.appendChild(head);
  document.getElementById('reset-btn').onclick = () => {
    if (confirm('确定要清除所有关卡进度、思维卡与日志吗？此操作不可恢复。')) {
      resetState();
      state = loadState();
      location.hash = '#/';
      location.reload();
    }
  };

  if (!state.log || state.log.length === 0) {
    app.appendChild(el(`<div class="reveal text-night-100/65">还没有记录。先去关卡里做几个决策。</div>`));
    return;
  }

  const list = el('<section class="space-y-3"></section>');
  state.log.forEach(entry => {
    const date = new Date(entry.ts).toLocaleString('zh-CN', { hour12: false });
    const decisionRaw = JSON.stringify(entry.decision || {}, null, 0);
    const decision = decisionRaw
      .replace(/[{}"]/g, '')
      .replace(/,/g, ' · ')
      .trim();
    const item = el(`
      <div class="glass p-5">
        <div class="flex items-center justify-between text-sm flex-wrap gap-2">
          <div class="flex items-center gap-3">
            <span class="chip chip-gold">${entry.levelId}</span>
            <span class="font-serif text-base">${entry.levelTitle || ''}</span>
          </div>
          <div class="text-night-100/40 text-xs font-mono">${date}</div>
        </div>
        <div class="text-sm text-night-100/55 mt-3 font-mono break-words">${decision || '(已完成)'}</div>
      </div>
    `);
    list.appendChild(item);
  });
  app.appendChild(list);
}

// ============ ABOUT ============
function renderAbout() {
  setActiveNav('#/about');
  const html = el(`
    <section class="prose-soft fadein max-w-3xl">
      <div class="hero-eyebrow mb-4">
        <span class="dot gold"></span><span>manual</span>
      </div>
      <h1 class="font-serif text-4xl md:text-5xl mb-6 hero-title">使用说明</h1>

      <div class="glass p-6 mb-5">
        <h3 class="font-serif text-xl mb-3 text-gold-300">这是什么</h3>
        <p>这是一个为<b>实践式学习</b>设计的博弈论训练网页。它的内容改编自迪克西特 &amp; 奈尔伯夫的《妙趣横生博弈论》（机械工业出版社）第 1–10 章——也就是全书最精华的"10 个策略故事"。</p>
      </div>

      <div class="glass p-6 mb-5">
        <h3 class="font-serif text-xl mb-3 text-gold-300">怎么用</h3>
        <p>每一关 3–6 分钟。按顺序完成，效果最好：</p>
        <ol class="list-decimal pl-5 space-y-1.5 mt-3 text-night-100/75">
          <li><b>看场景</b>——一段真实故事/局面摆在你面前。</li>
          <li><b>做决策</b>——按你的直觉先选。</li>
          <li><b>看反馈</b>——系统揭示真实结果，并告诉你"为什么"。</li>
          <li><b>收卡片</b>——解锁一张可以反复温习的思维卡。</li>
        </ol>
      </div>

      <div class="glass p-6 mb-5">
        <h3 class="font-serif text-xl mb-3 text-gold-300">为什么避开理论</h3>
        <p>博弈论所有的公式都源自一件事：<b>站到对方的位置上想想</b>。
        公式不会教你"怎么想"——只有在场景里被反复打脸、被反转、被预测命中，你的直觉才会真的改变。这本网页就是为此而设计。</p>
      </div>

      <div class="glass p-6 mb-5">
        <h3 class="font-serif text-xl mb-3 text-gold-300">进度存在哪</h3>
        <p>全部在你浏览器的 <code class="text-gold-300/90 bg-white/5 px-1.5 py-0.5 rounded text-[13px] font-mono">localStorage</code> 里。
        不上传、不联网。切换设备、清浏览器缓存都会清掉。可在「复盘」页手动重置。</p>
      </div>

      <div class="glass p-6">
        <h3 class="font-serif text-xl mb-3 text-gold-300">版权与致谢</h3>
        <p>案例和叙事改编自《妙趣横生博弈论：事业与人生的成功之道》（A. K. Dixit &amp; B. J. Nalebuff，董志强等译，机械工业出版社）。
        本网页仅供个人学习与思维训练，不作商用。喜欢这些案例的话强烈建议读原书——还有 30+ 章关于承诺、信号、拍卖、谈判的精彩内容。</p>
      </div>
    </section>
  `);
  app.appendChild(html);
}

// ============ BOOT ============
route();
