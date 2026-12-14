/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   我的：资料、收藏、评论、预订 */
(function () {
  'use strict';

  const wang_account = { color: '#2E4B47', user: null, loaded: {} };

  function wang_panel(name) { /* 〔报告索引：效果2 四面板切换〕 */
    ['profile', 'fav', 'comments', 'bookings'].forEach(function (key) {
      const el = document.getElementById('wang_panel_' + key);
      if (el) el.hidden = key !== name;
      const link = document.querySelector('[data-wang_panel="' + key + '"]');
      if (link) link.classList.toggle('wang_is-on', key === name);
    });
    const titles = { profile: '资料', fav: '收藏', comments: '我的评论', bookings: '我的预订' };
    const title = document.getElementById('wang_panelTitle');
    if (title) title.textContent = titles[name] || '资料';
  }

  function wang_paintUser(user) { /* 〔报告索引：11.2-5 收藏数/头像色渲染〕 */
    wang_account.user = user;
    wang_account.color = user.avatar || '#2E4B47';
    document.getElementById('wang_avatar').style.background = wang_account.color;
    document.getElementById('wang_avatar').textContent = (user.name || '我').slice(0, 1);
    document.getElementById('wang_sideName').textContent = user.name;
    document.getElementById('wang_sidePhone').textContent = user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
    document.getElementById('wang_pname').value = user.name;
    document.getElementById('wang_pphone').value = user.phone;
    document.getElementById('wang_pbio').value = user.bio || '';
    document.getElementById('wang_panelMeta').textContent = user.role === 'admin' ? '管理员' : '普通用户';
    wang_els('[data-wang_color]').forEach(function (b) {
      b.classList.toggle('wang_is-on', b.dataset.wang_color.toLowerCase() === wang_account.color.toLowerCase());
    });
    /* 侧栏收藏数直接用 /api/auth/me 返回的计数，避免未点开「收藏」面板时一直显示 0 */
    const favCount = document.getElementById('wang_favCount');
    if (favCount && wang_state.counts) favCount.textContent = wang_state.counts.fav || 0;
  }

  function wang_renderFav(list) {
    const box = document.getElementById('wang_favList');
    const count = document.getElementById('wang_favCount');
    if (count) count.textContent = list.length;
    if (!list.length) {
      box.innerHTML = '<div class="wang_empty"><h3>还没有收藏</h3><p>看到想吃的，点卡片右上角的桃心。</p><a class="wang_btn wang_btn--line wang_btn--sm" href="seafood.html">去逛海货</a></div>';
      return;
    }
    box.innerHTML = list.map(function (it) {
      return '<div class="wang_miniitem">' +
        '<img src="' + wang_img(it.img) + '" alt="' + wang_esc(it.name) + '">' +
        '<div><a class="wang_miniitem__name" href="detail.html?id=' + it.id + '">' + wang_esc(it.name) + '</a>' +
        '<p class="wang_miniitem__sub">' + wang_esc(it.zoneName) + '　·　¥' + it.price + ' / ' + wang_esc(it.unit) + '　·　' + wang_esc(it.season) + '</p></div>' +
        '<button class="wang_btn wang_btn--line wang_btn--sm" data-wang_unfav="' + it.id + '">取消收藏</button>' +
      '</div>';
    }).join('');
    wang_els('[data-wang_unfav]').forEach(function (b) {
      b.addEventListener('click', async function () {
        b.disabled = true;
        try {
          await wang_api.favorite(b.dataset.wang_unfav);
          wang_toast('已取消');
          wang_loadFav();
        } catch (err) { wang_toast(err.message); b.disabled = false; }
      });
    });
  }

  function wang_renderComments(list) {
    const box = document.getElementById('wang_commentList');
    if (!list.length) {
      box.innerHTML = '<div class="wang_empty"><h3>还没有写</h3><p>吃完说两句，别人也能参考。</p><a class="wang_btn wang_btn--line wang_btn--sm" href="seafood.html">去看看</a></div>';
      return;
    }
    box.innerHTML = list.map(function (c) {
      return '<div class="wang_miniitem" style="grid-template-columns:1fr auto">' +
        '<div><a class="wang_miniitem__name" href="detail.html?id=' + c.itemId + '">' + wang_esc(c.itemName) + '</a>' +
        '<p class="wang_miniitem__sub" style="margin-top:4px">' + wang_esc(c.body) + '</p>' +
        '<p class="wang_meta" style="margin-top:4px">' + wang_datetime(c.created_at) + (c.status === 'hidden' ? '　·　已被隐藏' : '') + '</p></div>' +
        '<span class="wang_badge ' + (c.status === 'hidden' ? 'wang_badge--off' : 'wang_badge--on') + '">' + (c.status === 'hidden' ? '隐藏' : '显示') + '</span>' +
      '</div>';
    }).join('');
  }

  function wang_renderBookings(list) {
    const box = document.getElementById('wang_bookingList');
    if (!list.length) {
      box.innerHTML = '<div class="wang_empty"><h3>还没有预订</h3><p>晚上只有十二席，早点订。</p><a class="wang_btn wang_btn--line wang_btn--sm" href="index.html#book">去留位</a></div>';
      return;
    }
    const map = { new: '待确认', ok: '已确认', cancel: '已取消' };
    box.innerHTML = list.map(function (b) {
      return '<div class="wang_miniitem" style="grid-template-columns:1fr auto">' +
        '<div><p class="wang_miniitem__name">' + b.date + '　' + b.slot + '　' + b.guests + ' 位</p>' +
        '<p class="wang_miniitem__sub" style="margin-top:4px">' + wang_esc(b.phone) + (b.note ? '　·　' + wang_esc(b.note) : '') + '</p></div>' +
        '<span class="wang_badge ' + (b.status === 'ok' ? 'wang_badge--on' : b.status === 'cancel' ? 'wang_badge--off' : 'wang_badge--warn') + '">' + map[b.status] + '</span>' +
      '</div>';
    }).join('');
  }

  async function wang_loadFav() {
    try {
      const res = await wang_api.favorites();
      wang_renderFav(res.list);
    } catch (err) { wang_toast(err.message); }
  }

  function wang_bindForms() {
    const form = document.getElementById('wang_profileForm');
    if (form) form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const msg = document.getElementById('wang_pmsg');
      const nameErr = document.getElementById('wang_pnameErr');
      msg.textContent = '';
      msg.className = 'wang_formmsg';
      nameErr.textContent = '';
      const name = document.getElementById('wang_pname').value.trim();
      if (name.length < 2 || name.length > 12) { nameErr.textContent = '称呼写两到十二个字。'; return; }
      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        const res = await wang_api.updateMe({
          name: name,
          bio: document.getElementById('wang_pbio').value.trim(),
          avatar: wang_account.color
        });
        wang_state.user = res.user;
        wang_paintUser(res.user);
        wang_paintAuth();
        msg.textContent = '资料已保存';
        msg.className = 'wang_formmsg wang_formmsg--ok';
        wang_toast('保存好了');
      } catch (err) {
        msg.textContent = err.message;
      } finally { btn.disabled = false; }
    });

    const pwdForm = document.getElementById('wang_pwdForm'); /* 〔报告索引：效果5 改密码校验〕 */
    if (pwdForm) pwdForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const msg = document.getElementById('wang_pwdmsg');
      msg.className = 'wang_formmsg';
      msg.textContent = '';
      const oldpwd = document.getElementById('wang_oldpwd').value;
      const newpwd = document.getElementById('wang_newpwd').value;
      if (oldpwd.length < 6) { msg.textContent = '原密码至少 6 位。'; return; }
      if (newpwd.length < 6) { msg.textContent = '新密码至少 6 位。'; return; }
      const btn = pwdForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        await wang_api.updateMe({ name: wang_account.user.name, bio: wang_account.user.bio || '', avatar: wang_account.color, oldPassword: oldpwd, password: newpwd });
        msg.textContent = '密码改好了，下次用新密码登录';
        msg.className = 'wang_formmsg wang_formmsg--ok';
        pwdForm.reset();
      } catch (err) {
        msg.textContent = err.message;
      } finally { btn.disabled = false; }
    });
  }

  async function wang_init() {
    if (!wang_state.token) return wang_auth.needLogin('account.html');
    const data = await wang_api.me();
    if (!data.user) return wang_auth.needLogin('account.html');
    wang_state.user = data.user;
    wang_state.counts = data.counts;
    wang_paintUser(data.user);
    wang_paintAuth();

    const hash = (location.hash || '').replace('#', '');
    wang_panel(['fav', 'comments', 'bookings'].indexOf(hash) > -1 ? hash : 'profile');
    if (wang_panel) { /* noop */ }

    wang_els('[data-wang_panel]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        const name = a.dataset.wang_panel;
        history.replaceState(null, '', name === 'profile' ? 'account.html' : 'account.html#' + name);
        wang_panel(name);
        if (name === 'fav' && !wang_account.loaded.fav) { wang_account.loaded.fav = true; wang_loadFav(); }
        if (name === 'comments' && !wang_account.loaded.comments) {
          wang_account.loaded.comments = true;
          wang_api.myComments().then(function (res) { wang_renderComments(res.list); }).catch(function (err) { wang_toast(err.message); });
        }
        if (name === 'bookings' && !wang_account.loaded.bookings) {
          wang_account.loaded.bookings = true;
          wang_api.myBookings().then(function (res) { wang_renderBookings(res.list); }).catch(function (err) { wang_toast(err.message); });
        }
      });
    });

    if (hash === 'fav') { wang_account.loaded.fav = true; wang_loadFav(); }
    if (hash === 'comments') { wang_account.loaded.comments = true; wang_api.myComments().then(function (res) { wang_renderComments(res.list); }); }
    if (hash === 'bookings') { wang_account.loaded.bookings = true; wang_api.myBookings().then(function (res) { wang_renderBookings(res.list); }); }

    wang_els('[data-wang_color]').forEach(function (b) {
      b.addEventListener('click', function () {
        wang_account.color = b.dataset.wang_color;
        wang_els('[data-wang_color]').forEach(function (x) { x.classList.toggle('wang_is-on', x === b); });
        document.getElementById('wang_avatar').style.background = wang_account.color;
      });
    });

    const logout = document.getElementById('wang_logout');
    if (logout) logout.addEventListener('click', async function () {
      await wang_auth.logout();
      location.href = 'index.html';
    });

    wang_bindForms();
  }

  window.addEventListener('DOMContentLoaded', function () {
    // 等登录态就绪
    if (wang_state.ready) wang_init();
    else {
      const t = setInterval(function () {
        if (wang_state.ready) { clearInterval(t); wang_init(); }
      }, 40);
    }
  });
})();
