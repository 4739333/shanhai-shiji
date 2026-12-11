# 大连寻鲜记 · 山海食集

一间按潮汐排菜单的海边食集的网站。课程作业实现：**9 个前台页面 + 1 个后台管理页 + Node/Express/SQLite 后端**。

- 仓库地址：<https://github.com/4739333/shanhai-shiji>
- 前台首页 <http://localhost:0416/index.html>
- 后台管理 <http://localhost:0416/admin.html>
- 接口自检 <http://localhost:0416/api/health>

---

## 一、怎么跑起来

```bash
npm install      # 已装过可跳过（node_modules 已在目录里）
npm start        # 或 node server.js
```

然后打开 <http://localhost:0416/index.html>。默认端口 0416（即 416），可用 `PORT=4000 npm start` 改。

> 不建议直接双击 html：页面要调接口，必须通过本地服务访问。数据库 `data/app.db` 首次启动会自动建表并写入种子数据；删掉它会重新生成。

### 演示账号

| 角色 | 手机号 | 密码 | 能做什么 |
| --- | --- | --- | --- |
| 管理员 | 13800000000 | 123456 | 进后台，增删改海货/食单/笔记，管评论和预订 |
| 普通用户 | 13900000000 | 123456 | 收藏、点赞、评论、看自己的预订 |

注册页可以自己注册新账号（写进数据库，密码用 scrypt 加盐存）。

---

## 二、页面清单（9 + 1）

| # | 页面 | 文件 | 层级 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | 首页 | `index.html` | 一级 | 场景首屏、本周到港轮播、潮间带剖面、食单预览、笔记、留位表单 |
| 2 | 海货列表 | `seafood.html` | 二级 | 按水深筛选、搜索、排序、分页加载、最近浏览 |
| 3 | 海货 / 食单详情 | `detail.html?id=1` | 三级 | **URL 传 id 加载**：图集轮播、分栏、收藏、点赞、评论、相关推荐 |
| 4 | 今日食单 | `menu.html` | 二级 | 按主料筛选、售完状态、席位卡片 |
| 5 | 渔港笔记 | `notes.html` | 二级 | 栏目筛选、搜索、翻页 |
| 6 | 笔记详情 | `article.html?id=1` | 三级 | **URL 传 id 加载**：正文分段、首字下沉、延伸阅读 |
| 7 | 登录 | `login.html` | — | 表单校验、接口登录、`?next=` 回跳 |
| 8 | 注册 | `register.html` | — | 四次校验、重复手机号提示 |
| 9 | 我的 | `account.html` | — | 资料修改、头像色、改密码、收藏、评论、预订 |
| 10 | 后台管理 | `admin.html` | 后台 | 仪表盘；海货与食单 / 笔记 / 用户三个实体完整增删改查；评论审核；预订确认。列表全部带搜索与分页 |
| — | 404 | `404.html` | — | 品牌化错误页 |

首页 → 列表 → 详情 → 登录 → 我的，各页之间都有导航和页脚互链，任何一页都能返回。

---

## 三、技术栈与目录

```
server.js              Express 入口：路由、鉴权、静态文件
server/db.js           SQLite 连接、建表、种子、密码哈希
server/seed.js         种子数据（分区、12 个条目、4 篇笔记、3 个账号）
data/app.db            运行时生成的数据库（可删除重建）
index.html …           10 个页面
styles.css             全站样式（类名统一 wang_ 前缀）
js/wang_shared.js      接口封装、登录态、搜索面板、提示、卡片渲染
js/wang_home.js        首页
js/wang_list.js        列表
js/wang_detail.js      详情
js/wang_menu.js        食单
js/wang_notes.js       笔记列表
js/wang_article.js     笔记详情
js/wang_auth.js        登录/注册
js/wang_account.js     我的
js/wang_admin.js       后台
assets/img/            15 张本地图片
assets/fonts/          本地字体（Noto Serif SC / Noto Sans SC / Noto Sans Mono 的 woff2 子集）
assets/iconfont/ iconfont 图标库（28 个独立 SVG + sprite.svg 雪碧图）
24001060416-wangyunhe-interface.md   接口文档
24001060416-wangyunhe-database.md    数据库文档
24001060416-wangyunhe-prompt.md      提示词记录
```

技术选择：**路径 A** —— 真实后端 + 真实数据库。Node 18+、Express 4、better-sqlite3（SQLite 单文件库）、node:crypto 的 scrypt 做密码哈希、随机 token + sessions 表做登录态。没有用任何前端框架，原生 JS + fetch。

---

## 四、接口（≥5 个，实际 20+）

必须的三类都实现了，另外补了登录、收藏、点赞、评论、预订和整套后台接口。完整参数与返回见 [`24001060416-wangyunhe-interface.md`](24001060416-wangyunhe-interface.md)。

| 类型 | 方法 | 路径 |
| --- | --- | --- |
| 列表 | GET | `/api/items?type=&zone=&q=&sort=&page=&size=` |
| 详情 | GET | `/api/items/:id` |
| 搜索 | GET | `/api/search?q=` |
| 分区 | GET | `/api/zones` |
| 笔记列表 / 详情 | GET | `/api/notes`、`/api/notes/:id` |
| 注册 / 登录 / 登出 | POST | `/api/auth/register`、`/api/auth/login`、`/api/auth/logout` |
| 当前用户 / 改资料 | GET / PATCH | `/api/auth/me` |
| 收藏 / 点赞 | POST | `/api/items/:id/favorite`、`/api/items/:id/like` |
| 评论 | GET / POST | `/api/items/:id/comments` |
| 预订 | POST | `/api/bookings` |
| 我的收藏 / 评论 / 预订 | GET | `/api/me/favorites`、`/api/me/comments`、`/api/me/bookings` |
| 后台 | GET/POST/PUT/DELETE | `/api/admin/items`、`/api/admin/notes`、`/api/admin/users`（三个实体完整 CRUD，均带 `q` + `page` + `size`）；`/api/admin/comments`、`/api/admin/bookings` 审核；`/api/admin/overview` 仪表盘 |

