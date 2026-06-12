/* ================= หน้าจัดการ: เมนู + วัตถุดิบ ================= */
const $ = id => document.getElementById(id);

let tab = 'menu';     // 'menu' | 'ing'
let q = '';           // คำค้นหา

/* ========== สลับแท็บ + ค้นหา ========== */
function switchTab(t) {
  tab = t;
  document.querySelectorAll('#tabSeg button').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === t));
  $('menuList').style.display = t === 'menu' ? '' : 'none';
  $('ingList').style.display = t === 'ing' ? '' : 'none';
  $('searchInput').placeholder = t === 'menu' ? 'ค้นหาเมนู...' : 'ค้นหาวัตถุดิบ...';
  renderAll();
}

function renderAll() {
  if (tab === 'menu') renderMenus(); else renderIngs();
}

const match = name => !q || String(name).toLowerCase().includes(q.toLowerCase());

/* ==================================================
   ส่วนเมนู
   ================================================== */
let mEditId = null;
let mode = 'recipe';
let recipe = [];
let selectedIcon = DEFAULT_ICON;

function renderMenus() {
  const menus = Store.getMenus().filter(m => match(m.name));
  const ings = Store.getIngredients();
  const box = $('menuList');

  if (!menus.length) {
    box.innerHTML = q
      ? `<div class="empty"><div class="ic">🔍</div><p>ไม่พบเมนู "${escapeHtml(q)}"</p></div>`
      : `<div class="empty"><div class="ic">📋</div>
         <p class="bold" style="color:var(--black)">ยังไม่มีเมนู</p>
         <p class="mt-8">กดปุ่ม + มุมขวาบน เพื่อสร้างเมนูแรก</p></div>`;
    return;
  }

  box.innerHTML = `<div class="list">` + menus.map(m => {
    const cost = menuCost(m, ings);
    const profit = (Number(m.price) || 0) - cost;
    const margin = m.price ? (profit / m.price * 100) : 0;
    const badge = m.costMode === 'manual'
      ? `<span class="badge warn">ยังไม่ผูกสูตร</span>`
      : `<span class="badge ok">${(m.recipe || []).length} วัตถุดิบ</span>`;
    return `
    <div class="list-item" data-id="${m.id}">
      <span class="li-ic">${m.icon || '🍽️'}</span>
      <div style="flex:1; min-width:0">
        <div class="title">${escapeHtml(m.name)} ${badge}</div>
        <div class="meta">ขาย ${baht(m.price)} ฿ · ต้นทุน ${baht(cost)} ฿ · กำไร <span class="${profit >= 0 ? 'green' : 'red'}">${baht(profit)} ฿ (${margin.toFixed(0)}%)</span></div>
      </div>
      <span class="muted">›</span>
    </div>`;
  }).join('') + `</div>`;

  box.querySelectorAll('.list-item').forEach(el =>
    el.addEventListener('click', () => openMenuEdit(el.dataset.id)));
}

function renderIconPicker() {
  const box = $('iconPicker');
  box.innerHTML = MENU_ICONS.map(g => `
    <div class="ic-cat">${g.cat}</div>
    <div class="ic-grid">${g.icons.map(ic =>
      `<button type="button" class="ic-btn ${ic === selectedIcon ? 'sel' : ''}" data-ic="${ic}">${ic}</button>`
    ).join('')}</div>`).join('');
  box.querySelectorAll('.ic-btn').forEach(b => b.addEventListener('click', () => {
    selectedIcon = b.dataset.ic;
    box.querySelectorAll('.ic-btn').forEach(x => x.classList.toggle('sel', x.dataset.ic === selectedIcon));
  }));
}

function openMenuAdd() {
  mEditId = null; mode = 'recipe'; recipe = [];
  $('menuSheetTitle').textContent = 'เพิ่มเมนู';
  $('mName').value = ''; $('mPrice').value = ''; $('mManualCost').value = '';
  $('btnDelMenu').style.display = 'none';
  selectedIcon = DEFAULT_ICON;
  renderIconPicker();
  setMode('recipe');
  renderRecipeRows();
  updatePreview();
  openSheet('menuSheet');
}

