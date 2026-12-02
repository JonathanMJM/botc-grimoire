/* 《梦殒春宵》规则联动：持续状态、角色转换、信息参考与夜间审计。 */
window.BOTC = window.BOTC || {};

BOTC.Rules = (function () {
  'use strict';

  function E() { return BOTC.Engine; }
  function role(p) { return E().roleOf(p); }
  function sober(p) { return !!p && !p.statuses.drunk && !p.statuses.poisoned; }
  function active(state, p) { return !!p && !E().isDeadForRule(p) && sober(p); }
  function mark(p, key) {
    return (p.extraMarks || []).find(function (m) { return m.key === key; }) || null;
  }
  function addMark(p, key, label, data) {
    p.extraMarks = (p.extraMarks || []).filter(function (m) { return m.key !== key; });
    var m = { key: key, label: label };
    if (data) Object.keys(data).forEach(function (k) { m[k] = data[k]; });
    p.extraMarks.push(m);
    return m;
  }
  function removeMark(p, key) {
    p.extraMarks = (p.extraMarks || []).filter(function (m) { return m.key !== key; });
  }
  function sourceKey(prefix, seat) { return prefix + ':' + seat; }
  function hasPoisonSource(p, prefix) {
    return Object.keys(p.poisonSources || {}).some(function (k) {
      return k === prefix || k.indexOf(prefix + ':') === 0;
    });
  }

  function vigorSource(state, p) {
    var m = mark(p, 'vigorkeep');
    if (!m || !role(p) || role(p).team !== 'minion') return null;
    if (m.sourceSeat != null) {
      var source = E().seatOf(state, m.sourceSeat);
      return active(state, source) && source.trueRoleId === 'vigormortis' ? source : null;
    }
    return state.players.find(function (x) {
      return x.trueRoleId === 'vigormortis' && active(state, x);
    }) || null;
  }

  function vigorPuppetActs(state, p) { return !!vigorSource(state, p); }

  function nearestAliveTownsfolk(state, seat) {
    var n = state.players.length;
    var out = [];
    if (!n) return out;
    for (var d = 1; d < n; d++) {
      var left = state.players[(seat - 1 - d + n) % n];
      var r = role(left);
      if (!E().isDeadForRule(left) && r && r.team === 'townsfolk') { out.push(left); break; }
    }
    for (var d2 = 1; d2 < n; d2++) {
      var right = state.players[(seat - 1 + d2) % n];
      var rr = role(right);
      if (!E().isDeadForRule(right) && rr && rr.team === 'townsfolk' && out.indexOf(right) < 0) {
        out.push(right); break;
      }
    }
    return out;
  }

  function reconcileNoDashii(state) {
    var desired = {};
    state.players.forEach(function (demon) {
      if (demon.trueRoleId !== 'nodashii' || !active(state, demon)) return;
      nearestAliveTownsfolk(state, demon.seat).forEach(function (target) {
        desired[target.seat] = sourceKey('nodashii', demon.seat);
      });
    });
    state.players.forEach(function (p) {
      p.poisonSources = p.poisonSources || {};
      var existing = Object.keys(p.poisonSources).filter(function (k) {
        return k === 'nodashii' || k.indexOf('nodashii:') === 0;
      });
      existing.forEach(function (key) {
        if (desired[p.seat] === key) return;
        delete p.poisonSources[key];
        var remaining = Object.keys(p.poisonSources);
        p.statuses.poisoned = remaining.length > 0;
        p.poisonBy = remaining.length ? remaining[remaining.length - 1] : null;
        if (!hasPoisonSource(p, 'nodashii')) removeMark(p, 'nodashii');
      });
      if (desired[p.seat]) {
        if (!p.poisonSources[desired[p.seat]]) E().setPoison(state, p.seat, desired[p.seat]);
        var sourceSeat = Number(desired[p.seat].split(':')[1]);
        addMark(p, 'nodashii', '🐙 诺-达鲺之毒（来源 ' + sourceSeat + ' 号）', { sourceSeat: sourceSeat });
      }
    });
  }

  function reconcileVigormortis(state) {
    state.players.forEach(function (p) {
      Object.keys(p.poisonSources || {}).forEach(function (key) {
        if (key !== 'vigor' && key.indexOf('vigor:') !== 0) return;
        var sourceSeat = Number(key.split(':')[1]);
        var source = sourceSeat ? E().seatOf(state, sourceSeat) : state.players.find(function (x) {
          return x.trueRoleId === 'vigormortis';
        });
        if (!source || !active(state, source) || source.trueRoleId !== 'vigormortis') {
          E().clearPoisonBy(state, key);
          if (!hasPoisonSource(p, 'vigor')) removeMark(p, 'vigor');
        }
      });
    });
  }

  function reconcile(state) {
    if (!state || !state.players || state._reconciling) return;
    state._reconciling = true;
    reconcileNoDashii(state);
    reconcileVigormortis(state);
    delete state._reconciling;
  }

  function clearRoleSources(state, seat, oldRoleId) {
    if (oldRoleId === 'poisoner') E().clearPoisonBy(state, 'poisoner:' + seat);
    if (oldRoleId === 'pukka') E().clearPoisonBy(state, 'pukka:' + seat);
    if (oldRoleId === 'nodashii') E().clearPoisonBy(state, 'nodashii:' + seat);
    if (oldRoleId === 'vigormortis') E().clearPoisonBy(state, 'vigor:' + seat);
    if (oldRoleId === 'poisoner') E().clearPoisonBy(state, 'poisoner');
    if (oldRoleId === 'pukka') E().clearPoisonBy(state, 'pukka');
  }

  function defaultBelief(state) {
    var inPlay = {};
    state.players.forEach(function (p) { inPlay[p.trueRoleId] = true; });
    var candidate = BOTC.activeRoles().find(function (r) {
      return r.team === 'townsfolk' && !inPlay[r.id];
    }) || BOTC.activeRoles().find(function (r) { return r.team === 'townsfolk'; });
    return candidate ? candidate.id : null;
  }

  function changeRole(state, seat, newRoleId, opts) {
    opts = opts || {};
    var p = E().seatOf(state, seat);
    var next = BOTC.roleById(newRoleId);
    if (!p || !next) return null;
    var previous = role(p);
    var result = { player: p, oldRole: previous, newRole: next, changed: !previous || previous.id !== newRoleId };
    if (!result.changed) return result;
    clearRoleSources(state, seat, previous && previous.id);
    p.trueRoleId = newRoleId;
    p.displayRoleId = (newRoleId === 'drunk' || newRoleId === 'klutz')
      ? (opts.displayRoleId || defaultBelief(state)) : null;
    p.abilityUsed = false;
    p.abilityMemory = {};
    p.goonEvil = null;
    p.goonChosen = false;
    if (next.team === 'minion' || next.team === 'demon') p.isRedHerring = false;
    state.roleHistory = state.roleHistory || [];
    state.roleHistory.push({
      night: state.nightCount, day: state.dayCount, seat: seat,
      from: previous ? previous.id : null, to: newRoleId,
      reason: opts.reason || '角色转换',
    });
    reconcile(state);
    return result;
  }

  function suppressRole(state, seat, roleId) {
    state.nightSuppressed = state.nightSuppressed || {};
    state.nightSuppressed['role:' + seat + ':' + roleId] = true;
  }

  function bindEvilTwin(state, evilSeat, goodSeat) {
    state.players.forEach(function (p) { removeMark(p, 'eviltwin'); });
    state.twinPair = { evilSeat: evilSeat, goodSeat: goodSeat };
    addMark(E().seatOf(state, evilSeat), 'eviltwin', '对立双子（与 ' + goodSeat + ' 号）', { twinSeat: goodSeat });
    addMark(E().seatOf(state, goodSeat), 'eviltwin', '对立双子（与 ' + evilSeat + ' 号）', { twinSeat: evilSeat });
  }

  function evilTwinPair(state) {
    var pair = state.twinPair;
    if (!pair) {
      var evil = state.players.find(function (p) { return p.trueRoleId === 'eviltwin' && mark(p, 'eviltwin'); });
      var evilMark = evil && mark(evil, 'eviltwin');
      var goodSeat = evilMark && evilMark.twinSeat;
      if (!goodSeat && evilMark) {
        var match = /与\s*(\d+)\s*号/.exec(evilMark.label || '');
        goodSeat = match ? Number(match[1]) : null;
      }
      if (evil && goodSeat) pair = { evilSeat: evil.seat, goodSeat: goodSeat };
    }
    if (!pair) return null;
    var evilPlayer = E().seatOf(state, pair.evilSeat);
    var goodPlayer = E().seatOf(state, pair.goodSeat);
    if (!evilPlayer || !goodPlayer) return null;
    return { evil: evilPlayer, good: goodPlayer };
  }

  function evilTwinBlocksGood(state) {
    var pair = evilTwinPair(state);
    return !!(pair && pair.evil.trueRoleId === 'eviltwin' && active(state, pair.evil) &&
      !E().isDeadForRule(pair.good) && !E().isEvil(pair.good));
  }

  function vortoxActive(state) {
    return state.players.some(function (p) { return p.trueRoleId === 'vortox' && active(state, p); });
  }

  function computeClockmaker(state) {
    var demons = state.players.filter(function (p) { var r = role(p); return r && r.team === 'demon'; });
    var minions = state.players.filter(function (p) { var r = role(p); return r && r.team === 'minion'; });
    var best = null;
    demons.forEach(function (d) {
      minions.forEach(function (m) {
        var raw = Math.abs(d.seat - m.seat);
        var distance = Math.min(raw, state.players.length - raw);
        if (!best || distance < best.distance) best = { distance: distance, demon: d, minion: m };
      });
    });
    return best;
  }

  function dreamerPool(state, target) {
    var r = role(target);
    if (!r) return [];
    var good = r.team === 'townsfolk' || r.team === 'outsider';
    return BOTC.activeRoles().filter(function (x) {
      return good ? (x.team === 'minion' || x.team === 'demon') :
        (x.team === 'townsfolk' || x.team === 'outsider');
    });
  }

  function deadEvil(state, exceptSeat) {
    return state.players.filter(function (p) {
      return p.seat !== exceptSeat && E().isDeadForRule(p) && E().isEvil(p);
    });
  }

  function jugglerResult(state) {
    var guesses = state.jugglerGuesses || [];
    var hits = 0;
    var lines = guesses.map(function (g) {
      var target = E().seatOf(state, g.seat);
      var actual = target && role(target);
      var ok = !!target && target.trueRoleId === g.roleId;
      if (ok) hits++;
      return { guess: g, target: target, actual: actual, ok: ok };
    });
    return { hits: hits, total: guesses.length, lines: lines };
  }

  function sageRecommendation(state, sage) {
    var killer = sage.killedByDemonSeat != null ? E().seatOf(state, sage.killedByDemonSeat) : null;
    if (!killer) {
      killer = state.players.find(function (p) { var r = role(p); return r && r.team === 'demon'; });
    }
    if (!killer) return [];
    var decoy = state.players.find(function (p) { return p.seat !== sage.seat && p.seat !== killer.seat; });
    return decoy ? [killer.seat, decoy.seat] : [killer.seat];
  }

  function noteMath(state, seat, reason) {
    state.mathEvents = state.mathEvents || [];
    var key = seat + '|' + reason;
    if (state.mathEvents.some(function (e) { return e.key === key; })) return;
    state.mathEvents.push({ key: key, seat: seat, reason: reason, night: state.nightCount });
  }

  function mathReference(state) {
    var events = (state.mathEvents || []).slice();
    (state.nightWoken || []).forEach(function (seat) {
      var p = E().seatOf(state, seat);
      if (p && (p.statuses.drunk || p.statuses.poisoned) &&
          !events.some(function (e) { return e.seat === seat; })) {
        events.push({ seat: seat, reason: '行动时处于醉酒/中毒状态', night: state.nightCount });
      }
    });
    var seats = [];
    events.forEach(function (e) { if (seats.indexOf(e.seat) < 0) seats.push(e.seat); });
    return { count: seats.length, events: events };
  }

  function beginNight(state) {
    state.nightStartSnapshot = state.players.map(function (p) {
      return {
        seat: p.seat, roleId: p.trueRoleId, alive: p.alive,
        diedTonight: !!p.statuses.diedTonight,
        poisoned: !!p.statuses.poisoned, drunk: !!p.statuses.drunk,
        protectedTonight: !!p.statuses.protectedTonight,
        marks: (p.extraMarks || []).map(function (m) { return m.label; }).sort(),
      };
    });
    state.mathEvents = [];
    state.nightEvents = [];
    state.nightSuppressed = {};
  }

  function nightChanges(state) {
    var before = {};
    (state.nightStartSnapshot || []).forEach(function (p) { before[p.seat] = p; });
    var changes = { deaths: [], revives: [], roles: [], statuses: [] };
    (state.nightEvents || []).forEach(function (event) {
      if (event.night !== state.nightCount) return;
      var player = E().seatOf(state, event.seat);
      if (!player) return;
      if (event.type === 'death') changes.deaths.push({ player: player, cause: event.cause });
      if (event.type === 'revive') changes.revives.push({ player: player });
    });
    state.players.forEach(function (p) {
      var old = before[p.seat];
      if (!old) return;
      if (!old.diedTonight && old.alive && E().isDeadForRule(p) &&
          !changes.deaths.some(function (entry) { return entry.player.seat === p.seat; })) {
        changes.deaths.push({ player: p, cause: p.deathCause || '夜间死亡' });
      }
      if ((!old.alive || old.diedTonight) && !E().isDeadForRule(p) &&
          !changes.revives.some(function (entry) { return entry.player.seat === p.seat; })) changes.revives.push({ player: p });
      if (old.roleId !== p.trueRoleId) {
        changes.roles.push({ player: p, from: BOTC.roleById(old.roleId), to: role(p) });
      }
      var status = [];
      if (old.poisoned !== !!p.statuses.poisoned) status.push(p.statuses.poisoned ? '中毒' : '中毒解除');
      if (old.drunk !== !!p.statuses.drunk) status.push(p.statuses.drunk ? '醉酒' : '醉酒解除');
      if (old.protectedTonight !== !!p.statuses.protectedTonight) status.push(p.statuses.protectedTonight ? '获得保护' : '保护解除');
      var oldMarks = old.marks || [];
      var newMarks = (p.extraMarks || []).map(function (m) { return m.label; });
      var added = newMarks.filter(function (label) { return oldMarks.indexOf(label) < 0; });
      var removed = oldMarks.filter(function (label) { return newMarks.indexOf(label) < 0; });
      if (added.length) status.push('新增：' + added.join('、'));
      if (removed.length) status.push('移除：' + removed.join('、'));
      if (status.length) changes.statuses.push({ player: p, text: status.join('；') });
    });
    return changes;
  }

  return {
    sober: sober,
    active: active,
    mark: mark,
    addMark: addMark,
    removeMark: removeMark,
    sourceKey: sourceKey,
    vigorSource: vigorSource,
    vigorPuppetActs: vigorPuppetActs,
    nearestAliveTownsfolk: nearestAliveTownsfolk,
    reconcile: reconcile,
    changeRole: changeRole,
    suppressRole: suppressRole,
    bindEvilTwin: bindEvilTwin,
    evilTwinPair: evilTwinPair,
    evilTwinBlocksGood: evilTwinBlocksGood,
    vortoxActive: vortoxActive,
    computeClockmaker: computeClockmaker,
    dreamerPool: dreamerPool,
    deadEvil: deadEvil,
    jugglerResult: jugglerResult,
    sageRecommendation: sageRecommendation,
    noteMath: noteMath,
    mathReference: mathReference,
    beginNight: beginNight,
    nightChanges: nightChanges,
  };
})();
