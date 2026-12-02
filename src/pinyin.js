/* ============================================================
   pinyin.js — 拼音首字母搜索驱动（mozillazg/pinyin-data 格式）
   ------------------------------------------------------------
   · parsePinyinTxt(rawText)：解析 `U+XXXX: pīnyīn1,pīnyīn2 # 汉字`
     → Map<码点 number, 去声调小写拼音数组 string[]>
   · 加载策略：内置 BOTC.PINYIN_TEXT → localStorage 缓存 → fetch('./pinyin.txt') →
     角色选择器内本地文件兜底；内置码表使首次打开、离线与 file:// 均可直接搜索
   · 首字母 = 词组映射（血染常见多音/惯读）∪ 逐字读音首字母笛卡尔积
   不依赖任何其他模块；暴露 BOTC.Pinyin。
   ============================================================ */
window.BOTC = window.BOTC || {};
(function () {
  'use strict';

  var CACHE_KEY = 'botc-pinyin-v1';

  /* —— 声调符号 → 无声调 ASCII —— */
  var TONE_MAP = {
    'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
    'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
    'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
    'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
    'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
    'ǖ': 'v', 'ǘ': 'v', 'ǚ': 'v', 'ǜ': 'v', 'ü': 'v',
    'ê': 'e', 'ń': 'n', 'ň': 'n', 'ǹ': 'n', 'm': 'm',
  };
  var TONE_RE = /[āáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜüêńňǹ]/g;
  function stripTones(p) {
    return p.replace(TONE_RE, function (ch) { return TONE_MAP[ch] || ch; }).toLowerCase();
  }

  /* —— 解析 pinyin.txt（U+XXXX: pīnyīn1,pīnyīn2 # 汉字） —— */
  function parsePinyinTxt(rawText) {
    var map = new Map();
    var lines = String(rawText || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (!line || line.charCodeAt(0) === 35 /* # */) continue;
      var m = /^U\+([0-9A-Fa-f]+):\s*([^#]+)/.exec(line);
      if (!m) continue;
      var cp = parseInt(m[1], 16);
      if (!cp || cp !== cp) continue;
      var parts = m[2].split(',');
      var list = [];
      for (var j = 0; j < parts.length; j++) {
        var p = stripTones(parts[j].trim());
        if (p && list.indexOf(p) < 0) list.push(p);
      }
      if (list.length) map.set(cp, list);
    }
    return map;
  }

  /* —— 血染常见多音字 / 惯读词组首字母映射（词组级优先，逐字生成兜底） —— */
  var PHRASE_MAP = {
    /* 暗流涌动 镇民 */
    '洗衣妇': ['xyf'], '图书管理员': ['tsgly'], '调查员': ['dcy'], '厨师': ['cs'],
    '共情者': ['gqz'], '占卜师': ['zbs'], '送葬者': ['szz'], '僧侣': ['sl'],
    '守鸦人': ['syr'], '贞洁者': ['jjz'], '猎手': ['ls'], '士兵': ['sb'], '镇长': ['zz'],
    /* 暗流涌动 外来者 / 爪牙 / 恶魔 */
    '管家': ['gj'], '酒鬼': ['jg'], '陌客': ['mk'], '圣徒': ['st'],
    '投毒者': ['tdz'], '间谍': ['jd'], '红唇女郎': ['hcnl'], '男爵': ['nj'], '小恶魔': ['xem'],
    /* 暗流涌动 旅行者 */
    '官员': ['gy'], '窃贼': ['qz'], '枪手': ['qs'], '替罪羊': ['tzy'], '乞丐': ['qg'],
    /* 常见多音字角色（二三版与传奇，逐字生成之外的保险） */
    '卖花女孩': ['mh'], '城镇公告员': ['czggy'],
    '祖母': ['zm'], '水手': ['ss'], '侍女': ['sn'], '驱魔人': ['qmr'],
    '旅店老板': ['ldlb'], '赌徒': ['dt'], '造谣者': ['zyz'], '教授': ['js'],
    '弄臣': ['nc'], '教父': ['jf'], '普卡': ['pk'], '巫毒师': ['wds'],
    '刺客': ['ck'], '主谋': ['zm'],
  };

  /* —— 运行时状态 —— */
  var MAP = null;          // Map<number, string[]>
  var source = null;       // 'embedded' | 'cache' | 'fetch' | 'file' | null
  var initPromise = null;
  var roleInitCache = new Map(); // roleId+name → string[] 首字母组合

  function setMap(map, src) {
    MAP = map;
    source = src;
    roleInitCache = new Map(); // 码表变了，首字母缓存失效
  }

  /* —— 缓存读写（紧凑 JSON：{v:1, d:{码点:"p1 p2"}}） —— */
  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || obj.v !== 1 || !obj.d) return null;
      var map = new Map();
      Object.keys(obj.d).forEach(function (k) {
        map.set(Number(k), obj.d[k].split(' ').filter(Boolean));
      });
      return map.size ? map : null;
    } catch (e) { return null; }
  }
  function writeCache(map) {
    try {
      var d = {};
      map.forEach(function (list, cp) { d[cp] = list.join(' '); });
      localStorage.setItem(CACHE_KEY, JSON.stringify({ v: 1, d: d }));
      return true;
    } catch (e) { return false; } // 超配额等：内存仍可用，只是不持久化
  }

  /* —— 初始化：完整内置码表优先；缓存、网络与本地文件仅作兼容兜底 —— */
  function init() {
    if (initPromise) return initPromise;
    initPromise = new Promise(function (resolve) {
      if (typeof BOTC.PINYIN_TEXT === 'string' && BOTC.PINYIN_TEXT.length) {
        var embedded = parsePinyinTxt(BOTC.PINYIN_TEXT);
        if (embedded.size) { setMap(embedded, 'embedded'); resolve(true); return; }
      }
      var cached = readCache();
      if (cached) { setMap(cached, 'cache'); resolve(true); return; }
      if (typeof fetch !== 'function') { resolve(false); return; }
      fetch('./pinyin.txt', { cache: 'force-cache' }).then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.text();
      }).then(function (text) {
        var map = parsePinyinTxt(text);
        if (!map.size) throw new Error('empty');
        setMap(map, 'fetch');
        writeCache(map);
        resolve(true);
      }).catch(function () { resolve(false); });
    });
    return initPromise;
  }

  /* —— 文件兜底：角色选择器内选择本地 pinyin.txt —— */
  function loadFromFile(file) {
    return new Promise(function (resolve, reject) {
      var rd = new FileReader();
      rd.onerror = function () { reject(new Error('读取文件失败')); };
      rd.onload = function () {
        try {
          var map = parsePinyinTxt(rd.result);
          if (!map.size) { reject(new Error('未解析到任何拼音条目，请确认选择的是 mozillazg 格式 pinyin.txt')); return; }
          setMap(map, 'file');
          writeCache(map);
          resolve(map.size);
        } catch (e) { reject(e); }
      };
      rd.readAsText(file, 'utf-8');
    });
  }

  /* —— 首字母生成：词组映射 ∪ 逐字读音首字母笛卡尔积（去重、小写） —— */
  function nameInitials(name) {
    var out = [];
    var seen = {};
    function push(s) { if (s && !seen[s]) { seen[s] = 1; out.push(s); } }
    (PHRASE_MAP[name] || []).forEach(push);

    if (MAP) {
      var charOpts = [];
      var okAll = true;
      for (var i = 0; i < name.length; i++) {
        var ch = name.charAt(i);
        var cp = ch.codePointAt(0);
        if (cp < 0x2E80) { // 非汉字：字母数字取自身，其余跳过
          if (/[a-zA-Z0-9]/.test(ch)) charOpts.push([ch.toLowerCase()]);
          continue;
        }
        var pys = MAP.get(cp);
        if (!pys || !pys.length) { okAll = false; break; }
        var inits = {};
        pys.forEach(function (p) { if (p[0]) inits[p[0]] = 1; });
        charOpts.push(Object.keys(inits));
      }
      if (okAll && charOpts.length) {
        var combos = [''];
        for (var k = 0; k < charOpts.length; k++) {
          var next = [];
          for (var a = 0; a < combos.length; a++) {
            for (var b = 0; b < charOpts[k].length; b++) {
              next.push(combos[a] + charOpts[k][b]);
            }
          }
          combos = next.length > 128 ? next.slice(0, 128) : next; // 防爆上限
        }
        combos.forEach(push);
      }
    }
    return out;
  }

  function roleInitials(r) {
    var key = r.id + '|' + r.name;
    var hit = roleInitCache.get(key);
    if (hit) return hit;
    var inits = nameInitials(r.name || '');
    roleInitCache.set(key, inits);
    return inits;
  }

  /* —— 统一匹配：官中名 / 英文名 / id / 拼音首字母（不区分大小写） —— */
  function matchRole(r, q) {
    q = String(q || '').trim().toLowerCase();
    if (!q) return true;
    if (r.name && r.name.toLowerCase().indexOf(q) >= 0) return true;
    if (r.nameEn && r.nameEn.toLowerCase().indexOf(q) >= 0) return true;
    if (r.id && String(r.id).toLowerCase().indexOf(q) === 0) return true;
    if (/^[a-z0-9]+$/.test(q)) {
      var inits = roleInitials(r);
      for (var i = 0; i < inits.length; i++) {
        if (inits[i].indexOf(q) === 0) return true;
      }
    }
    return false;
  }

  BOTC.Pinyin = {
    parsePinyinTxt: parsePinyinTxt,
    stripTones: stripTones,
    init: init,
    loadFromFile: loadFromFile,
    nameInitials: nameInitials,
    roleInitials: roleInitials,
    matchRole: matchRole,
    isReady: function () { return !!MAP; },
    source: function () { return source; },
    size: function () { return MAP ? MAP.size : 0; },
  };
})();
