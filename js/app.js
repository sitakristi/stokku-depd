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
let productStockFilter = 'all';
let orderDraftItems = [];
let selectedStockProductId = null;
let selectedStockMode = 'MASUK';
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
    selectedStockProductId = null;
    selectedStockMode = 'MASUK';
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
    selectedStockProductId = null;
    selectedStockMode = 'MASUK';
    attachUserAccountToState(state, newUser);
    document.getElementById('registerForm').reset();
    enterApp();
    showToast('Akun berhasil dibuat.', `Toko ${store} siap digunakan. Mulai dengan menambah produk.`);
  });

  const handleLogout = () => {
    state.user = null;
    orderDraftItems = [];
    selectedStockProductId = null;
    selectedStockMode = 'MASUK';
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
    selectedStockProductId = null;
    selectedStockMode = 'MASUK';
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
  currentPage = 'dashboard';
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
    btn.addEventListener('click', () => {
      if (btn.dataset.page === 'produk') productStockFilter = 'all';
      navigateTo(btn.dataset.page);
    });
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
    renderDashboardPage();
  } else if (currentPage === 'produk') {
    renderProdukPage();
  } else if (currentPage === 'pesanan') {
    renderPesananPage();
  } else if (currentPage === 'stok') {
    renderStokPage();
  } else if (currentPage === 'laporan') {
    renderPlaceholder('Laporan Penjualan', 'Modul Laporan Penjualan harian & Unduh CSV (US007) akan dibangun pada Sprint 2.', 'Sprint 2');
  }
}
// ---------- SPRINT 1: DAFTAR PRODUK & MODAL CRUD (US002 & Revisi UT R3) ----------
function renderProdukPage(searchQuery = '') {
  const hasProducts = state.products.length > 0;
  const filtered = state.products.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = productStockFilter === 'restock' ? p.stock <= p.min : true;
    return matchesSearch && matchesFilter;
  });

  const emptyMsg = !hasProducts
    ? 'Belum ada produk di toko ini. Klik "+ Tambah Produk" untuk mulai mengisi katalog.'
    : (productStockFilter === 'restock' && !searchQuery
        ? 'Tidak ada produk yang perlu restock saat ini. Semua stok dalam kondisi aman.'
        : 'Produk tidak ditemukan.');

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

  const filterPillHtml = productStockFilter === 'restock'
    ? `<div class="filter-pill-bar">
         <span>Filter: Perlu restock (${filtered.length} produk)</span>
         <button type="button" class="filter-clear-btn" id="clearStockFilterBtn">Tampilkan semua</button>
       </div>`
    : '';

  mainContainer.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Daftar Produk</h1>
      <button type="button" class="btn btn-primary" id="openAddProductBtn">+ Tambah Produk</button>
    </div>

    <div class="products-toolbar">
      <div class="search-bar">
        <input type="text" id="productSearchInput" class="form-control" placeholder="Cari produk..." value="${searchQuery}" />
      </div>
      ${filterPillHtml}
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

  const clearBtn = document.getElementById('clearStockFilterBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      productStockFilter = 'all';
      renderProdukPage(document.getElementById('productSearchInput').value);
    });
  }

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
    selectedStockProductId = first.id;
    selectedStockMode = 'MASUK';
    navigateTo('stok');
  });

  bindOrderRowClicks();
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

  const todayOrdersHtml = state.ordersToday.map(ord => {
    const ost = getOrderStatusMeta(ord);
    return `
      <div class="order-summary-row clickable-order ${ord.isNew ? 'highlight-new' : ''}" data-order-id="${ord.id}" title="Klik untuk detail, revisi, atau ubah status pesanan">
        <div class="order-summary-left">
          <span class="chip ${ord.channel === 'WA' ? 'chip-navy' : 'chip-gold'}">${ord.channel}</span>
          <div style="min-width:0;">
            <div class="order-customer">#${ord.id} ${ord.customer}</div>
            <div class="order-desc">${ord.items.map(i => `${i.name} (${i.qty})`).join(', ')}</div>
          </div>
        </div>
        <div class="order-row-right">
          <span class="chip ${ost.chipClass}">${ost.label}</span>
          <span class="order-item-count">${ord.totalItems} item ›</span>
        </div>
      </div>
    `;
  }).join('');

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
      status: 'processing',
      isNew: true
    });

    saveState(state);
    orderDraftItems = [];
    document.getElementById('orderCustomerInput').value = '';
    renderPesananPage();
    showToast(`Pesanan #${orderNumStr} tersimpan.`, changesText.join(', ') + '.');
  });

  bindOrderRowClicks();
}
// ---------- SPRINT 2: DASHBOARD (US005 — Revisi R1 & R2) & STOK (US006) ----------
function renderDashboardPage() {
  const totalProduk = state.products.length;
  const needRestock = state.products
    .filter(p => p.stock <= p.min)
    .sort((a, b) => a.stock - b.stock);
  const ordersCount = state.ordersToday.length;

  const restockHtml = needRestock.map(p => {
    const st = getStockStatus(p);
    return `
      <div class="restock-item">
        <div class="restock-item-left">
          <span class="avatar-badge" style="background:${p.color}">${p.badge}</span>
          <div>
            <div class="restock-name">${p.name}</div>
            <div class="restock-min">Batas minimum ${p.min}</div>
          </div>
        </div>
        <span class="chip ${st.chipClass}">${st.short}</span>
      </div>
    `;
  }).join('');

  const top3 = [...state.products].sort((a, b) => b.sold7d - a.sold7d).slice(0, 3);
  const maxSold = Math.max(1, ...top3.map(p => p.sold7d));
  const bestHtml = top3.map(p => {
    const pct = Math.round((p.sold7d / maxSold) * 100);
    const st = getStockStatus(p);
    return `
      <div class="bestseller-row">
        <span class="bestseller-name" title="${p.name}">${p.name}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        <span class="bestseller-sold">${p.sold7d}</span>
        <span class="chip ${st.chipClass}">${st.short}</span>
      </div>
    `;
  }).join('');

  const ordersHtml = state.ordersToday.slice(0, 4).map(ord => {
    const ost = getOrderStatusMeta(ord);
    return `
      <div class="order-summary-row clickable-order" data-order-id="${ord.id}" title="Klik untuk detail atau kelola pesanan">
        <div class="order-summary-left">
          <span class="chip ${ord.channel === 'WA' ? 'chip-navy' : 'chip-gold'}">${ord.channel}</span>
          <span class="order-customer">#${ord.id} ${ord.customer}</span>
          <span class="order-desc">${ord.items.map(i => `${i.name} (${i.qty})`).join(', ')}</span>
        </div>
        <div class="order-row-right">
          <span class="chip ${ost.chipClass}">${ost.label}</span>
          <span class="order-item-count">${ord.totalItems} item ›</span>
        </div>
      </div>
    `;
  }).join('');

  const restockEmpty = totalProduk === 0
    ? '<p style="color:var(--text-muted);font-size:13px;">Belum ada produk di toko ini. Tambahkan produk di menu Produk.</p>'
    : '<p style="color:var(--green);font-weight:600;font-size:13px;">Semua stok produk dalam kondisi aman.</p>';

  mainContainer.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Dashboard</h1>
      <span class="page-date">${formatTodayIndo()}</span>
    </div>

    <div class="metrics-grid">
      <div class="metric-card clickable" id="metricTotalCard" title="Lihat semua produk">
        <div class="metric-label">Total produk ›</div>
        <div class="metric-value">${totalProduk}</div>
      </div>
      <div class="metric-card gold-border clickable" id="metricRestockCard" title="Lihat detail produk perlu restock">
        <div class="metric-label">Perlu restock ›</div>
        <div class="metric-value amber">${needRestock.length}</div>
      </div>
      <div class="metric-card gold-border clickable" id="metricOrdersCard" title="Lihat pesanan hari ini">
        <div class="metric-label">Pesanan hari ini ›</div>
        <div class="metric-value">${ordersCount}</div>
      </div>
    </div>

    <div class="dashboard-mid-grid">
      <div class="card">
        <div class="card-title">Perlu restock</div>
        <div class="restock-list">
          ${restockHtml || restockEmpty}
        </div>
        <p style="font-size:11.5px;color:var(--text-muted);margin-bottom:12px;">Diurutkan dari stok paling kritis</p>
        <button type="button" class="btn btn-primary" id="dashGoStockBtn">${totalProduk === 0 ? '+ Tambah produk' : 'Catat stok masuk'}</button>
      </div>

      <div class="card card-gold">
        <div class="card-title">Barang terlaris (7 hari): terjual dan sisa stok</div>
        <div class="bestseller-list">
          ${bestHtml || '<p style="color:var(--text-muted);font-size:13px;">Belum ada data produk terjual.</p>'}
        </div>
      </div>
    </div>

    <div class="card card-gold">
      <div class="card-title">
        <span>Pesanan hari ini</span>
        <button type="button" class="link-gold" id="dashGoOrdersLink">Lihat semua pesanan ›</button>
      </div>
      <div class="order-history-list">
        ${ordersHtml || '<p style="color:var(--text-muted);font-size:13px;">Belum ada pesanan masuk hari ini.</p>'}
      </div>
    </div>
  `;

  document.getElementById('metricTotalCard').addEventListener('click', () => {
    productStockFilter = 'all';
    navigateTo('produk');
  });
  document.getElementById('metricRestockCard').addEventListener('click', () => {
    productStockFilter = 'restock';
    navigateTo('produk');
  });
  document.getElementById('metricOrdersCard').addEventListener('click', () => navigateTo('pesanan'));
  document.getElementById('dashGoOrdersLink').addEventListener('click', () => navigateTo('pesanan'));
  document.getElementById('dashGoStockBtn').addEventListener('click', () => {
    if (totalProduk === 0) {
      productStockFilter = 'all';
      navigateTo('produk');
      return;
    }
    if (needRestock.length > 0) selectedStockProductId = needRestock[0].id;
    selectedStockMode = 'MASUK';
    navigateTo('stok');
  });

  bindOrderRowClicks();
}

function renderStokPage() {
  if (state.products.length === 0) {
    mainContainer.innerHTML = `
      <div class="page-header">
        <h1 class="page-title">Stok Masuk / Keluar</h1>
        <span class="page-date">${formatTodayIndo()}</span>
      </div>
      <div class="card" style="text-align:center;padding:36px 24px;">
        <p style="color:var(--text-muted);margin-bottom:14px;">
          Belum ada produk di toko ini. Tambahkan produk terlebih dahulu sebelum mencatat mutasi stok.
        </p>
        <button type="button" class="btn btn-primary" id="emptyStockGoProdukBtn">+ Ke Daftar Produk</button>
      </div>
    `;
    document.getElementById('emptyStockGoProdukBtn').addEventListener('click', () => navigateTo('produk'));
    return;
  }

  if (!selectedStockProductId || !state.products.some(p => p.id === selectedStockProductId)) {
    const critical = state.products.find(p => p.stock <= p.min);
    selectedStockProductId = critical ? critical.id : state.products[0].id;
  }

  const prod = state.products.find(p => p.id === selectedStockProductId) || state.products[0];
  const prodOptions = state.products.map(p =>
    `<option value="${p.id}" ${p.id === prod.id ? 'selected' : ''}>${p.name} (stok saat ini ${p.stock})</option>`
  ).join('');

  const modes = ['MASUK', 'KELUAR', 'SESUAIKAN'];
  const modeHtml = modes.map(m =>
    `<button type="button" class="mode-btn ${selectedStockMode === m ? 'active' : ''}" data-stock-mode="${m}">${m}</button>`
  ).join('');

  const historyHtml = state.stockHistory.slice(0, 6).map(h => {
    const isPos = h.delta >= 0;
    const sign = isPos ? `+${h.delta}` : `${h.delta}`;
    return `
      <div class="history-row">
        <div class="history-left">
          <span class="avatar-badge" style="background:${h.color}">${h.badge}</span>
          <div>
            <div style="font-weight:700;font-size:13px;color:var(--navy);">${h.name}</div>
            <div class="history-note">${h.note}</div>
          </div>
        </div>
        <span class="chip ${isPos ? 'chip-green' : 'chip-red'}">${sign}</span>
      </div>
    `;
  }).join('');

  const defaultQty = selectedStockMode === 'SESUAIKAN' ? prod.stock : 10;
  const defaultNote = selectedStockMode === 'MASUK' ? 'Restok dari supplier' : (selectedStockMode === 'SESUAIKAN' ? 'Stok opname fisik' : 'Barang rusak / retur');

  mainContainer.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Stok Masuk / Keluar</h1>
      <span class="page-date">${formatTodayIndo()}</span>
    </div>

    <div class="two-col-grid">
      <div class="card">
        <form id="stockForm">
          <div class="form-group">
            <label for="stockProdSelect">Produk</label>
            <select id="stockProdSelect" class="form-control">${prodOptions}</select>
          </div>
          <div class="form-group">
            <label>Jenis pencatatan</label>
            <div class="mode-toggle">${modeHtml}</div>
          </div>
          <div class="form-group">
            <label for="stockQtyInput">${selectedStockMode === 'SESUAIKAN' ? 'Jumlah stok fisik aktual' : 'Jumlah'}</label>
            <input type="number" id="stockQtyInput" class="form-control" min="0" value="${defaultQty}" required />
          </div>
          <div class="form-group">
            <label for="stockNoteInput">Catatan</label>
            <input type="text" id="stockNoteInput" class="form-control" value="${defaultNote}" placeholder="Keterangan mutasi stok..." />
          </div>
          <div class="stock-preview-box" id="stockPreviewBox"></div>
          <button type="submit" class="btn btn-primary btn-full">SIMPAN</button>
        </form>
      </div>

      <div class="card">
        <div class="card-title">Riwayat terbaru</div>
        <div class="history-list">${historyHtml || '<p style="color:var(--text-muted);font-size:13px;">Belum ada riwayat mutasi stok.</p>'}</div>
        <p style="font-size:11.5px;color:var(--text-muted);line-height:1.45;">
          <strong>SESUAIKAN:</strong> samakan stok di aplikasi dengan hitungan fisik; selisihnya tercatat di riwayat.
        </p>
      </div>
    </div>
  `;

  const qtyInput = document.getElementById('stockQtyInput');
  const previewBox = document.getElementById('stockPreviewBox');

  const updatePreview = () => {
    const val = Math.max(0, Number(qtyInput.value || 0));
    let nextStock = prod.stock;
    let formula = '';
    if (selectedStockMode === 'MASUK') {
      nextStock = prod.stock + val;
      formula = `(${prod.stock} + ${val})`;
    } else if (selectedStockMode === 'KELUAR') {
      nextStock = Math.max(0, prod.stock - val);
      formula = `(${prod.stock} − ${val})`;
    } else {
      const diff = val - prod.stock;
      nextStock = val;
      formula = `(selisih ${diff >= 0 ? '+' + diff : diff} dari ${prod.stock})`;
    }
    previewBox.textContent = `Stok baru setelah disimpan: ${nextStock} ${formula}`;
  };

  updatePreview();
  qtyInput.addEventListener('input', updatePreview);

  document.getElementById('stockProdSelect').addEventListener('change', (e) => {
    selectedStockProductId = Number(e.target.value);
    renderStokPage();
  });

  document.querySelectorAll('[data-stock-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedStockMode = btn.dataset.stockMode;
      renderStokPage();
    });
  });

  document.getElementById('stockForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = Math.max(0, Number(qtyInput.value || 0));
    const note = document.getElementById('stockNoteInput').value.trim() || selectedStockMode;

    if (selectedStockMode === 'KELUAR' && val > prod.stock) {
      showToast('Jumlah melebihi stok.', `Stok ${prod.name} saat ini hanya ${prod.stock}.`);
      return;
    }

    const before = prod.stock;
    let delta = 0;
    if (selectedStockMode === 'MASUK') {
      prod.stock = before + val;
      delta = val;
    } else if (selectedStockMode === 'KELUAR') {
      prod.stock = Math.max(0, before - val);
      delta = -val;
    } else {
      prod.stock = val;
      delta = val - before;
    }

    state.stockHistory.unshift({
      id: Date.now(),
      productId: prod.id,
      badge: prod.badge,
      color: prod.color,
      name: prod.name,
      note,
      delta
    });
    saveState(state);
    renderStokPage();
    showToast('Mutasi stok tersimpan.', `${prod.name}: ${before} → ${prod.stock} (${delta >= 0 ? '+' + delta : delta}).`);
  });
}
// ---------- DETAIL, REVISI, STATUS KIRIM & BATALKAN PESANAN ----------
function getOrderStatusMeta(ord) {
  if (ord.status === 'sent') {
    return { key: 'sent', label: '✓ Dikirim', chipClass: 'chip-green' };
  }
  return { key: 'processing', label: '• Diproses', chipClass: 'chip-amber' };
}

