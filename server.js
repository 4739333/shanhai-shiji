/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   Express 入口：路由、鉴权、静态文件 */
'use strict';

const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { db, hashPassword, verifyPassword, now } = require('./server/db');

const app = express();
const PORT = Number(process.env.PORT) || 416;
const PORT_LABEL = String(PORT).padStart(4, '0');
const ROOT = __dirname;

app.disable('x-powered-by');
app.use(express.json({ limit: '256kb' }));

// 允许本地直接打开 HTML（file:// -> http://localhost）时调用接口
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

/* ---------------- 工具 ---------------- */

function fail(res, status, message) { /* 〔报告索引：3.1 统一响应〕 */
  return res.status(status).json({ ok: false, message });
}

function ok(res, data) { /* 〔报告索引：3.1 统一响应〕 */
  return res.json(Object.assign({ ok: true }, data));
}

function tokenOf(req) {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7) : '';
}

function currentUser(req) {
  const token = tokenOf(req);
  if (!token) return null;
  const row = db
    .prepare('SELECT u.* FROM wang_sessions s JOIN wang_users u ON u.id = s.user_id WHERE s.token = ?')
    .get(token);
  return row || null;
}

function publicUser(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, phone: u.phone, role: u.role, avatar: u.avatar, bio: u.bio, createdAt: u.created_at };
}

function requireLogin(req, res, next) { /* 〔报告索引：3.1 鉴权中间件〕 */
  const u = currentUser(req);
  if (!u) return fail(res, 401, '请先登录');
  req.user = u;
  next();
}

function requireAdmin(req, res, next) { /* 〔报告索引：3.1/十 管理员拦截〕 */
  const u = currentUser(req);
  if (!u) return fail(res, 401, '请先登录');
  if (u.role !== 'admin') return fail(res, 403, '需要管理员权限');
  req.user = u;
  next();
}

function mapItem(row, user) {
  if (!row) return null;
  const favorited = user
    ? !!db.prepare('SELECT 1 FROM wang_favorites WHERE user_id = ? AND item_id = ?').get(user.id, row.id)
    : false;
  const liked = user
    ? !!db.prepare('SELECT 1 FROM wang_likes WHERE user_id = ? AND item_id = ?').get(user.id, row.id)
    : false;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    alias: row.alias,
    type: row.type,
    zone: row.zone_code,
    zoneName: row.zone_name || '',
    season: row.season,
    method: row.method,
    flavor: row.flavor,
    spec: row.spec,
    price: row.price,
    unit: row.unit,
    stock: row.stock,
    status: row.status,
    inSeason: !!row.in_season,
    img: row.img,
    gallery: JSON.parse(row.gallery || '[]'),
    summary: row.summary,
    story: row.story,
    steps: JSON.parse(row.steps || '[]'),
    likes: row.likes,
    views: row.views,
    favorited,
    liked
  };
}

const ITEM_SQL = `SELECT i.*, z.name AS zone_name FROM wang_items i LEFT JOIN wang_zones z ON z.code = i.zone_code`;

/* ---------------- 基础数据 ---------------- */

app.get('/api/health', (req, res) => ok(res, { service: 'shanhai-shiji', time: now() }));

app.get('/api/zones', (req, res) => {
  const list = db
    .prepare(
      `SELECT z.*, (SELECT COUNT(*) FROM wang_items i WHERE i.zone_code = z.code AND i.type = 'catch') AS catches
       FROM wang_zones z ORDER BY z.sort`
    )
    .all();
  ok(res, { list });
});

app.get('/api/stats', (req, res) => {
  const one = (sql) => db.prepare(sql).get().c;
  ok(res, {
    data: {
      items: one("SELECT COUNT(*) c FROM wang_items WHERE status = 'on'"),
      zones: one('SELECT COUNT(*) c FROM wang_zones'),
      notes: one('SELECT COUNT(*) c FROM wang_notes'),
      users: one('SELECT COUNT(*) c FROM wang_users'),
      comments: one("SELECT COUNT(*) c FROM wang_comments WHERE status = 'show'"),
      bookings: one('SELECT COUNT(*) c FROM wang_bookings')
    }
  });
});

/* ---------------- 海货 / 菜品列表 ---------------- */

