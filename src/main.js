/* ============================================================
   main.js — 启动入口
   加载顺序：data_tb.js → data_scripts.js → engine.js → rules_bmr.js → ui.js → main.js
   （纯 <script> 标签，无构建步骤，file:// 直接打开亦可运行）
   ============================================================ */
(function () {
  'use strict';
  function boot() {
    if (!window.BOTC || !BOTC.Engine || !BOTC.UI) {
      document.body.innerHTML = '<p style="color:#e5484d;padding:24px">模块加载失败，请检查文件是否完整。</p>';
      return;
    }
    BOTC.UI.init();
    /* 拼音首字母搜索：后台异步加载（localStorage 缓存 → fetch pinyin.txt） */
    if (BOTC.Pinyin) {
      BOTC.Pinyin.init().then(function (ok) {
        console.log('[botc-grimoire] pinyin:', ok ? BOTC.Pinyin.source() + ' (' + BOTC.Pinyin.size() + ' 字)' : '未加载（可在角色选择器内手动选择 pinyin.txt）');
      });
    }
    console.log('[botc-grimoire] ready');
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
