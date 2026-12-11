# agents.md — 项目规则

> 大连寻鲜记 · 山海食集（高级网页设计 I 三级项目）
> 作者：王云鹤　学号：24001060416　时间：2026-12

本文件规定本项目的命名约定、目录约定与代码风格。所有新增代码必须遵守；与本文冲突的旧代码应在改动时同步纠正。

---

## 一、命名约定

本人姓「王」，拼音 `wang`。所有自定义标识符统一以 `wang_` 开头，保证全局唯一、便于检索。

| 类型 | 规则 | 示例 |
| --- | --- | --- |
| CSS 类名 | `wang_` + 组件名 + `__` + 元素名；修饰符用 `--` | `.wang_nav`、`.wang_card__media`、`.wang_btn--solid` |
| CSS 状态类 | `wang_is-` + 状态 | `.wang_is-on`、`.wang_is-open`、`.wang_is-danger` |
| CSS 变量 | `--wang_` + 语义名 | `--wang_paper`、`--wang_ink`、`--wang_accent` |
| HTML id | `wang_` + 驼峰 | `wang_main`、`wang_list`、`wang_bookForm` |
| JS 变量 / 常量 | `wang_` + 下划线命名 | `wang_state`、`wang_api`、`wang_auth`、`WANG_API_BASE` |
| JS 函数 | `wang_` + 动词 + 名词 | `wang_fetch()`、`wang_card()`、`wang_toast()` |
| 数据库表名 | `wang_` + 实体复数 | `wang_users`、`wang_items`、`wang_notes` |
| 数据库字段 | 小写下划线（SQLite 惯例，不加前缀以免可读性变差） | `zone_code`、`in_season`、`created_at` |
| 接口路径 | 小写、复数、RESTful | `/api/items/:id`、`/api/admin/notes` |
| 文件名 | 全小写英文；页面脚本加 `wang_` 前缀 | `wang_home.js`、`wang_admin.js` |

**禁止**：拼音与英文混写、无意义缩写（如 `a1`、`tmp2`）、中文文件名与目录名。

---

## 二、目录约定

```
/                        项目根目录（前后端分离：静态页在根，后端在 server/）
├── index.html           首页（一级），入口固定为 index.html
├── seafood.html         海货列表（二级）
├── detail.html          海货 / 食单详情（三级，URL 传参 ?id=）
├── menu.html            今日食单（二级）
├── notes.html           渔港笔记列表（二级）
├── article.html         笔记详情（三级，URL 传参 ?id=）
├── login.html           登录
├── register.html        注册
├── account.html         我的（个人中心）
├── admin.html           后台管理（单独计算，不计入前台 8 页）
├── 404.html             品牌化错误页
├── styles.css           全站唯一样式表
├── js/                  前端脚本（wang_shared.js 为公共层，其余按页面拆分）
├── assets/
│   ├── img/             本地图片（jpg）
│   ├── icons/           sprite.svg 自绘图标集
│   └── fonts/           本地 woff2 字体子集 + fonts.css
├── server/
│   ├── db.js            SQLite 连接、建表、密码哈希、种子写入
│   └── seed.js          种子数据
├── 24001060416-wangyunhe-interface.md   接口文档
├── 24001060416-wangyunhe-database.md    数据库文档
├── 24001060416-wangyunhe-prompt.md      提示词记录
├── data/                运行时生成 app.db（不入库）
└── server.js            Express 入口：路由、鉴权、静态文件
```

**约定**：前端资源分类存放；后端只放在 `server/` 与 `server.js`；接口 / 数据库 / 提示词等过程文档放项目根目录，以「学号-姓名-类型.md」命名；运行时产物放 `data/` 且不提交。

---

## 三、代码风格

### 通用
- 缩进 2 空格；语句结尾加分号；字符串优先单引号（HTML 属性用双引号）。
- 文件头统一注释，含项目名、作者、学号、时间、文件职责。
- 注释写「为什么」和「不显然的业务规则」，不复述代码。
- 中文注释；文案与界面语言为简体中文。

### CSS
- 属性书写顺序：定位 → 盒模型 → 排版 → 视觉 → 动画。
- 颜色、字号、间距优先用 `--wang_*` 变量，不在组件里重复硬编码同一色值。
- 断点固定三档：`1100px` / `900px` / `640px`，移动优先补丁写在文件末尾对应 `@media` 块中。
- 不使用 `float` 布局；布局以 Flex / Grid 为主。

### JavaScript
- 原生 ES6+，不使用 Vue / React / jQuery / Bootstrap 等任何框架或 UI 库。
- 每个页面脚本用 IIFE 包裹并开启 `'use strict'`，避免污染全局。
- 网络请求一律走 `wang_fetch()`（`js/wang_shared.js`），由它统一附加 `Authorization: Bearer <token>`、统一解析 `{ ok, message, ... }` 响应、统一抛出错误。
- DOM 渲染使用 `textContent` 或转义后再 `innerHTML`，禁止把用户输入直接拼进 HTML。
- 事件绑定用 `addEventListener`；滚动监听优先 `IntersectionObserver`，避免裸 `scroll` 高频回调。

### 后端（Node / Express）
- `'use strict'`；使用 `better-sqlite3` 同步 API。
- 所有 SQL 使用参数绑定（命名参数 `@name` 或 `?`），禁止字符串拼接用户输入。
- 分层：`requireLogin` / `requireAdmin` 中间件负责鉴权；响应统一 `ok()` / `fail()` 两个函数封装。
- 密码使用 `node:crypto` 的 `scrypt` 加盐存储，禁止明文或可逆加密。
- 管理接口一律挂在 `/api/admin/*` 并经过 `requireAdmin`。

### 数据
- 主数据全部由接口返回 JSON 渲染，页面中不写死卡片数据。
- 列表接口统一返回 `{ ok, list, total, page, size, pages }`。

---

## 四、提交约定

- 使用 Conventional Commits 前缀：`feat:` 新功能、`fix:` 修复、`docs:` 文档、`style:` 样式、`refactor:` 重构、`chore:` 杂项。
- 一次提交对应一个可描述的功能点，禁止一次性大提交。
- 例如：`feat: 首页本周到港轮播`、`fix: 详情页图片懒加载错位`。
