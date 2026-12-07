/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   笔记列表：栏目筛选、搜索、翻页 */
(function () {
  'use strict';

  const wang_notes = { cat: '', q: '', page: 1, size: 6, loading: false };

  function wang_load(reset) {
    if (wang_notes.loading) return;
    wang_notes.loading = true;
    if (reset) wang_notes.page = 1;
    const box = document.getElementById('wang_list');
    const more = document.getElementById('wang_more');
    if (reset) box.innerHTML = '<div class="wang_skeleton" style="aspect-ratio:16/10"></div><div class="wang_skeleton" style="aspect-ratio:16/10"></div><div class="wang_skeleton" style="aspect-ratio:16/10"></div>';

    wang_api.notes({ category: wang_notes.cat, q: wang_notes.q, page: wang_notes.page, size: wang_notes.size })
      .then(function (res) {
        const html = res.list.map(wang_noteCard).join('');
        if (reset) box.innerHTML = html;
        else box.insertAdjacentHTML('beforeend', html);
        if (!res.list.length && reset) {
          box.innerHTML = '<div class="wang_empty" style="grid-column:1/-1"><h3>没有匹配的笔记</h3><p>换个词，或者点“全部”。</p></div>';
        }
        const count = document.getElementById('wang_count');
        if (count) count.textContent = '共 ' + res.total + ' 篇' + (wang_notes.cat ? '　·　' + wang_notes.cat : '') + (wang_notes.q ? '　·　搜“' + wang_notes.q + '”' : '');
        if (more) {
          more.hidden = wang_notes.page * wang_notes.size >= res.total;
          more.disabled = false;
        }
      })
      .catch(function (err) { wang_toast(err.message); })
      .finally(function () { wang_notes.loading = false; });
  }

  function wang_renderCats(categories) {
    const box = document.getElementById('wang_cats');
    if (!box) return;
    const total = categories.reduce(function (n, c) { return n + c.c; }, 0);
    box.innerHTML = '<button class="wang_chip wang_is-on" data-wang_cat="" aria-pressed="true">全部<i>' + total + '</i></button>' +
      categories.map(function (c) {
        return '<button class="wang_chip" data-wang_cat="' + wang_esc(c.category) + '" aria-pressed="false">' + wang_esc(c.category) + '<i>' + c.c + '</i></button>';
      }).join('');
    box.addEventListener('click', function (e) {
      const b = e.target.closest('[data-wang_cat]');
      if (!b) return;
      wang_notes.cat = b.dataset.wang_cat || '';
      wang_els('[data-wang_cat]', box).forEach(function (x) {
        const on = x === b;
        x.classList.toggle('wang_is-on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      wang_load(true);
    });
  }

  function wang_init() {
    const input = document.getElementById('wang_q');
    if (input) input.addEventListener('input', wang_debounce(function () {
      wang_notes.q = input.value.trim();
      wang_load(true);
    }, 300));

    const more = document.getElementById('wang_more');
    if (more) more.addEventListener('click', function () {
      wang_notes.page += 1;
      more.disabled = true;
      wang_load(false);
    });

    wang_api.notes({ size: 1 }).then(function (res) {
      wang_renderCats(res.categories || []);
      wang_load(true);
    }).catch(function (err) {
      wang_toast(err.message);
      wang_load(true);
    });
  }

  window.addEventListener('DOMContentLoaded', wang_init);
})();