function bindOrderRowClicks() {
  document.querySelectorAll('[data-order-id]').forEach(el => {
    el.addEventListener('click', () => {
      openOrderDetailModal(el.dataset.orderId, false);
    });
  });
}

function openOrderDetailModal(orderId, isEditMode = false, editDraft = null) {
  const ord = state.ordersToday.find(o => o.id === orderId);
  if (!ord) return;

  const st = getOrderStatusMeta(ord);
  const channelFull = ord.channelFull || (ord.channel === 'IG' ? 'Instagram' : (ord.channel === 'SP' ? 'Shopee' : (ord.channel === 'LN' ? 'Lainnya' : 'WhatsApp')));

  if (!isEditMode) {
    const itemsHtml = ord.items.map(item => {
      const prod = state.products.find(p => p.id === item.productId);
      const badge = prod ? prod.badge : makeBadgeInitials(item.name);
      const color = prod ? prod.color : '#1B2B4B';
      const unitPrice = item.price || (prod ? prod.price : 0);
      return `
        <div class="order-detail-item-row">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <span class="avatar-badge" style="background:${color}">${badge}</span>
            <div>
              <div style="font-weight:700;color:var(--navy);font-size:13px;">${item.name}</div>
              <div style="font-size:11.5px;color:var(--text-muted);">${item.qty} × ${formatRupiah(unitPrice)}</div>
            </div>
          </div>
          <div style="font-weight:700;color:var(--navy);font-size:13px;white-space:nowrap;">
            ${formatRupiah(item.qty * unitPrice)}
          </div>
        </div>
      `;
    }).join('');

    const totalPrice = ord.totalPrice || ord.items.reduce((s, i) => {
      const prod = state.products.find(p => p.id === i.productId);
      return s + i.qty * (i.price || (prod ? prod.price : 0));
    }, 0);

    const isSent = st.key === 'sent';

    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box modal-box-wide">
          <div class="modal-header">
            <h3>Detail Pesanan #${ord.id}</h3>
            <button type="button" class="modal-close" id="closeOrderDetailBtn">&times;</button>
          </div>

          <div class="order-detail-meta">
            <div>
              <div style="font-size:11.5px;color:var(--text-muted);">Pelanggan &amp; Kanal</div>
              <div style="font-weight:700;color:var(--navy);font-size:14px;margin-top:2px;">
                ${ord.customer} <span class="chip ${ord.channel === 'WA' ? 'chip-navy' : 'chip-gold'}" style="margin-left:6px;">${channelFull}</span>
              </div>
            </div>
            <span class="chip ${st.chipClass}">${st.label}</span>
          </div>

          <div style="font-size:12.5px;font-weight:700;color:var(--navy);margin-bottom:8px;">Rincian item pesanan</div>
          <div class="order-detail-items">${itemsHtml}</div>

          <div class="order-detail-totals">
            <span>Total (${ord.totalItems} item)</span>
            <span style="font-size:15px;">${formatRupiah(totalPrice)}</span>
          </div>

          <div class="order-detail-actions">
            <button type="button" class="btn ${isSent ? 'btn-outline' : 'btn-primary'} btn-full" id="toggleOrderStatusBtn">
              ${isSent ? 'Kembalikan ke Status Diproses' : '✓ Tandai Selesai Dikirim'}
            </button>
            <div class="order-detail-secondary-actions">
              <button type="button" class="btn btn-navy" id="editOrderModeBtn">✎ Revisi Pesanan</button>
              <button type="button" class="btn btn-danger-outline" id="cancelDeleteOrderBtn">Batalkan / Hapus</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const close = () => { modalRoot.innerHTML = ''; };
    document.getElementById('closeOrderDetailBtn').addEventListener('click', close);

    document.getElementById('toggleOrderStatusBtn').addEventListener('click', () => {
      ord.status = isSent ? 'processing' : 'sent';
      saveState(state);
      close();
      renderCurrentPage();
      showToast(
        isSent ? `Pesanan #${ord.id} dikembalikan ke Diproses.` : `Pesanan #${ord.id} selesai dikirim.`,
        `Status pesanan ${ord.customer} diperbarui.`
      );
    });

    document.getElementById('editOrderModeBtn').addEventListener('click', () => {
      const initialDraft = {
        channel: channelFull,
        customer: ord.customer,
        items: ord.items.map(i => ({ productId: i.productId, qty: i.qty }))
      };
      openOrderDetailModal(orderId, true, initialDraft);
    });

    document.getElementById('cancelDeleteOrderBtn').addEventListener('click', () => {
      if (!confirm(`Batalkan dan hapus Pesanan #${ord.id} (${ord.customer})?\nStok seluruh item pada pesanan ini akan otomatis dikembalikan.`)) {
        return;
      }

      const restoredText = [];
      let revDeductQty = 0;
      let revDeductPrice = 0;

      ord.items.forEach(item => {
        const prod = state.products.find(p => p.id === item.productId);
        const unitPrice = item.price || (prod ? prod.price : 0);
        revDeductQty += item.qty;
        revDeductPrice += item.qty * unitPrice;

        if (prod) {
          const before = prod.stock;
          prod.stock = before + item.qty;
          prod.sold7d = Math.max(0, (prod.sold7d || 0) - item.qty);
          restoredText.push(`${prod.name} ${before} → ${prod.stock}`);

          state.stockHistory.unshift({
            id: Date.now() + prod.id,
            productId: prod.id,
            badge: prod.badge,
            color: prod.color,
            name: prod.name,
            note: `Batal Pesanan #${ord.id}`,
            delta: item.qty
          });
        }
      });

      const todayIdx = (new Date().getDay() + 6) % 7;
      if (state.dailySales7d[todayIdx]) {
        state.dailySales7d[todayIdx].sold = Math.max(0, state.dailySales7d[todayIdx].sold - revDeductQty);
        state.dailySales7d[todayIdx].revenue = Math.max(0, state.dailySales7d[todayIdx].revenue - revDeductPrice);
      }

      state.ordersToday = state.ordersToday.filter(o => o.id !== ord.id);
      saveState(state);
      close();
      renderCurrentPage();
      showToast(
        `Pesanan #${ord.id} dibatalkan.`,
        restoredText.length ? `Stok dikembalikan: ${restoredText.join(', ')}.` : 'Pesanan dihapus dari daftar.'
      );
    });

    return;
  }

  // ---- EDIT / REVISI MODE ----
  const draft = editDraft || {
    channel: channelFull,
    customer: ord.customer,
    items: ord.items.map(i => ({ productId: i.productId, qty: i.qty }))
  };

  // Map old quantities per productId so revision validates against (currentStock + oldQty)
  const oldQtyByProd = {};
  ord.items.forEach(i => {
    oldQtyByProd[i.productId] = (oldQtyByProd[i.productId] || 0) + i.qty;
  });

  // Also sum requested quantities per productId in the draft
  const reqQtyByProd = {};
  draft.items.forEach(r => {
    reqQtyByProd[r.productId] = (reqQtyByProd[r.productId] || 0) + Number(r.qty || 0);
  });

  const channels = ['WhatsApp', 'Instagram', 'Shopee', 'Lainnya'];
  const channelHtml = channels.map(ch => `
    <button type="button" class="channel-chip ${draft.channel === ch ? 'active' : ''}" data-rev-channel="${ch}">${ch}</button>
  `).join('');

  let hasAnyError = false;
  let totalItems = 0;

  const draftHtml = draft.items.map((row, idx) => {
    const prod = state.products.find(p => p.id === row.productId) || state.products[0];
    row.productId = prod.id;
    const maxAllowed = prod.stock + (oldQtyByProd[prod.id] || 0);
    const totalReqForProd = reqQtyByProd[prod.id] || 0;
    const isOver = totalReqForProd > maxAllowed || row.qty <= 0;
    if (isOver) hasAnyError = true;
    totalItems += Number(row.qty || 0);

    const options = state.products.map(p => {
      const avail = p.stock + (oldQtyByProd[p.id] || 0);
      return `<option value="${p.id}" ${p.id === prod.id ? 'selected' : ''}>${p.name} (maks ${avail})</option>`;
    }).join('');

    return `
      <div>
        <div class="order-item-row ${isOver ? 'has-error' : ''}">
          <div class="order-item-left">
            <span class="avatar-badge" style="background:${prod.color}">${prod.badge}</span>
            <div style="flex:1;min-width:0;">
              <select class="order-item-select" data-rev-select="${idx}">${options}</select>
              <div class="order-item-stock">stok tersedia untuk revisi: ${maxAllowed}</div>
            </div>
          </div>
          <div class="qty-stepper">
            <button type="button" class="qty-btn" data-rev-minus="${idx}">−</button>
            <input type="number" class="qty-input" min="1" value="${row.qty}" data-rev-input="${idx}" />
            <button type="button" class="qty-btn" data-rev-plus="${idx}">+</button>
          </div>
          ${draft.items.length > 1 ? `<button type="button" class="btn-remove-row" data-rev-remove="${idx}" title="Hapus item">&times;</button>` : ''}
        </div>
        ${isOver ? `<div class="form-error">Total ${prod.name} melebihi batas stok (${maxAllowed}). Kurangi jumlah.</div>` : ''}
      </div>
    `;
  }).join('');

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box modal-box-wide">
        <div class="modal-header">
          <h3>Revisi Pesanan #${ord.id}</h3>
          <button type="button" class="modal-close" id="closeRevModalBtn">&times;</button>
        </div>
        <form id="reviseOrderForm">
          <div class="form-group">
            <label>Kanal pesanan</label>
            <div class="channel-chips">${channelHtml}</div>
          </div>
          <div class="form-group">
            <label for="revCustomerInput">Pelanggan</label>
            <input type="text" id="revCustomerInput" class="form-control" value="${draft.customer}" required />
          </div>
          <div class="form-group">
            <label>Item pesanan</label>
            <div class="order-items-list">${draftHtml}</div>
            <button type="button" class="btn-add-item" id="revAddItemBtn">+ Tambah item</button>
          </div>
          <div class="order-total-bar">
            <span>Total item baru</span>
            <span>${totalItems}</span>
          </div>
          <div class="modal-actions" style="justify-content:space-between;">
            <button type="button" class="btn btn-outline" id="backToDetailBtn">Batal Revisi</button>
            <button type="submit" class="btn btn-primary" ${hasAnyError || totalItems <= 0 ? 'disabled' : ''}>
              SIMPAN REVISI
            </button>
          </div>
        </form>
      </div>
    </div>
  `;

  const syncCustomerInput = () => {
    const inp = document.getElementById('revCustomerInput');
    if (inp) draft.customer = inp.value;
  };

  document.getElementById('closeRevModalBtn').addEventListener('click', () => { modalRoot.innerHTML = ''; });
  document.getElementById('backToDetailBtn').addEventListener('click', () => openOrderDetailModal(orderId, false));

  document.querySelectorAll('[data-rev-channel]').forEach(btn => {
    btn.addEventListener('click', () => {
      syncCustomerInput();
      draft.channel = btn.dataset.revChannel;
      openOrderDetailModal(orderId, true, draft);
    });
  });

  document.querySelectorAll('[data-rev-select]').forEach(sel => {
    sel.addEventListener('change', (e) => {
      syncCustomerInput();
      draft.items[Number(e.target.dataset.revSelect)].productId = Number(e.target.value);
      openOrderDetailModal(orderId, true, draft);
    });
  });

  document.querySelectorAll('[data-rev-minus]').forEach(btn => {
    btn.addEventListener('click', () => {
      syncCustomerInput();
      const idx = Number(btn.dataset.revMinus);
      if (draft.items[idx].qty > 1) {
        draft.items[idx].qty -= 1;
        openOrderDetailModal(orderId, true, draft);
      }
    });
  });

  document.querySelectorAll('[data-rev-plus]').forEach(btn => {
    btn.addEventListener('click', () => {
      syncCustomerInput();
      draft.items[Number(btn.dataset.revPlus)].qty += 1;
      openOrderDetailModal(orderId, true, draft);
    });
  });

  document.querySelectorAll('[data-rev-input]').forEach(inp => {
    inp.addEventListener('change', (e) => {
      syncCustomerInput();
      draft.items[Number(e.target.dataset.revInput)].qty = Math.max(1, Number(e.target.value || 1));
      openOrderDetailModal(orderId, true, draft);
    });
  });

  document.querySelectorAll('[data-rev-remove]').forEach(btn => {
    btn.addEventListener('click', () => {
      syncCustomerInput();
      draft.items.splice(Number(btn.dataset.revRemove), 1);
      openOrderDetailModal(orderId, true, draft);
    });
  });

  document.getElementById('revAddItemBtn').addEventListener('click', () => {
    syncCustomerInput();
    const nextProd = state.products.find(p => !draft.items.some(d => d.productId === p.id)) || state.products[0];
    draft.items.push({ productId: nextProd.id, qty: 1 });
    openOrderDetailModal(orderId, true, draft);
  });

  document.getElementById('reviseOrderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    syncCustomerInput();
    const cleanCustomer = draft.customer.trim();
    if (!cleanCustomer) return;

    const newGrouped = {};
    draft.items.forEach(r => {
      newGrouped[r.productId] = (newGrouped[r.productId] || 0) + Number(r.qty || 0);
    });

    const allPids = new Set([...Object.keys(oldQtyByProd).map(Number), ...Object.keys(newGrouped).map(Number)]);
    for (const pid of allPids) {
      const prod = state.products.find(p => p.id === pid);
      const oldQ = oldQtyByProd[pid] || 0;
      const newQ = newGrouped[pid] || 0;
      if (prod && newQ > prod.stock + oldQ) {
        showToast('Stok tidak mencukupi.', `Maksimal ${prod.name} adalah ${prod.stock + oldQ}.`);
        return;
      }
    }

    const oldTotalQty = ord.totalItems || 0;
    const oldTotalRev = ord.totalPrice || ord.items.reduce((s, i) => s + i.qty * (i.price || 0), 0);
    const changesText = [];

    for (const pid of allPids) {
      const prod = state.products.find(p => p.id === pid);
      if (!prod) continue;
      const oldQ = oldQtyByProd[pid] || 0;
      const newQ = newGrouped[pid] || 0;
      const diff = newQ - oldQ; // >0 berarti tambah beli (stok berkurang), <0 berarti kurangi beli (stok kembali)
      if (diff !== 0) {
        const before = prod.stock;
        prod.stock = Math.max(0, before - diff);
        prod.sold7d = Math.max(0, (prod.sold7d || 0) + diff);
        if (prod.stock === 0) prod.wasOutOfStock = true;
        changesText.push(`${prod.name} ${before} → ${prod.stock}`);

        state.stockHistory.unshift({
          id: Date.now() + prod.id,
          productId: prod.id,
          badge: prod.badge,
          color: prod.color,
          name: prod.name,
          note: `Revisi Pesanan #${ord.id}`,
          delta: -diff
        });
      }
    }

    const chMap = { WhatsApp: 'WA', Instagram: 'IG', Shopee: 'SP', Lainnya: 'LN' };
    const updatedItems = [];
    let newTotalQty = 0;
    let newTotalRev = 0;

    for (const [pidStr, q] of Object.entries(newGrouped)) {
      const prod = state.products.find(p => p.id === Number(pidStr));
      if (!prod || q <= 0) continue;
      updatedItems.push({ productId: prod.id, name: prod.name, qty: q, price: prod.price });
      newTotalQty += q;
      newTotalRev += q * prod.price;
    }

    const todayIdx = (new Date().getDay() + 6) % 7;
    if (state.dailySales7d[todayIdx]) {
      state.dailySales7d[todayIdx].sold = Math.max(0, state.dailySales7d[todayIdx].sold + (newTotalQty - oldTotalQty));
      state.dailySales7d[todayIdx].revenue = Math.max(0, state.dailySales7d[todayIdx].revenue + (newTotalRev - oldTotalRev));
    }

    state.ordersToday.forEach(o => o.isNew = false);
    ord.channel = chMap[draft.channel] || 'WA';
    ord.channelFull = draft.channel;
    ord.customer = cleanCustomer;
    ord.items = updatedItems;
    ord.totalItems = newTotalQty;
    ord.totalPrice = newTotalRev;
    ord.isNew = true;

    saveState(state);
    modalRoot.innerHTML = '';
    renderCurrentPage();
    showToast(
      `Pesanan #${ord.id} direvisi.`,
      changesText.length ? `Stok disesuaikan: ${changesText.join(', ')}.` : 'Data pelanggan/kanal diperbarui.'
    );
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
