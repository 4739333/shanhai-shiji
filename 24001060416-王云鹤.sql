-- ============================================================
-- 大连寻鲜记 · 山海食集 数据库导出
-- 作者：王云鹤　学号：24001060416　时间：2026-12
-- 数据库：SQLite 3（路径 A：真实后端 + 真实数据库）
-- 重建方式：sqlite3 app.db < 24001060416-王云鹤.sql
-- ============================================================

PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

DROP TABLE IF EXISTS wang_favorites;
DROP TABLE IF EXISTS wang_likes;
DROP TABLE IF EXISTS wang_comments;
DROP TABLE IF EXISTS wang_bookings;
DROP TABLE IF EXISTS wang_sessions;
DROP TABLE IF EXISTS wang_items;
DROP TABLE IF EXISTS wang_notes;
DROP TABLE IF EXISTS wang_zones;
DROP TABLE IF EXISTS wang_users;

-- ---------- 表：wang_users ----------
CREATE TABLE wang_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  avatar TEXT NOT NULL DEFAULT '#2E4B47',
  bio TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

-- ---------- 表：wang_sessions ----------
CREATE TABLE wang_sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES wang_users(id) ON DELETE CASCADE
);

-- ---------- 表：wang_zones ----------
CREATE TABLE wang_zones (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  depth TEXT NOT NULL,
  temp TEXT NOT NULL,
  substrate TEXT NOT NULL,
  flow TEXT NOT NULL,
  note TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

-- ---------- 表：wang_items ----------
CREATE TABLE wang_items (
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

-- ---------- 表：wang_notes ----------
CREATE TABLE wang_notes (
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

-- ---------- 表：wang_favorites ----------
CREATE TABLE wang_favorites (
  user_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, item_id)
);

-- ---------- 表：wang_likes ----------
CREATE TABLE wang_likes (
  user_id INTEGER NOT NULL,
  item_id INTEGER NOT NULL,
  PRIMARY KEY (user_id, item_id)
);

-- ---------- 表：wang_comments ----------
CREATE TABLE wang_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'show',
  created_at TEXT NOT NULL
);

-- ---------- 表：wang_bookings ----------
CREATE TABLE wang_bookings (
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

-- ---------- 测试数据 ----------

-- wang_users：3 行
INSERT INTO wang_users (id, name, phone, password, role, avatar, bio, created_at) VALUES (1, '管理员', '13800000000', '4d9742d75e2250b1:de90bb038ef29bb5a925ccd4b2903dbb133d6788a409af4f47dce3a8434381b8', 'admin', '#2E4B47', '负责上架和下架。', '2026-12-07T13:52:25.203Z');
INSERT INTO wang_users (id, name, phone, password, role, avatar, bio, created_at) VALUES (2, '林珊', '13900000000', '9394237d7da81091:0d08b2d153af2eceed9cf6f8cf8f03779693f705bef80d6ecee6660142333cd8', 'user', '#A9761B', '常客，第十四次来。', '2026-12-07T13:52:25.224Z');
INSERT INTO wang_users (id, name, phone, password, role, avatar, bio, created_at) VALUES (3, '陈默', '13700000000', '8589b506b8b37462:d91a19dc82f2bc836cdf86fce3da5a96f810031f6c6da42a4474ba28d0a2028c', 'user', '#4A5753', '周末带女儿来。', '2026-12-07T13:52:25.246Z');

-- wang_sessions：登录态表，不导出历史数据，运行时自动生成

-- wang_zones：5 行
INSERT INTO wang_zones (code, name, depth, temp, substrate, flow, note, sort) VALUES ('intertidal', '礁石潮间带', '0 至 −2 m', '6.8 °C', '片麻岩礁', '潮差 3.2 m', '落潮时露出来两个小时。采它要算准潮时，走慢了就被水堵在礁石上。', 1);
INSERT INTO wang_zones (code, name, depth, temp, substrate, flow, note, sort) VALUES ('shallow', '浅海砂底', '−2 至 −8 m', '7.2 °C', '细砂夹贝壳', '流速 0.4 m/s', '沙底的东西干净，但吐沙要一夜。蛤蜊在池子里养十二个小时才上灶。', 2);
INSERT INTO wang_zones (code, name, depth, temp, substrate, flow, note, sort) VALUES ('raft', '筏养区', '−8 至 −15 m', '9.1 °C', '悬绳养殖', '流速 0.6 m/s', '筏子是海上的田。绳子垂下去三米，扇贝挂在上面长，不碰底，不带泥。', 3);
INSERT INTO wang_zones (code, name, depth, temp, substrate, flow, note, sort) VALUES ('deep', '深水礁', '−15 至 −30 m', '11.4 °C', '岩礁缝隙', '流速 0.8 m/s', '这一带要潜水下去。海胆吃裙带菜长大，鲍鱼躲在缝里，得用手摸。', 4);
INSERT INTO wang_zones (code, name, depth, temp, substrate, flow, note, sort) VALUES ('mountain', '山与河口', '陆地一侧', '—', '棕壤土', '不受潮汐', '海边的山也进菜单。玉米面、山野菜、苹果，都是船上人家里种的。', 5);

-- wang_items：12 行
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (1, 'zi-haidan', '紫海胆', '大连紫海胆', 'catch', 'deep', '4 至 6 月', '潜水', '黄满，回甘，尾段有一点奶味。', '一只约 60 g', 128, '只', 24, 'on', 0, 'ingredient-urchin.jpg', '["ingredient-urchin.jpg","dish-01.jpg"]', '四到六月的黄最厚，过了七月就开始散。潜水员一天只带上来三十来只。', '海胆吃裙带菜长大，所以它的黄是什么颜色，取决于它住的那片礁上长什么。獐子岛北面的礁石水清、流急，海胆的刺是深紫近黑，黄却亮得像蛋黄。捞它要下到十五米，一次憋气一分半，一天来回四十趟。', '[{"t":"−18 m","title":"潜水","text":"清晨下水，用手一只只抠下来，太小和太瘦的留在原地。"},{"t":"06:40","title":"上岸","text":"装进带冰的泡沫箱，不洗海水，保持原味。"},{"t":"11:30","title":"上桌","text":"现开现做。开壳后十分钟内不用，黄就会塌。"}]', 12, 120, '2026-12-07T13:52:25.181Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (2, 'zhouwen-panbao', '皱纹盘鲍', '三龄鲍 / 鲍鱼', 'catch', 'deep', '5 至 8 月', '潜水', '厚、弹，久煮不柴。', '一只约 120 g', 88, '只', 16, 'on', 0, 'ingredient-abalone.jpg', '["ingredient-abalone.jpg","dish-02.jpg"]', '只收三龄以上的。壳长不到八厘米的，我们让它再长一年。', '鲍鱼长得慢，三年才够厚。它们白天躲在礁缝里，晚上出来啃海带，所以潜水员要在礁石背面摸。旅顺这边的礁是片麻岩，缝多，鲍鱼吸得紧，撬的时候得用薄铲，伤了裙边就卖不上价。', '[{"t":"−12 m","title":"摸礁","text":"沿礁缝一个一个摸，不看，全靠手。"},{"t":"07:10","title":"静养","text":"回店后用海水静养六小时，吐净沙。"},{"t":"11:30","title":"上桌","text":"带壳蒸六分钟，只放葱丝和一点酱油。"}]', 19, 173, '2026-12-06T13:52:25.182Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (3, 'xiayi-shanbei', '虾夷扇贝', '长海扇贝', 'catch', 'raft', '3 至 6 月', '筏绳', '闭壳肌厚，甜。', '一斤约 8 只', 36, '斤', 40, 'on', 0, 'ingredient-scallop.jpg', '["ingredient-scallop.jpg","dish-05.jpg"]', '长海筏区的货，壳上不带泥。养殖三年才收，一年只收一季。', '扇贝挂在筏绳上长，不碰底，所以壳干净。长海的筏区水深十米上下，流速快，饵料足，贝柱比近岸的厚一圈。收的时候整串提上来，在船上就脱壳，只留贝柱和裙边。', '[{"t":"05:30","title":"起筏","text":"整串绳提上船，现场脱壳，冰水洗净。"},{"t":"08:00","title":"分拣","text":"按贝柱大小分三档，四厘米以上进厨房。"},{"t":"11:30","title":"上桌","text":"炭火四分钟，刚断生就离火。"}]', 26, 226, '2026-12-05T13:52:25.182Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (4, 'huang-xianzi', '黄蚬子', '金州湾黄蚬', 'catch', 'shallow', '5 至 9 月', '耙网', '汤色乳白，鲜得直白。', '一斤约 40 只', 28, '斤', 60, 'on', 0, 'ingredient-clam.jpg', '["ingredient-clam.jpg","dish-04.jpg"]', '金州湾的砂底货，壳薄，肉甜。吐沙要一整夜，急不得。', '黄蚬子住在砂底，靠水管滤食。金州湾的砂细，混着碎贝壳，长出来的蚬子壳薄、肉甜。耙网拖过砂面，蚬子进网，小个的从网眼漏回去。回店后放在流水池里养一夜，吐净沙才能上灶。', '[{"t":"05:50","title":"耙网","text":"小船拖网四十分钟，一网三四十斤。"},{"t":"08:30","title":"吐沙","text":"流水池养十二小时，水温压在 12 度。"},{"t":"11:30","title":"上桌","text":"滚水下锅三分钟，只放姜和一点盐。"}]', 33, 279, '2026-12-04T13:52:25.182Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (5, 'zi-yibei', '紫贻贝', '海虹', 'catch', 'intertidal', '11 至 3 月', '手采', '肉紧，煮汤发甜。', '一斤约 30 只', 12, '斤', 80, 'on', 1, 'ingredient-mussel.jpg', '["ingredient-mussel.jpg"]', '天越冷越肥。落潮时下礁石，两个人一小时能采三十斤。', '紫贻贝长在潮间带的礁石上，一簇一簇。冬天水冷，肉最紧，煮出来的汤发甜。采它要算潮时，退潮后两个小时是窗口，走慢了就被水堵在礁石上，得等下一轮。', '[{"t":"低潮前 1 h","title":"下礁","text":"穿防滑靴，沿着礁石边走边撬。"},{"t":"回潮前 1 h","title":"上岸","text":"两小时必须撤，海水一涨就没路。"},{"t":"11:30","title":"上桌","text":"清水煮开，只放姜片，汤白就关火。"}]', 14, 332, '2026-12-03T13:52:25.182Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (6, 'ba-yu', '鲅鱼', '蓝点马鲛', 'catch', 'shallow', '4 至 6 月 / 9 至 11 月', '流网', '肉厚，刺少，适合做馅。', '一条约 1.5 kg', 46, '斤', 30, 'on', 1, 'ingredient-mackerel.jpg', '["ingredient-mackerel.jpg","dish-03.jpg"]', '秋天的鱼肉最紧。包饺子要用当天回的，隔一夜就散。', '鲅鱼是洄游鱼，春天北上产卵，秋天南下越冬，一年两汛。秋天的鱼吃得多，肉紧、油足，最适合打馅。流网放在水下十几米，鱼撞上去缠住，凌晨收网，天亮前回港。', '[{"t":"03:50","title":"收网","text":"摸黑起网，鱼还在跳，直接进冰舱。"},{"t":"05:40","title":"靠港","text":"3 号泊位卸货，按大小分两档。"},{"t":"11:30","title":"上桌","text":"当天打馅包饺子，隔夜的不做馅。"}]', 21, 385, '2026-12-02T13:52:25.182Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (7, 'haidan-zhengdan', '海胆蒸蛋', '一只海胆，两个蛋', 'dish', 'deep', '4 至 6 月', '60°C 蒸 8 分钟', '嫩、鲜，黄还是软的。', '一人份', 68, '份', 8, 'on', 0, 'dish-01.jpg', '["dish-01.jpg","ingredient-urchin.jpg"]', '蛋液过筛两遍，蒸到刚凝就离火。海胆最后放，靠余温烫到半熟。', '这道菜的关键不是海胆，是蛋。蛋液和水的比例一比一点五，过筛两遍去泡，小火蒸八分钟，中间不能开盖。海胆最后放，靠余温烫到半熟，黄还是软的，入口才不腥。', '[{"t":"10:40","title":"打蛋","text":"蛋液过筛两遍，撇净浮沫。"},{"t":"11:10","title":"蒸","text":"60 度蒸八分钟，关火焖两分钟。"},{"t":"11:30","title":"铺海胆","text":"三瓣海胆摆在面上，撒一点盐。"}]', 28, 438, '2026-12-01T13:52:25.182Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (8, 'qingzheng-baoyu', '清蒸鲍鱼', '带壳上', 'dish', 'deep', '5 至 8 月', '带壳蒸 6 分钟', '弹，汁水自己出。', '三只一份', 88, '份', 5, 'on', 0, 'dish-02.jpg', '["dish-02.jpg","ingredient-abalone.jpg"]', '只放葱丝和一点酱油。鲍鱼自己出汤，不用加高汤。', '鲍鱼蒸久了就老，六分钟是上限。带壳蒸，壳里的汁水不会跑。出锅后泼一勺热油，葱丝一激就香。酱油只用一点，多了压味。', '[{"t":"11:00","title":"刷壳","text":"硬刷刷净裙边，不改刀。"},{"t":"11:20","title":"蒸","text":"大火六分钟，出锅倒掉腥水。"},{"t":"11:26","title":"泼油","text":"葱丝铺面，热油一勺，酱油几滴。"}]', 35, 491, '2026-11-30T13:52:25.182Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (9, 'bayu-jiaozi', '鲅鱼饺子', '手打鱼糜', 'dish', 'shallow', '4 至 6 月 / 9 至 11 月', '手打鱼糜，现包', '皮薄，咬开有汤。', '十二只一份', 42, '份', 14, 'on', 1, 'dish-03.jpg', '["dish-03.jpg","ingredient-mackerel.jpg"]', '鱼肉和猪肥膘三七开，顺一个方向搅上劲。', '鲅鱼去皮去刺，用刀背刮成茸，加三成猪肥膘，顺一个方向搅。搅到发黏、能挂住筷子，馅才算好。皮要薄，包的时候留一点空气，煮出来才有汤。', '[{"t":"09:00","title":"刮茸","text":"刀背顺纹刮，筋和刺都挑掉。"},{"t":"10:30","title":"打馅","text":"三七开，加姜水，顺一个方向搅。"},{"t":"11:40","title":"现包","text":"现包现煮，一锅十二只。"}]', 16, 164, '2026-11-29T13:52:25.182Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (10, 'huangxianzi-doufu', '黄蚬子豆腐汤', '汤色乳白', 'dish', 'shallow', '5 至 9 月', '滚水下锅，三分钟', '白汤，鲜得直接。', '一盅', 48, '份', 9, 'on', 0, 'dish-04.jpg', '["dish-04.jpg","ingredient-clam.jpg"]', '蚬子吐沙一夜。汤只用姜和一点盐，白得像牛奶是蚬子自己的事。', '黄蚬子的汤本来就白，不用加奶，也不用高汤。关键是蚬子要吐净沙，火要大，水滚了下锅，三分钟就关。豆腐用卤水的，切大块，煮久了也不碎。', '[{"t":"10:20","title":"吐沙","text":"流水养一夜，下锅前再冲两遍。"},{"t":"11:15","title":"滚汤","text":"水滚下蚬子，开口就捞。"},{"t":"11:28","title":"下豆腐","text":"卤水豆腐切块，煮两分钟，撒葱花。"}]', 23, 217, '2026-11-28T13:52:25.182Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (11, 'tankao-shanbei', '炭烤虾夷扇贝', '两只起', 'dish', 'raft', '3 至 6 月', '炭火 4 分钟', '蒜香，贝柱刚断生。', '两只一份', 36, '份', 2, 'on', 0, 'dish-05.jpg', '["dish-05.jpg","ingredient-scallop.jpg"]', '壳先烤热，贝柱刚断生就离火。蒜蓉里掺一点剁椒，压腥。', '炭烤的难点是火候。壳先上架烤热，再放贝柱，四面受热。蒜蓉提前炒过，生蒜的冲味去掉一半，掺一点剁椒，只提香不提辣。贝柱中间还有点透明的时候就离火，余温会把它做完。', '[{"t":"10:50","title":"炒蒜","text":"蒜蓉小火炒香，加剁椒和一点糖。"},{"t":"11:20","title":"上架","text":"壳烤热，铺粉丝，放贝柱。"},{"t":"11:26","title":"离火","text":"四分钟，贝柱刚断生就上桌。"}]', 30, 270, '2026-11-27T13:52:25.182Z');
INSERT INTO wang_items (id, slug, name, alias, type, zone_code, season, method, flavor, spec, price, unit, stock, status, in_season, img, gallery, summary, story, steps, likes, views, created_at) VALUES (12, 'xianyu-bingzi', '咸鱼饼子', '船上的早饭', 'dish', 'mountain', '全年', '铁锅煎，现贴', '粗粮配咸鲜。', '三块饼，两块鱼', 38, '份', 11, 'on', 1, 'dish-06.jpg', '["dish-06.jpg","article-mountain.jpg"]', '鱼是秋天自己晒的，饼子是现贴的。本来是船上人的早饭。', '咸鱼是秋天晒的鲅鱼，抹盐、压石、晾七天，收进坛子里。饼子用粗玉米面，开水烫一半，凉水和一半，贴锅边，小火烙出焦壳。粗粮配咸鲜，是船上人的早饭，现在全天都有。', '[{"t":"09:30","title":"烫面","text":"玉米面开水烫一半，揉成团醒半小时。"},{"t":"10:40","title":"煎鱼","text":"咸鱼泡两小时去盐，铁锅煎到两面焦。"},{"t":"11:20","title":"贴饼","text":"锅边贴饼，盖盖小火八分钟。"}]', 37, 323, '2026-11-26T13:52:25.182Z');

-- wang_notes：4 行
INSERT INTO wang_notes (id, slug, title, category, cover, excerpt, body, author, read_min, views, published_at) VALUES (1, 'laohutan-4am', '凌晨四点的老虎滩', '渔港', 'hero-port.jpg', '船比天亮得早。四点十分，第一盏灯从防波堤后面转出来，码头上的人才开始说话。', '四点十分，第一盏灯从防波堤后面转出来。那是老李的船，二十吨，木壳，跑了十九年。灯是暖黄的，在海雾里晕开一团，像有人提着一盏灯笼走近。

码头上的人这时候才开口。之前大家都站着，手插在袖子里，谁也不说话。冰早就铺好了，白色的碎冰堆在水泥地上，冒着一点凉气。

靠港的顺序是固定的，先到先卸。老李把缆绳甩上来，绳子湿的，落在水泥地上啪一声。舱盖掀开，一股冷腥味涌出来，混着柴油。

分拣在五点四十开始。三个人一组，按大小和状态分三档。够格的进厨房，剩下的进门口冰台。粉笔写在水泥地上，写完就擦。

天亮是六点二十左右。那时候最后一船也卸完了，码头安静下来，只剩海鸥和抽水机的声音。我们把最后一箱冰盖上，回去烧水。', '周德海', 6, 1284, '2026-11-18');
INSERT INTO wang_notes (id, slug, title, category, cover, excerpt, body, author, read_min, views, published_at) VALUES (2, 'sorting-table', '分拣台上的三档', '渔港', 'provenance.jpg', '一档进厨房，二档进冰台，三档送回海里。分档的标准写在老陈的手上，不在纸上。', '分拣台是不锈钢的，一米二宽，六米长，上面永远有一层水。手伸进去是冷的，指关节一会儿就僵。

一档看三样：眼睛、鳃、按下去能不能弹回来。眼睛清亮、鳃是暗红、按下去有弹性，进厨房。

二档是差一点的，还能吃，但不适合做刺身和清蒸。进门口冰台，按斤卖，价格是厨房的一半。

三档直接送回海里。这不是浪费，是规矩。太小的、带籽的、壳破了的，都放回去。老陈说，你今天多留一只，明年就少一窝。

这套标准不在纸上，在老陈的手上。他摸一下就知道，说不清，但从来没判错过。', '陈守业', 4, 863, '2026-11-06');
INSERT INTO wang_notes (id, slug, title, category, cover, excerpt, body, author, read_min, views, published_at) VALUES (3, 'corn-field', '山那边的玉米地', '山海', 'article-mountain.jpg', '海边的山不长很多东西，但玉米、地瓜和苹果长得很好。咸鱼饼子的饼，用的是山那边的面。', '从渔港往北走二十公里，就是山。山不高，坡陡，土层薄，种不了细粮，但玉米和地瓜长得很好。

玉米是五月种的，九月底收。收下来晒半个月，脱粒，磨成面。粗面带着胚芽，颜色发黄，闻着有一点甜。

咸鱼饼子的饼，用的就是这种面。开水烫一半，凉水和一半，揉成团，贴锅边。烙出来的饼外焦里软，配咸鱼正好。

山上还有苹果，国光，酸度高，现在种的人少了。我们收一点做酱，配鱼吃，解腻。

海边的人吃海，也吃山。这两样凑在一起，才是一顿饭。', '王秀兰', 5, 642, '2026-10-24');
INSERT INTO wang_notes (id, slug, title, category, cover, excerpt, body, author, read_min, views, published_at) VALUES (4, 'urchin-six-months', '海胆的六个月', '时令', 'ingredient-urchin.jpg', '四月黄最厚，六月开始散，十月只剩一层薄壳。同一片礁，同一种海胆，味道差得很远。', '海胆的黄，其实是生殖腺。它随季节胀缩，一年里只有几个月是满的。

四月到六月，水温回升，海胆吃得多，黄最厚，颜色也最亮。这时候生吃最好，甜，尾段有一点奶味。

七月开始产卵，黄变稀，颜色发暗。八月到九月几乎不能看，我们就不卖了。

十月以后慢慢恢复，但长不到春天那个程度。冬天的海胆黄偏薄，适合蒸蛋，不适合生吃。

所以菜单上写“4 至 6 月”不是客气话，是它真的只有这几个月。过了季，我们宁可不做。', '林珊', 7, 2013, '2026-09-30');

-- wang_favorites：3 行
INSERT INTO wang_favorites (user_id, item_id, created_at) VALUES (2, 1, '2026-12-07T13:52:25.247Z');
INSERT INTO wang_favorites (user_id, item_id, created_at) VALUES (2, 3, '2026-12-07T13:52:25.247Z');
INSERT INTO wang_favorites (user_id, item_id, created_at) VALUES (3, 9, '2026-12-07T13:52:25.247Z');

-- wang_comments：5 行
INSERT INTO wang_comments (id, item_id, user_id, body, status, created_at) VALUES (1, 1, 2, '上周买的，黄真的很满。开的时候小心刺。', 'show', '2026-12-07T13:52:25.247Z');
INSERT INTO wang_comments (id, item_id, user_id, body, status, created_at) VALUES (2, 1, 3, '带孩子去看的，他盯着活海胆看了十分钟。', 'show', '2026-12-07T12:52:25.247Z');
INSERT INTO wang_comments (id, item_id, user_id, body, status, created_at) VALUES (3, 3, 2, '贝柱比菜市场的厚一圈，炭烤最香。', 'show', '2026-12-07T11:52:25.247Z');
INSERT INTO wang_comments (id, item_id, user_id, body, status, created_at) VALUES (4, 9, 3, '饺子皮薄，咬开真有汤。', 'show', '2026-12-07T10:52:25.247Z');
INSERT INTO wang_comments (id, item_id, user_id, body, status, created_at) VALUES (5, 4, 2, '汤白得像牛奶，不用加任何东西。', 'show', '2026-12-07T09:52:25.247Z');

-- ---------- 索引 ----------

CREATE INDEX idx_items_type ON wang_items(type);
CREATE INDEX idx_items_zone ON wang_items(zone_code);
CREATE INDEX idx_notes_cat ON wang_notes(category);
CREATE INDEX idx_comments_item ON wang_comments(item_id);

COMMIT;
PRAGMA foreign_keys = ON;