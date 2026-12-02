/* ============================================================
   data_tb.js — 剧本数据层（剧本注册中心 + 《暗流涌动》官中标准表）
   ------------------------------------------------------------
   RoleSchema：
   {
     id:        英文唯一 id（引擎与存档引用）
     name:      官方中文名（严格按集石/钟楼百科标准译名）
     nameEn:    英文名
     edition:   剧本 id（'tb' / 'snr' / 'bmr' / 'carnival' / 'wf' / 'custom:xx'）
     team:      'townsfolk' | 'outsider' | 'minion' | 'demon' | 'traveler' | 'fabled'
     ability:   官方技能描述
     nightOrder:{ first: 数字|null, other: 数字|null }  官方夜序权重；0/null = 不唤醒
     wake:      夜序弹窗交互形态
                'none'         不唤醒（被动角色）
                'select'       选 1 名玩家
                'select2'      选 2 名玩家
                'select-info'  先选 1 名玩家，再展示其信息（守鸦人）
                'info'         信息展示（含真实参考值 + 可改假信息）
                'generic'      通用交互（选 0/1/2 人 + 状态勾选 + 技能文本 + 大字报）
     conditional: 'ravenkeeper' | 'scarletwoman' | undefined
     reminders / remindersGlobal: 官方提示标记名
     firstNightReminder / otherNightReminder: 官方说书人提示词
   }
   ============================================================ */
window.BOTC = window.BOTC || {};

BOTC.TEAM_NAMES = {
  townsfolk: '镇民',
  outsider:  '外来者',
  minion:    '爪牙',
  demon:     '恶魔',
  traveler:  '旅行者',
  fabled:    '传奇',
};

/* 官方标准配比：玩家人数 -> [镇民, 外来者, 爪牙, 恶魔]（旅行者不计入） */
BOTC.DISTRIBUTIONS = {
  5:[3,0,1,1], 6:[3,1,1,1], 7:[5,0,1,1], 8:[5,1,1,1],
  9:[5,2,1,1], 10:[7,0,2,1], 11:[7,1,2,1], 12:[7,2,2,1],
  13:[9,0,3,1], 14:[9,1,3,1], 15:[9,2,3,1],
};

/* ============================================================
   《暗流涌动》(Trouble Brewing) 官中标准角色表（含旅行者，共 27 个）
   译名 / 夜序权重 / 官方说书人提示词严格按集石官方数据录入
   ============================================================ */
