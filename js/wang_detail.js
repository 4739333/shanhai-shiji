/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   详情页：图集、分栏、收藏点赞、评论、相关推荐、最近浏览 */
(function () {
  'use strict';

  const wang_detail = {
    item: null,
    gallery: [],
    gi: 0,
    comments: []
  };

  function wang_id() {
    return Number(new URLSearchParams(location.search).get('id') || 0);
  }

  function wang_setGallery(i) { /* 〔报告索引：效果1 图集轮播〕 */
    if (!wang_detail.gallery.length) return;
    wang_detail.gi = (i + wang_detail.gallery.length) % wang_detail.gallery.length;
    const img = document.getElementById('wang_mainImg');
    img.src = wang_img(wang_detail.gallery[wang_detail.gi]);
    img.alt = (wang_detail.item ? wang_detail.item.name : '') + '，第 ' + (wang_detail.gi + 1) + ' 张';
    document.getElementById('wang_gcount').textContent = (wang_detail.gi + 1) + ' / ' + wang_detail.gallery.length;
    wang_els('#wang_gthumbs button').forEach(function (b, idx) {
      b.classList.toggle('wang_is-on', idx === wang_detail.gi);
    });
  }

  function wang_renderGallery(item) {
    wang_detail.gallery = item.gallery && item.gallery.length ? item.gallery : [item.img];
    document.getElementById('wang_gthumbs').innerHTML = wang_detail.gallery.map(function (src, i) {
      return '<button type="button" data-wang_i="' + i + '" class="' + (i === 0 ? 'wang_is-on' : '') + '" aria-label="第 ' + (i + 1) + ' 张">' +
        '<img src="' + wang_img(src) + '" alt=""></button>';
    }).join('');
    wang_els('#wang_gthumbs button').forEach(function (b) {
      b.addEventListener('click', function () { wang_setGallery(Number(b.dataset.wang_i)); });
    });
    wang_setGallery(0);
  }

  function wang_render(item, related, comments) { /* 〔报告索引：详情渲染与相关推荐〕 */
    wang_detail.item = item;
    wang_detail.comments = comments;

    document.title = item.name + '｜大连寻鲜记 · 山海食集';
    document.getElementById('wang_crumbType').textContent = item.type === 'dish' ? '食单' : '海货';
    document.getElementById('wang_crumbType').href = item.type === 'dish' ? 'menu.html' : 'seafood.html';
    document.getElementById('wang_crumbName').textContent = item.name;
    document.getElementById('wang_typeLabel').textContent = item.type === 'dish' ? '食单 · 一份' : '海货 · 按' + item.unit;
    document.getElementById('wang_zoneTag').textContent = item.zoneName;
    document.getElementById('wang_seasonTag').textContent = item.season;
    document.getElementById('wang_name').textContent = item.name;
    document.getElementById('wang_alias').textContent = item.alias ? '也叫 ' + item.alias : '';
    document.getElementById('wang_summary').textContent = item.summary;
    document.getElementById('wang_price').textContent = wang_money(item.price);
    document.getElementById('wang_unit').textContent = '/ ' + item.unit;
    document.getElementById('wang_stock').textContent = item.stock > 0 ? '今日余 ' + item.stock + ' ' + item.unit : '今日售完';
    document.getElementById('wang_m_season').textContent = item.season;
    document.getElementById('wang_m_method').textContent = item.method;
    document.getElementById('wang_m_spec').textContent = item.spec;
    document.getElementById('wang_m_flavor').textContent = item.flavor;

    document.getElementById('wang_story').textContent = item.story;

    document.getElementById('wang_panel_steps').innerHTML = item.steps && item.steps.length
      ? item.steps.map(function (s) {
          return '<div class="wang_step"><div class="wang_step__t">' + wang_esc(s.t) + '</div><div><h4>' + wang_esc(s.title) + '</h4><p>' + wang_esc(s.text) + '</p></div></div>';
        }).join('')
      : '<p>这一步还没来得及写。</p>';

    document.getElementById('wang_panel_season').innerHTML =
      '<p>' + wang_esc(item.name) + '的时令是' + wang_esc(item.season) + '。过了这个窗口，我们宁可不卖。' +
      (item.type === 'dish' ? '这道菜的做法是' + wang_esc(item.method) + '，一份' + wang_esc(item.spec) + '。' : '规格是' + wang_esc(item.spec) + '，渔法是' + wang_esc(item.method) + '。') +
      '风味上，' + wang_esc(item.flavor) + '</p>' +
      '<p>买回去当天吃最好。带壳的放冷藏，别泡淡水；贝类要吐沙，用海水或者淡盐水，泡一夜。</p>';

    wang_renderGallery(item);
    wang_renderComments();
    wang_renderRelated(related);
    wang_paintActions();

    document.getElementById('wang_detailBox').hidden = false;
    document.getElementById('wang_notfound').hidden = true;
    wang_recent.push(item);
  }

  function wang_paintActions() {
    const item = wang_detail.item;
    const fav = document.getElementById('wang_favBtn');
    const like = document.getElementById('wang_likeBtn');
    const likes = document.getElementById('wang_likes');
    if (fav) {
      fav.innerHTML = (item.favorited ? wang_icon('heart-fill') : wang_icon('heart')) + (item.favorited ? '已收藏' : '收藏');
      fav.classList.toggle('wang_btn--gold', !!item.favorited);
      fav.classList.toggle('wang_btn--solid', !item.favorited);
    }
    if (like) like.classList.toggle('wang_btn--gold', !!item.liked);
    if (likes) likes.textContent = item.likes;
  }

  function wang_renderRelated(related) {
    const box = document.getElementById('wang_related');
    if (!box) return;
    box.innerHTML = related && related.length ? related.map(wang_card).join('') : '<p class="wang_hint">暂时没有相似的。</p>';
  }

  function wang_renderComments() { /* 〔报告索引：效果9 评论〕 */
    const list = wang_detail.comments || [];
    const box = document.getElementById('wang_clist');
    const count = document.getElementById('wang_ccount');
    if (count) count.textContent = list.length ? list.length + ' 条' : '还没有人写';
    if (!box) return;
    box.innerHTML = list.length
      ? list.map(function (c) {
          return '<div class="wang_comment">' +
            '<span class="wang_avatar" style="background:' + wang_esc(c.avatar || '#4A5753') + '">' + wang_esc((c.name || '客').slice(0, 1)) + '</span>' +
            '<div><div class="wang_comment__meta"><span class="wang_comment__name">' + wang_esc(c.name) + '</span><span class="wang_comment__time">' + wang_datetime(c.created_at) + '</span></div>' +
            '<p class="wang_comment__body">' + wang_esc(c.body) + '</p></div></div>';
        }).join('')
      : '<p class="wang_hint" style="padding:18px 0">第一次来的话，吃完说两句。</p>';
  }

  function wang_bindActions() { /* 〔报告索引：效果8 收藏点赞 + 效果2 选项卡〕 */
    const fav = document.getElementById('wang_favBtn');
    if (fav) fav.addEventListener('click', async function () {
      if (!wang_state.user) return wang_auth.needLogin('detail.html?id=' + wang_detail.item.id);
      fav.disabled = true;
      try {
        const res = await wang_api.favorite(wang_detail.item.id);
        wang_detail.item.favorited = res.favorited;
        wang_paintActions();
        wang_toast(res.favorited ? '已加入收藏' : '已取消收藏');
      } catch (err) { wang_toast(err.message); } finally { fav.disabled = false; }
    });

    const like = document.getElementById('wang_likeBtn');
    if (like) like.addEventListener('click', async function () {
      if (!wang_state.user) return wang_auth.needLogin('detail.html?id=' + wang_detail.item.id);
      like.disabled = true;
      try {
        const res = await wang_api.like(wang_detail.item.id);
        wang_detail.item.liked = res.liked;
        wang_detail.item.likes = res.likes;
        wang_paintActions();
      } catch (err) { wang_toast(err.message); } finally { like.disabled = false; }
    });

    wang_els('[data-wang_tab]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        wang_els('[data-wang_tab]').forEach(function (t) {
          const on = t === tab;
          t.classList.toggle('wang_is-on', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
          document.getElementById('wang_panel_' + t.dataset.wang_tab).hidden = !on;
        });
      });
    });

    const prev = document.getElementById('wang_gprev');
    const next = document.getElementById('wang_gnext');
    if (prev) prev.addEventListener('click', function () { wang_setGallery(wang_detail.gi - 1); });
    if (next) next.addEventListener('click', function () { wang_setGallery(wang_detail.gi + 1); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' && wang_detail.gallery.length > 1) wang_setGallery(wang_detail.gi - 1);
      if (e.key === 'ArrowRight' && wang_detail.gallery.length > 1) wang_setGallery(wang_detail.gi + 1);
    });

    const form = document.getElementById('wang_cform');
    if (form) form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const body = document.getElementById('wang_cbody');
      const err = document.getElementById('wang_cerr');
      err.textContent = '';
      if (body.value.trim().length < 2) { err.textContent = '至少写两个字。'; body.focus(); return; }
      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      try {
        const res = await wang_api.addComment(wang_detail.item.id, body.value.trim());
        wang_detail.comments.unshift(res.comment);
        wang_renderComments();
        body.value = '';
        wang_toast('写上了');
      } catch (ex) { err.textContent = ex.message; } finally { btn.disabled = false; }
    });
  }

  async function wang_init() {
    wang_bindActions();
    const id = wang_id();
    if (!id) {
      document.getElementById('wang_detailBox').hidden = true;
      document.getElementById('wang_notfound').hidden = false;
      return;
    }
    try {
      const res = await wang_api.item(id);
      wang_render(res.item, res.related, res.comments);
      if (wang_state.user) {
        document.getElementById('wang_cform').hidden = false;
        document.getElementById('wang_clogin').hidden = true;
      }
    } catch (err) {
      document.getElementById('wang_detailBox').hidden = true;
      document.getElementById('wang_notfound').hidden = false;
    }
  }

  window.addEventListener('DOMContentLoaded', async function () {
    // 等共享层把登录态拿到，再决定评论框显示
    if (!wang_state.ready) {
      await new Promise(function (resolve) {
        const t = setInterval(function () {
          if (wang_state.ready) { clearInterval(t); resolve(); }
        }, 40);
      });
    }
    wang_init();
  });
})();