主数据（列表、详情、笔记、首页轮播）全部由接口返回的 JSON 渲染，页面里没有写死的卡片。

---

## 五、后台（作业第 7 条）

- **登录注册**：复用全站登录/注册，管理员账号带 `role = admin`。
- **三个完整实体**：海货与食单、笔记、用户。每个都能**增、删、改、查（列表）**，列表都带**搜索**和**分页**（`page` / `size`，返回 `pages`）。
- **覆盖主要内容**：条目表单覆盖价格、库存、状态、时令、渔法、图集、正文、步骤；笔记表单覆盖栏目、封面、摘要、正文；用户表单覆盖称呼、手机、密码、角色、头像色、简介。
- **拦截**：所有 `/api/admin/*` 走 `requireAdmin`，未登录 401，非管理员 403。前端未登录访问 `admin.html` 直接跳登录并带 `?next=`。
- **仪表盘**：四项计数、最近预订/评论、分区分布堆叠柱状图（本地 ECharts 渲染，数据来自统计接口）。

## 六、JavaScript 效果（≥6 个，实际 10 个）

1. **轮播图** —— 首页「本周到港」三图轮播（按钮、圆点、触摸滑动、响应式每屏数量）；详情页图集轮播（缩略图、左右键）。
2. **Tab 选项卡** —— 详情页三分栏（来路 / 从水里到桌上 / 时令与吃法）；「我的」四个面板；后台六个视图切换。
3. **onscroll** —— 导航栏滚动变实、返回顶部按钮出现、内容渐入（IntersectionObserver，不是裸 scroll 监听）。
4. **本地存储** —— 登录 token（localStorage）；「最近看过」记录（localStorage，列表页可清空）。
5. **表单校验** —— 登录、注册、留位、改资料、改密码、后台表单，逐字段就地报错。
6. **搜索过滤** —— 顶栏全局搜索（防抖 + 实时结果）、列表页关键字过滤、笔记搜索、后台搜索。
7. **分页 / 加载更多** —— 海货列表、笔记列表。
8. **收藏与点赞** —— 乐观更新，未登录自动跳登录并回跳。
9. **评论** —— 发布后立即插入列表，长度校验。
10. **模态框 / 抽屉** —— 后台编辑弹窗，移动端全屏菜单。

---

## 七、资源与图标

- **图片**：15 张全部在 `assets/img/`，jpg，来自图像生成后裁切调色，没有外链，也没有用带文字的截图充当配图。
- **字体**：Noto Serif SC / Noto Sans SC / Noto Sans Mono，按 unicode-range 拆成本地 woff2 子集，`assets/fonts/fonts.css` 引用，断网也不掉版式。
- **图标**：`assets/iconfont/` 共 28 个线性图标，全部来自 [iconfont.cn](https://www.iconfont.cn) 图标库（本地下载的 SVG，非 CDN 引用）。目录内每个图标有独立 SVG 文件（`i-wave.svg`、`i-search.svg` 等），同时提供 `sprite.svg` 雪碧图供页面 `<use href="...#id">` 引用。使用位置：导航栏、卡片收藏按钮、详情操作、页脚、后台侧栏与表格操作列（远超 3 处），没有使用 emoji。

---

## 八、命名规范

全站 CSS 选择器、HTML id、JS 变量与函数统一以 `wang_` 开头（本人姓王）：

- 类名：`.wang_nav`、`.wang_card__media`、`.wang_btn--solid`、`.wang_is-on`（状态类写作 `.is-on`，挂在 `wang_` 前缀的组件内）
- id：`wang_main`、`wang_list`、`wang_bookForm`、`wang_searchpanel`
- JS：`wang_api`、`wang_auth`、`wang_state`、`wang_card()`、`wang_toast()`
- CSS 变量：`--wang_paper`、`--wang_ink`、`--wang_accent`

---

## 九、原型与页面相似度说明

本项目走**原创原型**路径：选题自拟，首页与各页版式由本人先出原型稿，再按原型实现，报告 2.1.1 附原型稿与实现图对照。

版式取向上参考了食物类刊物网页的编辑式（editorial）语言——衬线大标题压在画面留白处、细分隔线划分层级、大图打底、下方内容用多栏栅格；但信息架构、栅格尺寸、组件与配色均为自有设计，不复制任何具体站点。设计语汇与实现之间的对应关系：

| 原型中的决定 | 实现位置 |
| --- | --- |
| 首屏全幅图 + 左下角标题块，标题压在水天线下方 | `index.html` `.wang_hero` |
| 内容区 1200px 栅格，左栏 1/4 放编号与栏目名，右栏放正文 | `.wang_sechead` + `.wang_wrap` |
| 五段水深剖面作为二级导航，点击切换下方条目 | `.wang_zone` + `#wang_zonetabs` |
| 卡片统一 4:3 图 + 名称 / 别名 / 价格 / 两个标签 | `wang_card()` in `js/wang_shared.js` |

---

## 十、已知限制

- 短信是模拟的，只写库不发短信；支付/下单没有做，留位不收费。
- 图片是生成图，不是真实店铺照片；数据为虚构。
- 后台没有做富文本编辑器，笔记正文用空行分段。
- 适配到 390 / 768 / 1024 / 1440，IE 不支持。