function openMenuEdit(id) {
  const m = Store.getMenus().find(x => x.id === id);
  if (!m) return;
  mEditId = id;
  $('menuSheetTitle').textContent = 'แก้ไขเมนู';
  $('mName').value = m.name; $('mPrice').value = m.price;
  $('mManualCost').value = m.manualCost ?? '';
  recipe = JSON.parse(JSON.stringify(m.recipe || []));
  selectedIcon = m.icon || DEFAULT_ICON;
  renderIconPicker();
  setMode(m.costMode === 'manual' ? 'manual' : 'recipe');
  $('btnDelMenu').style.display = '';
  renderRecipeRows();
  updatePreview();
  openSheet('menuSheet');
}

function setMode(m) {
  mode = m;
  document.querySelectorAll('#modeSeg button').forEach(b =>
    b.classList.toggle('active', b.dataset.mode === m));
  $('recipeBlock').style.display = m === 'recipe' ? '' : 'none';
  $('manualBlock').style.display = m === 'manual' ? '' : 'none';
  updatePreview();
}

function renderRecipeRows() {
  const ings = Store.getIngredients();
  const box = $('recipeRows');
  if (!recipe.length) {
    box.innerHTML = `<p class="small muted">ยังไม่มีวัตถุดิบในสูตร — กด "+ เพิ่มวัตถุดิบในสูตร"</p>`;
    return;
  }
  box.innerHTML = recipe.map((r, idx) => {
    const ing = ings.find(i => i.id === r.ingredientId);
    const opts = ings.map(i =>
      `<option value="${i.id}" ${i.id === r.ingredientId ? 'selected' : ''}>${escapeHtml(i.name)}</option>`
    ).join('');
    return `
    <div class="recipe-row" data-idx="${idx}">
      <select data-f="ing"><option value="">เลือกวัตถุดิบ…</option>${opts}</select>
      <input type="number" inputmode="decimal" data-f="qty" placeholder="จำนวน" value="${r.qty ?? ''}">
      <span class="unit">${ing ? escapeHtml(ing.unit) : ''}</span>
      <button class="rm" data-f="rm" aria-label="ลบแถว">✕</button>
    </div>`;
  }).join('');

  box.querySelectorAll('.recipe-row').forEach(row => {
    const idx = Number(row.dataset.idx);
    row.querySelector('[data-f="ing"]').addEventListener('change', e => {
      recipe[idx].ingredientId = e.target.value;
      renderRecipeRows(); updatePreview();
    });
    row.querySelector('[data-f="qty"]').addEventListener('input', e => {
      recipe[idx].qty = parseFloat(e.target.value) || 0;
      updatePreview();
    });
    row.querySelector('[data-f="rm"]').addEventListener('click', () => {
      recipe.splice(idx, 1);
      renderRecipeRows(); updatePreview();
    });
  });
}

function updatePreview() {
  const ings = Store.getIngredients();
  const price = parseFloat($('mPrice').value) || 0;
  const fake = { costMode: mode, manualCost: parseFloat($('mManualCost').value) || 0, recipe };
  const cost = menuCost(fake, ings);
  const profit = price - cost;
  $('pvCost').textContent = baht(cost) + ' ฿';
  $('pvProfit').textContent = baht(profit) + ' ฿';
  $('pvProfit').className = 'bold ' + (profit >= 0 ? 'orange' : 'red');
  $('pvMargin').textContent = price ? (profit / price * 100).toFixed(0) + '%' : '—';
}

