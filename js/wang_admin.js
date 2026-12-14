/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   后台：仪表盘 + 三个完整实体（海货与食单 / 笔记 / 用户）+ 评论与预订审核
   每个列表都带搜索与分页 */

(function () {
  'use strict';

  const wang_admin = {
    view: 'dash',
    _chart: null,
    q: { items: '', notes: '', users: '', comments: '', bookings: '' },
    page: { items: 1, notes: 1, users: 1, comments: 1, bookings: 1 },
    size: { items: 8, notes: 6, users: 8, comments: 8, bookings: 8 },
    filter: { type: '', comment: '', booking: '' },
    items: [],
    notes: [],
    users: [],
    editingItem: 0,
    editingNote: 0,
    editingUser: 0
  };

  const wang_titles = {
    dash: ['仪表盘', '今天的到港、评论和订位'],
    items: ['海货与食单', '增删改查，改完前台立刻生效'],
    notes: ['笔记', '写完发布，前台按日期倒序'],
    users: ['用户', '账号、角色与互动计数'],
    comments: ['评论', '可以隐藏，也可以删'],
    bookings: ['预订', '确认、取消或删除']
  };

  function wang_badge(status) {
    if (status === 'on') return '<span class="wang_badge wang_badge--on">上架</span>';
    if (status === 'soldout') return '<span class="wang_badge wang_badge--warn">售完</span>';
    return '<span class="wang_badge wang_badge--off">下架</span>';
  }

  function wang_pagerHtml(key, res) { /* 〔报告索引：效果7 后台分页器〕 */
    const pages = res.pages || 1;
    const cur = res.page || 1;
    const from = Math.max(1, Math.min(cur - 1, pages - 2));
    const to = Math.min(pages, from + 2);
    let nums = '';
    for (let i = from; i <= to; i++) {
      nums += '<button data-wang_page="' + key + ':' + i + '"' + (i === cur ? ' class="wang_is-on"' : '') + '>' + i + '</button>';
    }
    return '<span class="wang_meta">共 ' + res.total + ' 条 · 第 ' + cur + ' / ' + pages + ' 页</span>' +
      '<div class="wang_pager__pages">' +
        '<button data-wang_page="' + key + ':' + (cur - 1) + '"' + (cur <= 1 ? ' disabled' : '') + '>上一页</button>' +
        nums +
        '<button data-wang_page="' + key + ':' + (cur + 1) + '"' + (cur >= pages ? ' disabled' : '') + '>下一页</button>' +
      '</div>';
  }

  function wang_paintPager(key, res) {
    const box = document.getElementById('wang_' + key + 'Pager');
    if (box) box.innerHTML = wang_pagerHtml(key, res);
  }

  function wang_setView(name) { /* 〔报告索引：效果2 后台六视图切换〕 */
    wang_admin.view = name;
    ['dash', 'items', 'notes', 'users', 'comments', 'bookings'].forEach(function (k) {
      const el = document.getElementById('wang_view_' + k);
      if (el) el.hidden = k !== name;
      const btn = document.querySelector('[data-wang_view="' + k + '"]');
      if (btn) btn.classList.toggle('wang_is-on', k === name);
    });
    const t = wang_titles[name] || wang_titles.dash;
    document.getElementById('wang_adminTitle').textContent = t[0];
    document.getElementById('wang_adminSub').textContent = t[1];

    if (name === 'items') wang_loadItems();
    if (name === 'notes') wang_loadNotes();
    if (name === 'users') wang_loadUsers();
    if (name === 'comments') wang_loadComments();
    if (name === 'bookings') wang_loadBookings();
    if (name === 'dash') wang_loadOverview();
  }

  /* ---------- 仪表盘 ---------- */

  async function wang_loadOverview() { /* 〔报告索引：扩展② ECharts仪表盘〕 */
    const res = await wang_api.adminOverview();
    const d = res.data;
    document.getElementById('wang_s_items').textContent = d.items;
    document.getElementById('wang_s_notes').textContent = d.notes;
    document.getElementById('wang_s_comments').textContent = d.comments;
    document.getElementById('wang_s_bookings').textContent = d.bookings;
    document.getElementById('wang_navItems').textContent = d.items;
    document.getElementById('wang_navNotes').textContent = d.notes;
    document.getElementById('wang_navComments').textContent = d.comments;
    document.getElementById('wang_navBookings').textContent = d.bookings;
    document.getElementById('wang_navUsers').textContent = d.users;

    document.getElementById('wang_recentBookings').innerHTML = res.recentBookings.length
      ? res.recentBookings.map(function (b) {
          return '<div class="wang_admin__row"><span style="font-family:var(--wang_mono);color:var(--wang_ink)">' + b.date + ' ' + b.slot + '</span><span>' + b.guests + ' 位 · ' + b.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') + '</span></div>';
        }).join('')
      : '<p class="wang_hint">还没有预订。前台留位表单提交后会出现在这里。</p>';

    document.getElementById('wang_recentComments').innerHTML = res.recentComments.length
      ? res.recentComments.map(function (c) {
          return '<div class="wang_admin__row" style="display:grid;gap:2px"><span style="color:var(--wang_ink);font-family:var(--wang_mono);font-size:11px">' + wang_esc(c.name) + ' · ' + wang_esc(c.itemName) + '</span><span style="text-align:left">' + wang_esc(c.body) + '</span></div>';
        }).join('')
      : '<p class="wang_hint">还没有评论。</p>';

    /* 分区分布：ECharts 堆叠柱状图，数据来自统计接口，不写死 */
    const el = document.getElementById('wang_zones');
    if (!wang_admin._chart) wang_admin._chart = echarts.init(el);
    wang_admin._chart.setOption({
      grid: { left: 90, right: 24, top: 30, bottom: 26 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: { data: ['野生海货', '食单菜品'], top: 0, textStyle: { fontSize: 12, color: '#5a6b67' } },
      xAxis: { type: 'category', data: res.byZone.map(function (z) { return z.name; }),
        axisLine: { lineStyle: { color: '#c9d2cf' } }, axisTick: { show: false } },
      yAxis: { type: 'value', minInterval: 1, axisLine: { show: false }, splitLine: { lineStyle: { color: '#e4e9e7' } } },
      series: [
        { name: '野生海货', type: 'bar', stack: 'total', barMaxWidth: 34,
          itemStyle: { color: '#b98a2f' }, data: res.byZone.map(function (z) { return z.catches; }) },
        { name: '食单菜品', type: 'bar', stack: 'total', barMaxWidth: 34,
          itemStyle: { color: '#3e5c56' }, data: res.byZone.map(function (z) { return z.dishes; }) }
      ]
    });
  }

  /* ---------- 实体一：海货与食单 ---------- */

  async function wang_loadItems() {
    const res = await wang_api.adminItems({
      q: wang_admin.q.items,
      type: wang_admin.filter.type,
      page: wang_admin.page.items,
      size: wang_admin.size.items
    });
    if (!res.list.length && wang_admin.page.items > 1) {
      wang_admin.page.items -= 1;
      return wang_loadItems();
    }
    wang_admin.items = res.list;
    document.getElementById('wang_itemRows').innerHTML = res.list.map(function (it) {
      return '<tr>' +
        '<td><img src="' + wang_img(it.img) + '" alt=""></td>' +
        '<td><b style="font-weight:500">' + wang_esc(it.name) + '</b><br><span class="wang_meta">' + wang_esc(it.alias) + '</span></td>' +
        '<td>' + (it.type === 'dish' ? '食单' : '海货') + '</td>' +
        '<td>' + wang_esc(it.zoneName) + '</td>' +
        '<td>¥' + it.price + ' / ' + wang_esc(it.unit) + '</td>' +
        '<td>' + it.stock + '</td>' +
        '<td>' + wang_badge(it.status) + '</td>' +
        '<td><div class="wang_actions">' +
          '<button data-wang_edit="' + it.id + '" aria-label="编辑">' + wang_icon('edit', 'wang_icon--sm') + '</button>' +
          '<button data-wang_del="' + it.id + '" class="wang_is-danger" aria-label="删除">' + wang_icon('trash', 'wang_icon--sm') + '</button>' +
        '</div></td></tr>';
    }).join('') || '<tr><td colspan="8" class="wang_hint">没有匹配的条目</td></tr>';
    wang_paintPager('items', res);
  }

  /* ---------- 实体二：笔记 ---------- */

  async function wang_loadNotes() {
    const res = await wang_api.adminNotes({
      q: wang_admin.q.notes,
      page: wang_admin.page.notes,
      size: wang_admin.size.notes
    });
    if (!res.list.length && wang_admin.page.notes > 1) {
      wang_admin.page.notes -= 1;
      return wang_loadNotes();
    }
    wang_admin.notes = res.list;
    document.getElementById('wang_noteRows').innerHTML = res.list.map(function (n) {
      return '<tr>' +
        '<td><img src="' + wang_img(n.cover) + '" alt=""></td>' +
        '<td><b style="font-weight:500">' + wang_esc(n.title) + '</b></td>' +
        '<td>' + wang_esc(n.category) + '</td>' +
        '<td>' + wang_esc(n.author) + '</td>' +
        '<td class="wang_meta">' + n.published_at + '</td>' +
        '<td>' + n.views + '</td>' +
        '<td><div class="wang_actions">' +
          '<button data-wang_noteedit="' + n.id + '" aria-label="编辑">' + wang_icon('edit', 'wang_icon--sm') + '</button>' +
          '<button data-wang_notedel="' + n.id + '" class="wang_is-danger" aria-label="删除">' + wang_icon('trash', 'wang_icon--sm') + '</button>' +
        '</div></td></tr>';
    }).join('') || '<tr><td colspan="7" class="wang_hint">没有匹配的笔记</td></tr>';
    wang_paintPager('notes', res);
  }

  /* ---------- 实体三：用户 ---------- */

  async function wang_loadUsers() {
    const res = await wang_api.adminUsers({
      q: wang_admin.q.users,
      page: wang_admin.page.users,
      size: wang_admin.size.users
    });
    if (!res.list.length && wang_admin.page.users > 1) {
      wang_admin.page.users -= 1;
      return wang_loadUsers();
    }
    wang_admin.users = res.list;
    document.getElementById('wang_userRows').innerHTML = res.list.map(function (u) {
      return '<tr>' +
        '<td class="wang_meta">' + u.id + '</td>' +
        '<td><span class="wang_avatar" style="background:' + wang_esc(u.avatar) + ';width:22px;height:22px;font-size:10px;vertical-align:-6px;margin-right:6px">' + wang_esc(u.name.slice(0, 1)) + '</span><b style="font-weight:500">' + wang_esc(u.name) + '</b><br><span class="wang_meta">' + wang_esc(u.bio || '') + '</span></td>' +
        '<td class="wang_meta">' + wang_esc(u.phone) + '</td>' +
        '<td>' + (u.role === 'admin' ? '<span class="wang_badge wang_badge--warn">管理员</span>' : '<span class="wang_badge">用户</span>') + '</td>' +
        '<td class="wang_meta">' + u.favs + ' / ' + u.comments + ' / ' + u.bookings + '</td>' +
        '<td class="wang_meta">' + wang_date(u.created_at) + '</td>' +
        '<td><div class="wang_actions">' +
          '<button data-wang_useredit="' + u.id + '" aria-label="编辑">' + wang_icon('edit', 'wang_icon--sm') + '</button>' +
          '<button data-wang_userdel="' + u.id + '" class="wang_is-danger" aria-label="删除">' + wang_icon('trash', 'wang_icon--sm') + '</button>' +
        '</div></td></tr>';
    }).join('') || '<tr><td colspan="7" class="wang_hint">没有匹配的用户</td></tr>';
    wang_paintPager('users', res);
  }

  /* ---------- 评论 / 预订 ---------- */

  async function wang_loadComments() {
    const res = await wang_api.adminComments({
      q: wang_admin.q.comments,
      status: wang_admin.filter.comment,
      page: wang_admin.page.comments,
      size: wang_admin.size.comments
    });
    if (!res.list.length && wang_admin.page.comments > 1) {
      wang_admin.page.comments -= 1;
      return wang_loadComments();
    }
    document.getElementById('wang_commentRows').innerHTML = res.list.map(function (c) {
      return '<tr>' +
        '<td>' + wang_esc(c.name) + '</td>' +
        '<td>' + wang_esc(c.itemName) + '</td>' +
        '<td style="max-width:320px">' + wang_esc(c.body) + '</td>' +
        '<td class="wang_meta">' + wang_datetime(c.created_at) + '</td>' +
        '<td>' + (c.status === 'hidden' ? '<span class="wang_badge wang_badge--off">隐藏</span>' : '<span class="wang_badge wang_badge--on">显示</span>') + '</td>' +
        '<td><div class="wang_actions">' +
          '<button data-wang_cstatus="' + c.id + '" data-wang_to="' + (c.status === 'hidden' ? 'show' : 'hidden') + '" aria-label="切换状态">' + wang_icon(c.status === 'hidden' ? 'check' : 'close', 'wang_icon--sm') + '</button>' +
          '<button data-wang_cdel="' + c.id + '" class="wang_is-danger" aria-label="删除">' + wang_icon('trash', 'wang_icon--sm') + '</button>' +
        '</div></td></tr>';
    }).join('') || '<tr><td colspan="6" class="wang_hint">没有匹配的评论</td></tr>';
    wang_paintPager('comments', res);
  }

  async function wang_loadBookings() {
    const res = await wang_api.adminBookings({
      q: wang_admin.q.bookings,
      status: wang_admin.filter.booking,
      page: wang_admin.page.bookings,
      size: wang_admin.size.bookings
    });
    if (!res.list.length && wang_admin.page.bookings > 1) {
      wang_admin.page.bookings -= 1;
      return wang_loadBookings();
    }
    const map = { new: ['待确认', 'wang_badge--warn'], ok: ['已确认', 'wang_badge--on'], cancel: ['已取消', 'wang_badge--off'] };
    document.getElementById('wang_bookingRows').innerHTML = res.list.map(function (b) {
      const st = map[b.status] || map.new;
      return '<tr>' +
        '<td class="wang_meta">' + b.date + '</td>' +
        '<td>' + b.slot + '</td>' +
        '<td>' + b.guests + '</td>' +
        '<td class="wang_meta">' + wang_esc(b.phone) + '</td>' +
        '<td>' + wang_esc(b.note) + '</td>' +
        '<td><span class="wang_badge ' + st[1] + '">' + st[0] + '</span></td>' +
        '<td><div class="wang_actions">' +
          '<button data-wang_bstatus="' + b.id + '" data-wang_to="ok" aria-label="确认">' + wang_icon('check', 'wang_icon--sm') + '</button>' +
          '<button data-wang_bstatus="' + b.id + '" data-wang_to="cancel" aria-label="取消">' + wang_icon('close', 'wang_icon--sm') + '</button>' +
          '<button data-wang_bdel="' + b.id + '" class="wang_is-danger" aria-label="删除">' + wang_icon('trash', 'wang_icon--sm') + '</button>' +
        '</div></td></tr>';
    }).join('') || '<tr><td colspan="7" class="wang_hint">没有匹配的预订</td></tr>';
    wang_paintPager('bookings', res);
  }

  /* ---------- 弹窗 ---------- */

  function wang_openModal(which) {
    document.getElementById('wang_modal').hidden = false; /* 〔报告索引：效果10 编辑模态框〕 */
    document.getElementById('wang_itemForm').hidden = which !== 'item';
    document.getElementById('wang_noteForm').hidden = which !== 'note';
    document.getElementById('wang_userForm').hidden = which !== 'user';
    document.getElementById('wang_modalTitle').textContent =
      which === 'item' ? (wang_admin.editingItem ? '编辑条目' : '新增条目') :
      which === 'note' ? (wang_admin.editingNote ? '编辑笔记' : '新增笔记') :
      (wang_admin.editingUser ? '编辑用户' : '新增用户');
    document.body.classList.add('wang_lock');
  }

  function wang_closeModal() {
    document.getElementById('wang_modal').hidden = true;
    document.body.classList.remove('wang_lock');
  }

  function wang_fillItem(item) {
    const set = function (id, v) { document.getElementById(id).value = v == null ? '' : v; };
    set('wang_f_name', item.name);
    set('wang_f_alias', item.alias);
    set('wang_f_type', item.type || 'catch');
    set('wang_f_zone', item.zone || 'deep');
    set('wang_f_price', item.price);
    set('wang_f_unit', item.unit || '份');
    set('wang_f_stock', item.stock);
    set('wang_f_status', item.status || 'on');
    set('wang_f_season', item.season);
    set('wang_f_method', item.method);
    set('wang_f_spec', item.spec);
    set('wang_f_img', item.img || 'dish-01.jpg');
    set('wang_f_flavor', item.flavor);
    set('wang_f_summary', item.summary);
    set('wang_f_story', item.story);
    set('wang_f_steps', (item.steps || []).map(function (s) { return s.t + '|' + s.title + '|' + s.text; }).join('\n'));
    document.getElementById('wang_f_season_now').checked = !!item.inSeason;
    document.getElementById('wang_f_err').textContent = '';
  }

  function wang_fillNote(n) {
    const set = function (id, v) { document.getElementById(id).value = v == null ? '' : v; };
    set('wang_n_title', n.title);
    set('wang_n_cat', n.category || '渔港');
    set('wang_n_author', n.author);
    set('wang_n_read', n.read_min || 5);
    set('wang_n_date', n.published_at || new Date().toISOString().slice(0, 10));
    set('wang_n_cover', n.cover || 'hero-port.jpg');
    set('wang_n_excerpt', n.excerpt);
    set('wang_n_body', n.body);
    document.getElementById('wang_n_err').textContent = '';
  }

  function wang_fillUser(u) {
    const set = function (id, v) { document.getElementById(id).value = v == null ? '' : v; };
    set('wang_u_name', u.name);
    set('wang_u_phone', u.phone);
    set('wang_u_pwd', '');
    set('wang_u_role', u.role || 'user');
    set('wang_u_avatar', u.avatar || '#2E4B47');
    set('wang_u_bio', u.bio || '');
    const isEdit = !!u.id;
    const phone = document.getElementById('wang_u_phone');
    phone.disabled = isEdit;
    document.getElementById('wang_u_phoneHint').textContent = isEdit ? '登录名，创建后不可改' : '登录名，11 位';
    document.getElementById('wang_u_pwdHint').textContent = isEdit ? '留空不改' : '至少 6 位';
    document.getElementById('wang_u_err').textContent = '';
  }

  /* ---------- 绑定 ---------- */

  function wang_bind() {
    wang_els('[data-wang_view]').forEach(function (b) {
      b.addEventListener('click', function () { wang_setView(b.dataset.wang_view); });
    });

    document.getElementById('wang_refresh').addEventListener('click', function () {
      wang_setView(wang_admin.view);
      wang_toast('刷新了');
    });

    document.getElementById('wang_adminLogout').addEventListener('click', async function () {
      await wang_auth.logout();
      location.href = 'login.html?next=admin.html';
    });

    /* 分页（统一代理） */
    document.addEventListener('click', function (e) {
      const b = e.target.closest('[data-wang_page]');
      if (!b || b.disabled) return;
      const parts = b.dataset.wang_page.split(':');
      const key = parts[0];
      const page = Number(parts[1]);
      if (!key || !page) return;
      wang_admin.page[key] = page;
      if (key === 'items') wang_loadItems();
      if (key === 'notes') wang_loadNotes();
      if (key === 'users') wang_loadUsers();
      if (key === 'comments') wang_loadComments();
      if (key === 'bookings') wang_loadBookings();
    });

    /* 条目：筛选、搜索、新增 */
    const filter = document.getElementById('wang_itemFilter');
    filter.addEventListener('click', function (e) {
      const b = e.target.closest('[data-wang_type]');
      if (!b) return;
      wang_admin.filter.type = b.dataset.wang_type || '';
      wang_admin.page.items = 1;
      wang_els('[data-wang_type]', filter).forEach(function (x) {
        const on = x === b;
        x.classList.toggle('wang_is-on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      wang_loadItems();
    });

    document.getElementById('wang_itemQ').addEventListener('input', wang_debounce(function (e) {
      wang_admin.q.items = e.target.value.trim();
      wang_admin.page.items = 1;
      wang_loadItems();
    }, 300));

    document.getElementById('wang_itemAdd').addEventListener('click', function () {
      wang_admin.editingItem = 0;
      wang_fillItem({ type: 'catch', zone: 'deep', status: 'on', unit: '斤', price: 30, stock: 20, season: '', method: '' });
      wang_openModal('item');
    });

    /* 笔记：搜索、新增 */
    document.getElementById('wang_noteQ').addEventListener('input', wang_debounce(function (e) {
      wang_admin.q.notes = e.target.value.trim();
      wang_admin.page.notes = 1;
      wang_loadNotes();
    }, 300));

    document.getElementById('wang_noteAdd').addEventListener('click', function () {
      wang_admin.editingNote = 0;
      wang_fillNote({ category: '渔港', author: '山海食集', read_min: 5, cover: 'hero-port.jpg', published_at: new Date().toISOString().slice(0, 10) });
      wang_openModal('note');
    });

    /* 用户：搜索、新增 */
    document.getElementById('wang_userQ').addEventListener('input', wang_debounce(function (e) {
      wang_admin.q.users = e.target.value.trim();
      wang_admin.page.users = 1;
      wang_loadUsers();
    }, 300));

    document.getElementById('wang_userAdd').addEventListener('click', function () {
      wang_admin.editingUser = 0;
      wang_fillUser({ role: 'user', avatar: '#2E4B47' });
      wang_openModal('user');
    });

    /* 评论筛选、预订筛选 */
    const cFilter = document.getElementById('wang_commentFilter');
    cFilter.addEventListener('click', function (e) {
      const b = e.target.closest('[data-wang_cfilter]');
      if (!b) return;
      wang_admin.filter.comment = b.dataset.wang_cfilter || '';
      wang_admin.page.comments = 1;
      wang_els('[data-wang_cfilter]', cFilter).forEach(function (x) {
        const on = x === b;
        x.classList.toggle('wang_is-on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      wang_loadComments();
    });
    document.getElementById('wang_commentQ').addEventListener('input', wang_debounce(function (e) {
      wang_admin.q.comments = e.target.value.trim();
      wang_admin.page.comments = 1;
      wang_loadComments();
    }, 300));

    const bFilter = document.getElementById('wang_bookingFilter');
    bFilter.addEventListener('click', function (e) {
      const b = e.target.closest('[data-wang_bfilter]');
      if (!b) return;
      wang_admin.filter.booking = b.dataset.wang_bfilter || '';
      wang_admin.page.bookings = 1;
      wang_els('[data-wang_bfilter]', bFilter).forEach(function (x) {
        const on = x === b;
        x.classList.toggle('wang_is-on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      wang_loadBookings();
    });
    document.getElementById('wang_bookingQ').addEventListener('input', wang_debounce(function (e) {
      wang_admin.q.bookings = e.target.value.trim();
      wang_admin.page.bookings = 1;
      wang_loadBookings();
    }, 300));

    /* 表格操作 */
    document.getElementById('wang_itemRows').addEventListener('click', async function (e) {
      const edit = e.target.closest('[data-wang_edit]');
      const del = e.target.closest('[data-wang_del]');
      if (edit) {
        const it = wang_admin.items.find(function (x) { return String(x.id) === edit.dataset.wang_edit; });
        if (!it) return;
        wang_admin.editingItem = it.id;
        wang_fillItem(it);
        wang_openModal('item');
      }
      if (del) {
        if (!confirm('删掉这一条？前台的收藏和评论也会一起删。')) return;
        try {
          await wang_api.adminItemDelete(del.dataset.wang_del);
          wang_toast('删掉了');
          wang_loadItems();
        } catch (err) { wang_toast(err.message); }
      }
    });

    document.getElementById('wang_noteRows').addEventListener('click', async function (e) {
      const edit = e.target.closest('[data-wang_noteedit]');
      const del = e.target.closest('[data-wang_notedel]');
      if (edit) {
        const n = wang_admin.notes.find(function (x) { return String(x.id) === edit.dataset.wang_noteedit; });
        if (!n) return;
        wang_admin.editingNote = n.id;
        wang_fillNote(n);
        wang_openModal('note');
      }
      if (del) {
        if (!confirm('删掉这篇笔记？')) return;
        try {
          await wang_api.adminNoteDelete(del.dataset.wang_notedel);
          wang_toast('删掉了');
          wang_loadNotes();
        } catch (err) { wang_toast(err.message); }
      }
    });

    document.getElementById('wang_userRows').addEventListener('click', async function (e) {
      const edit = e.target.closest('[data-wang_useredit]');
      const del = e.target.closest('[data-wang_userdel]');
      if (edit) {
        const u = wang_admin.users.find(function (x) { return String(x.id) === edit.dataset.wang_useredit; });
        if (!u) return;
        wang_admin.editingUser = u.id;
        wang_fillUser(u);
        wang_openModal('user');
      }
      if (del) {
        if (!confirm('删掉这个用户？他的收藏和评论会一起删，预订会保留但不再关联。')) return;
        try {
          await wang_api.adminUserDelete(del.dataset.wang_userdel);
          wang_toast('删掉了');
          wang_loadUsers();
        } catch (err) { wang_toast(err.message); }
      }
    });

    document.getElementById('wang_commentRows').addEventListener('click', async function (e) {
      const st = e.target.closest('[data-wang_cstatus]');
      const del = e.target.closest('[data-wang_cdel]');
      if (st) {
        try {
          await wang_api.adminCommentStatus(st.dataset.wang_cstatus, st.dataset.wang_to);
          wang_toast(st.dataset.wang_to === 'hidden' ? '已隐藏' : '已恢复');
          wang_loadComments();
        } catch (err) { wang_toast(err.message); }
      }
      if (del) {
        if (!confirm('永久删掉这条评论？')) return;
        try {
          await wang_api.adminCommentDelete(del.dataset.wang_cdel);
          wang_toast('删掉了');
          wang_loadComments();
        } catch (err) { wang_toast(err.message); }
      }
    });

    document.getElementById('wang_bookingRows').addEventListener('click', async function (e) {
      const st = e.target.closest('[data-wang_bstatus]');
      const del = e.target.closest('[data-wang_bdel]');
      if (st) {
        try {
          await wang_api.adminBookingStatus(st.dataset.wang_bstatus, st.dataset.wang_to);
          wang_toast(st.dataset.wang_to === 'ok' ? '已确认' : '已取消');
          wang_loadBookings();
        } catch (err) { wang_toast(err.message); }
      }
      if (del) {
        if (!confirm('删掉这条预订？')) return;
        try {
          await wang_api.adminBookingDelete(del.dataset.wang_bdel);
          wang_toast('删掉了');
          wang_loadBookings();
        } catch (err) { wang_toast(err.message); }
      }
    });

    /* 表单：条目 */
    document.getElementById('wang_itemForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      const val = function (id) { return document.getElementById(id).value.trim(); };
      const err = document.getElementById('wang_f_err');
      err.textContent = '';
      const steps = val('wang_f_steps').split('\n').map(function (line) {
        const p = line.split('|');
        return p.length >= 2 ? { t: p[0].trim(), title: p[1].trim(), text: (p[2] || '').trim() } : null;
      }).filter(Boolean);
      const img = val('wang_f_img');
      const payload = {
        name: val('wang_f_name'),
        alias: val('wang_f_alias'),
        type: val('wang_f_type'),
        zone: val('wang_f_zone'),
        price: Number(val('wang_f_price')) || 0,
        unit: val('wang_f_unit') || '份',
        stock: Number(val('wang_f_stock')) || 0,
        status: val('wang_f_status'),
        season: val('wang_f_season'),
        method: val('wang_f_method'),
        spec: val('wang_f_spec'),
        img: img,
        gallery: [img],
        flavor: val('wang_f_flavor'),
        summary: val('wang_f_summary'),
        story: val('wang_f_story'),
        steps: steps,
        inSeason: document.getElementById('wang_f_season_now').checked
      };
      if (!payload.name) { err.textContent = '名字不能空。'; return; }
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        await wang_api.adminItemSave(wang_admin.editingItem, payload);
        wang_toast('保存好了');
        wang_closeModal();
        wang_loadItems();
      } catch (ex) {
        err.textContent = ex.message;
      } finally { btn.disabled = false; }
    });

    /* 表单：笔记 */
    document.getElementById('wang_noteForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      const val = function (id) { return document.getElementById(id).value.trim(); };
      const err = document.getElementById('wang_n_err');
      err.textContent = '';
      const payload = {
        title: val('wang_n_title'),
        category: val('wang_n_cat'),
        author: val('wang_n_author') || '山海食集',
        readMin: Number(val('wang_n_read')) || 5,
        publishedAt: val('wang_n_date'),
        cover: val('wang_n_cover'),
        excerpt: val('wang_n_excerpt'),
        body: val('wang_n_body')
      };
      if (!payload.title) { err.textContent = '标题不能空。'; return; }
      if (!payload.body) { err.textContent = '正文还没写。'; return; }
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        await wang_api.adminNoteSave(wang_admin.editingNote, payload);
        wang_toast('保存好了');
        wang_closeModal();
        wang_loadNotes();
      } catch (ex) {
        err.textContent = ex.message;
      } finally { btn.disabled = false; }
    });

    /* 表单：用户 */
    document.getElementById('wang_userForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      const val = function (id) { return document.getElementById(id).value.trim(); };
      const err = document.getElementById('wang_u_err');
      err.textContent = '';
      const payload = {
        name: val('wang_u_name'),
        role: val('wang_u_role'),
        avatar: val('wang_u_avatar'),
        bio: val('wang_u_bio')
      };
      if (!wang_admin.editingUser) payload.phone = val('wang_u_phone');
      const pwd = val('wang_u_pwd');
      if (pwd) payload.password = pwd;
      if (!payload.name) { err.textContent = '称呼不能空。'; return; }
      if (!wang_admin.editingUser && !/^1[3-9]\d{9}$/.test(payload.phone || '')) {
        err.textContent = '手机号是 11 位，以 1 开头。';
        return;
      }
      if (!wang_admin.editingUser && pwd.length < 6) { err.textContent = '密码至少 6 位。'; return; }
      const btn = e.target.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        await wang_api.adminUserSave(wang_admin.editingUser, payload);
        wang_toast('保存好了');
        wang_closeModal();
        wang_loadUsers();
      } catch (ex) {
        err.textContent = ex.message;
      } finally { btn.disabled = false; }
    });

    wang_els('[data-wang_close]').forEach(function (b) {
      b.addEventListener('click', wang_closeModal);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !document.getElementById('wang_modal').hidden) wang_closeModal();
    });
  }

  async function wang_init() {
    if (!wang_state.token) return wang_auth.needLogin('admin.html');
    if (!wang_state.user) {
      const me = await wang_api.me();
      wang_state.user = me.user;
    }
    if (!wang_state.user || wang_state.user.role !== 'admin') {
      const side = document.querySelector('.wang_admin__side');
      if (side) side.hidden = true;
      document.querySelector('.wang_admin').style.gridTemplateColumns = '1fr';
      document.querySelector('.wang_admin__main').innerHTML =
        '<div class="wang_empty" style="margin:80px 0"><h3>这里是后台</h3><p>当前账号不是管理员。用管理员账号登录后再来。</p>' +
        '<a class="wang_btn wang_btn--solid wang_btn--sm" href="login.html?next=admin.html">换账号登录</a></div>';
      return;
    }
    document.getElementById('wang_adminName').textContent = wang_state.user.name + ' · 后台';
    wang_bind();
    await wang_loadOverview();
  }

  window.addEventListener('DOMContentLoaded', function () {
    window.addEventListener('resize', function () {
      if (wang_admin._chart) wang_admin._chart.resize();
    });
    const start = function () { wang_init(); };
    if (wang_state.ready) start();
    else {
      const t = setInterval(function () {
        if (wang_state.ready) { clearInterval(t); start(); }
      }, 40);
    }
  });
})();
