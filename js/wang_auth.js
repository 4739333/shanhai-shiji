/* 大连寻鲜记 · 山海食集 | 王云鹤 24001060416 | 2026-12
   登录 / 注册：表单校验、接口调用、回跳 */
(function () {
  'use strict';

  function wang_next() {
    const next = new URLSearchParams(location.search).get('next') || '';
    // 只允许站内相对路径，避免跳到外站
    if (!next || /^https?:|^\/\//i.test(next)) return 'account.html';
    return next;
  }

  function wang_go() {
    location.href = wang_next();
  }

  function wang_err(id, message) {
    const el = document.getElementById(id);
    if (el) el.textContent = message || '';
    if (el && el.parentNode) el.parentNode.classList.toggle('wang_is-bad', !!message);
  }

  function wang_login() { /* 〔报告索引：效果5 登录校验〕 */
    const form = document.getElementById('wang_loginForm');
    if (!form) return;
    const phone = document.getElementById('wang_phone');
    const pwd = document.getElementById('wang_password');
    const msg = document.getElementById('wang_msg');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      msg.textContent = '';
      wang_err('wang_phoneErr', '');
      wang_err('wang_passwordErr', '');
      let bad = false;
      if (!/^1[3-9]\d{9}$/.test(phone.value.trim())) { wang_err('wang_phoneErr', '手机号是 11 位，以 1 开头。'); bad = true; }
      if (pwd.value.length < 6) { wang_err('wang_passwordErr', '密码至少 6 位。'); bad = true; }
      if (bad) return;

      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = '正在登录…';
      try {
        const res = await wang_api.login(phone.value.trim(), pwd.value);
        wang_auth.setSession(res.token, res.user);
        wang_toast('登录成功');
        setTimeout(wang_go, 300);
      } catch (err) {
        msg.textContent = err.message;
        btn.disabled = false;
        btn.textContent = '登录';
      }
    });

    const p = new URLSearchParams(location.search).get('phone');
    if (p) phone.value = p;
  }

  function wang_register() { /* 〔报告索引：效果5 注册四次校验〕 */
    const form = document.getElementById('wang_regForm');
    if (!form) return;
    const name = document.getElementById('wang_name');
    const phone = document.getElementById('wang_phone');
    const pwd = document.getElementById('wang_password');
    const pwd2 = document.getElementById('wang_password2');
    const agree = document.getElementById('wang_agree');
    const msg = document.getElementById('wang_msg');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      msg.textContent = '';
      ['wang_nameErr', 'wang_phoneErr', 'wang_passwordErr', 'wang_password2Err'].forEach(function (id) { wang_err(id, ''); });
      let bad = false;
      if (name.value.trim().length < 2 || name.value.trim().length > 12) { wang_err('wang_nameErr', '称呼写两到十二个字。'); bad = true; }
      if (!/^1[3-9]\d{9}$/.test(phone.value.trim())) { wang_err('wang_phoneErr', '手机号是 11 位，以 1 开头。'); bad = true; }
      if (pwd.value.length < 6) { wang_err('wang_passwordErr', '密码至少 6 位。'); bad = true; }
      if (pwd.value !== pwd2.value) { wang_err('wang_password2Err', '两次输入不一样。'); bad = true; }
      if (bad) return;

      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = '正在注册…';
      try {
        const res = await wang_api.register({ name: name.value.trim(), phone: phone.value.trim(), password: pwd.value });
        wang_auth.setSession(res.token, res.user);
        wang_toast(agree && agree.checked ? '注册好了，到港会提醒你' : '注册好了');
        setTimeout(wang_go, 350);
      } catch (err) {
        msg.textContent = err.message;
        btn.disabled = false;
        btn.textContent = '注册';
      }
    });
  }

  window.addEventListener('DOMContentLoaded', function () {
    // 已登录就直接进“我的”
    if (location.pathname.indexOf('login') > -1 && wang_state.token) {
      // 等共享层确认 token 有效后再跳
      setTimeout(function () {
        if (wang_state.user) wang_go();
      }, 400);
    }
    wang_login();
    wang_register();
  });
})();