app.get('/api/items', (req, res) => {
  const user = currentUser(req);
  const type = String(req.query.type || '').trim();
  const zone = String(req.query.zone || '').trim();
  const q = String(req.query.q || '').trim();
  const sort = String(req.query.sort || 'hot');
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const size = Math.min(24, Math.max(1, parseInt(req.query.size, 10) || 9));

  const where = ["i.status <> 'off'"];
  const params = {};
  if (type && (type === 'catch' || type === 'dish')) {
    where.push('i.type = @type');
    params.type = type;
  }
  if (zone) {
    where.push('i.zone_code = @zone');
    params.zone = zone;
  }
  if (q) {
    where.push('(i.name LIKE @q OR i.alias LIKE @q OR i.flavor LIKE @q OR i.summary LIKE @q)');
    params.q = '%' + q + '%';
  }
  const order =
    sort === 'price-asc' ? 'i.price ASC' :
    sort === 'price-desc' ? 'i.price DESC' :
    sort === 'new' ? 'i.id DESC' :
    'i.in_season DESC, i.likes DESC, i.id DESC';

  const clause = ' WHERE ' + where.join(' AND ');
  const total = db.prepare('SELECT COUNT(*) c FROM wang_items i' + clause).get(params).c;
  const rows = db
    .prepare(ITEM_SQL + clause + ' ORDER BY ' + order + ' LIMIT @limit OFFSET @offset')
    .all(Object.assign({}, params, { limit: size, offset: (page - 1) * size }));

  ok(res, {
    list: rows.map((r) => mapItem(r, user)),
    total,
    page,
    size,
    pages: Math.ceil(total / size) || 1,
    hasMore: page * size < total
  });
});

app.get('/api/items/:id', (req, res) => {
  const user = currentUser(req);
  const id = parseInt(req.params.id, 10);
  const row = db.prepare(ITEM_SQL + ' WHERE i.id = ?').get(id);
  if (!row) return fail(res, 404, '没有这样东西');

  db.prepare('UPDATE wang_items SET views = views + 1 WHERE id = ?').run(id);
  row.views += 1;

  const related = db
    .prepare(ITEM_SQL + ' WHERE i.id <> ? AND (i.zone_code = ? OR i.type = ?) ORDER BY i.in_season DESC, i.likes DESC LIMIT 3')
    .all(id, row.zone_code, row.type)
    .map((r) => mapItem(r, user));

  const comments = db
    .prepare(
      `SELECT c.id, c.body, c.created_at, u.name, u.avatar
       FROM wang_comments c JOIN wang_users u ON u.id = c.user_id
       WHERE c.item_id = ? AND c.status = 'show' ORDER BY c.id DESC LIMIT 20`
    )
    .all(id);

  ok(res, { item: mapItem(row, user), related, comments });
});

app.get('/api/search', (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return ok(res, { q: '', items: [], notes: [], total: 0 });
  const like = '%' + q + '%';
  const items = db
    .prepare(ITEM_SQL + " WHERE i.status <> 'off' AND (i.name LIKE ? OR i.alias LIKE ? OR i.flavor LIKE ?) ORDER BY i.in_season DESC LIMIT 6")
    .all(like, like, like)
    .map((r) => mapItem(r, currentUser(req)));
  const notes = db
    .prepare('SELECT id,slug,title,category,excerpt,cover FROM wang_notes WHERE title LIKE ? OR excerpt LIKE ? OR body LIKE ? LIMIT 4')
    .all(like, like, like);
  ok(res, { q, items, notes, total: items.length + notes.length });
});

/* ---------------- 笔记 ---------------- */

app.get('/api/notes', (req, res) => {
  const category = String(req.query.category || '').trim();
  const q = String(req.query.q || '').trim();
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const size = Math.min(12, Math.max(1, parseInt(req.query.size, 10) || 6));

  const where = ['1=1'];
  const params = {};
  if (category && category !== '全部') {
    where.push('category = @category');
    params.category = category;
  }
  if (q) {
    where.push('(title LIKE @q OR excerpt LIKE @q OR body LIKE @q)');
    params.q = '%' + q + '%';
  }
  const clause = ' WHERE ' + where.join(' AND ');
  const total = db.prepare('SELECT COUNT(*) c FROM wang_notes' + clause).get(params).c;
  const list = db
    .prepare('SELECT id,slug,title,category,cover,excerpt,author,read_min,views,published_at FROM wang_notes' + clause + ' ORDER BY published_at DESC LIMIT @limit OFFSET @offset')
    .all(Object.assign({}, params, { limit: size, offset: (page - 1) * size }));

  const categories = db.prepare('SELECT category, COUNT(*) c FROM wang_notes GROUP BY category').all();
  ok(res, { list, total, page, size, categories });
});

app.get('/api/notes/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const row = db.prepare('SELECT * FROM wang_notes WHERE id = ?').get(id);
  if (!row) return fail(res, 404, '没有这篇');
  db.prepare('UPDATE wang_notes SET views = views + 1 WHERE id = ?').run(id);
  const more = db
    .prepare('SELECT id,title,category,cover,published_at FROM wang_notes WHERE id <> ? ORDER BY published_at DESC LIMIT 2')
    .all(id);
  ok(res, { note: Object.assign({}, row, { views: row.views + 1, paragraphs: row.body.split('\n\n') }), more });
});

/* ---------------- 账号 ---------------- */

