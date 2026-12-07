/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   食单页：按主料筛、售完状态、统计 */
(function () {
  'use strict';

  const wang_menu = { zone: '', list: [] };

  function wang_render(list) {
    const box = document.getElementById('wang_menulist');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<div class="wang_empty"><h3>这个带今天没上菜</h3><p>换个主料看看，或者点“全部”。</p></div>';
      return;
    }
    box.innerHTML = list.map(function (it, i) {
      const out = it.stock <= 0 || it.status === 'soldout';
      return '<a class="wang_menuitem' + (out ? ' wang_is-out' : '') + '" href="detail.html?id=' + it.id + '">' +
        '<img class="wang_menuitem__img" src="' + wang_img(it.img) + '" alt="' + wang_esc(it.name) + '" loading="lazy">' +
        '<span class="wang_menuitem__main">' +
          '<span class="wang_menuitem__name">' + ('0' + (i + 1)).slice(-2) + '　' + wang_esc(it.name) + '</span>' +
          '<span class="wang_menuitem__sub">' + wang_esc(it.method) + '　·　' + wang_esc(it.zoneName) + '</span>' +
        '</span>' +
        '<span class="wang_menuitem__right">' +
          '<span class="wang_price">' + wang_money(it.price) + '<em>/ ' + wang_esc(it.unit) + '</em></span>' +
          '<span class="wang_meta">' + (out ? '售完' : '余 ' + it.stock + ' 份') + '</span>' +
        '</span></a>';
    }).join('');
  }

  async function wang_load() {
    try {
      const res = await wang_api.items({ type: 'dish', zone: wang_menu.zone, size: 12, sort: 'hot' });
      wang_render(res.list);
      const count = document.getElementById('wang_count');
      if (count) count.textContent = res.list.length + ' 道' + (wang_menu.zone ? '　·　已筛主料' : '');
    } catch (err) {
      wang_toast(err.message);
    }
  }

  function wang_init() {
    const d = new Date();
    const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
    const today = document.getElementById('wang_today');
    if (today) today.textContent = d.getFullYear() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + ('0' + d.getDate()).slice(-2) + ' ' + week;

    const chips = document.getElementById('wang_chips');
    if (chips) chips.addEventListener('click', function (e) {
      const b = e.target.closest('[data-wang_zone]');
      if (!b) return;
      wang_menu.zone = b.dataset.wang_zone || '';
      wang_els('[data-wang_zone]', chips).forEach(function (x) {
        const on = x === b;
        x.classList.toggle('wang_is-on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      wang_load();
    });

    wang_api.items({ type: 'catch', size: 1 }).then(function (res) {
      const el = document.getElementById('wang_arrivals');
      if (el) el.textContent = res.total + ' 种';
    }).catch(function () {});

    wang_load();
  }

  window.addEventListener('DOMContentLoaded', wang_init);
})();
