/* ============================================================
   engine.js — 规则引擎
   职责：盘面状态、动态夜序计算、技能结算、快照撤回、结构化日志、胜负判定
   说明：引擎只读取 RoleSchema（data_tb.js / data_scripts.js / 自定义剧本），
        不写死任何剧本流程；角色查询经 BOTC.roleById（剧本感知）。
   ============================================================ */
window.BOTC = window.BOTC || {};

BOTC.Engine = (function () {
  'use strict';

  var EVIL_TEAMS = { minion: 1, demon: 1 };

  /* ---------------- 基础工具 ---------------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function roleOf(p) { return BOTC.roleById(p.trueRoleId); }

  function actingRoleOf(p) {
    // 酒鬼按"以为的角色"、疯子（Lunatic）按"以为的恶魔"参与夜序与弹窗形态
    if ((p.trueRoleId === 'drunk' || p.trueRoleId === 'lunatic') && p.displayRoleId) {
      return BOTC.roleById(p.displayRoleId);
    }
    // 哲学家：使用能力获得某镇民技能后，按该角色真实参与夜序（非信念，能力真实生效）
    if (p.trueRoleId === 'philosopher' && p.abilityUsed && p.displayRoleId) {
      var gained = BOTC.roleById(p.displayRoleId);
      if (gained) return gained;
    }
    // 呆瓜（Klutz）：以为自己是某镇民，按该角色参与夜序（信念身份，无真实效果）
    if (p.trueRoleId === 'klutz' && p.displayRoleId) {
      var belief2 = BOTC.roleById(p.displayRoleId);
      if (belief2) return belief2;
    }
    return roleOf(p);
  }

  function isEvil(p) {
    // 莽夫（Goon）：阵营已被首个选择者改变时，按变更后阵营判定
    if (p.trueRoleId === 'goon' && p.goonEvil === true) return true;
    if (p.trueRoleId === 'goon' && p.goonEvil === false) return false;
    return !!EVIL_TEAMS[(roleOf(p) || {}).team];
  }

  /* 旅行者阵营（善良/邪恶）由说书人在配板时指定 */
  function isTravelerEvil(p) { return p.isTraveler && p.travelerAlignment === 'evil'; }

  /* 规则口径的死亡：夜间"待死"与正式死亡同等参与信息、夜序、保护与胜负判定；
     但 p.alive 只在死亡结算确认、进入白天时才落地改写。 */
  function isDeadForRule(p) {
    return !p.alive || !!(p.statuses && p.statuses.diedTonight);
  }

  function alivePlayers(state) {
    return state.players.filter(function (p) { return !isDeadForRule(p); });
  }

  function aliveCount(state) { return alivePlayers(state).length; }

  /* 非旅行者存活人数（红唇女郎等官方规则不计旅行者） */
  function aliveCountNonTraveler(state) {
    return state.players.filter(function (p) { return !isDeadForRule(p) && !p.isTraveler; }).length;
  }

  function seatOf(state, seat) {
    return state.players.find(function (p) { return p.seat === seat; }) || null;
  }

  /* ---------------- 结构化日志 ----------------
     每条日志：{ t, kind, phase, night, day, text }
     kind: setup | phase | night | info | death | execute | status | end | manual
     快照撤回时日志随快照整体回滚。 */
  function log(state, text, kind) {
    var d = new Date();
    var hh = String(d.getHours()).padStart(2, '0');
    var mm = String(d.getMinutes()).padStart(2, '0');
    state.log.push({
      t: hh + ':' + mm,
      kind: kind || 'manual',
      phase: state.phase,
      night: state.nightCount,
      day: state.dayCount,
      text: text,
    });
  }

  /* 玩家展示名：默认座位名显示「N号 角色名」，自定义昵称显示「N号·昵称 角色名」 */
  function isDefaultName(p) { return /^\d+号位$/.test(p.name || ''); }
  function tag(p) {
    var r = roleOf(p);
    var rname = r ? r.name : '?';
    return isDefaultName(p) ? (p.seat + '号 ' + rname) : (p.seat + '号·' + p.name + ' ' + rname);
  }

  /* 提示标记来源依赖校验：来源角色（含酒鬼的假身份）必须实际在本局玩家列表中 */
  function sourceInPlay(state, sourceRoleId) {
    return state.players.some(function (p) {
      return p.trueRoleId === sourceRoleId ||
        (p.trueRoleId === 'drunk' && p.displayRoleId === sourceRoleId);
    });
  }

  /* 标记来源校验扩展：来源角色在场，或任意在场角色（含酒鬼假身份）的官方
     reminders 里包含同名标记 —— 例如水手造成的"醉酒"、普卡造成的"中毒"。 */
  function reminderSourceInPlay(state, sourceRoleId, reminderText) {
    if (sourceInPlay(state, sourceRoleId)) return true;
    return state.players.some(function (p) {
      var r = (p.trueRoleId === 'drunk' && p.displayRoleId)
        ? BOTC.roleById(p.displayRoleId) : roleOf(p);
      return r && r.reminders && r.reminders.indexOf(reminderText) >= 0;
    });
  }

  /* 传奇角色是否在本局启用 */
  function fabledInPlay(state, fabledId) {
    return (state.legendaries || []).indexOf(fabledId) >= 0;
  }

  /* 生成某玩家当前应展示的提示标记（Reminder Tokens），无来源角色的标记一律不生成 */
  function reminderTokens(state, p) {
    var out = [];
    if (p.isTraveler) {
      out.push({ key: 'traveler', label: p.travelerAlignment === 'evil' ? '🧳 旅行者·邪恶' : '🧳 旅行者·善良' });
    }
    if (p.statuses.poisoned && reminderSourceInPlay(state, 'poisoner', '中毒')) out.push({ key: 'poison', label: '🧪 中毒' });
    if (p.statuses.drunk) out.push({ key: 'drunk', label: '🍺 醉酒' });
    if (p.trueRoleId === 'drunk') out.push({ key: 'drunk', label: '🍺 是酒鬼' });
    if (p.statuses.protectedTonight) {
      var protectBy = p.protectBy || (sourceInPlay(state, 'monk') ? 'monk' :
        (sourceInPlay(state, 'innkeeper') ? 'innkeeper' : 'manual'));
      var protectLabel = protectBy === 'monk' ? '🛡️ 僧侣保护' :
        (protectBy === 'innkeeper' ? '🛡️ 旅店保护' : '🛡️ 手动保护');
      out.push({ key: 'protect', label: protectLabel });
    }
    if (p.isRedHerring && sourceInPlay(state, 'fortuneteller')) out.push({ key: 'rh', label: '🎏 干扰项' });
    if (p.masterSeat && sourceInPlay(state, 'butler')) out.push({ key: 'master', label: '🎩 主人' + p.masterSeat + '号' });
    /* 技能附加标记（官员3票 / 窃贼负票 / 官方reminders / 通用交互挂载） */
    (p.extraMarks || []).forEach(function (m) { out.push({ key: 'extra', label: m.label }); });
    /* 传奇角色标记（仅当对应传奇角色已加入本局） */
    (p.fabledMarks || []).forEach(function (fid) {
      if (!fabledInPlay(state, fid)) return;
      var f = BOTC.fabledById(fid);
      if (f && f.reminder) out.push({ key: 'fabled', label: f.reminder });
    });
    if (p.alive && p.statuses.diedTonight) out.push({ key: 'newdead', label: '☠ 今夜待死' });
    if (!p.alive && p.statuses.diedTonight) out.push({ key: 'newdead', label: '💀 今晚刚死' });
    if (!p.alive) out.push({ key: 'ghost', label: p.ghostVoteUsed ? '🚫 幽灵票已用' : '🗳️ 幽灵票可用' });
    if (p.notes) out.push({ key: 'notes', label: '📌 ' + p.notes });
    return out;
  }

  /* ---------------- 快照 / 撤回 ---------------- */
  // 每次【确定】前压栈；historyStack 本身不进快照
  function snapshot(state) {
    var snap = clone(state);
    snap.historyStack = [];
    state.historyStack.push(snap);
    if (state.historyStack.length > 200) state.historyStack.shift();
  }

  function undo(state) {
    var snap = state.historyStack.pop();
    if (!snap) return false;
    var keepStack = state.historyStack;
    Object.keys(state).forEach(function (k) { delete state[k]; });
    Object.assign(state, clone(snap));
    state.historyStack = keepStack;
    return true;
  }

  /* ---------------- 开局 ---------------- */
  function distribution(count) {
    var d = BOTC.DISTRIBUTIONS[count];
    return d ? { townsfolk: d[0], outsider: d[1], minion: d[2], demon: d[3] } : null;
  }

  function adjustedDistribution(count, roleIds) {
    var d = distribution(count);
    if (!d) return null;
    var ids = roleIds || [];
    var delta = 0;
    if (ids.indexOf('baron') >= 0) delta += 2;
    if (ids.indexOf('fanggu') >= 0) delta += 1;
    if (ids.indexOf('vigormortis') >= 0) delta -= 1;
    var outsiders = Math.max(0, d.outsider + delta);
    d.townsfolk += d.outsider - outsiders;
    d.outsider = outsiders;
    return d;
  }

  /* 随机分配：基于当前激活剧本的角色池；含全部开局外来者修正、信念身份与恶魔伪装。 */
  function randomAssign(count) {
    var dist = distribution(count);
    if (!dist) return null;

    var pool = BOTC.activeRoles().filter(function (r) { return r.team !== 'traveler'; });
    var byTeam = { townsfolk: [], outsider: [], minion: [], demon: [] };
    pool.forEach(function (r) { if (byTeam[r.team]) byTeam[r.team].push(r.id); });

    if (!byTeam.demon.length || byTeam.townsfolk.length < dist.townsfolk) return null;

    var demon = shuffle(byTeam.demon)[0];
    var minions = shuffle(byTeam.minion).slice(0, Math.min(dist.minion, byTeam.minion.length));
    dist = adjustedDistribution(count, minions.concat([demon]));

    var outsiderNeed = dist.outsider;
    var townsfolkNeed = dist.townsfolk;

    var outsiderPool = shuffle(byTeam.outsider);
    var outsiders = outsiderPool.slice(0, Math.min(outsiderNeed, outsiderPool.length));
    townsfolkNeed += outsiderNeed - outsiders.length; // 外来者池不足时回补镇民

    var tfPool = shuffle(byTeam.townsfolk);
    var townsfolks = tfPool.slice(0, townsfolkNeed);

    var roles = townsfolks.concat(outsiders, minions, [demon]);
    roles = shuffle(roles);

    var assignments = roles.map(function (id) {
      return { trueRoleId: id, displayRoleId: null };
    });

    // 酒鬼：指定一个"以为的镇民角色"（优先不在场，避免撞车）
    var drunkIdx = assignments.findIndex(function (a) { return a.trueRoleId === 'drunk'; });
    if (drunkIdx >= 0) {
      var inPlay = assignments.map(function (a) { return a.trueRoleId; });
      var notInPlayTF = tfPool.filter(function (id) { return inPlay.indexOf(id) < 0; });
      var beliefPool = notInPlayTF.length ? notInPlayTF : tfPool;
      assignments[drunkIdx].displayRoleId = beliefPool[Math.floor(Math.random() * beliefPool.length)];
    }

    // 恶魔伪装：3 个不在场的善良角色
    var inPlayIds = assignments.map(function (a) { return a.trueRoleId; });
    var goodNotInPlay = pool.filter(function (r) {
      return (r.team === 'townsfolk' || r.team === 'outsider') && inPlayIds.indexOf(r.id) < 0;
    }).map(function (r) { return r.id; });
    var bluffs = shuffle(goodNotInPlay).slice(0, 3);

    // 占卜师干扰项：随机一名善良玩家（非占卜师本人）
    var redHerringSeat = null;
    var ftIdx = assignments.findIndex(function (a) { return a.trueRoleId === 'fortuneteller'; });
    if (ftIdx >= 0) {
      var candidates = assignments
        .map(function (a, i) { return { a: a, i: i }; })
        .filter(function (x) {
          var r = BOTC.roleById(x.a.trueRoleId);
          return r && !EVIL_TEAMS[r.team] && x.i !== ftIdx;
        });
      if (candidates.length) {
        redHerringSeat = candidates[Math.floor(Math.random() * candidates.length)].i + 1;
      }
    }

    return { assignments: assignments, bluffs: bluffs, redHerringSeat: redHerringSeat };
  }

  function newGame(cfg) {
    // cfg: { script, names:[], assignments:[{trueRoleId,displayRoleId}], bluffs:[],
    //        redHerringSeat, legendaries:[], travelers:[{roleId,alignment,name}] }
    var base = cfg.assignments.length;
    var state = {
      version: 2,
      script: cfg.script || BOTC.ACTIVE_SCRIPT_ID || 'tb',
      phase: 'day',          // 开局先处于"白天待命"，点击进入首夜
      dayCount: 0,
      nightCount: 0,         // 第 1 夜 = 首夜
      gameOver: null,        // null | 'good' | 'evil'
      players: cfg.assignments.map(function (a, i) {
        return {
          seat: i + 1,
          name: (cfg.names[i] || '').trim() || (i + 1) + '号位',
          trueRoleId: a.trueRoleId,
          displayRoleId: a.displayRoleId || null,
          isTraveler: false,
          travelerAlignment: null,
          alive: true,
          ghostVoteUsed: false,
          statuses: { poisoned: false, drunk: false, protectedTonight: false, diedTonight: false, diedToday: false },
          isRedHerring: (i + 1) === cfg.redHerringSeat,
          masterSeat: null,
          extraMarks: [],
          fabledMarks: [],
          notes: '',
          deathCause: null,
        };
      }),
      bluffs: (cfg.bluffs || []).slice(0, 3),
      legendaries: (cfg.legendaries || []).slice(),   // 传奇角色（Fabled）id 列表
      executedToday: null,
      dayDeathCount: 0,          // 今日白天死亡人数（僵怖夜动条件）
      nominations: [],           // 今日提名记录 [{nominator, nominated}]
      nightDone: [],
      nightWoken: [],          // 今晚实际被唤醒的座位（侍女/数学家统计口径）
      dayRecords: null,        // 白天专项记录 {day, gossipText, gossipVerdict, demonVoted, minionNominated, execAttempt}
      jugglerGuesses: [],      // 杂耍艺人猜测 [{seat, roleId}]
      outsiderDeathMark: null, // 外来者死亡标记（教父夜动条件）{seat, consumed}
      log: [],
      historyStack: [],
    };
    /* 旅行者：追加在基础座位之后，不占阵营配比 */
    (cfg.travelers || []).forEach(function (t, i) {
      var r = BOTC.roleById(t.roleId);
      state.players.push({
        seat: base + i + 1,
        name: (t.name || '').trim() || (base + i + 1) + '号位',
        trueRoleId: t.roleId,
        displayRoleId: null,
        isTraveler: true,
        travelerAlignment: t.alignment === 'evil' ? 'evil' : 'good',
        alive: true,
        ghostVoteUsed: false,
        statuses: { poisoned: false, drunk: false, protectedTonight: false, diedTonight: false },
        isRedHerring: false,
        masterSeat: null,
        extraMarks: [],
        fabledMarks: [],
        notes: '',
        deathCause: null,
      });
      if (r) log(state, '旅行者加入：' + (base + i + 1) + '号「' + r.name + '」（' +
        (t.alignment === 'evil' ? '邪恶' : '善良') + '阵营）。', 'setup');
    });
    var scriptMeta = (BOTC.scriptById(state.script) || {}).meta || {};
    log(state, '开局：剧本《' + (scriptMeta.name || state.script) + '》，' +
      state.players.length + ' 名玩家入座' +
      ((cfg.travelers && cfg.travelers.length) ? '（含 ' + cfg.travelers.length + ' 名旅行者）' : '') + '。', 'setup');
    if (cfg.redHerringSeat) log(state, '占卜师干扰项已指定（仅说书人可见）。', 'setup');
    if (state.legendaries.length) {
      log(state, '传奇角色启用：' + state.legendaries.map(function (fid) {
        var f = BOTC.fabledById(fid); return f ? f.name : fid;
      }).join('、') + '。', 'setup');
    }
    return state;
  }

  /* ---------------- 夜晚流程 ---------------- */
  function nightType(state) { return state.nightCount === 1 ? 'first' : 'other'; }

  function startNight(state) {
    state.nightCount += 1;
    state.phase = 'night';
    state.nightDone = [];
    var sobered = [];
    /* 侍臣（Courtier）醉酒计时：跨夜递减，未到期则醉酒保留 */
    var courtierKeep = {};
    state.players.forEach(function (p) {
      var cm = (p.extraMarks || []).filter(function (m) { return m.key === 'courtier'; })[0];
      if (!cm) return;
      cm.nights = (cm.nights || 1) - 1;
      if (cm.nights <= 0) {
        p.extraMarks = (p.extraMarks || []).filter(function (m) { return m.key !== 'courtier'; });
        log(state, tag(p) + ' 的侍臣醉酒到期解除。', 'status');
      } else {
        cm.label = '侍臣醉酒·剩 ' + cm.nights + ' 夜';
        courtierKeep[p.seat] = true;
      }
    });
    /* 吟游诗人：处决日 → 当夜 → 明天白天持续，明天入夜（黄昏）才解除。
       旧存档没有到期天时宽限一个完整昼夜，避免载入后当夜误清。 */
    var minstrelKeep = {};
    state.players.forEach(function (p) {
      var mm = (p.extraMarks || []).filter(function (m) { return m.key === 'minstrelbrew'; })[0];
      if (!mm) return;
      if (p.minstrelUntil == null) p.minstrelUntil = state.dayCount + 1;
      if (state.dayCount >= p.minstrelUntil) {
        p.extraMarks = (p.extraMarks || []).filter(function (m) { return m.key !== 'minstrelbrew'; });
        p.minstrelUntil = null;
        log(state, tag(p) + ' 的吟游诗人醉酒持续到明天黄昏，现已到期。', 'status');
      } else {
        minstrelKeep[p.seat] = true;
      }
    });
    state.players.forEach(function (p) {
      p.statuses.protectedTonight = false;
      p.protectBy = null;
      p.statuses.diedTonight = false;
      /* 黄昏到来：普通"醉酒至黄昏"解除；侍臣与吟游诗人按各自到期日保留；
         心上人/哲学家造成的"从此醉酒"为永久醉酒，不随黄昏解除 */
      var permDrunk = (p.extraMarks || []).some(function (m) {
        return m.key === 'sweetheart' || m.key === 'phil-drunk';
      });
      if (p.statuses.drunk && !courtierKeep[p.seat] && !minstrelKeep[p.seat] && !permDrunk) {
        p.statuses.drunk = false;
        sobered.push(tag(p));
      }
      /* 莽夫：每夜重置"今晚已被选择"，可再次被触发转化 */
      p.goonChosen = false;
      /* 当夜附加标记随新夜晚清空；吟游诗人标记由上面的到期逻辑独立管理 */
      p.extraMarks = (p.extraMarks || []).filter(function (m) {
        return m.key !== 'bureaucrat' && m.key !== 'thief' && m.key !== 'devilsadvocate' &&
          m.key !== 'exorcist' && m.key !== 'inndrunk' && m.key !== 'goondrunk';
      });
    });
    if (sobered.length) log(state, '黄昏到来：' + sobered.join('、') + ' 的醉酒状态解除。', 'phase');
    // 投毒者不在场或已死亡：仅清除"投毒者"来源的中毒（其他来源互不影响）
    var poisonerAlive = state.players.some(function (p) { return !isDeadForRule(p) && p.trueRoleId === 'poisoner'; });
    if (!poisonerAlive) clearPoisonBy(state, 'poisoner');
    /* 今晚实际被唤醒名单（侍女/数学家统计口径）：随夜重置，由确认流程逐个记录 */
    state.nightWoken = [];
    state.nightFloor = -1;
    state.nightSuppressed = {};
    if (BOTC.Rules) BOTC.Rules.reconcile(state);
    log(state, '进入第 ' + state.nightCount + ' 夜' + (nightType(state) === 'first' ? '（首夜）' : '') + '。', 'phase');
  }

  function startDay(state) {
    state.phase = 'day';
    state.dayCount += 1;
    state.executedToday = null;
    state.dayDeathCount = 0;      // 僵怖：今日白天是否有玩家死亡
    state.nominations = [];       // 提名记录 [{nominator, nominated}]（贞洁者/女巫/公告员联动）
    state.nightDone = [];
    state.players.forEach(function (p) {
      p.statuses.diedTonight = false;
      /* 僧侣/旅店老板的"今晚免死"只到入白天；魔鬼代言人的处决保护由独立标记保留 */
      p.statuses.protectedTonight = false;
      p.protectBy = null;
      /* 新白天开始：清除前一天的"死于今日"标记（只统计今天白天的死亡） */
      p.statuses.diedToday = false;
      p.extraMarks = (p.extraMarks || []).filter(function (m) { return m.key !== 'diedtoday'; });
    });
    /* 白天专项记录（造谣者宣言 / 恶魔投票 / 爪牙提名）按天重置 */
    state.dayRecords = {
      day: state.dayCount,
      gossipText: '', gossipVerdict: 'pending',
      demonVoted: null, minionNominated: null,
    };
    log(state, '进入第 ' + state.dayCount + ' 天。', 'phase');
  }

  // —— 动态夜序：每次根据当前盘面完整重算 ——
  function buildNightQueue(state) {
    var type = nightType(state);
    var steps = [];

    // 首夜固定流程节点（官方：5-6 人小局无爪牙互认，恶魔也不获得爪牙信息与伪装）
    if (type === 'first' && state.players.length >= 7) {
      var minionsAlive = state.players.filter(function (p) {
        var r = roleOf(p); return !isDeadForRule(p) && r && r.team === 'minion';
      });
      if (minionsAlive.length) {
        steps.push(clone(BOTC.FIXED_FIRST_NIGHT.MINION_INFO));
      }
      steps.push(clone(BOTC.FIXED_FIRST_NIGHT.DEMON_INFO));
    }

    var impDead = state.players.some(function (p) { return isDeadForRule(p) && p.trueRoleId === 'imp'; });

    state.players.forEach(function (p) {
      var acting = actingRoleOf(p);          // 酒鬼按以为的角色
      var trueRole = roleOf(p);
      if (!acting) return;

      var isDrunkBelief = (p.trueRoleId === 'drunk' || p.trueRoleId === 'lunatic' ||
        (p.trueRoleId === 'klutz' && !!p.displayRoleId));

      /* 限次与日期门控：已耗尽的裁缝不再唤醒；杂耍师仅在首个白天后的夜晚结算。 */
      if (acting.id === 'seamstress' && (p.seamstressUsed || (p.trueRoleId === 'seamstress' && p.abilityUsed))) return;
      if (acting.id === 'juggler' && type === 'other' && state.dayCount !== 1) return;
      if ((p.trueRoleId === 'sweetheart' || p.trueRoleId === 'barber') && !p.statuses.diedTonight) return;

      // —— 条件型：贤者（被恶魔杀死的当晚才唤醒）——
      if (p.trueRoleId === 'sage') {
        if (type === 'other' && p.statuses.diedTonight &&
            (p.killedByDemonSeat != null || /恶魔|普卡|僵怖|沙巴洛斯|珀|方古|诺-达鲺|涡流|亡骨魔/.test(p.deathCause || ''))) {
          steps.push({
            key: 'role:' + p.seat + ':sage', kind: 'role',
            roleId: 'sage', seat: p.seat, deadWake: true,
          });
        }
        return; // 贤者平时不进入常夜队列
      }

      // —— 条件型：守鸦人（今晚刚死才唤醒）——
      if (trueRole && trueRole.conditional === 'ravenkeeper') {
        if (type === 'other' && p.statuses.diedTonight) {
          steps.push({
            key: 'role:' + p.seat + ':ravenkeeper', kind: 'role',
            roleId: 'ravenkeeper', seat: p.seat, deadWake: true,
          });
        }
        return; // 守鸦人平时不进入常夜队列
      }

      // —— 驱魔人封魔：今晚恶魔无法行动 ——
      if (state.exorcistBlockNight === state.nightCount && trueRole && trueRole.team === 'demon') return;

      // —— 条件型：红唇女郎（恶魔死亡且她存活、存活≥5（不计旅行者）且尚未转变）——
      if (trueRole && trueRole.conditional === 'scarletwoman') {
        if (type === 'other' && impDead && !isDeadForRule(p) && p.trueRoleId === 'scarletwoman' &&
            aliveCountNonTraveler(state) >= 5) {
          steps.push({
            key: 'role:' + p.seat + ':scarletwoman', kind: 'role',
            roleId: 'scarletwoman', seat: p.seat,
          });
        }
        return;
      }

      // —— 条件型：送葬者（官方：仅当今天白天有玩家死于处决才唤醒）——
      if (p.trueRoleId === 'undertaker' && type === 'other') {
        if (state.executedToday != null && (p.alive || p.statuses.diedTonight)) {
          steps.push({
            key: 'role:' + p.seat + ':undertaker', kind: 'role',
            roleId: 'undertaker', seat: p.seat, order: 56,
          });
        }
        return;
      }

      // —— 条件型：教父（首夜得知在场外来者；今天白天有外来者死亡且尚未结算的夜行动）——
      if (p.trueRoleId === 'godfather') {
        if (type === 'first') {
          if (p.alive) {
            steps.push({
              key: 'role:' + p.seat + ':godfather', kind: 'role',
              roleId: 'godfather', seat: p.seat, order: 21,
            });
          }
          return;
        }
        if (p.alive && state.outsiderDeathMark && !state.outsiderDeathMark.consumed &&
            state.outsiderDeathMark.day === state.dayCount) {
          steps.push({
            key: 'role:' + p.seat + ':godfather', kind: 'role',
            roleId: 'godfather', seat: p.seat, order: 38,
          });
        }
        return;
      }

      var order = acting.nightOrder ? acting.nightOrder[type] : null;
      /* 疯子：以为的恶魔首夜不行动时，按疯子自身的官方夜序排入（首夜展示爪牙与伪装） */
      if (order == null && p.trueRoleId === 'lunatic' && trueRole && trueRole.nightOrder) {
        order = trueRole.nightOrder[type];
      }
      if (order == null || acting.wake === 'none') return;

      // 存活者正常排入；今晚待死者保留灰色跳过卡。亡骨魔傀儡即使早已死亡，
      // 只要亡骨魔仍存活且清醒健康就继续唤醒（傀儡自身醉毒时照常唤醒但能力失效）。
      if (!p.alive && !p.statuses.diedTonight) {
        var puppetActs = BOTC.Rules && BOTC.Rules.vigorPuppetActs(state, p);
        if (!puppetActs) return;
      }

      steps.push({
        key: 'role:' + p.seat + ':' + acting.id,
        kind: 'role',
        roleId: acting.id,
        seat: p.seat,
        isDrunkBelief: isDrunkBelief,
        order: order,
      });
    });

    // 排序：固定节点在前，其余按官方夜序权重升序
    var fixed = steps.filter(function (s) { return s.kind !== 'role'; });
    var normal = steps.filter(function (s) { return s.kind === 'role'; });
    normal.sort(function (a, b) {
      var ra = BOTC.roleById(a.roleId), rb = BOTC.roleById(b.roleId);
      var oa = (ra && ra.nightOrder && ra.nightOrder[type] != null) ? ra.nightOrder[type] : a.order || 99;
      var ob = (rb && rb.nightOrder && rb.nightOrder[type] != null) ? rb.nightOrder[type] : b.order || 99;
      return oa - ob;
    });
    return fixed.concat(normal);
  }

  // 剩余待执行步骤：剔除已完成、被转换规则明确跳过，以及夜序已经经过的节点。
  function pendingSteps(state) {
    var done = {};
    state.nightDone.forEach(function (k) { done[k] = 1; });
    var suppressed = state.nightSuppressed || {};
    var floor = state.nightFloor == null ? -1 : state.nightFloor;
    return buildNightQueue(state).filter(function (s) {
      if (done[s.key] || suppressed[s.key]) return false;
      if (s.kind === 'role' && s.order != null && s.order < floor) return false;
      return true;
    });
  }

  function currentStep(state) {
    var p = pendingSteps(state);
    return p.length ? p[0] : null;
  }

  function completeStep(state, key) {
    if (state.nightDone.indexOf(key) < 0) state.nightDone.push(key);
    var parts = String(key).split(':');
    if (parts[0] === 'role') {
      var r = BOTC.roleById(parts.slice(2).join(':'));
      var order = r && r.nightOrder ? r.nightOrder[nightType(state)] : null;
      if (order != null) state.nightFloor = Math.max(state.nightFloor == null ? -1 : state.nightFloor, order);
    }
  }

  function nightProgress(state) {
    var total = state.nightDone.length + pendingSteps(state).length;
    return { done: state.nightDone.length, total: total };
  }

  /* 当前夜晚阶段某角色的官方说书人提示词 */
  function officialReminder(state, role) {
    if (!role) return '';
    return nightType(state) === 'first'
      ? (role.firstNightReminder || '')
      : (role.otherNightReminder || '');
  }

  /* ---------------- 异常检测（高危横幅） ---------------- */
  function anomalies(state, seat) {
    var p = seatOf(state, seat);
    if (!p) return [];
    var out = [];
    if (p.statuses.poisoned) out.push('该玩家正处于【中毒】状态，其信息类能力可能出错');
    if (p.statuses.drunk) out.push('该玩家正处于【醉酒】状态，其信息类能力可能出错');
    if (p.statuses.protectedTonight) out.push('该玩家今晚受【' +
      (p.protectBy === 'innkeeper' ? '旅店老板' : (p.protectBy === 'manual' ? '手动' : '僧侣')) + '保护】');
    if (p.statuses.diedTonight) out.push(p.alive ? '该玩家【今夜待死，入白天统一结算】' : '该玩家【已于今晚死亡】');
    if (p.trueRoleId === 'drunk') out.push('该玩家是【酒鬼】，其"以为的能力"不产生真实效果，请自由编造反馈');
    if (p.trueRoleId === 'recluse') out.push('该玩家是【陌客】，信息判定中可能被当作邪恶/爪牙/恶魔');
    if (p.trueRoleId === 'spy') out.push('该玩家是【间谍】，信息判定中可能被当作善良阵营');
    if (p.trueRoleId === 'sailor') out.push('该玩家是【水手】：他不会死亡');
    if (p.trueRoleId === 'beggar') out.push('该玩家是【乞丐】：不会中毒和醉酒，只能使用投票标记投票');
    if (p.isTraveler) out.push('该玩家是【旅行者】（' + (p.travelerAlignment === 'evil' ? '邪恶' : '善良') + '阵营），可被流放而不影响胜负判定');
    return out;
  }

  /* ---------------- 技能结算 ---------------- */
  /* 中毒来源追踪（poisonBy）：投毒者之毒只持续"当晚+明天白天"且投毒者死亡即失效；
     普卡/诺-达鲺/亡骨魔/舞蛇人的毒各自独立管理，绝不能被投毒者的清理逻辑误伤 */
  function setPoison(state, seat, source) {
    var t = seatOf(state, seat);
    if (!t) return;
    source = source || 'manual';
    t.poisonSources = t.poisonSources || {};
    if (!Object.keys(t.poisonSources).length && t.statuses.poisoned && t.poisonBy) {
      t.poisonSources[t.poisonBy] = true;
    }
    t.poisonSources[source] = true;
    t.statuses.poisoned = true;
    t.poisonBy = source;
  }
  function clearPoisonBy(state, source) {
    state.players.forEach(function (p) {
      p.poisonSources = p.poisonSources || {};
      if (!Object.keys(p.poisonSources).length && p.statuses.poisoned) {
        p.poisonSources[p.poisonBy || 'poisoner'] = true;
      }
      Object.keys(p.poisonSources).forEach(function (key) {
        if (key === source || key.indexOf(source + ':') === 0) delete p.poisonSources[key];
      });
      var remaining = Object.keys(p.poisonSources);
      p.statuses.poisoned = remaining.length > 0;
      p.poisonBy = remaining.length ? remaining[remaining.length - 1] : null;
    });
  }
  function applyPoison(state, seat, sourceSeat) {
    /* 每名投毒者独立换目标；毒源可叠加，不因其他来源清醒而误解除。 */
    var source = sourceSeat == null ? 'poisoner' : 'poisoner:' + sourceSeat;
    clearPoisonBy(state, source);
    var t = seatOf(state, seat);
    if (t) {
      setPoison(state, seat, source);
      log(state, '投毒者选择了 ' + tag(t) + '：今晚及明天白天中毒。', 'night');
    }
  }

  /* 死亡副作用：持续型能力随来源角色死亡而失效（官方规则）
     - 投毒者死亡：其中毒立即失效
     - 普卡死亡：其毒失效（不再毒发）
     - 诺-达鲺死亡：其邻居之毒失效
     - 亡骨魔死亡：其傀儡之毒失效（傀儡保留能力在夜序处另行校验；
       官方相克：被亡骨魔杀死的主谋即使亡骨魔死亡也保留能力，见 mastermindBlocksWin） */
  function deathSideEffects(state, t) {
    if (!t) return;
    if (t.trueRoleId === 'poisoner') {
      clearPoisonBy(state, 'poisoner');
      log(state, '投毒者死亡：其造成的中毒全部失效。', 'status');
    }
    if (t.trueRoleId === 'pukka') {
      clearPoisonBy(state, 'pukka');
      log(state, '普卡死亡：其造成的中毒失效（不再毒发）。', 'status');
    }
    if (t.trueRoleId === 'nodashii') {
      clearPoisonBy(state, 'nodashii');
      log(state, '诺-达鲺死亡：其造成的中毒全部失效。', 'status');
    }
    if (t.trueRoleId === 'vigormortis') {
      clearPoisonBy(state, 'vigor');
      log(state, '亡骨魔死亡：其傀儡之毒失效，被杀爪牙不再保留能力（主谋除外）。', 'status');
    }
  }

  function applyProtect(state, seat) {
    state.players.forEach(function (p) { p.statuses.protectedTonight = false; p.protectBy = null; });
    var t = seatOf(state, seat);
    if (t) {
      t.statuses.protectedTonight = true;
      t.protectBy = 'monk';
      log(state, '僧侣守护了 ' + tag(t) + '。', 'night');
    }
  }

  function applyButlerMaster(state, butlerSeat, masterSeat) {
    var b = seatOf(state, butlerSeat), m = seatOf(state, masterSeat);
    if (b && m) {
      b.masterSeat = masterSeat;
      log(state, '管家选择了 ' + tag(m) + ' 作为主人。', 'night');
    }
  }

  /* 水手：选择自己或目标醉酒（直至下个黄昏） */
  function applySailorDrunk(state, sailorSeat, targetSeat, who) {
    var sailor = seatOf(state, sailorSeat);
    var target = seatOf(state, targetSeat);
    if (!sailor || !target) return;
    var drunkOne = (who === 'self') ? sailor : target;
    drunkOne.statuses.drunk = true;
    log(state, '水手选择了 ' + tag(target) + '：' +
      (who === 'self' ? '水手自己' : tag(drunkOne)) + ' 醉酒直至下个黄昏。', 'night');
  }

  /* 官员 / 窃贼：给目标挂载当夜附加标记（3票 / 负票），旧标记自动替换 */
  function applyVoteMark(state, fromRoleId, targetSeat) {
    var t = seatOf(state, targetSeat);
    if (!t) return;
    var label = fromRoleId === 'bureaucrat' ? '🏛️ 3票' : '🥷 负票';
    var who = fromRoleId === 'bureaucrat' ? '官员' : '窃贼';
    t.extraMarks = (t.extraMarks || []).filter(function (m) { return m.key !== fromRoleId; });
    t.extraMarks.push({ key: fromRoleId, label: label });
    log(state, who + '选择了 ' + tag(t) + '：明天白天其投票' +
      (fromRoleId === 'bureaucrat' ? '算作三票' : '算作负数') + '。', 'night');
  }

  /* 通用交互（generic）：给目标挂载/清除状态、官方 reminders 与自定义标记 */
  function applyGenericEffects(state, effects) {
    // effects: [{ seat, marks:{poisoned,drunk,protectedTonight,kill,revive}, reminders:[], note }]
    (effects || []).forEach(function (ef) {
      var t = seatOf(state, ef.seat);
      if (!t) return;
      var m = ef.marks || {};
      var changes = [];
      if (m.poisoned != null) {
        if (m.poisoned) setPoison(state, t.seat, 'manual');
        else { t.poisonSources = {}; t.statuses.poisoned = false; t.poisonBy = null; }
        changes.push('中毒' + (m.poisoned ? '✔' : '✘'));
      }
      if (m.drunk != null) { t.statuses.drunk = !!m.drunk; changes.push('醉酒' + (m.drunk ? '✔' : '✘')); }
      if (m.protectedTonight != null) {
        t.statuses.protectedTonight = !!m.protectedTonight;
        t.protectBy = m.protectedTonight ? 'manual' : null;
        changes.push('保护' + (m.protectedTonight ? '✔' : '✘'));
      }
      if (m.kill && !isDeadForRule(t)) {
        killPlayer(state, t.seat, ef.cause || '夜间技能');
        changes.push(state.phase === 'night' ? '今夜待死' : '死亡');
      }
      if (m.revive && isDeadForRule(t)) { revivePlayer(state, t.seat); changes.push('复活/取消待死'); }
      (ef.reminders || []).forEach(function (tok) {
        t.extraMarks = t.extraMarks || [];
        t.extraMarks.push({ key: 'rem' + Date.now() + Math.floor(Math.random() * 1000), label: tok });
        changes.push('标记「' + tok + '」');
      });
      if (ef.note) {
        t.extraMarks = t.extraMarks || [];
        t.extraMarks.push({ key: 'note' + Date.now(), label: '🏷️ ' + ef.note });
        changes.push('标记「' + ef.note + '」');
      }
      if (changes.length) log(state, tag(t) + '：' + changes.join('，') + '。', 'status');
    });
  }

  /* "死于今日"标记：白天死亡的玩家挂载（含僵怖假死），新白天开始时清除 */
  function markDiedToday(state, t) {
    t.statuses.diedToday = true;
    t.extraMarks = (t.extraMarks || []).filter(function (m) { return m.key !== 'diedtoday'; });
    t.extraMarks.push({ key: 'diedtoday', label: '💀 死于今日' });
  }
  function anyDiedToday(state) {
    return state.players.some(function (p) { return p.statuses && p.statuses.diedToday; });
  }

  function killPlayer(state, seat, cause) {
    var t = seatOf(state, seat);
    if (!t || isDeadForRule(t)) return;
    var pending = state.phase === 'night';
    /* 夜间只挂"待死"：规则判定立即视为死亡，但视觉生死与幽灵票在入白天确认后才落地 */
    if (pending) t.statuses.diedTonight = true;
    else t.alive = false;
    t.deathCause = cause || '未知原因';
    t.deathCount = (t.deathCount || 0) + 1; // 弄臣"首次死亡不死"等判定用
    if (state.phase === 'day') {
      state.dayDeathCount = (state.dayDeathCount || 0) + 1; // 僵怖夜动条件（计数兼容）
      markDiedToday(state, t);                            // 僵怖夜动条件（官方标记）
    }
    var tr = roleOf(t);
    /* 教父：官方仅"外来者在【白天】死亡"才触发当夜报复；记录死亡所在天，跨天自动失效 */
    if (tr && tr.team === 'outsider' && state.phase === 'day') {
      state.outsiderDeathMark = { seat: seat, day: state.dayCount, consumed: false };
    }
    deathSideEffects(state, t);
    if (pending) {
      state.nightEvents = state.nightEvents || [];
      state.nightEvents.push({ type: 'death', night: state.nightCount, seat: seat, cause: cause || '夜间死亡' });
    }
    log(state, tag(t) + (pending ? ' 今夜待死（' : ' 死亡（') + (cause || '未知原因') + '）' +
      (pending ? '，将在进入白天时统一结算。' : '。'), 'death');
    if (BOTC.Rules) BOTC.Rules.reconcile(state);
  }

  /* 死亡结算弹窗确认后调用：统一把今夜待死者落地为正式死亡 */
  function settleNightDeaths(state) {
    var settled = [];
    state.players.forEach(function (p) {
      if (p.alive && p.statuses.diedTonight) {
        p.alive = false;
        settled.push(p);
      }
    });
    settled.forEach(function (p) {
      log(state, '入白天死亡落地：' + tag(p) + '（' + (p.deathCause || '夜间死亡') + '）。', 'death');
    });
    return settled;
  }

  function revivePlayer(state, seat) {
    var t = seatOf(state, seat);
    if (!t || !isDeadForRule(t)) return;
    var cancelPending = t.alive && t.statuses.diedTonight;
    t.alive = true;
    t.statuses.diedTonight = false;
    t.deathCause = null;
    if (state.phase === 'night') {
      state.nightEvents = state.nightEvents || [];
      state.nightEvents.push({ type: 'revive', night: state.nightCount, seat: seat });
    }
    log(state, tag(t) + (cancelPending ? ' 的今夜待死状态已取消。' : ' 被说书人手动复活。'), 'status');
    if (BOTC.Rules) BOTC.Rules.reconcile(state);
  }

  function execute(state, seat) {
    var t = seatOf(state, seat);
    if (!t) return null;
    t.alive = false;
    t.deathCause = '白天处决';
    t.deathCount = (t.deathCount || 0) + 1; // 弄臣首次死亡（含处决）判定用
    if (state.phase === 'day') {
      state.dayDeathCount = (state.dayDeathCount || 0) + 1; // 僵怖夜动条件（计数兼容）
      markDiedToday(state, t);                            // 僵怖夜动条件（官方标记）
    }
    state.executedToday = seat;
    var r = roleOf(t);
    if (r && r.team === 'outsider' && state.phase === 'day') {
      state.outsiderDeathMark = { seat: seat, day: state.dayCount, consumed: false }; // 教父夜动条件
    }
    deathSideEffects(state, t);
    log(state, '白天处决：' + tag(t) + ' 被处决。', 'execute');
    if (BOTC.Rules) BOTC.Rules.reconcile(state);
    return r && r.id === 'saint' ? 'saint' : null;
  }

  // 小恶魔攻击前的自动检测
  function impWarnings(state, targetSeat) {
    var t = seatOf(state, targetSeat);
    if (!t) return [];
    var w = [];
    if (isDeadForRule(t)) w.push(t.alive ? '目标今夜已待死，本次攻击不会重复结算' : '目标已死亡，本次攻击将无实际效果');
    if (t.statuses.protectedTonight) w.push('目标今晚受【' +
      (t.protectBy === 'innkeeper' ? '旅店老板' : (t.protectBy === 'manual' ? '手动' : '僧侣')) + '】保护，通常不会死亡');
    if (t.trueRoleId === 'soldier') w.push('目标是【士兵】，恶魔的能力无法杀死他');
    if (t.trueRoleId === 'sailor') w.push('目标是【水手】，他不会死亡');
    if (t.trueRoleId === 'mayor') w.push('目标是【镇长】，若他在夜间死亡，可能由他人代死（可改选代替者）');
    if (t.trueRoleId === 'imp') w.push('小恶魔选择了【自杀】：一名爪牙将成为新的小恶魔');
    if (t.statuses.poisoned) w.push('目标当前处于中毒状态');
    return w;
  }

  function aliveMinions(state) {
    return state.players.filter(function (p) {
      var r = roleOf(p); return !isDeadForRule(p) && r && r.team === 'minion';
    });
  }

  // 红唇女郎 / 爪牙转变为小恶魔
  function convertToImp(state, seat) {
    var t = seatOf(state, seat);
    if (!t) return;
    var oldName = (roleOf(t) || {}).name || '?';
    t.trueRoleId = 'imp';
    t.displayRoleId = null;
    t.statuses.poisoned = false;
    t.poisonSources = {};
    t.poisonBy = null;
    log(state, oldName + '（' + t.seat + '号）转变为新的小恶魔。', 'night');
  }

  // 占卜师判定：包含恶魔或干扰项
  function fortuneTellerResult(state, seats) {
    return seats.some(function (s) {
      var p = seatOf(state, s);
      if (!p) return false;
      var r = roleOf(p);
      return (r && r.team === 'demon') || p.isRedHerring;
    });
  }

  /* ---------------- 信息参考值 ---------------- */
  function neighborsAlive(state, seat) {
    var n = state.players.length;
    var idx = seat - 1;
    var left = null, right = null;
    for (var i = 1; i < n; i++) {
      var l = state.players[(idx - i + n) % n];
      if (!isDeadForRule(l)) { left = l; break; }
    }
    for (var j = 1; j < n; j++) {
      var r = state.players[(idx + j) % n];
      if (!isDeadForRule(r)) { right = r; break; }
    }
    var out = [];
    if (left) out.push(left);
    if (right && right !== left) out.push(right);
    return out;
  }

  function computeChef(state) {
    var n = state.players.length;
    var pairs = 0;
    for (var i = 0; i < n; i++) {
      var a = state.players[i], b = state.players[(i + 1) % n];
      if (isEvil(a) && isEvil(b)) pairs++;
    }
    return pairs;
  }

  function computeEmpath(state, seat) {
    var ns = neighborsAlive(state, seat);
    var count = 0;
    ns.forEach(function (p) { if (isEvil(p)) count++; });
    return { count: count, neighbors: ns };
  }

  function pickRandom(arr) {
    return arr.length ? arr[Math.floor(Math.random() * arr.length)] : null;
  }

  // 生成信息型技能的"真实参考值"（基于当前真实盘面）
  function referenceInfo(state, step) {
    var roleId = step.roleId;
    var players = state.players;
    var name = tag;

    function twoPlayerInfo(teamFilter, emptyText) {
      // 规则修复：技能发动者本人绝不能进入参考值（既不能是持有者也不能是陪绑）
      var inPlay = players.filter(function (p) {
        var r = roleOf(p); return r && teamFilter(r) && p.seat !== step.seat;
      });
      if (!inPlay.length) return emptyText;
      var holder = pickRandom(inPlay);
      var others = players.filter(function (p) { return p.seat !== holder.seat && p.seat !== step.seat; });
      var decoy = pickRandom(others);
      if (!decoy) return name(holder) + ' 是「' + roleOf(holder).name + '」';
      var pair = Math.random() < 0.5 ? [holder, decoy] : [decoy, holder];
      return name(pair[0]) + ' 或 ' + name(pair[1]) + ' 之中，有一人是「' + roleOf(holder).name + '」';
    }

    switch (roleId) {
      case 'washerwoman':
        return '【洗衣妇 · 真实参考】' + twoPlayerInfo(
          function (r) { return r.team === 'townsfolk'; },
          '场上没有可指的镇民（异常情况，请自由编造）');
      case 'librarian':
        return '【图书管理员 · 真实参考】' + twoPlayerInfo(
          function (r) { return r.team === 'outsider'; },
          '本局没有外来者：向玩家展示 "0"');
      case 'investigator':
        return '【调查员 · 真实参考】' + twoPlayerInfo(
          function (r) { return r.team === 'minion'; },
          '场上没有爪牙（异常情况，请自由编造）');
      case 'chef':
        return '【厨师 · 真实参考】邪恶玩家相邻对数 = ' + computeChef(state) + ' 对';
      case 'empath': {
        var r = computeEmpath(state, step.seat);
        var nsText = r.neighbors.map(name).join(' 与 ') || '无存活邻居';
        return '【共情者 · 真实参考】存活邻居（' + nsText + '）中邪恶人数 = ' + r.count +
          '\n（注意：陌客/间谍可能造成误判，按说书人裁定给数）';
      }
      case 'undertaker':
        if (state.executedToday == null) return '【送葬者】今天白天无人被处决，今晚无信息（展示空白/摇头）';
        var ex = seatOf(state, state.executedToday);
        var er = ex ? roleOf(ex) : null;
        return '【送葬者 · 真实参考】今天被处决的 ' + (ex ? name(ex) : '?') + ' 的角色是「' + (er ? er.name : '未知') + '」';
      case 'spy': {
        var lines = players.map(function (p) {
          var pr = roleOf(p);
          return name(p) + ' — ' + (pr ? pr.name : '?') + (!isDeadForRule(p) ? '' : (p.alive ? '（今夜待死）' : '（已死）'));
        });
        return '【间谍 · 魔典全览】\n' + lines.join('\n');
      }
      case 'scarletwoman':
        return '【红唇女郎】恶魔已死亡且你存活：你已成为新的小恶魔。点击下方确认后自动完成转变。';
      default:
        return '【' + ((BOTC.roleById(roleId) || {}).name || roleId) + '】请按官方规则给予信息。';
    }
  }

  // 守鸦人：查看目标真实角色
  function ravenkeeperReveal(state, targetSeat) {
    var t = seatOf(state, targetSeat);
    if (!t) return '目标不存在';
    var r = roleOf(t);
    return tag(t) + ' 的真实角色是「' + (r ? r.name : '未知') + '」';
  }

  // 洗衣妇/图书管理员/调查员：结构化"真实推荐"（绝不包含技能发动者本人）
  // 返回 { seats:[holderSeat, decoySeat], roleId, zero }
  function recommendTwoPlayerInfo(state, step) {
    var teamMap = { washerwoman: 'townsfolk', librarian: 'outsider', investigator: 'minion' };
    var team = teamMap[step.roleId];
    if (!team) return null;
    var holders = state.players.filter(function (p) {
      var r = roleOf(p); return r && r.team === team && p.seat !== step.seat;
    });
    if (!holders.length) return { seats: [], roleId: null, zero: true };
    var holder = pickRandom(holders);
    var decoys = state.players.filter(function (p) {
      return p.seat !== holder.seat && p.seat !== step.seat;
    });
    var decoy = pickRandom(decoys);
    var seats = decoy ? [holder.seat, decoy.seat] : [holder.seat];
    if (decoy && Math.random() < 0.5) seats.reverse();
    return { seats: seats, roleId: holder.trueRoleId, zero: false };
  }

  /* ---------------- 胜负判定 ----------------
     返回 { winner:'good'|'evil', reason } 或 null。
     官方核心结局条件（提示制，最终由说书人确认记录）。 */
  function checkWinPrompt(state) {
    if (!state || state.gameOver || state.nightCount < 1) return null;
    var aliveDemons = state.players.filter(function (p) {
      var r = roleOf(p); return !isDeadForRule(p) && r && r.team === 'demon';
    });
    if (!aliveDemons.length) {
      /* 主谋（黯月初升）：恶魔被处决时若主谋存活且清醒健康，游戏不立即结束——
         官方：额外一天一夜覆盖常规规则，善良不因杀恶魔获胜，邪恶也不因仅剩2人获胜 */
      if (mastermindBlocksWin(state)) return null;
      /* 镜像双子：只有两名双子都存活且邪恶双子能力正常时才阻止善良获胜。
         任一双子死亡、邪恶双子变身或醉毒时均不再阻断结局。 */
      if (BOTC.Rules && BOTC.Rules.evilTwinBlocksGood(state)) return null;
      return { winner: 'good', reason: '恶魔已全部死亡（无红唇女郎等接棒）' };
    }
    /* 官方：旅行者不计入"仅剩两名玩家存活"的胜负判定 */
    if (aliveCountNonTraveler(state) <= 2) {
      return { winner: 'evil', reason: '仅剩 ' + aliveCountNonTraveler(state) + ' 名玩家存活（旅行者不计）且恶魔仍在场' };
    }
    return null;
  }

  /* 主谋是否阻断善良胜利：今天处决的是恶魔，且主谋存活且清醒健康。
     官方相克：被亡骨魔杀死的主谋（vigorkeep 傀儡）即使死亡、即使亡骨魔已死，依然保留能力 */
  function mastermindBlocksWin(state) {
    if (state.phase !== 'day' || state.executedToday == null) return false;
    var ep = seatOf(state, state.executedToday);
    var er = ep && roleOf(ep);
    if (!er || er.team !== 'demon') return false;
    return state.players.some(function (p) {
      if (p.trueRoleId !== 'mastermind' || p.statuses.drunk || p.statuses.poisoned) return false;
      if (p.alive) return true;
      return (p.extraMarks || []).some(function (m) { return m.key === 'vigorkeep'; });
    });
  }

  /* 主谋规则提示（非胜负横幅）：恶魔被处决，游戏继续一天 */
  function checkMastermindPrompt(state) {
    if (!state || state.gameOver) return null;
    if (!mastermindBlocksWin(state)) return null;
    var mm = state.players.find(function (p) { return p.trueRoleId === 'mastermind'; });
    return {
      winner: 'info',
      reason: '主谋（' + mm.seat + '号）能力生效：恶魔今天被处决，但游戏不结束。' +
        '明天再进行一天：若明天无人被处决，善良阵营获胜；若有人被处决，被处决者的阵营落败。',
    };
  }

  /* 镇长特殊胜利提示条件：白天仅剩 3 人存活、镇长在场存活、今天尚未处决 */
  function checkMayorPrompt(state) {
    if (!state || state.gameOver || state.phase !== 'day' || state.dayCount < 1) return null;
    if (state.executedToday != null) return null;
    if (aliveCountNonTraveler(state) !== 3) return null;
    var mayor = state.players.find(function (p) { return !isDeadForRule(p) && p.trueRoleId === 'mayor'; });
    if (!mayor) return null;
    return { winner: 'good', reason: '仅剩 3 名玩家存活且镇长在场：若今天无人被处决，善良阵营获胜' };
  }

  /* ---------------- 结局 ---------------- */
  function endGame(state, winner) {
    state.gameOver = winner === 'evil' ? 'evil' : 'good';
    log(state, '游戏结束：' + (state.gameOver === 'good' ? '善良阵营胜利' : '邪恶阵营胜利') + '！', 'end');
  }

  /* ---------------- 导出 ---------------- */
  return {
    clone: clone,
    shuffle: shuffle,
    roleOf: roleOf,
    actingRoleOf: actingRoleOf,
    isEvil: isEvil,
    isTravelerEvil: isTravelerEvil,
    isDeadForRule: isDeadForRule,
    alivePlayers: alivePlayers,
    aliveCount: aliveCount,
    aliveCountNonTraveler: aliveCountNonTraveler,
    seatOf: seatOf,
    log: log,
    tag: tag,
    isDefaultName: isDefaultName,
    sourceInPlay: sourceInPlay,
    reminderSourceInPlay: reminderSourceInPlay,
    fabledInPlay: fabledInPlay,
    reminderTokens: reminderTokens,
    snapshot: snapshot,
    undo: undo,
    distribution: distribution,
    adjustedDistribution: adjustedDistribution,
    randomAssign: randomAssign,
    newGame: newGame,
    nightType: nightType,
    startNight: startNight,
    startDay: startDay,
    buildNightQueue: buildNightQueue,
    pendingSteps: pendingSteps,
    currentStep: currentStep,
    completeStep: completeStep,
    nightProgress: nightProgress,
    officialReminder: officialReminder,
    anomalies: anomalies,
    applyPoison: applyPoison,
    setPoison: setPoison,
    clearPoisonBy: clearPoisonBy,
    deathSideEffects: deathSideEffects,
    applyProtect: applyProtect,
    applyButlerMaster: applyButlerMaster,
    applySailorDrunk: applySailorDrunk,
    applyVoteMark: applyVoteMark,
    applyGenericEffects: applyGenericEffects,
    killPlayer: killPlayer,
    settleNightDeaths: settleNightDeaths,
    revivePlayer: revivePlayer,
    markDiedToday: markDiedToday,
    anyDiedToday: anyDiedToday,
    execute: execute,
    impWarnings: impWarnings,
    aliveMinions: aliveMinions,
    convertToImp: convertToImp,
    fortuneTellerResult: fortuneTellerResult,
    computeChef: computeChef,
    computeEmpath: computeEmpath,
    neighborsAlive: neighborsAlive,
    referenceInfo: referenceInfo,
    ravenkeeperReveal: ravenkeeperReveal,
    recommendTwoPlayerInfo: recommendTwoPlayerInfo,
    checkWinPrompt: checkWinPrompt,
    checkMayorPrompt: checkMayorPrompt,
    checkMastermindPrompt: checkMastermindPrompt,
    endGame: endGame,
  };
})();
