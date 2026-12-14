/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   共用层：接口、登录态、外壳（搜索 / 抽屉 / 提示）与渲染工具
   命名统一 wang_ 前缀 */

const WANG_API_BASE = location.protocol === 'file:' ? 'http://localhost:0416/api' : '/api';
const WANG_IMG = 'assets/img/';

const wang_state = {
  token: localStorage.getItem('wang_token') || '',
  user: null,
  ready: false
};

/* ---------------- 接口 ---------------- */

async function wang_fetch(path, options) { /* 〔报告索引：3.2 统一请求封装〕 */
  const opt = options || {};
  const headers = Object.assign({ 'Content-Type': 'application/json' }, opt.headers || {});
  if (wang_state.token) headers.Authorization = 'Bearer ' + wang_state.token;

  let res;
  try {
    res = await fetch(WANG_API_BASE + path, Object.assign({}, opt, { headers }));
  } catch (err) {
    throw new Error('连不上本地服务，请用 npm start 启动后访问 http://localhost:0416');
  }
  const data = await res.json().catch(function () {
    return { ok: false, message: '返回的不是 JSON' };
  });
  if (!res.ok || data.ok === false) {
    const error = new Error(data.message || '请求失败');
    error.status = res.status;
    throw error;
  }
  return data;
}

const wang_api = {
  items: (params) => wang_fetch('/items?' + new URLSearchParams(params || {}).toString()),
  item: (id) => wang_fetch('/items/' + id),
  search: (q) => wang_fetch('/search?q=' + encodeURIComponent(q)),
  zones: () => wang_fetch('/zones'),
  stats: () => wang_fetch('/stats'),
  notes: (params) => wang_fetch('/notes?' + new URLSearchParams(params || {}).toString()),
  note: (id) => wang_fetch('/notes/' + id),

  login: (phone, password) => wang_fetch('/auth/login', { method: 'POST', body: JSON.stringify({ phone, password }) }),
  register: (payload) => wang_fetch('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => wang_fetch('/auth/me'),
  logout: () => wang_fetch('/auth/logout', { method: 'POST' }),
  updateMe: (payload) => wang_fetch('/auth/me', { method: 'PATCH', body: JSON.stringify(payload) }),

  favorites: () => wang_fetch('/me/favorites'),
  myComments: () => wang_fetch('/me/comments'),
  myBookings: () => wang_fetch('/me/bookings'),

  favorite: (id) => wang_fetch('/items/' + id + '/favorite', { method: 'POST' }),
  like: (id) => wang_fetch('/items/' + id + '/like', { method: 'POST' }),
  comments: (id) => wang_fetch('/items/' + id + '/comments'),
  addComment: (id, body) => wang_fetch('/items/' + id + '/comments', { method: 'POST', body: JSON.stringify({ body }) }),
  booking: (payload) => wang_fetch('/bookings', { method: 'POST', body: JSON.stringify(payload) }),

  adminOverview: () => wang_fetch('/admin/overview'),
  adminItems: (params) => wang_fetch('/admin/items?' + new URLSearchParams(params || {}).toString()),
  adminItemSave: (id, payload) => wang_fetch('/admin/items' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) }),
  adminItemDelete: (id) => wang_fetch('/admin/items/' + id, { method: 'DELETE' }),
  adminNotes: (params) => wang_fetch('/admin/notes?' + new URLSearchParams(params || {}).toString()),
  adminNoteSave: (id, payload) => wang_fetch('/admin/notes' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) }),
  adminNoteDelete: (id) => wang_fetch('/admin/notes/' + id, { method: 'DELETE' }),
  adminComments: (params) => wang_fetch('/admin/comments?' + new URLSearchParams(params || {}).toString()),
  adminCommentStatus: (id, status) => wang_fetch('/admin/comments/' + id, { method: 'PATCH', body: JSON.stringify({ status }) }),
  adminCommentDelete: (id) => wang_fetch('/admin/comments/' + id, { method: 'DELETE' }),
  adminBookings: (params) => wang_fetch('/admin/bookings?' + new URLSearchParams(params || {}).toString()),
  adminBookingStatus: (id, status) => wang_fetch('/admin/bookings/' + id, { method: 'PATCH', body: JSON.stringify({ status }) }),
  adminBookingDelete: (id) => wang_fetch('/admin/bookings/' + id, { method: 'DELETE' }),
  adminUsers: (params) => wang_fetch('/admin/users?' + new URLSearchParams(params || {}).toString()),
  adminUserSave: (id, payload) => wang_fetch('/admin/users' + (id ? '/' + id : ''), { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) }),
  adminUserDelete: (id) => wang_fetch('/admin/users/' + id, { method: 'DELETE' })
};