app.post('/api/auth/register', (req, res) => {
  const name = String(req.body.name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const password = String(req.body.password || '');
  if (name.length < 2 || name.length > 12) return fail(res, 400, '名字写两到十二个字');
  if (!/^1[3-9]\d{9}$/.test(phone)) return fail(res, 400, '手机号是 11 位，以 1 开头');
  if (password.length < 6) return fail(res, 400, '密码至少 6 位');
  const exists = db.prepare('SELECT id FROM wang_users WHERE phone = ?').get(phone);
  if (exists) return fail(res, 409, '这个手机号已经注册过');

  const info = db
    .prepare("INSERT INTO wang_users (name,phone,password,role,avatar,bio,created_at) VALUES (?,?,?,'user',?,?,?)")
    .run(name, phone, hashPassword(password), '#2E4B47', '', now());

  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO wang_sessions (token,user_id,created_at) VALUES (?,?,?)').run(token, info.lastInsertRowid, now());
  const user = db.prepare('SELECT * FROM wang_users WHERE id = ?').get(info.lastInsertRowid);
  ok(res, { token, user: publicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const phone = String(req.body.phone || '').trim();
  const password = String(req.body.password || '');
  const user = db.prepare('SELECT * FROM wang_users WHERE phone = ?').get(phone);
  if (!user || !verifyPassword(password, user.password)) return fail(res, 401, '手机号或密码不对');
  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO wang_sessions (token,user_id,created_at) VALUES (?,?,?)').run(token, user.id, now());
  ok(res, { token, user: publicUser(user) });
});

app.post('/api/auth/logout', (req, res) => {
  const token = tokenOf(req);
  if (token) db.prepare('DELETE FROM wang_sessions WHERE token = ?').run(token);
  ok(res, {});
});

app.get('/api/auth/me', (req, res) => {
  const u = currentUser(req);
  if (!u) return ok(res, { user: null });
  const counts = db
    .prepare('SELECT (SELECT COUNT(*) FROM wang_favorites WHERE user_id = @id) fav, (SELECT COUNT(*) FROM wang_comments WHERE user_id = @id) cmt, (SELECT COUNT(*) FROM wang_bookings WHERE user_id = @id) bk')
    .get({ id: u.id });
  ok(res, { user: publicUser(u), counts });
});

app.patch('/api/auth/me', requireLogin, (req, res) => {
  const name = String(req.body.name || req.user.name).trim();
  const bio = String(req.body.bio || '').slice(0, 80);
  const avatar = String(req.body.avatar || req.user.avatar);
  if (name.length < 2 || name.length > 12) return fail(res, 400, '名字写两到十二个字');
  if (!/^#[0-9a-fA-F]{6}$/.test(avatar)) return fail(res, 400, '颜色值不对');

  if (req.body.password) {
    const oldPwd = String(req.body.oldPassword || '');
    if (!verifyPassword(oldPwd, req.user.password)) return fail(res, 400, '原密码不对');
    if (String(req.body.password).length < 6) return fail(res, 400, '新密码至少 6 位');
    db.prepare('UPDATE wang_users SET password = ? WHERE id = ?').run(hashPassword(req.body.password), req.user.id);
  }
  db.prepare('UPDATE wang_users SET name = ?, bio = ?, avatar = ? WHERE id = ?').run(name, bio, avatar, req.user.id);
  const user = db.prepare('SELECT * FROM wang_users WHERE id = ?').get(req.user.id);
  ok(res, { user: publicUser(user) });
});

app.get('/api/me/favorites', requireLogin, (req, res) => {
  const rows = db
    .prepare(ITEM_SQL + ' JOIN wang_favorites f ON f.item_id = i.id AND f.user_id = ? ORDER BY f.created_at DESC')
    .all(req.user.id);
  ok(res, { list: rows.map((r) => mapItem(r, req.user)) });
});

app.get('/api/me/comments', requireLogin, (req, res) => {
  const list = db
    .prepare(
      `SELECT c.id, c.body, c.created_at, c.status, i.id AS itemId, i.name AS itemName
       FROM wang_comments c JOIN wang_items i ON i.id = c.item_id
       WHERE c.user_id = ? ORDER BY c.id DESC`
    )
    .all(req.user.id);
  ok(res, { list });
});

app.get('/api/me/bookings', requireLogin, (req, res) => {
  const list = db.prepare('SELECT * FROM wang_bookings WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
  ok(res, { list });
});

/* ---------------- 互动 ---------------- */

app.post('/api/items/:id/favorite', requireLogin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const item = db.prepare('SELECT id FROM wang_items WHERE id = ?').get(id);
  if (!item) return fail(res, 404, '没有这样东西');
  const has = db.prepare('SELECT 1 FROM wang_favorites WHERE user_id = ? AND item_id = ?').get(req.user.id, id);
  if (has) {
    db.prepare('DELETE FROM wang_favorites WHERE user_id = ? AND item_id = ?').run(req.user.id, id);
  } else {
    db.prepare('INSERT INTO wang_favorites (user_id,item_id,created_at) VALUES (?,?,?)').run(req.user.id, id, now());
  }
  const count = db.prepare('SELECT COUNT(*) c FROM wang_favorites WHERE item_id = ?').get(id).c;
  ok(res, { favorited: !has, count });
});

app.post('/api/items/:id/like', requireLogin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const item = db.prepare('SELECT id, likes FROM wang_items WHERE id = ?').get(id);
  if (!item) return fail(res, 404, '没有这样东西');
  const has = db.prepare('SELECT 1 FROM wang_likes WHERE user_id = ? AND item_id = ?').get(req.user.id, id);
  const delta = has ? -1 : 1;
  if (has) db.prepare('DELETE FROM wang_likes WHERE user_id = ? AND item_id = ?').run(req.user.id, id);
  else db.prepare('INSERT INTO wang_likes (user_id,item_id) VALUES (?,?)').run(req.user.id, id);
  db.prepare('UPDATE wang_items SET likes = MAX(0, likes + ?) WHERE id = ?').run(delta, id);
  const likes = db.prepare('SELECT likes FROM wang_items WHERE id = ?').get(id).likes;
  ok(res, { liked: !has, likes });
});

app.get('/api/items/:id/comments', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const list = db
    .prepare(
      `SELECT c.id, c.body, c.created_at, u.name, u.avatar
       FROM wang_comments c JOIN wang_users u ON u.id = c.user_id
       WHERE c.item_id = ? AND c.status = 'show' ORDER BY c.id DESC`
    )
    .all(id);
  ok(res, { list });
});

app.post('/api/items/:id/comments', requireLogin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const body = String(req.body.body || '').trim();
  if (body.length < 2 || body.length > 200) return fail(res, 400, '写两到两百个字');
  const item = db.prepare('SELECT id FROM wang_items WHERE id = ?').get(id);
  if (!item) return fail(res, 404, '没有这样东西');
  const info = db
    .prepare("INSERT INTO wang_comments (item_id,user_id,body,status,created_at) VALUES (?,?,?,'show',?)")
    .run(id, req.user.id, body, now());
  const row = db
    .prepare('SELECT c.id, c.body, c.created_at, u.name, u.avatar FROM wang_comments c JOIN wang_users u ON u.id = c.user_id WHERE c.id = ?')
    .get(info.lastInsertRowid);
  ok(res, { comment: row });
});

app.post('/api/bookings', (req, res) => {
  const { date, slot, guests, phone, note, name } = req.body || {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return fail(res, 400, '日期格式不对');
  const d = new Date(String(date) + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (d < today) return fail(res, 400, '这天已经过去了');
  if (!/^\d{2}:\d{2}$/.test(String(slot || ''))) return fail(res, 400, '选一个时段');
  const g = parseInt(guests, 10);
  if (!(g >= 1 && g <= 12)) return fail(res, 400, '人数写一到十二');
  if (!/^1[3-9]\d{9}$/.test(String(phone || ''))) return fail(res, 400, '手机号是 11 位，以 1 开头');

  const user = currentUser(req);
  const info = db
    .prepare("INSERT INTO wang_bookings (user_id,name,date,slot,guests,phone,note,status,created_at) VALUES (?,?,?,?,?,?,?,'new',?)")
    .run(user ? user.id : null, String(name || (user ? user.name : '')).slice(0, 12), date, slot, g, phone, String(note || '').slice(0, 80), now());
  const row = db.prepare('SELECT * FROM wang_bookings WHERE id = ?').get(info.lastInsertRowid);
  ok(res, { booking: row });
});

/* ---------------- 后台 ---------------- */

function pageArgs(req) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const size = Math.min(50, Math.max(5, parseInt(req.query.size, 10) || 10));
  return { page, size, offset: (page - 1) * size };
}

function paged(list, total, page, size) {
  return { list, total, page, size, pages: Math.ceil(total / size) || 1 };
}

app.get('/api/admin/overview', requireAdmin, (req, res) => {
  const one = (sql) => db.prepare(sql).get().c;
  const byZone = db
    .prepare(
      `SELECT z.code, z.name,
        (SELECT COUNT(*) FROM wang_items i WHERE i.zone_code = z.code) AS total,
        (SELECT COUNT(*) FROM wang_items i WHERE i.zone_code = z.code AND i.type = 'catch') AS catches,
        (SELECT COUNT(*) FROM wang_items i WHERE i.zone_code = z.code AND i.type = 'dish') AS dishes
       FROM wang_zones z ORDER BY z.sort`
    )
    .all();
  ok(res, {
    data: {
      items: one('SELECT COUNT(*) c FROM wang_items'),
      catches: one("SELECT COUNT(*) c FROM wang_items WHERE type = 'catch'"),
      dishes: one("SELECT COUNT(*) c FROM wang_items WHERE type = 'dish'"),
      notes: one('SELECT COUNT(*) c FROM wang_notes'),
      comments: one("SELECT COUNT(*) c FROM wang_comments WHERE status = 'show'"),
      bookings: one("SELECT COUNT(*) c FROM wang_bookings WHERE status = 'new'"),
      users: one('SELECT COUNT(*) c FROM wang_users')
    },
    byZone,
    recentBookings: db.prepare('SELECT * FROM wang_bookings ORDER BY id DESC LIMIT 5').all(),
    recentComments: db
      .prepare(
        `SELECT c.id, c.body, c.created_at, c.status, u.name, i.name AS itemName
         FROM wang_comments c JOIN wang_users u ON u.id = c.user_id JOIN wang_items i ON i.id = c.item_id
         ORDER BY c.id DESC LIMIT 5`
      )
      .all()
  });
});

/* 实体一：海货与食单 */

app.get('/api/admin/items', requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim();
  const type = String(req.query.type || '').trim();
  const { page, size, offset } = pageArgs(req);
  const where = ['1=1'];
  const params = {};
  if (q) {
    where.push('(i.name LIKE @q OR i.alias LIKE @q OR i.flavor LIKE @q)');
    params.q = '%' + q + '%';
  }
  if (type === 'catch' || type === 'dish') {
    where.push('i.type = @type');
    params.type = type;
  }
  const clause = ' WHERE ' + where.join(' AND ');
  const total = db.prepare('SELECT COUNT(*) c FROM wang_items i' + clause).get(params).c;
  const list = db
    .prepare(ITEM_SQL + clause + ' ORDER BY i.id DESC LIMIT @limit OFFSET @offset')
    .all(Object.assign({}, params, { limit: size, offset }));
  ok(res, paged(list.map((r) => mapItem(r)), total, page, size));
});

function itemPayload(body) {
  const p = {
    name: String(body.name || '').trim(),
    alias: String(body.alias || '').trim(),
    type: body.type === 'dish' ? 'dish' : 'catch',
    zone_code: String(body.zone || 'deep'),
    season: String(body.season || '').trim(),
    method: String(body.method || '').trim(),
    flavor: String(body.flavor || '').trim(),
    spec: String(body.spec || '').trim(),
    price: Math.max(0, parseInt(body.price, 10) || 0),
    unit: String(body.unit || '份'),
    stock: Math.max(0, parseInt(body.stock, 10) || 0),
    status: ['on', 'soldout', 'off'].includes(body.status) ? body.status : 'on',
    in_season: body.inSeason ? 1 : 0,
    img: String(body.img || 'dish-01.jpg'),
    gallery: JSON.stringify(Array.isArray(body.gallery) ? body.gallery : [String(body.img || 'dish-01.jpg')]),
    summary: String(body.summary || '').trim(),
    story: String(body.story || '').trim(),
    steps: JSON.stringify(Array.isArray(body.steps) ? body.steps : [])
  };
  return p;
}

app.post('/api/admin/items', requireAdmin, (req, res) => {
  const p = itemPayload(req.body || {});
  if (!p.name) return fail(res, 400, '名字不能空');
  const slug = String((req.body && req.body.slug) || '').trim() || 'item-' + Date.now().toString(36);
  const info = db
    .prepare(`INSERT INTO wang_items (slug,name,alias,type,zone_code,season,method,flavor,spec,price,unit,stock,status,in_season,img,gallery,summary,story,steps,likes,views,created_at)
      VALUES (@slug,@name,@alias,@type,@zone_code,@season,@method,@flavor,@spec,@price,@unit,@stock,@status,@in_season,@img,@gallery,@summary,@story,@steps,0,0,@created_at)`)
    .run(Object.assign({}, p, { slug, created_at: now() }));
  ok(res, { id: info.lastInsertRowid });
});

app.put('/api/admin/items/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const p = itemPayload(req.body || {});
  if (!p.name) return fail(res, 400, '名字不能空');
  const info = db
    .prepare(`UPDATE wang_items SET name=@name, alias=@alias, type=@type, zone_code=@zone_code, season=@season,
      method=@method, flavor=@flavor, spec=@spec, price=@price, unit=@unit, stock=@stock, status=@status,
      in_season=@in_season, img=@img, gallery=@gallery, summary=@summary, story=@story, steps=@steps WHERE id=@id`)
    .run(Object.assign({}, p, { id }));
  if (!info.changes) return fail(res, 404, '没有这条');
  ok(res, { id });
});

