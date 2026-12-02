/* ============================================================
   ui.js v5 — 暗色液态玻璃席位矩阵 + 停靠夜序工作台
   宽屏：左侧席位矩阵 / 右侧 38% 工作台；窄屏：上矩阵 / 下工作台
   v5 修复：官方reminders挂载 / 选人即时参考 / 水手醉酒流转 /
            逐角色选人合法性 / 夜晚死亡结算强制确认 / 处决按钮吸附 /
            夜晚可开玩家面板（选人暂停恢复）/ 胜负条件提示
   原则：魔典永不被遮罩盖住；夜序保持阻塞逻辑；提示标记受来源校验。
   ============================================================ */
window.BOTC = window.BOTC || {};

BOTC.UI = (function () {
  'use strict';

  var E = BOTC.Engine;
  var R = BOTC.Rules;
  var LS_KEY = 'botc-grimoire-v1';

  var App = {
    state: null,
    setup: null,
    wbMode: 'day',        // day | night | nightDone | edit | picker | manage
    wbReturn: 'day',
    editSeat: null,
    picker: null,
    sheetPicker: null,
    pick: null,           // 席位选人会话 { max, excludeSeat, allowDead, cls, seats:[], onChange }
    pickSuspended: false, // 夜晚暂停选人，改为点击开玩家面板
    nightCtx: null,
    confirmExe: null,
    confirmReset: false,
    confirmEnd: null,     // 'good' | 'evil' | null
    winPrompt: null,      // 事件触发的结局提示（如圣徒被处决）
    winPromptDismissed: '',
    rhPicking: false,
    importError: '',
  };

  /* ---------------- 逐角色选人合法性规则 ----------------
     官方规则依据：
     - 僧侣："除你以外的一名玩家"，守护只对存活玩家有意义 → 排自己 + 仅存活
     - 水手："选择一名玩家"（可含自己），仅存活玩家
     - 投毒者/小恶魔/占卜师/管家/官员/窃贼：官方均可选择已死亡玩家
     - 守鸦人：可选择任意玩家（含死者） */
  var TARGET_RULES = {
    monk:         { excludeSelf: true,  allowDead: false },
    sailor:       { excludeSelf: false, allowDead: false },
    butler:       { excludeSelf: true,  allowDead: true },
    thief:        { excludeSelf: true,  allowDead: true },
    bureaucrat:   { excludeSelf: true,  allowDead: true },
    poisoner:     { excludeSelf: false, allowDead: true },
    imp:          { excludeSelf: false, allowDead: true },
    fortuneteller:{ excludeSelf: false, allowDead: true },
    ravenkeeper:  { excludeSelf: false, allowDead: true },
    /* —— 黯月初升 / 梦殒春宵：官方文本明确"存活玩家"的目标限制与选人数量 —— */
    snakecharmer: { excludeSelf: false, allowDead: false, max: 1 }, // 舞蛇人：选择一名存活玩家
    exorcist:     { excludeSelf: false, allowDead: false, max: 1 }, // 驱魔人：须与昨晚不同（单独拦截）
    innkeeper:    { excludeSelf: false, allowDead: false, max: 2 }, // 旅店老板：选择两名存活玩家
    moonchild:    { excludeSelf: false, allowDead: false, max: 1 }, // 月之子：公开选择一名存活玩家
    chambermaid:  { excludeSelf: true,  allowDead: true,  max: 2 }, // 侍女：选 2 人（可含死人）
    gambler:      { excludeSelf: false, allowDead: false, max: 1 }, // 赌徒：选 1 名存活玩家
    professor:    { excludeSelf: false, allowDead: true,  max: 1, onlyDead: true }, // 教授：选 1 名【已死亡】玩家
    godfather:    { excludeSelf: false, allowDead: false, max: 1 }, // 教父夜动：选 1 名存活玩家
    devilsadvocate:{ excludeSelf: false, allowDead: false, max: 1 }, // 魔鬼代言人：选 1 名存活玩家
    assassin:     { excludeSelf: false, allowDead: false, max: 1 }, // 刺客：选 1 名存活玩家
    pukka:        { excludeSelf: false, allowDead: false, max: 1 },
    shabaloth:    { excludeSelf: false, allowDead: false, max: 2 },
    po:           { excludeSelf: false, allowDead: false, max: 3 },
    zombuul:      { excludeSelf: false, allowDead: false, max: 1 },
    fanggu:       { excludeSelf: false, allowDead: false, max: 1 },
    vigormortis:  { excludeSelf: false, allowDead: false, max: 1 },
    nodashii:     { excludeSelf: false, allowDead: false, max: 1 },
    vortox:       { excludeSelf: false, allowDead: false, max: 1 },
    witch:        { excludeSelf: false, allowDead: false, max: 1 },
    cerenovus:    { excludeSelf: false, allowDead: false, max: 1 },
    pithag:       { excludeSelf: false, allowDead: false, max: 1 },
    eviltwin:     { excludeSelf: true,  allowDead: false, max: 1 }, // 镜像双子：选善良双子
    seamstress:   { excludeSelf: true,  allowDead: true,  max: 2 }, // 女裁缝：选另外 2 人
    dreamer:      { excludeSelf: true,  allowDead: false, max: 1, noTravelers: true }, // 筑梦师：排自己及旅行者
    sage:         { excludeSelf: false, allowDead: true,  max: 2 }, // 贤者：选 2 人组信息
    courtier:     { excludeSelf: false, allowDead: true,  max: 0 }, // 侍臣：选角色不选人
    philosopher:  { excludeSelf: false, allowDead: true,  max: 0 }, // 哲学家：选角色不选人
    gossip:       { excludeSelf: false, allowDead: false, max: 1 }, // 造谣错误：选 1 名存活玩家
    grandmother:  { excludeSelf: true,  allowDead: false, max: 1 }, // 祖母：选 1 名存活玩家作为孙子
  };
  function targetRule(roleId) {
    var r = TARGET_RULES[roleId] || {};
    return {
      excludeSelf: !!r.excludeSelf,
      allowDead: r.allowDead != null ? r.allowDead : false,
      onlyDead: !!r.onlyDead,
      noTravelers: !!r.noTravelers,
      max: r.max != null ? r.max : 2,
    };
  }
  /* 角色技能卡（玩家面板用）：阵营 + 技能全文 + 折叠夜间提示词 */
  function abilityCard(r, note) {
    var card = el('div', 'ability-card team-' + r.team);
    var html = '<div class="ac-head"><span class="ac-team">' + (BOTC.TEAM_NAMES[r.team] || r.team) + '</span>' +
      (r.nameEn ? '<span class="ac-en">' + esc(r.nameEn) + '</span>' : '') + '</div>' +
      '<div class="ac-text">' + esc(r.ability || '（该角色无技能描述）') + '</div>';
    if (note) html += '<div class="ac-note">' + esc(note) + '</div>';
    card.innerHTML = html;
    if (r.firstNightReminder || r.otherNightReminder) {
      var det = el('details', 'ac-reminders');
      det.appendChild(el('summary', '', '🌙 说书人夜间提示词（点开核对）'));
      if (r.firstNightReminder) det.appendChild(el('div', 'acr-line', '<b>首夜</b>　' + esc(r.firstNightReminder)));
      if (r.otherNightReminder) det.appendChild(el('div', 'acr-line', '<b>常夜</b>　' + esc(r.otherNightReminder)));
      card.appendChild(det);
    }
    return card;
  }

  /* ---------------- 工具 ---------------- */
  function $(sel) { return document.querySelector(sel); }
  function el(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function save() {
    if (App.state) {
      R.reconcile(App.state);
      try { localStorage.setItem(LS_KEY, JSON.stringify(App.state)); } catch (e) {}
    }
  }
  function normalizeState(s) {
    if (!s || !s.players) return null;
    s.legendaries = s.legendaries || [];
    s.script = s.script || 'tb';
    s.gameOver = s.gameOver || null;
    s.nightWoken = s.nightWoken || [];              // 今晚实际被唤醒名单（侍女/数学家）
    s.mastermindFinalDay = s.mastermindFinalDay || null; // 主谋：额外最后一日（第 N 天）
    s.fangguJumped = !!s.fangguJumped;              // 方古：转化"限一次"全场标记
    s.nightSuppressed = s.nightSuppressed || {};
    s.mathEvents = s.mathEvents || [];
    s.roleHistory = s.roleHistory || [];
    s.jugglerGuesses = s.jugglerGuesses || [];
    s.players.forEach(function (p) {
      p.statuses = p.statuses || {};
      if (typeof p.statuses.drunk !== 'boolean') p.statuses.drunk = false;
      if (typeof p.statuses.diedToday !== 'boolean') p.statuses.diedToday = false;
      if (typeof p.statuses.diedTonight !== 'boolean') p.statuses.diedTonight = false;
      p.poisonBy = p.poisonBy || null;              // 兼容旧存档的单一毒源字段
      p.poisonSources = p.poisonSources || {};
      if (p.statuses.poisoned && !Object.keys(p.poisonSources).length) {
        p.poisonSources[p.poisonBy || 'manual'] = true;
      }
      p.fabledMarks = p.fabledMarks || [];
      p.extraMarks = p.extraMarks || [];
      p.zombieFakedDeath = !!p.zombieFakedDeath;
      if (p.statuses.protectedTonight && !p.protectBy) {
        p.protectBy = E.sourceInPlay(s, 'monk') ? 'monk' :
          (E.sourceInPlay(s, 'innkeeper') ? 'innkeeper' : 'manual');
      }
      if (!p.statuses.protectedTonight) p.protectBy = null;
      if (p.extraMarks.some(function (m) { return m.key === 'minstrelbrew'; }) && p.minstrelUntil == null) {
        p.minstrelUntil = (s.dayCount || 0) + 1; // 旧存档宽限一个完整昼夜
      }
      p.isTraveler = !!p.isTraveler;
      p.travelerAlignment = p.travelerAlignment || null;
      p.deathCause = p.deathCause || null;
    });
    s.log = s.log || [];
    s.historyStack = s.historyStack || [];
    s.dayDeathCount = s.dayDeathCount || 0;
    s.nominations = s.nominations || [];
    return s;
  }
  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      return normalizeState(JSON.parse(raw));
    } catch (e) { return null; }
  }
  function clearSave() { try { localStorage.removeItem(LS_KEY); } catch (e) {} }
  function stripTags(html) {
    var d = document.createElement('div'); d.innerHTML = html;
    return d.textContent || '';
  }
  /* 「N号」或「N号·昵称」（自定义昵称时才显示） */
  function fmtPlayer(p) {
    return E.isDefaultName(p) ? (p.seat + '号') : (p.seat + '号·' + p.name);
  }
  function scriptName(id) {
    var s = BOTC.scriptById(id);
    return s ? s.meta.name : id;
  }

  /* ============================================================
     顶部栏
     ============================================================ */
  function renderTopbar() {
    var badge = $('#tb-phase');
    if (!App.state) { badge.textContent = '开局配置'; badge.className = 'phase-badge'; return; }
    var s = App.state;
    if (s.gameOver) {
      badge.textContent = '已结束 · ' + (s.gameOver === 'good' ? '善良胜利' : '邪恶胜利');
      badge.className = 'phase-badge over';
    } else if (s.phase === 'night') {
      badge.textContent = '第 ' + s.nightCount + ' 夜' + (E.nightType(s) === 'first' ? '·首夜' : '');
      badge.className = 'phase-badge night';
    } else {
      badge.textContent = '第 ' + s.dayCount + ' 天';
      badge.className = 'phase-badge';
    }
  }

  /* ============================================================
     RolePicker —— 搜索式角色选择器（全局复用，无原生 select）
     ============================================================ */
  function roleMatches(r, q) {
    if (!q) return true;
    q = q.trim().toLowerCase();
    if (!q) return true;
    /* 统一走拼音模块：官中名 / 英文名 / id / 拼音首字母（词组映射 ∪ 逐字生成） */
    if (BOTC.Pinyin && BOTC.Pinyin.matchRole(r, q)) return true;
    return !!(r.py && r.py.indexOf(q) === 0);
  }

  function renderPickerInto(container, cfg, closeFn) {
    container.innerHTML = '';
    var rp = el('div', 'rp');
    var state = { q: '', team: cfg.onlyTeam || 'all' };
    var pool = cfg.pool ||
      (cfg.fabled ? BOTC.allFabled() : BOTC.activeRoles().filter(function (r) { return r.team !== 'traveler'; }));

    var head = el('div', 'ps-head');
    head.appendChild(el('div', 'ps-title', esc(cfg.title || '选择角色')));
    var close = el('button', 'back-btn', '✕ 返回'); close.type = 'button';
    close.addEventListener('click', closeFn);
    head.appendChild(close);
    rp.appendChild(head);

    var sWrap = el('div', 'rp-searchwrap');
    var search = el('input', 'rp-search');
    search.type = 'text';
    search.placeholder = '搜索：中文 / 拼音首字母 / 英文（如 xyf 找洗衣妇）';
    var clearB = el('button', 'rp-clear', '✕'); clearB.type = 'button'; clearB.title = '清空搜索';
    clearB.addEventListener('click', function () {
      search.value = ''; state.q = ''; drawGrid(); search.focus();
    });
    sWrap.appendChild(search);
    sWrap.appendChild(clearB);
    rp.appendChild(sWrap);

    /* 拼音表未加载时的兜底入口：一键选择本地 pinyin.txt */
    if (BOTC.Pinyin && !BOTC.Pinyin.isReady()) {
      var pyRow = el('div', 'rp-pyload');
      pyRow.appendChild(el('span', 'rp-pyload-tip',
        '拼音表未加载，首字母搜索仅覆盖常用词组。选择本地 pinyin.txt 后支持全字库：'));
      var pyBtn = el('button', 'btn btn-ghost', '📂 选择 pinyin.txt'); pyBtn.type = 'button';
      var pyFile = el('input'); pyFile.type = 'file';
      pyFile.accept = '.txt,text/plain'; pyFile.style.display = 'none';
      pyBtn.addEventListener('click', function () { pyFile.click(); });
      pyFile.addEventListener('change', function () {
        if (!pyFile.files || !pyFile.files[0]) return;
        pyBtn.disabled = true; pyBtn.textContent = '解析中…';
        BOTC.Pinyin.loadFromFile(pyFile.files[0]).then(function (n) {
          pyRow.innerHTML = '';
          pyRow.classList.add('ok');
          pyRow.appendChild(el('span', '', '✅ 拼音表已加载（' + n + ' 字），全字库首字母搜索已启用'));
          drawGrid();
        }).catch(function (err) {
          pyBtn.disabled = false; pyBtn.textContent = '📂 选择 pinyin.txt';
          window.alert((err && err.message) || '拼音表解析失败');
        });
      });
      pyRow.appendChild(pyBtn);
      pyRow.appendChild(pyFile);
      rp.appendChild(pyRow);
    }

    var tabs = el('div', 'rp-tabs');
    var teamsInPool = ['all'];
    pool.forEach(function (r) { if (teamsInPool.indexOf(r.team) < 0) teamsInPool.push(r.team); });
    teamsInPool.forEach(function (t) {
      if (cfg.fabled && t !== 'all' && t !== 'fabled') return;
      if (cfg.onlyTeam && t !== cfg.onlyTeam) return;
      var b = el('button', 'rp-tab' + (state.team === t ? ' on' : ''),
        t === 'all' ? '全部' : (BOTC.TEAM_NAMES[t] || t));
      b.type = 'button';
      b.addEventListener('click', function () {
        state.team = t;
        Array.prototype.forEach.call(tabs.children, function (c) { c.classList.remove('on'); });
        b.classList.add('on');
        drawGrid();
      });
      tabs.appendChild(b);
    });
    rp.appendChild(tabs);

    var grid = el('div', 'rp-grid');
    rp.appendChild(grid);

    function drawGrid() {
      grid.innerHTML = '';
      var inPlay = {};
      (cfg.inPlayIds || []).forEach(function (id) { inPlay[id] = 1; });
      var list = pool.filter(function (r) {
        return (state.team === 'all' || r.team === state.team) && roleMatches(r, state.q);
      });
      if (!list.length) { grid.appendChild(el('div', 'rp-empty', '没有匹配的角色')); return; }
      list.forEach(function (r) {
        var item = el('button', 'rp-item' + (r.team === 'fabled' ? ' team-fabled' : ' team-' + r.team), '');
        item.type = 'button';
        item.innerHTML =
          (inPlay[r.id] ? '<span class="ri-inplay">' + (cfg.fabled ? '已添加' : '在场') + '</span>' : '') +
          '<span class="ri-name">' + esc(r.name) +
          (r.nameEn ? '<span class="ri-en">' + esc(r.nameEn) + '</span>' : '') + '</span>' +
          '<span class="ri-ability">' + esc(r.ability) + '</span>';
        item.addEventListener('click', function () { cfg.onPick(r.id); });
        grid.appendChild(item);
      });
    }
    search.addEventListener('input', function () { state.q = search.value; drawGrid(); });
    drawGrid();
    container.appendChild(rp);
    setTimeout(function () { search.focus(); }, 60);
  }

  function openWbPicker(cfg) {
    App.wbReturn = (App.wbMode === 'picker') ? App.wbReturn : App.wbMode;
    App.wbMode = 'picker';
    App.picker = cfg;
    renderWorkbench();
  }
  function openSheetPicker(cfg) {
    App.sheetPicker = cfg;
    var sheet = $('#picker-sheet');
    sheet.classList.remove('hidden');
    renderPickerInto(sheet, cfg, closeSheetPicker);
  }
  function closeSheetPicker() {
    App.sheetPicker = null;
    $('#picker-sheet').classList.add('hidden');
  }

  /* ============================================================
     席位矩阵（暗色液态玻璃）
     ============================================================ */
  function ghostVotesLeft(s) {
    return s.players.filter(function (p) { return !p.alive && !p.ghostVoteUsed; }).length;
  }
  function currentWakeSeat(s) {
    if (s.phase !== 'night') return null;
    var st = E.currentStep(s);
    return (st && st.kind === 'role') ? st.seat : null;
  }

  function renderBoard() {
    var s = App.state;

    /* —— 状态摘要条 —— */
    var bar = $('#status-bar');
    bar.innerHTML = '';
    var phaseText = s.gameOver
      ? '已结束 · ' + (s.gameOver === 'good' ? '😇 善良胜利' : '😈 邪恶胜利')
      : (s.phase === 'night'
        ? '第 ' + s.nightCount + ' 夜' + (E.nightType(s) === 'first' ? ' · 首夜' : '')
        : '第 ' + s.dayCount + ' 天 · 白天');
    bar.appendChild(el('span', 'sb-phase', phaseText));
    bar.appendChild(el('span', 'sb-stats',
      '《' + esc(scriptName(s.script)) + '》 · 存活 ' + E.aliveCount(s) + '/' + s.players.length +
      ' · 幽灵票余 ' + ghostVotesLeft(s)));
    bar.appendChild(el('span', 'sb-spacer', ''));
    if (!s.gameOver) {
      if (s.phase === 'day') {
        var bN = el('button', 'sb-btn primary', '🌙 入夜'); bN.type = 'button';
        bN.addEventListener('click', enterNight);
        bar.appendChild(bN);
      } else {
        var pending = E.pendingSteps(s).length;
        var bD = el('button', 'sb-btn amber', '☀ 白天'); bD.type = 'button';
        bD.disabled = pending > 0;
        bD.title = pending ? '夜序未完成，暂不可进入白天' : '结算今夜死亡并进入白天';
        bD.addEventListener('click', requestEnterDay);
        bar.appendChild(bD);
      }
    }
    var bU = el('button', 'sb-btn', '↩ 撤回'); bU.type = 'button';
    bU.disabled = !s.historyStack.length;
    bU.addEventListener('click', doUndo);
    bar.appendChild(bU);
    var bRv = el('button', 'sb-btn', '📋 复盘'); bRv.type = 'button';
    bRv.title = '赛后复盘（底牌总览 / 时间轴 / 导出战报）';
    bRv.addEventListener('click', openReview);
    bar.appendChild(bRv);
    var bM = el('button', 'sb-btn', '⚙️ 管理'); bM.type = 'button';
    bM.addEventListener('click', function () {
      App.wbReturn = (App.wbMode === 'manage') ? 'day' : App.wbMode;
      App.wbMode = 'manage';
      renderWorkbench();
      $('#workbench').classList.remove('collapsed');
    });
    bar.appendChild(bM);
    var bB = el('button', 'sb-btn', '⬛ 黑屏'); bB.type = 'button';
    bB.addEventListener('click', function () { $('#blackout').classList.remove('hidden'); });
    bar.appendChild(bB);

    /* —— 席位矩阵 —— */
    var grid = $('#seat-grid');
    grid.innerHTML = '';

    /* 传奇角色条（在场时显示于矩阵顶部） */
    if (s.legendaries && s.legendaries.length) {
      var strip = el('div', 'fabled-strip');
      strip.appendChild(el('span', 'fs-label', '传奇角色'));
      s.legendaries.forEach(function (fid) {
        var f = BOTC.fabledById(fid);
        if (f) strip.appendChild(el('span', 'fs-chip', esc(f.name)));
      });
      grid.appendChild(strip);
    }

    var wakeSeat = currentWakeSeat(s);
    var pick = App.pickSuspended ? null : App.pick;

    s.players.forEach(function (p) {
      var r = E.roleOf(p);
      var evil = r && (r.team === 'minion' || r.team === 'demon' || (p.isTraveler && p.travelerAlignment === 'evil'));
      var card = el('button', 'gcard ' + (p.isTraveler ? 'side-traveler' : (evil ? 'side-evil' : 'side-good')), '');
      card.type = 'button';
      if (!p.alive) card.classList.add('dead');
      if (p.seat === wakeSeat) card.classList.add('waking');
      if (pick) {
        var pickable = !(pick.excludeSeat === p.seat) && (!E.isDeadForRule(p) || pick.allowDead);
        if (!pickable) card.classList.add('not-pickable');
        if (pick.seats.indexOf(p.seat) >= 0) card.classList.add(pick.cls || 'picked');
      }

      var html = '<span class="gc-num">' + p.seat + '</span>' +
        '<span class="gc-role">' + esc(r ? r.name : '?') + '</span>' +
        '<span class="gc-name">' + esc(E.isDefaultName(p) ? '（未命名）' : p.name) + '</span>';
      /* 提示标记胶囊行（来源角色不在场时自动不生成） */
      var tokens = E.reminderTokens(s, p);
      if (tokens.length) {
        html += '<span class="gc-tokens">' + tokens.map(function (t) {
          return '<i class="tkn ' + t.key + (t.key === 'ghost' && p.ghostVoteUsed ? ' used' : '') + '">' +
            esc(t.label) + '</i>';
        }).join('') + '</span>';
      }
      card.innerHTML = html;
      card.setAttribute('aria-label', p.seat + ' 号 ' + p.name + ' ' + (r ? r.name : ''));
      card.addEventListener('click', function () { onSeatClick(p.seat); });
      grid.appendChild(card);
    });
  }

  /* 席位点击：选人模式 → 选人；否则 → 打开玩家面板 */
  function onSeatClick(seat) {
    if (App.pick && !App.pickSuspended) {
      var pk = App.pick;
      if (pk.excludeSeat === seat) return;
      if (pk.blockSeats && pk.blockSeats.indexOf(seat) >= 0) return;
      var pl = E.seatOf(App.state, seat);
      if (E.isDeadForRule(pl) && !pk.allowDead) return;
      var i = pk.seats.indexOf(seat);
      if (i >= 0) pk.seats.splice(i, 1);
      else { if (pk.seats.length >= pk.max) pk.seats.shift(); pk.seats.push(seat); }
      if (pk.onChange) pk.onChange();
      renderBoard();
    } else {
      openEdit(seat);
    }
  }

  /* ============================================================
     工作台
     ============================================================ */
  function renderWorkbench() {
    var body = $('#wb-body');
    var title = $('#wb-title');
    body.innerHTML = '';

    if (App.wbMode === 'picker' && App.picker) {
      title.textContent = App.picker.title || '选择角色';
      renderPickerInto(body, App.picker, function () {
        App.wbMode = App.wbReturn;
        App.picker = null;
        renderAll();
      });
      return;
    }

    if (App.wbMode === 'edit' && App.editSeat != null) {
      title.textContent = '玩家面板';
      renderEditPanel(body, App.editSeat);
      return;
    }

    if (App.wbMode === 'manage') {
      title.textContent = '对局管理';
      renderManageBench(body);
      return;
    }

    var s = App.state;
    if (s.phase === 'night') {
      var step = E.currentStep(s);
      if (!step) {
        title.textContent = '夜序完成';
        App.wbMode = 'nightDone';
        renderNightDone(body);
      } else {
        var prog = E.nightProgress(s);
        title.textContent = '夜序 ' + (prog.done + 1) + ' / ' + prog.total;
        App.wbMode = 'night';
        renderNightStep(body, step);
      }
      return;
    }

    title.textContent = '白天工作台';
    App.wbMode = 'day';
    renderDayBench(body);
  }

  /* —— 结局提示横幅（自动判定 + 事件触发，均需说书人确认） —— */
  function renderWinBanners(body) {
    var s = App.state;
    if (s.gameOver) return;
    var prompts = [];
    if (App.winPrompt) prompts.push(App.winPrompt);
    var auto = E.checkWinPrompt(s);
    if (auto && !(App.winPrompt && App.winPrompt.reason === auto.reason)) prompts.push(auto);
    var mayor = E.checkMayorPrompt(s);
    if (mayor) prompts.push(mayor);
    var mm = E.checkMastermindPrompt(s);
    if (mm) prompts.push(mm);
    var demonAlive = s.players.some(function (p) { var r = E.roleOf(p); return !E.isDeadForRule(p) && r && r.team === 'demon'; });
    if (!demonAlive && R.evilTwinBlocksGood(s)) {
      var twins = R.evilTwinPair(s);
      prompts.push({ winner: 'info', reason: '镜像双子规则：善良双子（' + twins.good.seat + '号）与邪恶双子（' + twins.evil.seat + '号）均存活，且邪恶双子能力正常，善良阵营暂时无法获胜。' });
    }

    prompts.forEach(function (wp) {
      var key = wp.winner + ':' + wp.reason;
      if (App.winPromptDismissed.indexOf(key) >= 0) return;
      var isInfo = (wp.winner === 'info');
      var box = el('div', 'win-banner' + (isInfo ? ' info' : ''),
        '<span class="wb-flag">' + (isInfo ? '📜' : '⚑') + '</span><b>' +
        (isInfo ? '规则提示【特殊角色】' : (wp.winner === 'good' ? '可能达成【善良阵营胜利】' : '可能达成【邪恶阵营胜利】')) +
        '</b><br><span class="wb-reason">' + esc(wp.reason) + '</span>');
      var row = el('div', 'btn-row');
      if (!isInfo) {
        var bYes = el('button', 'btn ' + (wp.winner === 'good' ? 'btn-primary' : 'confirm-danger'),
          '记录' + (wp.winner === 'good' ? '善良' : '邪恶') + '胜利并复盘'); bYes.type = 'button';
        bYes.addEventListener('click', function () {
          E.snapshot(s);
          E.endGame(s, wp.winner);
          App.winPrompt = null;
          save(); renderAll(); openReview();
        });
        row.appendChild(bYes);
      }
      var bNo = el('button', 'btn btn-ghost', isInfo ? '知道了' : '忽略，继续对局'); bNo.type = 'button';
      bNo.addEventListener('click', function () {
        App.winPromptDismissed += '|' + key;
        App.winPrompt = null;
        renderWorkbench();
      });
      row.appendChild(bNo);
      box.appendChild(row);
      body.appendChild(box);
    });
  }

  function renderDayBench(body) {
    var s = App.state;

    renderWinBanners(body);

    /* 涡流：白天规则横幅 */
    var vortoxDay = s.players.some(function (p) {
      return p.alive && p.trueRoleId === 'vortox' && !p.statuses.drunk && !p.statuses.poisoned;
    });
    if (vortoxDay && !s.gameOver) {
      var vb = el('div', 'wb-card');
      vb.appendChild(el('div', 'alert-banner',
        '<span class="alert-title">🌀 涡流规则</span>涡流在场且清醒：所有信息类技能得到的信息必为【假】；今天【必须有人被处决】，否则邪恶阵营获胜（入夜时系统会再次确认）。'));
      body.appendChild(vb);
    }

    var card = el('div', 'wb-card');
    card.appendChild(el('h3', '', '阶段操作'));
    if (!s.gameOver) {
      var bN = el('button', 'btn btn-primary', '🌙 进入第 ' + (s.nightCount + 1) + ' 夜'); bN.type = 'button';
      bN.addEventListener('click', enterNight);
      card.appendChild(bN);
    } else {
      card.appendChild(el('div', 'hint', '本局已记录结局（' +
        (s.gameOver === 'good' ? '善良阵营胜利' : '邪恶阵营胜利') + '）。可打开复盘查看战报，或用撤回回到结局前。'));
      var bRv = el('button', 'btn btn-amber', '📋 打开赛后复盘'); bRv.type = 'button';
      bRv.style.marginTop = '10px';
      bRv.addEventListener('click', openReview);
      card.appendChild(bRv);
    }
    var row = el('div', 'btn-row');
    var bU = el('button', 'btn btn-ghost', '↩ 撤回上一步'); bU.type = 'button';
    bU.disabled = !s.historyStack.length;
    bU.addEventListener('click', doUndo);
    row.appendChild(bU);
    card.appendChild(row);
    card.appendChild(el('div', 'hint',
      '💡 点击左侧席位卡片可打开玩家面板（生死 / 幽灵票 / 状态标记 / 角色 / 处决）。提名与投票在线下口头进行，处决结果记入面板后供送葬者夜间结算。'));
    body.appendChild(card);

    renderDayTools(body);

    var rc = el('div', 'wb-card');
    rc.appendChild(el('h3', '', '对局管理'));
    var bM = el('button', 'btn btn-ghost', '⚙️ 打开管理面板（结局 / 传奇角色 / 存档 / 重开配板）'); bM.type = 'button';
    bM.addEventListener('click', function () {
      App.wbReturn = 'day'; App.wbMode = 'manage'; renderWorkbench();
    });
    rc.appendChild(bM);
    body.appendChild(rc);

    body.appendChild(renderLogCard());
  }

  /* —— 白天专项记录：造谣者宣言 / 卖花女孩 / 城镇公告员 / 杂耍艺人 / 疯狂与被诅咒名单 —— */
  function ensureDayRecords(s) {
    if (!s.dayRecords || s.dayRecords.day !== s.dayCount) {
      s.dayRecords = {
        day: s.dayCount, gossipText: '', gossipVerdict: 'pending',
        demonVoted: null, minionNominated: null,
      };
    }
    return s.dayRecords;
  }
  function triSeg(card, label, current, onPick) {
    card.appendChild(el('div', 'seg-label', label));
    var seg = el('div', 'seg');
    [['yes', '✔ 是'], ['no', '✘ 否'], [null, '未记录']].forEach(function (opt) {
      var b = el('button', current === opt[0] ? (opt[0] === 'yes' ? 'on-green' : opt[0] === 'no' ? 'on' : 'on') : '', opt[1]);
      b.type = 'button';
      b.addEventListener('click', function () { onPick(opt[0]); });
      seg.appendChild(b);
    });
    card.appendChild(seg);
  }
  function renderDayTools(body) {
    var s = App.state;
    if (s.gameOver) return;
    var inPlay = function (id) {
      return s.players.some(function (p) { return p.trueRoleId === id; });
    };
    var madness = [];
    var cursed = [];
    s.players.forEach(function (p) {
      (p.extraMarks || []).forEach(function (m) {
        if (m.key === 'madness' || (m.label || '').indexOf('疯狂：') === 0) madness.push({ player: p, mark: m });
        if ((m.label || '').indexOf('被诅咒') >= 0) cursed.push(fmtPlayer(p));
      });
    });
    var show = inPlay('gossip') || inPlay('flowergirl') || inPlay('towncrier') ||
      inPlay('juggler') || madness.length || cursed.length ||
      inPlay('artist') || inPlay('savant') || inPlay('mutant') || inPlay('gunslinger') ||
      inPlay('witch') || inPlay('virgin') || inPlay('slayer') || (s.nominations || []).length;
    if (!show) return;

    var dr = ensureDayRecords(s);
    var card = el('div', 'wb-card');
    card.appendChild(el('h3', '', '白天专项记录（供夜晚信息位结算）'));

    /* 提名记录：驱动女巫诅咒 / 贞洁者 / 城镇公告员联动 */
    if (inPlay('witch') || inPlay('virgin') || inPlay('towncrier') || (s.nominations || []).length) {
      card.appendChild(el('div', 'seg-label', '🗳️ 今日提名记录（自动联动女巫诅咒 / 贞洁者 / 公告员）'));
      (s.nominations || []).forEach(function (nm) {
        card.appendChild(el('div', 'grey-note', nm.nominator + '号 提名 ' + nm.nominated + '号'));
      });
      var alivePs = s.players.filter(function (p) { return p.alive; });
      if (alivePs.length >= 2) {
        var nrow = el('div', 'jg-row');
        var selN = el('select', 'jg-sel');
        alivePs.forEach(function (p) {
          var o = el('option', '', p.seat + '号 ' + p.name); o.value = String(p.seat);
          selN.appendChild(o);
        });
        var selD = el('select', 'jg-sel');
        alivePs.forEach(function (p) {
          var o = el('option', '', p.seat + '号 ' + p.name); o.value = String(p.seat);
          selD.appendChild(o);
        });
        /* 默认被提名者 ≠ 提名者，避免误记录自我提名 */
        selD.value = String((alivePs[1] || alivePs[0]).seat);
        var addN = el('button', 'btn btn-ghost', '＋ 记录提名'); addN.type = 'button';
        addN.addEventListener('click', function () {
          recordNomination(parseInt(selN.value, 10), parseInt(selD.value, 10));
        });
        nrow.appendChild(selN); nrow.appendChild(el('span', 'jg-text', '提名')); nrow.appendChild(selD); nrow.appendChild(addN);
        card.appendChild(nrow);
      }
    }

    /* 猎手开枪：公开技能，每局一次；目标为恶魔则其死亡 */
    var slayer = s.players.find(function (p) { return p.trueRoleId === 'slayer' && p.alive; });
    if (slayer) {
      if (slayer.abilityUsed) {
        card.appendChild(el('div', 'grey-note', '🔫 猎手（' + slayer.seat + '号）本局已开枪。'));
      } else {
        card.appendChild(el('div', 'seg-label', '🔫 猎手开枪（公开技能·每局一次：目标为恶魔则其死亡）'));
        var srow = el('div', 'jg-row');
        var selT = el('select', 'jg-sel');
        s.players.filter(function (p) { return p.alive && p.seat !== slayer.seat; }).forEach(function (p) {
          var o = el('option', '', p.seat + '号 ' + p.name); o.value = String(p.seat);
          selT.appendChild(o);
        });
        var fire = el('button', 'btn btn-ghost', '🔫 开枪'); fire.type = 'button';
        fire.addEventListener('click', function () {
          var target = parseInt(selT.value, 10);
          var tp = E.seatOf(s, target);
          if (!tp) return;
          E.snapshot(s);
          slayer.abilityUsed = true;
          addMark(slayer, 'slayerused', '🔫 猎手已开枪');
          var tr = E.roleOf(tp);
          var slayerOk = !(slayer.statuses.drunk || slayer.statuses.poisoned);
          if (tr && tr.team === 'demon' && slayerOk) {
            E.log(s, '猎手（' + slayer.seat + '号）向 ' + fmtPlayer(tp) + ' 开枪：目标是恶魔，死亡！', 'manual');
            save(); renderAll();
            requestKill(target, '猎手开枪', { noSnapshot: true });
          } else {
            E.log(s, '猎手（' + slayer.seat + '号）向 ' + fmtPlayer(tp) + ' 开枪：无事发生（' +
              (slayerOk ? '目标不是恶魔' : '猎手处于醉酒/中毒状态，能力失效') + '）。', 'manual');
            save(); renderAll();
          }
        });
        srow.appendChild(selT); srow.appendChild(fire);
        card.appendChild(srow);
      }
    }

    /* 枪手（旅行者）：每个白天首次投票统计后，可射杀一名刚投过票的玩家 */
    var gunslinger = s.players.find(function (p) {
      return p.isTraveler && p.trueRoleId === 'gunslinger' && p.alive;
    });
    if (gunslinger) {
      card.appendChild(el('div', 'seg-label', '🔫 枪手（旅行者·' + gunslinger.seat + '号）：每个白天首次投票统计后，可射杀一名刚投过票的玩家'));
      var grow2 = el('div', 'jg-row');
      var selG = el('select', 'jg-sel');
      s.players.filter(function (p) { return p.alive && p.seat !== gunslinger.seat; }).forEach(function (p) {
        var o = el('option', '', p.seat + '号 ' + p.name); o.value = String(p.seat);
        selG.appendChild(o);
      });
      var fireG = el('button', 'btn btn-ghost', '🔫 枪手射击'); fireG.type = 'button';
      fireG.addEventListener('click', function () {
        var target = parseInt(selG.value, 10);
        var tp = E.seatOf(s, target);
        if (!tp) return;
        E.snapshot(s);
        E.log(s, '枪手（' + gunslinger.seat + '号）射杀了刚投过票的 ' + fmtPlayer(tp) + '。', 'manual');
        save(); renderAll();
        requestKill(target, '枪手射击', { noSnapshot: true });
      });
      grow2.appendChild(selG); grow2.appendChild(fireG);
      card.appendChild(grow2);
    }

    /* 造谣者：白天公开宣言 + 正确性判定（夜晚按判定联动生死） */
    if (inPlay('gossip')) {
      card.appendChild(el('div', 'seg-label', '📣 造谣者的公开宣言（夜晚若判"错误"将有人死亡）'));
      var ta = el('textarea', 'info-edit');
      ta.placeholder = '记录造谣者今天公开声明的内容…';
      ta.value = dr.gossipText || '';
      ta.addEventListener('input', function () { dr.gossipText = ta.value; });
      card.appendChild(ta);
      card.appendChild(el('div', 'seg-label', '该声明是否正确（说书人判定）'));
      var seg = el('div', 'seg');
      [['pending', '待定'], ['true', '✔ 正确'], ['false', '✘ 错误']].forEach(function (opt) {
        var b = el('button', dr.gossipVerdict === opt[0] ? 'on' : '', opt[1]);
        b.type = 'button';
        b.addEventListener('click', function () {
          if (dr.gossipVerdict === opt[0]) return;
          E.snapshot(s);
          dr.gossipVerdict = opt[0];
          E.log(s, '造谣者宣言判定：' + (opt[0] === 'pending' ? '待定' : opt[0] === 'true' ? '正确' : '错误') +
            (dr.gossipText ? '（' + dr.gossipText.slice(0, 40) + '）' : ''), 'manual');
          save(); renderAll();
        });
        seg.appendChild(b);
      });
      card.appendChild(seg);
    }

    /* 卖花女孩：今晚得知恶魔今天是否投过票 */
    if (inPlay('flowergirl')) {
      triSeg(card, '🌸 卖花女孩参考：今天【恶魔】是否投过票', dr.demonVoted, function (v) {
        E.snapshot(s); dr.demonVoted = v;
        E.log(s, '白天记录：恶魔今天' + (v === 'yes' ? '投过票' : v === 'no' ? '没有投票' : '投票情况未记录') + '（供卖花女孩夜间结算）。', 'manual');
        save(); renderAll();
      });
    }

    /* 城镇公告员：今晚得知爪牙今天是否发起过提名 */
    if (inPlay('towncrier')) {
      triSeg(card, '📯 城镇公告员参考：今天【爪牙】是否发起过提名', dr.minionNominated, function (v) {
        E.snapshot(s); dr.minionNominated = v;
        E.log(s, '白天记录：爪牙今天' + (v === 'yes' ? '发起过提名' : v === 'no' ? '没有发起提名' : '提名情况未记录') + '（供城镇公告员夜间结算）。', 'manual');
        save(); renderAll();
      });
    }

    /* 杂耍艺人：第 1 天记录猜测（至多 5 条），夜晚揭晓命中数 */
    if (inPlay('juggler')) {
      card.appendChild(el('div', 'seg-label', '🤹 杂耍艺人的猜测' +
        (s.dayCount === 1 ? '（第 1 天记录，至多 5 条，今晚结算）' : '（仅第 1 天可记录）')));
      s.jugglerGuesses = s.jugglerGuesses || [];
      s.jugglerGuesses.forEach(function (g, gi) {
        var row = el('div', 'jg-row');
        row.appendChild(el('span', 'jg-text',
          g.seat + '号 是「' + esc((BOTC.roleById(g.roleId) || {}).name || g.roleId) + '」'));
        if (s.dayCount === 1) {
          var del = el('button', 'btn btn-ghost jg-del', '✕'); del.type = 'button';
          del.addEventListener('click', function () {
            E.snapshot(s);
            s.jugglerGuesses.splice(gi, 1);
            save(); renderAll();
          });
          row.appendChild(del);
        }
        card.appendChild(row);
      });
      if (s.dayCount === 1 && s.jugglerGuesses.length < 5) {
        var grow = el('div', 'jg-row');
        var selP = el('select', 'jg-sel');
        s.players.forEach(function (p) {
          var o = el('option', '', p.seat + '号 ' + p.name); o.value = String(p.seat);
          selP.appendChild(o);
        });
        var selR = el('select', 'jg-sel');
        BOTC.activeRoles().filter(function (r) { return r.team !== 'traveler' && r.team !== 'fabled'; })
          .forEach(function (r) {
            var o = el('option', '', r.name); o.value = r.id;
            selR.appendChild(o);
          });
        var add = el('button', 'btn btn-ghost', '＋ 添加'); add.type = 'button';
        add.addEventListener('click', function () {
          E.snapshot(s);
          s.jugglerGuesses.push({ seat: parseInt(selP.value, 10), roleId: selR.value });
          E.log(s, '杂耍艺人猜测：' + selP.value + '号 是「' +
            (BOTC.roleById(selR.value) || {}).name + '」（共 ' + s.jugglerGuesses.length + ' 条）。', 'manual');
          save(); renderAll();
        });
        grow.appendChild(selP); grow.appendChild(selR); grow.appendChild(add);
        card.appendChild(grow);
      }
    }

    /* 疯狂名单（洗脑师）与被诅咒名单（女巫） */
    madness.forEach(function (entry) {
      var p = entry.player, m = entry.mark;
      var box = el('div', m.compliance === 'broken' ? 'alert-banner' : 'info-ref');
      box.appendChild(el('div', '', '<span class="ref-label">🌀 洗脑师疯狂：' + esc(fmtPlayer(p)) + '</span>' +
        esc(m.label) + '（' + ({ ok: '已遵守', broken: '未遵守', ignored: '已忽略' }[m.compliance] || '待裁定') + '）'));
      var seg = el('div', 'seg');
      [['ok', '✔ 已遵守'], ['broken', '⚠ 未遵守'], ['pending', '待裁定']].forEach(function (opt) {
        var b = el('button', m.compliance === opt[0] || (!m.compliance && opt[0] === 'pending') ? 'on' : '', opt[1]);
        b.type = 'button';
        b.addEventListener('click', function () {
          E.snapshot(s); m.compliance = opt[0];
          E.log(s, fmtPlayer(p) + ' 的疯狂状态记录为：' + opt[1] + '。', 'manual'); save(); renderAll();
        });
        seg.appendChild(b);
      });
      box.appendChild(seg);
      var actions = el('div', 'btn-row');
      var exe = el('button', 'btn confirm-danger', '⚖️ 处决确认'); exe.type = 'button';
      exe.addEventListener('click', function () { App.editSeat = p.seat; App.confirmExe = p.seat; App.wbMode = 'edit'; renderAll(); });
      var ignore = el('button', 'btn btn-ghost', '无视风险继续'); ignore.type = 'button';
      ignore.addEventListener('click', function () { E.snapshot(s); m.compliance = 'ignored'; save(); renderAll(); });
      actions.appendChild(exe); actions.appendChild(ignore); box.appendChild(actions);
      card.appendChild(box);
    });
    if (cursed.length) {
      card.appendChild(el('div', 'info-ref',
        '<span class="ref-label">🧙 被诅咒名单（女巫）— 提名即可能死亡</span>' +
        cursed.map(esc).join('<br>')));
    }

    /* 线下裁定提示 */
    if (inPlay('mutant')) {
      triSeg(card, '🤐 畸形秀演员：今天是否疯狂证明自己是外来者', dr.mutantStatus || null, function (v) {
        E.snapshot(s); dr.mutantStatus = v;
        E.log(s, '畸形秀演员白天疯狂状态：' + (v === 'yes' ? '声称外来者，可能被处决' : v === 'no' ? '未声称外来者' : '未记录') + '。', 'manual');
        save(); renderAll();
      });
    }
    var hints = [];
    if (inPlay('artist')) hints.push('🎨 艺术家：每天一次私下提问（是/否题），由说书人线下作答。');
    if (inPlay('savant')) hints.push('📚 博学者：每天两条信息（一真一假），由说书人线下给出。');
    if (inPlay('mutant')) hints.push('🤐 畸形秀：若其暗示自己是外来者，可能被处决（说书人线下裁定，用面板处决/标记记录）。');
    if (hints.length) card.appendChild(el('div', 'hint', hints.join('\n')));

    body.appendChild(card);
  }

  /* —— 管理面板：结局记录 + 传奇角色速查 + 存档 + 返回配板 —— */
  function renderManageBench(body) {
    var s = App.state;

    var backRow = el('div', 'btn-row');
    var back = el('button', 'btn btn-ghost', '← 返回' + (s.phase === 'night' ? '夜序' : '白天') + '工作台'); back.type = 'button';
    back.addEventListener('click', function () {
      App.wbMode = (s.phase === 'night') ? 'night' : 'day';
      renderAll();
    });
    backRow.appendChild(back);
    body.appendChild(backRow);

    /* 结局记录 */
    var ec = el('div', 'wb-card');
    ec.appendChild(el('h3', '', '结局记录'));
    if (s.gameOver) {
      ec.appendChild(el('div', 'info-ref',
        '<span class="ref-label">本局结局</span>' +
        (s.gameOver === 'good' ? '😇 善良阵营胜利' : '😈 邪恶阵营胜利') +
        '<br>如需改判，请使用「撤回上一步」回到结局前。'));
      var bRv2 = el('button', 'btn btn-amber', '📋 打开赛后复盘'); bRv2.type = 'button';
      bRv2.style.marginTop = '10px';
      bRv2.addEventListener('click', openReview);
      ec.appendChild(bRv2);
    } else if (App.confirmEnd) {
      ec.appendChild(el('div', 'alert-banner',
        '<span class="alert-title">⚠ 确认记录结局？</span>' +
        (App.confirmEnd === 'good' ? '善良阵营胜利' : '邪恶阵营胜利') +
        '。记录后状态栏锁定为已结束（仍可撤回）。'));
      var er = el('div', 'btn-row');
      var no = el('button', 'btn btn-ghost', '取消'); no.type = 'button';
      no.addEventListener('click', function () { App.confirmEnd = null; renderWorkbench(); });
      var yes = el('button', 'btn btn-primary', '确认结局并进入复盘'); yes.type = 'button';
      yes.addEventListener('click', function () {
        E.snapshot(s);
        E.endGame(s, App.confirmEnd);
        App.confirmEnd = null;
        save(); renderAll();
        openReview();
      });
      er.appendChild(no); er.appendChild(yes);
      ec.appendChild(er);
    } else {
      ec.appendChild(el('div', 'hint', '游戏分出胜负后在此记录结局，随即进入赛后复盘视图。系统也会在满足官方结局条件时自动弹出提示。'));
      var row = el('div', 'btn-row');
      var bG = el('button', 'btn btn-primary', '😇 善良阵营胜利'); bG.type = 'button';
      bG.addEventListener('click', function () { App.confirmEnd = 'good'; renderWorkbench(); });
      var bE = el('button', 'btn confirm-danger', '😈 邪恶阵营胜利'); bE.type = 'button';
      bE.addEventListener('click', function () { App.confirmEnd = 'evil'; renderWorkbench(); });
      row.appendChild(bG); row.appendChild(bE);
      ec.appendChild(row);
    }
    body.appendChild(ec);

    /* 复盘与存档 */
    var ac = el('div', 'wb-card');
    ac.appendChild(el('h3', '', '复盘与存档'));
    var ar = el('div', 'btn-row');
    var bRv = el('button', 'btn btn-ghost', '📋 赛后复盘预览'); bRv.type = 'button';
    bRv.addEventListener('click', openReview);
    var bEx = el('button', 'btn btn-ghost', '💾 导出 JSON 存档'); bEx.type = 'button';
    bEx.addEventListener('click', exportArchive);
    ar.appendChild(bRv); ar.appendChild(bEx);
    ac.appendChild(ar);
    ac.appendChild(el('div', 'hint', '存档包含全部座位、状态与结构化日志，可在配板界面【载入存档】重新打开复盘。'));
    body.appendChild(ac);

    /* 传奇角色速查 */
    var fc = el('div', 'wb-card');
    fc.appendChild(el('h3', '', '本局传奇角色（Fabled）'));
    if (!s.legendaries || !s.legendaries.length) {
      fc.appendChild(el('div', 'hint', '本局未启用传奇角色。可在配板界面添加（不占阵营配比）。'));
    } else {
      s.legendaries.forEach(function (fid) {
        var f = BOTC.fabledById(fid);
        if (!f) return;
        var item = el('div', 'log-item');
        item.innerHTML = '<b style="color:var(--amber-hot)">' + esc(f.name) + '</b>' +
          (f.reminder ? ' <i class="tkn fabled">' + esc(f.reminder) + '</i>' : '') +
          '<br><span style="font-size:12px">' + esc(f.ability) + '</span>';
        fc.appendChild(item);
      });
      fc.appendChild(el('div', 'hint', '💡 带标记的传奇角色，可在「玩家面板 → 传奇标记」中挂载到具体玩家身上。'));
    }
    body.appendChild(fc);

    /* 返回配板（清空重开） */
    var rc = el('div', 'wb-card');
    rc.appendChild(el('h3', '', '配板'));
    if (App.confirmReset) {
      rc.appendChild(el('div', 'alert-banner',
        '<span class="alert-title">⚠ 确认返回配板？</span>当前对局与存档将被清空，不可撤回。建议先导出 JSON 存档。'));
      var rr = el('div', 'btn-row');
      var no2 = el('button', 'btn btn-ghost', '取消'); no2.type = 'button';
      no2.addEventListener('click', function () { App.confirmReset = false; renderWorkbench(); });
      var yes2 = el('button', 'btn btn-primary', '确认清空，返回配板'); yes2.type = 'button';
      yes2.addEventListener('click', function () {
        clearSave(); App.state = null; App.setup = newSetup();
        App.confirmReset = false; App.nightCtx = null; App.pick = null;
        renderAll();
      });
      rr.appendChild(no2); rr.appendChild(yes2);
      rc.appendChild(rr);
    } else {
      rc.appendChild(el('div', 'hint', '结束当前对局并回到开局配置（配板）界面，重新选择剧本、人数、角色、旅行者与传奇角色。'));
      var bR = el('button', 'btn btn-ghost', '🗑️ 清空本局，返回配板界面'); bR.type = 'button';
      bR.style.marginTop = '10px';
      bR.addEventListener('click', function () { App.confirmReset = true; renderWorkbench(); });
      rc.appendChild(bR);
    }
    body.appendChild(rc);
  }

  function renderLogCard() {
    var s = App.state;
    var card = el('div', 'wb-card');
    card.appendChild(el('h3', '', '本局时间线'));
    var box = el('div', 'log-list');
    var logs = s.log.slice(-30).reverse();
    if (!logs.length) box.appendChild(el('div', 'hint', '暂无记录'));
    logs.forEach(function (l) {
      box.appendChild(el('div', 'log-item', '<span class="lt">' + esc(l.t) + '</span>' + esc(l.text)));
    });
    card.appendChild(box);
    return card;
  }

  function renderNightDone(body) {
    var s = App.state;
    var card = el('div', 'wb-card');
    card.appendChild(el('h3', '', '✅ 今夜夜序全部完成'));
    card.appendChild(el('div', 'hint', '所有应唤醒的角色已结算完毕。点击下方按钮进行【今夜死亡结算】，确认死亡名单后进入白天。'));
    var bD = el('button', 'btn btn-amber', '☀ 死亡结算，进入第 ' + (s.dayCount + 1) + ' 天'); bD.type = 'button';
    bD.style.marginTop = '12px';
    bD.addEventListener('click', requestEnterDay);
    card.appendChild(bD);
    var bU = el('button', 'undo-btn', '↩ 撤回上一位（回到昨夜最后一步）'); bU.type = 'button';
    bU.style.marginTop = '10px';
    bU.disabled = !s.historyStack.length;
    bU.addEventListener('click', doUndo);
    card.appendChild(bU);
    body.appendChild(card);
    body.appendChild(renderLogCard());
  }

  /* ============================================================
     阶段切换 / 夜晚死亡结算 / 撤回
     ============================================================ */
  function enterNight() {
    var s = App.state;
    if (!s || s.gameOver) return;
    var checks = [];
    if (s.mastermindFinalDay && s.dayCount === s.mastermindFinalDay && !(s.dayRecords && s.dayRecords.execAttempt)) {
      checks.push(function (next) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '📜', title: '主谋规则：最后一日结局',
            sub: '主谋的额外最后一日（第 ' + s.dayCount + ' 天）已结束，且今天无人被处决。',
            lines: ['官方规则：最后一日无人被处决，善良阵营获胜。'],
            options: [
              { label: '😇 确认善良获胜并复盘', cls: 'btn btn-primary', onPick: function () {
                E.snapshot(s); E.endGame(s, 'good'); save(); renderAll(); openReview();
              } },
              { label: '无视风险继续', cls: 'btn btn-ghost', onPick: function () {
                E.log(s, '主谋最后一日无人被处决，但说书人裁定游戏继续。', 'status'); save(); next();
              } },
            ],
          });
        });
      });
    }
    if (R.vortoxActive(s) && s.dayCount > 0 && !(s.dayRecords && s.dayRecords.execAttempt)) {
      checks.push(function (next) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '🌀', title: '涡流在场：今天无人被处决',
            sub: '涡流在场且清醒健康，第 ' + s.dayCount + ' 天没有任何玩家被处决。邪恶阵营获胜！',
            lines: ['处决即使被保护而未造成死亡，也已计入“今天有人被处决”。'],
            options: [
              { label: '😈 确认邪恶获胜并复盘', cls: 'btn confirm-danger', onPick: function () {
                E.snapshot(s); E.endGame(s, 'evil'); save(); renderAll(); openReview();
              } },
              { label: '无视风险继续', cls: 'btn btn-ghost', onPick: function () {
                E.log(s, '涡流规则：第 ' + s.dayCount + ' 天无人被处决，但说书人裁定游戏继续。', 'status'); save(); next();
              } },
            ],
          });
        });
      });
    }
    s.players.forEach(function (target) {
      var m = R.mark(target, 'madness');
      if (!m || E.isDeadForRule(target) || (m.day != null && m.day !== s.dayCount) || m.compliance === 'ok' || m.compliance === 'ignored') return;
      checks.push(function (next) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '🌀', title: '洗脑师疯狂检查：' + fmtPlayer(target),
            sub: '目标需疯狂证明自己是「' + ((BOTC.roleById(m.roleId) || {}).name || String(m.label).replace('疯狂：', '')) + '」。今天是否满足要求？',
            lines: ['今晚仍需继续疯狂。若未满足要求，可前往处决确认；任何分支都不会锁死流程。'],
            options: [
              { label: '已疯狂/已处理，继续入夜', cls: 'btn btn-primary', onPick: function () {
                E.snapshot(s); m.compliance = 'ok'; E.log(s, fmtPlayer(target) + ' 的洗脑师疯狂要求已确认。', 'status'); save(); next();
              } },
              { label: '未疯狂：前往处决确认', cls: 'btn confirm-danger', onPick: function () {
                m.compliance = 'broken'; App.editSeat = target.seat; App.confirmExe = target.seat; App.wbMode = 'edit'; save(); renderAll();
              } },
              { label: '无视风险继续', cls: 'btn btn-ghost', onPick: function () {
                E.snapshot(s); m.compliance = 'ignored'; E.log(s, fmtPlayer(target) + ' 的疯狂异常被说书人忽略，流程继续。', 'status'); save(); next();
              } },
            ],
          });
        });
      });
    });
    var mutant = s.players.find(function (p) { return p.trueRoleId === 'mutant' && !E.isDeadForRule(p); });
    if (mutant && s.dayRecords && s.dayRecords.mutantStatus === 'yes') {
      checks.push(function (next) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '🤐', title: '畸形秀演员疯狂提醒',
            sub: fmtPlayer(mutant) + ' 今天疯狂证明了自己是外来者，可能被处决。',
            options: [
              { label: '前往处决确认', cls: 'btn confirm-danger', onPick: function () {
                App.editSeat = mutant.seat; App.confirmExe = mutant.seat; App.wbMode = 'edit'; renderAll();
              } },
              { label: '无视风险继续', cls: 'btn btn-ghost', onPick: next },
            ],
          });
        });
      });
    }
    function runNext() {
      var check = checks.shift();
      if (check) check(runNext); else actuallyEnterNight();
    }
    runNext();
  }

  function actuallyEnterNight() {
    var s = App.state;
    E.snapshot(s);
    E.startNight(s);
    R.beginNight(s);
    App.nightCtx = null; App.pick = null; App.pickSuspended = false; App.editSeat = null;
    App.wbMode = 'night';
    save(); renderAll();
  }

  /* 夜晚结束 → 强制死亡结算弹窗 → 确认后才进入白天 */
  function requestEnterDay() {
    var s = App.state;
    if (E.pendingSteps(s).length) return;
    openDeathSettlement();
  }

  function openDeathSettlement() {
    var s = App.state;
    closeDeathSettlement();
    var deaths = s.players.filter(function (p) { return p.statuses.diedTonight; });
    var protectedOnes = s.players.filter(function (p) { return p.statuses.protectedTonight; });

    var overlay = el('div', 'ds-overlay'); overlay.id = 'death-modal';
    var box = el('div', 'ds-box');
    box.appendChild(el('div', 'ds-title', '🌙 第 ' + s.nightCount + ' 夜 · 【今晚死亡结算确认】'));
    box.appendChild(el('div', 'ds-sub', '请核对今晚死亡、复活、角色与状态变化。只有点击【确定】后才正式进入白天：'));

    if (!deaths.length) {
      box.appendChild(el('div', 'ds-none', '🕊️ 今晚无人死亡。'));
    } else {
      deaths.forEach(function (p) {
        box.appendChild(el('div', 'ds-item',
          '💀 <b>' + esc(E.tag(p)) + '</b><span class="ds-cause">' +
          esc(p.deathCause || '夜间死亡') + '</span>'));
      });
    }
    var changes = R.nightChanges(s);
    changes.revives.forEach(function (entry) {
      box.appendChild(el('div', 'ds-item', '❤️ <b>' + esc(fmtPlayer(entry.player)) + '</b><span class="ds-cause">复活或取消今夜待死</span>'));
    });
    changes.roles.forEach(function (entry) {
      var history = (s.roleHistory || []).filter(function (h) { return h.seat === entry.player.seat && h.night === s.nightCount; }).pop();
      box.appendChild(el('div', 'ds-item', '🎭 <b>' + esc(fmtPlayer(entry.player)) + '</b><span class="ds-cause">' +
        esc((entry.from ? entry.from.name : '?') + ' → ' + (entry.to ? entry.to.name : '?') + '（' + (history ? history.reason : '角色转换') + '）') + '</span>'));
    });
    changes.statuses.forEach(function (entry) {
      box.appendChild(el('div', 'ds-note', '🏷️ ' + esc(fmtPlayer(entry.player) + '：' + entry.text)));
    });
    if (R.vortoxActive(s)) {
      box.appendChild(el('div', 'alert-banner', '<span class="alert-title">🌀 涡流假信息结算提醒</span>今晚善良信息位均已显示假信息警示；请核对实际给出的信息，并按数学家参考记录能力异常。'));
    }
    if (protectedOnes.length) {
      box.appendChild(el('div', 'ds-note',
        '🛡️ 今晚受保护：' + protectedOnes.map(function (p) {
          var source = p.protectBy === 'innkeeper' ? '旅店保护' : (p.protectBy === 'manual' ? '手动保护' : '僧侣保护');
          return esc(fmtPlayer(p) + '（' + source + '）');
        }).join('、') + '（若其被攻击，攻击无效）'));
    }
    var sailorAlive = s.players.find(function (p) { return !E.isDeadForRule(p) && p.trueRoleId === 'sailor'; });
    if (sailorAlive) box.appendChild(el('div', 'ds-note', '🍺 水手（' + sailorAlive.seat + '号）不会死亡。'));

    /* —— 黯月初升 / 梦殒春宵 死亡相关规则提示 —— */
    deaths.forEach(function (p) {
      if (p.trueRoleId === 'fool' && (p.deathCount || 0) === 1) {
        box.appendChild(el('div', 'ds-note',
          '🃏 弄臣（' + p.seat + '号）今晚是首次死亡：其能力使其不会死亡——可返回检查魔典将其改回存活。'));
      }
      if (p.trueRoleId === 'klutz') {
        box.appendChild(el('div', 'ds-note',
          '🎯 呆瓜（' + p.seat + '号）死亡：其需公开选择一名存活玩家，若选中邪恶玩家，其阵营立即落败。'));
      }
      if (p.trueRoleId === 'zombuul' && p.zombieFakedDeath) {
        box.appendChild(el('div', 'ds-note',
          '🧟 僵怖（' + p.seat + '号）已触发过假死：本次为真正死亡，按常规参与胜负判定。'));
      } else if (p.trueRoleId === 'zombuul') {
        box.appendChild(el('div', 'ds-note',
          '🧟 僵怖（' + p.seat + '号）今晚是首次死亡：应为假死（宣布死亡但保持存活）——可返回检查魔典修正。'));
      }
    });
    /* 茶艺师：其最近的两名存活邻居不会死亡
       （今晚刚死的玩家在被攻击时仍存活，邻座判定需把他们算作存活） */
    var tea = s.players.find(function (p) {
      return !E.isDeadForRule(p) && p.trueRoleId === 'tealady' && !p.statuses.drunk && !p.statuses.poisoned;
    });
    if (tea && deaths.length) {
      var n = s.players.length, neighbors = [];
      var aliveAtKill = function (pl) { return pl.alive || (pl.statuses && pl.statuses.diedTonight); };
      for (var dl = 1; dl < n; dl++) { var pl = s.players[(tea.seat - 1 - dl + n) % n]; if (aliveAtKill(pl)) { neighbors.push(pl); break; } }
      for (var dr2 = 1; dr2 < n; dr2++) { var pr = s.players[(tea.seat - 1 + dr2) % n]; if (aliveAtKill(pr)) { neighbors.push(pr); break; } }
      var teaHit = deaths.filter(function (p) {
        return neighbors.some(function (nb) { return nb.seat === p.seat; });
      });
      if (teaHit.length) {
        box.appendChild(el('div', 'ds-note',
          '🍵 茶艺师（' + tea.seat + '号）在场：其存活邻居不会死亡——' +
          teaHit.map(function (p) { return p.seat + '号'; }).join('、') +
          ' 的死亡需说书人改判（可返回检查魔典修正）。'));
      }
    }

    var row = el('div', 'ds-actions');
    var back = el('button', 'btn btn-ghost', '← 返回检查魔典'); back.type = 'button';
    back.addEventListener('click', closeDeathSettlement);
    var ok = el('button', 'btn btn-amber', '✔ 确定，进入第 ' + (s.dayCount + 1) + ' 天'); ok.type = 'button';
    ok.addEventListener('click', function () {
      closeDeathSettlement();
      enterDay();
    });
    row.appendChild(back); row.appendChild(ok);
    box.appendChild(row);
    box.appendChild(el('div', 'ds-note', '名单有误？点「返回检查魔典」，用席位面板修正生死后再回来结算。'));

    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeDeathSettlement(); });
    document.body.appendChild(overlay);
  }
  function closeDeathSettlement() {
    var m = document.getElementById('death-modal');
    if (m) m.remove();
  }

  function enterDay() {
    var s = App.state;
    if (E.pendingSteps(s).length) return;
    E.snapshot(s);
    E.settleNightDeaths(s); // 弹窗确认后才统一落地今夜死亡
    E.startDay(s);
    App.nightCtx = null; App.pick = null; App.pickSuspended = false; App.editSeat = null;
    App.wbMode = 'day';
    save(); renderAll();
  }
  function doUndo() {
    var s = App.state;
    if (!E.undo(s)) return;
    /* 撤回时同步关闭未处理的规则弹窗与死亡结算，避免旧弹窗基于已回滚的状态继续改盘 */
    closeRuleConfirm();
    closeDeathSettlement();
    App.ruleQueue = null;
    App.nightCtx = null; App.pick = null; App.pickSuspended = false; App.editSeat = null;
    App.wbMode = (s.phase === 'night') ? 'night' : 'day';
    save(); renderAll();
  }

  /* ============================================================
     夜序卡（停靠工作台，阻塞逻辑）
     ============================================================ */
  /* 选人绑定：新建与恢复夜序上下文时都会重绑（修复面板返回后选人失效） */
  function bindForStep(step, ctx) {
    App.pick = null;
    if (step.kind !== 'role') return;
    var role = BOTC.roleById(step.roleId);
    var wake = role.wake;
    var rules = targetRule(step.roleId);
    var twoPlayerInfo = ['washerwoman', 'librarian', 'investigator'].indexOf(step.roleId) >= 0;

    function mk(max, opts) {
      App.pick = {
        max: max, seats: ctx.seats, cls: (opts && opts.cls) || 'picked',
        excludeSeat: (opts && opts.excludeSelf) ? step.seat : null,
        blockSeats: (opts && opts.blockSeats) || null,
        allowDead: !!(opts && opts.allowDead),
        onChange: function () { renderNightStep($('#wb-body'), step); },
      };
    }

    if (step.isDrunkBelief) {
      if (wake === 'select') mk(1, rules);
      else if (wake === 'select2') mk(2, { cls: 'picked2', allowDead: rules.allowDead });
      else if (wake === 'generic') mk(rules.max > 0 ? rules.max : 1, { cls: 'picked2', allowDead: false });
    } else if (wake === 'select') {
      mk(1, rules);
    } else if (wake === 'select2') {
      mk(2, { cls: 'picked2', allowDead: rules.allowDead });
    } else if (wake === 'select-info') {
      mk(1, { allowDead: true });
    } else if (wake === 'sailor') {
      mk(1, { allowDead: false });   // 水手：仅存活玩家，可选自己
    } else if (wake === 'info' && twoPlayerInfo && !ctx.zero) {
      mk(2, { cls: 'picked2' });
    } else if (CUSTOM_WAKE[step.roleId]) {
      /* 专属交互角色：严格按 TARGET_RULES 建选人会话（数量/死活/排自己/仅死者/驱魔隔晚） */
      if (rules.max > 0) {
        var cOpts = { cls: 'picked2', allowDead: rules.allowDead, excludeSelf: rules.excludeSelf };
        if (rules.onlyDead) {
          cOpts.allowDead = true;
          cOpts.blockSeats = App.state.players.filter(function (x) { return !E.isDeadForRule(x); })
            .map(function (x) { return x.seat; });
        }
        if (rules.noTravelers) {
          cOpts.blockSeats = App.state.players.filter(function (x) { return x.isTraveler; })
            .map(function (x) { return x.seat; });
        }
        mk(rules.max, cOpts);
      }
    } else if (wake === 'generic') {
      /* 有目标规则的角色按规则过滤（数量/死活/自己）；无规则保持宽松 */
      var pkOpts = { cls: 'picked2', allowDead: TARGET_RULES[step.roleId] ? rules.allowDead : true };
      if (rules.max > 0) mk(rules.max, pkOpts);
    }
  }

  function ensureNightCtx(step) {
    if (App.nightCtx && App.nightCtx.step.key === step.key) {
      bindForStep(step, App.nightCtx);   // 恢复上下文时重建选人会话
      return App.nightCtx;
    }
    var ctx = App.nightCtx = {
      step: step, seats: [], outcome: null, successor: null,
      slotRole: null, zero: false, infoText: '', infoDirty: false,
      selCount: 0, fx: {}, sailorWho: 'target',
    };
    App.pickSuspended = false;

    if (step.kind === 'role') {
      var twoPlayerInfo = ['washerwoman', 'librarian', 'investigator'].indexOf(step.roleId) >= 0;
      if (twoPlayerInfo) {
        var rec = E.recommendTwoPlayerInfo(App.state, step);
        if (rec && rec.zero) ctx.zero = true;
      }
    }
    bindForStep(step, ctx);
    return ctx;
  }

  function renderNightStep(body, step) {
    var s = App.state;
    var ctx = ensureNightCtx(step);
    body.innerHTML = '';
    var prog = E.nightProgress(s);

    var card = el('div', 'wb-card');
    card.appendChild(el('div', 'night-progress',
      '第 ' + s.nightCount + ' 夜' + (E.nightType(s) === 'first' ? '（首夜）' : '') +
      ' · 夜序 ' + (prog.done + 1) + ' / ' + prog.total + ' · 确认后推进下一位'));

    /* —— 选人 / 查看面板 切换（夜晚随时可开玩家面板） —— */
    if (App.pick) {
      var toggle = el('button', 'btn btn-ghost pick-toggle',
        App.pickSuspended ? '🎯 恢复选人模式（继续点席位选人）' : '🔍 暂停选人，点击席位查看玩家面板');
      toggle.type = 'button';
      toggle.addEventListener('click', function () {
        App.pickSuspended = !App.pickSuspended;
        renderNightStep($('#wb-body'), step); renderBoard();
      });
      card.appendChild(toggle);
      if (App.pickSuspended) {
        card.appendChild(el('div', 'hint', '🔍 面板模式：点击任意席位打开玩家面板，返回后选人进度原样保留。'));
      }
    }

    /* —— 首夜固定流程节点 —— */
    if (step.kind === 'minionInfo' || step.kind === 'demonInfo') {
      renderFixedStep(card, step);
      renderNightFooter(card, step, ctx, false, false);
      body.appendChild(card);
      body.appendChild(renderLogCard());
      return;
    }

    var role = BOTC.roleById(step.roleId);
    var p = E.seatOf(s, step.seat);
    var deadSkip = E.isDeadForRule(p) && !step.deadWake && !R.vigorPuppetActs(s, p);

    card.appendChild(el('div', 'night-role-title',
      role.name + ' · ' + esc(fmtPlayer(p))));
    card.appendChild(el('div', 'night-role-sub',
      BOTC.TEAM_NAMES[(E.roleOf(p) || {}).team] +
      (p.isTraveler ? '（' + (p.travelerAlignment === 'evil' ? '邪恶' : '善良') + '）' : '') +
      (step.isDrunkBelief ? ' · ' + ({ drunk: '🍺 酒鬼', lunatic: '🌜 疯子', klutz: '🎯 呆瓜' }[p.trueRoleId] || '🍺 酒鬼') +
        '以为自己是他（技能无真实效果）' : '') +
      (step.deadWake ? ' · 今晚死亡，触发死后唤醒' : '')));
    card.appendChild(el('div', 'night-ability', esc(role.ability)));

    /* —— 官方说书人提示词 —— */
    var official = E.officialReminder(s, role);
    if (official && !deadSkip) {
      card.appendChild(el('div', 'story-reminder',
        '<span class="sr-label">📜 官方提示词</span>' + esc(official)));
    }

    if (deadSkip) {
      card.appendChild(el('div', 'grey-note', '该玩家已于今晚死亡，无死后触发技能，确认后跳过。'));
      renderNightFooter(card, step, ctx, false, true);
      body.appendChild(card);
      body.appendChild(renderLogCard());
      return;
    }

    /* —— 高危异常横幅 —— */
    var warns = E.anomalies(s, p.seat);
    if (warns.length) {
      card.appendChild(el('div', 'alert-banner',
        '<span class="alert-title">⚠ 高危异常提醒</span>' + warns.map(esc).join('<br>')));
    }

    /* —— 涡流全局：善良信息位获得假信息；效果类技能不显示无关横幅 —— */
    var infoReceiver = !E.isEvil(p) && (INFO_FLOW_ROLES[role.id] ||
      role.wake === 'info' || role.wake === 'select2' || role.wake === 'select-info');
    if (R.vortoxActive(s) && infoReceiver && !step.isDrunkBelief) {
      card.appendChild(el('div', 'alert-banner',
        '<span class="alert-title">🌀 涡流假信息</span>涡流存活且清醒：本次善良角色信息必须为【假】。系统展示的是实际盘面参考，请勿直接照给。'));
    }

    /* —— 交互区 —— */
    if (step.isDrunkBelief) renderDrunkBody(card, step, ctx, role, p);
    else if (CUSTOM_WAKE[role.id]) CUSTOM_WAKE[role.id](card, step, ctx, role, p);
    else if (role.wake === 'select') renderSelectBody(card, step, ctx, role, p);
    else if (role.wake === 'select2') renderSelect2Body(card, step, ctx, role, p);
    else if (role.wake === 'select-info') renderSelectInfoBody(card, step, ctx, role, p);
    else if (role.wake === 'info') renderInfoBody(card, step, ctx, role, p);
    else if (role.wake === 'sailor') renderSailorBody(card, step, ctx, role, p);
    else if (role.wake === 'generic') renderGenericBody(card, step, ctx, role, p);

    renderNightFooter(card, step, ctx, warns.length > 0, false);
    body.appendChild(card);
    body.appendChild(renderLogCard());
  }

  function renderFixedStep(card, step) {
    var s = App.state;
    card.appendChild(el('div', 'night-role-title',
      step.kind === 'minionInfo' ? '爪牙互认' : '恶魔信息（含 3 个伪装）'));
    card.appendChild(el('div', 'night-role-sub', '首夜固定流程'));
    card.appendChild(el('div', 'night-ability', esc(step.desc)));

    var box = el('div', 'info-ref');
    if (step.kind === 'minionInfo') {
      var minions = s.players.filter(function (p) {
        var r = E.roleOf(p); return p.alive && r && r.team === 'minion';
      });
      var demon = s.players.find(function (p) {
        var r = E.roleOf(p); return p.alive && r && r.team === 'demon';
      });
      box.innerHTML = '<span class="ref-label">请向爪牙展示</span>' +
        minions.map(function (p) { return esc(E.tag(p)); }).join('<br>') +
        '<br>恶魔是：' + (demon ? esc(fmtPlayer(demon)) : '（无存活恶魔）');
    } else {
      var minions2 = s.players.filter(function (p) {
        var r = E.roleOf(p); return p.alive && r && r.team === 'minion';
      });
      var ivoryNote = E.fabledInPlay(s, 'spiritofivory')
        ? '<br><br><b>象牙之灵在场：恶魔本局不获得伪装角色</b>'
        : '<br><br>3 个不在场伪装：<b>' +
          s.bluffs.map(function (id) { return esc((BOTC.roleById(id) || {}).name || id); }).join('、') + '</b>';
      box.innerHTML = '<span class="ref-label">请向恶魔展示</span>你的爪牙：' +
        (minions2.length ? minions2.map(function (p) { return esc(fmtPlayer(p)); }).join('、') : '无（5-6 人局）') +
        ivoryNote;
    }
    card.appendChild(box);
    var big = el('button', 'btn btn-amber', '📢 全屏大字报'); big.type = 'button';
    big.style.marginTop = '10px';
    big.addEventListener('click', function () { openBigscreen(stripTags(box.innerHTML)); });
    card.appendChild(big);
  }

  /* 座位号快捷点选条（与席位矩阵联动：同一 App.pick 会话） */
  function buildSeatChips(container, opts) {
    var s = App.state;
    var row = el('div', 'seat-chip-row');
    s.players.forEach(function (p) {
      var deadForRule = E.isDeadForRule(p);
      var chip = el('button', 'seat-chip' + (deadForRule ? ' dead-chip' : ''), String(p.seat));
      chip.type = 'button';
      chip.disabled = (opts.excludeSeat === p.seat) ||
        (opts.blockSeats && opts.blockSeats.indexOf(p.seat) >= 0) ||
        (opts.onlyDead ? !deadForRule : (deadForRule && !opts.allowDead));
      if (App.pick && App.pick.seats.indexOf(p.seat) >= 0) {
        chip.classList.add('selected');
        if (opts.amber) chip.classList.add('amber');
      }
      chip.addEventListener('click', function () { onSeatClick(p.seat); });
      row.appendChild(chip);
    });
    container.appendChild(row);
  }

  /* 选完目标后的"将生效"预览条（修复选人后无提示） */
  function renderEffectPreview(card, text) {
    card.appendChild(el('div', 'info-ref effect-preview',
      '<span class="ref-label">确认后将生效</span>' + esc(text)));
  }

  /* —— 单选技能（投毒者 / 僧侣 / 管家 / 小恶魔 / 官员 / 窃贼） —— */
  function renderSelectBody(card, step, ctx, role, p) {
    var s = App.state;
    var rules = targetRule(role.id);
    var hintText = {
      poisoner: '点选今晚的中毒目标（官方允许选择已死亡玩家；自动解除旧目标中毒）',
      monk: '点选今晚的守护目标（不能选择自己，也不能选择已死亡玩家）',
      butler: '点选主人（之后仅在主人投票时才能投票）',
      imp: '点选今晚的攻击目标（席位卡片高亮即为当前选择）',
      bureaucrat: '点选一名玩家：明天白天他的投票算作三票（不能选择自己）',
      thief: '点选一名玩家：明天白天他的投票算作负数（不能选择自己）',
    }[role.id] || '点选目标';
    card.appendChild(el('div', 'hint', hintText));
    buildSeatChips(card, {
      excludeSeat: rules.excludeSelf ? step.seat : null,
      allowDead: rules.allowDead,
    });

    if (!ctx.seats.length) return;
    var target = ctx.seats[0];
    var tp = E.seatOf(s, target);

    /* 非恶魔技能：选完立即显示生效预览 */
    if (role.id !== 'imp') {
      var effectText = {
        poisoner: fmtPlayer(tp) + ' 今晚及明天白天【中毒】（旧目标中毒解除）',
        monk: fmtPlayer(tp) + ' 今晚被【僧侣保护】，恶魔的负面能力对他无效',
        butler: fmtPlayer(tp) + ' 成为管家（' + step.seat + '号）的【主人】',
        bureaucrat: fmtPlayer(tp) + ' 明天白天的投票【算作三票】',
        thief: fmtPlayer(tp) + ' 明天白天的投票【算作负数】',
      }[role.id];
      if (effectText) renderEffectPreview(card, effectText);
      return;
    }

    /* —— 小恶魔攻击流程 —— */
    var warns = E.impWarnings(s, target);
    if (warns.length) {
      card.appendChild(el('div', 'alert-banner',
        '<span class="alert-title">⚠ 攻击目标异常检测</span>' + warns.map(esc).join('<br>')));
    }

    card.appendChild(el('div', 'seg-label', '请一键确认本次攻击的真实死活结果'));
    var seg = el('div', 'seg');
    var bDie = el('button', ctx.outcome === 'die' ? 'on' : '', '💀 目标死亡'); bDie.type = 'button';
    var bLive = el('button', ctx.outcome === 'live' ? 'on-green' : '', '🛡️ 存活 / 攻击无效'); bLive.type = 'button';
    bDie.addEventListener('click', function () { ctx.outcome = 'die'; renderNightStep($('#wb-body'), step); renderBoard(); });
    bLive.addEventListener('click', function () { ctx.outcome = 'live'; ctx.successor = null; renderNightStep($('#wb-body'), step); });
    seg.appendChild(bDie); seg.appendChild(bLive);
    card.appendChild(seg);

    // 恶魔自杀：选择接任爪牙（红唇女郎自动接管时仅提示）
    var imp = s.players.find(function (x) { return !E.isDeadForRule(x) && x.trueRoleId === 'imp'; });
    if (ctx.outcome === 'die' && imp && target === imp.seat) {
      var sw = s.players.find(function (x) { return !E.isDeadForRule(x) && x.trueRoleId === 'scarletwoman'; });
      if (sw && E.aliveCountNonTraveler(s) - 1 >= 5) {
        card.appendChild(el('div', 'info-ref',
          '<span class="ref-label">自动接任</span>红唇女郎（' + sw.seat + '号）存活且人数足够：确认后她将自动插入今夜队列并转变为新恶魔。'));
      } else {
        var minions = E.aliveMinions(s);
        if (!minions.length) {
          card.appendChild(el('div', 'hint', '没有存活爪牙可接任，恶魔血脉终结。'));
        } else {
          card.appendChild(el('div', 'seg-label', '恶魔自杀：指定接任的新小恶魔'));
          var row = el('div', 'seat-chip-row');
          minions.forEach(function (m) {
            var chip = el('button', 'seat-chip' + (ctx.successor === m.seat ? ' selected amber' : ''), m.seat + '');
            chip.type = 'button';
            chip.addEventListener('click', function () { ctx.successor = m.seat; renderNightStep($('#wb-body'), step); });
            row.appendChild(chip);
          });
          card.appendChild(row);
        }
      }
    }
  }

  /* —— 双选技能（占卜师） —— */
  function renderSelect2Body(card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint', '点选两名玩家（官方允许选择已死亡玩家），系统自动判定是否包含恶魔或干扰项。'));
    buildSeatChips(card, { allowDead: true, amber: true });
    if (ctx.seats.length !== 2) return;

    var a = E.seatOf(s, ctx.seats[0]), b = E.seatOf(s, ctx.seats[1]);
    var has = E.fortuneTellerResult(s, ctx.seats);
    var rh = (a.isRedHerring || b.isRedHerring) ? '\n（其中包含干扰项，会被误判为恶魔）' : '';
    var ref = '判定参考（仅说书人可见）\n' + a.seat + '号与 ' + b.seat + '号之中' +
      (has ? '【有】' : '【没有】') + '恶魔' + rh + '\n建议手势：' + (has ? '是 👍' : '否 👎') +
      (p.statuses.poisoned || p.statuses.drunk ? '\n⚠ 占卜师处于异常状态：请自由决定真假' : '');
    card.appendChild(el('div', 'info-ref', esc(ref)));
    var big = el('button', 'btn btn-amber', '📢 全屏大字报（向玩家展示结果）'); big.type = 'button';
    big.style.marginTop = '10px';
    big.addEventListener('click', function () { openBigscreen(has ? '是' : '否'); });
    card.appendChild(big);
  }

  /* —— 选人后给信息（守鸦人） —— */
  function renderSelectInfoBody(card, step, ctx, role, p) {
    card.appendChild(el('div', 'hint', '守鸦人点选一名玩家（可选死者），查看其真实角色。'));
    buildSeatChips(card, { allowDead: true });
    if (!ctx.seats.length) return;
    var text = E.ravenkeeperReveal(App.state, ctx.seats[0]);
    card.appendChild(el('div', 'info-ref',
      '<span class="ref-label">真实参考（仅说书人可见）</span>' + esc(text)));
    var big = el('button', 'btn btn-amber', '📢 全屏大字报'); big.type = 'button';
    big.style.marginTop = '10px';
    big.addEventListener('click', function () { openBigscreen(text); });
    card.appendChild(big);
  }

  /* —— 水手（Sailor）：选存活玩家 → 二选一谁醉酒 → 黄昏自动解除 —— */
  function renderSailorBody(card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint',
      '点选一名【存活】玩家（可选择水手自己），然后决定谁醉酒直至下个黄昏。水手不会死亡。'));
    buildSeatChips(card, { allowDead: false });
    if (!ctx.seats.length) return;

    var tp = E.seatOf(s, ctx.seats[0]);
    card.appendChild(el('div', 'seg-label', '谁醉酒直至下个黄昏？'));
    var seg = el('div', 'seg');
    var bT = el('button', ctx.sailorWho === 'target' ? 'on' : '',
      '🎯 ' + esc(fmtPlayer(tp)) + ' 醉酒'); bT.type = 'button';
    var bS = el('button', ctx.sailorWho === 'self' ? 'on' : '',
      '🍺 水手（' + step.seat + '号）自己醉酒'); bS.type = 'button';
    bT.addEventListener('click', function () { ctx.sailorWho = 'target'; renderNightStep($('#wb-body'), step); });
    bS.addEventListener('click', function () { ctx.sailorWho = 'self'; renderNightStep($('#wb-body'), step); });
    seg.appendChild(bT); seg.appendChild(bS);
    card.appendChild(seg);
    renderEffectPreview(card,
      (ctx.sailorWho === 'self' ? '水手（' + step.seat + '号）' : fmtPlayer(tp)) +
      ' 醉酒直至下个黄昏（入夜时自动解除）；醉酒期间其信息类能力可能出错');
  }

  /* —— 信息型技能 —— */
  function renderInfoBody(card, step, ctx, role, p) {
    var s = App.state;
    var twoPlayer = ['washerwoman', 'librarian', 'investigator'].indexOf(role.id) >= 0;

    if (twoPlayer && !ctx.zero) {
      card.appendChild(el('div', 'hint',
        '点选组装信息：可直接点左侧席位卡片，被选的两位会高亮。角色位点开为搜索选择器。'));
      var slotRow = el('div', 'slot-row');
      var seatA = ctx.seats[0], seatB = ctx.seats[1];
      function seatSlot(label, seatVal, idx) {
        var slot = el('button', 'slot' + (seatVal ? ' filled' : ''), '');
        slot.type = 'button';
        slot.innerHTML = '<span class="slot-label">' + label + '</span>' +
          '<span class="slot-val">' + (seatVal ? seatVal + '号' : '点席位选人') + '</span>';
        slot.addEventListener('click', function () {
          if (seatVal) {
            ctx.seats.splice(idx, 1);
            renderNightStep($('#wb-body'), step); renderBoard();
          }
        });
        return slot;
      }
      slotRow.appendChild(seatSlot('玩家 A', seatA, 0));
      slotRow.appendChild(seatSlot('玩家 B', seatB, 1));
      var onlyTeam = { washerwoman: 'townsfolk', librarian: 'outsider', investigator: 'minion' }[role.id];
      var roleSlot = el('button', 'slot role-slot' + (ctx.slotRole ? ' filled' : ''), '');
      roleSlot.type = 'button';
      roleSlot.innerHTML = '<span class="slot-label">展示的角色</span>' +
        '<span class="slot-val">' + (ctx.slotRole ? esc(BOTC.roleById(ctx.slotRole).name) : '点击选择') + '</span>';
      roleSlot.addEventListener('click', function () {
        openWbPicker({
          title: '选择要展示的角色（' + BOTC.TEAM_NAMES[onlyTeam] + '）',
          onlyTeam: onlyTeam,
          inPlayIds: s.players.map(function (x) { return x.trueRoleId; }),
          onPick: function (id) {
            ctx.slotRole = id;
            App.wbMode = 'night'; App.picker = null;
            renderAll();
          },
        });
      });
      slotRow.appendChild(roleSlot);
      card.appendChild(slotRow);

      var rec = el('button', 'rec-btn', '⚡ 一键填入真实推荐（绝不含本人）'); rec.type = 'button';
      rec.addEventListener('click', function () {
        var r = E.recommendTwoPlayerInfo(s, step);
        if (r && !r.zero) {
          ctx.seats.length = 0;
          r.seats.forEach(function (x) { ctx.seats.push(x); });
          ctx.slotRole = r.roleId;
          ctx.infoDirty = false;
          renderNightStep($('#wb-body'), step); renderBoard();
        }
      });
      card.appendChild(rec);

      var composed = null;
      if (ctx.seats.length === 2 && ctx.slotRole) {
        composed = ctx.seats[0] + '号 或 ' + ctx.seats[1] + '号\n之中有一人是「' + BOTC.roleById(ctx.slotRole).name + '」';
      }
      if (!ctx.infoDirty) ctx.infoText = composed || '';
      if (composed) card.appendChild(el('div', 'info-ref',
        '<span class="ref-label">大字报预览</span>' + esc(ctx.infoDirty ? ctx.infoText : composed)));
      renderTweak(card, ctx, step);
      renderBigBtn(card, function () { return ctx.infoText || composed || '（尚未组装信息）'; });
      return;
    }

    if (twoPlayer && ctx.zero) {
      if (!ctx.infoDirty) ctx.infoText = '本局没有外来者：0';
      card.appendChild(el('div', 'info-ref',
        '<span class="ref-label">真实参考</span>本局没有外来者：向玩家展示 <b>0</b>'));
      renderTweak(card, ctx, step);
      renderBigBtn(card, function () { return ctx.infoText || '0'; });
      return;
    }

    var ref = E.referenceInfo(s, step);
    if (!ctx.infoDirty) ctx.infoText = ref.replace(/^【[^】]*】\s*/, '');
    card.appendChild(el('div', 'info-ref',
      '<span class="ref-label">系统计算的真实参考值（仅说书人可见）</span>' + esc(ref)));
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText; });
  }

  /* —— 通用交互（未定制角色：选 0/1/2 人 + 官方reminders挂载 + 状态勾选 + 参考信息 + 大字报） —— */
  function renderGenericBody(card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint',
      '通用结算：按官方提示词操作。可点选 0-2 名相关玩家、挂载官方标记与状态；选人后立即给出真实参考。'));

    /* 点选人数切换 */
    card.appendChild(el('div', 'seg-label', '本技能涉及的玩家数量'));
    var seg = el('div', 'seg');
    [[0, '不点选'], [1, '选 1 人'], [2, '选 2 人']].forEach(function (opt) {
      var b = el('button', ctx.selCount === opt[0] ? 'on' : '', opt[1]);
      b.type = 'button';
      b.addEventListener('click', function () {
        ctx.selCount = opt[0];
        while (ctx.seats.length > ctx.selCount) ctx.seats.shift();
        renderNightStep($('#wb-body'), step); renderBoard();
      });
      seg.appendChild(b);
    });
    card.appendChild(seg);

    if (ctx.selCount > 0) {
      /* 目标合法性：官方文本限定"存活玩家"的角色禁用死人 chip */
      var gRules = targetRule(role.id);
      var hasGRule = !!TARGET_RULES[role.id];
      /* 驱魔人：官方规则禁止连续两晚选择同一名玩家 */
      var exoLast = (role.id === 'exorcist' && p.abilityMemory && p.abilityMemory.lastTarget) || null;
      if (exoLast) {
        card.appendChild(el('div', 'hint',
          '官方规则：驱魔人不能连续两晚选择同一名玩家（昨晚选择了 ' + exoLast + ' 号，今晚不可再选）。'));
      }
      buildSeatChips(card, {
        allowDead: hasGRule ? gRules.allowDead : true,
        amber: true,
      });

      /* 每个被选玩家：官方 reminders 挂载 + 状态勾选 + 自定义标记 */
      ctx.seats.forEach(function (seat) {
        var tp = E.seatOf(s, seat);
        if (!tp) return;
        ctx.fx[seat] = ctx.fx[seat] || { marks: {}, note: '', reminders: {} };
        var fx = ctx.fx[seat];

        /* 官方 reminders（如 祖母→孙子）：勾选即在确认时挂载到该玩家 */
        if (role.reminders && role.reminders.length) {
          card.appendChild(el('div', 'seg-label', '挂载到 ' + esc(fmtPlayer(tp)) + ' 的官方标记'));
          var rpills = el('div', 'pill-grid');
          role.reminders.forEach(function (tok) {
            var on = !!fx.reminders[tok];
            var pill = el('button', 'pill' + (on ? ' on p-rh' : ''), esc(tok));
            pill.type = 'button';
            pill.addEventListener('click', function () {
              fx.reminders[tok] = !fx.reminders[tok];
              renderNightStep($('#wb-body'), step);
            });
            rpills.appendChild(pill);
          });
          card.appendChild(rpills);
        }

        card.appendChild(el('div', 'seg-label', '对 ' + esc(fmtPlayer(tp)) + ' 生效（勾选即应用）'));
        var pills = el('div', 'pill-grid');
        [
          ['poisoned', '🧪 中毒'], ['drunk', '🍺 醉酒'], ['protectedTonight', '🛡️ 保护'],
          ['kill', '💀 死亡'], ['revive', '❤️ 复活'],
        ].forEach(function (def) {
          var on = !!fx.marks[def[0]];
          var pill = el('button', 'pill' + (on ? ' on p-poison' : ''), def[1]);
          pill.type = 'button';
          pill.addEventListener('click', function () {
            fx.marks[def[0]] = !fx.marks[def[0]];
            renderNightStep($('#wb-body'), step);
          });
          pills.appendChild(pill);
        });
        card.appendChild(pills);
        var note = el('input', 'rp-search'); note.type = 'text';
        note.placeholder = '自定义标记（可选，如：被得知 / 已用能力）';
        note.value = fx.note || '';
        note.addEventListener('input', function () { fx.note = note.value; });
        card.appendChild(note);
      });

      /* —— 选人后即时真实参考（仅说书人可见）+ 自动预填大字报 —— */
      var picked = ctx.seats.map(function (seat) { return E.seatOf(s, seat); }).filter(Boolean);
      if (picked.length) {
        var refLines = picked.map(function (tp) {
          var tr = E.roleOf(tp);
          var stat = [];
          if (E.isDeadForRule(tp)) stat.push(tp.alive ? '今夜待死' : '已死亡');
          if (tp.statuses.poisoned) stat.push('中毒');
          if (tp.statuses.drunk) stat.push('醉酒');
          return fmtPlayer(tp) + ' — 真实角色「' + (tr ? tr.name : '?') + '」（' +
            (BOTC.TEAM_NAMES[tr ? tr.team : ''] || '?') + '）' +
            (stat.length ? ' · ' + stat.join('·') : '');
        });
        card.appendChild(el('div', 'info-ref',
          '<span class="ref-label">被选者真实参考（仅说书人可见）</span>' + refLines.map(esc).join('<br>')));
        if (!ctx.infoDirty) {
          ctx.infoText = picked.map(function (tp) {
            var tr = E.roleOf(tp);
            return tp.seat + '号 是「' + (tr ? tr.name : '?') + '」';
          }).join('\n');
        }
      }
    }

    /* 技能文本与信息编辑 */
    if (!ctx.infoDirty && ctx.selCount === 0) ctx.infoText = '';
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  }

  function renderTweak(card, ctx, step) {
    var det = el('details', 'tweak');
    det.appendChild(el('summary', '', '✏️ 信息文案（输入即编辑，用于大字报与日志）'));
    var ta = el('textarea', 'info-edit');
    ta.value = ctx.infoText;
    ta.addEventListener('input', function () { ctx.infoText = ta.value; ctx.infoDirty = true; });
    det.appendChild(ta);
    card.appendChild(det);
  }

  function renderBigBtn(card, getText) {
    var big = el('button', 'btn btn-amber', '📢 全屏大字报（向线下玩家展示）'); big.type = 'button';
    big.style.marginTop = '10px';
    big.addEventListener('click', function () { openBigscreen(getText()); });
    card.appendChild(big);
  }

  /* —— 酒鬼（按以为的角色走形态，无真实效果） —— */
  function renderDrunkBody(card, step, ctx, role, p) {
    var s = App.state;
    /* 疯子：以为自己是恶魔——首夜展示爪牙与 3 个伪装，常夜模拟攻击（无真实击杀） */
    if (p.trueRoleId === 'lunatic') {
      if (E.nightType(s) === 'first') {
        var minionLines = s.players.filter(function (x) {
          var xr = E.roleOf(x);
          return xr && xr.team === 'minion';
        }).map(function (x) { return x.seat + '号 ' + (x.name || ''); });
        var bluffLines = (s.bluffs || []).map(function (id) {
          return (BOTC.roleById(id) || {}).name || id;
        });
        card.appendChild(el('div', 'hint', '疯子以为自己是恶魔：向其展示在场的爪牙，以及 3 个伪装（不在场的善良角色）。'));
        refBox(card, '在场爪牙（向疯子展示）', minionLines.length ? minionLines : ['（本局无爪牙）']);
        refBox(card, '恶魔的 3 个伪装', bluffLines.length ? bluffLines : ['（未设置伪装，可在开局配置中补充）']);
        return;
      }
      card.appendChild(el('div', 'hint', '疯子模拟攻击：让其照常点选目标以保持伪装，但【不产生任何真实击杀】。'));
      buildSeatChips(card, { allowDead: false, amber: true });
      return;
    }
    if (role.wake === 'select' || role.wake === 'select2' || role.wake === 'sailor') {
      card.appendChild(el('div', 'hint',
        '让酒鬼照常点选以保持伪装，但其选择【不产生任何真实效果】（不会真的有人醉酒/中毒）。'));
      buildSeatChips(card, { allowDead: false, amber: true });
    } else {
      if (!ctx.infoDirty) ctx.infoText = '（请编造虚假信息）';
      card.appendChild(el('div', 'hint', '酒鬼的信息必须虚假。可展开微调编造内容：'));
      renderTweak(card, ctx, step);
      renderBigBtn(card, function () { return ctx.infoText; });
    }
  }

  /* ============================================================
     专属夜序交互注册表（黯月初升 / 梦殒春宵 全量角色）
     CUSTOM_WAKE[roleId](card, step, ctx, role, p)   渲染交互区
     CUSTOM_VALIDATE[roleId](s, step, ctx, role, p)  返回错误文案或 null
     CUSTOM_CONFIRM[roleId](s, step, ctx, role, p)   确认结算（snapshot 已在 confirmStep 完成）
     ============================================================ */
  var CUSTOM_WAKE = {}, CUSTOM_VALIDATE = {}, CUSTOM_CONFIRM = {};

  function segRow(card, step, label, options, currentFn, onPick) {
    card.appendChild(el('div', 'seg-label', label));
    var seg = el('div', 'seg');
    options.forEach(function (opt) {
      var b = el('button', currentFn() === opt[0] ? 'on' : '', opt[1]);
      b.type = 'button';
      b.addEventListener('click', function () {
        onPick(opt[0]);
        renderNightStep($('#wb-body'), step); renderBoard();
      });
      seg.appendChild(b);
    });
    card.appendChild(seg);
  }
  function rolePickBtn(card, step, ctx, label, pool, onPick) {
    var b = el('button', 'btn btn-ghost role-pick-btn',
      label + (ctx.pickedRoleId ? '：' + ((BOTC.roleById(ctx.pickedRoleId) || {}).name || '?') : '（点击选择）'));
    b.type = 'button';
    b.addEventListener('click', function () {
      openWbPicker({
        title: label,
        pool: pool || undefined,
        onPick: function (id) {
          ctx.pickedRoleId = id;
          if (onPick) onPick(id);
          App.picker = null; App.wbMode = 'night';
          renderAll();
        },
      });
    });
    card.appendChild(b);
  }
  function refBox(card, label, lines) {
    card.appendChild(el('div', 'info-ref',
      '<span class="ref-label">' + esc(label) + '</span>' + lines.map(esc).join('<br>')));
  }
  function setAutoInfo(ctx, text) { if (!ctx.infoDirty) ctx.infoText = text; }
  function customChips(card, step, role, extra) {
    var rules = targetRule(role.id);
    var opts = {
      allowDead: rules.allowDead, amber: true,
      excludeSeat: rules.excludeSelf ? step.seat : null,
      onlyDead: rules.onlyDead,
      blockSeats: rules.noTravelers ? App.state.players.filter(function (x) { return x.isTraveler; })
        .map(function (x) { return x.seat; }) : null,
    };
    if (extra) Object.keys(extra).forEach(function (k) { opts[k] = extra[k]; });
    buildSeatChips(card, opts);
  }
  function infoLog(s, role, p, text) {
    E.log(s, role.name + '（' + p.seat + '号）：' + text +
      ((p.statuses.poisoned || p.statuses.drunk) ? '（处于中毒/醉酒状态，信息真假由说书人裁定）' : ''), 'info');
  }
  /* 死亡触发型角色的夜间提醒步（真实联动由死亡弹窗链完成） */
  function triggerNoteHandler(noteText) {
    return function (card, step, ctx, role, p) {
      card.appendChild(el('div', 'grey-note', noteText));
    };
  }

  /* ———————————— 黯月初升（SNR） ———————————— */

  /* 祖母：指定"孙子"（自动挂载标记；恶魔杀死孙子时祖母联动死亡，见死亡弹窗链） */
  CUSTOM_WAKE.grandmother = function (card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint', '点选 1 名其他存活玩家作为祖母的"孙子"（确认后自动挂载标记；若恶魔杀死孙子，祖母也死亡）。'));
    customChips(card, step, role);
    if (ctx.seats.length) {
      var t = E.seatOf(s, ctx.seats[0]);
      renderEffectPreview(card, fmtPlayer(t) + ' 成为祖母的【孙子】（挂载「祖母的孙子」标记）');
    }
  };
  CUSTOM_VALIDATE.grandmother = function (s, step, ctx) {
    if (!ctx.seats.length) return '请点选 1 名玩家作为祖母的孙子';
    return null;
  };
  CUSTOM_CONFIRM.grandmother = function (s, step, ctx, role, p) {
    var t = E.seatOf(s, ctx.seats[0]);
    s.players.forEach(function (x) { removeMark(x, 'grandchild'); });
    addMark(t, 'grandchild', '👵 祖母的孙子');
    E.log(s, '祖母（' + p.seat + '号）指定 ' + fmtPlayer(t) + ' 为其孙子。', 'night');
  };

  /* 侍女：选 2 人，得知其中今晚被唤醒过的人数 */
  CUSTOM_WAKE.chambermaid = function (card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint', '点选 2 名玩家（不能选自己）：系统统计其中【今晚实际被唤醒过】的人数（死亡跳过不计入）。'));
    customChips(card, step, role);
    if (ctx.seats.length === 2) {
      var woken = s.nightWoken || [];
      var cnt = ctx.seats.filter(function (seat) { return woken.indexOf(seat) >= 0; }).length;
      refBox(card, '系统参考（仅说书人可见）', ['两人中今晚已被唤醒的人数：' + cnt + ' 人']);
      setAutoInfo(ctx, '你选择的两人中，有 ' + cnt + ' 人今晚被唤醒过。');
    }
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  };
  CUSTOM_VALIDATE.chambermaid = function (s, step, ctx) {
    return ctx.seats.length < 2 ? '请点选 2 名玩家' : null;
  };
  CUSTOM_CONFIRM.chambermaid = function (s, step, ctx, role, p) {
    infoLog(s, role, p, '查看 ' + ctx.seats.join('、') + ' 号：' + (ctx.infoText || ''));
  };

  /* 驱魔人：选恶魔则封魔（夜序自动跳过恶魔） */
  CUSTOM_WAKE.exorcist = function (card, step, ctx, role, p) {
    var s = App.state;
    var last = p.abilityMemory && p.abilityMemory.lastTarget;
    card.appendChild(el('div', 'hint', '点选 1 名玩家：若其为恶魔，恶魔今晚无法行动。' +
      (last != null ? '（官方规则：不能与昨晚的 ' + last + ' 号重复，已自动禁用）' : '')));
    customChips(card, step, role);
    if (ctx.seats.length) {
      var t = E.seatOf(s, ctx.seats[0]);
      var tr = E.roleOf(t);
      refBox(card, '被选者真实参考（仅说书人可见）', [
        fmtPlayer(t) + ' — 「' + (tr ? tr.name : '?') + '」（' + (BOTC.TEAM_NAMES[tr ? tr.team : ''] || '?') + '）',
        tr && tr.team === 'demon' ? '⚠ 是恶魔：确认后恶魔今晚的所有夜序自动跳过' : '非恶魔：无封魔效果',
      ]);
    }
  };
  CUSTOM_VALIDATE.exorcist = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) return null; // 允许放弃（直接确认）
    var last = p.abilityMemory && p.abilityMemory.lastTarget;
    if (last != null && ctx.seats[0] === last) return '驱魔人不能连续两晚选择同一名玩家（昨晚：' + last + ' 号）';
    return null;
  };
  CUSTOM_CONFIRM.exorcist = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) { E.log(s, '驱魔人（' + p.seat + '号）今晚未使用能力。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    var tr = E.roleOf(t);
    p.abilityMemory = p.abilityMemory || {};
    p.abilityMemory.lastTarget = t.seat;
    s.players.forEach(function (x) { removeMark(x, 'exorcist'); });
    addMark(t, 'exorcist', '🔯 被驱魔');
    if (tr && tr.team === 'demon') {
      s.exorcistBlockNight = s.nightCount;
      E.log(s, '驱魔人（' + p.seat + '号）选中了恶魔 ' + fmtPlayer(t) + '：恶魔今晚无法行动（夜序已自动跳过；恶魔今晚得知驱魔人在场）。', 'night');
    } else {
      E.log(s, '驱魔人（' + p.seat + '号）选择了 ' + fmtPlayer(t) + '（非恶魔，无封魔效果）。', 'night');
    }
  };

  /* 旅店老板：选 2 人保护，其中 1 人醉酒 */
  CUSTOM_WAKE.innkeeper = function (card, step, ctx, role, p) {
    card.appendChild(el('div', 'hint', '点选 2 名存活玩家：两人今晚免于死亡，但其中 1 人醉酒至下个黄昏。'));
    customChips(card, step, role);
    if (ctx.seats.length === 2) {
      segRow(card, step, '选择两人中谁醉酒（另一人保持清醒）',
        ctx.seats.map(function (st) { return [st, st + ' 号醉酒']; }),
        function () { return ctx.innDrunk; },
        function (v) { ctx.innDrunk = v; });
    }
  };
  CUSTOM_VALIDATE.innkeeper = function (s, step, ctx) {
    if (ctx.seats.length === 0) return null; // 允许放弃（直接确认）
    if (ctx.seats.length < 2) return '请再选 1 名（共 2 名），或清空已选以放弃';
    if (ctx.innDrunk == null) return '请选择两人中谁醉酒';
    return null;
  };
  CUSTOM_CONFIRM.innkeeper = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) { E.log(s, '旅店老板（' + p.seat + '号）今晚未使用保护。', 'night'); return; }
    ctx.seats.forEach(function (st) {
      var t = E.seatOf(s, st);
      t.statuses.protectedTonight = true;
      t.protectBy = 'innkeeper';
      if (st === ctx.innDrunk) { t.statuses.drunk = true; addMark(t, 'inndrunk', '🍺 旅店醉酒'); }
    });
    E.log(s, '旅店老板（' + p.seat + '号）保护 ' + ctx.seats.join('、') + ' 号（今晚免于死亡），其中 ' +
      ctx.innDrunk + ' 号醉酒至下个黄昏。', 'night');
  };

  /* 赌徒：选人 + 猜角色，猜错自死 */
  CUSTOM_WAKE.gambler = function (card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家并猜测其角色：猜错则赌徒死亡。'));
    customChips(card, step, role);
    rolePickBtn(card, step, ctx, '赌徒猜测的角色');
    if (ctx.seats.length && ctx.pickedRoleId) {
      var t = E.seatOf(s, ctx.seats[0]);
      var hit = t.trueRoleId === ctx.pickedRoleId;
      refBox(card, '系统判定（仅说书人可见）', [
        fmtPlayer(t) + ' 真实角色「' + ((E.roleOf(t) || {}).name || '?') + '」；猜测「' +
        BOTC.roleById(ctx.pickedRoleId).name + '」 → ' + (hit ? '✔ 猜对，无惩罚' : '✘ 猜错：确认后赌徒死亡'),
      ]);
    }
  };
  CUSTOM_VALIDATE.gambler = function (s, step, ctx) {
    if (!ctx.seats.length && !ctx.pickedRoleId) return null; // 允许放弃（直接确认）
    if (!ctx.seats.length) return '请点选 1 名玩家（或清空已选角色以放弃）';
    if (!ctx.pickedRoleId) return '请选择赌徒猜测的角色';
    return null;
  };
  CUSTOM_CONFIRM.gambler = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) { E.log(s, '赌徒（' + p.seat + '号）今晚放弃下注。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    var hit = t.trueRoleId === ctx.pickedRoleId;
    E.log(s, '赌徒（' + p.seat + '号）赌 ' + fmtPlayer(t) + ' 是「' + BOTC.roleById(ctx.pickedRoleId).name +
      '」：' + (hit ? '猜对。' : '猜错，赌徒死亡。'), 'night');
    if (!hit) requestKill(p.seat, '赌徒猜错角色', { noSnapshot: true });
  };

  /* 造谣者：宣言判定为假则点选 1 人死亡 */
  CUSTOM_WAKE.gossip = function (card, step, ctx, role, p) {
    var s = App.state;
    var dr = s.dayRecords || {};
    card.appendChild(el('div', 'info-ref',
      '<span class="ref-label">白天宣言记录</span>' +
      (dr.gossipText ? esc(dr.gossipText) : '<i>（白天未记录宣言内容）</i>') +
      '<br>当前判定：' + esc({ pending: '待定', 'true': '✔ 正确', 'false': '✘ 错误' }[dr.gossipVerdict || 'pending'])));
    segRow(card, step, '宣言判定（可现场改判）',
      [['pending', '待定'], ['true', '✔ 正确'], ['false', '✘ 错误']],
      function () { return (App.state.dayRecords || {}).gossipVerdict || 'pending'; },
      function (v) {
        App.state.dayRecords = App.state.dayRecords || { day: App.state.dayCount, gossipText: '', demonVoted: null, minionNominated: null };
        App.state.dayRecords.gossipVerdict = v;
      });
    if ((dr.gossipVerdict || 'pending') === 'false') {
      card.appendChild(el('div', 'hint', '宣言为假：点选 1 名存活玩家死亡（造谣的代价）。'));
      customChips(card, step, role);
    } else {
      card.appendChild(el('div', 'hint', '宣言为真/待定：今晚无人因造谣死亡，直接确认即可。'));
    }
  };
  CUSTOM_VALIDATE.gossip = function (s, step, ctx) {
    if (((s.dayRecords || {}).gossipVerdict) === 'false' && !ctx.seats.length) {
      return '宣言判为错误：请点选 1 名将死亡的玩家';
    }
    return null;
  };
  CUSTOM_CONFIRM.gossip = function (s, step, ctx, role, p) {
    var dr = s.dayRecords || {};
    if (dr.gossipVerdict === 'false' && ctx.seats.length) {
      E.log(s, '造谣者（' + p.seat + '号）的宣言被判为假：' + ctx.seats[0] + ' 号死亡。', 'night');
      requestKill(ctx.seats[0], '造谣者的错误宣言', { noSnapshot: true });
    } else {
      E.log(s, '造谣者（' + p.seat + '号）宣言判定为' +
        (dr.gossipVerdict === 'true' ? '正确' : '待定') + '：今晚无人因此死亡。', 'night');
    }
  };

  /* 教授：每局一次，复活 1 名已死亡玩家 */
  CUSTOM_WAKE.professor = function (card, step, ctx, role, p) {
    if (p.abilityUsed) {
      card.appendChild(el('div', 'grey-note', '教授的复活能力每局限一次：本局已使用，确认后跳过。'));
      return;
    }
    card.appendChild(el('div', 'hint', '点选 1 名【已死亡】玩家将其复活（每局一次）；不选人直接确认则保留能力。'));
    customChips(card, step, role);
  };
  CUSTOM_VALIDATE.professor = function (s, step, ctx, role, p) {
    if (p.abilityUsed && ctx.seats.length) return '教授的能力本局已使用';
    return null;
  };
  CUSTOM_CONFIRM.professor = function (s, step, ctx, role, p) {
    if (p.abilityUsed) return;
    if (!ctx.seats.length) { E.log(s, '教授（' + p.seat + '号）今晚未使用复活能力。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    E.revivePlayer(s, t.seat);
    p.abilityUsed = true;
    addMark(p, 'profused', '📚 复活能力已用');
    E.log(s, '教授（' + p.seat + '号）复活了 ' + fmtPlayer(t) + '（能力耗尽）。', 'night');
  };

  /* 侍臣：每局一次，选一个角色灌醉 3 夜 */
  CUSTOM_WAKE.courtier = function (card, step, ctx, role, p) {
    if (p.abilityUsed) {
      card.appendChild(el('div', 'grey-note', '侍臣的能力每局限一次：本局已使用，确认后跳过。'));
      return;
    }
    var s = App.state;
    card.appendChild(el('div', 'hint', '选择一个角色：持有该角色的玩家醉酒 3 夜 3 天（每局一次）；不选直接确认则保留能力。'));
    rolePickBtn(card, step, ctx, '选择要灌醉的角色');
    if (ctx.pickedRoleId) {
      var holder = s.players.find(function (x) { return x.trueRoleId === ctx.pickedRoleId; });
      refBox(card, '系统参考（仅说书人可见）', [
        holder ? '「' + BOTC.roleById(ctx.pickedRoleId).name + '」在场：' + fmtPlayer(holder) + '（将被灌醉 3 夜）'
               : '「' + BOTC.roleById(ctx.pickedRoleId).name + '」不在场：技能无效果',
      ]);
    }
  };
  CUSTOM_CONFIRM.courtier = function (s, step, ctx, role, p) {
    if (p.abilityUsed) return;
    if (!ctx.pickedRoleId) { E.log(s, '侍臣（' + p.seat + '号）今晚未使用能力。', 'night'); return; }
    p.abilityUsed = true;
    addMark(p, 'courtierused', '🍷 侍臣能力已用');
    var rn = BOTC.roleById(ctx.pickedRoleId).name;
    var holder = s.players.find(function (x) { return x.trueRoleId === ctx.pickedRoleId; });
    if (holder) {
      holder.statuses.drunk = true;
      holder.extraMarks = (holder.extraMarks || []).filter(function (m) { return m.key !== 'courtier'; });
      holder.extraMarks.push({ key: 'courtier', label: '侍臣醉酒·剩 3 夜', nights: 3 });
      E.log(s, '侍臣（' + p.seat + '号）灌醉了「' + rn + '」：' + fmtPlayer(holder) + ' 醉酒 3 夜 3 天。', 'night');
    } else {
      E.log(s, '侍臣（' + p.seat + '号）选择了「' + rn + '」：该角色不在场，无效果（能力仍视为已用）。', 'night');
    }
  };

  /* 教父：首夜得知在场外来者；外来者死亡后的夜晚可报复击杀 */
  CUSTOM_WAKE.godfather = function (card, step, ctx, role, p) {
    var s = App.state;
    if (E.nightType(s) === 'first') {
      var outsiders = s.players.filter(function (x) {
        var r = E.roleOf(x); return r && r.team === 'outsider';
      });
      refBox(card, '在场外来者（首夜信息）', outsiders.length
        ? outsiders.map(function (x) { return fmtPlayer(x) + ' — ' + (E.roleOf(x) || {}).name; })
        : ['本局没有外来者在场']);
      setAutoInfo(ctx, outsiders.length
        ? '在场外来者：' + outsiders.map(function (x) { return x.seat + '号 ' + (E.roleOf(x) || {}).name; }).join('、')
        : '本局没有外来者');
      renderTweak(card, ctx, step);
      renderBigBtn(card, function () { return ctx.infoText || role.name; });
    } else {
      card.appendChild(el('div', 'hint',
        '有外来者死亡（' + (s.outsiderDeathMark ? s.outsiderDeathMark.seat + ' 号' : '') +
        '）：教父今晚可报复击杀 1 名存活玩家；不选人直接确认则放弃。'));
      customChips(card, step, role);
    }
  };
  CUSTOM_CONFIRM.godfather = function (s, step, ctx, role, p) {
    if (E.nightType(s) === 'first') {
      infoLog(s, role, p, '得知在场外来者：' + (ctx.infoText || '（略）'));
    } else {
      if (s.outsiderDeathMark) s.outsiderDeathMark.consumed = true;
      if (ctx.seats.length) {
        var t = E.seatOf(s, ctx.seats[0]);
        E.log(s, '教父（' + p.seat + '号）报复击杀 ' + fmtPlayer(t) + '。', 'night');
        requestKill(t.seat, '教父报复', { noSnapshot: true });
      } else {
        E.log(s, '教父（' + p.seat + '号）放弃今晚的报复击杀。', 'night');
      }
    }
  };

  /* 魔鬼代言人：保护 1 人，明天处决不死 */
  CUSTOM_WAKE.devilsadvocate = function (card, step, ctx, role, p) {
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家：若其明天被处决，不会死亡（处决时弹窗确认）。'));
    customChips(card, step, role);
    var last = p.abilityMemory && p.abilityMemory.lastTarget;
    if (last != null && ctx.seats[0] === last) {
      card.appendChild(el('div', 'alert-banner',
        '<span class="alert-title">⚠ 连续保护提醒</span>上一夜已保护过该玩家（' + last +
        ' 号），魔鬼代言人不能连续两晚选择同一名玩家。仍可由说书人点【无视风险，继续】强制结算。'));
    }
  };
  CUSTOM_VALIDATE.devilsadvocate = function (s, step, ctx, role, p) {
    var last = p.abilityMemory && p.abilityMemory.lastTarget;
    if (last != null && ctx.seats[0] === last) {
      return '上一夜已保护过该玩家（' + last + ' 号），魔鬼代言人不能连续两晚选择同一名玩家';
    }
    return null;
  };
  CUSTOM_CONFIRM.devilsadvocate = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) { E.log(s, '魔鬼代言人（' + p.seat + '号）今晚未选择保护目标。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    p.abilityMemory = p.abilityMemory || {};
    p.abilityMemory.lastTarget = t.seat;
    s.players.forEach(function (x) { removeMark(x, 'devilsadvocate'); });
    addMark(t, 'devilsadvocate', '🛡️ 处决不死（魔代）');
    E.log(s, '魔鬼代言人（' + p.seat + '号）保护 ' + fmtPlayer(t) + '：若其明天被处决，不会死亡。', 'night');
  };

  /* 刺客：每局一次，无视保护击杀 */
  CUSTOM_WAKE.assassin = function (card, step, ctx, role, p) {
    if (p.abilityUsed) {
      card.appendChild(el('div', 'grey-note', '刺客的刺杀能力每局限一次：本局已使用，确认后跳过。'));
      return;
    }
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家刺杀：无视保护与不死能力（每局一次）；不选人直接确认则保留。'));
    customChips(card, step, role);
  };
  CUSTOM_VALIDATE.assassin = function (s, step, ctx, role, p) {
    if (p.abilityUsed && ctx.seats.length) return '刺客的能力本局已使用';
    return null;
  };
  CUSTOM_CONFIRM.assassin = function (s, step, ctx, role, p) {
    if (p.abilityUsed || !ctx.seats.length) return;
    p.abilityUsed = true;
    addMark(p, 'assassinused', '🗡️ 刺杀能力已用');
    var t = E.seatOf(s, ctx.seats[0]);
    E.log(s, '刺客（' + p.seat + '号）刺杀 ' + fmtPlayer(t) + '（无视保护）。', 'night');
    requestKill(t.seat, '刺客刺杀', { noSnapshot: true, ignoreFool: true, ignoreTealady: true });
  };

  /* 普卡：新目标中毒，旧目标毒发身亡 */
  CUSTOM_WAKE.pukka = function (card, step, ctx, role, p) {
    var last = p.abilityMemory && p.abilityMemory.lastTarget;
    if (last != null) {
      var lp = E.seatOf(App.state, last);
      if (lp) {
        card.appendChild(el('div', 'info-ref',
          '<span class="ref-label">昨晚的中毒目标</span>' +
          esc(fmtPlayer(lp) + (!E.isDeadForRule(lp) ? '（确认后今晚毒发身亡）' : (lp.alive ? '（今夜已待死）' : '（已死亡）')))));
      }
    }
    card.appendChild(el('div', 'hint', '点选 1 名玩家中毒；昨晚的中毒目标将在确认后死亡并康复。'));
    customChips(card, step, role);
  };
  CUSTOM_CONFIRM.pukka = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) { E.log(s, '普卡（' + p.seat + '号）今晚未选择目标。', 'night'); return; }
    p.abilityMemory = p.abilityMemory || {};
    var last = p.abilityMemory.lastTarget;
    var t = E.seatOf(s, ctx.seats[0]);
    if (last != null && last !== t.seat) {
      var lp = E.seatOf(s, last);
      if (lp) {
        if ((lp.poisonBy || 'poisoner') === 'pukka') { lp.statuses.poisoned = false; lp.poisonBy = null; }
        removeMark(lp, 'pukka');
        if (!E.isDeadForRule(lp)) {
          E.log(s, '普卡之毒发作：' + fmtPlayer(lp) + ' 死亡并康复。', 'death');
          requestKill(lp.seat, '普卡之毒发作', { noSnapshot: true });
        }
      }
    }
    E.setPoison(s, t.seat, 'pukka');
    addMark(t, 'pukka', '☠️ 普卡之毒');
    p.abilityMemory.lastTarget = t.seat;
    E.log(s, '普卡（' + p.seat + '号）使 ' + fmtPlayer(t) + ' 中毒（明晚毒发）。', 'night');
  };

  /* 沙巴洛斯：杀 2 人，可复活此前被其杀死者 */
  CUSTOM_WAKE.shabaloth = function (card, step, ctx, role, p) {
    card.appendChild(el('div', 'hint', '点选 1-2 名存活玩家吞噬；随后可选择复活一名此前被沙巴洛斯杀死的玩家。'));
    customChips(card, step, role);
    p.abilityMemory = p.abilityMemory || {};
    var killed = (p.abilityMemory.killed || []).filter(function (st) {
      var x = E.seatOf(App.state, st); return x && E.isDeadForRule(x);
    });
    if (killed.length) {
      var opts = killed.map(function (st) { return [st, '❤️ 复活 ' + st + ' 号']; });
      opts.push([null, '不复活']);
      segRow(card, step, '可选：复活一名被你杀死的玩家（可能是善良玩家）', opts,
        function () { return ctx.shabRevive != null ? ctx.shabRevive : null; },
        function (v) { ctx.shabRevive = v; });
    }
  };
  CUSTOM_VALIDATE.shabaloth = function (s, step, ctx) {
    return ctx.seats.length < 1 ? '请点选今晚的吞噬目标（1-2 人）' : null;
  };
  CUSTOM_CONFIRM.shabaloth = function (s, step, ctx, role, p) {
    p.abilityMemory = p.abilityMemory || {};
    p.abilityMemory.killed = p.abilityMemory.killed || [];
    if (ctx.shabRevive != null) {
      var rp = E.seatOf(s, ctx.shabRevive);
      if (rp && E.isDeadForRule(rp)) {
        E.revivePlayer(s, rp.seat);
        E.log(s, '沙巴洛斯的反噬：' + fmtPlayer(rp) + ' 复活。', 'night');
      }
    }
    ctx.seats.forEach(function (st) {
      var t = E.seatOf(s, st);
      E.log(s, '沙巴洛斯（' + p.seat + '号）吞噬 ' + fmtPlayer(t) + '。', 'night');
      if (p.abilityMemory.killed.indexOf(st) < 0) p.abilityMemory.killed.push(st);
      requestKill(st, '沙巴洛斯夜间攻击', { noSnapshot: true });
    });
  };

  /* 珀：可蓄力不杀，蓄力后至多杀 3 人 */
  CUSTOM_WAKE.po = function (card, step, ctx, role, p) {
    p.abilityMemory = p.abilityMemory || {};
    var charged = !!p.abilityMemory.charge;
    segRow(card, step, '珀的行动方式（官方：可选择不击杀蓄力，下一刀至多 3 人）',
      [['hold', '🔥 蓄力（今晚不杀）'], ['kill', '🗡️ 击杀' + (charged ? '（已蓄力：至多 3 人）' : '（选 1 人）')]],
      function () { return ctx.poMode || (charged ? 'kill' : 'hold'); },
      function (v) { ctx.poMode = v; });
    var mode = ctx.poMode || (charged ? 'kill' : 'hold');
    if (mode === 'kill') {
      card.appendChild(el('div', 'hint', charged ? '已蓄力：点选 1-3 名玩家死亡。' : '未蓄力：点选 1 名玩家死亡。'));
      customChips(card, step, role);
    } else {
      card.appendChild(el('div', 'hint', '今晚不击杀，蓄力至下一刀（下一次可杀至多 3 人）。'));
    }
  };
  CUSTOM_VALIDATE.po = function (s, step, ctx, role, p) {
    var charged = !!(p.abilityMemory && p.abilityMemory.charge);
    var mode = ctx.poMode || (charged ? 'kill' : 'hold');
    if (mode !== 'kill') return null;
    if (!ctx.seats.length) return '请选择击杀目标';
    if (!charged && ctx.seats.length > 1) return '未蓄力时只能击杀 1 人（先选蓄力，下一刀至多 3 人）';
    return null;
  };
  CUSTOM_CONFIRM.po = function (s, step, ctx, role, p) {
    p.abilityMemory = p.abilityMemory || {};
    var charged = !!p.abilityMemory.charge;
    var mode = ctx.poMode || (charged ? 'kill' : 'hold');
    if (mode === 'hold') {
      p.abilityMemory.charge = true;
      E.log(s, '珀（' + p.seat + '号）今晚蓄力，未击杀。', 'night');
    } else {
      p.abilityMemory.charge = false;
      ctx.seats.forEach(function (st) {
        E.log(s, '珀（' + p.seat + '号）击杀 ' + fmtPlayer(E.seatOf(s, st)) + '。', 'night');
        requestKill(st, '珀的夜间攻击', { noSnapshot: true });
      });
    }
  };

  /* 僵怖 / 方古 / 亡骨魔 / 诺-达鲺 / 涡流：恶魔夜刀（各自附加规则） */
  /* 僵怖：首夜不唤醒；非首夜仅当"今天无人标有死于今日"时才被唤醒并必须袭击 */
  CUSTOM_WAKE.zombuul = function (card, step, ctx, role, p) {
    var s = App.state;
    if (E.anyDiedToday(s)) {
      var diedWho = s.players.filter(function (x) { return x.statuses && x.statuses.diedToday; })
        .map(function (x) { return x.seat + '号'; }).join('、');
      card.appendChild(el('div', 'grey-note',
        '今日白天已有玩家标有「死于今日」（' + diedWho + '）：今晚【不唤醒僵怖】。本步直接【确认】跳过。'));
      return;
    }
    card.appendChild(el('div', 'hint', '今日白天无人标有「死于今日」：僵怖今晚被唤醒。选择任意 1 名玩家——确认后僵怖入睡，该玩家被标记为死亡（必选，不能放弃）。'));
    customChips(card, step, role);
    if (ctx.seats.length) {
      var t = E.seatOf(s, ctx.seats[0]);
      renderEffectPreview(card, fmtPlayer(t) + ' 被僵怖袭击：挂载【死亡】标记');
    }
  };
  CUSTOM_VALIDATE.zombuul = function (s, step, ctx) {
    if (E.anyDiedToday(s)) return null;   // 门控：今晚不唤醒
    if (!ctx.seats.length) return '今日无人标有「死于今日」：僵怖必须选择 1 名玩家袭击';
    return null;
  };
  CUSTOM_CONFIRM.zombuul = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) {
      E.log(s, E.anyDiedToday(s)
        ? '今日白天已有玩家标有「死于今日」：僵怖（' + p.seat + '号）今晚未被唤醒（跳过）。'
        : '僵怖（' + p.seat + '号）今晚未袭击。', 'night');
      return;
    }
    var t = E.seatOf(s, ctx.seats[0]);
    E.log(s, '僵怖（' + p.seat + '号）袭击 ' + fmtPlayer(t) + '。', 'night');
    requestKill(t.seat, '僵怖夜间攻击', { noSnapshot: true });
  };

  CUSTOM_WAKE.fanggu = function (card, step, ctx, role, p) {
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家。官方规则：若击杀的是【外来者】且本局尚未转化过，改为【原方古死亡】，该外来者存活并变成邪恶的新方古（每局限一次）。'));
    customChips(card, step, role);
    if (App.state.fangguJumped) card.appendChild(el('div', 'alert-banner', '<span class="alert-title">🦇 方古已转移过</span>本局方古已成功转移一次，本次即使命中外来者也不再转移，按普通袭击结算。'));
    if (ctx.seats.length) {
      var t = E.seatOf(App.state, ctx.seats[0]);
      var tr = E.roleOf(t);
      if (tr && tr.team === 'outsider' && !App.state.fangguJumped) {
        refBox(card, '转化预警（官方规则）', [
          fmtPlayer(t) + ' 是外来者「' + tr.name + '」：确认后将弹窗执行转化——其存活并成为新方古，原方古（' + p.seat + '号）死亡。',
        ]);
      }
    }
  };
  CUSTOM_CONFIRM.fanggu = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) { E.log(s, '方古（' + p.seat + '号）今晚未袭击。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    var tr = E.roleOf(t);
    /* 官方：被该能力杀死的外来者改为变成邪恶的方古，且原方古代替他死亡（每局限一次，全场标记） */
    var canJump = !s.fangguJumped && tr && tr.team === 'outsider' && t.alive && !t.statuses.diedTonight;
    if (canJump) {
      E.log(s, '方古（' + p.seat + '号）袭击了外来者 ' + fmtPlayer(t) + '：触发转化判定。', 'night');
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '🦇', title: '方古转化（每局限一次）',
          sub: '方古（' + p.seat + '号）杀死了外来者 ' + fmtPlayer(t) + '（' + tr.name + '）。',
          lines: [
            '官方规则：改为【原方古死亡】，该外来者【存活】并变成邪恶的新方古（不触发其死亡能力，如心上人不醉酒）。',
            '新方古也是恶魔：他若死亡，善良阵营获胜。"限一次"标记此后全场持续。',
          ],
          options: [
            { label: '🦇 按官方转化：外来者变新方古，原方古死亡', cls: 'btn confirm-danger', onPick: function () {
              E.snapshot(s);
              R.changeRole(s, t.seat, 'fanggu', { reason: '方古首次转移' });
              R.suppressRole(s, t.seat, 'fanggu');
              addMark(t, 'fanggu2', '🦇 新生代方古（邪恶）');
              s.fangguJumped = true;
              E.log(s, '方古转化：' + fmtPlayer(t) + ' 存活并成为邪恶的新方古；原方古（' + p.seat + '号）代替其死亡。', 'status');
              save(); renderAll();
              requestKill(p.seat, '方古转化：原方古代替死亡', { noSnapshot: true });
            } },
            { label: '无视风险继续：不转化，按普通袭击结算', cls: 'btn btn-ghost', onPick: function () {
              E.log(s, '方古杀死外来者但未转化（说书人裁定/保护判定）。', 'status');
              t.killedByDemonSeat = p.seat;
              requestKill(t.seat, '方古夜间攻击', { noSnapshot: true });
            } },
          ],
        });
      });
      return;
    }
    E.log(s, '方古（' + p.seat + '号）袭击 ' + fmtPlayer(t) + '。', 'night');
    t.killedByDemonSeat = p.seat;
    requestKill(t.seat, '方古夜间攻击', { noSnapshot: true });
  };

  CUSTOM_WAKE.vigormortis = function (card, step, ctx, role, p) {
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家死亡；若其为爪牙，其保留能力且左右邻近镇民之一中毒（含已死亡镇民）。'));
    customChips(card, step, role);
    if (ctx.seats.length) {
      var t = E.seatOf(App.state, ctx.seats[0]);
      var tr = E.roleOf(t);
      if (tr && tr.team === 'minion') {
        card.appendChild(el('div', 'alert-banner', '<span class="alert-title">💀 亡骨魔击杀爪牙</span>该爪牙保留能力且不会再次死亡；确认后必须选择一名邻近镇民中毒，或无视风险稍后手动处理。'));
      }
    }
  };
  CUSTOM_CONFIRM.vigormortis = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) { E.log(s, '亡骨魔（' + p.seat + '号）今晚未袭击。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    var tr = E.roleOf(t);
    E.log(s, '亡骨魔（' + p.seat + '号）袭击 ' + fmtPlayer(t) + '。', 'night');
    t.killedByDemonSeat = p.seat;
    requestKill(t.seat, '亡骨魔夜间攻击', {
      noSnapshot: true,
      onDone: function () {
        var t2 = E.seatOf(s, t.seat);
        if (!tr || tr.team !== 'minion' || !E.isDeadForRule(t2)) return;
        /* 官方：被杀爪牙保留能力（亡骨魔存活且清醒健康期间），其邻近两名镇民之一中毒（含已死亡镇民） */
        R.addMark(t2, 'vigorkeep', '💀 亡骨魔傀儡（保留能力·不再死亡）', { sourceSeat: p.seat });
        E.log(s, '亡骨魔杀死了爪牙 ' + fmtPlayer(t2) + '：其保留能力（挂载傀儡标记），且其一名镇民邻居中毒。', 'night');
        var nb = townsfolkNeighborsAnyOf(s, t2.seat);
        if (!nb.length) {
          enqueueRuleModal(function () {
            openRuleConfirm({
              icon: '💀', title: '亡骨魔：没有可中毒的镇民邻居',
              lines: ['未找到邻近镇民。可稍后手动调整，当前夜序不会锁死。'],
              options: [{ label: '无视风险继续', cls: 'btn btn-amber' }],
            });
          });
          save(); renderAll(); return;
        }
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '💀', title: '亡骨魔：选择中毒的镇民邻居',
            sub: '被杀爪牙（' + t2.seat + ' 号）邻近的镇民之一中毒（官方：顺时针/逆时针各取最近一名镇民，说书人选其一；已死亡镇民也会中毒）：',
            players: nb.map(function (x) { return x.seat; }),
            onPlayer: function (st) {
              var x = E.seatOf(s, st);
              E.snapshot(s);
              E.setPoison(s, st, 'vigor:' + p.seat);
              R.addMark(x, 'vigor', '💀 亡骨魔之毒（来源 ' + p.seat + ' 号）', { sourceSeat: p.seat });
              E.log(s, fmtPlayer(x) + ' 因亡骨魔能力中毒（亡骨魔死亡或失去能力时康复）。', 'status');
              save(); renderAll();
            },
            options: [{ label: '无视风险继续（稍后手动挂中毒）', cls: 'btn btn-ghost' }],
          });
        });
      },
    });
  };
  /* 亡骨魔傀儡的邻居判定：左右各取最近一名镇民，不跳过已死亡玩家（官方：即使该镇民已经死亡也会中毒） */
  function townsfolkNeighborsAnyOf(s, seat) {
    var n = s.players.length, out = [];
    function isTownsfolk(x) { var r = E.roleOf(x); return r && r.team === 'townsfolk'; }
    for (var dl = 1; dl < n; dl++) {
      var pl = s.players[(seat - 1 - dl + n) % n];
      if (isTownsfolk(pl)) { out.push(pl); break; }
    }
    for (var dr = 1; dr < n; dr++) {
      var pr = s.players[(seat - 1 + dr) % n];
      if (isTownsfolk(pr) && out.indexOf(pr) < 0) { out.push(pr); break; }
    }
    return out;
  }

  CUSTOM_WAKE.nodashii = function (card, step, ctx, role, p) {
    var nb = R.nearestAliveTownsfolk(App.state, p.seat);
    if (nb.length) {
      refBox(card, '诺-达鲺最近的存活镇民（持续中毒）', nb.map(function (x) { return fmtPlayer(x); }));
    }
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家死亡；诺-达鲺左右两侧最近的存活镇民持续中毒，死亡/复活/变身后自动重算。'));
    customChips(card, step, role);
  };
  CUSTOM_CONFIRM.nodashii = function (s, step, ctx, role, p) {
    R.reconcile(s);
    if (ctx.seats.length) {
      var t = E.seatOf(s, ctx.seats[0]);
      t.killedByDemonSeat = p.seat;
      E.log(s, '诺-达鲺（' + p.seat + '号）袭击 ' + fmtPlayer(t) + '。', 'night');
      requestKill(t.seat, '诺-达鲺夜间攻击', { noSnapshot: true });
    } else {
      E.log(s, '诺-达鲺（' + p.seat + '号）今晚未袭击。', 'night');
    }
  };

  CUSTOM_WAKE.vortox = function (card, step, ctx, role, p) {
    card.appendChild(el('div', 'alert-banner',
      '<span class="alert-title">🌀 涡流规则</span>涡流存活且清醒期间，所有信息类技能得到的信息必须为【假】。'));
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家死亡。'));
    customChips(card, step, role);
  };
  CUSTOM_CONFIRM.vortox = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) { E.log(s, '涡流（' + p.seat + '号）今晚未袭击。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    E.log(s, '涡流（' + p.seat + '号）袭击 ' + fmtPlayer(t) + '。', 'night');
    t.killedByDemonSeat = p.seat;
    requestKill(t.seat, '涡流夜间攻击', { noSnapshot: true });
  };

  /* 月之子 / 心上人 / 理发师 / 修补匠：死亡触发型，夜间提醒步 */
  CUSTOM_WAKE.moonchild = triggerNoteHandler('月之子的能力在其死亡时自动弹窗联动（公开选择 1 名存活玩家，善良则死亡）。本步仅为提醒，确认后跳过。');
  CUSTOM_WAKE.sweetheart = triggerNoteHandler('心上人的能力在其死亡时自动弹窗联动（1 名玩家从此醉酒）。本步仅为提醒，确认后跳过。');
  CUSTOM_WAKE.barber = triggerNoteHandler('理发师死亡时自动弹窗提示恶魔可交换 2 名玩家角色。本步仅为提醒，确认后跳过。');
  /* 修补匠：可能随时死亡（说书人裁定）；提供一键置死（走保护判定链），步仍需确认推进 */
  CUSTOM_WAKE.tinker = function (card, step, ctx, role, p) {
    card.appendChild(el('div', 'grey-note', '修补匠可能随时死亡——由说书人裁定时机。若裁定其今晚死亡，点击下方按钮（自动走弄臣/茶艺师等保护判定）；无论是否死亡，本步都需【确认】推进夜序。'));
    if (!E.isDeadForRule(p)) {
      var dieBtn = el('button', 'btn btn-ghost', '💀 修补匠今晚死亡（说书人裁定）');
      dieBtn.type = 'button';
      dieBtn.style.flex = '0 0 auto';
      dieBtn.style.width = 'auto';
      dieBtn.style.marginTop = '8px';
      dieBtn.addEventListener('click', function () {
        requestKill(p.seat, '修补匠的能力', {});
      });
      card.appendChild(dieBtn);
    } else {
      card.appendChild(el('div', 'grey-note', '修补匠已死亡，本步直接确认跳过。'));
    }
  };

  /* ———————————— 梦殒春宵（BMR） ———————————— */

  /* 钟表匠：恶魔与最近爪牙的座位距离 */
  CUSTOM_WAKE.clockmaker = function (card, step, ctx, role, p) {
    var best = R.computeClockmaker(App.state);
    if (!best) {
      refBox(card, '系统参考', ['场上无恶魔或无爪牙，无法计算。']);
      setAutoInfo(ctx, '0（当前无恶魔或爪牙，请按说书人裁定给信息）');
    } else {
      refBox(card, '系统参考（仅说书人可见）', [
        '恶魔：' + fmtPlayer(best.demon) + '；最近爪牙：' + fmtPlayer(best.minion),
        '环形座位距离：' + best.distance + ' 个座位（相邻为 1）',
      ]);
      setAutoInfo(ctx, '恶魔与最近的爪牙相距 ' + best.distance + ' 个座位。');
    }
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  };
  CUSTOM_CONFIRM.clockmaker = function (s, step, ctx, role, p) {
    infoLog(s, role, p, '得知：' + (ctx.infoText || '（略）'));
  };

  /* 筑梦师：选人，得知其真实角色 + 另一角色 */
  CUSTOM_WAKE.dreamer = function (card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家（不能选自己或旅行者）：展示 1 个善良角色与 1 个邪恶角色，其中一个是真实角色。'));
    customChips(card, step, role);
    if (ctx.seats.length) {
      var t = E.seatOf(s, ctx.seats[0]);
      var tr = E.roleOf(t);
      refBox(card, '目标真实角色（必含其一）', [fmtPlayer(t) + ' — 「' + (tr ? tr.name : '?') + '」']);
      /* 官方规则：筑梦师得知 1 善 1 恶——假角色必须与目标真实角色阵营对立 */
      var tGood = tr && (tr.team === 'townsfolk' || tr.team === 'outsider');
      var dreamerPool = R.dreamerPool(s, t);
      card.appendChild(el('div', 'hint', '另一个角色须为' + (tGood ? '【邪恶】（爪牙/恶魔）' : '【善良】（镇民/外来者）') + '角色（与真实角色阵营对立）。'));
      rolePickBtn(card, step, ctx, '选择展示的另一个角色', dreamerPool);
      var recommend = el('button', 'btn btn-ghost', '一键推荐对立的第二个角色'); recommend.type = 'button';
      recommend.addEventListener('click', function () {
        if (!dreamerPool.length) return;
        ctx.pickedRoleId = dreamerPool[Math.floor(Math.random() * dreamerPool.length)].id;
        ctx.infoDirty = false;
        renderNightStep($('#wb-body'), step);
      });
      card.appendChild(recommend);
      if (ctx.pickedRoleId) {
        setAutoInfo(ctx, t.seat + ' 号 是「' + (tr ? tr.name : '?') + '」或「' + BOTC.roleById(ctx.pickedRoleId).name + '」。');
      }
    }
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  };
  CUSTOM_VALIDATE.dreamer = function (s, step, ctx) {
    if (!ctx.seats.length) return '请点选 1 名玩家';
    if (!ctx.pickedRoleId) return '请选择展示的第二个角色';
    return null;
  };
  CUSTOM_CONFIRM.dreamer = function (s, step, ctx, role, p) {
    infoLog(s, role, p, '查看 ' + ctx.seats[0] + ' 号：' + (ctx.infoText || ''));
  };

  /* 舞蛇人：选中恶魔则交换身份，原恶魔变为中毒舞蛇人 */
  CUSTOM_WAKE.snakecharmer = function (card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家：若其为恶魔，双方交换角色与阵营，原恶魔变为中毒的舞蛇人。'));
    customChips(card, step, role);
    if (ctx.seats.length) {
      var t = E.seatOf(s, ctx.seats[0]);
      var tr = E.roleOf(t);
      refBox(card, '被选者真实参考（仅说书人可见）', [
        fmtPlayer(t) + ' — 「' + (tr ? tr.name : '?') + '」（' + (BOTC.TEAM_NAMES[tr ? tr.team : ''] || '?') + '）',
        tr && tr.team === 'demon' ? '⚠ 是恶魔：确认后将弹窗执行交换' : '非恶魔：无效果',
      ]);
    }
  };
  CUSTOM_CONFIRM.snakecharmer = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) { E.log(s, '舞蛇人（' + p.seat + '号）今晚未选择目标。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    var tr = E.roleOf(t);
    if (!(tr && tr.team === 'demon')) {
      E.log(s, '舞蛇人（' + p.seat + '号）选择了 ' + fmtPlayer(t) + '（非恶魔，无效果）。', 'night');
      return;
    }
    E.log(s, '舞蛇人（' + p.seat + '号）选中了恶魔 ' + fmtPlayer(t) + '！', 'night');
    enqueueRuleModal(function () {
      openRuleConfirm({
        icon: '🐍', title: '舞蛇人选中恶魔：交换身份',
        sub: fmtPlayer(p) + '（舞蛇人）⇄ ' + fmtPlayer(t) + '（' + tr.name + '）交换角色与阵营；原恶魔变为中毒的舞蛇人（能力失效）。',
        options: [
          { label: '🐍 确认交换', cls: 'btn confirm-danger', onPick: function () {
            E.snapshot(s);
            var demonId = t.trueRoleId;
            R.changeRole(s, t.seat, 'snakecharmer', { reason: '舞蛇人交换' });
            E.setPoison(s, t.seat, 'snake:' + t.seat); // 永久中毒，直到再次变身
            addMark(t, 'snaked', '🐍 原为恶魔·现中毒舞蛇人');
            R.changeRole(s, p.seat, demonId, { reason: '舞蛇人交换' });
            addMark(p, 'snaked', '🐍 原为舞蛇人·现恶魔');
            R.suppressRole(s, t.seat, 'snakecharmer');
            R.suppressRole(s, p.seat, demonId);
            E.log(s, '交换完成：' + p.seat + ' 号成为「' + tr.name + '」（邪恶）；' + t.seat + ' 号成为中毒的舞蛇人。双方今晚均不因新角色再次行动。', 'status');
            save(); renderAll();
          } },
          { label: '暂不交换（醉酒/中毒/裁定）', cls: 'btn btn-ghost', onPick: function () {
            E.log(s, '舞蛇人选中恶魔但未交换（说书人裁定能力失效）。', 'status');
          } },
        ],
      });
    });
  };

  /* 数学家：汇总醉毒、保护、能力失效与涡流造成的异常，可由说书人定稿。 */
  CUSTOM_WAKE.mathematician = function (card, step, ctx, role, p) {
    var ref = R.mathReference(App.state);
    refBox(card, '系统参考：上个黎明以来能力异常的玩家', ref.events.length
      ? ref.events.map(function (e) { return fmtPlayer(E.seatOf(App.state, e.seat)) + '：' + e.reason; })
      : ['（无自动记录；线下特殊裁定可手动改数）']);
    segRow(card, step, '定稿：能力未正常生效的玩家数量',
      [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5+']],
      function () { return ctx.mathCount != null ? ctx.mathCount : Math.min(ref.count, 5); },
      function (v) { ctx.mathCount = v; });
    var cnt = ctx.mathCount != null ? ctx.mathCount : ref.count;
    setAutoInfo(ctx, '今晚有 ' + cnt + ' 名玩家的能力因其他角色能力而未正常生效。');
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  };
  CUSTOM_CONFIRM.mathematician = function (s, step, ctx, role, p) {
    infoLog(s, role, p, '得知：' + (ctx.infoText || ''));
  };

  /* 卖花女孩 / 城镇公告员：读白天专项记录 */
  CUSTOM_WAKE.flowergirl = function (card, step, ctx, role, p) {
    var v = (App.state.dayRecords || {}).demonVoted;
    refBox(card, '白天记录参考', [
      v === 'yes' ? '恶魔今天【投过票】（是）' :
      v === 'no' ? '恶魔今天【没有投票】（否）' :
      '白天未记录恶魔投票情况——请先线下确认，或在明天白天用【白天专项记录】补录',
    ]);
    if (v != null) setAutoInfo(ctx, v === 'yes' ? '是：恶魔今天投过票。' : '否：恶魔今天没有投票。');
    segRow(card, step, '夜间补录：恶魔今天是否投过票', [['yes', '是'], ['no', '否']],
      function () { return v; }, function (value) {
        ensureDayRecords(App.state).demonVoted = value; ctx.infoDirty = false;
      });
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  };
  CUSTOM_CONFIRM.flowergirl = function (s, step, ctx, role, p) {
    infoLog(s, role, p, '得知：' + (ctx.infoText || '（白天未记录，线下裁定）'));
  };
  CUSTOM_WAKE.towncrier = function (card, step, ctx, role, p) {
    var v = (App.state.dayRecords || {}).minionNominated;
    refBox(card, '白天记录参考', [
      v === 'yes' ? '爪牙今天【发起过提名】（是）' :
      v === 'no' ? '爪牙今天【没有发起提名】（否）' :
      '白天未记录爪牙提名情况——请先线下确认，或在明天白天用【白天专项记录】补录',
    ]);
    if (v != null) setAutoInfo(ctx, v === 'yes' ? '是：爪牙今天发起过提名。' : '否：爪牙今天没有发起提名。');
    segRow(card, step, '夜间补录：爪牙今天是否发起过提名', [['yes', '是'], ['no', '否']],
      function () { return v; }, function (value) {
        ensureDayRecords(App.state).minionNominated = value; ctx.infoDirty = false;
      });
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  };
  CUSTOM_CONFIRM.towncrier = function (s, step, ctx, role, p) {
    infoLog(s, role, p, '得知：' + (ctx.infoText || '（白天未记录，线下裁定）'));
  };

  /* 神谕者：已死亡邪恶玩家数 */
  CUSTOM_WAKE.oracle = function (card, step, ctx, role, p) {
    var s = App.state;
    var deadEvil = R.deadEvil(s, p.seat);
    refBox(card, '系统参考：已死亡的邪恶玩家', deadEvil.length
      ? deadEvil.map(function (x) { return fmtPlayer(x) + '（' + (E.roleOf(x) || {}).name + '）'; })
      : ['（无）']);
    setAutoInfo(ctx, '当前有 ' + deadEvil.length + ' 名邪恶玩家已死亡。');
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  };
  CUSTOM_CONFIRM.oracle = function (s, step, ctx, role, p) {
    infoLog(s, role, p, '得知：' + (ctx.infoText || ''));
  };

  /* 女裁缝：每局一次，比对 2 人阵营异同 */
  CUSTOM_WAKE.seamstress = function (card, step, ctx, role, p) {
    var s = App.state;
    if (p.seamstressUsed) {
      card.appendChild(el('div', 'grey-note', '女裁缝的能力每局限一次：本局已使用。'));
      return;
    }
    card.appendChild(el('div', 'hint', '点选除自己外的 2 名玩家：得知两人是否属于同一阵营（每局一次）。不选可保留到以后夜晚。'));
    customChips(card, step, role);
    if (ctx.seats.length === 2) {
      var a = E.seatOf(s, ctx.seats[0]), b = E.seatOf(s, ctx.seats[1]);
      var same = E.isEvil(a) === E.isEvil(b);
      refBox(card, '系统判定（仅说书人可见）', [
        fmtPlayer(a) + ' — ' + (E.isEvil(a) ? '邪恶' : '善良') + '；' + fmtPlayer(b) + ' — ' + (E.isEvil(b) ? '邪恶' : '善良'),
        '→ 两人属于【' + (same ? '同一' : '不同') + '】阵营',
      ]);
      setAutoInfo(ctx, ctx.seats[0] + ' 号与 ' + ctx.seats[1] + ' 号属于' + (same ? '同一' : '不同') + '阵营。');
    }
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  };
  CUSTOM_VALIDATE.seamstress = function (s, step, ctx, role, p) {
    if (!p.seamstressUsed && ctx.seats.length !== 2) return '尚未选择 2 名玩家；可返回选择，或无视风险继续并保留本次能力';
    return null;
  };
  CUSTOM_CONFIRM.seamstress = function (s, step, ctx, role, p) {
    if (p.seamstressUsed) return;
    if (ctx.seats.length !== 2) { E.log(s, '女裁缝（' + p.seat + '号）今晚未使用能力。', 'night'); return; }
    p.seamstressUsed = true;
    if (p.trueRoleId === 'seamstress') p.abilityUsed = true;
    addMark(p, 'seamused', '🧵 缝纫能力已用');
    infoLog(s, role, p, '比对 ' + ctx.seats.join('、') + ' 号：' + (ctx.infoText || ''));
  };

  /* 哲学家：每局一次，获得一个不在场镇民的能力 */
  CUSTOM_WAKE.philosopher = function (card, step, ctx, role, p) {
    var s = App.state;
    if (p.abilityUsed) {
      var g = BOTC.roleById(p.displayRoleId);
      card.appendChild(el('div', 'grey-note',
        '哲学家已获得「' + (g ? g.name : '?') + '」的能力：此后按该角色参与夜序（本步确认后跳过）。'));
      return;
    }
    card.appendChild(el('div', 'hint', '选择一个善良角色获得其能力（每局一次）；若所选角色在场，该角色玩家将陷入醉酒。不选直接确认则保留。'));
    var pool = BOTC.activeRoles().filter(function (r) { return r.team === 'townsfolk' || r.team === 'outsider'; });
    rolePickBtn(card, step, ctx, '选择要获得的角色能力', pool);
    if (ctx.pickedRoleId) {
      var rr = BOTC.roleById(ctx.pickedRoleId);
      var holders = s.players.filter(function (x) { return x.seat !== p.seat && x.trueRoleId === ctx.pickedRoleId; });
      refBox(card, '将获得的能力（此后真实生效）', ['「' + rr.name + '」：' + rr.ability]
        .concat(holders.length ? ['⚠ 该角色在场：' + holders.map(fmtPlayer).join('、') + ' 将陷入醉酒（官方规则）。'] : []));
    }
  };
  CUSTOM_CONFIRM.philosopher = function (s, step, ctx, role, p) {
    if (p.abilityUsed) return;
    if (!ctx.pickedRoleId) { E.log(s, '哲学家（' + p.seat + '号）今晚未选择能力。', 'night'); return; }
    p.abilityUsed = true;
    p.displayRoleId = ctx.pickedRoleId;
    var rr = BOTC.roleById(ctx.pickedRoleId);
    addMark(p, 'phil', '📖 获得能力：' + rr.name);
    E.log(s, '哲学家（' + p.seat + '号）获得了「' + rr.name + '」的能力（此后按该角色参与夜序，能力真实生效）。', 'night');
    /* 官方规则：若所选角色在场，该角色玩家陷入醉酒 */
    var holders = s.players.filter(function (x) { return x.seat !== p.seat && x.trueRoleId === ctx.pickedRoleId; });
    holders.forEach(function (holder) {
      holder.statuses.drunk = true;
      addMark(holder, 'phil-drunk', '📖 哲学家之缘醉酒（永久）');
      E.log(s, '哲学家获得的「' + rr.name + '」在场：' + fmtPlayer(holder) + ' 陷入醉酒。', 'status');
    });
    R.reconcile(s);
  };

  /* 杂耍艺人：核对第 1 天猜测 */
  CUSTOM_WAKE.juggler = function (card, step, ctx, role, p) {
    var result = R.jugglerResult(App.state);
    var lines = result.lines.map(function (x) {
      return (x.ok ? '✔ ' : '✘ ') + x.guess.seat + ' 号 是「' +
        ((BOTC.roleById(x.guess.roleId) || {}).name || x.guess.roleId) +
        '」（真实：' + (x.actual ? x.actual.name : '?') + '）';
    });
    lines.push('命中：' + result.hits + ' / ' + result.total);
    refBox(card, '第 1 天猜测核对（仅说书人可见）', lines);
    setAutoInfo(ctx, '你的猜测命中了 ' + result.hits + ' 条。');
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  };
  CUSTOM_CONFIRM.juggler = function (s, step, ctx, role, p) {
    infoLog(s, role, p, '猜测结算：' + (ctx.infoText || ''));
    s.jugglerGuesses = [];
  };

  /* 贤者（死后唤醒）：选 2 人，恶魔在其中 */
  CUSTOM_WAKE.sage = function (card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint', '贤者被恶魔杀死：点选 2 名玩家组成信息——其中一人必须是杀死贤者的恶魔。'));
    customChips(card, step, role);
    var recommended = R.sageRecommendation(s, p);
    if (p.killedByDemonSeat != null) {
      refBox(card, '致死来源（仅说书人可见）', ['杀死贤者的恶魔是 ' + p.killedByDemonSeat + ' 号；健康信息必须包含该玩家。']);
    }
    if (recommended.length === 2) {
      var rec = el('button', 'btn btn-ghost', '一键推荐：杀死贤者的恶魔 + 1 名陪绑'); rec.type = 'button';
      rec.addEventListener('click', function () {
        ctx.seats.splice(0, ctx.seats.length, recommended[0], recommended[1]);
        ctx.infoDirty = false;
        renderNightStep($('#wb-body'), step); renderBoard();
      });
      card.appendChild(rec);
    }
    if (ctx.seats.length === 2) {
      var lines = ctx.seats.map(function (st) {
        var x = E.seatOf(s, st);
        return fmtPlayer(x) + ' — 「' + (E.roleOf(x) || {}).name + '」';
      });
      refBox(card, '被选者真实参考（仅说书人可见）', lines);
      setAutoInfo(ctx, '恶魔在 ' + ctx.seats[0] + ' 号和 ' + ctx.seats[1] + ' 号之中。');
    }
    renderTweak(card, ctx, step);
    renderBigBtn(card, function () { return ctx.infoText || role.name; });
  };
  CUSTOM_VALIDATE.sage = function (s, step, ctx, role, p) {
    if (ctx.seats.length !== 2) return '请点选 2 名玩家组成信息';
    if (p.killedByDemonSeat != null && ctx.seats.indexOf(p.killedByDemonSeat) < 0) {
      return '当前组合不含杀死贤者的恶魔（' + p.killedByDemonSeat + ' 号）；可返回修改或无视风险继续';
    }
    return null;
  };
  CUSTOM_CONFIRM.sage = function (s, step, ctx, role, p) {
    infoLog(s, role, p, '得知：' + (ctx.infoText || ''));
  };

  /* 镜像双子：绑定善良双子 */
  CUSTOM_WAKE.eviltwin = function (card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint', '点选善良双子：两人互相知晓身份。善良双子被处决则邪恶获胜；两名双子都存活且能力正常时，善良无法获胜。'));
    customChips(card, step, role);
    if (ctx.seats.length) {
      var t = E.seatOf(s, ctx.seats[0]);
      refBox(card, '被选者真实参考（仅说书人可见）', [
        fmtPlayer(t) + ' — 「' + (E.roleOf(t) || {}).name + '」（' + (E.isEvil(t) ? '邪恶' : '善良') + '）',
      ]);
    }
  };
  CUSTOM_VALIDATE.eviltwin = function (s, step, ctx) {
    if (!ctx.seats.length) return '尚未绑定善良双子；可继续但需稍后手动补录';
    var t = E.seatOf(s, ctx.seats[0]);
    if (E.isEvil(t)) return '目标是邪恶玩家，不符合善良双子的要求；可重选或无视风险继续';
    return null;
  };
  CUSTOM_CONFIRM.eviltwin = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) { E.log(s, '镜像双子（' + p.seat + '号）未绑定善良双子。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    R.bindEvilTwin(s, p.seat, t.seat);
    E.log(s, '镜像双子绑定：' + p.seat + ' 号（邪恶）与 ' + t.seat + ' 号互相知晓身份。', 'night');
  };

  /* 女巫：诅咒 1 人（提名即死，线下执行，名单见白天工作台） */
  CUSTOM_WAKE.witch = function (card, step, ctx, role, p) {
    if (E.aliveCountNonTraveler(App.state) <= 3) {
      card.appendChild(el('div', 'alert-banner', '<span class="alert-title">🧙 女巫能力已失去</span>仅剩三名或更少存活玩家，女巫今晚不再施加诅咒。'));
      return;
    }
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家施加诅咒：其明天首次发起提名时触发强提醒。'));
    customChips(card, step, role);
  };
  CUSTOM_CONFIRM.witch = function (s, step, ctx, role, p) {
    if (E.aliveCountNonTraveler(s) <= 3) {
      s.players.forEach(function (x) { removeMark(x, 'witch'); });
      E.log(s, '仅剩三名或更少存活玩家：女巫失去能力，今晚未施加诅咒。', 'status');
      return;
    }
    if (!ctx.seats.length) { E.log(s, '女巫（' + p.seat + '号）今晚未施加诅咒。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    s.players.forEach(function (x) { removeMark(x, 'witch'); });
    R.addMark(t, 'witch', '🧙 被诅咒', { sourceSeat: p.seat, night: s.nightCount });
    E.log(s, '女巫（' + p.seat + '号）诅咒了 ' + fmtPlayer(t) + '：其明天首次提名将触发判定。', 'night');
  };

  /* 洗脑师：令 1 人对某角色疯狂 */
  CUSTOM_WAKE.cerenovus = function (card, step, ctx, role, p) {
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家并选择一个善良角色：今晚唤醒目标告知，明天白天与夜晚需疯狂证明，否则可能被处决。'));
    customChips(card, step, role);
    var goodPool = BOTC.activeRoles().filter(function (r) { return r.team === 'townsfolk' || r.team === 'outsider'; });
    rolePickBtn(card, step, ctx, '令其疯狂伪装的善良角色', goodPool);
    if (ctx.seats.length && p.abilityMemory && p.abilityMemory.lastTarget === ctx.seats[0]) {
      card.appendChild(el('div', 'alert-banner', '<span class="alert-title">连续选中同一玩家</span>目标与上一夜相同（' + ctx.seats[0] + ' 号）。允许继续，确认时仍可改选或无视风险。'));
    }
  };
  CUSTOM_VALIDATE.cerenovus = function (s, step, ctx, role, p) {
    if (!ctx.seats.length) return '请点选 1 名玩家';
    if (!ctx.pickedRoleId) return '请选择令其疯狂伪装的角色';
    if (p.abilityMemory && p.abilityMemory.lastTarget === ctx.seats[0]) return '连续两夜选中同一玩家（' + ctx.seats[0] + ' 号），请确认';
    return null;
  };
  CUSTOM_CONFIRM.cerenovus = function (s, step, ctx, role, p) {
    if (!ctx.seats.length || !ctx.pickedRoleId) { E.log(s, '洗脑师（' + p.seat + '号）今晚未完整选择目标，未挂载疯狂。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    var rn = BOTC.roleById(ctx.pickedRoleId).name;
    s.players.forEach(function (x) { removeMark(x, 'madness'); });
    R.addMark(t, 'madness', '疯狂：' + rn, {
      sourceSeat: p.seat, roleId: ctx.pickedRoleId, night: s.nightCount,
      day: s.dayCount + 1, compliance: 'pending',
    });
    p.abilityMemory = p.abilityMemory || {};
    p.abilityMemory.lastTarget = t.seat;
    E.log(s, '洗脑师（' + p.seat + '号）令 ' + fmtPlayer(t) + ' 对「' + rn + '」疯狂；今晚告知目标，明日检查。', 'night');
  };

  /* 麻脸巫婆：任意角色变身；同角色/已在场/新恶魔均强提醒但允许继续。 */
  CUSTOM_WAKE.pithag = function (card, step, ctx, role, p) {
    var s = App.state;
    card.appendChild(el('div', 'hint', '点选 1 名存活玩家和任意非旅行者角色。通常只能选择不在场角色；变身后立即更新阵营、能力与当晚后续夜序。'));
    customChips(card, step, role);
    var pool = BOTC.activeRoles().filter(function (r) { return r.team !== 'traveler' && r.team !== 'fabled'; });
    rolePickBtn(card, step, ctx, '选择要变成的角色', pool);
    if (ctx.seats.length && ctx.pickedRoleId) {
      var t = E.seatOf(s, ctx.seats[0]);
      var nr = BOTC.roleById(ctx.pickedRoleId);
      refBox(card, '变更预览（确认后生效）', [
        fmtPlayer(t) + '：「' + (E.roleOf(t) || {}).name + '」→「' + nr.name + '」（' + BOTC.TEAM_NAMES[nr.team] + '）',
      ]);
      if (nr.team === 'demon') {
        card.appendChild(el('div', 'alert-banner', '<span class="alert-title">😈 即将创造新恶魔</span>邪恶阵营的恶魔将发生变化；按官方规则，当晚死亡由说书人决定，系统不会自动执行新恶魔的普通夜刀。'));
      }
    }
  };
  CUSTOM_VALIDATE.pithag = function (s, step, ctx) {
    if (!ctx.seats.length) return '请点选 1 名玩家';
    if (!ctx.pickedRoleId) return '请选择要变成的角色';
    var t = E.seatOf(s, ctx.seats[0]);
    if (t.trueRoleId === ctx.pickedRoleId) return '目标已是该角色，按规则可能无变化/不唤醒；可返回修改或无视风险继续';
    var holders = s.players.filter(function (x) { return x.seat !== t.seat && x.trueRoleId === ctx.pickedRoleId; });
    if (holders.length) return '角色「' + BOTC.roleById(ctx.pickedRoleId).name + '」已在场（' + holders.map(function (x) { return x.seat; }).join('、') + ' 号），通常不能选择；可无视风险继续';
    return null;
  };
  CUSTOM_CONFIRM.pithag = function (s, step, ctx, role, p) {
    if (!ctx.seats.length || !ctx.pickedRoleId) { E.log(s, '麻脸巫婆（' + p.seat + '号）今晚未完整选择，未执行变身。', 'night'); return; }
    var t = E.seatOf(s, ctx.seats[0]);
    var old = E.roleOf(t);
    var nr = BOTC.roleById(ctx.pickedRoleId);
    var apply = function () {
      var changed = R.changeRole(s, t.seat, nr.id, { reason: '麻脸巫婆变身' });
      if (!changed.changed) {
        E.log(s, '麻脸巫婆选择了 ' + fmtPlayer(t) + ' 原有的「' + nr.name + '」：角色无变化。', 'status');
      } else {
        addMark(t, 'pithag', '🎭 麻脸巫婆所变（原 ' + (old ? old.name : '?') + '）');
        if (nr.team === 'demon') R.suppressRole(s, t.seat, nr.id);
        E.log(s, '麻脸巫婆（' + p.seat + '号）将 ' + fmtPlayer(t) + ' 由「' + (old ? old.name : '?') +
          '」变为「' + nr.name + '」（' + BOTC.TEAM_NAMES[nr.team] + '），当晚后续夜序已重算。', 'status');
      }
      save(); renderAll();
    };
    if (nr.team === 'demon' && old && old.id !== nr.id) {
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '😈', title: '麻脸巫婆创造新恶魔',
          sub: fmtPlayer(t) + ' 将成为「' + nr.name + '」。请立即核对恶魔与爪牙信息。',
          lines: ['官方规则：如果因此创造了一个恶魔，当晚的死亡由说书人决定。确认后请用席位面板逐个记录今晚死亡。', '新恶魔的普通夜间攻击今晚自动跳过；其他尚未经过的后续夜序会动态加入。'],
          options: [
            { label: '返回修改', cls: 'btn btn-ghost' },
            { label: '无视风险继续：确认变身，由我说书人决定死亡', cls: 'btn confirm-danger', onPick: apply },
          ],
        });
      });
      return;
    }
    apply();
  };

  /* —— 底部：确认推进 + 撤回 —— */
  function renderNightFooter(card, step, ctx, hasAnomaly, isSkip) {
    var s = App.state;
    var foot = el('div', 'night-actions');
    var confirmText = isSkip ? '确认跳过' :
      (hasAnomaly ? '已知晓异常，确认继续' : '确定，进入下一位');

    var okBtn = el('button', 'btn ' + (hasAnomaly ? 'confirm-danger' : 'btn-primary'), confirmText);
    okBtn.type = 'button';
    okBtn.addEventListener('click', function () {
      var err = validateStep(step, ctx);
      if (err) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '⚠️', title: '操作提醒（可强制继续）',
            sub: err,
            lines: ['这是规则/完整性高亮警示，不会锁死夜序。你可以返回修改，也可以由说书人拍板按当前选择继续。'],
            options: [
              { label: '返回修改', cls: 'btn btn-ghost' },
              { label: '无视风险，继续', cls: 'btn btn-amber', onPick: function () { confirmStep(step, ctx); } },
            ],
          });
        });
        return;
      }
      confirmStep(step, ctx);
    });

    var undoBtn = el('button', 'undo-btn', '↩ 撤回上一位'); undoBtn.type = 'button';
    undoBtn.disabled = !s.historyStack.length;
    undoBtn.addEventListener('click', doUndo);

    foot.appendChild(okBtn);
    foot.appendChild(undoBtn);
    card.appendChild(foot);
  }

  function validateStep(step, ctx) {
    if (step.kind !== 'role') return null;
    var role = BOTC.roleById(step.roleId);
    var p = E.seatOf(App.state, step.seat);
    if (E.isDeadForRule(p) && !step.deadWake) return null;
    if (step.isDrunkBelief) return null;
    if (CUSTOM_VALIDATE[role.id]) return CUSTOM_VALIDATE[role.id](App.state, step, ctx, role, p);
    if (role.wake === 'select' && ctx.seats.length < 1) return '请先点选 1 名玩家';
    if (role.wake === 'select' && role.id === 'imp' && !ctx.outcome) return '请确认攻击结果（死亡 / 存活）';
    if (role.wake === 'select2' && ctx.seats.length < 2) return '请先点选 2 名玩家';
    if (role.wake === 'select-info' && ctx.seats.length < 1) return '请先点选 1 名玩家';
    if (role.wake === 'sailor' && ctx.seats.length < 1) return '请先点选 1 名存活玩家';
    if (role.wake === 'generic' && ctx.selCount > 0 && ctx.seats.length < ctx.selCount) {
      return '请点选 ' + ctx.selCount + ' 名玩家（或切换为更少人数）';
    }
    if (role.wake === 'generic' && role.id === 'exorcist' && ctx.seats.length) {
      var last = p.abilityMemory && p.abilityMemory.lastTarget;
      if (last && ctx.seats.indexOf(last) >= 0) {
        return '驱魔人不能连续两晚选择同一名玩家（昨晚：' + last + ' 号）';
      }
    }
    if (role.wake === 'info') {
      var twoPlayer = ['washerwoman', 'librarian', 'investigator'].indexOf(role.id) >= 0;
      if (twoPlayer && !ctx.zero && !(ctx.seats.length === 2 && ctx.slotRole) && !ctx.infoDirty) {
        return '请组装信息（2 名玩家 + 展示角色）或点一键推荐';
      }
    }
    return null;
  }

  /* 信息型角色：醉酒/中毒时仍照常走信息流程（真假由说书人裁定），不做"效果失效"拦截。
     其余效果型角色（含 TB 的 投毒/僧侣/管家/官员/窃贼/水手/小恶魔/红唇）醉毒时需确认能力失效。 */
  var INFO_FLOW_ROLES = {
    chambermaid: 1, clockmaker: 1, dreamer: 1, mathematician: 1, flowergirl: 1,
    towncrier: 1, oracle: 1, seamstress: 1, juggler: 1, sage: 1,
  };
  function needsSoberGuard(roleId, s) {
    if (INFO_FLOW_ROLES[roleId]) return false;
    if (roleId === 'godfather' && E.nightType(s) === 'first') return false; // 教父首夜为信息位
    if (CUSTOM_CONFIRM[roleId]) return true;
    return ['poisoner', 'monk', 'butler', 'bureaucrat', 'thief', 'sailor', 'imp', 'scarletwoman']
      .indexOf(roleId) >= 0;
  }

  function confirmStep(step, ctx) {
    var s = App.state;
    E.snapshot(s);

    if (step.kind === 'role') {
      var role0 = BOTC.roleById(step.roleId);
      var p0 = E.seatOf(s, step.seat);
      var deadSkip0 = E.isDeadForRule(p0) && !step.deadWake && !R.vigorPuppetActs(s, p0);
      /* 今晚实际被唤醒名单（含信念身份与死后唤醒；灰色跳过不计）——侍女/数学家统计口径 */
      if (!deadSkip0) {
        s.nightWoken = s.nightWoken || [];
        if (s.nightWoken.indexOf(step.seat) < 0) s.nightWoken.push(step.seat);
      }
      /* 官方规则：醉酒/中毒的玩家其效果类能力不产生效果——确认时强制二选一，防止"醉毒仍正常发动" */
      if (!deadSkip0 && !step.isDrunkBelief && needsSoberGuard(role0.id, s) &&
          (p0.statuses.drunk || p0.statuses.poisoned)) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '🍺', title: '能力失效确认（醉酒/中毒）',
            sub: role0.name + '（' + p0.seat + '号）当前处于' +
              (p0.statuses.poisoned ? '【中毒】' : '【醉酒】') + '状态。',
            lines: ['官方规则：醉酒或中毒的玩家，其效果类能力不产生效果。请裁定本次结算方式（仍可照常唤醒以隐藏状态）。'],
            options: [
              { label: '⛔ 能力失效：仅记录唤醒，不产生效果', cls: 'btn btn-amber', onPick: function () {
                E.log(s, role0.name + '（' + p0.seat + '号）处于醉酒/中毒状态：本次能力失效，未产生实际效果。', 'status');
                R.noteMath(s, p0.seat, role0.name + '因醉酒/中毒而未正常生效');
                E.completeStep(s, step.key);
                save();
                App.nightCtx = null; App.pick = null; App.pickSuspended = false;
                var nx = E.currentStep(s);
                App.wbMode = nx ? 'night' : 'nightDone';
                renderAll();
              } },
              { label: '✔ 仍按正常结算（说书人裁定能力正常）', cls: 'btn btn-ghost', onPick: function () {
                proceedConfirm(step, ctx);
              } },
            ],
          });
        });
        return;
      }
    }
    proceedConfirm(step, ctx);
  }

  function proceedConfirm(step, ctx) {
    var s = App.state;

    if (step.kind === 'role') {
      var role = BOTC.roleById(step.roleId);
      var p = E.seatOf(s, step.seat);
      var deadSkip = E.isDeadForRule(p) && !step.deadWake && !R.vigorPuppetActs(s, p);

      if (!deadSkip && !step.isDrunkBelief) {
        var vortoxInfo = role.team === 'townsfolk' && (INFO_FLOW_ROLES[role.id] ||
          role.wake === 'info' || role.wake === 'select2' || role.wake === 'select-info');
        if (vortoxInfo && R.vortoxActive(s)) R.noteMath(s, p.seat, role.name + '的信息受涡流影响而为假');
        if (CUSTOM_CONFIRM[role.id]) {
          CUSTOM_CONFIRM[role.id](s, step, ctx, role, p);
        } else switch (role.id) {
          case 'poisoner': E.applyPoison(s, ctx.seats[0], p.seat); break;
          case 'monk': E.applyProtect(s, ctx.seats[0]); break;
          case 'butler': E.applyButlerMaster(s, p.seat, ctx.seats[0]); break;
          case 'bureaucrat': E.applyVoteMark(s, 'bureaucrat', ctx.seats[0]); break;
          case 'thief': E.applyVoteMark(s, 'thief', ctx.seats[0]); break;
          case 'sailor': E.applySailorDrunk(s, p.seat, ctx.seats[0], ctx.sailorWho); break;
          case 'imp': {
            var target = ctx.seats[0];
            if (ctx.outcome === 'die') {
              var wasSelf = (target === p.seat);
              E.killPlayer(s, target, '小恶魔夜间攻击');
              if (wasSelf) {
                var sw = s.players.find(function (x) { return !E.isDeadForRule(x) && x.trueRoleId === 'scarletwoman'; });
                if (!(sw && E.aliveCountNonTraveler(s) >= 5)) {
                  var minion = ctx.successor ? E.seatOf(s, ctx.successor) : E.aliveMinions(s)[0];
                  if (minion) E.convertToImp(s, minion.seat);
                }
              }
            } else {
              E.log(s, '小恶魔攻击 ' + target + '号：说书人判定攻击无效（目标存活）。', 'night');
            }
            break;
          }
          case 'fortuneteller': {
            var has = E.fortuneTellerResult(s, ctx.seats);
            E.log(s, '占卜师查验 ' + ctx.seats.join('、') + '号，系统参考：' + (has ? '有恶魔' : '无恶魔') +
              (p.statuses.poisoned || p.statuses.drunk ? '（占卜师处于异常状态，真假由说书人裁定）' : '') + '。', 'info');
            break;
          }
          case 'scarletwoman': E.convertToImp(s, p.seat); break;
          default:
            if (role.wake === 'generic') {
              var fxList = ctx.seats.map(function (seat) {
                var fx = ctx.fx[seat] || { marks: {}, note: '', reminders: {} };
                var rems = Object.keys(fx.reminders || {}).filter(function (k) { return fx.reminders[k]; });
                return {
                  seat: seat, marks: fx.marks, reminders: rems,
                  note: (fx.note || '').trim(),
                  cause: role.name + '的技能',
                };
              });
              E.applyGenericEffects(s, fxList);
              /* 驱魔人：记录今晚目标，用于"须与昨晚不同"校验（随撤回栈回滚） */
              if (role.id === 'exorcist' && ctx.seats.length) {
                p.abilityMemory = p.abilityMemory || {};
                p.abilityMemory.lastTarget = ctx.seats[0];
              }
              var pickTxt = ctx.seats.length ? '，选择了 ' + ctx.seats.join('、') + '号' : '（未点选玩家）';
              var statusTxt = (p.statuses.poisoned || p.statuses.drunk) ? '（该玩家当时处于中毒/醉酒状态）' : '';
              E.log(s, role.name + '（' + p.seat + '号）被唤醒' + pickTxt + '。' + statusTxt +
                (ctx.infoText ? '给出信息：' + ctx.infoText.slice(0, 80) : ''), 'info');
            } else if (role.wake === 'info') {
              var st2 = (p.statuses.poisoned || p.statuses.drunk) ? '（该玩家当时处于中毒/醉酒状态）' : '';
              E.log(s, role.name + '（' + p.seat + '号）获得信息：' + (ctx.infoText || '（略）').slice(0, 60) + st2, 'info');
            } else if (role.wake === 'select-info') {
              E.log(s, '守鸦人查看 ' + ctx.seats[0] + '号：' + E.ravenkeeperReveal(s, ctx.seats[0]), 'info');
            }
            break;
        }
      } else if (deadSkip) {
        E.log(s, role.name + '（' + p.seat + '号）已于今晚死亡，跳过唤醒。', 'night');
      } else {
        E.log(s, (E.roleOf(p) ? E.roleOf(p).name : '酒鬼') + '（' + p.seat + '号）按「' + role.name + '」流程唤醒（信念身份，无真实效果）。', 'night');
      }

      /* 莽夫之缘：夜晚第一个选中莽夫的玩家触发阵营转化 */
      if (!deadSkip && !step.isDrunkBelief) goonHook(s, p, ctx);
    } else {
      E.log(s, (step.kind === 'minionInfo' ? '爪牙互认' : '恶魔信息') + '流程完成。', 'night');
    }

    E.completeStep(s, step.key);
    save();

    App.nightCtx = null; App.pick = null; App.pickSuspended = false;
    var next = E.currentStep(s);
    App.wbMode = next ? 'night' : 'nightDone';
    renderAll();
  }

  /* ============================================================
     规则强提示弹窗 + 死亡/处决联动链
     （弄臣 / 茶艺师 / 祖母 / 月之子 / 心上人 / 理发师 / 魔鬼代言人）
     ============================================================ */
  /* 规则弹窗统一走队列：同一时刻只弹一个，链式触发依次排队展示 */
  function enqueueRuleModal(fn) {
    App.ruleQueue = App.ruleQueue || [];
    App.ruleQueue.push(fn);
    if (App.ruleQueue.length === 1) App.ruleQueue[0]();
  }
  function dequeueRuleModal() {
    if (!App.ruleQueue) return;
    App.ruleQueue.shift();
    if (App.ruleQueue.length) App.ruleQueue[0]();
    else App.ruleQueue = null;
  }
  /* cfg: { icon, title, sub, lines:[], players:[seat], onPlayer(seat),
           options:[{ label, cls, onPick }] } */
  function openRuleConfirm(cfg) {
    closeRuleConfirm();
    var overlay = el('div', 'ds-overlay'); overlay.id = 'rule-modal';
    var box = el('div', 'ds-box');
    box.appendChild(el('div', 'ds-title', (cfg.icon || '⚠️') + ' ' + esc(cfg.title || '规则确认')));
    if (cfg.sub) box.appendChild(el('div', 'ds-sub', esc(cfg.sub)));
    (cfg.lines || []).forEach(function (t) { box.appendChild(el('div', 'ds-note', esc(t))); });

    if (cfg.players && cfg.players.length) {
      var prow = el('div', 'seat-chip-row rule-players');
      cfg.players.forEach(function (seat) {
        var tp = E.seatOf(App.state, seat);
        var b = el('button', 'seat-chip', seat + '号'); b.type = 'button';
        b.title = tp ? (fmtPlayer(tp) + '（' + ((E.roleOf(tp) || {}).name || '?') + '）') : '';
        b.addEventListener('click', function () {
          closeRuleConfirm();
          if (cfg.onPlayer) cfg.onPlayer(seat);
          dequeueRuleModal();
        });
        prow.appendChild(b);
      });
      box.appendChild(prow);
    }

    var opts = (cfg.options && cfg.options.length) ? cfg.options
      : [{ label: '知道了', cls: 'btn btn-primary' }];
    var row = el('div', 'ds-actions');
    opts.forEach(function (opt) {
      var b = el('button', opt.cls || 'btn btn-primary', opt.label); b.type = 'button';
      b.addEventListener('click', function () {
        closeRuleConfirm();
        if (opt.onPick) opt.onPick();
        dequeueRuleModal();
      });
      row.appendChild(b);
    });
    box.appendChild(row);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
  }
  function closeRuleConfirm() {
    var m = document.getElementById('rule-modal');
    if (m) m.remove();
  }

  function soberPlayer(s, id) {
    return s.players.find(function (x) {
      return !E.isDeadForRule(x) && x.trueRoleId === id && !x.statuses.drunk && !x.statuses.poisoned;
    }) || null;
  }
  /* 最近的两名存活邻居（环形） */
  function aliveNeighborsOf(s, seat) {
    var n = s.players.length, out = [];
    for (var dl = 1; dl < n; dl++) {
      var pl = s.players[(seat - 1 - dl + n) % n];
      if (!E.isDeadForRule(pl)) { out.push(pl); break; }
    }
    for (var dr = 1; dr < n; dr++) {
      var pr = s.players[(seat - 1 + dr) % n];
      if (!E.isDeadForRule(pr)) { out.push(pr); break; }
    }
    return out;
  }
  /* 诺-达鲺：左右两侧最近的【存活镇民】各一名（跳过外来者/爪牙/恶魔，继续向外扫描） */
  function townsfolkNeighborsOf(s, seat) {
    var n = s.players.length, out = [];
    function isTownsfolk(x) { var r = E.roleOf(x); return r && r.team === 'townsfolk'; }
    for (var dl = 1; dl < n; dl++) {
      var pl = s.players[(seat - 1 - dl + n) % n];
      if (!E.isDeadForRule(pl) && isTownsfolk(pl)) { out.push(pl); break; }
    }
    for (var dr = 1; dr < n; dr++) {
      var pr = s.players[(seat - 1 + dr) % n];
      if (!E.isDeadForRule(pr) && isTownsfolk(pr) && out.indexOf(pr) < 0) { out.push(pr); break; }
    }
    return out;
  }
  function addMark(p, key, label) {
    p.extraMarks = (p.extraMarks || []).filter(function (m) { return m.key !== key; });
    p.extraMarks.push({ key: key, label: label });
  }
  function removeMark(p, key) {
    p.extraMarks = (p.extraMarks || []).filter(function (m) { return m.key !== key; });
  }

  /* 莽夫之缘：每个夜晚，第一名选择莽夫的玩家使其阵营转化，且自己醉酒 */
  function goonHook(s, chooser, ctx) {
    if (!chooser || !ctx || !ctx.seats || !ctx.seats.length) return;
    for (var i = 0; i < ctx.seats.length; i++) {
      var g = E.seatOf(s, ctx.seats[i]);
      if (g && !E.isDeadForRule(g) && g.trueRoleId === 'goon' && !g.goonChosen && g.seat !== chooser.seat) {
        var chooserEvil = E.isEvil(chooser);
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '🍺', title: '莽夫之缘触发',
            sub: fmtPlayer(chooser) + ' 是今晚第一个选择【莽夫】（' + g.seat + '号）的玩家。',
            lines: [
              '官方规则：每个夜晚，第一个选择莽夫的玩家会醉酒直到下个黄昏，且莽夫转化为其阵营（对立阵营二选一，由说书人按局势裁定）。',
              '选择者当前为' + (chooserEvil ? '【邪恶】' : '【善良】') + '阵营。',
            ],
            options: [
              { label: '🍺 莽夫转为' + (chooserEvil ? '邪恶' : '善良') + '（选择者阵营）', cls: 'btn btn-amber', onPick: function () {
                applyGoon(s, g, chooser, chooserEvil);
              } },
              { label: '🔄 莽夫转为' + (chooserEvil ? '善良' : '邪恶') + '（对立阵营）', cls: 'btn btn-ghost', onPick: function () {
                applyGoon(s, g, chooser, !chooserEvil);
              } },
            ],
          });
        });
        return;
      }
    }
  }
  function applyGoon(s, g, chooser, toEvil) {
    E.snapshot(s);
    g.goonEvil = toEvil;
    g.goonChosen = true;
    chooser.statuses.drunk = true;
    addMark(chooser, 'goondrunk', '🍺 莽夫之缘醉酒（下个黄昏解除）');
    addMark(g, 'goonside', toEvil ? '🍺 莽夫（现为邪恶阵营）' : '🍺 莽夫（现为善良阵营）');
    E.log(s, '莽夫（' + g.seat + '号）被 ' + chooser.seat + '号选择：莽夫转为' + (toEvil ? '邪恶' : '善良') +
      '阵营，' + fmtPlayer(chooser) + ' 醉酒直到下个黄昏。', 'status');
    save(); renderAll();
  }

  /* 死亡请求入口：先查 弄臣首死 / 茶艺师邻座 保护规则，通过后才真正置死。
     opts: { execute: 走处决结算, ignoreFool, ignoreTealady, noSnapshot, onDone } */
  function requestKill(seat, cause, opts) {
    opts = opts || {};
    var s = App.state;
    var p = E.seatOf(s, seat);
    if (!p || E.isDeadForRule(p)) { if (opts.onDone) opts.onDone(); return; }
    var doKill = function () {
      if (opts.execute) applyExecute(seat);
      else applyKill(seat, cause, opts);
    };

    /* 弄臣：首次死亡不死（醉酒/中毒时能力失效） */
    if (!opts.ignoreFool && p.trueRoleId === 'fool' && (p.deathCount || 0) === 0 &&
        !p.statuses.drunk && !p.statuses.poisoned) {
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '🃏', title: '弄臣首次死亡',
          sub: fmtPlayer(p) + ' 是【弄臣】，这是其本局首次死亡（' + (cause || '致死来源') + '）。',
          lines: ['官方规则：弄臣第一次死亡时不会死亡。可照常宣布其死亡以隐藏身份，但其保持存活（此后能力耗尽）。'],
          options: [
            { label: '🃏 触发能力：不死', cls: 'btn btn-amber', onPick: function () {
              E.snapshot(s);
              p.deathCount = 1;
              addMark(p, 'foolused', '🃏 弄臣能力已用·此后正常死亡');
              E.log(s, '弄臣（' + p.seat + '号）首次死亡触发能力：未死亡（' + (cause || '') + '）。', 'status');
              save(); renderAll();
              if (opts.onDone) opts.onDone();
            } },
            { label: '💀 按常规死亡（醉酒/中毒/裁定失效）', cls: 'btn btn-ghost', onPick: doKill },
          ],
        });
      });
      return;
    }

    /* 僵怖：已触发假死者再次死亡 → 真正死亡（强提示后按常规结算，走胜负判定） */
    if (!opts.ignoreZombuul && p.trueRoleId === 'zombuul' && p.zombieFakedDeath) {
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '💀', title: '僵怖真正死亡',
          sub: fmtPlayer(p) + ' 是【僵怖】且此前已触发过假死——本次死亡为真正死亡（' + (cause || '致死来源') + '）。',
          lines: ['官方规则：僵怖只有第一次死亡是假死，再次死亡即真正死亡。确认后按常规死亡结算，并参与后续胜负判定。'],
          options: [
            { label: '💀 确认：僵怖真正死亡', cls: 'btn confirm-danger', onPick: doKill },
            { label: '取消（本次死亡无效）', cls: 'btn btn-ghost', onPick: function () {
              E.log(s, '僵怖（' + p.seat + '号）的本次死亡被裁定无效（' + (cause || '') + '）。', 'status');
              if (opts.onDone) opts.onDone();
            } },
          ],
        });
      });
      return;
    }

    /* 僵怖：首次"死亡"为假死——宣布死亡，但魔典保持存活（醉酒/中毒时能力失效） */
    if (!opts.ignoreZombuul && p.trueRoleId === 'zombuul' && !p.zombieFakedDeath &&
        !p.statuses.drunk && !p.statuses.poisoned) {
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '🧟', title: '僵怖首次死亡（假死）',
          sub: fmtPlayer(p) + ' 是【僵怖】，这是其本局首次死亡（' + (cause || '致死来源') + '）。',
          lines: [
            '官方规则：僵怖第一次死亡时只是假死——向全场宣布其已死亡（城镇广场将其生命标记翻面），但魔典中它保持存活，仍参与后续夜间唤醒。',
            '此后僵怖被当作已死亡（影响相关判定与复盘记录）；它再次死亡时才真正死亡。',
          ],
          options: [
            { label: '🧟 宣布死亡：触发假死（魔典保持存活）', cls: 'btn btn-amber', onPick: function () {
              E.snapshot(s);
              p.zombieFakedDeath = true;
              p.deathCount = 1; // 兼容旧判定
              addMark(p, 'zombuulfake', '🧟 僵怖假死（宣布死亡）');
              /* 白天"死亡"（含处决）：挂载"死于今日"，驱动僵怖夜动门控 */
              if (s.phase === 'day') {
                E.markDiedToday(s, p);
                s.dayDeathCount = (s.dayDeathCount || 0) + 1;
              }
              E.log(s, '僵怖（' + p.seat + '号）首次死亡：向全场宣布其已死亡（假死），魔典保持存活' +
                (s.phase === 'day' ? '，挂载「死于今日」' : '') + '（' + (cause || '') + '）。', 'status');
              save(); renderAll();
              if (opts.onDone) opts.onDone();
            } },
            { label: '💀 真正死亡（醉酒/中毒/裁定失效）', cls: 'btn btn-ghost', onPick: doKill },
          ],
        });
      });
      return;
    }

    /* 茶艺师：最近两名存活邻居不会死亡 */
    if (!opts.ignoreTealady) {
      var tea = soberPlayer(s, 'tealady');
      if (tea && tea.seat !== seat &&
          aliveNeighborsOf(s, tea.seat).some(function (x) { return x.seat === seat; })) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '🍵', title: '茶艺师保护',
            sub: fmtPlayer(p) + ' 是茶艺师（' + tea.seat + '号）的存活邻居（' + (cause || '致死来源') + '）。',
            lines: ['官方规则：茶艺师最近的两名存活邻居不会死亡。茶艺师醉酒/中毒时此保护失效。'],
            options: [
              { label: '🍵 死亡无效（保护生效）', cls: 'btn btn-amber', onPick: function () {
                E.log(s, '茶艺师（' + tea.seat + '号）的保护生效：' + p.seat + '号的死亡无效（' + (cause || '') + '）。', 'status');
                if (opts.onDone) opts.onDone();
              } },
              { label: '💀 仍然死亡（裁定保护失效）', cls: 'btn btn-ghost', onPick: doKill },
            ],
          });
        });
        return;
      }
    }

    doKill();
  }

  /* 真正置死：入撤回栈 → 引擎结算 → 刷新 → 死亡联动链 */
  function applyKill(seat, cause, opts) {
    opts = opts || {};
    var s = App.state;
    var p = E.seatOf(s, seat);
    if (!p || E.isDeadForRule(p)) { if (opts.onDone) opts.onDone(); return; }
    if (!opts.noSnapshot) E.snapshot(s);
    E.killPlayer(s, seat, cause);
    save(); renderAll();
    if (opts.onDone) opts.onDone();
    killCascades(seat, cause);
  }

  /* 死亡联动链：祖母 / 月之子 / 心上人 / 理发师（弹窗排队依次展示） */
  function killCascades(seat, cause) {
    var s = App.state;
    var deadP = E.seatOf(s, seat);
    if (!deadP) return;

    /* 祖母：若恶魔杀死了"孙子"，祖母也死亡 */
    var isGrandchild = (deadP.extraMarks || []).some(function (m) {
      return (m.label || '').indexOf('孙子') >= 0;
    });
    if (isGrandchild) {
      var gm = s.players.find(function (x) { return !E.isDeadForRule(x) && x.trueRoleId === 'grandmother'; });
      if (gm) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '👵', title: '祖母联动',
            sub: '祖母的孙子（' + seat + '号）死亡了（' + (cause || '') + '）。',
            lines: ['官方规则：如果【恶魔】杀死了祖母的孙子，祖母也一同死亡。请确认本次击杀是否来自恶魔能力。'],
            options: [
              { label: '😈 是恶魔击杀：祖母一同死亡', cls: 'btn confirm-danger', onPick: function () {
                requestKill(gm.seat, '祖母的孙子被恶魔杀死', { noSnapshot: true });
              } },
              { label: '不是恶魔击杀：无联动', cls: 'btn btn-ghost', onPick: function () {
                E.log(s, '祖母的孙子（' + seat + '号）死亡，但非恶魔击杀，祖母不受影响。', 'status');
              } },
            ],
          });
        });
      }
    }

    /* 月之子：得知自己死亡后公开选 1 名存活玩家，若其善良则死亡 */
    if (deadP.trueRoleId === 'moonchild') {
      var aliveOthers = s.players.filter(function (x) { return !E.isDeadForRule(x) && x.seat !== seat; });
      if (aliveOthers.length) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '🌙', title: '月之子能力触发',
            sub: '月之子（' + seat + '号）死亡：其需公开选择 1 名存活玩家——若该玩家属于善良阵营，该玩家死亡。' +
              ((deadP.statuses.drunk || deadP.statuses.poisoned) ? '（月之子死亡时处于醉酒/中毒状态，能力应失效，可点跳过）' : ''),
            players: aliveOthers.map(function (x) { return x.seat; }),
            onPlayer: function (targetSeat) {
              var t = E.seatOf(s, targetSeat);
              if (t && !E.isEvil(t)) {
                E.log(s, '月之子选择了 ' + targetSeat + '号：其为善良阵营，死亡。', 'status');
                requestKill(targetSeat, '月之子的选择', { noSnapshot: true });
              } else {
                E.log(s, '月之子选择了 ' + targetSeat + '号：其为邪恶阵营，无效果。', 'status');
                save(); renderAll();
              }
            },
            options: [{ label: '跳过（能力失效/不发动）', cls: 'btn btn-ghost' }],
          });
        });
      }
    }

    /* 心上人：死亡时起，1 名玩家从此醉酒 */
    if (deadP.trueRoleId === 'sweetheart') {
      var candidates = s.players.filter(function (x) { return x.seat !== seat; });
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '💔', title: '心上人能力触发',
          sub: '心上人（' + seat + '号）死亡：从现在开始，1 名玩家醉酒（由说书人选择）。',
          players: candidates.map(function (x) { return x.seat; }),
          onPlayer: function (targetSeat) {
            var t = E.seatOf(s, targetSeat);
            if (!t) return;
            E.snapshot(s);
            t.statuses.drunk = true;
            addMark(t, 'sweetheart', '💔 心上人醉酒');
            E.log(s, '心上人（' + seat + '号）死亡：' + fmtPlayer(t) + ' 从此醉酒。', 'status');
            save(); renderAll();
          },
          options: [{ label: '暂不选择（稍后手动挂醉酒）', cls: 'btn btn-ghost' }],
        });
      });
    }

    /* 理发师：今晚/今天死亡，恶魔可交换 2 名玩家的角色（两次连选） */
    if (deadP.trueRoleId === 'barber') {
      var barberPool = function () {
        return s.players.filter(function (x) { return x.seat !== seat; }).map(function (x) { return x.seat; });
      };
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '💈', title: '理发师能力触发（1/2）',
          sub: '理发师（' + seat + '号）死亡：恶魔可以选择 2 名玩家交换角色。请先选择【第一名玩家】。',
          players: barberPool(),
          onPlayer: function (seatA) {
            enqueueRuleModal(function () {
              openRuleConfirm({
                icon: '💈', title: '理发师能力触发（2/2）',
                sub: '已选第一名：' + seatA + '号。请选择【第二名玩家】，两名玩家将互换真实角色。',
                players: barberSecondPool(s, seat, seatA),
                onPlayer: function (seatB) {
                  var pa = E.seatOf(s, seatA), pb = E.seatOf(s, seatB);
                  if (!pa || !pb) return;
                  E.snapshot(s);
                  swapBarberRoles(s, pa, pb, seat);
                  save(); renderAll();
                },
                options: [{ label: '返回重选第一名', cls: 'btn btn-ghost', onPick: function () { killCascadesBarberRetry(s, seat); } }],
              });
            });
          },
          options: [{ label: '跳过不换', cls: 'btn btn-ghost', onPick: function () {
            E.log(s, '理发师（' + seat + '号）死亡：恶魔选择不交换角色。', 'status');
            save();
          } }],
        });
      });
    }

    /* 吟游诗人：爪牙被处决死亡时，可一键全员醉酒（除吟游诗人与旅行者） */
    var deadRole = E.roleOf(deadP);
    if (cause === '白天处决' && deadRole && deadRole.team === 'minion') {
      var minstrel = soberPlayer(s, 'minstrel');
      if (minstrel) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '🎵', title: '吟游诗人能力触发',
            sub: '一名爪牙（' + seat + '号）死于处决，【吟游诗人】（' + minstrel.seat + '号）在场且能力正常。',
            lines: ['官方规则：当一名爪牙死于处决时，除吟游诗人与旅行者外，所有玩家醉酒直到明天黄昏（明天入夜时才解除）。'],
            options: [
              { label: '🎵 一键全员醉酒（明天黄昏解除）', cls: 'btn btn-amber', onPick: function () {
                E.snapshot(s);
                s.players.forEach(function (x) {
                  var xr = E.roleOf(x);
                  if (x.seat === minstrel.seat) return;
                  if (xr && xr.team === 'traveler') return;
                  x.statuses.drunk = true;
                  x.minstrelUntil = s.dayCount + 1;
                  addMark(x, 'minstrelbrew', '🎵 吟游诗人醉酒（明天黄昏解除）');
                });
                E.log(s, '吟游诗人（' + minstrel.seat + '号）的能力触发：全员醉酒直到明天黄昏（今夜及明天白天持续）。', 'status');
                save(); renderAll();
              } },
              { label: '跳过（说书人裁定不触发）', cls: 'btn btn-ghost' },
            ],
          });
        });
      }
    }

    /* 呆瓜：选中邪恶玩家时，呆瓜自己所属阵营落败（善良/邪恶呆瓜分别计算）。 */
    if (deadP.trueRoleId === 'klutz') {
      var klutzPool = s.players.filter(function (x) { return !E.isDeadForRule(x); });
      if (klutzPool.length) {
        enqueueRuleModal(function () {
          openRuleConfirm({
            icon: '🤕', title: '呆瓜能力触发（关键胜负判定）',
            sub: '呆瓜（' + seat + '号，' + (E.isEvil(deadP) ? '邪恶' : '善良') + '阵营）死亡：选择 1 名存活玩家；若其为邪恶，呆瓜所属阵营立即落败。',
            players: klutzPool.map(function (x) { return x.seat; }),
            onPlayer: function (targetSeat) {
              var t = E.seatOf(s, targetSeat);
              if (!t) return;
              E.snapshot(s);
              addMark(deadP, 'klutzpick', '🤕 呆瓜选择了 ' + targetSeat + '号');
              if (E.isEvil(t)) {
                var loser = E.isEvil(deadP) ? '邪恶' : '善良';
                var winner = E.isEvil(deadP) ? 'good' : 'evil';
                E.log(s, '呆瓜（' + seat + '号）死亡后选择了邪恶玩家（' + targetSeat + '号）：' + loser + '阵营落败！', 'status');
                App.winPrompt = { winner: winner, reason: '呆瓜（' + seat + '号）死亡后选择了邪恶玩家，' + loser + '阵营落败' };
              } else {
                E.log(s, '呆瓜（' + seat + '号）死亡后选择了 ' + targetSeat + '号：其为善良阵营，游戏继续。', 'status');
              }
              save(); renderAll();
            },
            options: [{ label: '无视风险继续（稍后手动记录呆瓜选择）', cls: 'btn btn-ghost', onPick: function () {
              E.log(s, '呆瓜（' + seat + '号）的死亡选择暂未记录，说书人裁定流程继续。', 'status'); save();
            } }],
          });
        });
      }
    }
  }
  function barberSecondPool(s, barberSeat, firstSeat) {
    var first = E.seatOf(s, firstSeat);
    var firstRole = first && E.roleOf(first);
    return s.players.filter(function (x) {
      if (x.seat === barberSeat || x.seat === firstSeat) return false;
      var r = E.roleOf(x);
      return !(firstRole && firstRole.team === 'demon' && r && r.team === 'demon');
    }).map(function (x) { return x.seat; });
  }
  function swapBarberRoles(s, pa, pb, barberSeat) {
    var roleA = pa.trueRoleId, roleB = pb.trueRoleId;
    R.changeRole(s, pa.seat, roleB, { reason: '理发师交换' });
    R.changeRole(s, pb.seat, roleA, { reason: '理发师交换' });
    addMark(pa, 'barberswap', '💈 理发师交换（原 ' + ((BOTC.roleById(roleA) || {}).name || '?') + '）');
    addMark(pb, 'barberswap', '💈 理发师交换（原 ' + ((BOTC.roleById(roleB) || {}).name || '?') + '）');
    var ra = E.roleOf(pa) || {}, rb = E.roleOf(pb) || {};
    E.log(s, '理发师（' + barberSeat + '号）死亡：交换 ' + pa.seat + '号 与 ' + pb.seat + '号——' +
      pa.seat + '号现为「' + (ra.name || '?') + '」，' + pb.seat + '号现为「' + (rb.name || '?') + '」，夜序与持续状态已重算。', 'status');
  }

  /* 理发师重选入口（第二步反悔时重新打开第一步） */
  function killCascadesBarberRetry(s, seat) {
    enqueueRuleModal(function () {
      var pool = s.players.filter(function (x) { return x.seat !== seat; }).map(function (x) { return x.seat; });
      openRuleConfirm({
        icon: '💈', title: '理发师能力触发（1/2）',
        sub: '请重新选择【第一名玩家】。',
        players: pool,
        onPlayer: function (seatA) {
          enqueueRuleModal(function () {
            openRuleConfirm({
              icon: '💈', title: '理发师能力触发（2/2）',
              sub: '已选第一名：' + seatA + '号。请选择【第二名玩家】，两名玩家将互换真实角色。',
              players: barberSecondPool(s, seat, seatA),
              onPlayer: function (seatB) {
                var pa = E.seatOf(s, seatA), pb = E.seatOf(s, seatB);
                if (!pa || !pb) return;
                E.snapshot(s);
                swapBarberRoles(s, pa, pb, seat);
                save(); renderAll();
              },
              options: [{ label: '跳过不换', cls: 'btn btn-ghost' }],
            });
          });
        },
        options: [{ label: '跳过不换', cls: 'btn btn-ghost' }],
      });
    });
  }

  /* 处决请求入口：先查 魔鬼代言人保护，再走弄臣/茶艺师（处决也是死亡） */
  function requestExecute(seat) {
    var s = App.state;
    var p = E.seatOf(s, seat);
    if (!p || !p.alive) return;

    /* 处决行为记录（含被保护而"未死亡"的处决）：主谋最后一日与镜像双子规则均按"被处决"判定，不要求死亡 */
    var dr0 = ensureDayRecords(s);
    dr0.execAttempt = { seat: seat, evil: E.isEvil(p) };
    /* 镜像双子：当前能力正常的邪恶双子仍与目标绑定时，善良双子被处决即邪恶获胜。 */
    var twinPair = R.evilTwinPair(s);
    if (twinPair && twinPair.good.seat === seat && !E.isEvil(twinPair.good) && twinPair.evil.trueRoleId === 'eviltwin' && R.active(s, twinPair.evil)) {
      App.winPrompt = { winner: 'evil', reason: '镜像双子规则：善良双子（' + seat + '号）被处决，邪恶阵营获胜' };
    }
    /* 主谋最后一日：有玩家被处决（无论是否死于处决）→ 其所在阵营落败 */
    if (s.mastermindFinalDay === s.dayCount && !s.gameOver) {
      App.winPrompt = {
        winner: E.isEvil(p) ? 'good' : 'evil',
        reason: '主谋规则：最后一日（第 ' + s.dayCount + ' 天）' + fmtPlayer(p) + ' 被处决，' +
          (E.isEvil(p) ? '邪恶' : '善良') + '阵营落败',
      };
    }

    var daMark = (p.extraMarks || []).some(function (m) { return m.key === 'devilsadvocate'; });
    if (daMark && soberPlayer(s, 'devilsadvocate')) {
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '🛡️', title: '魔鬼代言人保护',
          sub: fmtPlayer(p) + ' 昨晚受【魔鬼代言人】保护：若其今天被处决，不会死亡。',
          options: [
            { label: '🛡️ 处决无效（摘掉保护标记）', cls: 'btn btn-amber', onPick: function () {
              E.snapshot(s);
              removeMark(p, 'devilsadvocate');
              E.log(s, fmtPlayer(p) + ' 被处决：魔鬼代言人的保护生效，未死亡。', 'execute');
              App.confirmExe = null;
              save(); renderAll();
            } },
            { label: '⚖️ 仍然处决致死', cls: 'btn confirm-danger', onPick: function () {
              removeMark(p, 'devilsadvocate');
              applyExecute(seat);
            } },
          ],
        });
      });
      return;
    }

    /* 和平主义者：被处决的善良玩家可能存活 */
    var paci = soberPlayer(s, 'pacifist');
    if (paci && !E.isEvil(p)) {
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '🕊️', title: '和平主义者在场',
          sub: fmtPlayer(p) + ' 属于善良阵营，而【和平主义者】（' + paci.seat + '号）在场且能力正常。',
          lines: ['官方规则：被处决的善良玩家可能不会死亡（由说书人裁定）。和平主义者醉酒/中毒时此能力失效。'],
          options: [
            { label: '🕊️ 处决无效：保留存活', cls: 'btn btn-amber', onPick: function () {
              E.log(s, '和平主义者（' + paci.seat + '号）的能力生效：' + fmtPlayer(p) + ' 被处决但未死亡。', 'execute');
              App.confirmExe = null;
              save(); renderAll();
            } },
            { label: '⚖️ 确认处决致死', cls: 'btn confirm-danger', onPick: function () {
              requestKill(seat, '白天处决', { execute: true });
            } },
          ],
        });
      });
      return;
    }

    /* 镜像双子不提供不死保护；其结局阻断由 E.checkWinPrompt / R.evilTwinBlocksGood 统一判定。 */

    /* 亡骨魔傀儡：带着亡骨魔标记的爪牙被处决不死 */
    var vigorMark = (p.extraMarks || []).some(function (m) { return m.key === 'vigorkeep'; });
    if (vigorMark) {
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '💀', title: '亡骨魔傀儡',
          sub: fmtPlayer(p) + ' 带有【亡骨魔傀儡】标记：作为已死亡的爪牙，其再次"死亡"通常无效。',
          lines: ['官方规则：亡骨魔杀死的爪牙保留能力且不会再死亡（可宣布其死亡以隐藏傀儡身份）。'],
          options: [
            { label: '💀 处决无效（傀儡不死）', cls: 'btn btn-amber', onPick: function () {
              E.log(s, fmtPlayer(p) + ' 被处决：亡骨魔傀儡不会再次死亡（可宣布其已死亡）。', 'execute');
              App.confirmExe = null;
              save(); renderAll();
            } },
            { label: '⚖️ 仍然处决致死（裁定失效）', cls: 'btn confirm-danger', onPick: function () {
              requestKill(seat, '白天处决', { execute: true });
            } },
          ],
        });
      });
      return;
    }

    requestKill(seat, '白天处决', { execute: true });
  }

  /* 真正处决结算（原处决逻辑 + 死亡联动链） */
  function applyExecute(seat) {
    var s = App.state;
    var p = E.seatOf(s, seat);
    if (!p || !p.alive) return;
    var r = E.roleOf(p);
    E.snapshot(s);
    var result = E.execute(s, seat);
    if (r && r.team === 'demon') {
      var sw = s.players.find(function (x) { return !E.isDeadForRule(x) && x.trueRoleId === 'scarletwoman'; });
      if (sw && E.aliveCountNonTraveler(s) >= 5) E.convertToImp(s, sw.seat);
      /* 主谋：恶魔死于处决且导致游戏即将结束（无红唇等接棒）→ 额外一天一夜。
         官方：额外日覆盖"仅剩2人"等常规胜负规则；最后一日有人被处决则其阵营落败，无人被处决则善良胜 */
      var demonsLeft = s.players.some(function (x) {
        var xr = E.roleOf(x); return x.alive && xr && xr.team === 'demon';
      });
      if (!demonsLeft && E.checkMastermindPrompt(s)) {
        s.mastermindFinalDay = s.dayCount + 1;
        E.log(s, '主谋能力生效：恶魔死于处决，游戏额外进行一个夜晚和一个白天（第 ' +
          s.mastermindFinalDay + ' 天为最后一日）。', 'status');
      }
    }
    if (result === 'saint') {
      App.winPrompt = { winner: 'evil', reason: '圣徒（' + p.seat + '号）被处决：善良阵营立即落败' };
    }
    App.confirmExe = null; App.editSeat = null; App.wbMode = 'day';
    save(); renderAll();
    killCascades(seat, '白天处决');
  }

  /* 提名记录：写入今日提名 + 公告员参考 + 女巫诅咒 / 贞洁者联动弹窗 */
  function recordNomination(nSeat, dSeat) {
    var s = App.state;
    var n = E.seatOf(s, nSeat), d = E.seatOf(s, dSeat);
    if (!n || !d || nSeat === dSeat) return;
    E.snapshot(s);
    s.nominations = s.nominations || [];
    s.nominations.push({ nominator: nSeat, nominated: dSeat });
    E.log(s, '提名记录：' + nSeat + '号 提名 ' + dSeat + '号。', 'manual');
    var nr = E.roleOf(n);
    if (nr && nr.team === 'minion') {
      var dr = ensureDayRecords(s);
      if (dr.minionNominated !== 'yes') {
        dr.minionNominated = 'yes';
        E.log(s, '白天记录：爪牙今天发起过提名（供城镇公告员夜间结算）。', 'manual');
      }
    }
    /* 贞洁者：第一次被镇民提名 → 提名者立即被处决 */
    var virginFire = d.alive && d.trueRoleId === 'virgin' && !d.abilityUsed &&
      nr && nr.team === 'townsfolk' && !(d.statuses.drunk || d.statuses.poisoned);
    if (virginFire) {
      d.abilityUsed = true;
      addMark(d, 'virginused', '👰 贞洁者能力已触发');
    }
    save(); renderAll();
    /* 女巫诅咒：被诅咒者发起提名 → 死亡 */
    var witchMark = (n.extraMarks || []).some(function (m) { return m.key === 'witch'; });
    if (witchMark && n.alive) {
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '🧙', title: '女巫诅咒触发',
          sub: fmtPlayer(n) + ' 带着【女巫诅咒】发起了提名。',
          lines: ['官方规则：被女巫诅咒的玩家若发起提名，会死亡（女巫醉酒/中毒时可裁定失效）。'],
          options: [
            { label: '🧙 诅咒生效：提名者死亡', cls: 'btn confirm-danger', onPick: function () {
              E.snapshot(s);
              removeMark(n, 'witch');
              save();
              requestKill(nSeat, '女巫诅咒', { noSnapshot: true });
            } },
            { label: '无视风险继续（裁定诅咒失效）', cls: 'btn btn-ghost', onPick: function () {
              E.snapshot(s); removeMark(n, 'witch');
              E.log(s, fmtPlayer(n) + ' 首次提名触发女巫判定，但说书人裁定不死亡；本次诅咒已消耗。', 'status');
              save(); renderAll();
            } },
          ],
        });
      });
    }
    if (virginFire) {
      enqueueRuleModal(function () {
        openRuleConfirm({
          icon: '👰', title: '贞洁者能力触发',
          sub: '镇民 ' + fmtPlayer(n) + ' 提名了【贞洁者】' + fmtPlayer(d) + '。',
          lines: ['官方规则：贞洁者第一次被镇民提名时，提名者立即被处决。'],
          options: [
            { label: '⚖️ 触发：提名者立即被处决', cls: 'btn confirm-danger', onPick: function () {
              requestExecute(nSeat);
            } },
            { label: '取消（裁定能力失效）', cls: 'btn btn-ghost', onPick: function () {
              E.snapshot(s);
              d.abilityUsed = false;
              removeMark(d, 'virginused');
              E.log(s, '贞洁者（' + dSeat + '号）的能力被裁定失效（醉酒/中毒等），提名者未被处决。', 'status');
              save(); renderAll();
            } },
          ],
        });
      });
    }
  }

  /* ============================================================
     玩家编辑面板（停靠工作台，卡片化，即时生效 + 可撤回）
     ============================================================ */
  function openEdit(seat) {
    App.editSeat = seat;
    App.confirmExe = null;
    App.wbMode = 'edit';
    renderWorkbench();
    $('#workbench').classList.remove('collapsed');
  }

  function renderEditPanel(body, seat) {
    var s = App.state;
    var p = E.seatOf(s, seat);
    var r = E.roleOf(p);
    body.innerHTML = ''; // 幂等重渲染：防止 renderAll 后直接调用造成面板叠加

    var head = el('div', 'edit-head');
    var back = el('button', 'back-btn', '← 返回'); back.type = 'button';
    back.addEventListener('click', function () {
      App.editSeat = null;
      App.wbMode = (s.phase === 'night') ? 'night' : 'day';
      renderAll();
    });
    head.appendChild(back);
    head.appendChild(el('div', 'eh-num', String(p.seat)));
    var nameInput = el('input', 'eh-name'); nameInput.type = 'text'; nameInput.value = p.name;
    nameInput.addEventListener('change', function () {
      E.snapshot(s);
      p.name = nameInput.value.trim() || p.name;
      save(); renderBoard();
    });
    head.appendChild(nameInput);
    body.appendChild(head);

    /* 旅行者阵营 */
    if (p.isTraveler) {
      body.appendChild(el('div', 'seg-label', '旅行者阵营'));
      var segT = el('div', 'seg');
      var bGd = el('button', p.travelerAlignment !== 'evil' ? 'on-green' : '', '😇 善良'); bGd.type = 'button';
      var bEv = el('button', p.travelerAlignment === 'evil' ? 'on' : '', '😈 邪恶'); bEv.type = 'button';
      bGd.addEventListener('click', function () {
        if (p.travelerAlignment !== 'evil') return;
        E.snapshot(s); p.travelerAlignment = 'good';
        E.log(s, fmtPlayer(p) + ' 的旅行者阵营改为【善良】。', 'status');
        save(); renderAll(); renderEditPanel($('#wb-body'), seat);
      });
      bEv.addEventListener('click', function () {
        if (p.travelerAlignment === 'evil') return;
        E.snapshot(s); p.travelerAlignment = 'evil';
        E.log(s, fmtPlayer(p) + ' 的旅行者阵营改为【邪恶】。', 'status');
        save(); renderAll(); renderEditPanel($('#wb-body'), seat);
      });
      segT.appendChild(bGd); segT.appendChild(bEv);
      body.appendChild(segT);
    }

    /* 双大号分段开关：生死 */
    body.appendChild(el('div', 'seg-label', '生死状态（即时生效，自动入撤回栈）'));
    var seg1 = el('div', 'seg');
    var pendingDeath = p.alive && p.statuses.diedTonight;
    var bAlive = el('button', !E.isDeadForRule(p) ? 'on-green' : '', pendingDeath ? '❤️ 取消今夜待死' : '❤️ 存活'); bAlive.type = 'button';
    var bDead = el('button', E.isDeadForRule(p) ? 'on' : '', pendingDeath ? '☠ 今夜待死' : '💀 已死亡'); bDead.type = 'button';
    bAlive.addEventListener('click', function () {
      if (!E.isDeadForRule(p)) return;
      E.snapshot(s); E.revivePlayer(s, p.seat); save(); renderAll(); renderEditPanel($('#wb-body'), seat);
    });
    bDead.addEventListener('click', function () {
      if (E.isDeadForRule(p)) return;
      /* 走强提示链：弄臣首死 / 茶艺师邻座 / 祖母·月之子·心上人·理发师联动 */
      requestKill(p.seat, s.phase === 'night' ? '说书人手动置死（夜间）' : '说书人手动置死', {
        onDone: function () {
          if (App.wbMode === 'edit' && App.editSeat === seat) {
            renderEditPanel($('#wb-body'), seat);
          }
        },
      });
    });
    seg1.appendChild(bAlive); seg1.appendChild(bDead);
    body.appendChild(seg1);

    /* 分段开关：幽灵票（仅死亡玩家） */
    if (!p.alive) {
      body.appendChild(el('div', 'seg-label', '幽灵票'));
      var seg2 = el('div', 'seg');
      var bHold = el('button', !p.ghostVoteUsed ? 'on-green' : '', '🗳️ 持有幽灵票'); bHold.type = 'button';
      var bUsed = el('button', p.ghostVoteUsed ? 'on' : '', '🚫 已投幽灵票'); bUsed.type = 'button';
      bHold.addEventListener('click', function () {
        if (!p.ghostVoteUsed) return;
        E.snapshot(s); p.ghostVoteUsed = false; E.log(s, p.seat + '号幽灵票恢复未使用。', 'status');
        save(); renderAll(); renderEditPanel($('#wb-body'), seat);
      });
      bUsed.addEventListener('click', function () {
        if (p.ghostVoteUsed) return;
        E.snapshot(s); p.ghostVoteUsed = true; E.log(s, p.seat + '号幽灵票已使用。', 'status');
        save(); renderAll(); renderEditPanel($('#wb-body'), seat);
      });
      seg2.appendChild(bHold); seg2.appendChild(bUsed);
      body.appendChild(seg2);
    }

    /* 处决（白天、存活、未结束）——吸附在工作台可视区底部，一眼可点 */
    if (s.phase === 'day' && p.alive && !s.gameOver) {
      var dock = el('div', 'exe-dock');
      dock.appendChild(el('div', 'seg-label', p.isTraveler ? '白天流放（旅行者）' : '白天处决（记入送葬者夜间结算）'));
      if (App.confirmExe === seat) {
        var warn = '';
        var soberAlive = function (id) {
          return s.players.some(function (x) {
            return !E.isDeadForRule(x) && x.trueRoleId === id && !x.statuses.drunk && !x.statuses.poisoned;
          });
        };
        if (r && r.id === 'saint') warn += '⚠ 目标是【圣徒】：若被处决，善良阵营立即落败！\n';
        if (r && r.team === 'demon') {
          warn += '⚠ 目标是【恶魔】：若红唇女郎存活且存活≥5人（不计旅行者），她将立即转变为新恶魔。';
          if (soberAlive('mastermind')) {
            warn += '\n⚠ 【主谋】在场且清醒健康：恶魔被处决不结束游戏，明天再进行一天，若明天有人被处决则其阵营落败。';
          }
        }
        if (r && r.id === 'zombuul' && !p.zombieFakedDeath && (p.deathCount || 0) === 0) {
          warn += '\n⚠ 目标是【僵怖】：首次死亡为假死——宣布其死亡（翻面生命标记），魔典保持存活并挂载「死于今日」。';
        }
        if (r && r.id === 'klutz') {
          warn += '\n⚠ 目标是【呆瓜】：其死亡后需公开选择一名存活玩家，若选中邪恶玩家，其阵营立即落败。';
        }
        var executionTwins = R.evilTwinPair(s);
        if (executionTwins && executionTwins.good.seat === seat && !E.isEvil(executionTwins.good) && executionTwins.evil.trueRoleId === 'eviltwin' && R.active(s, executionTwins.evil)) {
          warn += '\n⚠ 目标是【善良双子】（镜像双子规则）：善良双子被处决，邪恶阵营立即获胜！';
        }
        if (soberAlive('pacifist') && r && !E.isEvil(p)) {
          warn += '\n💡 【和平主义者】在场：说书人可裁定善良玩家被处决时不死亡。';
        }
        if (soberAlive('minstrel') && r && r.team === 'minion') {
          warn += '\n💡 【吟游诗人】在场：处决该爪牙后将弹窗询问是否全员醉酒至明天黄昏。';
        }
        if (r && r.id === 'mutant') {
          warn += '\n⚠ 目标是【畸形秀】：若其未"疯狂"伪装外来者，说书人可裁定处决。';
        }
        if (warn) dock.appendChild(el('div', 'alert-banner', '<span class="alert-title">高危提醒</span>' + esc(warn)));
        var er = el('div', 'btn-row');
        var no = el('button', 'btn btn-ghost', '取消'); no.type = 'button';
        no.addEventListener('click', function () { App.confirmExe = null; renderEditPanel($('#wb-body'), seat); });
        var yes = el('button', 'btn confirm-danger big-yes', '⚖️ 确认' + (p.isTraveler ? '流放 ' : '处决 ') + p.seat + ' 号'); yes.type = 'button';
        yes.addEventListener('click', function () {
          /* 走强提示链：魔鬼代言人保护 / 弄臣首死 / 茶艺师邻座，然后处决结算+联动 */
          requestExecute(seat);
        });
        er.appendChild(no); er.appendChild(yes);
        dock.appendChild(er);
      } else {
        var bExe = el('button', 'btn btn-primary big-yes', p.isTraveler ? '⚖️ 流放该旅行者' : '⚖️ 处决该玩家'); bExe.type = 'button';
        bExe.addEventListener('click', function () { App.confirmExe = seat; renderEditPanel($('#wb-body'), seat); });
        dock.appendChild(bExe);
      }
      body.appendChild(dock);
    }

    /* 角色区：大卡点击唤起 RolePicker */
    body.appendChild(el('div', 'seg-label', '真实角色'));
    var roleBig = el('button', 'role-big team-' + (r ? r.team : 'townsfolk'), '');
    roleBig.type = 'button';
    roleBig.innerHTML = '<span><span class="rb-name">' + esc(r ? r.name : '?') + '</span>' +
      '<br><span class="rb-team">' + BOTC.TEAM_NAMES[r ? r.team : ''] + '</span></span>' +
      '<span class="rb-change">点击更换 ›</span>';
    roleBig.addEventListener('click', function () {
      openWbPicker({
        title: '更换 ' + p.seat + ' 号的真实角色',
        pool: p.isTraveler
          ? BOTC.activeRoles().filter(function (x) { return x.team === 'traveler'; })
          : BOTC.activeRoles().filter(function (x) { return x.team !== 'traveler'; }),
        inPlayIds: s.players.filter(function (x) { return x.seat !== p.seat; })
          .map(function (x) { return x.trueRoleId; }),
        onPick: function (id) {
          E.snapshot(s);
          var old = E.roleOf(p);
          R.changeRole(s, p.seat, id, { reason: '说书人手动更换' });
          E.log(s, p.seat + '号角色由「' + (old ? old.name : '?') + '」改为「' + BOTC.roleById(id).name + '」（手动）。', 'status');
          App.picker = null; App.wbMode = 'edit';
          save(); renderAll();
        },
      });
    });
    body.appendChild(roleBig);

    /* 角色技能描述（直接展示，方便点开即核对） */
    if (r) body.appendChild(abilityCard(r, null));

    /* 信念身份：酒鬼 / 呆瓜以为的角色（夜序按其排入） */
    if (p.trueRoleId === 'drunk' || p.trueRoleId === 'klutz') {
      var isKlutz = p.trueRoleId === 'klutz';
      body.appendChild(el('div', 'seg-label', isKlutz
        ? '🎯 呆瓜以为的角色（镇民，信念身份，夜序按其排入）'
        : '🍺 酒鬼以为的角色（夜序按其排入）'));
      var belief = BOTC.roleById(p.displayRoleId);
      var bBig = el('button', 'role-big team-townsfolk', '');
      bBig.type = 'button';
      bBig.innerHTML = '<span><span class="rb-name">' + esc(belief ? belief.name : '未指定') + '</span>' +
        '<br><span class="rb-team">虚假身份 · 无真实效果</span></span><span class="rb-change">点击更换 ›</span>';
      bBig.addEventListener('click', function () {
        openWbPicker({
          title: (isKlutz ? '呆瓜' : '酒鬼') + '以为的角色（镇民）',
          onlyTeam: 'townsfolk',
          inPlayIds: s.players.filter(function (x) { return x.seat !== p.seat; })
            .map(function (x) { return x.trueRoleId; }),
          onPick: function (id) {
            E.snapshot(s);
            p.displayRoleId = id;
            E.log(s, p.seat + '号' + (isKlutz ? '呆瓜' : '酒鬼') + '的"以为的角色"改为「' + BOTC.roleById(id).name + '」。', 'status');
            App.picker = null; App.wbMode = 'edit';
            save(); renderAll();
          },
        });
      });
      body.appendChild(bBig);
      /* 以为的角色技能说明（信息参考用） */
      if (belief) body.appendChild(abilityCard(belief, '以下为「以为的角色」的技能，仅作给信息参考，不产生真实效果'));
    }

    /* 状态标记 Toggle Pills（受来源角色在场校验约束） */
    body.appendChild(el('div', 'seg-label', '状态标记（点按即开关，即时生效；无来源角色的标记不可生成）'));
    var pills = el('div', 'pill-grid');
    var pillDefs = [
      { icon: '🧪', label: '中毒', cls: 'p-poison', src: 'poisoner', rem: '中毒',
        get: function () { return p.statuses.poisoned; }, set: function (v) {
          if (v) E.setPoison(s, p.seat, 'manual');
          else { p.poisonSources = {}; p.statuses.poisoned = false; p.poisonBy = null; }
        } },
      { icon: '🍺', label: '醉酒', cls: 'p-drunk', src: null, rem: null,
        get: function () { return p.statuses.drunk; }, set: function (v) { p.statuses.drunk = v; } },
      { icon: '🛡️', label: p.protectBy === 'innkeeper' ? '旅店保护' : (p.protectBy === 'manual' ? '手动保护' : '僧侣保护'),
        cls: 'p-protect', src: 'monk', rem: '保护',
        get: function () { return p.statuses.protectedTonight; }, set: function (v) {
          p.statuses.protectedTonight = v;
          p.protectBy = v ? (E.sourceInPlay(s, 'monk') ? 'monk' : (E.sourceInPlay(s, 'innkeeper') ? 'innkeeper' : 'manual')) : null;
        } },
      { icon: '🎏', label: '干扰项', cls: 'p-rh', src: 'fortuneteller', rem: '干扰项',
        get: function () { return p.isRedHerring; }, set: function (v) { p.isRedHerring = v; } },
      { icon: '💀', label: p.alive ? '今夜待死（入白天落地）' : '今晚刚死', cls: 'p-dead', src: null, rem: null,
        get: function () { return p.statuses.diedTonight; }, set: function (v) { p.statuses.diedTonight = v; } },
    ];
    pillDefs.forEach(function (d) {
      var srcOk = !d.src || E.reminderSourceInPlay(s, d.src, d.rem || '');
      var pill = el('button', 'pill' + (d.get() ? ' on ' + d.cls : ''),
        d.icon + ' ' + d.label + (srcOk ? '' : '<span class="pill-lock">来源角色不在场</span>'));
      pill.type = 'button';
      pill.disabled = !srcOk;
      pill.addEventListener('click', function () {
        E.snapshot(s);
        d.set(!d.get());
        E.log(s, fmtPlayer(p) + ' 状态「' + d.label + '」' + (d.get() ? '已开启' : '已关闭') + '（手动）。', 'status');
        save(); renderAll(); renderEditPanel($('#wb-body'), seat);
      });
      pills.appendChild(pill);
    });
    body.appendChild(pills);

    /* 附加标记（官员3票 / 窃贼负票 / 官方reminders / 通用交互挂载，可手动移除） */
    if ((p.extraMarks || []).length) {
      body.appendChild(el('div', 'seg-label', '附加标记（夜间技能挂载，点击移除）'));
      var em = el('div', 'pill-grid');
      p.extraMarks.forEach(function (m, mi) {
        var pill = el('button', 'pill on p-rh', esc(m.label) + ' ✕');
        pill.type = 'button';
        pill.addEventListener('click', function () {
          E.snapshot(s);
          p.extraMarks.splice(mi, 1);
          E.log(s, fmtPlayer(p) + ' 的附加标记「' + m.label + '」已移除（手动）。', 'status');
          save(); renderAll(); renderEditPanel($('#wb-body'), seat);
        });
        em.appendChild(pill);
      });
      body.appendChild(em);
    }

    /* 传奇标记（仅当对应传奇角色在本局启用时可挂载） */
    var fabledWithReminder = (s.legendaries || [])
      .map(function (fid) { return BOTC.fabledById(fid); })
      .filter(function (f) { return f && f.reminder; });
    if (fabledWithReminder.length) {
      body.appendChild(el('div', 'seg-label', '传奇标记（来源：本局启用的传奇角色）'));
      var fpills = el('div', 'pill-grid');
      fabledWithReminder.forEach(function (f) {
        var has = (p.fabledMarks || []).indexOf(f.id) >= 0;
        var pill = el('button', 'pill' + (has ? ' on p-rh' : ''), esc(f.reminder));
        pill.type = 'button';
        pill.addEventListener('click', function () {
          E.snapshot(s);
          p.fabledMarks = p.fabledMarks || [];
          var i = p.fabledMarks.indexOf(f.id);
          if (i >= 0) p.fabledMarks.splice(i, 1); else p.fabledMarks.push(f.id);
          E.log(s, fmtPlayer(p) + ' 传奇标记「' + f.name + '·' + f.reminder + '」' + (i >= 0 ? '已移除' : '已挂载') + '。', 'status');
          save(); renderAll(); renderEditPanel($('#wb-body'), seat);
        });
        fpills.appendChild(pill);
      });
      body.appendChild(fpills);
    }

    /* 备注（即时保存） */
    body.appendChild(el('div', 'seg-label', '备注标签（如：猎手已开枪 / 贞洁者已触发）'));
    var notes = el('input', 'rp-search'); notes.type = 'text'; notes.value = p.notes || '';
    notes.placeholder = '输入后离开即保存';
    notes.addEventListener('change', function () {
      E.snapshot(s);
      p.notes = notes.value.trim();
      save(); renderBoard();
    });
    body.appendChild(notes);
  }

  /* ============================================================
     开局配置视图
     ============================================================ */
  function newSetup() {
    var s = {
      script: BOTC.ACTIVE_SCRIPT_ID || 'tb', count: 7, names: [],
      assignments: null, bluffs: [], redHerringSeat: null,
      legendaries: [], travelers: [],
    };
    for (var i = 0; i < 15; i++) s.names.push((i + 1) + '号位');
    return s;
  }

  function renderSetup() {
    var st = App.setup;
    /* 白名单期间：当前选中的内置剧本若不在开放列表内，强制回落到开放剧本
       （导入的自定义剧本 builtin:false 不受限） */
    if (BOTC.ENABLED_SCRIPTS && BOTC.ENABLED_SCRIPTS.indexOf(st.script) < 0) {
      var cur = BOTC.scriptById(st.script);
      if (cur && cur.builtin !== false) {
        st.script = BOTC.ENABLED_SCRIPTS[0] || 'tb';
        st.assignments = null; st.bluffs = []; st.redHerringSeat = null; st.travelers = [];
      }
    }
    BOTC.setActiveScript(st.script);
    var host = $('#view-setup');
    host.innerHTML = '';
    $('#view-game').classList.add('hidden');
    host.classList.remove('hidden');

    /* —— 顶部紧凑工具条 —— */
    var bar = el('div', 'setup-toolbar');
    var tabs = el('div', 'script-tabs');
    BOTC.availableScripts().forEach(function (sc) {
      var b = el('button', 'script-tab' + (st.script === sc.id ? ' active' : ''),
        esc(sc.meta.name) + (sc.builtin ? '' : ' ·自定义'));
      b.type = 'button';
      b.title = (sc.meta.description || '') + '（' + sc.roles.length + ' 角色' +
        (sc.fabled && sc.fabled.length ? ' + ' + sc.fabled.length + ' 传奇' : '') + '）';
      b.addEventListener('click', function () {
        if (st.script === sc.id) return;
        st.script = sc.id;
        BOTC.setActiveScript(sc.id);
        st.assignments = null; st.bluffs = []; st.redHerringSeat = null; st.travelers = [];
        renderSetup();
      });
      tabs.appendChild(b);
    });
    bar.appendChild(tabs);

    var stepper = el('div', 'stepper');
    var minus = el('button', '', '−'); minus.type = 'button';
    var plus = el('button', '', '＋'); plus.type = 'button';
    var cnt = el('div', 'count', String(st.count));
    minus.addEventListener('click', function () { if (st.count > 5) { st.count--; st.assignments = null; renderSetup(); } });
    plus.addEventListener('click', function () { if (st.count < 15) { st.count++; st.assignments = null; renderSetup(); } });
    stepper.appendChild(minus); stepper.appendChild(cnt); stepper.appendChild(plus);
    bar.appendChild(stepper);

    var setupRoleIds = (st.assignments || []).map(function (a) { return a.trueRoleId; });
    var dist = E.adjustedDistribution(st.count, setupRoleIds);
    var oN = dist.outsider;
    var tN = dist.townsfolk;
    var chips = el('div', 'dist-chips');
    chips.innerHTML =
      '<span class="dist-chip t">镇民 <b>' + tN + '</b></span>' +
      '<span class="dist-chip o">外来者 <b>' + oN + '</b></span>' +
      '<span class="dist-chip m">爪牙 <b>' + dist.minion + '</b></span>' +
      '<span class="dist-chip d">恶魔 <b>' + dist.demon + '</b></span>' +
      (st.travelers.length ? '<span class="dist-chip tv">旅行者 <b>' + st.travelers.length + '</b></span>' : '');
    bar.appendChild(chips);

    var bRand = el('button', 'tool-btn', '🎲 随机分配'); bRand.type = 'button';
    bRand.addEventListener('click', function () {
      var r = E.randomAssign(st.count);
      if (!r) { alert('当前剧本角色池不足以随机分配（请检查剧本数据）'); return; }
      st.assignments = r.assignments; st.bluffs = r.bluffs; st.redHerringSeat = r.redHerringSeat;
      renderSetup();
    });
    bar.appendChild(bRand);
    var bClear = el('button', 'tool-btn grey', '清空'); bClear.type = 'button';
    bClear.addEventListener('click', function () {
      st.assignments = [];
      for (var i = 0; i < st.count; i++) st.assignments.push({ trueRoleId: null, displayRoleId: null });
      st.bluffs = []; st.redHerringSeat = null;
      renderSetup();
    });
    bar.appendChild(bClear);
    var bImp = el('button', 'tool-btn', '📥 导入 JSON 剧本'); bImp.type = 'button';
    bImp.title = '导入集石（Gstone）官方剧本 JSON（粘贴文本或上传 .json 文件）';
    bImp.addEventListener('click', openImportSheet);
    bar.appendChild(bImp);
    var bLoad = el('button', 'tool-btn', '📂 载入存档'); bLoad.type = 'button';
    bLoad.title = '载入之前导出的本局 JSON 存档（直接进入复盘）';
    bLoad.addEventListener('click', importArchive);
    bar.appendChild(bLoad);
    host.appendChild(bar);

    /* —— 座位卡片网格 —— */
    ensureAssignment(st);
    var grid = el('div', 'setup-seat-grid');
    for (var i = 0; i < st.count; i++) {
      (function (idx) {
        var a = st.assignments[idx];
        var card = el('div', 'seat-card');
        var top = el('div', 'sc-top');
        top.appendChild(el('div', 'sc-num', String(idx + 1)));
        var nameInput = el('input', 'sc-name'); nameInput.type = 'text'; nameInput.value = st.names[idx];
        nameInput.setAttribute('aria-label', (idx + 1) + ' 号位昵称');
        nameInput.addEventListener('input', function () { st.names[idx] = nameInput.value; });
        top.appendChild(nameInput);
        card.appendChild(top);

        var r = a.trueRoleId ? BOTC.roleById(a.trueRoleId) : null;
        var cap = el('button', 'role-capsule' + (r ? ' filled team-' + r.team : ''), '');
        cap.type = 'button';
        cap.innerHTML = '<span class="rc-name">' + (r ? esc(r.name) : '未分配角色') + '</span>' +
          '<span class="rc-act">' + (r ? '更换 ›' : '点击选择 ›') + '</span>';
        cap.addEventListener('click', function () {
          openSheetPicker({
            title: (idx + 1) + ' 号位 · 选择角色',
            inPlayIds: st.assignments.filter(function (x, j) { return j !== idx && x.trueRoleId; })
              .map(function (x) { return x.trueRoleId; }),
            onPick: function (id) {
              a.trueRoleId = id;
              if ((id === 'drunk' || id === 'klutz') && !a.displayRoleId) a.displayRoleId = 'washerwoman';
              if (id !== 'drunk' && id !== 'klutz') a.displayRoleId = null;
              closeSheetPicker();
              renderSetup();
            },
          });
        });
        card.appendChild(cap);
        grid.appendChild(card);
      })(i);
    }
    host.appendChild(grid);

    /* —— 旅行者配置（可选，不占阵营配比） —— */
    var travelerPool = BOTC.activeRoles().filter(function (r) { return r.team === 'traveler'; });
    if (travelerPool.length) {
      var tSec = el('div', 'wb-card');
      tSec.style.marginTop = '14px';
      tSec.appendChild(el('h3', '', '旅行者（Traveler · 可选，追加座位，不占阵营配比）'));
      var tRow = el('div', 'check-cards');
      st.travelers.forEach(function (t, ti) {
        var tr = BOTC.roleById(t.roleId);
        var c = el('button', 'check-card ok',
          '🧳 ' + (st.count + ti + 1) + '号 <b>' + esc(tr ? tr.name : '?') + '</b>·' +
          (t.alignment === 'evil' ? '😈邪恶' : '😇善良') + ' ✕');
        c.type = 'button';
        c.title = (tr ? tr.ability : '') + '\n左键移除该旅行者';
        c.addEventListener('click', function () { st.travelers.splice(ti, 1); renderSetup(); });
        tRow.appendChild(c);
        /* 阵营切换 */
        var flip = el('button', 'check-card', t.alignment === 'evil' ? '转为善良' : '转为邪恶');
        flip.type = 'button';
        flip.addEventListener('click', function () {
          t.alignment = t.alignment === 'evil' ? 'good' : 'evil'; renderSetup();
        });
        tRow.appendChild(flip);
      });
      var tAdd = el('button', 'check-card', '＋ 添加旅行者'); tAdd.type = 'button';
      tAdd.addEventListener('click', function () {
        openSheetPicker({
          title: '添加旅行者（追加座位）',
          pool: travelerPool,
          inPlayIds: st.travelers.map(function (t) { return t.roleId; }),
          onPick: function (id) {
            if (!st.travelers.some(function (t) { return t.roleId === id; })) {
              st.travelers.push({ roleId: id, alignment: 'good' });
            }
            closeSheetPicker(); renderSetup();
          },
        });
      });
      tRow.appendChild(tAdd);
      tSec.appendChild(tRow);
      tSec.appendChild(el('div', 'hint',
        '💡 旅行者默认善良阵营，点「转为邪恶」切换。夜晚按官方夜序唤醒（如官员/窃贼 首夜与常夜均第 1 位）。'));
      host.appendChild(tSec);
    }

    /* —— 传奇角色配置（可选，不占阵营配比） —— */
    var fSec = el('div', 'wb-card');
    fSec.style.marginTop = '14px';
    fSec.appendChild(el('h3', '', '传奇角色（Fabled · 可选，说书人工具角色）'));
    var fRow = el('div', 'check-cards');
    st.legendaries.forEach(function (fid, fi) {
      var f = BOTC.fabledById(fid);
      if (!f) return;
      var c = el('button', 'check-card ok', esc(f.name) + (f.reminder ? ' <b>' + esc(f.reminder) + '</b>' : '') + ' ✕');
      c.type = 'button';
      c.title = f.ability;
      c.addEventListener('click', function () { st.legendaries.splice(fi, 1); renderSetup(); });
      fRow.appendChild(c);
    });
    var fAdd = el('button', 'check-card', '＋ 添加传奇角色'); fAdd.type = 'button';
    fAdd.addEventListener('click', function () {
      openSheetPicker({
        title: '添加传奇角色（说书人工具）',
        fabled: true,
        inPlayIds: st.legendaries,
        onPick: function (id) {
          if (st.legendaries.indexOf(id) < 0) st.legendaries.push(id);
          closeSheetPicker(); renderSetup();
        },
      });
    });
    fRow.appendChild(fAdd);
    fSec.appendChild(fRow);
    if (st.legendaries.indexOf('sentinel') >= 0) {
      fSec.appendChild(el('div', 'hint', '🛡️ 哨兵在场：本局外来者数量可在标准配比基础上 +1 或 −1（请手动调整角色分配）。'));
    }
    if (st.legendaries.indexOf('spiritofivory') >= 0) {
      fSec.appendChild(el('div', 'hint', '🐘 象牙之灵在场：恶魔首夜不再获得 3 个伪装角色。'));
    }
    host.appendChild(fSec);

    /* —— 吸底必检栏 + 开始首夜 —— */
    var dock = el('div', 'setup-dock');
    var inner = el('div', 'sd-inner');
    var cards = el('div', 'check-cards');

    st.assignments.forEach(function (a, idx) {
      if (a.trueRoleId !== 'drunk') return;
      var belief = a.displayRoleId ? BOTC.roleById(a.displayRoleId) : null;
      var c = el('button', 'check-card' + (belief ? ' ok' : ''),
        '🍺 ' + (idx + 1) + '号酒鬼以为: <b>' + esc(belief ? belief.name : '未指定') + '</b>');
      c.type = 'button';
      c.addEventListener('click', function () {
        openSheetPicker({
          title: '酒鬼以为的角色（镇民）',
          onlyTeam: 'townsfolk',
          inPlayIds: st.assignments.filter(function (x) { return x.trueRoleId; }).map(function (x) { return x.trueRoleId; }),
          onPick: function (id) { a.displayRoleId = id; closeSheetPicker(); renderSetup(); },
        });
      });
      cards.appendChild(c);
    });

    var hasFT = st.assignments.some(function (a) { return a.trueRoleId === 'fortuneteller'; });
    if (hasFT) {
      var rhC = el('button', 'check-card' + (st.redHerringSeat ? ' ok' : ''),
        '🎏 干扰项: <b>' + (st.redHerringSeat ? st.redHerringSeat + ' 号' : '未设置') + '</b>');
      rhC.type = 'button';
      rhC.addEventListener('click', function () { App.rhPicking = !App.rhPicking; renderSetup(); });
      cards.appendChild(rhC);
    }

    st.bluffs.forEach(function (bid, bi) {
      var r2 = BOTC.roleById(bid);
      var c = el('button', 'check-card ok', '🎭 伪装' + (bi + 1) + ': <b>' + esc(r2 ? r2.name : '?') + '</b>');
      c.type = 'button';
      c.addEventListener('click', function () {
        openSheetPicker({
          title: '更换恶魔伪装 ' + (bi + 1) + '（善良角色）',
          inPlayIds: st.assignments.filter(function (x) { return x.trueRoleId; }).map(function (x) { return x.trueRoleId; }),
          onPick: function (id) {
            var rr = BOTC.roleById(id);
            if (rr && (rr.team === 'townsfolk' || rr.team === 'outsider')) st.bluffs[bi] = id;
            closeSheetPicker(); renderSetup();
          },
        });
      });
      cards.appendChild(c);
    });
    var bRe = el('button', 'check-card', '🎲 换一组伪装'); bRe.type = 'button';
    bRe.addEventListener('click', function () {
      var inPlay = st.assignments.filter(function (x) { return x.trueRoleId; }).map(function (x) { return x.trueRoleId; });
      st.bluffs = E.shuffle(BOTC.activeRoles().filter(function (r) {
        return (r.team === 'townsfolk' || r.team === 'outsider') && inPlay.indexOf(r.id) < 0;
      }).map(function (r) { return r.id; })).slice(0, 3);
      renderSetup();
    });
    cards.appendChild(bRe);
    inner.appendChild(cards);

    if (hasFT && App.rhPicking) {
      var rhRow = el('div', 'seat-chip-row');
      st.assignments.forEach(function (a, idx) {
        var rr = BOTC.roleById(a.trueRoleId);
        if (!rr || rr.team === 'minion' || rr.team === 'demon' || a.trueRoleId === 'fortuneteller') return;
        var chip = el('button', 'seat-chip' + (st.redHerringSeat === idx + 1 ? ' selected amber' : ''), String(idx + 1));
        chip.type = 'button';
        chip.addEventListener('click', function () {
          st.redHerringSeat = idx + 1; App.rhPicking = false; renderSetup();
        });
        rhRow.appendChild(chip);
      });
      inner.appendChild(rhRow);
    }

    var err = validateSetup(st);
    if (err) inner.appendChild(el('div', 'setup-error', esc(err)));
    var start = el('button', 'start-btn', '🌙 开始首夜'); start.type = 'button';
    start.disabled = !!err;
    start.addEventListener('click', function () {
      BOTC.setActiveScript(st.script);
      App.state = E.newGame({
        script: st.script,
        names: st.names.slice(0, st.count),
        assignments: st.assignments,
        bluffs: st.bluffs,
        redHerringSeat: st.redHerringSeat,
        legendaries: st.legendaries,
        travelers: st.travelers,
      });
      E.startNight(App.state);
      App.wbMode = 'night'; App.nightCtx = null; App.pick = null; App.pickSuspended = false;
      save(); renderAll();
    });
    inner.appendChild(start);
    dock.appendChild(inner);
    host.appendChild(dock);

    requestAnimationFrame(function () {
      host.style.paddingBottom = (dock.offsetHeight + 24) + 'px';
    });
  }

  function ensureAssignment(st) {
    if (!st.assignments) {
      var r = E.randomAssign(st.count);
      if (r) {
        st.assignments = r.assignments; st.bluffs = r.bluffs; st.redHerringSeat = r.redHerringSeat;
      } else {
        st.assignments = [];
        for (var i = 0; i < st.count; i++) st.assignments.push({ trueRoleId: null, displayRoleId: null });
      }
    }
  }

  function validateSetup(st) {
    if (!st.assignments || st.assignments.length !== st.count) return '正在生成角色分配…';
    if (st.assignments.some(function (a) { return !a.trueRoleId; })) return '还有座位未分配角色（点击座位卡片选择）。';
    var dist = E.adjustedDistribution(st.count, st.assignments.map(function (a) { return a.trueRoleId; }));
    var cnt = { townsfolk: 0, outsider: 0, minion: 0, demon: 0 };
    var seen = {};
    st.assignments.forEach(function (a) {
      var r = BOTC.roleById(a.trueRoleId);
      if (!r || r.team === 'traveler') return;
      cnt[r.team]++;
      seen[a.trueRoleId] = (seen[a.trueRoleId] || 0) + 1;
    });
    var dup = Object.keys(seen).filter(function (k) { return seen[k] > 1; });
    if (dup.length) return '角色重复：' + dup.map(function (k) { return BOTC.roleById(k).name; }).join('、');
    var expO = dist.outsider;
    var expT = dist.townsfolk;
    var setupNotes = [];
    if (st.assignments.some(function (a) { return a.trueRoleId === 'baron'; })) setupNotes.push('男爵+2');
    if (st.assignments.some(function (a) { return a.trueRoleId === 'fanggu'; })) setupNotes.push('方古+1');
    if (st.assignments.some(function (a) { return a.trueRoleId === 'vigormortis'; })) setupNotes.push('亡骨魔-1');
    if (cnt.demon !== 1) return '恶魔必须恰好 1 名（当前 ' + cnt.demon + '）。';
    if (cnt.minion !== dist.minion) return '爪牙应为 ' + dist.minion + ' 名（当前 ' + cnt.minion + '）。';
    if (cnt.outsider !== expO) return '外来者应为 ' + expO + ' 名（当前 ' + cnt.outsider + (setupNotes.length ? '，含' + setupNotes.join('、') : '') + '）。';
    if (cnt.townsfolk !== expT) return '镇民应为 ' + expT + ' 名（当前 ' + cnt.townsfolk + '）。';
    if (st.assignments.some(function (a) {
      return (a.trueRoleId === 'drunk' || a.trueRoleId === 'klutz') && !a.displayRoleId;
    }))
      return '请为酒鬼/呆瓜指定"以为的角色"。';
    if (st.bluffs.length < 3) return '请补齐恶魔的 3 个伪装（点击"换一组伪装"）。';
    return null;
  }

  /* ============================================================
     集石 JSON 剧本导入
     ============================================================ */
  function openImportSheet() {
    var sheet = $('#picker-sheet');
    sheet.classList.remove('hidden');
    sheet.innerHTML = '';
    App.importError = '';

    var rp = el('div', 'rp');
    var head = el('div', 'ps-head');
    head.appendChild(el('div', 'ps-title', '导入集石（Gstone）剧本 JSON'));
    var close = el('button', 'back-btn', '✕ 返回'); close.type = 'button';
    close.addEventListener('click', closeSheetPicker);
    head.appendChild(close);
    rp.appendChild(head);

    rp.appendChild(el('div', 'hint',
      '粘贴集石官方剧本 JSON 文本，或选择 .json 文件。兼容字段：_meta / name / name_en / team / ability / firstNight / otherNight / firstNightReminder / otherNightReminder / reminders / remindersGlobal。'));

    var ta = el('textarea', 'info-edit import-area');
    ta.placeholder = '[{"id":"_meta","name":"我的剧本",...}, {"id":"1_22","name":"洗衣妇","team":"townsfolk",...}, ...]';
    rp.appendChild(ta);

    var row = el('div', 'btn-row');
    var file = el('input', 'hidden-file'); file.type = 'file'; file.accept = '.json,application/json';
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { ta.value = String(rd.result || ''); doParse(); };
      rd.readAsText(f, 'utf-8');
    });
    var bFile = el('button', 'btn btn-ghost', '📄 选择 .json 文件'); bFile.type = 'button';
    bFile.addEventListener('click', function () { file.click(); });
    var bParse = el('button', 'btn btn-primary', '⚡ 解析并导入'); bParse.type = 'button';
    row.appendChild(bFile); row.appendChild(bParse);
    rp.appendChild(file);
    rp.appendChild(row);

    var errBox = el('div', 'setup-error hidden');
    rp.appendChild(errBox);

    function doParse() {
      errBox.classList.add('hidden');
      try {
        var script = BOTC.parseGstoneScriptJson(ta.value);
        BOTC.saveCustomScript(script);
        closeSheetPicker();
        App.setup.script = script.id;
        BOTC.setActiveScript(script.id);
        App.setup.assignments = null; App.setup.bluffs = [];
        App.setup.redHerringSeat = null; App.setup.travelers = [];
        renderSetup();
      } catch (e) {
        errBox.textContent = '解析失败：' + (e && e.message ? e.message : e);
        errBox.classList.remove('hidden');
      }
    }
    bParse.addEventListener('click', doParse);

    /* 已导入的自定义剧本管理 */
    var customs = BOTC.availableScripts().filter(function (s) { return !s.builtin; });
    if (customs.length) {
      rp.appendChild(el('div', 'seg-label', '已导入的自定义剧本'));
      customs.forEach(function (sc) {
        var item = el('div', 'log-item');
        item.innerHTML = '<b>' + esc(sc.meta.name) + '</b>（' + sc.roles.length + ' 角色' +
          (sc.fabled && sc.fabled.length ? ' + ' + sc.fabled.length + ' 传奇' : '') + '） ';
        var del = el('button', 'btn btn-ghost btn-mini', '删除'); del.type = 'button';
        del.addEventListener('click', function () {
          BOTC.deleteCustomScript(sc.id);
          if (App.setup.script === sc.id) {
            App.setup.script = 'tb'; BOTC.setActiveScript('tb');
            App.setup.assignments = null; App.setup.bluffs = []; App.setup.travelers = [];
          }
          closeSheetPicker(); renderSetup();
        });
        item.appendChild(del);
        rp.appendChild(item);
      });
    }

    sheet.appendChild(rp);
  }

  /* ============================================================
     存档导出 / 载入
     ============================================================ */
  function exportArchive() {
    var s = App.state;
    if (!s) return;
    var data = E.clone(s);
    data.historyStack = [];
    data.exportedAt = new Date().toISOString();
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    var d = new Date();
    var stamp = '' + d.getFullYear() +
      String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' +
      String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0');
    a.href = URL.createObjectURL(blob);
    a.download = '血染钟楼-存档-' + scriptName(s.script) + '-' + stamp + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }

  function importArchive() {
    var file = el('input', 'hidden-file'); file.type = 'file'; file.accept = '.json,application/json';
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var s = normalizeState(JSON.parse(String(rd.result || '{}')));
          if (!s) throw new Error('存档缺少 players 字段');
          BOTC.setActiveScript(s.script);
          s.historyStack = [];
          App.state = s;
          App.wbMode = (s.phase === 'night') ? 'night' : 'day';
          App.nightCtx = null; App.pick = null; App.pickSuspended = false; App.editSeat = null;
          save(); renderAll();
          openReview();
        } catch (e) {
          alert('载入失败：' + (e && e.message ? e.message : e));
        }
      };
      rd.readAsText(f, 'utf-8');
    });
    document.body.appendChild(file);
    file.click();
    setTimeout(function () { file.remove(); }, 4000);
  }

  /* ============================================================
     赛后复盘视图
     ============================================================ */
  function openReview() {
    var s = App.state;
    if (!s) return;
    var sheet = $('#review-sheet');
    sheet.innerHTML = '';

    var wrap = el('div', 'rv');

    /* —— 头部 —— */
    var head = el('div', 'rv-head');
    head.appendChild(el('div', 'rv-title',
      '📋 赛后复盘 · 《' + esc(scriptName(s.script)) + '》'));
    head.appendChild(el('div', 'rv-meta',
      s.players.length + ' 名玩家 · 第 ' + s.nightCount + ' 夜 / 第 ' + s.dayCount + ' 天 · ' +
      (s.gameOver ? (s.gameOver === 'good' ? '😇 善良阵营胜利' : '😈 邪恶阵营胜利') : '进行中（预览）')));
    var btns = el('div', 'rv-btns');
    var bMd = el('button', 'btn btn-primary', '📋 复制 Markdown 战报'); bMd.type = 'button';
    bMd.addEventListener('click', function () {
      copyText(buildMarkdown(s), function (ok) {
        bMd.textContent = ok ? '✅ 已复制，可直接粘贴到微信群' : '❌ 复制失败，请用导出存档';
        setTimeout(function () { bMd.textContent = '📋 复制 Markdown 战报'; }, 1800);
      });
    });
    var bJs = el('button', 'btn btn-ghost', '💾 导出 JSON 存档'); bJs.type = 'button';
    bJs.addEventListener('click', exportArchive);
    var bClose = el('button', 'btn btn-ghost', '✕ 关闭'); bClose.type = 'button';
    bClose.addEventListener('click', closeReview);
    btns.appendChild(bMd); btns.appendChild(bJs); btns.appendChild(bClose);
    head.appendChild(btns);
    wrap.appendChild(head);

    /* —— 全局底牌总览 —— */
    var secA = el('div', 'rv-sec');
    secA.appendChild(el('h3', '', '🎭 全局底牌总览（仅说书人可见）'));
    var grid = el('div', 'rv-grid');
    s.players.forEach(function (p) {
      var r = E.roleOf(p);
      var zombuulFaked = p.trueRoleId === 'zombuul' && p.zombieFakedDeath && p.alive;
      var pendingReview = p.alive && p.statuses.diedTonight;
      var card = el('div', 'rv-card team-' + (r ? r.team : 'townsfolk') + (((p.alive && !pendingReview) && !zombuulFaked) ? '' : ' dead'));
      var lines = '<b>' + p.seat + '号 ' + esc(r ? r.name : '?') + '</b>' +
        '<span class="rv-sub">' + esc(p.name) + ' · ' + (BOTC.TEAM_NAMES[r ? r.team : ''] || '?') +
        (p.isTraveler ? '（' + (p.travelerAlignment === 'evil' ? '邪恶' : '善良') + '）' : '') +
        ' · ' + (zombuulFaked ? '假死（视为已死亡）'
          : (pendingReview ? '今夜待死（' + esc(p.deathCause || '夜间死亡') + '）'
            : (p.alive ? '存活' : '死亡' + (p.deathCause ? '（' + esc(p.deathCause) + '）' : '')))) + '</span>';
      if (p.trueRoleId === 'drunk' && p.displayRoleId) {
        lines += '<span class="rv-note">🍺 酒鬼以为自己是「' + esc((BOTC.roleById(p.displayRoleId) || {}).name || '?') + '」</span>';
      }
      if (p.trueRoleId === 'klutz' && p.displayRoleId) {
        lines += '<span class="rv-note">🎯 呆瓜以为自己是「' + esc((BOTC.roleById(p.displayRoleId) || {}).name || '?') + '」</span>';
      }
      if (p.isRedHerring) lines += '<span class="rv-note">🎏 占卜师干扰项</span>';
      if (p.statuses.poisoned) lines += '<span class="rv-note">🧪 当前中毒</span>';
      if (p.statuses.drunk) lines += '<span class="rv-note">🍺 当前醉酒</span>';
      if (p.statuses.protectedTonight) lines += '<span class="rv-note">🛡️ 今晚被保护</span>';
      (p.extraMarks || []).forEach(function (m) {
        lines += '<span class="rv-note">' + esc(m.label) + '</span>';
      });
      if (p.notes) lines += '<span class="rv-note">📌 ' + esc(p.notes) + '</span>';
      card.innerHTML = lines;
      grid.appendChild(card);
    });
    secA.appendChild(grid);
    /* 恶魔伪装与特殊信息 */
    var misc = [];
    if (s.bluffs && s.bluffs.length) {
      misc.push('🎭 恶魔的 3 个伪装：' + s.bluffs.map(function (id) {
        return (BOTC.roleById(id) || {}).name || id;
      }).join('、'));
    }
    var rhP = s.players.find(function (p) { return p.isRedHerring; });
    if (rhP) misc.push('🎏 干扰项归属：' + fmtPlayer(rhP));
    if (s.legendaries && s.legendaries.length) {
      misc.push('🌟 传奇角色：' + s.legendaries.map(function (fid) {
        var f = BOTC.fabledById(fid); return f ? f.name : fid;
      }).join('、'));
    }
    if (misc.length) secA.appendChild(el('div', 'info-ref', misc.map(esc).join('<br>')));
    wrap.appendChild(secA);

    /* —— 分阶段时间轴 —— */
    var secB = el('div', 'rv-sec');
    secB.appendChild(el('h3', '', '🕰️ 分阶段时间轴'));
    var segments = segmentLog(s);
    if (!segments.length) secB.appendChild(el('div', 'hint', '暂无日志'));
    segments.forEach(function (seg, si) {
      var det = el('details', 'rv-seg');
      det.open = true;  // 默认全部展开，直接摊开事件明细；折叠按钮保留为可选收纳
      det.appendChild(el('summary', '', esc(seg.label) + '（' + seg.items.length + ' 条）'));
      var list = el('div', 'log-list');
      seg.items.forEach(function (l) {
        list.appendChild(el('div', 'log-item',
          '<span class="lt">' + esc(l.t) + '</span>' +
          (l.kind ? '<span class="lk lk-' + esc(l.kind) + '">' + esc(kindName(l.kind)) + '</span>' : '') +
          esc(l.text)));
      });
      det.appendChild(list);
      secB.appendChild(det);
    });
    wrap.appendChild(secB);

    sheet.appendChild(wrap);

    /* 浮动关闭按钮：长战报滚动时始终可一键返回 */
    var fab = el('button', 'rv-fab', '✕'); fab.type = 'button';
    fab.title = '关闭复盘，返回魔典';
    fab.setAttribute('aria-label', '关闭复盘');
    fab.addEventListener('click', closeReview);
    sheet.appendChild(fab);

    sheet.classList.remove('hidden');
  }

  function closeReview() { $('#review-sheet').classList.add('hidden'); }

  function kindName(k) {
    return {
      setup: '开局', phase: '阶段', night: '夜晚', info: '信息', death: '死亡',
      execute: '处决', status: '状态', end: '结局', manual: '记录',
    }[k] || k;
  }

  /* 日志按 第1夜/第1天/… 分段 */
  function segmentLog(s) {
    var segs = [];
    var map = {};
    s.log.forEach(function (l) {
      var key, label;
      if (l.kind === 'setup' || (l.day === 0 && l.night === 0)) {
        key = 'setup'; label = '开局与配板';
      } else if (l.phase === 'night') {
        key = 'N' + l.night; label = '第 ' + l.night + ' 夜' + (l.night === 1 ? '（首夜）' : '');
      } else {
        key = 'D' + l.day; label = '第 ' + l.day + ' 天';
      }
      if (!map[key]) { map[key] = { label: label, items: [] }; segs.push(map[key]); }
      map[key].items.push(l);
    });
    return segs;
  }

  /* Markdown 战报 */
  function buildMarkdown(s) {
    var L = [];
    L.push('# 🩸 血染钟楼 · 赛后复盘战报');
    L.push('');
    L.push('- 剧本：《' + scriptName(s.script) + '》');
    L.push('- 人数：' + s.players.length + ' 人' +
      (s.players.some(function (p) { return p.isTraveler; })
        ? '（含 ' + s.players.filter(function (p) { return p.isTraveler; }).length + ' 名旅行者）' : ''));
    L.push('- 进程：第 ' + s.nightCount + ' 夜 / 第 ' + s.dayCount + ' 天');
    L.push('- 结局：' + (s.gameOver ? (s.gameOver === 'good' ? '😇 善良阵营胜利' : '😈 邪恶阵营胜利') : '进行中'));
    L.push('');
    L.push('## 🎭 底牌总览');
    L.push('');
    s.players.forEach(function (p) {
      var r = E.roleOf(p);
      var zombuulFaked = p.trueRoleId === 'zombuul' && p.zombieFakedDeath && p.alive;
      var pendingMarkdown = p.alive && p.statuses.diedTonight;
      var line = '- ' + p.seat + '号 **' + (r ? r.name : '?') + '**（' + (BOTC.TEAM_NAMES[r ? r.team : ''] || '?') + '）' +
        (E.isDefaultName(p) ? '' : ' · ' + p.name) +
        (p.isTraveler ? ' · 旅行者/' + (p.travelerAlignment === 'evil' ? '邪恶' : '善良') : '') +
        ' · ' + (zombuulFaked ? '🧟假死（视为已死亡）'
          : (pendingMarkdown ? '☠今夜待死（' + (p.deathCause || '夜间死亡') + '）'
            : (p.alive ? '存活' : '死亡' + (p.deathCause ? '（' + p.deathCause + '）' : ''))));
      if (p.trueRoleId === 'drunk' && p.displayRoleId) {
        line += ' · 🍺以为自己是「' + ((BOTC.roleById(p.displayRoleId) || {}).name || '?') + '」';
      }
      if (p.trueRoleId === 'klutz' && p.displayRoleId) {
        line += ' · 🎯以为自己是「' + ((BOTC.roleById(p.displayRoleId) || {}).name || '?') + '」';
      }
      if (p.isRedHerring) line += ' · 🎏干扰项';
      L.push(line);
    });
    if (s.bluffs && s.bluffs.length) {
      L.push('');
      L.push('恶魔伪装：' + s.bluffs.map(function (id) {
        return (BOTC.roleById(id) || {}).name || id;
      }).join('、'));
    }
    L.push('');
    L.push('## 🕰️ 时间轴');
    segmentLog(s).forEach(function (seg) {
      L.push('');
      L.push('### ' + seg.label);
      seg.items.forEach(function (l) {
        L.push('- `' + l.t + '` ' + l.text);
      });
    });
    L.push('');
    return L.join('\n');
  }

  function copyText(text, cb) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { cb(true); }, function () { fallbackCopy(text, cb); });
    } else {
      fallbackCopy(text, cb);
    }
  }
  function fallbackCopy(text, cb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      cb(!!ok);
    } catch (e) { cb(false); }
  }

  /* ============================================================
     全屏大字报 / 黑屏防窥
     ============================================================ */
  function openBigscreen(text) {
    var b = $('#bigscreen');
    b.innerHTML = '';
    b.appendChild(el('div', 'big-text', esc(text)));
    var close = el('button', 'icon-btn big-close', '关闭'); close.type = 'button';
    close.addEventListener('click', function (e) { e.stopPropagation(); b.classList.add('hidden'); });
    b.appendChild(close);
    b.addEventListener('click', function () { b.classList.add('hidden'); }, { once: true });
    b.classList.remove('hidden');
  }

  function bindGlobal() {
    $('#btn-blackout').addEventListener('click', function () { $('#blackout').classList.remove('hidden'); });
    $('#blackout').addEventListener('click', function () { $('#blackout').classList.add('hidden'); });
    $('#wb-collapse').addEventListener('click', function () {
      $('#workbench').classList.toggle('collapsed');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeReview();
        closeDeathSettlement();
        $('#picker-sheet').classList.add('hidden');
        $('#bigscreen').classList.add('hidden');
      }
    });
  }

  /* ============================================================
     启动
     ============================================================ */
  function renderAll() {
    renderTopbar();
    if (App.state) {
      $('#view-setup').classList.add('hidden');
      $('#view-game').classList.remove('hidden');
      renderBoard();
      renderWorkbench();
    } else {
      renderSetup();
    }
  }

  function init() {
    BOTC.loadCustomScripts();
    bindGlobal();
    var saved = load();
    if (saved) {
      BOTC.setActiveScript(saved.script);
      App.state = saved;
      App.wbMode = (saved.phase === 'night') ? 'night' : 'day';
    } else {
      App.setup = newSetup();
    }
    renderAll();
  }

  return { init: init, renderAll: renderAll };
})();