function saveMenu() {
  const name = $('mName').value.trim();
  const price = parseFloat($('mPrice').value);
  if (!name) { toast('กรุณาใส่ชื่อเมนู', true); return; }
  if (!(price > 0)) { toast('กรุณาใส่ราคาขาย', true); return; }

  const cleanRecipe = recipe.filter(r => r.ingredientId && r.qty > 0);
  if (mode === 'recipe' && !cleanRecipe.length) {
    if (!confirm('ยังไม่ได้ใส่สูตร — บันทึกเป็นเมนูแบบ "ยังไม่ผูกสูตร" (ต้นทุน 0) ไปก่อนไหม?')) return;
  }

  const menus = Store.getMenus();
  const data = {
    name, price,
    icon: selectedIcon,
    costMode: mode,
    manualCost: mode === 'manual' ? (parseFloat($('mManualCost').value) || 0) : 0,
    recipe: mode === 'recipe' ? cleanRecipe : [],
  };
  if (mEditId) Object.assign(menus.find(m => m.id === mEditId), data);
  else menus.push({ id: Store.genId('menu'), ...data });
  Store.setMenus(menus);
  closeSheet('menuSheet');
  renderAll();
  toast('บันทึกเมนู "' + name + '" แล้ว');
}

function delMenu() {
  if (!confirm('ลบเมนูนี้? ประวัติการขายเดิมจะยังอยู่')) return;
  Store.setMenus(Store.getMenus().filter(m => m.id !== mEditId));
  closeSheet('menuSheet');
  renderAll();
  toast('ลบเมนูแล้ว');
}

function quickSave() {
  const name = $('qName').value.trim();
  const unit = $('qUnit').value.trim() || 'หน่วย';
  const qty = parseFloat($('qQty').value) || 0;
  const price = parseFloat($('qPrice').value) || 0;
  if (!name) { toast('กรุณาใส่ชื่อวัตถุดิบ', true); return; }
  if (qty <= 0) { toast('กรุณาใส่จำนวนที่ซื้อ', true); return; }

  const ings = Store.getIngredients();
  const ing = { id: Store.genId('ing'), name, unit, stock: qty, costPerUnit: price / qty, lowAt: 0 };
  ings.push(ing);
  Store.setIngredients(ings);

  const purchases = Store.getPurchases();
  purchases.push({ id: Store.genId('pur'), ts: Date.now(), ingredientId: ing.id, ingredientName: name, qty, totalPrice: price });
  Store.setPurchases(purchases);

  recipe.push({ ingredientId: ing.id, qty: 0 });
  closeSheet('quickIng');
  renderRecipeRows(); updatePreview();
  toast('เพิ่ม "' + name + '" เข้าสูตรแล้ว — กรอกจำนวนที่ใช้');
}

/* ==================================================
   ส่วนวัตถุดิบ
   ================================================== */
let iEditId = null;
let buyingId = null;

function renderIngs() {
  const ings = Store.getIngredients().filter(i => match(i.name));
  const box = $('ingList');

  if (!ings.length) {
    box.innerHTML = q
      ? `<div class="empty"><div class="ic">🔍</div><p>ไม่พบวัตถุดิบ "${escapeHtml(q)}"</p></div>`
      : `<div class="empty"><div class="ic">📦</div>
         <p class="bold" style="color:var(--black)">ยังไม่มีวัตถุดิบ</p>
         <p class="mt-8">กดปุ่ม + มุมขวาบน เพื่อเพิ่มวัตถุดิบตัวแรก<br>เช่น "ผงชาไทย ซื้อ 500g ราคา 250 บาท"</p></div>`;
    return;
  }

  box.innerHTML = `<div class="list">` + ings.map(i => {
    const stock = Number(i.stock) || 0;
    const lowAt = Number(i.lowAt) || 0;
    let badge = '';
    if (stock <= 0) badge = `<span class="badge low">หมด/ติดลบ</span>`;
    else if (lowAt && stock <= lowAt) badge = `<span class="badge warn">ใกล้หมด</span>`;
    return `
    <div class="list-item" data-id="${i.id}">
      <div style="flex:1; min-width:0" class="item-main">
        <div class="title">${escapeHtml(i.name)} ${badge}</div>
        <div class="meta">คงเหลือ ${num(stock)} ${escapeHtml(i.unit)} · ต้นทุน ${baht(i.costPerUnit)} ฿/${escapeHtml(i.unit)}</div>
      </div>
      <button class="btn btn-secondary btn-sm buy-btn" data-id="${i.id}">+ ซื้อเพิ่ม</button>
    </div>`;
  }).join('') + `</div>`;

  box.querySelectorAll('.buy-btn').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    openBuy(b.dataset.id);
  }));
  box.querySelectorAll('.item-main').forEach(el => el.addEventListener('click', () => {
    openIngEdit(el.parentElement.dataset.id);
  }));
}