app.delete('/api/admin/items/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const info = db.prepare('DELETE FROM wang_items WHERE id = ?').run(id);
  db.prepare('DELETE FROM wang_favorites WHERE item_id = ?').run(id);
  db.prepare('DELETE FROM wang_likes WHERE item_id = ?').run(id);
  db.prepare('DELETE FROM wang_comments WHERE item_id = ?').run(id);
  ok(res, { removed: info.changes });
});

/* 实体二：笔记 */

app.get('/api/admin/notes', requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim();
  const { page, size, offset } = pageArgs(req);
  const params = {};
  let clause = '';
  if (q) {
    clause = ' WHERE (title LIKE @q OR category LIKE @q OR author LIKE @q OR excerpt LIKE @q)';
    params.q = '%' + q + '%';
  }
  const total = db.prepare('SELECT COUNT(*) c FROM wang_notes' + clause).get(params).c;
  const list = db
    .prepare('SELECT * FROM wang_notes' + clause + ' ORDER BY id DESC LIMIT @limit OFFSET @offset')
    .all(Object.assign({}, params, { limit: size, offset }));
  ok(res, paged(list, total, page, size));
});

app.post('/api/admin/notes', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (!String(b.title || '').trim()) return fail(res, 400, '标题不能空');
  const info = db
    .prepare('INSERT INTO wang_notes (slug,title,category,cover,excerpt,body,author,read_min,views,published_at) VALUES (?,?,?,?,?,?,?,?,0,?)')
    .run(
      String(b.slug || 'note-' + Date.now().toString(36)),
      String(b.title).trim(),
      String(b.category || '渔港'),
      String(b.cover || 'hero-port.jpg'),
      String(b.excerpt || '').slice(0, 120),
      String(b.body || ''),
      String(b.author || '山海食集'),
      parseInt(b.readMin, 10) || 5,
      String(b.publishedAt || new Date().toISOString().slice(0, 10))
    );
  ok(res, { id: info.lastInsertRowid });
});

