/* ================= Theme: light/dark toggle ================= */
(function () {
  const KEY = 'shop_theme';

  function systemDark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function current() {
    return document.documentElement.getAttribute('data-theme') || (systemDark() ? 'dark' : 'light');
  }
  function apply(t) {
    if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }

  // apply ทันทีก่อน paint กันจอกระพริบ (สคริปต์นี้อยู่ใน <head>)
  apply(localStorage.getItem(KEY));

  function setIcon() {
    const b = document.getElementById('themeBtn');
    if (b) b.textContent = current() === 'dark' ? '☀️' : '🌙';
  }

  window.toggleTheme = function () {
    const next = current() === 'dark' ? 'light' : 'dark';
    localStorage.setItem(KEY, next);
    apply(next);
    setIcon();
  };

  document.addEventListener('DOMContentLoaded', () => {
    const c = document.querySelector('.app-header .container');
    if (c) {
      // จัดกลุ่มของเดิมฝั่งขวา + เพิ่มปุ่ม theme ไว้ซ้ายสุดของกลุ่ม
      const kids = [...c.children];
      const right = document.createElement('div');
      right.className = 'row';
      const btn = document.createElement('button');
      btn.id = 'themeBtn';
      btn.className = 'theme-btn';
      btn.setAttribute('aria-label', 'สลับโหมดสว่าง/มืด');
      btn.addEventListener('click', window.toggleTheme);
      right.appendChild(btn);
      kids.slice(1).forEach(k => right.appendChild(k));
      c.appendChild(right);
    }
    setIcon();
  });
})();
