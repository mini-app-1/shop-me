/* ================= หน้าออเดอร์ ================= */
const $ = id => document.getElementById(id);

let q = '';

function todayStr() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function dayRange(str) {
  const s = new Date(str + 'T00:00:00').getTime();
  return [s, s + 86400000];
}

function shiftDay(n) {
  const d = new Date($('datePick').value + 'T00:00:00');
  d.setDate(d.getDate() + n);
  $('datePick').value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  render();
}

function render() {
  const [s, e] = dayRange($('datePick').value || todayStr());
  const dayOrders = Store.getOrders().filter(o => o.ts >= s && o.ts < e);

  /* ---- card สรุปวัน (นับทั้งวัน ไม่สนคำค้น) ---- */
  const revenue = dayOrders.reduce((sum, o) => sum + o.total, 0);
  const profit = dayOrders.reduce((sum, o) => sum + (o.total - (o.totalCost || 0)), 0);
  const isToday = ($('datePick').value || todayStr()) === todayStr();
  $('dayStats').innerHTML = `
    <div class="stat-card">
      <span class="card-ic">🧾</span>
      <div class="label">ออเดอร์${isToday ? 'วันนี้' : ''}</div>
      <div class="value">${dayOrders.length}</div>
      <div class="small muted">กำไร ${baht(profit)} ฿</div>
    </div>
    <div class="stat-card">
      <span class="card-ic">💵</span>
      <div class="label">รายได้${isToday ? 'วันนี้' : ''}</div>
      <div class="value orange">${baht(revenue)} ฿</div>
      <div class="small muted">${dayOrders.reduce((sum, o) => sum + o.items.reduce((x, i) => x + i.qty, 0), 0)} หน่วยขาย</div>
    </div>`;

  /* ---- รายการ (กรองตามคำค้น: ชื่อเมนู หรือ ยอดเงิน) ---- */
  const ql = q.toLowerCase();
  const filtered = dayOrders.filter(o =>
    !q ||
    o.items.some(i => String(i.name).toLowerCase().includes(ql)) ||
    String(o.total).includes(q)
  ).sort((a, b) => b.ts - a.ts);

  const box = $('orderList');
  if (!filtered.length) {
    box.innerHTML = `<div class="empty"><div class="ic">${q ? '🔍' : '🧾'}</div>
      <p>${q ? 'ไม่พบออเดอร์ที่ตรงกับ "' + escapeHtml(q) + '"' : 'ไม่มีออเดอร์ในวันนี้'}</p></div>`;
    return;
  }

  box.innerHTML = `<div class="list">` + filtered.map(o => `
    <div class="list-item" data-oid="${o.id}">
      <div style="flex:1; min-width:0">
        <div class="title">${baht(o.total)} ฿</div>
        <div class="meta">${fmtTime(o.ts)} · ${o.items.map(i => escapeHtml(i.name) + '×' + i.qty).join(', ')}</div>
      </div>
      <span class="small green bold">+${baht(o.total - (o.totalCost || 0))} ฿</span>
    </div>`).join('') + `</div>`;

  box.querySelectorAll('.list-item').forEach(el =>
    el.addEventListener('click', () => cancelOrder(el.dataset.oid)));
}

function cancelOrder(oid) {
  const orders = Store.getOrders();
  const o = orders.find(x => x.id === oid);
  if (!o) return;
  const detail = o.items.map(i => i.name + '×' + i.qty).join(', ');
  if (!confirm('ยกเลิกออเดอร์นี้?\n' + detail + ' — ' + baht(o.total) + ' ฿\n\nระบบจะคืนสต็อกวัตถุดิบให้')) return;

  if (Array.isArray(o.stockDeducted) && o.stockDeducted.length) {
    const ings = Store.getIngredients();
    o.stockDeducted.forEach(d => {
      const ing = ings.find(i => i.id === d.ingredientId);
      if (ing) ing.stock = (Number(ing.stock) || 0) + (Number(d.qty) || 0);
    });
    Store.setIngredients(ings);
  }

  Store.setOrders(orders.filter(x => x.id !== oid));
  render();
  toast('ยกเลิกออเดอร์และคืนสต็อกแล้ว');
}

/* ---------- bind ---------- */
$('datePick').value = todayStr();
$('datePick').addEventListener('change', render);
$('btnPrevDay').addEventListener('click', () => shiftDay(-1));
$('btnNextDay').addEventListener('click', () => shiftDay(1));
$('btnToday').addEventListener('click', () => { $('datePick').value = todayStr(); render(); });
$('searchInput').addEventListener('input', e => { q = e.target.value.trim(); render(); });

render();
