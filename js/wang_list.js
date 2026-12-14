/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   海货列表：筛选、搜索、排序、加载更多、最近浏览 */
(function () {
  'use strict';

  const wang_list = { /* 〔报告索引：效果6/7 筛选搜索与分页状态〕 */
    page: 1,
    size: 9,
    zone: '',
    q: '',
    sort: 'hot',
    total: 0,
    loading: false,
    zones: []
  };

  function wang_params() {
    const p = new URLSearchParams(location.search);
    wang_list.zone = p.get('zone') || '';
    wang_list.q = p.get('q') || '';
    wang_list.sort = p.get('sort') || 'hot';
  }

  function wang_syncUrl() {
    const p = new URLSearchParams();
    if (wang_list.zone) p.set('zone', wang_list.zone);
    if (wang_list.q) p.set('q', wang_list.q);
    if (wang_list.sort !== 'hot') p.set('sort', wang_list.sort);
    const qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }

  function wang_chipState() {
    wang_els('[data-wang_zone]').forEach(function (b) {
      const on = (b.dataset.wang_zone || '') === wang_list.zone;
      b.classList.toggle('wang_is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function wang_skeletons(n) {
    const box = document.getElementById('wang_list');
    box.innerHTML = Array.from({ length: n }, function () {
      return '<div><div class="wang_skeleton" style="aspect-ratio:4/3"></div><div class="wang_skeleton" style="height:14px;margin-top:12px;width:60%"></div></div>';
    }).join('');
  }

  async function wang_load(reset) {
    if (wang_list.loading) return;
    wang_list.loading = true;
    if (reset) { wang_list.page = 1; wang_skeletons(6); }
    const more = document.getElementById('wang_more');
    if (more) more.disabled = true;

    try {
      const res = await wang_api.items({
        page: wang_list.page,
        size: wang_list.size,
        zone: wang_list.zone,
        q: wang_list.q,
        sort: wang_list.sort
      });
      wang_list.total = res.total;
      const box = document.getElementById('wang_list');
      const html = res.list.map(wang_card).join('');

      if (reset) box.innerHTML = html;
      else box.insertAdjacentHTML('beforeend', html);

      if (!res.list.length && reset) {
        box.innerHTML = '';
        box.insertAdjacentHTML('afterend', '');
        wang_showEmpty(true);
      } else {
        wang_showEmpty(false);
      }

      const count = document.getElementById('wang_count');
      if (count) {
        const bits = ['共 ' + res.total + ' 样'];
        if (wang_list.q) bits.push('搜“' + wang_list.q + '”');
        if (wang_list.zone) bits.push(wang_zoneName(wang_list.zone));
        count.textContent = bits.join('　·　');
      }

      if (more) {
        more.hidden = !res.hasMore;
        more.disabled = false;
        more.textContent = '再看一些（还有 ' + (res.total - res.page * res.size) + ' 样）';
      }
    } catch (err) {
      wang_toast(err.message);
    } finally {
      wang_list.loading = false;
    }
  }

  function wang_zoneName(code) {
    const z = wang_list.zones.find(function (x) { return x.code === code; });
    return z ? z.name : code;
  }

  function wang_showEmpty(on) {
    let empty = document.getElementById('wang_empty');
    const list = document.getElementById('wang_list');
    if (on) {
      if (!empty) {
        empty = document.createElement('div');
        empty.id = 'wang_empty';
        empty.className = 'wang_empty';
        empty.innerHTML = '<h3>这个带今天没货</h3><p>换个水深，或者把搜索词去掉看看。</p><button class="wang_btn wang_btn--line wang_btn--sm" type="button" id="wang_reset">清掉筛选</button>';
        list.parentNode.insertBefore(empty, list.nextSibling);
        document.getElementById('wang_reset').addEventListener('click', function () {
          wang_list.zone = ''; wang_list.q = ''; wang_list.sort = 'hot';
          const input = document.getElementById('wang_q');
          if (input) input.value = '';
          const sort = document.getElementById('wang_sort');
          if (sort) sort.value = 'hot';
          wang_syncUrl(); wang_chipState(); wang_load(true);
        });
      }
      empty.hidden = false;
      list.style.display = 'none';
    } else if (empty) {
      empty.hidden = true;
      list.style.display = '';
    }
  }

  function wang_renderChips() {
    const box = document.getElementById('wang_chips');
    if (!box) return;
    box.innerHTML =
      '<button class="wang_chip' + (!wang_list.zone ? ' wang_is-on' : '') + '" data-wang_zone="" aria-pressed="' + (!wang_list.zone) + '">全部</button>' +
      wang_list.zones.map(function (z) {
        return '<button class="wang_chip" data-wang_zone="' + z.code + '" aria-pressed="false">' + wang_esc(z.name) + '<i>' + z.catches + '</i></button>';
      }).join('');

    box.addEventListener('click', function (e) {
      const b = e.target.closest('[data-wang_zone]');
      if (!b) return;
      wang_list.zone = b.dataset.wang_zone || '';
      wang_syncUrl();
      wang_chipState();
      wang_load(true);
    });
  }

  function wang_recentRender() {
    const list = wang_recent.list();
    const section = document.getElementById('wang_recentSection');
    const box = document.getElementById('wang_recent');
    if (!section || !box) return;
    if (!list.length) { section.hidden = true; return; }
    section.hidden = false;
    box.innerHTML = list.map(function (it) {
      return '<a class="wang_zoneitem" href="detail.html?id=' + it.id + '">' +
        '<img class="wang_zoneitem__img" src="' + wang_img(it.img) + '" alt="' + wang_esc(it.name) + '" loading="lazy">' +
        '<span class="wang_zoneitem__name">' + wang_esc(it.name) + '</span>' +
        '<span class="wang_meta">¥' + wang_money(it.price) + ' / ' + wang_esc(it.unit) + '</span></a>';
    }).join('');
  }

  async function wang_init() {
    wang_params();
    try {
      const zoneRes = await wang_api.zones();
      wang_list.zones = zoneRes.list;
      wang_renderChips();
      wang_chipState();
    } catch (err) {
      wang_toast(err.message);
    }

    const input = document.getElementById('wang_q');
    const sort = document.getElementById('wang_sort');
    if (input) {
      input.value = wang_list.q;
      input.addEventListener('input', wang_debounce(function () {
        wang_list.q = input.value.trim();
        wang_syncUrl();
        wang_load(true);
      }, 300));
    }
    if (sort) {
      sort.value = wang_list.sort;
      sort.addEventListener('change', function () {
        wang_list.sort = sort.value;
        wang_syncUrl();
        wang_load(true);
      });
    }

    const more = document.getElementById('wang_more');
    if (more) {
      more.addEventListener('click', function () {
        wang_list.page += 1;
        wang_load(false);
      });
    }

    const clear = document.getElementById('wang_clearRecent');
    if (clear) clear.addEventListener('click', function () {
      localStorage.removeItem('wang_recent');
      wang_recentRender();
      wang_toast('记录清掉了');
    });

    wang_recentRender();
    wang_load(true);
  }

  window.addEventListener('DOMContentLoaded', wang_init);
})();