function openIngAdd() {
  iEditId = null;
  $('ingSheetTitle').textContent = 'เพิ่มวัตถุดิบ';
  $('fName').value = ''; $('fUnit').value = ''; $('fQty').value = ''; $('fPrice').value = ''; $('fLow').value = '';
  $('buyBlock').style.display = '';
  $('editBlock').style.display = 'none';
  $('btnDelIng').style.display = 'none';
  updateCpuPreview();
  openSheet('ingSheet');
}

function openIngEdit(id) {
  const ing = Store.getIngredients().find(i => i.id === id);
  if (!ing) return;
  iEditId = id;
  $('ingSheetTitle').textContent = 'แก้ไขวัตถุดิบ';
  $('fName').value = ing.name; $('fUnit').value = ing.unit;
  $('fCpu').value = ing.costPerUnit; $('fStock').value = ing.stock; $('fLow').value = ing.lowAt || '';
  $('buyBlock').style.display = 'none';
  $('editBlock').style.display = '';
  $('btnDelIng').style.display = '';
  openSheet('ingSheet');
}

function updateCpuPreview() {
  const qn = parseFloat($('fQty').value), p = parseFloat($('fPrice').value);
  const ok = qn > 0 && p >= 0;
  $('costPreview').style.display = ok ? '' : 'none';
  if (ok) $('cpuText').textContent = baht(p / qn) + ' ฿/' + ($('fUnit').value || 'หน่วย');
}

function saveIng() {
  const name = $('fName').value.trim();
  const unit = $('fUnit').value.trim() || 'หน่วย';
  if (!name) { toast('กรุณาใส่ชื่อวัตถุดิบ', true); return; }

  const ings = Store.getIngredients();

  if (iEditId) {
    const ing = ings.find(i => i.id === iEditId);
    ing.name = name; ing.unit = unit;
    ing.costPerUnit = parseFloat($('fCpu').value) || 0;
    ing.stock = parseFloat($('fStock').value) || 0;
    ing.lowAt = parseFloat($('fLow').value) || 0;
    Store.setIngredients(ings);
    toast('บันทึกแล้ว');
  } else {
    const qty = parseFloat($('fQty').value) || 0;
    const price = parseFloat($('fPrice').value) || 0;
    if (qty <= 0) { toast('กรุณาใส่จำนวนที่ซื้อ', true); return; }
    const ing = {
      id: Store.genId('ing'),
      name, unit,
      stock: qty,
      costPerUnit: price / qty,
      lowAt: parseFloat($('fLow').value) || 0,
    };
    ings.push(ing);
    Store.setIngredients(ings);
    const purchases = Store.getPurchases();
    purchases.push({ id: Store.genId('pur'), ts: Date.now(), ingredientId: ing.id, ingredientName: name, qty, totalPrice: price });
    Store.setPurchases(purchases);
    toast('เพิ่ม "' + name + '" แล้ว');
  }
  closeSheet('ingSheet');
  renderAll();
}

function delIng() {
  const ings = Store.getIngredients();
  const ing = ings.find(i => i.id === iEditId);
  const usedBy = Store.getMenus().filter(m => (m.recipe || []).some(r => r.ingredientId === iEditId));
  let msg = 'ลบ "' + ing.name + '" ?';
  if (usedBy.length) msg += '\n\nวัตถุดิบนี้ถูกใช้ในสูตร: ' + usedBy.map(m => m.name).join(', ') + '\nสูตรเหล่านั้นจะคำนวณต้นทุนไม่ครบ';
  if (!confirm(msg)) return;
  Store.setIngredients(ings.filter(i => i.id !== iEditId));
  closeSheet('ingSheet');
  renderAll();
  toast('ลบแล้ว');
}

