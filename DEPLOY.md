# 血染钟楼魔典 · Cloudflare 部署指南

本项目是**纯静态离线应用**（无服务端、无构建步骤），可直接托管到 Cloudflare Pages。

## 一、目录结构

### 多文件结构（当前使用，推荐）

```
blood/                        ← 部署根目录（pages_build_output_dir = "."）
├── index.html                入口（引用均为 ./ 相对路径，任意子路径可部署）
├── style.css                 暗色液态玻璃主题
├── src/
│   ├── pinyin_data.js        完整内置拼音码表（首次打开/离线/file:// 直接可用）
│   ├── pinyin.js             拼音首字母搜索（内置优先，缓存/fetch/本地文件兜底）
│   ├── data_tb.js            《暗流涌动》27 角色官中数据
│   ├── data_scripts.js       《黯月初升》《梦殒春宵》等剧本数据
│   ├── engine.js             游戏引擎（夜序/死亡/胜负）
│   ├── rules_bmr.js          《梦殒春宵》持续状态/变身/信息/夜间审计联动
│   ├── ui.js                 全部界面与交互
│   └── main.js               启动入口
├── pinyin.txt                原始全字库拼音码表（内置码表的兼容兜底）
├── manifest.webmanifest      PWA 清单（可"添加到主屏"）
├── icon.svg                  应用图标
├── sw.js                     Service Worker（版本化离线缓存）
├── wrangler.toml             Wrangler CLI 部署配置
├── _headers                  Cloudflare Pages 响应头（MIME/缓存/UTF-8）
├── server.js                 【仅本地预览用】部署时无需理会，不影响 Pages
└── package.json              【仅本地预览用】同上
```

### 单文件结构（备选，仅在必须只传一个文件时使用）

把 `style.css` 内容放进 `<style>`、把 `src/*.js` 按顺序放进 `<script>`，
`pinyin.txt` 不再随包分发（首次打开用 App 内"选择 pinyin.txt"入口手动导入一次，
之后走 localStorage 缓存）。**不推荐**：单文件约 1.5MB，更新维护困难；
多文件结构在 Pages 上开箱即用，优先使用。

## 二、部署方式 A：Wrangler CLI（一键）

```bash
# 1. 安装并登录（首次）
npm install -g wrangler        # 或全程用 npx wrangler
npx wrangler login             # 浏览器授权 Cloudflare 账号

# 2. 在本目录（blood/）执行部署
npx wrangler pages deploy . --project-name=botc-grimoire

# 完成后会得到 https://botc-grimoire.pages.dev
# 项目已存在时同名自动覆盖发布新版本
```

## 三、部署方式 B：Dashboard 上传 / Git 绑定

**直接上传**：Cloudflare Dashboard → Workers & Pages → Create → Pages →
**Upload assets** → 项目名填 `botc-grimoire` → 把 `blood` 文件夹整个拖进去 → Deploy。

**Git 绑定**（仓库根目录即本站文件时）：
- 构建命令：**留空**（纯静态，无构建步骤）
- 构建输出目录：`/`
- 环境变量：不需要

## 四、绑定自定义域名（如 jonathanmu.xyz 的子域名）

前提：域名已托管在 Cloudflare（NS 指向 Cloudflare）。

1. Pages 项目 → **Custom domains** → **Set up a custom domain**
2. 输入子域名，例如 `blood.jonathanmu.xyz`
3. Cloudflare 自动创建 CNAME 记录并签发证书，几分钟后 https 生效

## 五、更新版本防缓存坑（重要）

1. 每次改完代码准备部署前，**把 `sw.js` 顶部的 `VERSION` 改成新值**
   （例如 `v2026.11.24.1`）。激活时自动删除全部旧缓存。
2. `_headers` 已配置 `sw.js` 与 `index.html` 不缓存，其余资源短缓存，
   正常情况下部署后刷新一次即新版本；手机/平板极端情况下多刷新一次即可。
3. 玩家设备上的对局存档在 `localStorage`，清缓存**不会**丢存档。

## 六、部署后验证清单

- [ ] 打开 `https://<项目>.pages.dev`，配板→入夜→白天流程正常
- [ ] DevTools → Application → Service Workers 显示已注册
- [ ] Application → Cache Storage 出现 `botc-grimoire-v1.1.0`，含 `pinyin_data.js` 与 `rules_bmr.js`
- [ ] 角色选择器输入 `xyf` 能搜到"洗衣妇"（内置拼音表加载成功，无网络也可）
- [ ] 开一局后断网刷新，页面仍可打开（离线缓存生效）
- [ ] 手机浏览器"添加到主屏"后图标/启动画面正常