app.put('/api/admin/notes/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const b = req.body || {};
  const info = db
    .prepare('UPDATE wang_notes SET title=?, category=?, cover=?, excerpt=?, body=?, author=?, read_min=?, published_at=? WHERE id=?')
    .run(
      String(b.title || '').trim(),
      String(b.category || '渔港'),
      String(b.cover || 'hero-port.jpg'),
      String(b.excerpt || '').slice(0, 120),
      String(b.body || ''),
      String(b.author || '山海食集'),
      parseInt(b.readMin, 10) || 5,
      String(b.publishedAt || new Date().toISOString().slice(0, 10)),
      id
    );
  if (!info.changes) return fail(res, 404, '没有这篇');
  ok(res, { id });
});

app.delete('/api/admin/notes/:id', requireAdmin, (req, res) => {
  const info = db.prepare('DELETE FROM wang_notes WHERE id = ?').run(parseInt(req.params.id, 10));
  ok(res, { removed: info.changes });
});

/* 实体三：用户 */

app.get('/api/admin/users', requireAdmin, (req, res) => {
  const q = String(req.query.q || '').trim();
  const { page, size, offset } = pageArgs(req);
  const params = {};
  let clause = '';
  if (q) {
    clause = ' WHERE (name LIKE @q OR phone LIKE @q)';
    params.q = '%' + q + '%';
  }
  const total = db.prepare('SELECT COUNT(*) c FROM wang_users' + clause).get(params).c;
  const list = db
    .prepare(
      `SELECT u.id, u.name, u.phone, u.role, u.avatar, u.bio, u.created_at,
        (SELECT COUNT(*) FROM wang_favorites f WHERE f.user_id = u.id) AS favs,
        (SELECT COUNT(*) FROM wang_comments c WHERE c.user_id = u.id) AS comments,
        (SELECT COUNT(*) FROM wang_bookings b WHERE b.user_id = u.id) AS bookings
       FROM wang_users u` + clause + ' ORDER BY u.id LIMIT @limit OFFSET @offset'
    )
    .all(Object.assign({}, params, { limit: size, offset }));
  ok(res, paged(list, total, page, size));
});

