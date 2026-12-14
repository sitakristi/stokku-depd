// ==========================================================================
// StokKu — Application Logic
// ==========================================================================

let state = loadState();
let currentPage = 'dashboard';
let toastTimer = null;

const authSection = document.getElementById('authSection');
const appShell = document.getElementById('appShell');
const loginCard = document.getElementById('loginCard');
const registerCard = document.getElementById('registerCard');
const mainContainer = document.getElementById('mainContainer');
const modalRoot = document.getElementById('modalRoot');

function showToast(title, subtitle = '') {
  const box = document.getElementById('toastBox');
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastSub').textContent = subtitle;
  box.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.add('hidden'), 4000);
}

function formatTodayIndo() {
  const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const d = new Date();
  return `${hari[d.getDay()]}, ${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
}
let selectedOrderChannel = 'WhatsApp';
let orderDraftItems = [];
// ---------- SPRINT 1: AUTENTIKASI MULTI-AKUN & NAVIGASI (US001 & Revisi UT R4) ----------
function initAuthEvents() {
  document.getElementById('goRegisterBtn').addEventListener('click', () => {
    loginCard.classList.add('hidden');
    registerCard.classList.remove('hidden');
  });

  document.getElementById('goLoginBtn').addEventListener('click', () => {
    registerCard.classList.add('hidden');
    loginCard.classList.remove('hidden');
  });

  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const pass = document.getElementById('loginPassword').value;
    const errEl = document.getElementById('loginError');

    const found = state.registeredUsers.find(u => u.email.toLowerCase() === email && u.password === pass);
    if (!found) {
      errEl.textContent = 'Email atau kata sandi tidak cocok. Coba akun demo: rina@email.com / password123.';
      errEl.classList.remove('hidden');
      return;
    }
    errEl.classList.add('hidden');
    orderDraftItems = [];
    attachUserAccountToState(state, found);
    enterApp();
  });

  document.getElementById('registerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const store = document.getElementById('regStore').value.trim();
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const pass = document.getElementById('regPassword').value;
    const errEl = document.getElementById('registerError');

    if (pass.length < 8) {
      errEl.textContent = 'Kata sandi harus minimal 8 karakter.';
      errEl.classList.remove('hidden');
      return;
    }
    if (state.registeredUsers.some(u => u.email.toLowerCase() === email)) {
      errEl.textContent = 'Email ini sudah terdaftar. Silakan masuk.';
      errEl.classList.remove('hidden');
      return;
    }
    errEl.classList.add('hidden');
    const newUser = { name, store, email, password: pass, isDemo: false };
    state.registeredUsers.push(newUser);
    orderDraftItems = [];
    attachUserAccountToState(state, newUser);
    document.getElementById('registerForm').reset();
    enterApp();
    showToast('Akun berhasil dibuat.', `Toko ${store} siap digunakan. Mulai dengan menambah produk.`);
  });

  const handleLogout = () => {
    state.user = null;
    orderDraftItems = [];
    saveState(state);
    modalRoot.innerHTML = '';
    appShell.classList.add('hidden');
    authSection.classList.remove('hidden');
    registerCard.classList.add('hidden');
    loginCard.classList.remove('hidden');
  };

  document.getElementById('logoutBtn').addEventListener('click', handleLogout);

  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    const isDemo = state.user && state.user.isDemo;
    const msg = isDemo
      ? 'Reset seluruh data akun contoh kembali ke katalog awal Toko PlayWithJesus?'
      : `Reset seluruh produk dan transaksi milik toko "${state.user ? state.user.store : ''}" menjadi kosong kembali?`;
    if (confirm(msg)) {
      state = resetDemoState(state);
      orderDraftItems = [];
      renderCurrentPage();
      showToast('Data berhasil direset.', isDemo ? 'Katalog Toko PlayWithJesus dikembalikan.' : 'Data toko dikembalikan ke kondisi kosong.');
    }
  });
}

function enterApp() {
  authSection.classList.add('hidden');
  appShell.classList.remove('hidden');
  document.getElementById('sidebarUserName').textContent = state.user.name;
  document.getElementById('sidebarStoreName').textContent = state.user.store;
  document.getElementById('sidebarDemoTag').textContent = state.user.isDemo ? '(contoh)' : 'Akun aktif';
  currentPage = 'produk';
  updateNavActive();
  renderCurrentPage();
  if (!state.alertDismissedThisSession) {
    maybeShowStockAlertModal();
  }
}

function navigateTo(page) {
  currentPage = page;
  updateNavActive();
  renderCurrentPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateNavActive() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === currentPage);
  });
}

function initNavEvents() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });
}
function renderPlaceholder(title, desc, sprintInfo) {
  mainContainer.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">${title}</h1>
      <span class="page-date">${formatTodayIndo()}</span>
    </div>
    <div class="sprint-placeholder">
      <h3>${title} — Dijadwalkan pada ${sprintInfo}</h3>
      <p>${desc}</p>
    </div>
  `;
}