BOTC.ROLES_TB = [

  /* ================= 镇民 Townsfolk (13) ================= */
  { id:'washerwoman', name:'洗衣妇', edition:'tb', team:'townsfolk', nameEn:'Washerwoman',
    ability:'在你的首个夜晚，你会得知两名玩家和一个镇民角色：这两名玩家之一是该角色。',
    nightOrder:{ first:32, other:null }, wake:'info', reminders:['镇民','错误'],
    firstNightReminder:'展示那个镇民角色标记。指向被你标记“镇民”和“错误”的两名玩家。' },
  { id:'librarian', name:'图书管理员', edition:'tb', team:'townsfolk', nameEn:'Librarian',
    ability:'在你的首个夜晚，你会得知两名玩家和一个外来者角色：这两名玩家之一是该角色（或者你会得知没有外来者在场）。',
    nightOrder:{ first:33, other:null }, wake:'info', reminders:['外来者','错误'],
    firstNightReminder:'展示那个外来者角色标记。指向被你标记“外来者”和“错误”的两名玩家。' },
  { id:'investigator', name:'调查员', edition:'tb', team:'townsfolk', nameEn:'Investigator',
    ability:'在你的首个夜晚，你会得知两名玩家和一个爪牙角色：这两名玩家之一是该角色（或者你会得知没有爪牙在场）。',
    nightOrder:{ first:34, other:null }, wake:'info', reminders:['爪牙','错误'],
    firstNightReminder:'展示那个爪牙角色标记。指向被你标记“爪牙”和“错误”的两名玩家。' },
  { id:'chef', name:'厨师', edition:'tb', team:'townsfolk', nameEn:'Chef',
    ability:'在你的首个夜晚，你会得知场上邻座的邪恶玩家有多少对。',
    nightOrder:{ first:35, other:null }, wake:'info',
    firstNightReminder:'给他展示数字手势来告诉他场上邻座邪恶玩家有多少对。' },
  { id:'empath', name:'共情者', edition:'tb', team:'townsfolk', nameEn:'Empath',
    ability:'每个夜晚，你会得知与你邻近的两名存活的玩家中邪恶玩家的数量。',
    nightOrder:{ first:36, other:53 }, wake:'info',
    firstNightReminder:'给他展示数字手势来告诉他与他邻近的存活玩家有几人是邪恶的。',
    otherNightReminder:'给他展示数字手势来告诉他与他邻近的存活玩家有几人是邪恶的。' },
  { id:'fortuneteller', name:'占卜师', edition:'tb', team:'townsfolk', nameEn:'Fortune Teller',
    ability:'每个夜晚，你要选择两名玩家：你会得知他们之中是否有恶魔。会有一名善良玩家始终被你的能力当作恶魔。',
    nightOrder:{ first:37, other:54 }, wake:'select2', reminders:['干扰项'],
    firstNightReminder:'让占卜师选择两名玩家。如果其中有恶魔或“干扰项”，点头示意，否则摇头。',
    otherNightReminder:'让占卜师选择两名玩家。如果其中有恶魔或“干扰项”，点头示意，否则摇头。' },
  { id:'undertaker', name:'送葬者', edition:'tb', team:'townsfolk', nameEn:'Undertaker',
    ability:'每个夜晚*，你会得知今天白天死于处决的玩家的角色。',
    nightOrder:{ first:null, other:56 }, wake:'info', reminders:['死于今日'],
    otherNightReminder:'如果有玩家今天白天死于处决，唤醒送葬者并对他展示那名玩家的角色标记。' },
  { id:'monk', name:'僧侣', edition:'tb', team:'townsfolk', nameEn:'Monk',
    ability:'每个夜晚*，你要选择除你以外的一名玩家：当晚恶魔的负面能力对他无效。',
    nightOrder:{ first:null, other:13 }, wake:'select', reminders:['保护'],
    otherNightReminder:'让僧侣选择除自己外的一名玩家。标记那名玩家被保护。' },
  { id:'ravenkeeper', name:'守鸦人', edition:'tb', team:'townsfolk', nameEn:'Ravenkeeper',
    ability:'如果你在夜晚死亡，你会被唤醒，然后你要选择一名玩家：你会得知他的角色。',
    nightOrder:{ first:null, other:42 }, wake:'select-info', conditional:'ravenkeeper',
    otherNightReminder:'如果守鸦人今晚死亡，唤醒他并让他选择一名玩家。对他展示那名玩家的角色标记。' },
  { id:'virgin', name:'贞洁者', edition:'tb', team:'townsfolk', nameEn:'Virgin',
    ability:'当你首次被提名时，如果提名你的玩家是镇民，他立刻被处决。',
    nightOrder:{ first:null, other:null }, wake:'none', reminders:['失去能力'] },
  { id:'slayer', name:'猎手', edition:'tb', team:'townsfolk', nameEn:'Slayer',
    ability:'每局游戏限一次，你可以在白天时公开选择一名玩家：如果他是恶魔，他死亡。',
    nightOrder:{ first:null, other:null }, wake:'none', reminders:['失去能力'] },
  { id:'soldier', name:'士兵', edition:'tb', team:'townsfolk', nameEn:'Soldier',
    ability:'恶魔的负面能力对你无效。',
    nightOrder:{ first:null, other:null }, wake:'none' },
  { id:'mayor', name:'镇长', edition:'tb', team:'townsfolk', nameEn:'Mayor',
    ability:'如果只有三名玩家存活且白天没有人被处决，你的阵营获胜。如果你在夜晚即将死亡，可能会有一名其他玩家代替你死亡。',
    nightOrder:{ first:null, other:null }, wake:'none' },

  /* ================= 外来者 Outsider (4) ================= */
  { id:'butler', name:'管家', edition:'tb', team:'outsider', nameEn:'Butler',
    ability:'每个夜晚，你要选择除你以外的一名玩家：明天白天，只有他投票时你才能投票。',
    nightOrder:{ first:38, other:55 }, wake:'select', reminders:['主人'],
    firstNightReminder:'让管家选择一名玩家。标记那名玩家为他的主人。',
    otherNightReminder:'让管家选择一名玩家。标记那名玩家为他的主人。' },
  { id:'drunk', name:'酒鬼', edition:'tb', team:'outsider', nameEn:'Drunk',
    ability:'你不知道你是酒鬼。你以为你是一个镇民角色，但其实你不是。',
    nightOrder:{ first:null, other:null }, wake:'none', remindersGlobal:['是酒鬼'] },
  { id:'recluse', name:'陌客', edition:'tb', team:'outsider', nameEn:'Recluse',
    ability:'你可能会被当作邪恶阵营、爪牙角色或恶魔角色，即使你已死亡。',
    nightOrder:{ first:null, other:null }, wake:'none' },
  { id:'saint', name:'圣徒', edition:'tb', team:'outsider', nameEn:'Saint',
    ability:'如果你死于处决，你的阵营落败。',
    nightOrder:{ first:null, other:null }, wake:'none' },

  /* ================= 爪牙 Minion (4) ================= */
  { id:'poisoner', name:'投毒者', edition:'tb', team:'minion', nameEn:'Poisoner',
    ability:'每个夜晚，你要选择一名玩家：他在当晚和明天白天中毒。',
    nightOrder:{ first:17, other:8 }, wake:'select', reminders:['中毒'],
    firstNightReminder:'让投毒者选择一名玩家。标记那名玩家中毒。',
    otherNightReminder:'让投毒者选择一名玩家。标记那名玩家中毒。' },
  { id:'spy', name:'间谍', edition:'tb', team:'minion', nameEn:'Spy',
    ability:'每个夜晚，你能查看魔典。你可能会被当作善良阵营、镇民角色或外来者角色，即使你已死亡。',
    nightOrder:{ first:48, other:68 }, wake:'info',
    firstNightReminder:'将魔典展示给间谍，他想看多久就看多久。',
    otherNightReminder:'将魔典展示给间谍，他想看多久就看多久。' },
  { id:'scarletwoman', name:'红唇女郎', edition:'tb', team:'minion', nameEn:'Scarlet Woman',
    ability:'如果大于等于五名玩家存活时（旅行者不计算在内）恶魔死亡，你变成那个恶魔。',
    nightOrder:{ first:null, other:20 }, wake:'info', conditional:'scarletwoman',
    remindersGlobal:['是恶魔'],
    otherNightReminder:'如果红唇女郎今天变成了小恶魔，对她展示“你是”信息标记，和小恶魔角色标记。' },
  { id:'baron', name:'男爵', edition:'tb', team:'minion', nameEn:'Baron',
    ability:'会有额外的外来者在场。[+2 外来者]',
    nightOrder:{ first:null, other:null }, wake:'none' },

  /* ================= 恶魔 Demon (1) ================= */
  { id:'imp', name:'小恶魔', edition:'tb', team:'demon', nameEn:'Imp',
    ability:'每个夜晚*，你要选择一名玩家：他死亡。如果你以这种方式自杀，一名爪牙会变成小恶魔。',
    nightOrder:{ first:null, other:24 }, wake:'select', reminders:['死亡'],
    otherNightReminder:'让小恶魔选择一名玩家。标记那名玩家死亡。如果小恶魔选择了自己：用一个备用的小恶魔标记替换一个存活的爪牙角色标记。让原来的小恶魔重新入睡。唤醒新的小恶魔。对他展示“你是”信息标记，和小恶魔角色标记。' },

  /* ================= 旅行者 Traveler (5，可选加入) ================= */
  { id:'bureaucrat', name:'官员', edition:'tb', team:'traveler', nameEn:'Bureaucrat',
    ability:'每个夜晚，你要选择除你以外的一名玩家：明天白天，他的投票算作三票。',
    nightOrder:{ first:1, other:1 }, wake:'select', reminders:['3票'],
    firstNightReminder:'官员指向一名玩家。将3票标记放在那名玩家旁。',
    otherNightReminder:'官员指向一名玩家。将3票标记放在那名玩家旁。' },
  { id:'thief', name:'窃贼', edition:'tb', team:'traveler', nameEn:'Thief',
    ability:'每个夜晚，你要选择除你以外的一名玩家：明天白天他的投票会被算作负数。',
    nightOrder:{ first:1, other:1 }, wake:'select', reminders:['负票'],
    firstNightReminder:'窃贼指向一名玩家。将负票标记放在那名玩家旁。',
    otherNightReminder:'窃贼指向一名玩家。将负票标记放在那名玩家旁。' },
  { id:'gunslinger', name:'枪手', edition:'tb', team:'traveler', nameEn:'Gunslinger',
    ability:'每个白天，当首次投票被统计后，你可以选择一名刚投过票的玩家：他死亡。',
    nightOrder:{ first:null, other:null }, wake:'none' },
  { id:'scapegoat', name:'替罪羊', edition:'tb', team:'traveler', nameEn:'Scapegoat',
    ability:'如果你的阵营的一名玩家被处决，你可能会代替他被处决。',
    nightOrder:{ first:null, other:null }, wake:'none' },
  { id:'beggar', name:'乞丐', edition:'tb', team:'traveler', nameEn:'Beggar',
    ability:'你只能使用投票标记投票。死亡的玩家可以将他的投票标记给你，如果他这么做，你会得知他的阵营。你不会中毒和醉酒。',
    nightOrder:{ first:null, other:null }, wake:'none' },
];

