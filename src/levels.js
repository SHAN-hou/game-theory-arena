// Interactive game implementations for each level.
// Each export is a function: render(container, ctx) -> void
// ctx provides: { onComplete(score?), addLog(entry), level }

// ---------- helpers ----------
function el(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html.trim();
  return tpl.content.firstElementChild;
}

function btn(label, cls = 'btn-primary') {
  return el(`<button class="btn ${cls}">${label}</button>`);
}

function section(title) {
  return el(`<h3 class="font-serif text-xl mt-6 mb-3">${title}</h3>`);
}

function info(text) {
  return el(`<div class="reveal text-[15px] leading-relaxed prose-soft fadein">${text}</div>`);
}

function scenario(text) {
  return el(`<div class="scenario text-[15px] leading-relaxed prose-soft">${text}</div>`);
}

function tag(text, color = 'gray') {
  return `<span class="chip"><span class="dot ${color}"></span>${text}</span>`;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// =================================================================
// L1 选数游戏 — Pick a Number (adversarial)
// =================================================================
export function L1(container, ctx) {
  // AI strategy: pick a number that human bisection-strategy is least likely to land on.
  // We let the AI commit to a number at start but also adapt mid-game to push human away.
  // For pedagogical clarity: AI picks 48 with some randomness (47 or 49).
  const target = pick([47, 48, 48, 48, 49]); // mostly 48
  let low = 1, high = 100;
  let round = 1;
  const maxRounds = 5;
  const rewards = [100, 80, 60, 40, 20];
  const history = [];

  const wrap = el('<div class="space-y-4"></div>');
  const status = el('<div class="text-sm text-night-100/60"></div>');
  const guessBox = el('<div class="flex gap-2 items-center"></div>');
  const input = el('<input type="number" class="px-3 py-2 border border-white/15 rounded-md w-32" placeholder="1-100" />');
  const go = btn('提交', 'btn-primary');
  const hist = el('<ul class="text-sm space-y-1"></ul>');
  guessBox.append(input, go);

  function refreshStatus() {
    status.innerHTML = `第 <b>${round}</b>/${maxRounds} 次猜测 · 当前奖金 <b>${rewards[round-1]}</b> 元 · 已知范围 <b>[${low}, ${high}]</b>`;
  }

  function finish(win) {
    input.disabled = true;
    go.disabled = true;
    const reveal = el(`
      <div class="reveal fadein space-y-2">
        <div class="font-serif text-lg">${win ? '🎉 你猜中了！' : '没猜中。我心里的数是 <b>' + target + '</b>。'}</div>
        <div class="text-sm text-night-100/60">${win ? '奖金' + (rewards[round-1]) + '元（虚拟）。' : '别灰心——大多数人都掉进同样的陷阱里。'}</div>
      </div>
    `);
    wrap.appendChild(reveal);
    wrap.appendChild(showReveal(win));
  }

  function showReveal(win) {
    const r = el(`
      <div class="reveal fadein mt-4 space-y-2">
        <div class="font-serif text-lg">为什么是 48？</div>
        <div class="prose-soft text-[15px]">
          多数人会按二分法走：<b>50 → 25 → 37 → 42 → 49</b>（或附近）。
          所以如果我真的要付你钱，我会避开你即将走到的所有"二分点"。
          <b>48</b> 离 50/25/37 都远，而且距离 49 只差 1——你最后一步选 49 的概率非常高。
        </div>
        <div class="prose-soft text-[15px]">
          关键不是数学，是<b>立场互换</b>：我猜你猜我会猜什么。
        </div>
      </div>
    `);
    const next = btn('解锁思维卡 · 继续 →', 'btn-accent');
    next.addEventListener('click', () => ctx.onComplete({ rounds: round, win }));
    const nb = el('<div class="mt-4"></div>');
    nb.appendChild(next);
    r.appendChild(nb);
    return r;
  }

  go.addEventListener('click', () => {
    const v = parseInt(input.value, 10);
    if (!Number.isFinite(v) || v < low || v > high) {
      input.focus();
      input.classList.add('border-gold-400');
      return;
    }
    input.classList.remove('border-gold-400');
    let hint;
    if (v === target) {
      const li = el(`<li>${tag('第'+round+'轮 · '+v+' · 命中', 'green')}</li>`);
      hist.appendChild(li);
      finish(true);
      return;
    } else if (v < target) {
      hint = '低了 ↑';
      low = Math.max(low, v + 1);
    } else {
      hint = '高了 ↓';
      high = Math.min(high, v - 1);
    }
    history.push({ round, v, hint });
    const li = el(`<li>${tag('第'+round+'轮 · '+v+' · '+hint, 'gray')}</li>`);
    hist.appendChild(li);
    round++;
    input.value = '';
    if (round > maxRounds) {
      finish(false);
    } else {
      refreshStatus();
      input.focus();
    }
  });

  refreshStatus();
  wrap.append(scenario(ctx.level.intro), section('开始猜'), status, guessBox, hist);
  container.appendChild(wrap);
  setTimeout(() => input.focus(), 50);
}

// =================================================================
// L2 以败取胜 — Survivor decision tree
// =================================================================
export function L2(container, ctx) {
  const state = { step: 0, choice: null };
  const wrap = el('<div class="space-y-4"></div>');
  const stage = el('<div></div>');
  wrap.append(scenario(ctx.level.intro), section('你的选择'), stage);
  container.appendChild(wrap);

  function render() {
    clear(stage);
    if (state.step === 0) {
      const q = el('<div class="space-y-3"></div>');
      q.appendChild(el('<div class="font-medium">第 1 步：现在你正站在柱子上，要不要继续坚持？</div>'));
      const a = el(`<button class="option-btn"><b>坚持到底</b> — 我要靠体能赢这一局，然后选对手。</button>`);
      const b = el(`<button class="option-btn"><b>主动放弃</b> — 接过主持人递来的橙子下来。</button>`);
      a.onclick = () => { state.choice = 'stay'; state.step = 1; render(); };
      b.onclick = () => { state.choice = 'quit'; state.step = 1; render(); };
      q.append(a, b);
      stage.appendChild(q);
    } else if (state.step === 1) {
      if (state.choice === 'quit') {
        // best path
        const r = el(`
          <div class="space-y-3">
            <div class="reveal fadein">
              <div class="font-serif text-base mb-1">你下了柱子。</div>
              <div class="text-[15px] prose-soft">
                几个小时后，鲁迪在调整姿势时手松了——他被淘汰了。
                现在台上只剩你和凯莉，由凯莉决定决赛对手。
              </div>
            </div>
            <div class="font-medium">第 2 步：凯莉会选谁作为决赛对手？</div>
          </div>
        `);
        const a = el(`<button class="option-btn"><b>选你</b> — 因为她也想赢，而决赛打你她胜算更高。</button>`);
        const b = el(`<button class="option-btn"><b>选鲁迪？</b> — 不，鲁迪已经被淘汰了。</button>`);
        a.onclick = () => { state.step = 2; state.path = 'good'; render(); };
        b.onclick = () => { /* disabled feeling */ b.classList.add('wrong'); };
        r.append(a, b);
        stage.appendChild(r);
      } else {
        // user picked stay
        const r = el(`
          <div class="space-y-3">
            <div class="reveal fadein">
              <div class="font-serif text-base mb-1">4 小时 11 分钟后…</div>
              <div class="text-[15px] prose-soft">
                假设你撑了下来，鲁迪和凯莉都被你熬掉了。现在你必须选一个决赛对手。
              </div>
            </div>
            <div class="font-medium">第 2 步：你选谁去决赛？</div>
          </div>
        `);
        const a = el(`<button class="option-btn"><b>选鲁迪</b> — 体面，但他会赢得评委票。</button>`);
        const b = el(`<button class="option-btn"><b>选凯莉</b> — 但你会失去鲁迪及其朋友的票。</button>`);
        a.onclick = () => { state.step = 2; state.path = 'lose_rudy'; render(); };
        b.onclick = () => { state.step = 2; state.path = 'lose_kelly'; render(); };
        r.append(a, b);
        stage.appendChild(r);
      }
    } else if (state.step === 2) {
      let outcome;
      if (state.path === 'good') {
        outcome = `
          <div class="font-serif text-lg mb-2">🎉 你赢了 100 万美元。</div>
          <div class="prose-soft text-[15px]">
            凯莉选了你做决赛对手——她也算过这笔账：决赛打鲁迪她必输，打你她有机会。
            最终评委投票时，<b>鲁迪投了关键一票给你</b>，因为你没有"背叛盟友"。
            这就是真实的结局：理查德·哈奇拿到了节目史上第一份冠军支票。
          </div>
        `;
      } else if (state.path === 'lose_rudy') {
        outcome = `
          <div class="font-serif text-lg mb-2">😔 决赛输了。</div>
          <div class="prose-soft text-[15px]">
            鲁迪人缘太好，评委把票投给了他。你坚持到最后耗费了一切，却输在了决赛。
          </div>
        `;
      } else {
        outcome = `
          <div class="font-serif text-lg mb-2">😔 决赛输了。</div>
          <div class="prose-soft text-[15px]">
            你淘汰了鲁迪去打凯莉。但鲁迪和他的朋友们把票全投给了凯莉——
            <b>你赢了体能赛却输了人情</b>。
          </div>
        `;
      }
      const r = el(`<div class="reveal fadein">${outcome}</div>`);
      stage.appendChild(r);
      const note = el(`
        <div class="reveal fadein mt-4 space-y-2">
          <div class="font-serif">向前看，倒推回来</div>
          <div class="prose-soft text-[15px]">
            正确的思路是：先想"决赛会赢哪种对手"——只有"决赛 vs 凯莉 + 鲁迪派系不恨我"两个条件同时满足才赢。
            倒推：你必须让鲁迪先被淘汰，但<b>不能由你的手</b>。所以你最好<b>主动放弃</b>，让凯莉去做那件"得罪人"的事。
          </div>
        </div>
      `);
      stage.appendChild(note);
      const n = btn('解锁思维卡 · 继续 →', 'btn-accent');
      n.onclick = () => ctx.onComplete({ path: state.path });
      const nb = el('<div class="mt-4"></div>');
      nb.appendChild(n);
      stage.appendChild(nb);
    }
  }
  render();
}

// =================================================================
// L3 妙手传说 — Tennis serve mixing
// =================================================================
export function L3(container, ctx) {
  const total = 10;
  let round = 1;
  const history = []; // {pick:'F'|'B', success}
  const wrap = el('<div class="space-y-4"></div>');
  const stats = el('<div class="text-sm text-night-100/60"></div>');
  const log = el('<div class="text-sm space-y-1 max-h-40 overflow-auto"></div>');
  const choice = el('<div class="flex gap-2"></div>');
  const fh = btn('打正手 (基础 70%)', 'btn-primary');
  const bh = btn('打反手 (基础 40%)', 'btn-ghost');
  choice.append(fh, bh);

  function fhFreq() {
    if (history.length === 0) return 0.5;
    return history.filter(h => h.pick === 'F').length / history.length;
  }

  function doRound(pick) {
    // Opponent allocates defense proportional to recent frequency (with smoothing).
    // success rate = base - extra*defense
    const recent = history.slice(-5);
    let fhBias = 0.5;
    if (recent.length > 0) {
      fhBias = recent.filter(h => h.pick === 'F').length / recent.length;
    }
    // opponent allocates: defense on FH = fhBias, on BH = 1-fhBias
    const fhBase = 0.70, bhBase = 0.40;
    const fhSuccess = fhBase - 0.45 * Math.max(0, fhBias - 0.5);
    const bhSuccess = bhBase + 0.40 * Math.max(0, fhBias - 0.5); // when opponent overcommits to FH, BH gets easier
    const successProb = pick === 'F' ? fhSuccess : bhSuccess;
    const win = Math.random() < successProb;
    history.push({ pick, win });
    log.prepend(el(`<div>${tag('第'+round+'局 · '+(pick==='F'?'正手':'反手')+' · '+(win?'命中':'失误') + ' (P='+Math.round(successProb*100)+'%)', win ? 'green' : 'red')}</div>`));
    round++;
    if (round > total) finish();
    else refresh();
  }

  function refresh() {
    const fhCount = history.filter(h=>h.pick==='F').length;
    const wins = history.filter(h=>h.win).length;
    stats.innerHTML = `第 <b>${round}</b>/${total} 局 · 已命中 <b>${wins}</b> · 正手使用率 <b>${Math.round(fhFreq()*100)}%</b>`;
  }

  function finish() {
    fh.disabled = true;
    bh.disabled = true;
    const wins = history.filter(h=>h.win).length;
    const fhCount = history.filter(h=>h.pick==='F').length;
    const bhCount = total - fhCount;
    const fhWins = history.filter(h=>h.pick==='F' && h.win).length;
    const bhWins = history.filter(h=>h.pick==='B' && h.win).length;
    const r = el(`
      <div class="reveal fadein space-y-2 mt-2">
        <div class="font-serif text-lg">本场战绩：${wins}/${total}</div>
        <div class="text-[14px] text-night-100/60">
          正手 ${fhCount} 次 · 命中 ${fhWins} (${fhCount?Math.round(fhWins/fhCount*100):0}%) ｜
          反手 ${bhCount} 次 · 命中 ${bhWins} (${bhCount?Math.round(bhWins/bhCount*100):0}%)
        </div>
        <div class="prose-soft text-[15px]">
          ${fhCount/total > 0.75
            ? '你太偏爱正手了——对手把防守集中过来，把你的强项压制了下去。'
            : fhCount/total < 0.25
            ? '反手用得太多。即使你想练弱项，对手会立刻调整。'
            : '不错的混合比例——对手没法集中防一边。' }
        </div>
        <div class="prose-soft text-[15px]">
          有趣的事：如果你把反手练到接近正手（比如 60%），对手不能再"专攻弱手"，
          <b>正手的成功率反而会回升</b>。这就是"提升弱手 = 强手更好用"。
        </div>
      </div>
    `);
    wrap.appendChild(r);
    const n = btn('解锁思维卡 · 继续 →', 'btn-accent');
    n.onclick = () => ctx.onComplete({ wins, fhCount });
    const nb = el('<div class="mt-4"></div>');
    nb.appendChild(n);
    wrap.appendChild(nb);
  }

  fh.onclick = () => doRound('F');
  bh.onclick = () => doRound('B');
  refresh();
  wrap.append(scenario(ctx.level.intro), section('开始击球'), stats, choice, log);
  container.appendChild(wrap);
}

// =================================================================
// L4 领先还是不领先 — Sailing follow
// =================================================================
export function L4(container, ctx) {
  // 3 race scenarios. User must choose follow or branch.
  const races = [
    { lead: '+37s', oppMove: '左', text: '你领先 37 秒。对手转向赛道左侧。' },
    { lead: '+18s', oppMove: '右', text: '你领先 18 秒。对手转向赛道右侧。' },
    { lead: '+4s',  oppMove: '左', text: '你只领先 4 秒。对手转向赛道左侧。' }
  ];
  let i = 0;
  const score = { follow: 0, branch: 0 };
  const wrap = el('<div class="space-y-4"></div>');
  const stage = el('<div></div>');
  wrap.append(scenario(ctx.level.intro), section('共 3 轮 · 你都领先'), stage);
  container.appendChild(wrap);

  function render() {
    clear(stage);
    if (i >= races.length) { finish(); return; }
    const r = races[i];
    const s = el(`<div class="scenario mb-3">第 ${i+1}/3 轮 · ${r.text}</div>`);
    const a = el(`<button class="option-btn"><b>跟随对手转向${r.oppMove}</b> — 复制他们的航线。</button>`);
    const b = el(`<button class="option-btn"><b>留在原航线</b> — 赌风向不会按对手的预期变化。</button>`);
    a.onclick = () => decide('follow');
    b.onclick = () => decide('branch');
    stage.append(s, a, b);
  }

  function decide(c) {
    const r = races[i];
    // simulate: 50% wind changes, hurts the non-follower if wind favors opponent.
    const windFavorsOpp = Math.random() < 0.5;
    let outcome;
    if (c === 'follow') {
      score.follow++;
      outcome = '你跟过去了。风向无论怎么变，你和对手都受同样影响——<b>你保住了领先，赢下这一轮。</b>';
    } else {
      if (!windFavorsOpp) {
        score.branch++;
        outcome = '运气好——风没按对手的方向变。你也赢了。但要注意：这是赌博。';
      } else {
        outcome = '风偏向对手的航线——他追上来了。<b>你输了这一轮。</b>这正是 1983 美洲杯康纳犯的错。';
      }
    }
    const reveal = el(`<div class="reveal fadein mt-3 prose-soft text-[15px]">${outcome}</div>`);
    stage.appendChild(reveal);
    const next = btn('下一轮 →', 'btn-primary');
    next.onclick = () => { i++; render(); };
    const nb = el('<div class="mt-3"></div>');
    nb.appendChild(next);
    stage.appendChild(nb);
  }

  function finish() {
    const r = el(`
      <div class="reveal fadein space-y-2">
        <div class="font-serif text-lg">三轮结束</div>
        <div class="prose-soft text-[15px]">
          领先时跟随，本质是<b>把"方差"调到最小</b>——你不需要赢更多，只需要不输。
          落后时正好相反：你需要主动制造方差，押一条对手没走的路线，<b>否则注定输</b>。
        </div>
        <div class="prose-soft text-[15px]">
          这条规律到处可见：成熟公司模仿创业公司（戴尔抄苹果）、龙头预测员紧跟共识、
          领先候选人在辩论中复读对手。你的身位决定你的策略。
        </div>
      </div>
    `);
    stage.appendChild(r);
    const n = btn('解锁思维卡 · 继续 →', 'btn-accent');
    n.onclick = () => ctx.onComplete(score);
    const nb = el('<div class="mt-4"></div>');
    nb.appendChild(n);
    stage.appendChild(nb);
  }

  render();
}

// =================================================================
// L5 巴菲特困境 — Prisoner's Dilemma (one-shot)
// =================================================================
export function L5(container, ctx) {
  const wrap = el('<div class="space-y-4"></div>');
  const stage = el('<div></div>');
  wrap.append(scenario(ctx.level.intro), section('你的一票'), stage);
  container.appendChild(wrap);

  function render() {
    clear(stage);
    const note = el(`
      <div class="text-sm text-night-100/60 mb-2">
        提示：先想一下——如果你是共和党，你会怎么投？
      </div>
    `);
    const a = el(`<button class="option-btn"><b>投赞成</b> — 支持改革法案。</button>`);
    const b = el(`<button class="option-btn"><b>投反对</b> — 反对改革法案。</button>`);
    a.onclick = () => result('yes');
    b.onclick = () => result('no');
    stage.append(note, a, b);
  }

  function result(c) {
    // Opponent (Republican) plays "yes" — dominant strategy.
    const opp = 'yes';
    let txt;
    if (c === 'yes' && opp === 'yes') {
      txt = '<b>双方都投赞成</b> · 法案通过、改革成功——10 亿没出。<br/>怪富翁悄悄一笑，离开。';
    } else if (c === 'no' && opp === 'yes') {
      txt = '<b>你反对，对方赞成</b> · 法案通过（赞成票更多）。如果票数差不多，10 亿归共和党。你白白送出"未来十年的资源"。';
    } else if (c === 'yes' && opp === 'no') {
      txt = '<b>你赞成，对方反对</b> · 法案通过。10 亿归民主党——你赢得离谱。这就是为什么对方<b>不可能</b>选反对。';
    } else {
      txt = '<b>双方都反对</b> · 法案失败——但这就意味着10 亿要给"赞成票较多"的党。然而你们都没投赞成，法案没过……于是怪富翁的承诺并不触发。<br/>这看起来像最好的结果，但<b>它不稳定</b>——任何一方偷偷改投赞成，就能独吞 10 亿。';
    }
    const r = el(`<div class="reveal fadein prose-soft text-[15px]">${txt}</div>`);
    stage.appendChild(r);

    const matrix = el(`
      <div class="mt-5 overflow-x-auto">
        <table class="matrix">
          <thead>
            <tr>
              <th></th>
              <th>对方：赞成</th>
              <th>对方：反对</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th>你：赞成</th>
              <td>法案通过 · 0 / 0</td>
              <td class="good">你拿 10 亿 ✓</td>
            </tr>
            <tr>
              <th>你：反对</th>
              <td class="bad">对方拿 10 亿 ✗</td>
              <td>维持现状（暂时）</td>
            </tr>
          </tbody>
        </table>
        <div class="mt-4 text-[15px] prose-soft">
          看任意一行：<b>"赞成"在任何对方策略下都不差</b>。这就是"占优策略"。
          双方都被自己最好的选择推到法案通过的格子里——怪富翁<b>一分钱没花</b>。
        </div>
      </div>
    `);
    stage.appendChild(matrix);

    const n = btn('解锁思维卡 · 继续 →', 'btn-accent');
    n.onclick = () => ctx.onComplete({ vote: c });
    const nb = el('<div class="mt-4"></div>');
    nb.appendChild(n);
    stage.appendChild(nb);
  }

  render();
}

// =================================================================
// L6 混合出招 — Rock Paper Scissors vs adaptive AI
// =================================================================
export function L6(container, ctx) {
  const ROUNDS = 15;
  let round = 1;
  const history = []; // {h, a, outcome}
  const labels = { R: '石头', P: '布', S: '剪刀' };
  const emoji = { R: '✊', P: '✋', S: '✌️' };
  const beats = { R: 'S', P: 'R', S: 'P' };

  const wrap = el('<div class="space-y-4"></div>');
  const status = el('<div class="text-sm text-night-100/60"></div>');
  const choice = el('<div class="flex gap-2"></div>');
  const log = el('<div class="text-sm space-y-1 max-h-40 overflow-auto"></div>');
  const rBtn = btn('✊ 石头', 'btn-ghost');
  const pBtn = btn('✋ 布', 'btn-ghost');
  const sBtn = btn('✌️ 剪刀', 'btn-ghost');
  choice.append(rBtn, pBtn, sBtn);

  function aiPick() {
    // Markov-style: predict human next based on freq of (last -> next).
    if (history.length < 3) {
      // tiny early advantage: assume human is biased toward rock first
      return pick(['P', 'P', 'S', 'R']);
    }
    const last = history[history.length-1].h;
    const counts = { R: 1, P: 1, S: 1 }; // laplace
    for (let i = 1; i < history.length; i++) {
      if (history[i-1].h === last) {
        counts[history[i].h]++;
      }
    }
    const total = counts.R + counts.P + counts.S;
    // Also bias against repeats (humans tend not to repeat)
    if (history[history.length-1].h === history[history.length-2]?.h) {
      counts[history[history.length-1].h] *= 0.5;
    }
    const sorted = ['R','P','S'].sort((a,b)=>counts[b]-counts[a]);
    const predicted = sorted[0];
    return beats[predicted];
  }

  function play(h) {
    const a = aiPick();
    let outcome;
    if (h === a) outcome = 'tie';
    else if (beats[h] === a) outcome = 'win';
    else outcome = 'lose';
    history.push({ h, a, outcome });
    const color = outcome === 'win' ? 'green' : outcome === 'lose' ? 'red' : 'gray';
    log.prepend(el(`<div>${tag('第'+round+'局 · 你 '+emoji[h]+' vs 我 '+emoji[a]+' · '+(outcome==='win'?'你赢':outcome==='lose'?'你输':'平局'), color)}</div>`));
    round++;
    if (round > ROUNDS) finish();
    else refresh();
  }

  function refresh() {
    const w = history.filter(h=>h.outcome==='win').length;
    const l = history.filter(h=>h.outcome==='lose').length;
    const t = history.filter(h=>h.outcome==='tie').length;
    status.innerHTML = `第 <b>${round}</b>/${ROUNDS} 局 · 战绩 <b>${w}</b> 胜 <b>${l}</b> 负 <b>${t}</b> 平`;
  }

  function finish() {
    rBtn.disabled = true; pBtn.disabled = true; sBtn.disabled = true;
    const w = history.filter(h=>h.outcome==='win').length;
    const l = history.filter(h=>h.outcome==='lose').length;
    const t = history.filter(h=>h.outcome==='tie').length;
    // count repeats and pattern
    let repeats = 0;
    for (let i=1; i<history.length; i++) if (history[i].h===history[i-1].h) repeats++;
    const rep = el(`
      <div class="reveal fadein space-y-2 mt-2">
        <div class="font-serif text-lg">最终战绩：${w}胜 ${l}负 ${t}平</div>
        <div class="prose-soft text-[15px]">
          ${w > l + 2 ? '你赢了！很可能你确实让出招很难被预测——继续保持。'
            : l > w + 2 ? '我赢了。我从你前几手就开始学你的模式，越往后越准。'
            : '势均力敌——你大体在"看起来随机"的边缘。'}
        </div>
        <div class="text-[14px] text-night-100/60">
          连续重复出同一招：<b>${repeats}</b> 次（${ROUNDS-1} 次相邻对比中）。
          人类平均会比真随机少很多重复——这本身就是一个可被利用的模式。
        </div>
        <div class="prose-soft text-[15px]">
          AI 用了一个 <b>马尔可夫预测器</b>——它根据"你上一招"预测"你下一招"。
          只要你有任何模式，它就能扣 1/3 的命中提到 50%+ 的命中。
          真正的随机不是"看起来不规律"，而是<b>无法压缩</b>——只有外部随机源（骰子、秒钟末位）能做到。
        </div>
      </div>
    `);
    wrap.appendChild(rep);
    const n = btn('解锁思维卡 · 继续 →', 'btn-accent');
    n.onclick = () => ctx.onComplete({ w, l, t, repeats });
    const nb = el('<div class="mt-4"></div>');
    nb.appendChild(n);
    wrap.appendChild(nb);
  }

  rBtn.onclick = () => play('R');
  pBtn.onclick = () => play('P');
  sBtn.onclick = () => play('S');
  refresh();
  wrap.append(scenario(ctx.level.intro), section('开始对局（15 局）'), status, choice, log);
  container.appendChild(wrap);
}

// =================================================================
// L7 承诺装置 — Commitment device builder
// =================================================================
export function L7(container, ctx) {
  // user designs a commitment device: stake type, stake size, witness, deadline
  const choices = {
    stake: null,    // 'none'|'money_small'|'money_big'|'photo'|'bridge'
    witness: null,  // 'self'|'friend'|'public'
    deadline: null  // 'soft'|'firm'|'hardlocked'
  };
  const wrap = el('<div class="space-y-4"></div>');
  const stage = el('<div></div>');
  wrap.append(scenario(ctx.level.intro), section('设计你的承诺装置'), stage);
  container.appendChild(wrap);

  function render() {
    clear(stage);
    stage.appendChild(buildGroup('🪙 押注代价', 'stake', [
      { v: 'none', label: '不押注', weight: 0 },
      { v: 'money_small', label: '押 200 元（朋友保管）', weight: 1 },
      { v: 'money_big', label: '押一周工资', weight: 2 },
      { v: 'photo', label: '签合同：失败就播比基尼照片', weight: 3 },
      { v: 'bridge', label: '完全断退路（删除卸载、推荐信交底）', weight: 4 }
    ]));
    stage.appendChild(buildGroup('👀 谁知道', 'witness', [
      { v: 'self', label: '只有我自己', weight: 0 },
      { v: 'friend', label: '一两个朋友', weight: 1 },
      { v: 'public', label: '公开（社交媒体/家人/同事）', weight: 2 }
    ]));
    stage.appendChild(buildGroup('⏳ 触发机制', 'deadline', [
      { v: 'soft', label: '到期再说，可以延期', weight: 0 },
      { v: 'firm', label: '到期自动结算，不接受借口', weight: 1 },
      { v: 'hardlocked', label: '到期由第三方自动执行（无需我同意）', weight: 2 }
    ]));

    const sim = btn('运行模拟 · 看成功率', 'btn-accent');
    sim.onclick = simulate;
    const wrapBtn = el('<div class="mt-2"></div>');
    wrapBtn.appendChild(sim);
    stage.appendChild(wrapBtn);
  }

  function buildGroup(title, key, options) {
    const grp = el(`<div class="space-y-2"><div class="font-medium">${title}</div></div>`);
    options.forEach(opt => {
      const b = el(`<button class="option-btn">${opt.label}</button>`);
      if (choices[key] === opt.v) b.classList.add('picked');
      b.onclick = () => { choices[key] = opt.v; choices[key + '_w'] = opt.weight; render(); };
      grp.appendChild(b);
    });
    return grp;
  }

  function simulate() {
    if (!choices.stake || !choices.witness || !choices.deadline) {
      const warn = el('<div class="text-gold-400 text-sm mt-2">请把三项都选了再模拟</div>');
      stage.appendChild(warn);
      return;
    }
    const score = (choices.stake_w || 0) + (choices.witness_w || 0) + (choices.deadline_w || 0);
    // base 30%, max additional 60%, capped 92%
    const pSuccess = Math.min(0.92, 0.30 + score * 0.085);
    const label = pSuccess > 0.8 ? '高' : pSuccess > 0.55 ? '中' : '低';
    const txt = `
      <div class="reveal fadein space-y-2">
        <div class="font-serif text-lg">估算成功率 · <b>${Math.round(pSuccess*100)}%</b>（${label}）</div>
        <div class="prose-soft text-[15px]">
          ${pSuccess > 0.8
            ? '这是一个真正"自我捆绑"的承诺装置。即使未来的你想偷懒，也无法单方面解锁。'
            : pSuccess > 0.55
            ? '已经在起作用，但"未来的你"仍有几个空子可钻。考虑把退路再堵一层。'
            : '基本只是一个良好的愿望。代价、见证、不可撤销——至少要中一项。'}
        </div>
        <div class="prose-soft text-[15px]">
          奥德修斯不是说"我不会去听海妖的歌"——他<b>命令水手把自己绑在桅杆上</b>。
          科尔特斯不是说"我们要打赢"——他<b>烧了所有船</b>，让 600 人没有退路。
          承诺的力量不在于决心，在于"我让未来的我无法选择"。
        </div>
      </div>
    `;
    const r = el(txt);
    stage.appendChild(r);
    const n = btn('解锁思维卡 · 继续 →', 'btn-accent');
    n.onclick = () => ctx.onComplete({ design: choices, p: pSuccess });
    const nb = el('<div class="mt-4"></div>');
    nb.appendChild(n);
    stage.appendChild(nb);
  }

  render();
}

// =================================================================
// L8 重复囚徒困境 — Iterated PD
// =================================================================
export function L8(container, ctx) {
  // Two opponents in sequence: random/grim/TFT, but for simplicity use TFT then ALLD.
  // Player plays 10 rounds vs each. Show payoff over time.
  const opponents = [
    { name: 'A (老好人)', desc: '总是合作（不论你怎么做）', fn: (h)=>'C' },
    { name: 'B (恶霸)', desc: '总是背叛', fn: (h)=>'D' },
    { name: 'C (以牙还牙)', desc: '第一步合作，之后复制你的上一步', fn: (h)=>h.length===0?'C':h[h.length-1].player }
  ];
  let oppIdx = 0;
  let round = 1;
  const ROUNDS = 8;
  let history = [];
  let totals = { player: 0, opp: 0 };
  let pastResults = [];

  const wrap = el('<div class="space-y-4"></div>');
  const status = el('<div class="text-sm text-night-100/60"></div>');
  const oppInfo = el('<div class="text-sm"></div>');
  const log = el('<div class="text-sm space-y-1 max-h-44 overflow-auto"></div>');
  const choice = el('<div class="flex gap-2"></div>');
  const cBtn = btn('🤝 合作', 'btn-primary');
  const dBtn = btn('🔪 背叛', 'btn-ghost');
  choice.append(cBtn, dBtn);

  function payoff(p, o) {
    if (p==='C' && o==='C') return [3,3];
    if (p==='C' && o==='D') return [0,5];
    if (p==='D' && o==='C') return [5,0];
    return [1,1];
  }

  function start() {
    history = [];
    totals = { player: 0, opp: 0 };
    round = 1;
    clear(log);
    refresh();
  }

  function refresh() {
    const o = opponents[oppIdx];
    oppInfo.innerHTML = `当前对手：<b>${o.name}</b> · ${o.desc}（你不会被告知—这里我们告诉你方便学习）`;
    status.innerHTML = `第 <b>${round}</b>/${ROUNDS} 局 · 你 <b>${totals.player}</b> 分 · 对方 <b>${totals.opp}</b> 分`;
  }

  function play(p) {
    const o = opponents[oppIdx].fn(history);
    const [pp, op] = payoff(p, o);
    totals.player += pp; totals.opp += op;
    history.push({ player: p, opp: o, pp, op });
    const color = pp >= op ? 'green' : 'red';
    log.prepend(el(`<div>${tag('第'+round+'局 · 你'+(p==='C'?'合作':'背叛')+' / TA'+(o==='C'?'合作':'背叛')+' · +'+pp+' / +'+op, color)}</div>`));
    round++;
    if (round > ROUNDS) endMatch();
    else refresh();
  }

  function endMatch() {
    pastResults.push({ opp: opponents[oppIdx].name, totals: { ...totals } });
    cBtn.disabled = true; dBtn.disabled = true;
    const r = el(`
      <div class="reveal fadein mt-2 prose-soft text-[15px]">
        对手 ${opponents[oppIdx].name} 结束：你 <b>${totals.player}</b> / 对方 <b>${totals.opp}</b>。
        ${oppIdx < opponents.length-1 ? '准备好换下一个对手了吗？' : ''}
      </div>
    `);
    wrap.appendChild(r);
    if (oppIdx < opponents.length - 1) {
      const next = btn('下一位对手 →', 'btn-primary');
      next.onclick = () => {
        oppIdx++;
        cBtn.disabled = false; dBtn.disabled = false;
        r.remove(); next.remove();
        start();
      };
      const nb = el('<div class="mt-3"></div>'); nb.appendChild(next);
      wrap.appendChild(nb);
    } else {
      finishAll();
    }
  }

  function finishAll() {
    const allMine = pastResults.reduce((s,r)=>s+r.totals.player, 0);
    const allOpp = pastResults.reduce((s,r)=>s+r.totals.opp, 0);
    const rep = el(`
      <div class="reveal fadein mt-4 space-y-2">
        <div class="font-serif text-lg">三轮总成绩：你 ${allMine} · 对手累计 ${allOpp}</div>
        <ul class="text-[14px] text-night-100/60 list-disc pl-5">
          ${pastResults.map(r=>`<li>${r.opp}：你 ${r.totals.player} / 对方 ${r.totals.opp}</li>`).join('')}
        </ul>
        <div class="prose-soft text-[15px]">
          单次博弈中，"背叛"是占优策略——你能多拿 2 分。
          但博弈一旦<b>重复</b>，故事完全不一样：背叛恶霸 B 没区别（他始终背叛），
          背叛老好人 A 你大赚（但只能赚一次）；
          面对<b>以牙还牙的 C</b>，<b>合作得分最高</b>——一开始背叛会引发对方一直背叛，越往后越亏。
        </div>
        <div class="prose-soft text-[15px]">
          阿克塞尔罗德的电脑锦标赛验证了：<b>简单的"以牙还牙"</b>击败了所有复杂策略。
          它的四个秘诀：<b>善意 · 报复 · 宽恕 · 清晰</b>。
          人与人之间几乎所有合作（家庭、生意、外交）都建立在"会重复见面"这件事上。
        </div>
      </div>
    `);
    wrap.appendChild(rep);
    const n = btn('解锁思维卡 · 继续 →', 'btn-accent');
    n.onclick = () => ctx.onComplete({ total: allMine, history: pastResults });
    const nb = el('<div class="mt-4"></div>');
    nb.appendChild(n);
    wrap.appendChild(nb);
  }

  cBtn.onclick = () => play('C');
  dBtn.onclick = () => play('D');
  refresh();
  wrap.append(scenario(ctx.level.intro), section('对局开始'), oppInfo, status, choice, log);
  container.appendChild(wrap);
}

// =================================================================
// L9 赢家的诅咒 — Auction / adverse selection
// =================================================================
export function L9(container, ctx) {
  // 6 deals offered to user. Each has a true value (hidden). The offering party knows the value
  // and will only offer when they win.
  const deals = [
    { name: '一份外汇期货合约',          accept: '对方提议' },
    { name: '一辆 5 年的二手车',         accept: '车主主动找你' },
    { name: '一家挂牌公司的股票',        accept: '某基金经理"看好"力荐' },
    { name: '硬币正反猜（赌 100 元）',   accept: '陌生人主动挑战' },
    { name: '稀有邮票拍卖',              accept: '你赢了最高价' },
    { name: '雇主开出的薪资 offer',      accept: '猎头说"机会难得"' }
  ];
  let i = 0;
  const choices = [];
  const wrap = el('<div class="space-y-4"></div>');
  const stage = el('<div></div>');
  wrap.append(scenario(ctx.level.intro), section('6 个赌局 · 你接不接？'), stage);
  container.appendChild(wrap);

  function render() {
    clear(stage);
    if (i >= deals.length) { finish(); return; }
    const d = deals[i];
    const s = el(`<div class="scenario">第 ${i+1}/6 · <b>${d.name}</b> — ${d.accept}。</div>`);
    const a = el(`<button class="option-btn"><b>接受</b> — 看上去是个机会。</button>`);
    const b = el(`<button class="option-btn"><b>谢绝</b> — 我没有比对方更好的信息。</button>`);
    a.onclick = () => decide(true);
    b.onclick = () => decide(false);
    stage.append(s, a, b);
  }

  function decide(accepted) {
    // Simulate: 70% of offered deals are bad for you (because offering party has private info).
    const isBad = Math.random() < 0.72;
    choices.push({ deal: deals[i].name, accepted, isBad });
    const outcome = accepted
      ? (isBad
        ? '✗ 你接了。一周后发现：对方早知道这笔交易对自己只会更糟才推给你。'
        : '✓ 你接了，恰好是少数对你有利的——但这是运气，不是判断。')
      : (isBad
        ? '✓ 你没接。事后看，对方确实是想转嫁风险给你。'
        : '✗ 你没接。事后看这笔确实是好事——但你<b>没有理由</b>事先知道。'
      );
    const r = el(`<div class="reveal fadein mt-3 prose-soft text-[15px]">${outcome}</div>`);
    stage.appendChild(r);
    const next = btn('下一个 →', 'btn-primary');
    next.onclick = () => { i++; render(); };
    const nb = el('<div class="mt-3"></div>'); nb.appendChild(next);
    stage.appendChild(nb);
  }

  function finish() {
    const acc = choices.filter(c=>c.accepted);
    const accBad = acc.filter(c=>c.isBad).length;
    const r = el(`
      <div class="reveal fadein space-y-2">
        <div class="font-serif text-lg">6 个赌局结束</div>
        <div class="text-[14px] text-night-100/60">
          你接了 <b>${acc.length}</b> 个 · 其中 <b>${accBad}</b> 个对你不利。
        </div>
        <div class="prose-soft text-[15px]">
          在零和场景里，对方<b>主动找你交易</b>本身就是信息：他认为他比你聪明。
          如果你没有信息优势、也没有保险需求，<b>拒绝</b>就是最优解。
          这条规则覆盖：期货、外汇、二级期权、二手大件、被拉去打的扑克局、人才市场的"机会难得"。
        </div>
        <div class="prose-soft text-[15px]">
          推论："赢家的诅咒"——拍卖中出价<b>最高</b>意味着其他所有人都觉得这东西不值。
          除非你有特殊估值，否则赢了拍卖很可能就是亏。
        </div>
      </div>
    `);
    stage.appendChild(r);
    const n = btn('解锁思维卡 · 继续 →', 'btn-accent');
    n.onclick = () => ctx.onComplete({ accepted: acc.length, lostBad: accBad });
    const nb = el('<div class="mt-4"></div>'); nb.appendChild(n);
    stage.appendChild(nb);
  }

  render();
}

// =================================================================
// L10 出租车 — Larger game
// =================================================================
export function L10(container, ctx) {
  const steps = [
    {
      q: '你上车前，司机说"美国朋友别打表"。你的第一反应？',
      opts: [
        { t: '直接相信他，不打表', good: false, why: '他没有理由让你便宜——这是钩子。' },
        { t: '坚持打表，理由是"我习惯打表"', good: true, why: '这是表面正确的选择——但你忽略了：他可能不打算配合。' },
        { t: '不上车，再找一辆', good: true, why: '可行。但深夜可能没车，机会成本不低。' }
      ]
    },
    {
      q: '车开出去 5 分钟，你才发现司机根本没打表，他笑着说"放心便宜算"。你怎么办？',
      opts: [
        { t: '现在要求他打表', good: true, why: '正确但<b>晚了</b>——你已经在他的车里，谈判筹码已经流失。' },
        { t: '算了，到了再说', good: false, why: '这正是司机想要的——他在拖时间，等你下车前都没问价。' },
        { t: '立刻让他停车，下车', good: true, why: '最强动作，但深夜未必可行。' }
      ]
    },
    {
      q: '到了酒店，司机要 2500 谢克尔（约合 27 美元）。你还价 2200。司机突然脸色一变。你下一步？',
      opts: [
        { t: '坚持 2200，下车', good: false, why: '你忘了车门是他控制的。下不下得了车不由你。' },
        { t: '直接付 2500，下车', good: true, why: '500 谢克尔（约 5 美元）换 3 分钟不快——便宜的解决。' },
        { t: '语气放软，付 2300 给他留面子', good: true, why: '认知到这不只是钱的博弈——是面子的博弈。' }
      ]
    },
    {
      q: '事后回想，这场博弈中你最大的失误是什么？',
      opts: [
        { t: '没算清楚 300 谢克尔是不是值得争', good: true, why: '机会成本视角对了。' },
        { t: '把对方当成"理性收益函数"而不是有情绪、有家庭、有妻子在副驾的人', good: true, why: '✓ 这就是这一关的核心。' },
        { t: '没在上车前问价', good: true, why: '战术正确，但你已经修复不了上一步。' }
      ]
    }
  ];
  let i = 0;
  const wrap = el('<div class="space-y-4"></div>');
  const stage = el('<div></div>');
  wrap.append(scenario(ctx.level.intro), section('4 个小决策'), stage);
  container.appendChild(wrap);

  function render() {
    clear(stage);
    if (i >= steps.length) { finish(); return; }
    const s = steps[i];
    const head = el(`<div class="font-medium">第 ${i+1}/4 步：${s.q}</div>`);
    stage.appendChild(head);
    s.opts.forEach((o, idx) => {
      const b = el(`<button class="option-btn">${o.t}</button>`);
      b.onclick = () => {
        b.classList.add(o.good ? 'correct' : 'wrong');
        const r = el(`<div class="reveal fadein mt-3 prose-soft text-[15px]">${o.why}</div>`);
        stage.appendChild(r);
        const next = btn('下一步 →', 'btn-primary');
        next.onclick = () => { i++; render(); };
        const nb = el('<div class="mt-3"></div>'); nb.appendChild(next);
        stage.appendChild(nb);
        // disable other buttons
        stage.querySelectorAll('.option-btn').forEach(btn => btn.disabled = true);
      };
      stage.appendChild(b);
    });
  }

  function finish() {
    const r = el(`
      <div class="reveal fadein space-y-2">
        <div class="font-serif text-lg">真实结局</div>
        <div class="prose-soft text-[15px]">
          司机锁了车门，把两位经济学家原路拉回出发点，冷笑着说："你们 2200 谢克尔自己走回去吧。"
          他们再叫一辆车回酒店，<b>正好花了 2200</b>——但损失了一小时、体面，
          以及一份关于"博弈论"的天真。
        </div>
        <div class="prose-soft text-[15px]">
          本书 10 章的总结：<br/>
          1. 你<b>以为</b>的博弈，几乎总是更大博弈的一段；<br/>
          2. 对手不是变量——他有名字、情绪、家庭、面子、长期记忆；<br/>
          3. 真正的策略思维不是"算清收益矩阵"，而是<b>永远先站到桌子另一头去看一眼。</b>
        </div>
      </div>
    `);
    stage.appendChild(r);
    const n = btn('完成 · 解锁最后一张卡 →', 'btn-accent');
    n.onclick = () => ctx.onComplete({ done: true });
    const nb = el('<div class="mt-4"></div>'); nb.appendChild(n);
    stage.appendChild(nb);
  }

  render();
}

export const LEVEL_FNS = { L1, L2, L3, L4, L5, L6, L7, L8, L9, L10 };