app.post('/api/admin/users', requireAdmin, (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const phone = String(b.phone || '').trim();
  const password = String(b.password || '');
  const role = b.role === 'admin' ? 'admin' : 'user';
  if (name.length < 2 || name.length > 12) return fail(res, 400, '称呼写两到十二个字');
  if (!/^1[3-9]\d{9}$/.test(phone)) return fail(res, 400, '手机号是 11 位，以 1 开头');
  if (password.length < 6) return fail(res, 400, '密码至少 6 位');
  if (db.prepare('SELECT id FROM wang_users WHERE phone = ?').get(phone)) return fail(res, 409, '这个手机号已经注册过');
  const info = db
    .prepare('INSERT INTO wang_users (name,phone,password,role,avatar,bio,created_at) VALUES (?,?,?,?,?,?,?)')
    .run(name, phone, hashPassword(password), role, String(b.avatar || '#2E4B47'), String(b.bio || '').slice(0, 40), now());
  ok(res, { id: info.lastInsertRowid });
});

app.put('/api/admin/users/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const user = db.prepare('SELECT * FROM wang_users WHERE id = ?').get(id);
  if (!user) return fail(res, 404, '没有这个人');
  const b = req.body || {};
  const name = String(b.name || user.name).trim();
  const role = b.role === 'admin' ? 'admin' : 'user';
  if (name.length < 2 || name.length > 12) return fail(res, 400, '称呼写两到十二个字');
  if (user.role === 'admin' && role === 'user') {
    const admins = db.prepare("SELECT COUNT(*) c FROM wang_users WHERE role = 'admin'").get().c;
    if (admins <= 1) return fail(res, 400, '至少要留一个管理员');
  }
  if (b.password) {
    if (String(b.password).length < 6) return fail(res, 400, '新密码至少 6 位');
    db.prepare('UPDATE wang_users SET password = ? WHERE id = ?').run(hashPassword(b.password), id);
    db.prepare('DELETE FROM wang_sessions WHERE user_id = ?').run(id);
  }
  db.prepare('UPDATE wang_users SET name = ?, role = ?, avatar = ?, bio = ? WHERE id = ?')
    .run(name, role, String(b.avatar || user.avatar), String(b.bio || '').slice(0, 40), id);
  ok(res, { id });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (id === req.user.id) return fail(res, 400, '不能删自己');
  const user = db.prepare('SELECT * FROM wang_users WHERE id = ?').get(id);
  if (!user) return fail(res, 404, '没有这个人');
  if (user.role === 'admin') {
    const admins = db.prepare("SELECT COUNT(*) c FROM wang_users WHERE role = 'admin'").get().c;
    if (admins <= 1) return fail(res, 400, '至少要留一个管理员');
  }
  db.prepare('DELETE FROM wang_favorites WHERE user_id = ?').run(id);
  db.prepare('DELETE FROM wang_likes WHERE user_id = ?').run(id);
  db.prepare('DELETE FROM wang_comments WHERE user_id = ?').run(id);
  db.prepare('UPDATE wang_bookings SET user_id = NULL WHERE user_id = ?').run(id);
  db.prepare('DELETE FROM wang_sessions WHERE user_id = ?').run(id);
  const info = db.prepare('DELETE FROM wang_users WHERE id = ?').run(id);
  ok(res, { removed: info.changes });
});

