/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   笔记详情：按 URL id 加载，渲染段落与延伸阅读 */
(function () {
  'use strict';

  function wang_id() {
    return Number(new URLSearchParams(location.search).get('id') || 0);
  }

  async function wang_init() {
    const id = wang_id();
    if (!id) {
      document.getElementById('wang_notfound').hidden = false;
      return;
    }
    try {
      const res = await wang_api.note(id);
      const n = res.note;
      document.title = n.title + '｜大连寻鲜记 · 山海食集';
      document.getElementById('wang_article').hidden = false;
      document.getElementById('wang_cat').textContent = n.category;
      document.getElementById('wang_catLabel').textContent = '笔记 ／ ' + n.category;
      document.getElementById('wang_title').textContent = n.title;
      document.getElementById('wang_author').textContent = '文 ' + n.author;
      document.getElementById('wang_date').textContent = wang_date(n.published_at);
      document.getElementById('wang_read').textContent = n.read_min + ' 分钟';
      document.getElementById('wang_views').textContent = n.views + ' 次看过';

      const cover = document.getElementById('wang_cover');
      cover.src = wang_img(n.cover);
      cover.alt = n.title;

      document.getElementById('wang_body').innerHTML = n.paragraphs
        .map(function (p) { return '<p>' + wang_esc(p) + '</p>'; })
        .join('');

      const more = document.getElementById('wang_more');
      more.innerHTML = res.more.map(function (x) {
        return '<article class="wang_notecard">' +
          '<a class="wang_notecard__media" href="article.html?id=' + x.id + '"><img src="' + wang_img(x.cover) + '" alt="' + wang_esc(x.title) + '" loading="lazy"></a>' +
          '<div class="wang_notecard__meta"><span>' + wang_esc(x.category) + '</span><span>' + wang_date(x.published_at) + '</span></div>' +
          '<a href="article.html?id=' + x.id + '"><h3>' + wang_esc(x.title) + '</h3></a></article>';
      }).join('');
      document.getElementById('wang_moreBox').hidden = false;
    } catch (err) {
      document.getElementById('wang_notfound').hidden = false;
    }
  }

  window.addEventListener('DOMContentLoaded', wang_init);
})();