function renderCurrentPage() {
  if (currentPage === 'dashboard') {
    renderPlaceholder('Dashboard', 'Halaman Dashboard ringkasan (US005 — Revisi R1 & R2) akan dibangun pada Sprint 2.', 'Sprint 2');
  } else if (currentPage === 'produk') {
    renderProdukPage();
  } else if (currentPage === 'pesanan') {
    renderPesananPage();
  } else if (currentPage === 'stok') {
    renderPlaceholder('Stok Masuk / Keluar', 'Modul Mutasi & Penyesuaian Stok (US006) akan dibangun pada Sprint 2.', 'Sprint 2');
  } else if (currentPage === 'laporan') {
    renderPlaceholder('Laporan Penjualan', 'Modul Laporan Penjualan harian & Unduh CSV (US007) akan dibangun pada Sprint 2.', 'Sprint 2');
  }
}
// ---------- SPRINT 1: DAFTAR PRODUK & MODAL CRUD (US002 & Revisi UT R3) ----------
function renderProdukPage(searchQuery = '') {
  const hasProducts = state.products.length > 0;
  const filtered = state.products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const emptyMsg = hasProducts
    ? 'Produk tidak ditemukan.'
    : 'Belum ada produk di toko ini. Klik "+ Tambah Produk" untuk mulai mengisi katalog.';

  const rowsHtml = filtered.map(p => {
    const st = getStockStatus(p);
    const stkClass = p.stock <= 0 ? 'stock-num stock-zero' : (p.stock <= p.min ? 'stock-num stock-low' : 'stock-num');
    return `
      <tr data-product-id="${p.id}">
        <td>
          <div class="prod-cell">
            <span class="avatar-badge" style="background:${p.color}">${p.badge}</span>
            <span>${p.name}</span>
          </div>
        </td>
        <td style="color:var(--text-muted)">${p.code}</td>
        <td>${formatRupiah(p.price)}</td>
        <td class="${stkClass}">${p.stock}</td>
        <td style="color:var(--text-muted)">${p.min}</td>
        <td><span class="chip ${st.chipClass}">${st.label}</span></td>
      </tr>
    `;
  }).join('');

  const mobileCardsHtml = filtered.map(p => {
    const st = getStockStatus(p);
    return `
      <div class="mobile-prod-card" data-product-id="${p.id}">
        <div class="mobile-prod-left">
          <span class="avatar-badge" style="background:${p.color}">${p.badge}</span>
          <div>
            <div class="mobile-prod-name">${p.name}</div>
            <div class="mobile-prod-meta">${p.code} • ${formatRupiah(p.price)} • Min* ${p.min}</div>
          </div>
        </div>
        <div class="mobile-prod-right">
          <div class="mobile-prod-stock">${p.stock}</div>
          <span class="chip ${st.chipClass}">${st.label}</span>
        </div>
      </div>
    `;
  }).join('');

  mainContainer.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Daftar Produk</h1>
      <button type="button" class="btn btn-primary" id="openAddProductBtn">+ Tambah Produk</button>
    </div>

    <div class="search-bar">
      <input type="text" id="productSearchInput" class="form-control" placeholder="Cari produk..." value="${searchQuery}" />
    </div>

    <div class="table-card">
      <table class="product-table">
        <thead>
          <tr>
            <th>Produk</th>
            <th>Kode</th>
            <th>Harga</th>
            <th>Stok</th>
            <th>Min*</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:28px;">${emptyMsg}</td></tr>`}
        </tbody>
      </table>
    </div>

    <div class="mobile-product-list">
      ${mobileCardsHtml || `<div class="card" style="text-align:center;color:var(--text-muted);">${emptyMsg}</div>`}
    </div>

    <div class="min-note-box">
      *Min = batas stok minimum. Peringatan restock muncul saat stok sama dengan atau di bawah angka ini.
    </div>
    <p class="table-subhint">Klik baris untuk mengubah, menghapus, atau mengatur batas minimum.</p>
  `;

  document.getElementById('openAddProductBtn').addEventListener('click', () => openProductModal(null));

  const searchInput = document.getElementById('productSearchInput');
  searchInput.addEventListener('input', (e) => {
    const pos = e.target.selectionStart;
    renderProdukPage(e.target.value);
    const nextInput = document.getElementById('productSearchInput');
    nextInput.focus();
    nextInput.setSelectionRange(pos, pos);
  });

  document.querySelectorAll('[data-product-id]').forEach(el => {
    el.addEventListener('click', () => {
      const pid = Number(el.dataset.productId);
      const prod = state.products.find(x => x.id === pid);
      if (prod) openProductModal(prod);
    });
  });
}

function openProductModal(product) {
  const isEdit = Boolean(product);
  const autoCode = isEdit ? product.code : generateNextSKU(state.products);

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box">
        <div class="modal-header">
          <h3>${isEdit ? 'Ubah Produk' : 'Tambah Produk'}</h3>
          <button type="button" class="modal-close" id="closeProdModal">&times;</button>
        </div>
        <form id="productModalForm">
          <div class="form-group">
            <label>Kode produk</label>
            <input type="text" id="pmCode" class="form-control" value="${autoCode}" readonly />
            <div class="form-hint">${isEdit ? 'Kode produk unik' : 'Terisi otomatis'}</div>
          </div>
          <div class="form-group">
            <label for="pmName">Nama produk</label>
            <input type="text" id="pmName" class="form-control" value="${isEdit ? product.name : ''}" placeholder="Contoh: Set Bintang" required />
          </div>
          <div class="form-row-2">
            <div class="form-group">
              <label for="pmPrice">Harga jual (Rp)</label>
              <input type="number" id="pmPrice" class="form-control" min="0" step="500" value="${isEdit ? product.price : ''}" placeholder="20000" required />
            </div>
            <div class="form-group">
              <label for="pmStock">${isEdit ? 'Stok saat ini' : 'Stok awal'}</label>
              <input type="number" id="pmStock" class="form-control" min="0" value="${isEdit ? product.stock : ''}" placeholder="30" required />
            </div>
          </div>
          <div class="form-group">
            <label for="pmMin">Batas stok minimum</label>
            <input type="number" id="pmMin" class="form-control" min="0" value="${isEdit ? product.min : 5}" required />
            <div class="form-hint">Peringatan restock muncul saat stok sama dengan atau di bawah angka ini. Bawaan: 5.</div>
          </div>
          <div class="modal-actions" style="justify-content: ${isEdit ? 'space-between' : 'flex-end'}">
            ${isEdit ? '<button type="button" class="btn btn-danger-outline" id="deleteProdBtn">HAPUS</button>' : ''}
            <div style="display:flex;gap:10px;">
              <button type="button" class="btn btn-outline" id="cancelProdBtn">BATAL</button>
              <button type="submit" class="btn btn-primary">SIMPAN</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `;

  const close = () => { modalRoot.innerHTML = ''; };
  document.getElementById('closeProdModal').addEventListener('click', close);
  document.getElementById('cancelProdBtn').addEventListener('click', close);

  if (isEdit) {
    document.getElementById('deleteProdBtn').addEventListener('click', () => {
      if (confirm(`Hapus produk "${product.name}" dari daftar?`)) {
        state.products = state.products.filter(p => p.id !== product.id);
        saveState(state);
        close();
        renderProdukPage();
        showToast('Produk dihapus.', `${product.name} telah dihapus dari katalog.`);
      }
    });
  }

  document.getElementById('productModalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('pmName').value.trim();
    const price = Math.max(0, Number(document.getElementById('pmPrice').value));
    const stock = Math.max(0, Number(document.getElementById('pmStock').value));
    const min = Math.max(0, Number(document.getElementById('pmMin').value));

    if (isEdit) {
      product.name = name;
      product.price = price;
      product.stock = stock;
      product.min = min;
      product.badge = makeBadgeInitials(name);
      showToast('Produk diperbarui.', `${name} berhasil disimpan.`);
    } else {
      const nextId = state.products.reduce((m, p) => Math.max(m, p.id), 0) + 1;
      const color = BADGE_COLORS[(nextId - 1) % BADGE_COLORS.length];
      const badge = makeBadgeInitials(name);
      state.products.push({ id: nextId, code: autoCode, badge, color, name, price, stock, min, sold7d: 0 });
      state.stockHistory.unshift({ id: Date.now(), productId: nextId, badge, color, name, note: 'Stok awal', delta: stock });
      showToast('Produk ditambahkan.', `${name} (${autoCode}) masuk ke Daftar Produk.`);
    }
    saveState(state);
    close();
    renderProdukPage();
  });
}
// ---------- SPRINT 1: PERINGATAN STOK (US004) & CATAT PESANAN (US003) ----------
function maybeShowStockAlertModal() {
  const critical = state.products
    .filter(p => p.stock <= p.min)
    .sort((a, b) => a.stock - b.stock);

  if (critical.length === 0) return;

  const first = critical[0];
  const st = getStockStatus(first);
  const others = critical.slice(1);
  const otherText = others.length > 0
    ? `+${others.length} produk lain menipis: ${others.map(o => `${o.name} (sisa ${o.stock})`).join(', ')}`
    : 'Segera lakukan restok agar pesanan pembeli tidak tertunda.';

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box">
        <div class="modal-header">
          <h3><span class="alert-badge-icon">!</span> Peringatan stok</h3>
          <button type="button" class="modal-close" id="closeAlertModal">&times;</button>
        </div>
        <p style="color:var(--text-muted);font-size:13px;">
          Ada produk yang perlu restock sebelum pembeli menanyakannya.
        </p>
        <div class="alert-critical-card">
          <div>
            <div style="font-weight:700;color:var(--navy);font-size:14px;">${first.name}</div>
            <div style="font-size:12px;color:var(--text-muted);">Batas minimum ${first.min}</div>
          </div>
          <span class="chip ${st.chipClass}">${st.short}</span>
        </div>
        <div class="alert-other-text">${otherText}</div>
        <div class="modal-actions">
          <button type="button" class="btn btn-outline" id="ignoreAlertBtn">ABAIKAN</button>
          <button type="button" class="btn btn-primary" id="restockAlertBtn">RESTOK</button>
        </div>
      </div>
    </div>
  `;

  const dismiss = () => {
    state.alertDismissedThisSession = true;
    saveState(state);
    modalRoot.innerHTML = '';
  };

  document.getElementById('closeAlertModal').addEventListener('click', dismiss);
  document.getElementById('ignoreAlertBtn').addEventListener('click', dismiss);
  document.getElementById('restockAlertBtn').addEventListener('click', () => {
    state.alertDismissedThisSession = true;
    saveState(state);
    modalRoot.innerHTML = '';
    navigateTo('produk');
  });
}

function renderPesananPage() {
  if (state.products.length === 0) {
    mainContainer.innerHTML = `
      <div class="page-header">
        <h1 class="page-title">Catat Pesanan</h1>
        <span class="page-date">${formatTodayIndo()}</span>
      </div>
      <div class="card" style="text-align:center;padding:36px 24px;">
        <p style="color:var(--text-muted);margin-bottom:14px;">
          Belum ada produk di toko ini. Tambahkan produk terlebih dahulu sebelum mencatat pesanan.
        </p>
        <button type="button" class="btn btn-primary" id="emptyOrderGoProdukBtn">+ Ke Daftar Produk</button>
      </div>
    `;
    document.getElementById('emptyOrderGoProdukBtn').addEventListener('click', () => navigateTo('produk'));
    return;
  }

  if (orderDraftItems.length === 0) {
    const defaultProd = state.products.find(p => p.stock > 0) || state.products[0];
    orderDraftItems = [{ productId: defaultProd.id, qty: 1 }];
  }

  const channels = ['WhatsApp', 'Instagram', 'Shopee', 'Lainnya'];
  const channelHtml = channels.map(ch => `
    <button type="button" class="channel-chip ${selectedOrderChannel === ch ? 'active' : ''}" data-channel="${ch}">${ch}</button>
  `).join('');

  let hasAnyError = false;
  let totalItems = 0;

  const draftHtml = orderDraftItems.map((row, idx) => {
    const prod = state.products.find(p => p.id === row.productId) || state.products[0];
    row.productId = prod.id;
    const isOver = row.qty > prod.stock;
    if (isOver || row.qty <= 0) hasAnyError = true;
    totalItems += Number(row.qty || 0);

    const options = state.products.map(p =>
      `<option value="${p.id}" ${p.id === prod.id ? 'selected' : ''}>${p.name} (stok ${p.stock})</option>`
    ).join('');

    return `
      <div>
        <div class="order-item-row ${isOver ? 'has-error' : ''}">
          <div class="order-item-left">
            <span class="avatar-badge" style="background:${prod.color}">${prod.badge}</span>
            <div style="flex:1;min-width:0;">
              <select class="order-item-select" data-row-idx="${idx}">${options}</select>
              <div class="order-item-stock">stok ${prod.stock}</div>
            </div>
          </div>
          <div class="qty-stepper">
            <button type="button" class="qty-btn" data-qty-minus="${idx}">−</button>
            <input type="number" class="qty-input" min="1" value="${row.qty}" data-qty-input="${idx}" />
            <button type="button" class="qty-btn" data-qty-plus="${idx}">+</button>
          </div>
          ${orderDraftItems.length > 1 ? `<button type="button" class="btn-remove-row" data-remove-idx="${idx}" title="Hapus item">&times;</button>` : ''}
        </div>
        ${isOver ? `<div class="form-error">Stok ${prod.name} hanya ${prod.stock}. Kurangi jumlah.</div>` : ''}
      </div>
    `;
  }).join('');

  const todayOrdersHtml = state.ordersToday.map(ord => `
    <div class="order-summary-row ${ord.isNew ? 'highlight-new' : ''}">
      <div class="order-summary-left">
        <span class="chip ${ord.channel === 'WA' ? 'chip-navy' : 'chip-gold'}">${ord.channel}</span>
        <div>
          <div class="order-customer">#${ord.id} ${ord.customer}</div>
          <div class="order-desc">${ord.items.map(i => `${i.name} (${i.qty})`).join(', ')}</div>
        </div>
      </div>
      <span style="font-weight:700;font-size:12.5px;white-space:nowrap;">${ord.totalItems} item</span>
    </div>
  `).join('');

  const savedCustomer = document.getElementById('orderCustomerInput') ? document.getElementById('orderCustomerInput').value : '';

  mainContainer.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Catat Pesanan</h1>
      <span class="page-date">${formatTodayIndo()}</span>
    </div>

    <div class="two-col-grid">
      <div class="card">
        <form id="orderForm">
          <div class="form-group">
            <label>Kanal pesanan</label>
            <div class="channel-chips">${channelHtml}</div>
          </div>
          <div class="form-group">
            <label for="orderCustomerInput">Pelanggan</label>
            <input type="text" id="orderCustomerInput" class="form-control" placeholder="Nama pelanggan (contoh: Ibu Sari)" value="${savedCustomer}" required />
          </div>
          <div class="form-group">
            <label>Item</label>
            <div class="order-items-list">${draftHtml}</div>
            <button type="button" class="btn-add-item" id="addOrderItemBtn">+ Tambah item</button>
          </div>
          <div class="order-total-bar">
            <span>Total item</span>
            <span>${totalItems}</span>
          </div>
          <button type="submit" class="btn btn-primary btn-full" ${hasAnyError || totalItems <= 0 ? 'disabled' : ''}>
            SIMPAN &amp; KURANGI STOK
          </button>
        </form>
      </div>

      <div class="card">
        <div class="card-title">Pesanan hari ini</div>
        <div class="order-history-list">
          ${todayOrdersHtml || '<p style="color:var(--text-muted);font-size:13px;">Belum ada pesanan hari ini.</p>'}
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll('.channel-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedOrderChannel = btn.dataset.channel;
      renderPesananPage();
    });
  });

  document.querySelectorAll('.order-item-select').forEach(sel => {
    sel.addEventListener('change', (e) => {
      orderDraftItems[Number(e.target.dataset.rowIdx)].productId = Number(e.target.value);
      renderPesananPage();
    });
  });

  document.querySelectorAll('[data-qty-minus]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.qtyMinus);
      if (orderDraftItems[idx].qty > 1) {
        orderDraftItems[idx].qty -= 1;
        renderPesananPage();
      }
    });
  });

  document.querySelectorAll('[data-qty-plus]').forEach(btn => {
    btn.addEventListener('click', () => {
      orderDraftItems[Number(btn.dataset.qtyPlus)].qty += 1;
      renderPesananPage();
    });
  });

  document.querySelectorAll('[data-qty-input]').forEach(inp => {
    inp.addEventListener('change', (e) => {
      orderDraftItems[Number(e.target.dataset.qtyInput)].qty = Math.max(1, Number(e.target.value || 1));
      renderPesananPage();
    });
  });

  document.querySelectorAll('[data-remove-idx]').forEach(btn => {
    btn.addEventListener('click', () => {
      orderDraftItems.splice(Number(btn.dataset.removeIdx), 1);
      renderPesananPage();
    });
  });

  document.getElementById('addOrderItemBtn').addEventListener('click', () => {
    const nextProd = state.products.find(p => !orderDraftItems.some(d => d.productId === p.id)) || state.products[0];
    orderDraftItems.push({ productId: nextProd.id, qty: 1 });
    renderPesananPage();
  });

  document.getElementById('orderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const customer = document.getElementById('orderCustomerInput').value.trim();
    if (!customer) return;

    const grouped = {};
    for (const row of orderDraftItems) {
      grouped[row.productId] = (grouped[row.productId] || 0) + row.qty;
    }
    for (const [pidStr, reqQty] of Object.entries(grouped)) {
      const prod = state.products.find(p => p.id === Number(pidStr));
      if (!prod || reqQty > prod.stock) {
        showToast('Stok tidak mencukupi.', `Stok ${prod ? prod.name : ''} hanya ${prod ? prod.stock : 0}.`);
        return;
      }
    }

    const orderNumStr = String(state.nextOrderNum).padStart(3, '0');
    state.nextOrderNum += 1;

    const chMap = { WhatsApp: 'WA', Instagram: 'IG', Shopee: 'SP', Lainnya: 'LN' };
    const orderItemsSaved = [];
    const changesText = [];
    let totalOrderQty = 0;
    let totalOrderRev = 0;

    for (const [pidStr, reqQty] of Object.entries(grouped)) {
      const prod = state.products.find(p => p.id === Number(pidStr));
      const before = prod.stock;
      prod.stock = Math.max(0, before - reqQty);
      prod.sold7d = (prod.sold7d || 0) + reqQty;
      if (prod.stock === 0) prod.wasOutOfStock = true;
      changesText.push(`${prod.name} ${before} → ${prod.stock}`);

      orderItemsSaved.push({ productId: prod.id, name: prod.name, qty: reqQty, price: prod.price });
      totalOrderQty += reqQty;
      totalOrderRev += reqQty * prod.price;

      state.stockHistory.unshift({
        id: Date.now() + prod.id,
        productId: prod.id,
        badge: prod.badge,
        color: prod.color,
        name: prod.name,
        note: `Pesanan #${orderNumStr}`,
        delta: -reqQty
      });
    }

    const todayIdx = (new Date().getDay() + 6) % 7;
    state.dailySales7d[todayIdx].sold += totalOrderQty;
    state.dailySales7d[todayIdx].revenue += totalOrderRev;

    state.ordersToday.forEach(o => o.isNew = false);
    state.ordersToday.unshift({
      id: orderNumStr,
      channel: chMap[selectedOrderChannel] || 'WA',
      channelFull: selectedOrderChannel,
      customer,
      items: orderItemsSaved,
      totalItems: totalOrderQty,
      totalPrice: totalOrderRev,
      isNew: true
    });

    saveState(state);
    orderDraftItems = [];
    document.getElementById('orderCustomerInput').value = '';
    renderPesananPage();
    showToast(`Pesanan #${orderNumStr} tersimpan.`, changesText.join(', ') + '.');
  });
}
// ---------- INITIALIZATION ----------
document.addEventListener('DOMContentLoaded', () => {
  initAuthEvents();
  initNavEvents();
  if (state.user) {
    enterApp();
  }
});