/* 拼音首字母（RolePicker 模糊搜索用） */
(function(){
  var PY = {
    washerwoman:'xyf', librarian:'tsgly', investigator:'dcy', chef:'cs', empath:'gqz',
    fortuneteller:'zbs', undertaker:'szz', monk:'sl', ravenkeeper:'syr', virgin:'zjz',
    slayer:'ls', soldier:'sb', mayor:'zz', butler:'gj', drunk:'jg', recluse:'mk',
    saint:'st', poisoner:'tdz', spy:'jd', scarletwoman:'xhnn', baron:'nj', imp:'xem',
    bureaucrat:'gy', thief:'qz', gunslinger:'qs', scapegoat:'tsy', beggar:'qg'
  };
  BOTC.ROLES_TB.forEach(function(r){ r.py = PY[r.id] || ''; });
})();

/* ============================================================
   传奇角色（Fabled）——说书人工具角色，不占阵营配比、可多个在场
   reminder 字段：非空时可作为玩家提示标记挂载到玩家身上
   ============================================================ */
BOTC.ROLES_FABLED = [
  { id:'sentinel', name:'哨兵', team:'fabled', py:'sb', reminder:null,
    ability:'配板时，本局外来者数量可以比标准配比多 1 或少 1。' },
  { id:'bootlegger', name:'私酒贩子', team:'fabled', py:'sjfz', reminder:null,
    ability:'说书人可以修改本局的某条规则（每次使用需向全场公示修改内容）。' },
  { id:'stormcatcher', name:'风暴捕手', team:'fabled', py:'fbps', reminder:'🌪️ 庇护',
    ability:'首夜选择一名玩家：该玩家今晚不会被恶魔杀死。' },
  { id:'spiritofivory', name:'象牙之灵', team:'fabled', py:'xyzl', reminder:null,
    ability:'本局恶魔不再获得"不在场伪装"，且不会误以为自己有某些能力。' },
  { id:'djinn', name:'灯神', team:'fabled', py:'ds', reminder:'🧞 相克',
    ability:'使用相克规则：某些角色组合存在特殊互动，被标记的玩家遵循灯神公示的特别规则。' },
  { id:'fibbin', name:'谎言精', team:'fabled', py:'hyj', reminder:'🌀 谎言',
    ability:'被标记的玩家所说的某条信息一定是假的（由说书人裁定范围）。' },
  { id:'hellslibrarian', name:'地狱藏书员', team:'fabled', py:'dycsy', reminder:'🤫 禁言',
    ability:'被标记的玩家被禁言：白天不能发言，只能用手势交流（直到说书人解除）。' },
  { id:'revolutionary', name:'革命者', team:'fabled', py:'gmj', reminder:'⚔️ 革命',
    ability:'被标记的两名玩家阵营对调（由说书人公示哪两位结成革命）。' },
  { id:'toymaker', name:'玩具匠', team:'fabled', py:'wjj', reminder:'🧸 玩具',
    ability:'被标记的玩家的提名不计入处决流程（玩具没有投票的分量）。' },
  { id:'deusexfiasco', name:'天降闹剧', team:'fabled', py:'tjnh', reminder:'😵 闹剧',
    ability:'被标记的玩家做的某件事会朝着最滑稽的方向出错（说书人自由裁定）。' },
  { id:'buddhist', name:'佛教徒', team:'fabled', py:'fjt', reminder:'🧘 禅修',
    ability:'被标记的玩家不能参与提名，也不能被提名（潜心禅修）。' },
  { id:'fiddler', name:'小提琴手', team:'fabled', py:'xtxs', reminder:'🎻 对决',
    ability:'被标记的两名玩家进行对决：说书人公示两人之中谁的立场更可疑。' },
  { id:'doomsayer', name:'末日预言者', team:'fabled', py:'mryyz', reminder:'☠️ 末日',
    ability:'被标记的玩家被预言即将死亡（若其在被预言后的指定时限内未死亡，善良阵营获益）。' },
  { id:'duchess', name:'公爵夫人', team:'fabled', py:'gqf', reminder:'🌹 访客',
    ability:'每天白天，被标记的访客玩家可以私下向说书人询问一条是/否问题。' },
  { id:'gardener', name:'园丁', team:'fabled', py:'yd', reminder:'🌱 照料',
    ability:'说书人可以微调场上玩家的座位或标记位置（被标记者正在被照料）。' },
  { id:'atheist', name:'无神论者', team:'fabled', py:'wsz', reminder:'🚫 无神',
    ability:'被标记的玩家不相信任何超自然信息：他收到的所有信息由说书人亲自口头转达。' },
];