/* ---------------- 登录态 ---------------- */

const wang_auth = {
  async load() {
    if (!wang_state.token) {
      wang_state.ready = true;
      return null;
    }
    try {
      const data = await wang_api.me();
      wang_state.user = data.user;
      wang_state.counts = data.counts || {};
    } catch (err) {
      wang_state.token = '';
      wang_state.user = null;
      localStorage.removeItem('wang_token');
    }
    wang_state.ready = true;
    return wang_state.user;
  },
  setSession(token, user) {
    wang_state.token = token;
    wang_state.user = user;
    localStorage.setItem('wang_token', token);
  },
  async logout() {
    try { await wang_api.logout(); } catch (e) { /* 忽略 */ }
    wang_state.token = '';
    wang_state.user = null;
    localStorage.removeItem('wang_token');
  },
  isAdmin() {
    return !!wang_state.user && wang_state.user.role === 'admin';
  },
  needLogin(next) {
    const target = next || (location.pathname.split('/').pop() + location.search);
    location.href = 'login.html?next=' + encodeURIComponent(target);
  }
};

/* ---------------- 工具 ---------------- */

function wang_el(sel, root) { return (root || document).querySelector(sel); }
function wang_els(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

function wang_esc(str) {
  return String(str == null ? '' : str).replace(/[&<>"']/g, function (m) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
  });
}

function wang_money(n) {
  return Number(n || 0).toLocaleString('zh-CN');
}

function wang_date(iso) {
  if (!iso) return '';
  return String(iso).slice(0, 10).replace(/-/g, '.');
}

function wang_datetime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return String(iso).slice(0, 16);
  const p = (v) => ('0' + v).slice(-2);
  return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

function wang_img(name) {
  return WANG_IMG + (name || 'hero-port.jpg');
}

function wang_icon(name, cls) { /* 〔报告索引：扩展④ iconfont图标注入〕 */
  return '<svg class="wang_icon ' + (cls || '') + '" aria-hidden="true"><use href="assets/iconfont/sprite.svg#i-' + name + '"></use></svg>';
}

let wang_toastTimer = null;
function wang_toast(message) {
  let box = document.getElementById('wang_toast');
  if (!box) {
    box = document.createElement('div');
    box.id = 'wang_toast';
    box.className = 'wang_toast';
    box.setAttribute('role', 'status');
    document.body.appendChild(box);
  }
  box.textContent = message;
  box.classList.add('wang_is-on');
  clearTimeout(wang_toastTimer);
  wang_toastTimer = setTimeout(function () { box.classList.remove('wang_is-on'); }, 2600);
}

function wang_scrollTo(sel, offset) {
  const el = typeof sel === 'string' ? document.querySelector(sel) : sel;
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - (offset == null ? 80 : offset);
  window.scrollTo({ top, behavior: 'smooth' });
}

function wang_debounce(fn, wait) { /* 〔报告索引：效果6 搜索防抖〕 */
  let timer = null;
  return function () {
    const args = arguments;
    clearTimeout(timer);
    timer = setTimeout(function () { fn.apply(null, args); }, wait || 250);
  };
}

/* 最近浏览（本地存储） */
const wang_recent = { /* 〔报告索引：效果4 本地存储·最近浏览〕 */
  key: 'wang_recent',
  list() {
    try { return JSON.parse(localStorage.getItem(this.key) || '[]'); } catch (e) { return []; }
  },
  push(item) {
    if (!item || !item.id) return;
    const list = this.list().filter((x) => x.id !== item.id);
    list.unshift({ id: item.id, name: item.name, img: item.img, price: item.price, unit: item.unit, type: item.type });
    localStorage.setItem(this.key, JSON.stringify(list.slice(0, 6)));
  }
};

/* ---------------- 卡片渲染 ---------------- */

function wang_card(item) { /* 〔报告索引：卡片渲染 4:3图+名称/别名/价格/标签〕 */
  const out = item.stock <= 0 || item.status === 'soldout';
  const flag = out
    ? '<span class="wang_card__flag wang_card__flag--out">售完</span>'
    : item.inSeason
      ? '<span class="wang_card__flag">当季</span>'
      : '';
  return (
    '<article class="wang_card">' +
      '<div class="wang_card__media">' +
        '<a href="detail.html?id=' + item.id + '"><img src="' + wang_img(item.img) + '" alt="' + wang_esc(item.name) + '" loading="lazy" width="820" height="615"></a>' +
        flag +
        '<button class="wang_card__fav' + (item.favorited ? ' wang_is-on' : '') + '" data-wang_fav="' + item.id + '" aria-label="收藏 ' + wang_esc(item.name) + '" aria-pressed="' + (item.favorited ? 'true' : 'false') + '">' +
          wang_icon(item.favorited ? 'heart-fill' : 'heart', 'wang_icon--sm') +
        '</button>' +
      '</div>' +
      '<div class="wang_card__body">' +
        '<div class="wang_card__top">' +
          '<a class="wang_card__name" href="detail.html?id=' + item.id + '">' + wang_esc(item.name) + '</a>' +
          '<span class="wang_card__alias">' + wang_esc(item.alias) + '</span>' +
        '</div>' +
        '<p class="wang_card__desc">' + wang_esc(item.summary) + '</p>' +
        '<div class="wang_card__foot">' +
          '<span class="wang_price">' + wang_money(item.price) + '<em>/ ' + wang_esc(item.unit) + '</em></span>' +
          '<div class="wang_tagrow">' +
            '<span class="wang_tag">' + wang_esc(item.zoneName) + '</span>' +
            '<span class="wang_tag wang_tag--season">' + wang_esc(item.season) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</article>'
  );
}

function wang_noteCard(note) {
  return (
    '<article class="wang_notecard">' +
      '<a class="wang_notecard__media" href="article.html?id=' + note.id + '"><img src="' + wang_img(note.cover) + '" alt="' + wang_esc(note.title) + '" loading="lazy"></a>' +
      '<div class="wang_notecard__meta"><span>' + wang_esc(note.category) + '</span><span>' + wang_date(note.published_at || note.publishedAt) + '</span><span>' + (note.read_min || note.readMin) + ' 分钟</span></div>' +
      '<a href="article.html?id=' + note.id + '"><h3>' + wang_esc(note.title) + '</h3></a>' +
      '<p>' + wang_esc(note.excerpt) + '</p>' +
    '</article>'
  );
}

/* ---------------- 外壳 ---------------- */

function wang_shell() { /* 〔报告索引：效果6 全局搜索面板注入〕 */
  if (!document.getElementById('wang_searchpanel')) {
    const panel = document.createElement('div');
    panel.className = 'wang_searchpanel';
    panel.id = 'wang_searchpanel';
    panel.innerHTML =
      '<div class="wang_wrap wang_searchpanel__in">' +
        '<form id="wang_searchForm" role="search">' +
          wang_icon('search', 'wang_icon--lg') +
          '<input id="wang_searchInput" type="search" placeholder="搜海货、食单或笔记" autocomplete="off" aria-label="搜索">' +
          '<button class="wang_btn wang_btn--solid wang_btn--sm" type="submit">搜索</button>' +
        '</form>' +
        '<div class="wang_searchpanel__hint">' +
          ['海胆', '鲍鱼', '扇贝', '饺子', '渔港'].map(function (w) {
            return '<a class="wang_chip" href="seafood.html?q=' + encodeURIComponent(w) + '">' + w + '</a>';
          }).join('') +
        '</div>' +
        '<div class="wang_result" id="wang_searchResult"></div>' +
      '</div>';
    document.body.appendChild(panel);
  }

  if (!document.getElementById('wang_drawer')) {
    const drawer = document.createElement('div');
    drawer.className = 'wang_drawer';
    drawer.id = 'wang_drawer';
    drawer.innerHTML =
      '<nav class="wang_drawer__nav" aria-label="移动导航">' +
        '<a href="index.html"><i>01</i>首页</a>' +
        '<a href="seafood.html"><i>02</i>海货</a>' +
        '<a href="menu.html"><i>03</i>食单</a>' +
        '<a href="notes.html"><i>04</i>笔记</a>' +
        '<a href="account.html"><i>05</i>我的</a>' +
      '</nav>' +
      '<div class="wang_drawer__foot">' +
        '<p class="wang_meta">大连市中山区滨海东路 12 号</p>' +
        '<p class="wang_meta">0411 8266 0411　周二至周日</p>' +
        '<p class="wang_meta">38°52′N 121°38′E</p>' +
      '</div>';
    document.body.appendChild(drawer);
  }

  if (!document.getElementById('wang_top')) {
    const top = document.createElement('button');
    top.className = 'wang_top';
    top.id = 'wang_top';
    top.setAttribute('aria-label', '回到顶部');
    top.innerHTML = wang_icon('top', 'wang_icon--sm');
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(top);
  }

  const nav = document.getElementById('wang_nav');
  const top = document.getElementById('wang_top');
  let ticking = false;
  function onScroll() { /* 〔报告索引：效果3 滚动监听·导航变实/返回顶部〕 */
    const y = window.scrollY;
    if (nav) nav.classList.toggle('wang_is-scrolled', y > 8);
    if (top) top.classList.toggle('wang_is-on', y > 700);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* 当前页高亮 */
  const here = location.pathname.split('/').pop() || 'index.html';
  wang_els('.wang_nav__links a').forEach(function (a) {
    const href = a.getAttribute('href');
    if (href === here || (here === '' && href === 'index.html')) a.classList.add('wang_is-current');
  });

  /* 搜索面板 */
  const panel = document.getElementById('wang_searchpanel');
  const btn = document.getElementById('wang_searchBtn');
  const input = document.getElementById('wang_searchInput');
  const result = document.getElementById('wang_searchResult');

  function openSearch() {
    panel.classList.add('wang_is-open');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    setTimeout(function () { if (input) input.focus(); }, 120);
  }
  function closeSearch() {
    panel.classList.remove('wang_is-open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }
  if (btn) {
    btn.addEventListener('click', function () {
      panel.classList.contains('wang_is-open') ? closeSearch() : openSearch();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSearch(); closeDrawer(); }
  });
  document.addEventListener('click', function (e) {
    if (panel.classList.contains('wang_is-open') && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) closeSearch();
  });

  if (input) {
    input.addEventListener('input', wang_debounce(async function () {
      const q = input.value.trim();
      if (!q) { result.innerHTML = ''; return; }
      try {
        const data = await wang_api.search(q);
        result.innerHTML = data.items.map(function (it) {
          return '<a href="detail.html?id=' + it.id + '">' + wang_esc(it.name) + '<span>' + wang_esc(it.zoneName) + ' · ¥' + it.price + '</span></a>';
        }).concat(data.notes.map(function (n) {
          return '<a href="article.html?id=' + n.id + '">' + wang_esc(n.title) + '<span>笔记</span></a>';
        })).join('') || '<p class="wang_meta">没有找到，换个词试试</p>';
      } catch (err) { /* 静默 */ }
    }, 220));
  }
  const form = document.getElementById('wang_searchForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      location.href = 'seafood.html?q=' + encodeURIComponent(input.value.trim());
    });
  }

  /* 抽屉 */
  const drawer = document.getElementById('wang_drawer');
  const burger = document.getElementById('wang_burger');
  function openDrawer() {
    drawer.classList.add('wang_is-open');
    document.body.classList.add('wang_lock');
    if (burger) burger.setAttribute('aria-expanded', 'true');
  }
  function closeDrawer() {
    drawer.classList.remove('wang_is-open');
    document.body.classList.remove('wang_lock');
    if (burger) burger.setAttribute('aria-expanded', 'false');
  }
  if (burger) {
    burger.addEventListener('click', function () {
      drawer.classList.contains('wang_is-open') ? closeDrawer() : openDrawer();
    });
  }
  if (drawer) {
    drawer.addEventListener('click', function (e) { if (e.target.closest('a')) closeDrawer(); });
  }
  window.wang_closeDrawer = closeDrawer;

  /* 入场 */
  const reveals = wang_els('.wang_reveal');
  if ('IntersectionObserver' in window && reveals.length) { /* 〔报告索引：效果3 内容渐入 + 动画2〕 */
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('wang_is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('wang_is-in'); });
  }
}

/* 顶部账号区 */
function wang_paintAuth() {
  const link = document.getElementById('wang_authLink');
  const fav = document.getElementById('wang_favLink');
  if (!link) return;
  if (wang_state.user) {
    const name = wang_state.user.name || '我的';
    const initial = name.slice(0, 1);
    const wrap = document.createElement('div');
    wrap.style.display = 'flex';
    wrap.style.alignItems = 'center';
    wrap.style.gap = '4px';
    wrap.innerHTML =
      '<a class="wang_nav__user" href="account.html">' +
        '<span class="wang_avatar" style="background:' + wang_esc(wang_state.user.avatar) + '">' + wang_esc(initial) + '</span>' +
        '<span>' + wang_esc(name) + '</span>' +
      '</a>';
    if (wang_state.user.role === 'admin') {
      wrap.innerHTML += '<a class="wang_iconbtn" href="admin.html" aria-label="后台管理" title="后台管理">' + wang_icon('chart', 'wang_icon--sm') + '</a>';
    }
    link.replaceWith(wrap);
  } else {
    link.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
    link.textContent = '登录';
  }
  if (fav) {
    fav.addEventListener('click', function (e) {
      if (!wang_state.user) { e.preventDefault(); wang_auth.needLogin('account.html'); }
    });
  }
}

/* 收藏按钮统一处理 */
function wang_bindFav(scope) { /* 〔报告索引：效果8 收藏点赞〕 */
  (scope || document).addEventListener('click', async function (e) {
    const btn = e.target.closest('[data-wang_fav]');
    if (!btn) return;
    e.preventDefault();
    if (!wang_state.user) { wang_auth.needLogin(); return; }
    const id = btn.dataset.wang_fav;
    btn.disabled = true;
    try {
      const data = await wang_api.favorite(id);
      btn.classList.toggle('wang_is-on', data.favorited);
      btn.setAttribute('aria-pressed', data.favorited ? 'true' : 'false');
      btn.innerHTML = wang_icon(data.favorited ? 'heart-fill' : 'heart', 'wang_icon--sm');
      wang_toast(data.favorited ? '已加入收藏' : '已取消收藏');
    } catch (err) {
      wang_toast(err.message);
    } finally {
      btn.disabled = false;
    }
  });
}

/* 页面启动 */
async function wang_boot() {
  wang_shell();
  wang_bindFav();
  try { await wang_auth.load(); } catch (e) { /* 忽略 */ }
  wang_paintAuth();
}

window.addEventListener('DOMContentLoaded', wang_boot);
