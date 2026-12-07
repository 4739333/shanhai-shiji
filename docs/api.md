# 接口文档

Base URL：`http://localhost:0416/api`
除公开接口外，需在请求头带 `Authorization: Bearer <token>`（登录/注册接口返回）。

统一响应格式：

```json
{ "ok": true, "...": "..." }
{ "ok": false, "message": "手机号或密码不对" }
```

列表接口统一返回 `list`、`total`、`page`、`size`、`pages`、`hasMore`。
`/api/admin/*` 需要 `role = admin`，否则 403。

---

## 1. 基础

### GET /api/health
服务自检。

```json
{ "ok": true, "service": "shanhai-shiji", "time": "2026-11-30T07:44:41.813Z" }
```

### GET /api/zones
五个水深带，附带该带的野生海货数量。

```json
{ "ok": true, "list": [
  { "code": "intertidal", "name": "礁石潮间带", "depth": "0 至 −2 m", "temp": "6.8 °C",
    "substrate": "片麻岩礁", "flow": "潮差 3.2 m", "note": "落潮时露出来两个小时……", "sort": 1, "catches": 1 }
] }
```

### GET /api/stats
首页/后台用的计数。

```json
{ "ok": true, "data": { "items": 12, "zones": 5, "notes": 4, "users": 3, "comments": 5, "bookings": 0 } }
```

---

## 2. 海货与食单

### GET /api/items
列表。主数据入口。

| 参数 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `type` | string | 全部 | `catch` 海货 / `dish` 食单 |
| `zone` | string | 全部 | `intertidal` `shallow` `raft` `deep` `mountain` |
| `q` | string | — | 匹配 name / alias / flavor / summary |
| `sort` | string | `hot` | `hot`（当季优先、热度）、`new`、`price-asc`、`price-desc` |
| `page` | number | 1 | 页码 |
| `size` | number | 9 | 每页条数，上限 24 |

示例：`/api/items?type=catch&zone=deep&sort=price-desc&page=1&size=9`

```json
{ "ok": true, "total": 2, "page": 1, "size": 9, "pages": 1, "hasMore": false,
  "list": [{
    "id": 1, "slug": "zi-haidan", "name": "紫海胆", "alias": "大连紫海胆",
    "type": "catch", "zone": "deep", "zoneName": "深水礁",
    "season": "4 至 6 月", "method": "潜水", "flavor": "黄满，回甘，尾段有一点奶味。",
    "spec": "一只约 60 g", "price": 128, "unit": "只", "stock": 24, "status": "on",
    "inSeason": false, "img": "ingredient-urchin.jpg",
    "gallery": ["ingredient-urchin.jpg", "dish-01.jpg"],
    "summary": "四到六月的黄最厚，过了七月就开始散。潜水员一天只带上来三十来只。",
    "story": "海胆吃裙带菜长大……", "steps": [{ "t": "−18 m", "title": "潜水", "text": "清晨下水……" }],
    "likes": 12, "views": 131, "favorited": false, "liked": false
  }] }
```

> 带 token 请求时 `favorited` / `liked` 会按当前用户返回。

### GET /api/items/:id
详情，同时把 `views` 加 1，并返回相关推荐和评论。

```json
{ "ok": true, "item": {}, "related": [], "comments": [
  { "id": 1, "body": "上周买的，黄真的很满。", "created_at": "2026-11-30T03:44:38.877Z", "name": "林珊", "avatar": "#A9761B" }
] }
```

### GET /api/search?q=海胆
全局搜索，返回条目和笔记各若干。

```json
{ "ok": true, "q": "海胆", "items": [], "notes": [], "total": 4 }
```

---

## 3. 笔记

### GET /api/notes
| 参数 | 说明 |
| --- | --- |
| `category` | 渔港 / 山海 / 时令 / 吃法 / 全部 |
| `q` | 标题、摘要、正文 |
| `page`、`size` | 默认 1 / 6 |

返回 `list` 以及 `categories`（各栏目数量，用于筛选条）。

### GET /api/notes/:id
返回 `note`（含 `paragraphs` 数组）与 `more`（两篇延伸阅读）。

---

## 4. 账号

### POST /api/auth/register
```json
{ "name": "王小明", "phone": "13600000000", "password": "123456" }
```
校验：称呼 2–12 字、手机号 11 位、密码 ≥6 位、手机号不可重复。
成功返回 `{ token, user }`。

### POST /api/auth/login
```json
{ "phone": "13900000000", "password": "123456" }
```
失败 401 `手机号或密码不对`；成功返回 `{ token, user }`。

### POST /api/auth/logout
删除当前 token 对应的 session。

### GET /api/auth/me
返回当前用户和三个计数；未登录时 `user: null`。

```json
{ "ok": true, "user": { "id": 2, "name": "林珊", "phone": "13900000000", "role": "user", "avatar": "#A9761B", "bio": "" },
  "counts": { "fav": 2, "cmt": 1, "bk": 0 } }
```