/* 评论与预订：审核用，带搜索与分页 */

app.get('/api/admin/comments', requireAdmin, (req, res) => {
  const status = String(req.query.status || '');
  const q = String(req.query.q || '').trim();
  const { page, size, offset } = pageArgs(req);
  const where = ['1=1'];
  const params = {};
  if (status === 'show' || status === 'hidden') {
    where.push('c.status = @status');
    params.status = status;
  }
  if (q) {
    where.push('(c.body LIKE @q OR u.name LIKE @q OR i.name LIKE @q)');
    params.q = '%' + q + '%';
  }
  const clause = ' WHERE ' + where.join(' AND ');
  const base = ' FROM wang_comments c JOIN wang_users u ON u.id = c.user_id JOIN wang_items i ON i.id = c.item_id' + clause;
  const total = db.prepare('SELECT COUNT(*) c' + base).get(params).c;
  const list = db
    .prepare('SELECT c.*, u.name, i.name AS itemName' + base + ' ORDER BY c.id DESC LIMIT @limit OFFSET @offset')
    .all(Object.assign({}, params, { limit: size, offset }));
  ok(res, paged(list, total, page, size));
});

app.patch('/api/admin/comments/:id', requireAdmin, (req, res) => {
  const status = req.body && req.body.status === 'hidden' ? 'hidden' : 'show';
  const info = db.prepare('UPDATE wang_comments SET status = ? WHERE id = ?').run(status, parseInt(req.params.id, 10));
  ok(res, { updated: info.changes, status });
});

app.delete('/api/admin/comments/:id', requireAdmin, (req, res) => {
  const info = db.prepare('DELETE FROM wang_comments WHERE id = ?').run(parseInt(req.params.id, 10));
  ok(res, { removed: info.changes });
});

app.get('/api/admin/bookings', requireAdmin, (req, res) => {
  const status = String(req.query.status || '');
  const q = String(req.query.q || '').trim();
  const { page, size, offset } = pageArgs(req);
  const where = ['1=1'];
  const params = {};
  if (['new', 'ok', 'cancel'].includes(status)) {
    where.push('status = @status');
    params.status = status;
  }
  if (q) {
    where.push('(phone LIKE @q OR name LIKE @q OR note LIKE @q)');
    params.q = '%' + q + '%';
  }
  const clause = ' WHERE ' + where.join(' AND ');
  const total = db.prepare('SELECT COUNT(*) c FROM wang_bookings' + clause).get(params).c;
  const list = db
    .prepare('SELECT * FROM wang_bookings' + clause + ' ORDER BY id DESC LIMIT @limit OFFSET @offset')
    .all(Object.assign({}, params, { limit: size, offset }));
  ok(res, paged(list, total, page, size));
});

app.patch('/api/admin/bookings/:id', requireAdmin, (req, res) => {
  const status = ['new', 'ok', 'cancel'].includes(req.body && req.body.status) ? req.body.status : 'ok';
  const info = db.prepare('UPDATE wang_bookings SET status = ? WHERE id = ?').run(status, parseInt(req.params.id, 10));
  ok(res, { updated: info.changes, status });
});

app.delete('/api/admin/bookings/:id', requireAdmin, (req, res) => {
  const info = db.prepare('DELETE FROM wang_bookings WHERE id = ?').run(parseInt(req.params.id, 10));
  ok(res, { removed: info.changes });
});

