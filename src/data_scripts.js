/* ============================================================
   data_scripts.js — 内置扩展剧本（由集石官方 JSON 归一化生成）
   黯月初升 / 梦殒春宵 / 夜半狂欢 / 瓦釜雷鸣
   字段与 RoleSchema 同构；官方说书人提示词原样保留。
   ============================================================ */
window.BOTC = window.BOTC || {};
(function () {
  'use strict';
  var SCRIPTS = {
  "snr": {
    "id": "snr",
    "meta": {
      "name": "黯月初升",
      "logo": "https://oss.gstonegames.com/static/image/team/202206/c_1745145915561_f3303786.jpg",
      "author": "The Pandemonium Institute",
      "description": "冬日的暮色渐近，太阳被盘陀的天际线所吞噬，橙红的枫叶被黑色斑点逐渐侵蚀，森林无声地期待着雪花将至。<br><br>小镇边缘的岩隙深处传来阵阵饿狼的嚎叫，受惊的鸦群从舒适的栖身之处四散而逃。旅行者们匆匆步入旅店，试图回避渐增的刺骨寒意。众人靠着温热的茶水、悠扬的乐曲和浓烈的麦酒来暖和身子，却浑然不觉一双双怪异而邪恶的眼睛正向他们悄然逼近。<br><br>众生皆知，今夜将有……<br><br>黯月初升。"
    },
    "roles": [
      {
        "id": "voudon",
        "name": "巫毒师",
        "nameEn": "Voudon",
        "edition": "snr",
        "team": "traveler",
        "ability": "只有你和死亡的玩家可以投票，且投票不需要使用投票标记。忽略票数需要过半的要求。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/voudon.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "bishop",
        "name": "主教",
        "nameEn": "Bishop",
        "edition": "snr",
        "team": "traveler",
        "ability": "只有说书人可以发起提名。每个白天说书人至少要提名一名你对立阵营的玩家。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/bishop.png",
        "setup": false,
        "reminders": [
          "提名善良方",
          "提名邪恶方"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "judge",
        "name": "法官",
        "nameEn": "Judge",
        "edition": "snr",
        "team": "traveler",
        "ability": "每局游戏限一次，如果其他玩家发起了提名，你可以选择让本次提名直接执行处决或让投票无效。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/judge.png",
        "setup": false,
        "reminders": [
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "matron",
        "name": "女舍监",
        "nameEn": "Matron",
        "edition": "snr",
        "team": "traveler",
        "ability": "每个白天，你可以选择至多三对玩家交换座位。玩家不能离开座位私聊。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/matron.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "apprentice",
        "name": "学徒",
        "nameEn": "Apprentice",
        "edition": "snr",
        "team": "traveler",
        "ability": "在你的首个夜晚，如果你是善良的，你会获得一个镇民角色的能力；如果你是邪恶的，你会获得一个爪牙角色的能力。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/apprentice.png",
        "setup": false,
        "reminders": [
          "是学徒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "对学徒展示一个镇民或爪牙标记。在魔典中，用那个角色标记代替学徒标记，并在一旁标识该玩家是学徒。",
        "otherNightReminder": "",
        "nightOrder": {
          "first": 1,
          "other": null
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "grandmother",
        "name": "祖母",
        "nameEn": "Grandmother",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "在你的首个夜晚，你会得知一名善良玩家和他的角色。如果恶魔杀死了他，你也会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/grandmother.png",
        "setup": false,
        "reminders": [
          "孙子",
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "指向她的孙子玩家，并展示该玩家的角色标记。",
        "otherNightReminder": "如果孙子被恶魔杀死，祖母也会一同死亡。标记祖母死亡。",
        "nightOrder": {
          "first": 39,
          "other": 50
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "sailor",
        "name": "水手",
        "nameEn": "Sailor",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "每个夜晚，你要选择一名存活的玩家：你或他之一会醉酒直到下个黄昏。你不会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/sailor.png",
        "setup": false,
        "reminders": [
          "醉酒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让水手选择一名存活玩家。标记那名玩家或水手醉酒。",
        "otherNightReminder": "让水手选择一名存活玩家。标记那名玩家或水手醉酒。",
        "nightOrder": {
          "first": 10,
          "other": 4
        },
        "wake": "sailor",
        "conditional": null,
        "py": ""
      },
      {
        "id": "chambermaid",
        "name": "侍女",
        "nameEn": "Chambermaid",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "每个夜晚，你要选择除你以外的两名存活的玩家：你会得知他们中有几人在当晚因其自身能力而被唤醒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/chambermaid.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "让侍女选择除自己外的两名存活玩家。给她展示数字手势来告诉她这些玩家中有几人因自身能力被唤醒。",
        "otherNightReminder": "让侍女选择除自己外的两名存活玩家。给她展示数字手势来告诉她这些玩家中有几人因自身能力被唤醒。",
        "nightOrder": {
          "first": 50,
          "other": 70
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "exorcist",
        "name": "驱魔人",
        "nameEn": "Exorcist",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "每个夜晚*，你要选择一名玩家（与上个夜晚不同）：如果你选中了恶魔，他会得知你是驱魔人，但他当晚不会因其自身能力而被唤醒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/exorcist.png",
        "setup": false,
        "reminders": [
          "被选择"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让驱魔人选择一名玩家，不能是上一夜他选择过的玩家。让驱魔人重新入睡。如果驱魔人选中了恶魔：唤醒恶魔。展示“该角色的能力对你生效”信息标记和驱魔人角色标记。指向驱魔人玩家。",
        "nightOrder": {
          "first": null,
          "other": 22
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "innkeeper",
        "name": "旅店老板",
        "nameEn": "Innkeeper",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "每个夜晚*，你要选择两名玩家：他们当晚不会死亡，但其中一人会醉酒到下个黄昏。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/innkeeper.png",
        "setup": false,
        "reminders": [
          "不会死亡",
          "醉酒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让旅店老板选择两名玩家。标记这两名玩家不会死亡，并标记其中一人醉酒。",
        "nightOrder": {
          "first": null,
          "other": 9
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "gambler",
        "name": "赌徒",
        "nameEn": "Gambler",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "每个夜晚*，你要选择一名玩家并猜测他的角色：如果你猜错了，你会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/gambler.png",
        "setup": false,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让赌徒选择一名玩家和一个角色。如果赌徒猜错了，标记赌徒死亡。",
        "nightOrder": {
          "first": null,
          "other": 11
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "gossip",
        "name": "造谣者",
        "nameEn": "Gossip",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "每个白天，你可以公开发表一个声明。如果该声明正确，在当晚会有一名玩家死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/gossip.png",
        "setup": false,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "如果白天的声明为真，会有一名玩家死亡，并由说书人来选择一名玩家，标记该玩家死亡。",
        "nightOrder": {
          "first": null,
          "other": 47
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "courtier",
        "name": "侍臣",
        "nameEn": "Courtier",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "每局游戏限一次，在夜晚时，你可以选择一个角色：如果该角色在场，该角色之一从当晚开始醉酒三天三夜。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/courtier.png",
        "setup": false,
        "reminders": [
          "醉酒1",
          "醉酒2",
          "醉酒3",
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "侍臣可以选择一个角色。如果他这么做了，标记侍臣失去能力，标记被选择的角色所对应的玩家醉酒。之后的夜晚无需再唤醒侍臣。",
        "otherNightReminder": "侍臣可以选择一个角色。如果他这么做了，标记侍臣失去能力，标记被选择的角色所对应的玩家醉酒。之后的夜晚无需再唤醒侍臣。",
        "nightOrder": {
          "first": 19,
          "other": 10
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "professor",
        "name": "教授",
        "nameEn": "Professor",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "每局游戏限一次，在夜晚时*，你可以选择一名死亡的玩家：如果他是镇民，你会将他起死回生。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/professor.png",
        "setup": false,
        "reminders": [
          "复活",
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "教授可以选择一名死亡玩家。如果他这么做了，标记教授失去能力，然后如果那名玩家是镇民，标记那名玩家被复活。之后的夜晚无需再唤醒教授。",
        "nightOrder": {
          "first": null,
          "other": 45
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "minstrel",
        "name": "吟游诗人",
        "nameEn": "Minstrel",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "当一名爪牙死于处决时，除了你和旅行者以外的所有其他玩家醉酒直到明天黄昏。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/minstrel.png",
        "setup": false,
        "reminders": [
          "全员醉酒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "tealady",
        "name": "茶艺师",
        "nameEn": "Tea Lady",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "如果与你邻近的两名存活的玩家是善良的，他们不会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/tea_lady.png",
        "setup": false,
        "reminders": [
          "不会死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "pacifist",
        "name": "和平主义者",
        "nameEn": "Pacifist",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "被处决的善良玩家可能不会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/pacifist.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "fool",
        "name": "弄臣",
        "nameEn": "Fool",
        "edition": "snr",
        "team": "townsfolk",
        "ability": "当你首次将要死亡时，你不会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/fool.png",
        "setup": false,
        "reminders": [
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "tinker",
        "name": "修补匠",
        "nameEn": "Tinker",
        "edition": "snr",
        "team": "outsider",
        "ability": "你随时可能死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/tinker.png",
        "setup": false,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "修补匠可能会死亡。如果说书人选择让修补匠死亡，放置死亡标记。",
        "nightOrder": {
          "first": null,
          "other": 48
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "moonchild",
        "name": "月之子",
        "nameEn": "Moonchild",
        "edition": "snr",
        "team": "outsider",
        "ability": "当你得知你死亡时，你要公开选择一名存活的玩家。如果他是善良的，在当晚他会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/moonchild.png",
        "setup": false,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "如果月之子在白天触发了死亡能力并选择了一名善良玩家，该玩家死亡。标记那名玩家死亡。",
        "nightOrder": {
          "first": null,
          "other": 49
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "goon",
        "name": "莽夫",
        "nameEn": "Goon",
        "edition": "snr",
        "team": "outsider",
        "ability": "每个夜晚，首个使用其自身能力选择了你的玩家会醉酒直到下个黄昏。你会转变为他的阵营。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/goon.png",
        "setup": false,
        "reminders": [
          "醉酒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "lunatic",
        "name": "疯子",
        "nameEn": "Lunatic",
        "edition": "snr",
        "team": "outsider",
        "ability": "你以为你是一个恶魔，但其实你不是。恶魔知道你是疯子以及你在每个夜晚选择了哪些玩家。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/lunatic.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [
          "被选择",
          "是疯子"
        ],
        "firstNightReminder": "如果有七名或更多玩家，唤醒疯子：展示“他们是你的爪牙”信息标记。指向任意对应数量的玩家。展示“这些角色不在场”信息标记。展示三个善良角色。让疯子重新入睡。唤醒恶魔。展示“你是”信息标记和恶魔角色标记。展示“这名玩家是”信息标记和疯子角色标记，然后指向疯子玩家。",
        "otherNightReminder": "做任何需要做的事情来模拟一位恶魔的行动。让疯子重新入睡。唤醒恶魔。对恶魔展示疯子角色标记，并指向疯子玩家，随后是疯子的攻击目标。",
        "nightOrder": {
          "first": 7,
          "other": 21
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "godfather",
        "name": "教父",
        "nameEn": "Godfather",
        "edition": "snr",
        "team": "minion",
        "ability": "在你的首个夜晚，你会得知有哪些外来者角色在场。如果有外来者在白天死亡，你会在当晚被唤醒并且你要选择一名玩家：他死亡。[-1或+1外来者]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/godfather.png",
        "setup": true,
        "reminders": [
          "死于今日",
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "对他展示所有在场的外来者标记。",
        "otherNightReminder": "如果有外来者在今天白天死亡，让教父选择一名玩家。标记那名玩家死亡。",
        "nightOrder": {
          "first": 21,
          "other": 38
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "devilsadvocate",
        "name": "魔鬼代言人",
        "nameEn": "Devil's Advocate",
        "edition": "snr",
        "team": "minion",
        "ability": "每个夜晚，你要选择一名存活的玩家（与上个夜晚不同）：如果明天白天他被处决，他不会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/devils_advocate.png",
        "setup": false,
        "reminders": [
          "处决不死"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让魔鬼代言人选择一名存活玩家。标记那名玩家处决不死。",
        "otherNightReminder": "让魔鬼代言人选择一名存活玩家，不能是上一夜他选择过的玩家。标记那名玩家处决不死。",
        "nightOrder": {
          "first": 22,
          "other": 14
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "assassin",
        "name": "刺客",
        "nameEn": "Assassin",
        "edition": "snr",
        "team": "minion",
        "ability": "每局游戏限一次，在夜晚时*，你可以选择一名玩家：他死亡，即使因为任何原因让他不会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/assassin.png",
        "setup": false,
        "reminders": [
          "死亡",
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "刺客可以选择一名玩家。如果他这么做了，标记那名玩家死亡，且刺客失去能力，之后的夜晚无需再唤醒刺客。",
        "nightOrder": {
          "first": null,
          "other": 37
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "mastermind",
        "name": "主谋",
        "nameEn": "Mastermind",
        "edition": "snr",
        "team": "minion",
        "ability": "如果恶魔因为死于处决而因此导致游戏结束时，再额外进行一个夜晚和一个白天。在那个白天如果有玩家被处决，他的阵营落败。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/mastermind.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "zombuul",
        "name": "僵怖",
        "nameEn": "Zombuul",
        "edition": "snr",
        "team": "demon",
        "ability": "每个夜晚*，如果今天白天没有人死亡，你会被唤醒并要选择一名玩家：他死亡。当你首次死亡后，你仍存活，但会被当作死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/zombuul.png",
        "setup": false,
        "reminders": [
          "死亡",
          "死于今日"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "如果今天白天没有人死亡，让僵怖选择一名玩家。标记那名玩家死亡。",
        "nightOrder": {
          "first": null,
          "other": 25
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "pukka",
        "name": "普卡",
        "nameEn": "Pukka",
        "edition": "snr",
        "team": "demon",
        "ability": "每个夜晚，你要选择一名玩家：他中毒。上个因你的能力中毒的玩家会死亡并恢复健康。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/pukka.png",
        "setup": false,
        "reminders": [
          "死亡",
          "中毒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让普卡选择一名玩家。标记那名玩家中毒。",
        "otherNightReminder": "让普卡选择一名玩家。标记那名玩家中毒。上一个因普卡中毒的玩家死亡，随后恢复健康。",
        "nightOrder": {
          "first": 28,
          "other": 26
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "shabaloth",
        "name": "沙巴洛斯",
        "nameEn": "Shabaloth",
        "edition": "snr",
        "team": "demon",
        "ability": "每个夜晚*，你要选择两名玩家：他们死亡。你的上个夜晚选择过的且当前死亡的玩家可能会被你反刍。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/shabaloth.png",
        "setup": false,
        "reminders": [
          "死亡",
          "复活"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "上一夜被沙巴洛斯选择且当前已死亡的玩家之一可能被反刍，如果被反刍，标记那名玩家被复活。让沙巴洛斯选择两名玩家。标记这两名玩家死亡。",
        "nightOrder": {
          "first": null,
          "other": 27
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "po",
        "name": "珀",
        "nameEn": "Po",
        "edition": "snr",
        "team": "demon",
        "ability": "每个夜晚*，你可以选择一名玩家：他死亡。如果你上次选择时没有选择任何玩家，当晚你要选择三名玩家：他们死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/po.png",
        "setup": false,
        "reminders": [
          "死亡",
          "攻击三次"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "珀可以选择一名玩家；或如果上一次他被唤醒时未做选择，让他选择三名玩家。标记这些玩家死亡。",
        "nightOrder": {
          "first": null,
          "other": 28
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      }
    ],
    "fabled": []
  },
  "bmr": {
    "id": "bmr",
    "meta": {
      "name": "梦殒春宵",
      "logo": "https://oss.gstonegames.com/static/image/team/202206/c_3135245915561_027cd2ad.jpg",
      "author": "",
      "description": "生机勃勃的春天已然过去，温暖迷人的夏天悄然来临。园丁在公园和窗栏上精心培育，让百花齐放，一望无际。鸟儿在歌唱，艺术家们拿起了画笔，哲学家在熙熙攘攘的酒馆里思索人生的终极奥秘，城镇周围搭建起老旧的帐篷预示着马戏团即将开启。<br><br>在人们沉湎于纸醉金迷和灯红酒绿时，黑暗势力却悄然崛起。女巫和异教徒们潜藏在郊区的宏伟遗迹之间，在地下洞穴中密谋着渗透城镇，而那在宴会中狂欢的鸦木布拉夫居民们却浑然不知。<br><br>良辰已至……<br><br>梦殒春宵。"
    },
    "roles": [
      {
        "id": "deviant",
        "name": "怪咖",
        "nameEn": "Deviant",
        "edition": "bmr",
        "team": "traveler",
        "ability": "如果你表现得很有趣，当天你不能被流放。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/deviant.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "bonecollector",
        "name": "集骨者",
        "nameEn": "Bone Collector",
        "edition": "bmr",
        "team": "traveler",
        "ability": "每局游戏限一次，在夜晚时*，你可以选择一名死亡的玩家：他重新获得能力直到下个黄昏。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/bone_collector.png",
        "setup": false,
        "reminders": [
          "重获能力",
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "集骨者选择不使用能力，或指向一名死亡玩家。放置恢复能力标记提示，并且该玩家当晚可能会因此醒来并使用能力。",
        "nightOrder": {
          "first": null,
          "other": 1
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "butcher",
        "name": "屠夫",
        "nameEn": "Butcher",
        "edition": "bmr",
        "team": "traveler",
        "ability": "每个白天，首次处决后，你可以再次发起提名。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/butcher.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "harlot",
        "name": "流莺",
        "nameEn": "Harlot",
        "edition": "bmr",
        "team": "traveler",
        "ability": "每个夜晚*，你要选择一名存活的玩家：如果他同意，你会得知他的角色，但是你们两个可能同时死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/harlot.png",
        "setup": false,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "流莺选择一名玩家，将其唤醒，那名玩家选择同意或拒绝。如果同意，将他的角色标记展示给流莺看。然后说书人可以决定两名玩家是否会一起死去。",
        "nightOrder": {
          "first": null,
          "other": 1
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "barista",
        "name": "咖啡师",
        "nameEn": "Barista",
        "edition": "bmr",
        "team": "traveler",
        "ability": "每个夜晚，直至下个黄昏，由说书人二选一：1）一名玩家解除并免受醉酒和中毒影响，且会得知正确信息；2）一名玩家的能力可以生效两次。该玩家会得知是哪个效果。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/barista.png",
        "setup": false,
        "reminders": [
          "清醒且健康",
          "行动两次"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "说书人选择一名玩家唤醒，并告诉他触发了咖啡师的什么效果。",
        "otherNightReminder": "说书人选择一名玩家唤醒，并告诉他触发了咖啡师的什么效果。",
        "nightOrder": {
          "first": 1,
          "other": 1
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "clockmaker",
        "name": "钟表匠",
        "nameEn": "Clockmaker",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "在你的首个夜晚，你会得知恶魔与爪牙之间最近的距离。（邻座的玩家距离为1）",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/clockmaker.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "给他展示数字手势来告诉他恶魔与爪牙之间最近的距离。",
        "otherNightReminder": "",
        "nightOrder": {
          "first": 40,
          "other": null
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "dreamer",
        "name": "筑梦师",
        "nameEn": "Dreamer",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "每个夜晚，你要选择除你及旅行者以外的一名玩家：你会得知一个善良角色和一个邪恶角色，该玩家是其中一个角色。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/dreamer.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "让筑梦师指向一名玩家。对他展示善良和邪恶的角色标记各一个，其中一个是属于该玩家的角色。",
        "otherNightReminder": "让筑梦师指向一名玩家。对他展示善良和邪恶的角色标记各一个，其中一个是属于该玩家的角色。",
        "nightOrder": {
          "first": 41,
          "other": 57
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "snakecharmer",
        "name": "舞蛇人",
        "nameEn": "Snake Charmer",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "每个夜晚，你要选择一名存活的玩家：如果你选中了恶魔，你和他交换角色和阵营，然后他中毒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/snake_charmer.png",
        "setup": false,
        "reminders": [
          "中毒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让舞蛇人选择一名玩家。如果舞蛇人选中了恶魔：展示“你是”信息标记和恶魔角色标记。用拇指向下代表他阵营变为邪恶。在魔典中交换舞蛇人和恶魔的角色标记。让原来的舞蛇人重新入睡。唤醒原来的恶魔。对老恶魔展示“你是”信息标记和舞蛇人角色标记，并用拇指向上代表他阵营变为善良。",
        "otherNightReminder": "让舞蛇人选择一名玩家。如果舞蛇人选中了恶魔：展示“你是”信息标记和恶魔角色标记。用拇指向下代表他阵营变为邪恶。在魔典中交换舞蛇人和恶魔的角色标记。让原来的舞蛇人重新入睡。唤醒原来的恶魔。对老恶魔展示“你是”信息标记和舞蛇人角色标记，并用拇指向上代表他阵营变为善良。",
        "nightOrder": {
          "first": 20,
          "other": 12
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "mathematician",
        "name": "数学家",
        "nameEn": "Mathematician",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "每个夜晚，你会得知有多少名玩家的能力因为其他角色的能力而未正常生效。(从上个黎明到你被唤醒时）",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/mathematician.png",
        "setup": false,
        "reminders": [
          "未正常生效"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "给他展示数字手势来告诉他在首个夜晚里有多少玩家的角色能力受他人影响而未正常生效。",
        "otherNightReminder": "给他展示数字手势来告诉他从上个黎明到数学家醒来前有多少玩家的角色能力受他人影响而未正常生效。",
        "nightOrder": {
          "first": 51,
          "other": 71
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "flowergirl",
        "name": "卖花女孩",
        "nameEn": "Flowergirl",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "每个夜晚*，你会得知在今天白天时是否有恶魔投过票。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/flowergirl.png",
        "setup": false,
        "reminders": [
          "恶魔未投票",
          "恶魔已投票"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "对她点头或摇头来示意今天白天是否有恶魔投过票。",
        "nightOrder": {
          "first": null,
          "other": 58
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "towncrier",
        "name": "城镇公告员",
        "nameEn": "Town Crier",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "每个夜晚*，你会得知在今天白天时是否有爪牙发起过提名。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/town_crier.png",
        "setup": false,
        "reminders": [
          "爪牙未提名",
          "爪牙已提名"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "对他点头或摇头示意今天白天是否有爪牙发起过提名。",
        "nightOrder": {
          "first": null,
          "other": 59
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "oracle",
        "name": "神谕者",
        "nameEn": "Oracle",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "每个夜晚*，你会得知有多少名死亡的玩家是邪恶的。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/oracle.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "给他展示数字手势来告诉他当前已死亡的玩家中有多少玩家是邪恶的。",
        "nightOrder": {
          "first": null,
          "other": 60
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "savant",
        "name": "博学者",
        "nameEn": "Savant",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "每个白天，你可以私下拜访说书人以得知两条信息：一个是正确的，一个是错误的。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/savant.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "seamstress",
        "name": "女裁缝",
        "nameEn": "Seamstress",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "每局游戏限一次，在夜晚时，你可以选择除你以外的两名玩家：你会得知他们是否为同一阵营。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/seamstress.png",
        "setup": false,
        "reminders": [
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "女裁缝可以选择除自己以外的两名玩家。如果她这么做了，对她点头或摇头示意这两名玩家是否为同一阵营，随后标记女裁缝失去能力。之后的夜晚无需再唤醒女裁缝。",
        "otherNightReminder": "女裁缝可以选择除自己以外的两名玩家。如果她这么做了，对她点头或摇头示意这两名玩家是否为同一阵营，随后标记女裁缝失去能力。之后的夜晚无需再唤醒女裁缝。",
        "nightOrder": {
          "first": 42,
          "other": 61
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "philosopher",
        "name": "哲学家",
        "nameEn": "Philosopher",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "每局游戏限一次，在夜晚时，你可以选择一个善良角色：你获得该角色的能力。如果这个角色在场，他醉酒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/philosopher.png",
        "setup": false,
        "reminders": [
          "醉酒"
        ],
        "remindersGlobal": [
          "是哲学家"
        ],
        "firstNightReminder": "哲学家可以选择一个角色。如果选择的角色不在场，将哲学家的角色标题替换成对应角色，并标记“是哲学家”，否则标记该角色对应的玩家醉酒。从现在开始，你需要以哲学家获得能力的那种角色的行动方式来唤醒哲学家。",
        "otherNightReminder": "哲学家可以选择一个角色。如果选择的角色不在场，将哲学家的角色标题替换成对应角色，并标记“是哲学家”，否则标记该角色对应的玩家醉酒。从现在开始，你需要以哲学家获得能力的那种角色的行动方式来唤醒哲学家。",
        "nightOrder": {
          "first": 2,
          "other": 2
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "artist",
        "name": "艺术家",
        "nameEn": "Artist",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "每局游戏限一次，在白天时，你可以私下询问说书人一个是非问题，你会得知该问题的答案。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/artist.png",
        "setup": false,
        "reminders": [
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "juggler",
        "name": "杂耍艺人",
        "nameEn": "Juggler",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "在你的首个白天，你可以公开猜测任意玩家的角色最多五次。在当晚，你会得知猜测正确的角色数量。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/juggler.png",
        "setup": false,
        "reminders": [
          "猜测正确"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "给他展示数字手势来告诉他他当天白天猜测正确的次数。",
        "nightOrder": {
          "first": null,
          "other": 62
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "sage",
        "name": "贤者",
        "nameEn": "Sage",
        "edition": "bmr",
        "team": "townsfolk",
        "ability": "如果恶魔杀死了你，在当晚你会被唤醒并得知两名玩家，其中一名是杀死你的那个恶魔。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/sage.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "如果恶魔杀死了贤者，唤醒贤者并指向两名玩家，其中一名玩家是杀死他的恶魔。",
        "nightOrder": {
          "first": null,
          "other": 43
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "mutant",
        "name": "畸形秀演员",
        "nameEn": "Mutant",
        "edition": "bmr",
        "team": "outsider",
        "ability": "如果你“疯狂”地证明自己是外来者，你可能被处决。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/mutant.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "sweetheart",
        "name": "心上人",
        "nameEn": "Sweetheart",
        "edition": "bmr",
        "team": "outsider",
        "ability": "当你死亡时，会有一名玩家开始醉酒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/sweetheart.png",
        "setup": false,
        "reminders": [
          "醉酒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "如果心上人死亡，会有一名玩家立刻醉酒。如果你还没有让这件事情发生，那么现在为任意一位玩家放置醉酒标记。",
        "nightOrder": {
          "first": null,
          "other": 41
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "barber",
        "name": "理发师",
        "nameEn": "Barber",
        "edition": "bmr",
        "team": "outsider",
        "ability": "如果你死亡，在当晚恶魔可以选择两名玩家（不能选择其他恶魔）交换角色。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/barber.png",
        "setup": false,
        "reminders": [
          "今晚理发"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "如果理发师今天死亡了，唤醒恶魔并展示“该角色的效果对你生效”信息标记和理发师角色标记。如果恶魔选择了两名玩家，将这两名玩家分别独自唤醒。对他们展示“你是”信息标记和他们的新角色标记。",
        "nightOrder": {
          "first": null,
          "other": 40
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "klutz",
        "name": "呆瓜",
        "nameEn": "Klutz",
        "edition": "bmr",
        "team": "outsider",
        "ability": "当你得知你死亡时，你要公开选择一名存活的玩家：如果他是邪恶的，你的阵营落败。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/klutz.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "eviltwin",
        "name": "镜像双子",
        "nameEn": "Evil Twin",
        "edition": "bmr",
        "team": "minion",
        "ability": "你与一名对立阵营的玩家互相知道对方是什么角色。如果其中善良玩家被处决，邪恶阵营获胜。如果你们都存活，善良阵营无法获胜。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/evil_twin.png",
        "setup": false,
        "reminders": [
          "对立双子"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "唤醒镜像双子和他的对立双子，让他们进行眼神接触。对镜像双子展示对立双子的角色标记，并对对立双子展示镜像双子的角色标记。",
        "otherNightReminder": "",
        "nightOrder": {
          "first": 23,
          "other": null
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "witch",
        "name": "女巫",
        "nameEn": "Witch",
        "edition": "bmr",
        "team": "minion",
        "ability": "每个夜晚，你要选择一名玩家：如果他明天白天发起提名，他死亡。如果只有三名存活的玩家，你失去此能力。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/witch.png",
        "setup": false,
        "reminders": [
          "被诅咒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让女巫选择一名玩家。标记那名玩家被诅咒。",
        "otherNightReminder": "让女巫选择一名玩家。标记那名玩家被诅咒。",
        "nightOrder": {
          "first": 24,
          "other": 15
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "cerenovus",
        "name": "洗脑师",
        "nameEn": "Cerenovus",
        "edition": "bmr",
        "team": "minion",
        "ability": "每个夜晚，你要选择一名玩家和一个善良角色。他明天白天和夜晚需要“疯狂”地证明自己是这个角色，不然他可能被处决。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/cerenovus.png",
        "setup": false,
        "reminders": [
          "疯狂"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让洗脑师选择一名玩家和一个善良角色。标记那名玩家疯狂。让洗脑师重新入睡。唤醒洗脑师的目标。对这名玩家展示“该角色的能力对你生效”信息标记，洗脑师角色标记，该玩家需要疯狂证明的角色标记。",
        "otherNightReminder": "让洗脑师选择一名玩家和一个善良角色。标记那名玩家疯狂。让洗脑师重新入睡。唤醒洗脑师的目标。对这名玩家展示“该角色的能力对你生效”信息标记，洗脑师角色标记，该玩家需要疯狂证明的角色标记。",
        "nightOrder": {
          "first": 25,
          "other": 16
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "pithag",
        "name": "麻脸巫婆",
        "nameEn": "Pit-Hag",
        "edition": "bmr",
        "team": "minion",
        "ability": "每个夜晚*，你要选择一名玩家和一个角色，如果该角色不在场，他变成该角色。如果因此创造了一个恶魔，当晚的死亡由说书人决定。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/pit-hag.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让麻脸巫婆选择一名玩家和一个角色。如果她选择的角色不在场：让麻脸巫婆重新入睡。唤醒她的目标玩家。对该玩家展示“你是”信息标记和他的新角色标记。",
        "nightOrder": {
          "first": null,
          "other": 8
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "fanggu",
        "name": "方古",
        "nameEn": "Fang Gu",
        "edition": "bmr",
        "team": "demon",
        "ability": "每个夜晚*，你要选择一名玩家：他死亡。被该能力杀死的外来者改为变成邪恶的方古且你代替他死亡，但每局游戏仅能成功转化一次。[+1外来者]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/fang_gu.png",
        "setup": true,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [
          "限一次"
        ],
        "firstNightReminder": "",
        "otherNightReminder": "让方古选择一名玩家。标记那名玩家死亡。如果他选择了外来者，且“首次”标记未放置在魔典中：用备用的方古角色标记替换那名外来者的角色标记。让方古重新入睡。唤醒方古的目标玩家。对该玩家展示“你是”信息标记和方古角色标记，并用拇指向下代表他阵营变为邪恶。将“首次”标记放置在魔典中。标记原本的方古玩家死亡，且他选择的玩家不会被标记为死亡。",
        "nightOrder": {
          "first": null,
          "other": 29
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "vigormortis",
        "name": "亡骨魔",
        "nameEn": "Vigormortis",
        "edition": "bmr",
        "team": "demon",
        "ability": "每个夜晚*，你要选择一名玩家：他死亡。被你杀死的爪牙保留他的能力，且与他邻近的两名镇民之一中毒。[-1外来者]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/vigormortis.png",
        "setup": true,
        "reminders": [
          "死亡",
          "保留能力",
          "中毒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让亡骨魔选择一名玩家。标记那名玩家死亡。如果该玩家是爪牙，标记该玩家保留能力，并标记与该玩家邻近的镇民玩家之一中毒。",
        "nightOrder": {
          "first": null,
          "other": 32
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "nodashii",
        "name": "诺-达鲺",
        "nameEn": "No Dashii",
        "edition": "bmr",
        "team": "demon",
        "ability": "每个夜晚*，你要选择一名玩家：他死亡。与你邻近的两名镇民中毒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/no_dashii.png",
        "setup": false,
        "reminders": [
          "死亡",
          "中毒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让诺-达鲺选择一名玩家。标记那名玩家死亡。",
        "nightOrder": {
          "first": null,
          "other": 30
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "vortox",
        "name": "涡流",
        "nameEn": "Vortox",
        "edition": "bmr",
        "team": "demon",
        "ability": "每个夜晚*，你要选择一名玩家：他死亡。镇民玩家的能力都会产生错误信息。如果白天没人被处决，邪恶阵营获胜。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/vortox.png",
        "setup": false,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让涡流选择一名玩家。标记那名玩家死亡。",
        "nightOrder": {
          "first": null,
          "other": 31
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      }
    ],
    "fabled": []
  },
  "carnival": {
    "id": "carnival",
    "meta": {
      "name": "夜半狂欢",
      "logo": "/script-assets/scripts/midnight-carnival-bff2af7bb54a.png",
      "author": "Zets",
      "description": ""
    },
    "roles": [
      {
        "id": "deviant",
        "name": "怪咖",
        "nameEn": "Deviant",
        "edition": "carnival",
        "team": "traveler",
        "ability": "如果你表现得很有趣，当天你不能被流放。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/deviant.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "judge",
        "name": "法官",
        "nameEn": "Judge",
        "edition": "carnival",
        "team": "traveler",
        "ability": "每局游戏限一次，如果其他玩家发起了提名，你可以选择让本次提名直接执行处决或让投票无效。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/judge.png",
        "setup": false,
        "reminders": [
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "harlot",
        "name": "流莺",
        "nameEn": "Harlot",
        "edition": "carnival",
        "team": "traveler",
        "ability": "每个夜晚*，你要选择一名存活的玩家：如果他同意，你会得知他的角色，但是你们两个可能同时死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/harlot.png",
        "setup": false,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "流莺选择一名玩家，将其唤醒，那名玩家选择同意或拒绝。如果同意，将他的角色标记展示给流莺看。然后说书人可以决定两名玩家是否会一起死去。",
        "nightOrder": {
          "first": null,
          "other": 1
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "bureaucrat",
        "name": "官员",
        "nameEn": "Bureaucrat",
        "edition": "carnival",
        "team": "traveler",
        "ability": "每个夜晚，你要选择除你以外的一名玩家：明天白天，他的投票算作三票。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/bureaucrat.png",
        "setup": false,
        "reminders": [
          "3票"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "官员指向一名玩家。将3票标记放在那名玩家旁。",
        "otherNightReminder": "官员指向一名玩家。将3票标记放在那名玩家旁。",
        "nightOrder": {
          "first": 1,
          "other": 1
        },
        "wake": "select",
        "conditional": null,
        "py": ""
      },
      {
        "id": "noble",
        "name": "贵族",
        "nameEn": "Noble",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "在你的首个夜晚，你会得知三名玩家：其中有且只有一名玩家是邪恶的。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/noble.png",
        "setup": false,
        "reminders": [
          "被得知"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "以任意顺序指向三名玩家，其中一名邪恶。",
        "otherNightReminder": "",
        "nightOrder": {
          "first": 43,
          "other": null
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "balloonist",
        "name": "气球驾驶员",
        "nameEn": "Balloonist",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "每个夜晚，你会得知一名不同角色类型的玩家，直到场上所有的角色类型你都得知过一次。[+1 外来者]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/balloonist.png",
        "setup": true,
        "reminders": [
          "得知镇民",
          "得知外来者",
          "得知爪牙",
          "得知恶魔",
          "得知旅行者"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "选择一种角色类型，并告知其一个符合该类型的玩家。在该玩家旁边标记已被知晓。",
        "otherNightReminder": "选择一种尚未被气球驾驶员知晓的角色类型，并告知其一个符合该类型的玩家。在该玩家旁边标记已被知晓。如果所有类型均已被知晓或无该种类型，气球驾驶员不会醒来。",
        "nightOrder": {
          "first": 44,
          "other": 63
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "snakecharmer",
        "name": "舞蛇人",
        "nameEn": "Snake Charmer",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "每个夜晚，你要选择一名存活的玩家：如果你选中了恶魔，你和他交换角色和阵营，然后他中毒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/snake_charmer.png",
        "setup": false,
        "reminders": [
          "中毒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让舞蛇人选择一名玩家。如果舞蛇人选中了恶魔：展示“你是”信息标记和恶魔角色标记。用拇指向下代表他阵营变为邪恶。在魔典中交换舞蛇人和恶魔的角色标记。让原来的舞蛇人重新入睡。唤醒原来的恶魔。对老恶魔展示“你是”信息标记和舞蛇人角色标记，并用拇指向上代表他阵营变为善良。",
        "otherNightReminder": "让舞蛇人选择一名玩家。如果舞蛇人选中了恶魔：展示“你是”信息标记和恶魔角色标记。用拇指向下代表他阵营变为邪恶。在魔典中交换舞蛇人和恶魔的角色标记。让原来的舞蛇人重新入睡。唤醒原来的恶魔。对老恶魔展示“你是”信息标记和舞蛇人角色标记，并用拇指向上代表他阵营变为善良。",
        "nightOrder": {
          "first": 20,
          "other": 12
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "savant",
        "name": "博学者",
        "nameEn": "Savant",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "每个白天，你可以私下询问说书人以得知两条信息：一个是正确的，一个是错误的。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/savant.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "amnesiac",
        "name": "失忆者",
        "nameEn": "Amnesiac",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "你不知道你的能力是什么。每个白天你可以找说书人猜测一次，你会得知你的猜测有多准确。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/amnesiac.png",
        "setup": false,
        "reminders": [
          "？"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "决定失忆者的能力。如果失忆者的能力会让他在今晚醒来：唤醒他并执行其能力。",
        "otherNightReminder": "如果失忆者的能力会让他在今晚醒来：唤醒他并执行其能力。",
        "nightOrder": {
          "first": 12,
          "other": 5
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "engineer",
        "name": "工程师",
        "nameEn": "Engineer",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "每局游戏限一次，在夜晚时，你可以选择让恶魔变成你选择的恶魔角色，或让所有爪牙变成你选择的爪牙角色。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/engineer.png",
        "setup": false,
        "reminders": [
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "工程师选择不使用能力，或在剧本列表中选择恶魔或爪牙角色。如果他选择爪牙角色，则需要选择对应数量的爪牙。然后将这些玩家依次唤醒，并告知他们变成了什么角色。",
        "otherNightReminder": "工程师选择不使用能力，或在剧本列表中选择恶魔或爪牙角色。如果他选择爪牙角色，则需要选择对应数量的爪牙。然后将这些玩家依次唤醒，并告知他们变成了什么角色。",
        "nightOrder": {
          "first": 13,
          "other": 6
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "huntsman",
        "name": "巡山人",
        "nameEn": "Huntsman",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "每局游戏限一次，在夜晚时，你可以选择一名存活的玩家：如果你选中了落难少女，她会变成一个不在场的镇民角色。[+落难少女]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/huntsman.png",
        "setup": true,
        "reminders": [
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "巡山人选择不使用能力，或指向一名玩家。如果他指向了落难少女，则为落难少女安排一个新的不在场镇民角色，将其唤醒并告知她新的角色。",
        "otherNightReminder": "巡山人选择不使用能力，或指向一名玩家。如果他指向了落难少女，则为落难少女安排一个新的不在场镇民角色，将其唤醒并告知她新的角色。",
        "nightOrder": {
          "first": 30,
          "other": 51
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "professor",
        "name": "教授",
        "nameEn": "Professor",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "每局游戏限一次，在夜晚时*，你可以选择一名死亡的玩家：如果他是镇民，你会将他起死回生。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/professor.png",
        "setup": false,
        "reminders": [
          "复活",
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "教授可以选择一名死亡玩家。如果他这么做了，标记教授失去能力，然后如果那名玩家是镇民，标记那名玩家被复活。之后的夜晚无需再唤醒教授。",
        "nightOrder": {
          "first": null,
          "other": 45
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "fisherman",
        "name": "渔夫",
        "nameEn": "Fisherman",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "每局游戏限一次，在白天时，你可以让说书人给你一些能帮助你的阵营获胜的建议。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/fisherman.png",
        "setup": false,
        "reminders": [
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "farmer",
        "name": "农夫",
        "nameEn": "Farmer",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "如果你在夜晚死亡，一名存活的善良玩家会变成农夫。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/farmer.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "如果农民在夜晚死去，则选择另一位善良玩家成为农民。唤醒这名玩家，并告知他成为了农民。",
        "nightOrder": {
          "first": null,
          "other": 46
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "poppygrower",
        "name": "罂粟种植者",
        "nameEn": "Poppy Grower",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "爪牙和恶魔互相不认识。如果你死亡，当晚他们会互相认识。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/poppy_grower.png",
        "setup": false,
        "reminders": [
          "邪恶角色互认"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "不要让恶魔和爪牙相认。",
        "otherNightReminder": "如果罂粟种植者死亡，安排恶魔和爪牙相认环节。",
        "nightOrder": {
          "first": 4,
          "other": 3
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "cannibal",
        "name": "食人族",
        "nameEn": "Cannibal",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "你拥有上个死于处决的玩家的能力。如果该玩家属于邪恶阵营，你中毒直到下个善良玩家死于处决。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/cannibal.png",
        "setup": false,
        "reminders": [
          "中毒",
          "死于处决"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "atheist",
        "name": "无神论者",
        "nameEn": "Atheist",
        "edition": "carnival",
        "team": "townsfolk",
        "ability": "说书人可以打破游戏规则。如果说书人被处决，善良阵营获胜，即使你已死亡。[无邪恶角色在场]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/atheist.png",
        "setup": true,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "damsel",
        "name": "落难少女",
        "nameEn": "Damsel",
        "edition": "carnival",
        "team": "outsider",
        "ability": "所有爪牙都知道落难少女在场。每局游戏限一次，任意爪牙可以公开猜测你是落难少女，如果猜对，你的阵营落败。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/damsel.png",
        "setup": false,
        "reminders": [
          "已被猜测"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "唤醒所有爪牙，并告知他们场中有落难少女。",
        "otherNightReminder": "如果被巡山人选中，唤醒并为其展示新角色。",
        "nightOrder": {
          "first": 31,
          "other": 52
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "drunk",
        "name": "酒鬼",
        "nameEn": "Drunk",
        "edition": "carnival",
        "team": "outsider",
        "ability": "你不知道你是酒鬼。你以为你是一个镇民角色，但其实你不是。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/drunk.png",
        "setup": true,
        "reminders": [],
        "remindersGlobal": [
          "是酒鬼"
        ],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "golem",
        "name": "魔像",
        "nameEn": "Golem",
        "edition": "carnival",
        "team": "outsider",
        "ability": "每局游戏你只能发起提名一次。当你发起提名时，如果被你提名的玩家不是恶魔，他死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/golem.png",
        "setup": false,
        "reminders": [
          "无法提名"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "barber",
        "name": "理发师",
        "nameEn": "Barber",
        "edition": "carnival",
        "team": "outsider",
        "ability": "如果你死亡，在当晚恶魔可以选择两名玩家（不能选择其他恶魔）交换角色。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/barber.png",
        "setup": false,
        "reminders": [
          "今晚理发"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "如果理发师今天死亡了，唤醒恶魔并展示“该角色的效果对你生效”信息标记和理发师角色标记。如果恶魔选择了两名玩家，将这两名玩家分别独自唤醒。对他们展示“你是”信息标记和他们的新角色标记。",
        "nightOrder": {
          "first": null,
          "other": 40
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "mezepheles",
        "name": "灵言师",
        "nameEn": "Mezepheles",
        "edition": "carnival",
        "team": "minion",
        "ability": "在你的首个夜晚，你会得知一个关键词。首个说出该关键词的善良玩家会在当晚转变为邪恶阵营。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/mezepheles.png",
        "setup": false,
        "reminders": [
          "邪恶",
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "告诉灵言师他的秘密词语。",
        "otherNightReminder": "唤醒第一个说出灵言师词语的玩家并告知他已经变成邪恶阵营。",
        "nightOrder": {
          "first": 27,
          "other": 19
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "poisoner",
        "name": "投毒者",
        "nameEn": "Poisoner",
        "edition": "carnival",
        "team": "minion",
        "ability": "每个夜晚，你要选择一名玩家：他在当晚和明天白天中毒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/poisoner.png",
        "setup": false,
        "reminders": [
          "中毒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让投毒者选择一名玩家。标记那名玩家中毒。",
        "otherNightReminder": "让投毒者选择一名玩家。标记那名玩家中毒。",
        "nightOrder": {
          "first": 17,
          "other": 8
        },
        "wake": "select",
        "conditional": null,
        "py": ""
      },
      {
        "id": "pithag",
        "name": "麻脸巫婆",
        "nameEn": "Pit-Hag",
        "edition": "carnival",
        "team": "minion",
        "ability": "每个夜晚*，你要选择一名玩家和一个角色，如果该角色不在场，他变成该角色。如果因此创造了一个恶魔，当晚的死亡由说书人决定。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/pit-hag.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让麻脸巫婆选择一名玩家和一个角色。如果她选择的角色不在场：让麻脸巫婆重新入睡。唤醒她的目标玩家。对该玩家展示“你是”信息标记和他的新角色标记。",
        "nightOrder": {
          "first": null,
          "other": 17
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "psychopath",
        "name": "精神病患者",
        "nameEn": "Psychopath",
        "edition": "carnival",
        "team": "minion",
        "ability": "每个白天，在提名开始前，你可以公开选择一名玩家：他死亡。如果你被处决，提名你的玩家需要和你猜拳，只有你输了你才会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/psychopath.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "alhadikhia",
        "name": "哈迪寂亚",
        "nameEn": "Al-Hadikhia",
        "edition": "carnival",
        "team": "demon",
        "ability": "每个夜晚*，你要选择三名玩家（所有玩家都会得知你选了谁）：他们分别秘密决定自己的生死，然后如果他们都存活则都死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/al-hadikhia.png",
        "setup": false,
        "reminders": [
          "1",
          "2",
          "3",
          "选择生",
          "选择死"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "哈迪寂亚选择三名玩家。对所有人宣告第一位玩家，然后唤醒他并让他秘密选择活着还是死去。依次对第二第三位玩家如此做。如果三名玩家都选择活着，他们都死去。",
        "nightOrder": {
          "first": null,
          "other": 33
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "vigormortis",
        "name": "亡骨魔",
        "nameEn": "Vigormortis",
        "edition": "carnival",
        "team": "demon",
        "ability": "每个夜晚*，你要选择一名玩家：他死亡。被你杀死的爪牙保留他的能力，且与他邻近的两名镇民之一中毒。[-1外来者]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/vigormortis.png",
        "setup": true,
        "reminders": [
          "死亡",
          "保留能力",
          "中毒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让亡骨魔选择一名玩家。标记那名玩家死亡。如果该玩家是爪牙，标记该玩家保留能力，并标记与该玩家邻近的镇民玩家之一中毒。",
        "nightOrder": {
          "first": null,
          "other": 32
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      }
    ],
    "fabled": [
      {
        "id": "sentinel",
        "name": "哨兵",
        "nameEn": "Sentinel",
        "team": "fabled",
        "ability": "在初始设置时，可能会额外增加或减少一个外来者。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/sentinel.png",
        "py": "",
        "reminder": null,
        "reminders": []
      },
      {
        "id": "spiritofivory",
        "name": "圣洁之魂",
        "nameEn": "Spirit Of Ivory",
        "team": "fabled",
        "ability": "游戏过程中邪恶玩家的总数最多能比初始设置多一名。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/spirit_of_ivory.png",
        "py": "",
        "reminder": "禁止邪恶",
        "reminders": [
          "禁止邪恶"
        ]
      },
      {
        "id": "djinn",
        "name": "灯神",
        "nameEn": "Djinn",
        "team": "fabled",
        "ability": "使用灯神的相克规则。所有玩家都会知道其内容。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/djinn.png",
        "py": "",
        "reminder": null,
        "reminders": []
      }
    ]
  },
  "wf": {
    "id": "wf",
    "meta": {
      "name": "瓦釜雷鸣",
      "logo": "https://botc.fun/script-assets/scripts/script-cover-ac5b544d7f0cabc8-ccc73e39dff7.png",
      "author": "Emily",
      "description": ""
    },
    "roles": [
      {
        "id": "investigator",
        "name": "调查员",
        "nameEn": "Investigator",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "在你的首个夜晚，你会得知两名玩家和一个爪牙角色：这两名玩家之一是该角色（或者你会得知没有爪牙在场）。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/investigator.png",
        "setup": false,
        "reminders": [
          "爪牙",
          "错误"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "展示那个爪牙角色标记。指向被你标记“爪牙”和“错误”的两名玩家。",
        "otherNightReminder": "",
        "nightOrder": {
          "first": 34,
          "other": null
        },
        "wake": "info",
        "conditional": null,
        "py": ""
      },
      {
        "id": "chef",
        "name": "厨师",
        "nameEn": "Chef",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "在你的首个夜晚，你会得知场上邻座的邪恶玩家有多少对。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/chef.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "给他展示数字手势来告诉他场上邻座邪恶玩家有多少对。",
        "otherNightReminder": "",
        "nightOrder": {
          "first": 35,
          "other": null
        },
        "wake": "info",
        "conditional": null,
        "py": ""
      },
      {
        "id": "grandmother",
        "name": "祖母",
        "nameEn": "Grandmother",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "在你的首个夜晚，你会得知一名善良玩家和他的角色。如果恶魔杀死了他，你也会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/grandmother.png",
        "setup": false,
        "reminders": [
          "孙子",
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "指向她的孙子玩家，并展示该玩家的角色标记。",
        "otherNightReminder": "如果孙子被恶魔杀死，祖母也会一同死亡。标记祖母死亡。",
        "nightOrder": {
          "first": 39,
          "other": 50
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "balloonist",
        "name": "气球驾驶员",
        "nameEn": "Balloonist",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "每个夜晚，你会得知一名与上个夜晚得知的玩家角色类型不同的玩家。[+0~1外来者]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/balloonist.png",
        "setup": true,
        "reminders": [
          "得知"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "唤醒气球驾驶员，对他指向一名玩家。",
        "otherNightReminder": "唤醒气球驾驶员，对他指向一名玩家，这名玩家与之前气球驾驶员上一个夜晚得知过的玩家属于不同的角色类型。",
        "nightOrder": {
          "first": 50,
          "other": 90
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "dreamer",
        "name": "筑梦师",
        "nameEn": "Dreamer",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "每个夜晚，你要选择除你及旅行者以外的一名玩家：你会得知一个善良角色和一个邪恶角色，该玩家是其中一个角色。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/dreamer.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "让筑梦师指向一名玩家。对他展示善良和邪恶的角色标记各一个，其中一个是属于该玩家的角色。",
        "otherNightReminder": "让筑梦师指向一名玩家。对他展示善良和邪恶的角色标记各一个，其中一个是属于该玩家的角色。",
        "nightOrder": {
          "first": 41,
          "other": 57
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "snakecharmer",
        "name": "舞蛇人",
        "nameEn": "Snake Charmer",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "每个夜晚，你要选择一名存活的玩家：如果你选中了恶魔，你和他交换角色和阵营，然后他中毒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/snake_charmer.png",
        "setup": false,
        "reminders": [
          "中毒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让舞蛇人选择一名玩家。如果舞蛇人选中了恶魔：展示“你是”信息标记和恶魔角色标记。用拇指向下代表他阵营变为邪恶。在魔典中交换舞蛇人和恶魔的角色标记。让原来的舞蛇人重新入睡。唤醒原来的恶魔。对老恶魔展示“你是”信息标记和舞蛇人角色标记，并用拇指向上代表他阵营变为善良。",
        "otherNightReminder": "让舞蛇人选择一名玩家。如果舞蛇人选中了恶魔：展示“你是”信息标记和恶魔角色标记。用拇指向下代表他阵营变为邪恶。在魔典中交换舞蛇人和恶魔的角色标记。让原来的舞蛇人重新入睡。唤醒原来的恶魔。对老恶魔展示“你是”信息标记和舞蛇人角色标记，并用拇指向上代表他阵营变为善良。",
        "nightOrder": {
          "first": 20,
          "other": 12
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "fortuneteller",
        "name": "占卜师",
        "nameEn": "Fortune Teller",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "每个夜晚，你要选择两名玩家：你会得知他们之中是否有恶魔。会有一名善良玩家始终被你的能力当作恶魔。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/fortune_teller.png",
        "setup": false,
        "reminders": [
          "干扰项"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让占卜师选择两名玩家。如果其中有恶魔或“干扰项”，点头示意，否则摇头。",
        "otherNightReminder": "让占卜师选择两名玩家。如果其中有恶魔或“干扰项”，点头示意，否则摇头。",
        "nightOrder": {
          "first": 37,
          "other": 54
        },
        "wake": "select2",
        "conditional": null,
        "py": ""
      },
      {
        "id": "gambler",
        "name": "赌徒",
        "nameEn": "Gambler",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "每个夜晚*，你要选择一名玩家并猜测他的角色：如果你猜错了，你会死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/gambler.png",
        "setup": false,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让赌徒选择一名玩家和一个角色。如果赌徒猜错了，标记赌徒死亡。",
        "nightOrder": {
          "first": null,
          "other": 11
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "savant",
        "name": "博学者",
        "nameEn": "Savant",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "每个白天，你可以私下询问说书人以得知两条信息：一个是正确的，一个是错误的。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/savant.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "amnesiac",
        "name": "失忆者",
        "nameEn": "Amnesiac",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "你不知道你的能力是什么。每个白天你可以找说书人猜测一次，你会得知你的猜测有多准确。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/amnesiac.png",
        "setup": false,
        "reminders": [
          "？"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "决定失忆者的能力。如果失忆者的能力会让他在今晚醒来：唤醒他并执行其能力。",
        "otherNightReminder": "如果失忆者的能力会让他在今晚醒来：唤醒他并执行其能力。",
        "nightOrder": {
          "first": 12,
          "other": 5
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "philosopher",
        "name": "哲学家",
        "nameEn": "Philosopher",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "每局游戏限一次，在夜晚时，你可以选择一个善良角色：你获得该角色的能力。如果这个角色在场，他醉酒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/philosopher.png",
        "setup": false,
        "reminders": [
          "醉酒"
        ],
        "remindersGlobal": [
          "是哲学家"
        ],
        "firstNightReminder": "哲学家可以选择一个角色。如果选择的角色不在场，将哲学家的角色标题替换成对应角色，并标记“是哲学家”，否则标记该角色对应的玩家醉酒。从现在开始，你需要以哲学家获得能力的那种角色的行动方式来唤醒哲学家。",
        "otherNightReminder": "哲学家可以选择一个角色。如果选择的角色不在场，将哲学家的角色标题替换成对应角色，并标记“是哲学家”，否则标记该角色对应的玩家醉酒。从现在开始，你需要以哲学家获得能力的那种角色的行动方式来唤醒哲学家。",
        "nightOrder": {
          "first": 2,
          "other": 2
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "ravenkeeper",
        "name": "守鸦人",
        "nameEn": "Ravenkeeper",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "如果你在夜晚死亡，你会被唤醒，然后你要选择一名玩家：你会得知他的角色。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/ravenkeeper.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "如果守鸦人今晚死亡，唤醒他并让他选择一名玩家。对他展示那名玩家的角色标记。",
        "nightOrder": {
          "first": null,
          "other": 42
        },
        "wake": "select-info",
        "conditional": "ravenkeeper",
        "py": ""
      },
      {
        "id": "cannibal",
        "name": "食人族",
        "nameEn": "Cannibal",
        "edition": "wf",
        "team": "townsfolk",
        "ability": "你拥有上个死于处决的玩家的能力。如果该玩家属于邪恶阵营，你中毒直到下个善良玩家死于处决。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/cannibal.png",
        "setup": false,
        "reminders": [
          "中毒",
          "死于处决"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "drunk",
        "name": "酒鬼",
        "nameEn": "Drunk",
        "edition": "wf",
        "team": "outsider",
        "ability": "你不知道你是酒鬼。你以为你是一个镇民角色，但其实你不是。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/drunk.png",
        "setup": true,
        "reminders": [],
        "remindersGlobal": [
          "是酒鬼"
        ],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "recluse",
        "name": "陌客",
        "nameEn": "Recluse",
        "edition": "wf",
        "team": "outsider",
        "ability": "你可能会被当作邪恶阵营、爪牙角色或恶魔角色，即使你已死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/recluse.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "mutant",
        "name": "畸形秀演员",
        "nameEn": "Mutant",
        "edition": "wf",
        "team": "outsider",
        "ability": "如果你“疯狂”地证明自己是外来者，你可能被处决。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/mutant.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "sweetheart",
        "name": "心上人",
        "nameEn": "Sweetheart",
        "edition": "wf",
        "team": "outsider",
        "ability": "当你死亡时，会有一名玩家开始醉酒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/sweetheart.png",
        "setup": false,
        "reminders": [
          "醉酒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "如果心上人死亡，会有一名玩家立刻醉酒。如果你还没有让这件事情发生，那么现在为任意一位玩家放置醉酒标记。",
        "nightOrder": {
          "first": null,
          "other": 41
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "lunatic",
        "name": "疯子",
        "nameEn": "Lunatic",
        "edition": "wf",
        "team": "outsider",
        "ability": "你以为你是一个恶魔，但其实你不是。恶魔知道你是疯子以及你在每个夜晚选择了哪些玩家。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/lunatic.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [
          "被选择",
          "是疯子",
          "认知爪牙"
        ],
        "firstNightReminder": "如果有七名或更多玩家，唤醒疯子：展示“他们是你的爪牙”信息标记。指向任意对应数量的玩家。展示“这些角色不在场”信息标记。展示三个善良角色。让疯子重新入睡。唤醒恶魔。展示“你是”信息标记和恶魔角色标记。展示“这名玩家是”信息标记和疯子角色标记，然后指向疯子玩家。",
        "otherNightReminder": "做任何需要做的事情来模拟一位恶魔的行动。让疯子重新入睡。唤醒恶魔。对恶魔展示疯子角色标记，并指向疯子玩家，随后是疯子的攻击目标。",
        "nightOrder": {
          "first": 7,
          "other": 21
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "godfather",
        "name": "教父",
        "nameEn": "Godfather",
        "edition": "wf",
        "team": "minion",
        "ability": "在你的首个夜晚，你会得知有哪些外来者角色在场。如果有外来者在白天死亡，你会在当晚被唤醒并且你要选择一名玩家：他死亡。[-1或+1外来者]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/godfather.png",
        "setup": true,
        "reminders": [
          "死于今日",
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "对他展示所有在场的外来者标记。",
        "otherNightReminder": "如果有外来者在今天白天死亡，让教父选择一名玩家。标记那名玩家死亡。",
        "nightOrder": {
          "first": 21,
          "other": 38
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "cerenovus",
        "name": "洗脑师",
        "nameEn": "Cerenovus",
        "edition": "wf",
        "team": "minion",
        "ability": "每个夜晚，你要选择一名玩家和一个善良角色。他明天白天和夜晚需要“疯狂”地证明自己是这个角色，不然他可能被处决。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/cerenovus.png",
        "setup": false,
        "reminders": [
          "疯狂"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "让洗脑师选择一名玩家和一个善良角色。标记那名玩家疯狂。让洗脑师重新入睡。唤醒洗脑师的目标。对这名玩家展示“该角色的能力对你生效”信息标记，洗脑师角色标记，该玩家需要疯狂证明的角色标记。",
        "otherNightReminder": "让洗脑师选择一名玩家和一个善良角色。标记那名玩家疯狂。让洗脑师重新入睡。唤醒洗脑师的目标。对这名玩家展示“该角色的能力对你生效”信息标记，洗脑师角色标记，该玩家需要疯狂证明的角色标记。",
        "nightOrder": {
          "first": 25,
          "other": 16
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "pithag",
        "name": "麻脸巫婆",
        "nameEn": "Pit-Hag",
        "edition": "wf",
        "team": "minion",
        "ability": "每个夜晚*，你要选择一名玩家和一个角色，如果该角色不在场，他变成该角色。如果因此创造了一个恶魔，当晚的死亡由说书人决定。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/pit-hag.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让麻脸巫婆选择一名玩家和一个角色。如果她选择的角色不在场：让麻脸巫婆重新入睡。唤醒她的目标玩家。对该玩家展示“你是”信息标记和他的新角色标记。",
        "nightOrder": {
          "first": null,
          "other": 17
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "widow",
        "name": "寡妇",
        "nameEn": "Widow",
        "edition": "wf",
        "team": "minion",
        "ability": "在你的首个夜晚，你能查看魔典并选择一名玩家：他中毒。随后，始终会有一名善良玩家知道寡妇在场。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/widow.png",
        "setup": false,
        "reminders": [
          "中毒"
        ],
        "remindersGlobal": [
          "被知晓"
        ],
        "firstNightReminder": "给寡妇展示魔典，她想看多久就看多久。等她看完后，让她指向一个玩家。那个玩家中毒。唤醒一名善良玩家，告诉他场上有寡妇。",
        "otherNightReminder": "",
        "nightOrder": {
          "first": 18,
          "other": null
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "fanggu",
        "name": "方古",
        "nameEn": "Fang Gu",
        "edition": "wf",
        "team": "demon",
        "ability": "每个夜晚*，你要选择一名玩家：他死亡。被该能力杀死的外来者改为变成邪恶的方古且你代替他死亡，但每局游戏仅能成功转化一次。[+1外来者]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/fang_gu.png",
        "setup": true,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [
          "限一次"
        ],
        "firstNightReminder": "",
        "otherNightReminder": "让方古选择一名玩家。标记那名玩家死亡。如果他选择了外来者，且“首次”标记未放置在魔典中：用备用的方古角色标记替换那名外来者的角色标记。让方古重新入睡。唤醒方古的目标玩家。对该玩家展示“你是”信息标记和方古角色标记，并用拇指向下代表他阵营变为邪恶。将“首次”标记放置在魔典中。标记原本的方古玩家死亡，且他选择的玩家不会被标记为死亡。",
        "nightOrder": {
          "first": null,
          "other": 29
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "vigormortis",
        "name": "亡骨魔",
        "nameEn": "Vigormortis",
        "edition": "wf",
        "team": "demon",
        "ability": "每个夜晚*，你要选择一名玩家：他死亡。被你杀死的爪牙保留他的能力，且与他邻近的两名镇民之一中毒。[-1外来者]",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/vigormortis.png",
        "setup": true,
        "reminders": [
          "死亡",
          "保留能力",
          "中毒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让亡骨魔选择一名玩家。标记那名玩家死亡。如果该玩家是爪牙，标记该玩家保留能力，并标记与该玩家邻近的镇民玩家之一中毒。",
        "nightOrder": {
          "first": null,
          "other": 32
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "imp",
        "name": "小恶魔",
        "nameEn": "Imp",
        "edition": "wf",
        "team": "demon",
        "ability": "每个夜晚*，你要选择一名玩家：他死亡。如果你以这种方式自杀，一名爪牙会变成小恶魔。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/imp.png",
        "setup": false,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "让小恶魔选择一名玩家。标记那名玩家死亡。如果小恶魔选择了自己：用一个备用的小恶魔标记替换一个存活的爪牙角色标记。让原来的小恶魔重新入睡。唤醒新的小恶魔。对他展示“你是”信息标记，和小恶魔角色标记。",
        "nightOrder": {
          "first": null,
          "other": 24
        },
        "wake": "select",
        "conditional": null,
        "py": ""
      },
      {
        "id": "apprentice",
        "name": "学徒",
        "nameEn": "Apprentice",
        "edition": "wf",
        "team": "traveler",
        "ability": "在你的首个夜晚，如果你是善良的，你会获得一个镇民角色的能力；如果你是邪恶的，你会获得一个爪牙角色的能力。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/apprentice.png",
        "setup": false,
        "reminders": [
          "是学徒"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "对学徒展示一个镇民或爪牙标记。在魔典中，用那个角色标记代替学徒标记，并在一旁标识该玩家是学徒。",
        "otherNightReminder": "",
        "nightOrder": {
          "first": 1,
          "other": null
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "barista",
        "name": "咖啡师",
        "nameEn": "Barista",
        "edition": "wf",
        "team": "traveler",
        "ability": "每个夜晚，直至下个黄昏，由说书人二选一：1）一名玩家解除并免受醉酒和中毒影响，且会得知正确信息；2）一名玩家的能力可以生效两次。该玩家会得知是哪个效果。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/barista.png",
        "setup": false,
        "reminders": [
          "清醒且健康",
          "行动两次"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "说书人选择一名玩家唤醒，并告诉他触发了咖啡师的什么效果。",
        "otherNightReminder": "说书人选择一名玩家唤醒，并告诉他触发了咖啡师的什么效果。",
        "nightOrder": {
          "first": 1,
          "other": 1
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "beggar",
        "name": "乞丐",
        "nameEn": "Beggar",
        "edition": "wf",
        "team": "traveler",
        "ability": "你只能使用投票标记投票。死亡的玩家可以将他的投票标记给你，如果他这么做，你会得知他的阵营。你不会中毒和醉酒。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/beggar.png",
        "setup": false,
        "reminders": [],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "",
        "nightOrder": {
          "first": null,
          "other": null
        },
        "wake": "none",
        "conditional": null,
        "py": ""
      },
      {
        "id": "bonecollector",
        "name": "集骨者",
        "nameEn": "Bone Collector",
        "edition": "wf",
        "team": "traveler",
        "ability": "每局游戏限一次，在夜晚时*，你可以选择一名死亡的玩家：他重新获得能力直到下个黄昏。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/bone_collector.png",
        "setup": false,
        "reminders": [
          "重获能力",
          "失去能力"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "集骨者选择不使用能力，或指向一名死亡玩家。放置恢复能力标记提示，并且该玩家当晚可能会因此醒来并使用能力。",
        "nightOrder": {
          "first": null,
          "other": 1
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      },
      {
        "id": "harlot",
        "name": "流莺",
        "nameEn": "Harlot",
        "edition": "wf",
        "team": "traveler",
        "ability": "每个夜晚*，你要选择一名存活的玩家：如果他同意，你会得知他的角色，但是你们两个可能同时死亡。",
        "flavor": "",
        "image": "https://oss.gstonegames.com/data_file/clocktower/role_icon/harlot.png",
        "setup": false,
        "reminders": [
          "死亡"
        ],
        "remindersGlobal": [],
        "firstNightReminder": "",
        "otherNightReminder": "流莺选择一名玩家，将其唤醒，那名玩家选择同意或拒绝。如果同意，将他的角色标记展示给流莺看。然后说书人可以决定两名玩家是否会一起死去。",
        "nightOrder": {
          "first": null,
          "other": 1
        },
        "wake": "generic",
        "conditional": null,
        "py": ""
      }
    ],
    "fabled": []
  }
};
  Object.keys(SCRIPTS).forEach(function (k) { BOTC.registerScript(SCRIPTS[k]); });
})();