### PATCH /api/auth/me
改称呼、简介、头像色，或改密码。

```json
{ "name": "林珊", "bio": "常客", "avatar": "#A9761B", "oldPassword": "123456", "password": "654321" }
```
`oldPassword` + `password` 同时给才会改密码，原密码错误返回 400。

---

## 5. 互动

### POST /api/items/:id/favorite
切换收藏，返回 `{ favorited, count }`。

### POST /api/items/:id/like
切换点赞，返回 `{ liked, likes }`。

### GET /api/items/:id/comments
评论列表（只返回 `status = show`）。

### POST /api/items/:id/comments
```json
{ "body": "黄很满，孩子也爱吃。" }
```
2–200 字；成功返回新建的 `comment`。

### POST /api/bookings
```json
{ "date": "2026-12-01", "slot": "18:30", "guests": 4, "phone": "13900000000", "note": "一位不吃贝类" }
```
校验：日期不早于今天、时段 HH:MM、人数 1–12、手机号 11 位。返回 `{ booking }`。

### GET /api/me/favorites · /api/me/comments · /api/me/bookings
需要登录，返回自己的收藏、评论、预订。

---

## 6. 后台（均需管理员）

未带 token → 401；带普通用户 token → 403。列表接口都接受 `page`、`size`（默认 1 / 10，size 上限 50），返回 `{ list, total, page, size, pages }`。

**三个完整实体，都具备增、删、改、查（列表）+ 搜索 + 分页：**

| 实体 | 列表 | 新增 | 修改 | 删除 |
| --- | --- | --- | --- | --- |
| 海货与食单 | `GET /api/admin/items?q=&type=&page=&size=` | `POST /api/admin/items` | `PUT /api/admin/items/:id` | `DELETE /api/admin/items/:id` |
| 笔记 | `GET /api/admin/notes?q=&page=&size=` | `POST /api/admin/notes` | `PUT /api/admin/notes/:id` | `DELETE /api/admin/notes/:id` |
| 用户 | `GET /api/admin/users?q=&page=&size=` | `POST /api/admin/users` | `PUT /api/admin/users/:id` | `DELETE /api/admin/users/:id` |

- `items` 的 `q` 匹配名称、别名、风味；`type` 为 `catch` / `dish`。删除条目会连带删掉它的收藏、点赞、评论。
- `notes` 的 `q` 匹配标题、栏目、作者、摘要。
- `users` 的 `q` 匹配称呼或手机号；列表带 `favs / comments / bookings` 三个计数。新增需要 `name, phone, password`，可选 `role, avatar, bio`；修改时 `phone` 不可改，`password` 留空则不改（改了会踢掉该用户的会话）；不能删自己，也不能删掉最后一个管理员。

其余接口：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/admin/overview` | 计数、最近 5 条预订与评论、`byZone` 分区分布 |
| GET | `/api/admin/comments?q=&status=&page=&size=` | 评论列表，`status` 为 `show` / `hidden`，`q` 匹配内容 / 用户 / 条目 |
| PATCH | `/api/admin/comments/:id` | `{ "status": "hidden" }` 隐藏，`show` 恢复 |
| DELETE | `/api/admin/comments/:id` | 永久删除 |
| GET | `/api/admin/bookings?q=&status=&page=&size=` | 预订列表，`status` 为 `new` / `ok` / `cancel`，`q` 匹配手机 / 称呼 / 备注 |
| PATCH | `/api/admin/bookings/:id` | `{ "status": "ok" }` 确认 / `cancel` 取消 |
| DELETE | `/api/admin/bookings/:id` | 删除预订 |

条目字段：`name, alias, type, zone, season, method, flavor, spec, price, unit, stock, status, inSeason, img, gallery[], summary, story, steps[{t,title,text}]`。
用户字段：`name, phone, password, role, avatar, bio`。

`GET /api/admin/overview` 返回示例：

```json
{ "ok": true,
  "data": { "items": 12, "catches": 6, "dishes": 6, "notes": 4, "comments": 5, "bookings": 0, "users": 3 },
  "byZone": [{ "code": "intertidal", "name": "礁石潮间带", "total": 1, "catches": 1, "dishes": 0 }],
  "recentBookings": [], "recentComments": [] }
```

## 7. 错误码

| 状态 | 场景 |
| --- | --- |
| 400 | 参数不合法（字数、手机号、日期、价格等） |
| 401 | 未登录或 token 失效 |
| 403 | 不是管理员 |
| 404 | 资源不存在 |
| 409 | 手机号已注册 |
| 500 | 服务端异常 |

## 8. 自测

```bash
curl http://localhost:0416/api/items?type=catch&size=3
curl "http://localhost:0416/api/search?q=海胆"
curl -X POST http://localhost:0416/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"13800000000","password":"123456"}'
```