/* 首夜固定流程节点（引擎自动置于最前） */
BOTC.FIXED_FIRST_NIGHT = {
  MINION_INFO: { key:'fixed:minion-info', kind:'minionInfo', label:'爪牙互认',
                 desc:'唤醒所有爪牙：让他们互相睁眼确认，并指向恶魔。' },
  DEMON_INFO:  { key:'fixed:demon-info',  kind:'demonInfo',  label:'恶魔信息',
                 desc:'唤醒恶魔：展示所有爪牙，并给出 3 个不在场的善良伪装角色。' },
};

/* ============================================================
   剧本注册中心（内置剧本 + 集石自定义剧本）
   ============================================================ */
(function () {
  'use strict';

  var CUSTOM_LS_KEY = 'botc-custom-scripts';

  /* 内置《暗流涌动》元信息 */
  BOTC.SCRIPTS = {
    tb: {
      id: 'tb',
      meta: { name: '暗流涌动', logo: '', author: '官方', description: 'Trouble Brewing · 官方第一版' },
      roles: BOTC.ROLES_TB,
      fabled: [],
      builtin: true,
    },
  };

  /* data_scripts.js 加载时调用：注册内置扩展剧本 */
  BOTC.registerScript = function (script) {
    if (!script || !script.id || !script.roles) return;
    script.builtin = true;
    BOTC.SCRIPTS[script.id] = script;
  };

  /* ---- 自定义剧本（集石 JSON 导入，localStorage 持久化） ---- */
  function readCustom() {
    try {
      var raw = localStorage.getItem(CUSTOM_LS_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function writeCustom(list) {
    try { localStorage.setItem(CUSTOM_LS_KEY, JSON.stringify(list)); } catch (e) {}
  }
  BOTC.loadCustomScripts = function () {
    readCustom().forEach(function (s) { BOTC.SCRIPTS[s.id] = s; });
  };
  BOTC.saveCustomScript = function (script) {
    var list = readCustom().filter(function (s) { return s.id !== script.id; });
    list.push(script);
    writeCustom(list);
    BOTC.SCRIPTS[script.id] = script;
  };
  BOTC.deleteCustomScript = function (id) {
    writeCustom(readCustom().filter(function (s) { return s.id !== id; }));
    delete BOTC.SCRIPTS[id];
  };

  /* 全部可用剧本（供配板页渲染 tab）
     临时屏蔽开关：ENABLED_SCRIPTS 为数组时，配板页只开放列出的剧本；
     数据仍全部注册（进行中的对局 / 存档 / 复盘不受影响）。
     想恢复全部剧本：把 ENABLED_SCRIPTS 改为 null 即可。 */
  BOTC.ENABLED_SCRIPTS = ['tb', 'snr', 'bmr']; // 开放：暗流涌动 / 黯月初升 / 梦殒春宵
  BOTC.availableScripts = function () {
    var all = Object.keys(BOTC.SCRIPTS).map(function (k) { return BOTC.SCRIPTS[k]; });
    if (BOTC.ENABLED_SCRIPTS) {
      var keep = {};
      BOTC.ENABLED_SCRIPTS.forEach(function (id) { keep[id] = 1; });
      /* 白名单只约束内置剧本；导入的自定义剧本（builtin:false）始终可选 */
      all = all.filter(function (s) { return keep[s.id] || s.builtin === false; });
    }
    return all;
  };
  BOTC.scriptById = function (id) { return BOTC.SCRIPTS[id] || null; };

  /* ---- 当前激活剧本 ---- */
  BOTC.ACTIVE_SCRIPT_ID = 'tb';
  BOTC.setActiveScript = function (id) {
    BOTC.ACTIVE_SCRIPT_ID = BOTC.SCRIPTS[id] ? id : 'tb';
  };
  BOTC.activeRoles = function () {
    var s = BOTC.SCRIPTS[BOTC.ACTIVE_SCRIPT_ID];
    return s ? s.roles : BOTC.ROLES_TB;
  };
  BOTC.activeFabled = function () {
    var s = BOTC.SCRIPTS[BOTC.ACTIVE_SCRIPT_ID];
    return (s && s.fabled) || [];
  };

  /* 按 id 查角色：激活剧本 → TB → 其余剧本（含自定义） */
  BOTC.roleById = function (id) {
    if (!id) return null;
    var found = null;
    BOTC.activeRoles().some(function (r) { if (r.id === id) { found = r; return true; } return false; });
    if (found) return found;
    found = BOTC.ROLES_TB.find(function (r) { return r.id === id; }) || null;
    if (found) return found;
    Object.keys(BOTC.SCRIPTS).some(function (k) {
      var roles = BOTC.SCRIPTS[k].roles || [];
      return roles.some(function (r) { if (r.id === id) { found = r; return true; } return false; });
    });
    return found;
  };

  /* 传奇角色：全局表 + 激活剧本自带 */
  BOTC.fabledById = function (id) {
    var f = BOTC.ROLES_FABLED.find(function (r) { return r.id === id; });
    if (f) return f;
    var list = BOTC.activeFabled();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    /* 兜底：所有剧本的传奇 */
    var keys = Object.keys(BOTC.SCRIPTS);
    for (var j = 0; j < keys.length; j++) {
      var fl = BOTC.SCRIPTS[keys[j]].fabled || [];
      for (var k = 0; k < fl.length; k++) if (fl[k].id === id) return fl[k];
    }
    return null;
  };
  BOTC.allFabled = function () {
    var out = BOTC.ROLES_FABLED.slice();
    BOTC.activeFabled().forEach(function (f) {
      if (!out.some(function (x) { return x.id === f.id; })) out.push(f);
    });
    return out;
  };

  /* ============================================================
     集石（Gstone）官方 JSON 解析器
     兼容字段：id / name / name_en / team(townsfolk|outsider|minion|demon|traveler|traveller|fabled)
               ability / firstNight / otherNight / firstNightReminder / otherNightReminder
               reminders / remindersGlobal / image / flavor / setup / edition
     id === "_meta" 提取剧本名称、简介与图标
     返回 { id, meta:{name,logo,author,description}, roles:[RoleSchema], fabled:[] }
     ============================================================ */
  var KNOWN_WAKE = {
    washerwoman:'info', librarian:'info', investigator:'info', chef:'info',
    empath:'info', undertaker:'info', spy:'info', scarletwoman:'info',
    fortuneteller:'select2', monk:'select', butler:'select', imp:'select',
    poisoner:'select', bureaucrat:'select', thief:'select',
    ravenkeeper:'select-info', drunk:'none', sailor:'sailor',
  };
  var KNOWN_COND = { ravenkeeper:'ravenkeeper', scarletwoman:'scarletwoman' };

  function slug(nameEn, fallback) {
    if (nameEn) {
      var s = String(nameEn).toLowerCase().replace(/[^a-z0-9]/g, '');
      if (s) return s;
    }
    return String(fallback || 'role').replace(/[^A-Za-z0-9_]/g, '_');
  }

  function normRole(x, edition) {
    var id = slug(x.name_en, x.id);
    var team = String(x.team || 'townsfolk');
    if (team === 'traveller') team = 'traveler';
    var fn = Number(x.firstNight) || 0;
    var on = Number(x.otherNight) || 0;
    var wake = KNOWN_WAKE[id];
    if (!wake) wake = (fn > 0 || on > 0) ? 'generic' : 'none';
    return {
      id: id,
      name: x.name || id,
      nameEn: x.name_en || '',
      edition: edition,
      team: team,
      ability: x.ability || '',
      flavor: x.flavor || '',
      image: x.image || '',
      setup: !!x.setup,
      reminders: x.reminders || [],
      remindersGlobal: x.remindersGlobal || [],
      firstNightReminder: x.firstNightReminder || '',
      otherNightReminder: x.otherNightReminder || '',
      nightOrder: { first: fn || null, other: on || null },
      wake: wake,
      conditional: KNOWN_COND[id] || undefined,
      py: '',
    };
  }

  BOTC.parseGstoneScriptJson = function (jsonText) {
    var data = (typeof jsonText === 'string') ? JSON.parse(jsonText) : jsonText;
    if (!Array.isArray(data)) throw new Error('集石剧本 JSON 顶层必须是数组');
    var metaRaw = null;
    var roles = [], fabled = [];
    data.forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      if (x.id === '_meta') { metaRaw = x; return; }
      var r = normRole(x, 'custom');
      if (r.team === 'fabled') {
        fabled.push({
          id: r.id, name: r.name, nameEn: r.nameEn, team: 'fabled',
          ability: r.ability, flavor: r.flavor, image: r.image, py: '',
          reminder: (r.reminders && r.reminders[0]) || null,
          reminders: r.reminders,
        });
      } else {
        roles.push(r);
      }
    });
    if (!roles.length) throw new Error('未解析到任何角色，请检查 JSON 是否为集石剧本格式');
    var meta = {
      name: (metaRaw && metaRaw.name) || '自定义剧本',
      logo: (metaRaw && metaRaw.logo) || '',
      author: (metaRaw && metaRaw.author) || '',
      description: (metaRaw && metaRaw.description) || '',
    };
    /* 自定义剧本 id：custom:名称slug + 时间戳防重 */
    var sid = 'custom:' + meta.name.replace(/\s+/g, '_');
    if (BOTC.SCRIPTS[sid]) sid = sid + ':' + Date.now();
    roles.forEach(function (r) { r.edition = sid; });
    return { id: sid, meta: meta, roles: roles, fabled: fabled, builtin: false };
  };
})();
