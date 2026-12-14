/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   SQLite 连接、建表、密码哈希、首次启动种子写入 */
'use strict';

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const seed = require('./seed');

const dataDir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'app.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS wang_users ( -- 〔报告索引：表1 用户〕
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  avatar TEXT NOT NULL DEFAULT '#2E4B47',
  bio TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wang_sessions ( -- 〔报告索引：表2 登录态〕
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES wang_users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS wang_zones ( -- 〔报告索引：表3 水深分区〕
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  depth TEXT NOT NULL,
  temp TEXT NOT NULL,
  substrate TEXT NOT NULL,
  flow TEXT NOT NULL,
  note TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS wang_items ( -- 〔报告索引：表4 海货与食单〕
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  alias TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL,
  zone_code TEXT NOT NULL,
  season TEXT NOT NULL DEFAULT '',
  method TEXT NOT NULL DEFAULT '',
  flavor TEXT NOT NULL DEFAULT '',
  spec TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT '份',
  stock INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'on',
  in_season INTEGER NOT NULL DEFAULT 0,
  img TEXT NOT NULL,
  gallery TEXT NOT NULL DEFAULT '[]',
  summary TEXT NOT NULL DEFAULT '',
  story TEXT NOT NULL DEFAULT '',
  steps TEXT NOT NULL DEFAULT '[]',
  likes INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wang_notes ( -- 〔报告索引：表5 渔港笔记〕
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  cover TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  body TEXT NOT NULL,
  author TEXT NOT NULL,
  read_min INTEGER NOT NULL DEFAULT 5,
  views INTEGER NOT NULL DEFAULT 0,
  published_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wang_favorites ( -- 〔报告索引：表6 收藏〕
  user_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, item_id)
);

CREATE TABLE IF NOT EXISTS wang_likes ( -- 〔报告索引：表7 点赞〕
  user_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  PRIMARY KEY (user_id, item_id)
);

CREATE TABLE IF NOT EXISTS wang_comments ( -- 〔报告索引：表8 评论〕
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'show',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS wang_bookings ( -- 〔报告索引：表9 预订〕
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  name TEXT NOT NULL DEFAULT '',
  date TEXT NOT NULL,
  slot TEXT NOT NULL,
  guests INTEGER NOT NULL,
  phone TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_items_type ON wang_items(type);
CREATE INDEX IF NOT EXISTS idx_items_zone ON wang_items(zone_code);
CREATE INDEX IF NOT EXISTS idx_notes_cat ON wang_notes(category);
CREATE INDEX IF NOT EXISTS idx_comments_item ON wang_comments(item_id);
`);

function hashPassword(plain) { /* 〔报告索引：3.1 scrypt加盐哈希〕 */
  const salt = crypto.randomBytes(8).toString('hex');
  const hash = crypto.scryptSync(String(plain), salt, 32).toString('hex');
  return salt + ':' + hash;
}

function verifyPassword(plain, stored) {
  if (!stored || stored.indexOf(':') === -1) return false;
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(String(plain), salt, 32).toString('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
  } catch (e) {
    return false;
  }
}

function now() {
  return new Date().toISOString();
}

function seedAll() { /* 〔报告索引：3.1 首次启动种子写入〕 */
  const insertZone = db.prepare(
    'INSERT INTO wang_zones (code,name,depth,temp,substrate,flow,note,sort) VALUES (@code,@name,@depth,@temp,@substrate,@flow,@note,@sort)'
  );
  const insertItem = db.prepare(`
    INSERT INTO wang_items (slug,name,alias,type,zone_code,season,method,flavor,spec,price,unit,stock,status,in_season,img,gallery,summary,story,steps,likes,views,created_at)
    VALUES (@slug,@name,@alias,@type,@zone_code,@season,@method,@flavor,@spec,@price,@unit,@stock,@status,@in_season,@img,@gallery,@summary,@story,@steps,@likes,@views,@created_at)
  `);
  const insertNote = db.prepare(`
    INSERT INTO wang_notes (slug,title,category,cover,excerpt,body,author,read_min,views,published_at)
    VALUES (@slug,@title,@category,@cover,@excerpt,@body,@author,@read_min,@views,@published_at)
  `);
  const insertUser = db.prepare(
    'INSERT INTO wang_users (name,phone,password,role,avatar,bio,created_at) VALUES (@name,@phone,@password,@role,@avatar,@bio,@created_at)'
  );

  const tx = db.transaction(() => {
    seed.zones.forEach((z) => insertZone.run(z));
    seed.items.forEach((it, i) => {
      insertItem.run({
        slug: it.slug,
        name: it.name,
        alias: it.alias,
        type: it.type,
        zone_code: it.zone,
        season: it.season,
        method: it.method,
        flavor: it.flavor,
        spec: it.spec,
        price: it.price,
        unit: it.unit,
        stock: it.stock,
        status: it.status,
        in_season: it.inSeason,
        img: it.img,
        gallery: JSON.stringify(it.gallery),
        summary: it.summary,
        story: it.story,
        steps: JSON.stringify(it.steps),
        likes: 12 + ((i * 7) % 26),
        views: 120 + ((i * 53) % 380),
        created_at: new Date(Date.now() - i * 86400000).toISOString()
      });
    });
    seed.notes.forEach((n, i) => {
      insertNote.run({
        slug: n.slug,
        title: n.title,
        category: n.category,
        cover: n.cover,
        excerpt: n.excerpt,
        body: n.body.join('\n\n'),
        author: n.author,
        read_min: n.readMin,
        views: n.views,
        published_at: n.publishedAt
      });
    });
    seed.users.forEach((u) => {
      insertUser.run({
        name: u.name,
        phone: u.phone,
        password: hashPassword(u.password),
        role: u.role,
        avatar: u.avatar,
        bio: u.bio,
        created_at: now()
      });
    });
  });
  tx();

  // 少量评论，让详情页和后台有内容
  const comments = [
    [1, 2, '上周买的，黄真的很满。开的时候小心刺。', 'show'],
    [1, 3, '带孩子去看的，他盯着活海胆看了十分钟。', 'show'],
    [3, 2, '贝柱比菜市场的厚一圈，炭烤最香。', 'show'],
    [9, 3, '饺子皮薄，咬开真有汤。', 'show'],
    [4, 2, '汤白得像牛奶，不用加任何东西。', 'show']
  ];
  const insertComment = db.prepare(
    'INSERT INTO wang_comments (item_id,user_id,body,status,created_at) VALUES (?,?,?,?,?)'
  );
  comments.forEach((c, i) => insertComment.run(c[0], c[1], c[2], c[3], new Date(Date.now() - i * 3600000).toISOString()));

  const insertFav = db.prepare('INSERT INTO wang_favorites (user_id,item_id,created_at) VALUES (?,?,?)');
  insertFav.run(2, 1, now());
  insertFav.run(2, 3, now());
  insertFav.run(3, 9, now());

  const insertLike = db.prepare('INSERT INTO wang_likes (user_id,item_id) VALUES (?,?)');
  insertLike.run(2, 1);
  insertLike.run(3, 1);
  insertLike.run(3, 9);

  const insertBooking = db.prepare(
    'INSERT INTO wang_bookings (user_id,name,date,slot,guests,phone,note,status,created_at) VALUES (?,?,?,?,?,?,?,?,?)'
  );
  const d = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  insertBooking.run(2, '林珊', d(2), '18:30', 4, '13900000000', '有一位不吃辣，其余正常。', 'new', now());
  insertBooking.run(null, '王先生', d(2), '19:30', 2, '13612349876', '靠窗的位子。', 'ok', now());
  insertBooking.run(null, '刘女士', d(3), '17:30', 6, '13388665520', '', 'new', now());

  console.log('[db] seeded', seed.items.length, 'items /', seed.notes.length, 'notes');
}

const total = db.prepare('SELECT COUNT(*) AS c FROM wang_items').get().c;
if (!total) seedAll();

module.exports = { db, hashPassword, verifyPassword, now };
