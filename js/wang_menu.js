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

  /* AI 配一桌：把人数 / 预算 / 口味交给后端，由后端调用 DeepSeek 〔报告索引：扩展① 前端入口〕 */
  function wang_aiSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById('wang_aiBtn');
    const box = document.getElementById('wang_aiResult');
    const guests = Math.max(1, Math.min(12, parseInt(document.getElementById('wang_aiGuests').value, 10) || 2));
    const budget = Math.max(30, Math.min(2000, parseInt(document.getElementById('wang_aiBudget').value, 10) || 150));
    const taste = document.getElementById('wang_aiTaste').value.trim();

    btn.disabled = true;
    btn.textContent = 'AI 正在配菜…';
    box.hidden = false;
    box.innerHTML = '<div class="wang_airesult__pending"><span class="wang_skeleton" style="width:100%;height:58px"></span></div>';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    wang_fetch('/ai/dish', {
      method: 'POST',
      body: JSON.stringify({ guests: guests, budget: budget, taste: taste })
    }).then(function (res) {
      const rows = res.combo.map(function (d, i) {
        return '<a class="wang_aidish" href="detail.html?id=' + d.id + '">' +
          '<span class="wang_aidish__no">' + ('0' + (i + 1)).slice(-2) + '</span>' +
          '<span class="wang_aidish__name">' + wang_esc(d.name) + '</span>' +
          '<span class="wang_aidish__note">' + wang_esc(d.flavor) + '</span>' +
          '<span class="wang_price">' + wang_money(d.price) + '<em>/ ' + wang_esc(d.unit) + '</em></span>' +
          '</a>';
      }).join('');
      const over = res.total > res.budget ? '　（超出预算 ' + (res.total - res.budget) + ' 元）' : '';
      box.innerHTML =
        '<div class="wang_airesult__list">' + rows + '</div>' +
        '<p class="wang_airesult__why">' + wang_esc(res.reason || '') + '</p>' +
        '<p class="wang_airesult__sum">按 ' + res.guests + ' 人配，共 ' + res.combo.length + ' 道，合计 ¥' +
        wang_money(res.total) + over + '　·　由 ' + wang_esc(res.model) + ' 生成</p>';
    }).catch(function (err) {
      box.innerHTML = '<p class="wang_airesult__why wang_airesult__why--bad">' + wang_esc(err.message) + '</p>';
    }).then(function () {
      btn.disabled = false;
      btn.textContent = '让 AI 配一桌';
    });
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

    const aiForm = document.getElementById('wang_aiForm');
    if (aiForm) aiForm.addEventListener('submit', wang_aiSubmit);

    wang_load();
  }

  window.addEventListener('DOMContentLoaded', wang_init);
})();
