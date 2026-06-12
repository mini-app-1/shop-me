/* ================= Bottom Nav (shared) ================= */
(function () {
  const tabs = [
    { href: './index.html', icon: '🛒', label: 'ขาย', key: 'pos' },
    { href: './orders.html', icon: '🧾', label: 'ออเดอร์', key: 'orders' },
    { href: './manage.html', icon: '🗂️', label: 'จัดการ', key: 'manage' },
    { href: './summary.html', icon: '📊', label: 'สรุป', key: 'sum' },
    { href: './settings.html', icon: '⚙️', label: 'ตั้งค่า', key: 'set' },
  ];

  const active = document.body.dataset.page;
  const nav = document.createElement('nav');
  nav.className = 'bottom-nav';
  nav.innerHTML = '<div class="tabs">' + tabs.map(t =>
    `<a href="${t.href}" class="${t.key === active ? 'active' : ''}" data-tab="${t.key}">
       <span class="emoji">${t.icon}</span><span>${t.label}</span><span class="dot" id="dot-${t.key}"></span>
     </a>`
  ).join('') + '</div>';
  document.body.appendChild(nav);

  // badge เตือน: วัตถุดิบหมดหรือต่ำกว่าจุดเตือน / ไม่ได้ backup เกิน 3 วัน
  try {
    const lows = Store.getIngredients().filter(i => {
      const s = Number(i.stock) || 0, lo = Number(i.lowAt) || 0;
      return s <= 0 || (lo && s <= lo);
    });
    if (lows.length) document.getElementById('dot-manage').classList.add('show');

    const meta = Store.getMeta();
    const hasData = Store.getOrders().length > 0;
    const last = Number(meta.lastExportTs) || 0;
    const DAY = 86400000;
    if (hasData && (Date.now() - last) > 3 * DAY) {
      document.getElementById('dot-set').classList.add('show');
    }
  } catch (e) { /* noop */ }
})();