function openBuy(id) {
  const ing = Store.getIngredients().find(i => i.id === id);
  if (!ing) return;
  buyingId = id;
  $('buyTitle').textContent = 'ซื้อเพิ่ม · ' + ing.name;
  $('buyUnit').textContent = '(' + ing.unit + ')';
  $('bQty').value = ''; $('bPrice').value = ''; $('bCpu').textContent = '—';
  openSheet('buySheet');
}

function updateBuyCpu() {
  const qn = parseFloat($('bQty').value), p = parseFloat($('bPrice').value);
  $('bCpu').textContent = (qn > 0 && p >= 0) ? baht(p / qn) + ' ฿/หน่วย' : '—';
}

function saveBuy() {
  const qn = parseFloat($('bQty').value) || 0;
  const p = parseFloat($('bPrice').value) || 0;
  if (qn <= 0) { toast('กรุณาใส่จำนวนที่ซื้อ', true); return; }

  const ings = Store.getIngredients();
  const ing = ings.find(i => i.id === buyingId);
  ing.stock = (Number(ing.stock) || 0) + qn;
  ing.costPerUnit = p / qn;
  Store.setIngredients(ings);

  const purchases = Store.getPurchases();
  purchases.push({ id: Store.genId('pur'), ts: Date.now(), ingredientId: ing.id, ingredientName: ing.name, qty: qn, totalPrice: p });
  Store.setPurchases(purchases);

  closeSheet('buySheet');
  renderAll();
  toast('บันทึกการซื้อแล้ว');
}

/* ========== bind ========== */
document.querySelectorAll('#tabSeg button').forEach(b =>
  b.addEventListener('click', () => switchTab(b.dataset.tab)));
$('searchInput').addEventListener('input', e => { q = e.target.value.trim(); renderAll(); });
$('btnAdd').addEventListener('click', () => tab === 'menu' ? openMenuAdd() : openIngAdd());

// เมนู
$('btnSaveMenu').addEventListener('click', saveMenu);
$('btnDelMenu').addEventListener('click', delMenu);
$('btnCancelMenu').addEventListener('click', () => closeSheet('menuSheet'));
$('menuSheetBackdrop').addEventListener('click', () => closeSheet('menuSheet'));
$('btnAddRow').addEventListener('click', () => {
  if (!Store.getIngredients().length) { toast('ยังไม่มีวัตถุดิบ — กด "+ สร้างวัตถุดิบใหม่"', true); return; }
  recipe.push({ ingredientId: '', qty: 0 });
  renderRecipeRows();
});
$('btnNewIng').addEventListener('click', () => {
  ['qName', 'qUnit', 'qQty', 'qPrice'].forEach(id => $(id).value = '');
  openSheet('quickIng');
});
$('btnQuickSave').addEventListener('click', quickSave);
$('btnQuickCancel').addEventListener('click', () => closeSheet('quickIng'));
$('quickIngBackdrop').addEventListener('click', () => closeSheet('quickIng'));
document.querySelectorAll('#modeSeg button').forEach(b =>
  b.addEventListener('click', () => setMode(b.dataset.mode)));
['mPrice', 'mManualCost'].forEach(id => $(id).addEventListener('input', updatePreview));

// วัตถุดิบ
$('btnSaveIng').addEventListener('click', saveIng);
$('btnDelIng').addEventListener('click', delIng);
$('btnCancelIng').addEventListener('click', () => closeSheet('ingSheet'));
$('ingSheetBackdrop').addEventListener('click', () => closeSheet('ingSheet'));
$('btnBuySave').addEventListener('click', saveBuy);
$('btnBuyCancel').addEventListener('click', () => closeSheet('buySheet'));
$('buySheetBackdrop').addEventListener('click', () => closeSheet('buySheet'));
['fQty', 'fPrice', 'fUnit'].forEach(id => $(id).addEventListener('input', updateCpuPreview));
['bQty', 'bPrice'].forEach(id => $(id).addEventListener('input', updateBuyCpu));

renderAll();
