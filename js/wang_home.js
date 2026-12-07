/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   首页：到港轮播、潮间带、食单预览、笔记、留位 */
(function () {
  'use strict';

  const wang_home = {
    items: [],
    index: 0,
    perView: 3,
    maxIndex: 0,
    zones: [],
    zoneCache: {}
  };

  function wang_perView() {
    if (window.innerWidth <= 640) return 1;
    if (window.innerWidth <= 900) return 2;
    return 3;
  }

  /* ---------- 到港轮播 ---------- */

  function wang_renderCarousel() {
    const track = document.getElementById('wang_track');
    const dots = document.getElementById('wang_dots');
    if (!track) return;
    track.innerHTML = wang_home.items.map(wang_card).join('');
    wang_home.perView = wang_perView();
    wang_home.maxIndex = Math.max(0, wang_home.items.length - wang_home.perView);
    wang_home.index = Math.min(wang_home.index, wang_home.maxIndex);

    if (dots) {
      const count = wang_home.maxIndex + 1;
      dots.innerHTML = Array.from({ length: count }, function (_, i) {
        return '<button data-wang_dot="' + i + '" aria-label="第 ' + (i + 1) + ' 组"' + (i === wang_home.index ? ' class="wang_is-on"' : '') + '></button>';
      }).join('');
    }
    wang_moveCarousel();
  }

  function wang_moveCarousel() {
    const track = document.getElementById('wang_track');
    if (!track) return;
    const first = track.firstElementChild;
    const gap = wang_home.perView === 1 ? 0 : 28;
    const itemW = first ? first.getBoundingClientRect().width : 0;
    track.style.transform = 'translateX(' + (-(itemW + gap) * wang_home.index) + 'px)';

    const prev = document.getElementById('wang_prev');
    const next = document.getElementById('wang_next');
    if (prev) prev.disabled = wang_home.index <= 0;
    if (next) next.disabled = wang_home.index >= wang_home.maxIndex;

    wang_els('#wang_dots button').forEach(function (b, i) {
      b.classList.toggle('wang_is-on', i === wang_home.index);
    });
  }

  function wang_bindCarousel() {
    const prev = document.getElementById('wang_prev');
    const next = document.getElementById('wang_next');
    const dots = document.getElementById('wang_dots');
    if (prev) prev.addEventListener('click', function () {
      wang_home.index = Math.max(0, wang_home.index - 1);
      wang_moveCarousel();
    });
    if (next) next.addEventListener('click', function () {
      wang_home.index = Math.min(wang_home.maxIndex, wang_home.index + 1);
      wang_moveCarousel();
    });
    if (dots) dots.addEventListener('click', function (e) {
      const b = e.target.closest('[data-wang_dot]');
      if (!b) return;
      wang_home.index = Number(b.dataset.wang_dot);
      wang_moveCarousel();
    });

    let startX = 0;
    const vps = document.querySelector('.wang_carousel__vps');
    if (vps) {
      vps.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
      vps.addEventListener('touchend', function (e) {
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) < 40) return;
        if (dx < 0) wang_home.index = Math.min(wang_home.maxIndex, wang_home.index + 1);
        else wang_home.index = Math.max(0, wang_home.index - 1);
        wang_moveCarousel();
      }, { passive: true });
    }

    let resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(wang_renderCarousel, 200);
    });
  }

  /* ---------- 潮间带 ---------- */

  function wang_renderZones() {
    const tabs = document.getElementById('wang_zonetabs');
    if (!tabs) return;
    tabs.innerHTML = wang_home.zones.map(function (z, i) {
      return '<button class="wang_zonetab' + (i === 0 ? ' wang_is-active' : '') + '" role="tab" data-wang_zone="' + z.code + '" aria-selected="' + (i === 0) + '">' +
        '<span class="wang_zonetab__num">0' + (i + 1) + '</span>' +
        '<span class="wang_zonetab__name">' + wang_esc(z.name) + '</span>' +
        '<span class="wang_zonetab__depth">' + wang_esc(z.depth) + '</span>' +
      '</button>';
    }).join('');
    tabs.addEventListener('click', function (e) {
      const b = e.target.closest('[data-wang_zone]');
      if (b) wang_setZone(b.dataset.wang_zone);
    });
    document.querySelectorAll('.wang_zone').forEach(function (g) {
      g.addEventListener('click', function () { wang_setZone(g.dataset.zone); });
    });
    if (wang_home.zones.length) wang_setZone(wang_home.zones[0].code);
  }

  async function wang_setZone(code) {
    const zone = wang_home.zones.find(function (z) { return z.code === code; });
    if (!zone) return;

    wang_els('.wang_zonetab').forEach(function (t) {
      const on = t.dataset.wang_zone === code;
      t.classList.toggle('wang_is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    wang_els('.wang_zone').forEach(function (g) {
      g.classList.toggle('wang_is-active', g.dataset.zone === code);
    });

    const name = document.getElementById('wang_zoneName');
    const note = document.getElementById('wang_zoneNote');
    const depth = document.getElementById('wang_zoneDepth');
    const data = document.getElementById('wang_zoneData');
    if (name) name.textContent = zone.name;
    if (note) note.textContent = zone.note;
    if (depth) depth.textContent = zone.depth;
    if (data) {
      data.innerHTML =
        '<div><dt>水温</dt><dd>' + wang_esc(zone.temp) + '</dd></div>' +
        '<div><dt>底质</dt><dd>' + wang_esc(zone.substrate) + '</dd></div>' +
        '<div><dt>水文</dt><dd>' + wang_esc(zone.flow) + '</dd></div>';
    }

    const box = document.getElementById('wang_zoneItems');
    if (!box) return;
    box.innerHTML = '<div class="wang_skeleton wang_zoneitem__img"></div><div class="wang_skeleton wang_zoneitem__img"></div><div class="wang_skeleton wang_zoneitem__img"></div>';

    try {
      if (!wang_home.zoneCache[code]) {
        const res = await wang_api.items({ zone: code, size: 3, sort: 'hot' });
        wang_home.zoneCache[code] = res.list;
      }
      const list = wang_home.zoneCache[code];
      box.innerHTML = list.length
        ? list.map(function (it) {
            return '<a class="wang_zoneitem" href="detail.html?id=' + it.id + '">' +
              '<img class="wang_zoneitem__img" src="' + wang_img(it.img) + '" alt="' + wang_esc(it.name) + '" loading="lazy">' +
              '<span class="wang_zoneitem__name">' + wang_esc(it.name) + '</span>' +
              '<span class="wang_meta">' + wang_esc(it.season) + '　¥' + it.price + '/' + wang_esc(it.unit) + '</span></a>';
          }).join('')
        : '<p class="wang_hint">这个带暂时没有上架的海货。</p>';
    } catch (err) {
      box.innerHTML = '<p class="wang_hint">' + wang_esc(err.message) + '</p>';
    }
  }

  /* ---------- 食单预览 ---------- */

  function wang_renderMenu(list) {
    const box = document.getElementById('wang_menuList');
    if (!box) return;
    box.innerHTML = list.map(function (it, i) {
      const out = it.stock <= 0 || it.status === 'soldout';
      return '<a class="wang_menuitem' + (out ? ' wang_is-out' : '') + '" href="detail.html?id=' + it.id + '">' +
        '<img class="wang_menuitem__img" src="' + wang_img(it.img) + '" alt="' + wang_esc(it.name) + '" loading="lazy">' +
        '<span class="wang_menuitem__main">' +
          '<span class="wang_menuitem__name">0' + (i + 1) + '　' + wang_esc(it.name) + '</span>' +
          '<span class="wang_menuitem__sub">' + wang_esc(it.method) + '　·　' + wang_esc(it.season) + '</span>' +
        '</span>' +
        '<span class="wang_menuitem__right">' +
          '<span class="wang_price">' + wang_money(it.price) + '<em>/ ' + wang_esc(it.unit) + '</em></span>' +
          '<span class="wang_meta">' + (out ? '售完' : '余 ' + it.stock + ' 份') + '</span>' +
        '</span>' +
      '</a>';
    }).join('');
  }

  /* ---------- 留位表单 ---------- */

  function wang_iso(d) {
    const m = ('0' + (d.getMonth() + 1)).slice(-2);
    const day = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function wang_bindBooking() {
    const form = document.getElementById('wang_bookForm');
    if (!form) return;
    const dateEl = document.getElementById('wang_bdate');
    const guestsEl = document.getElementById('wang_bguests');
    const slotEl = document.getElementById('wang_bslot');
    const phoneEl = document.getElementById('wang_bphone');
    const noteEl = document.getElementById('wang_bnote');
    const dateErr = document.getElementById('wang_bdateErr');
    const phoneErr = document.getElementById('wang_bphoneErr');
    const done = document.getElementById('wang_bookDone');
    const line = document.getElementById('wang_bookLine');
    const again = document.getElementById('wang_bookAgain');

    const today = new Date();
    if (dateEl) {
      dateEl.min = wang_iso(today);
      dateEl.value = wang_iso(today);
    }
    if (dateEl) dateEl.addEventListener('input', function () { dateErr.textContent = ''; });
    if (phoneEl) phoneEl.addEventListener('input', function () { phoneErr.textContent = ''; });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      dateErr.textContent = '';
      phoneErr.textContent = '';
      let bad = false;
      const d = dateEl.value ? new Date(dateEl.value + 'T00:00:00') : null;
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      if (!d) { dateErr.textContent = '选一个日子。'; bad = true; }
      else if (d < start) { dateErr.textContent = '这天已经过去了，换一个往后的日子。'; bad = true; }
      if (!/^1[3-9]\d{9}$/.test(phoneEl.value.trim())) {
        phoneErr.textContent = phoneEl.value.trim() ? '手机号是 11 位，以 1 开头。' : '留一个手机号，好发确认短信。';
        bad = true;
      }
      if (bad) return;

      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        await wang_api.booking({
          date: dateEl.value,
          slot: slotEl.value,
          guests: Number(guestsEl.value),
          phone: phoneEl.value.trim(),
          note: noteEl.value.trim()
        });
        const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
        line.innerHTML = (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 ' + week + '　' + slotEl.value + '　' + guestsEl.value + ' 位<br>确认短信会发到 ' + phoneEl.value.trim().slice(0, 3) + '****' + phoneEl.value.trim().slice(-4);
        form.hidden = true;
        done.hidden = false;
        done.querySelector('h3').focus();
      } catch (err) {
        phoneErr.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    });

    if (again) again.addEventListener('click', function () {
      done.hidden = true;
      form.hidden = false;
      phoneEl.focus();
    });
  }

  /* ---------- 启动 ---------- */

  async function wang_init() {
    const todayEl = document.getElementById('wang_today');
    if (todayEl) {
      const d = new Date();
      const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getDay()];
      todayEl.textContent = d.getFullYear() + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + ('0' + d.getDate()).slice(-2) + ' ' + week;
    }

    try {
      const [itemsRes, dishesRes, notesRes, zonesRes] = await Promise.all([
        wang_api.items({ type: 'catch', size: 6, sort: 'hot' }),
        wang_api.items({ type: 'dish', size: 6, sort: 'hot' }),
        wang_api.notes({ size: 2 }),
        wang_api.zones()
      ]);
      wang_home.items = itemsRes.list;
      wang_renderCarousel();
      wang_renderMenu(dishesRes.list);
      const notesBox = document.getElementById('wang_notes');
      if (notesBox) notesBox.innerHTML = notesRes.list.map(wang_noteCard).join('');
      wang_home.zones = zonesRes.list;
      wang_renderZones();

      const count = document.getElementById('wang_arrivalCount');
      if (count) count.textContent = itemsRes.total + ' 种';
    } catch (err) {
      wang_toast(err.message);
    }

    wang_bindCarousel();
    wang_bindBooking();
  }

  window.addEventListener('DOMContentLoaded', wang_init);
})();
