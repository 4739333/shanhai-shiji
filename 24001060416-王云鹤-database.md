# 数据库文档

- 引擎：SQLite 3（通过 better-sqlite3 访问，单文件 `data/app.db`）
- 首次启动自动建表并写入种子数据（`server/db.js` + `server/seed.js`）
- 外键开启，`journal_mode = WAL`
- 密码：`scrypt(password, salt, 32)`，存成 `salt:hash`，不存明文
- 时间：ISO 8601 字符串（`2026-11-30T07:44:41.813Z`）

```
wang_users ──< wang_sessions
  │
  ├──< wang_favorites >── wang_items
  ├──< wang_likes >────── wang_items
  ├──< wang_comments >─── wang_items
  └──< wang_bookings
wang_items >── wang_zones (zone_code)
wang_notes  （独立）
```

---

## wang_users 用户

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 自增 |
| name | TEXT | 称呼，2–12 字 |
| phone | TEXT UNIQUE | 登录名，11 位 |
| password | TEXT | `salt:scryptHash` |
| role | TEXT | `user` / `admin` |
| avatar | TEXT | 头像底色，`#RRGGBB` |
| bio | TEXT | 一句话，≤40 字 |
| created_at | TEXT | 注册时间 |

种子：管理员 13800000000、林珊 13900000000、陈默 13700000000，密码都是 `123456`。

---

## wang_sessions 登录态

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| token | TEXT PK | `crypto.randomBytes(24).toString('hex')` |
| user_id | INTEGER FK → wang_users.id | 级联删除 |
| created_at | TEXT | 登录时间 |

登出删一行；token 过期/无效时前端清 localStorage 并回登录页。

---

## wang_zones 水深带

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| code | TEXT PK | `intertidal` / `shallow` / `raft` / `deep` / `mountain` |
| name | TEXT | 礁石潮间带、浅海砂底、筏养区、深水礁、山与河口 |
| depth | TEXT | 如 `−8 至 −15 m` |
| temp | TEXT | 水温 |
| substrate | TEXT | 底质 |
| flow | TEXT | 潮差 / 流速 |
| note | TEXT | 一段说明 |
| sort | INTEGER | 展示顺序 |

首页剖面图、列表筛选和条目表单都读这张表。

种子 5 条：礁石潮间带、浅海砂底、筏养区、深水礁、山与河口。

---

## wang_items 海货与食单

一张表存两类内容，用 `type` 区分。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 自增，详情页 URL 用 |
| slug | TEXT UNIQUE | 英文短名 |
| name | TEXT | 名称 |
| alias | TEXT | 别名 / 副标题 |
| type | TEXT | `catch` 海货 / `dish` 食单 |
| zone_code | TEXT FK → wang_zones.code | 所属水深带 |
| season | TEXT | 时令，如 `4 至 6 月` |
| method | TEXT | 渔法 / 做法 |
| flavor | TEXT | 风味一句话 |
| spec | TEXT | 规格 |
| price | INTEGER | 单位分？否——直接用元，整数 |
| unit | TEXT | 只 / 斤 / 份 |
| stock | INTEGER | 当日余量，0 视为售完 |
| status | TEXT | `on` 上架 / `soldout` 售完 / `off` 下架 |
| in_season | INTEGER | 1 = 当前标“当季” |
| img | TEXT | 主图文件名（`assets/img/` 下） |
| gallery | TEXT(JSON) | 图集，如 `["ingredient-urchin.jpg","dish-01.jpg"]` |
| summary | TEXT | 列表卡片用的一句话 |
| story | TEXT | 详情页“来路”正文 |
| steps | TEXT(JSON) | `[{ "t": "−18 m", "title": "潜水", "text": "……" }]` |
| wang_likes | INTEGER | 点赞数（冗余计数） |
| views | INTEGER | 浏览数，详情接口自增 |
| created_at | TEXT | 上架时间 |

索引：`idx_items_type`、`idx_items_zone`。

种子 12 条：6 个海货（紫海胆、皱纹盘鲍、虾夷扇贝、黄蚬子、紫贻贝、鲅鱼）+ 6 道菜（海胆蒸蛋、清蒸鲍鱼、鲅鱼饺子、黄蚬子豆腐汤、炭烤虾夷扇贝、咸鱼饼子）。

---

## wang_notes 笔记

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | 详情页 URL 用 |
| slug | TEXT UNIQUE | 英文短名 |
| title | TEXT | 标题 |
| category | TEXT | 渔港 / 山海 / 时令 / 吃法 |
| cover | TEXT | 封面文件名 |
| excerpt | TEXT | 摘要 |
| body | TEXT | 正文，**空行分段**，接口拆成 `paragraphs` |
| author | TEXT | 作者名 |
| read_min | INTEGER | 阅读分钟 |
| views | INTEGER | 浏览数 |
| published_at | TEXT | 发布日期 `YYYY-MM-DD` |

索引：`idx_notes_cat`。

种子 4 条：《凌晨四点的老虎滩》（周德海）、《分拣台上的三档》（陈守业）、《山那边的玉米地》（王秀兰）、《海胆的六个月》（林珊）。

---

## wang_favorites 收藏

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| user_id | INTEGER FK | 联合主键 |
| item_id | INTEGER FK | 联合主键 |
| created_at | TEXT | 收藏时间 |

同一用户对同一条目只有一行；取消收藏即删除。

种子 3 条：林珊收藏紫海胆、虾夷扇贝，陈默收藏鲅鱼饺子。

## wang_likes 点赞

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| user_id | INTEGER | 联合主键 |
| item_id | INTEGER | 联合主键 |

与 `wang_items.wang_likes` 同步增减（`MAX(0, wang_likes + delta)`）。

种子 3 条（用户—条目对）；累计点赞数冗余存于 `wang_items.wang_likes`。

## wang_comments 评论

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | |
| item_id | INTEGER FK | 评论对象 |
| user_id | INTEGER FK | 作者 |
| body | TEXT | 2–200 字 |
| status | TEXT | `show` / `hidden`（后台可隐藏，不物理删除） |
| created_at | TEXT | |

索引：`idx_comments_item`。

种子 5 条：关于紫海胆、虾夷扇贝、黄蚬子豆腐汤、鲅鱼饺子的真实体验评论，均为 `show` 状态。

## wang_bookings 预订

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | INTEGER PK | |
| user_id | INTEGER NULL | 登录用户才有；游客留位为 NULL |
| name | TEXT | 留位人称呼 |
| date | TEXT | `YYYY-MM-DD` |
| slot | TEXT | `17:30` / `18:30` / `19:30` |
| guests | INTEGER | 1–12 |
| phone | TEXT | 11 位 |
| note | TEXT | 忌口等，≤80 字 |
| status | TEXT | `new` 待确认 / `ok` 已确认 / `cancel` 已取消 |
| created_at | TEXT | |

种子 3 条：2 条待确认、1 条已确认，覆盖登录用户预订与游客留位两种情况；预订日期为相对日期（种子写入日起的第 2、3 天）。

---

## 运维

```bash
# 备份
cp data/app.db data/app.db.bak

# 重建（会清空数据并重新写入种子）
rm data/app.db data/app.db-wal data/app.db-shm
npm start
```

建表语句在 `server/db.js` 顶部（`CREATE TABLE IF NOT EXISTS`），可以直接当 DDL 看。