/* ---------------- LLM：AI 配一桌 ----------------
   调用大模型（硅基流动 OpenAI 兼容接口），按人数 / 预算 / 口味从当日菜单里搭配一桌。
   密钥只存在服务端 .env，不暴露给前端。 */

app.post('/api/ai/dish', async (req, res) => { /* 〔报告索引：扩展① AI配一桌·密钥不外露〕 */
  const key = process.env.LLM_API_KEY;
  if (!key) return fail(res, 503, 'AI 服务未配置：在项目根目录 .env 里写入 LLM_API_KEY 后重启');

  const guests = Math.min(12, Math.max(1, parseInt(req.body.guests, 10) || 2));
  const budget = Math.min(2000, Math.max(30, parseInt(req.body.budget, 10) || 150));
  const taste = String(req.body.taste || '').trim().slice(0, 30);

  const dishes = db
    .prepare("SELECT id, name, price, unit, flavor, method FROM wang_items WHERE type = 'dish' AND status <> 'off' ORDER BY price")
    .all();
  if (!dishes.length) return fail(res, 404, '今天还没有菜品');

  const menuText = dishes
    .map((d) => d.id + '. ' + d.name + '（' + d.price + ' 元/' + d.unit + '，' + d.flavor + '）')
    .join('\n');
  const userMsg =
    '本店今日菜单：\n' + menuText +
    '\n\n请为 ' + guests + ' 位客人配一桌' + (taste ? '，口味偏好：' + taste : '') +
    '，总价控制在 ' + budget + ' 元以内，不必花光预算，分量按人数搭配。' +
    '只能从上面的菜单里选。回复只能是 JSON：{"ids":[菜品编号数组],"reason":"不超过 80 字的搭配理由"}，不要输出 JSON 以外的任何内容。' +
    '注意：reason 里不要出现任何数字（人数、单价、总价都不要写），只讲口味和搭配思路，价格由服务端计算后展示。';

  try {
    const r = await fetch((process.env.LLM_BASE_URL || 'https://api.siliconflow.cn/v1') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model: process.env.LLM_MODEL || 'Qwen/Qwen2.5-7B-Instruct',
        messages: [
          { role: 'system', content: '你是海边食集「山海食集」的点菜助手，说话像大连本地人，简短、实在、不吹嘘。' },
          { role: 'user', content: userMsg }
        ],
        temperature: 0.8,
        max_tokens: 300,
        response_format: { type: 'json_object' }
      }),
      signal: AbortSignal.timeout(20000)
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = data && data.error && data.error.message ? data.error.message : String(r.status);
      return fail(res, 502, 'AI 服务出错了：' + msg);
    }

    let combo;
    try {
      combo = JSON.parse(data.choices[0].message.content);
    } catch (e) {
      combo = null;
    }
    if (!combo || !Array.isArray(combo.ids)) return fail(res, 502, 'AI 返回的内容没法解析');

    const byId = {};
    dishes.forEach((d) => { byId[d.id] = d; });
    const picked = combo.ids.map((id) => byId[id]).filter(Boolean);
    if (!picked.length) return fail(res, 502, 'AI 选的菜不在菜单里');

    const total = picked.reduce((s, d) => s + d.price, 0); /* 〔报告索引：11.2-2 总价服务端实算〕 */
    /* 小模型算不准钱：把理由里带价格/数字的分句剔掉，总价一律以服务端实算为准 */
    const reason = String(combo.reason || '')
      .split(/(?<=[，。；、])/)
      .filter((seg) => !/(总价|合计|一共|共计|\d+\s*元|¥|￥)/.test(seg))
      .join('')
      .replace(/[，、；]\s*$/, '')
      .trim();
    ok(res, {
      combo: picked,
      total,
      guests,
      budget,
      reason: (reason || '按今天的到港配的，清淡为主。').slice(0, 120),
      model: data.model || 'deepseek-chat'
    });
  } catch (err) {
    fail(res, 502, '连不上 AI 服务：' + (err && err.message ? err.message : '超时'));
  }
});

/* ---------------- 静态文件 ---------------- */

app.use((req, res, next) => {
  if (/^\/(data|server|docs|node_modules|package|\.workbuddy)/.test(req.path)) {
    return res.status(404).send('Not found');
  }
  next();
});

app.use(express.static(ROOT, { extensions: ['html'], maxAge: 0 }));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return fail(res, 404, '接口不存在');
  res.status(404).sendFile(path.join(ROOT, '404.html'));
});

app.use((err, req, res, next) => {
  console.error('[error]', err);
  if (res.headersSent) return next(err);
  fail(res, 500, '服务出错了');
});

app.listen(PORT, () => {
  console.log('');
  console.log('  山海食集 本地服务已启动');
  console.log('  前台  http://localhost:' + PORT_LABEL + '/index.html');
  console.log('  后台  http://localhost:' + PORT_LABEL + '/admin.html');
  console.log('  接口  http://localhost:' + PORT_LABEL + '/api/health');
  console.log('');
});
