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
let reportPeriod = '7';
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
  const mobLogout = document.getElementById('mobileLogoutBtn');
  if (mobLogout) mobLogout.addEventListener('click', handleLogout);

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
  document.querySelectorAll('.nav-item, .mobile-nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === currentPage);
  });
  const mobTitle = document.getElementById('mobilePageTitle');
  if (mobTitle) {
    const map = { dashboard: 'Dashboard', produk: 'Daftar Produk', stok: 'Stok Masuk / Keluar', pesanan: 'Catat Pesanan', laporan: 'Laporan Penjualan' };
    mobTitle.textContent = map[currentPage] || 'StokKu';
  }
}

function initNavEvents() {
  document.querySelectorAll('.nav-item, .mobile-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.page === 'produk') productStockFilter = 'all';
      navigateTo(btn.dataset.page);
    });
  });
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
    renderLaporanPage();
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
// ---------- SPRINT 2: LAPORAN PENJUALAN INTERAKTIF & EKSPOR EXCEL .XLSX (US007) ----------
const FULL_DAY_MAP = {
  Sen: 'Senin',
  Sel: 'Selasa',
  Rab: 'Rabu',
  Kam: 'Kamis',
  Jum: 'Jumat',
  Sab: 'Sabtu',
  Min: 'Minggu'
};

function getFullDayName(shortDay) {
  return FULL_DAY_MAP[shortDay] || shortDay || '-';
}

function getAllReportOrders(mult) {
  const todayList = (state.ordersToday || []).map(o => ({
    id: o.id,
    dayLabel: 'Hari ini',
    channel: o.channel || 'WA',
    channelFull: o.channelFull || 'WhatsApp',
    customer: o.customer,
    items: o.items || [],
    totalItems: o.totalItems || 0,
    totalPrice: o.totalPrice || (o.items || []).reduce((s, i) => s + (i.qty * (i.price || 0)), 0),
    status: o.status || 'processing'
  }));

  const histList = (state.salesHistory7d || []).map(o => ({
    id: o.id,
    dayLabel: getFullDayName(o.day),
    channel: o.channel || 'WA',
    channelFull: o.channelFull || 'WhatsApp',
    customer: o.customer,
    items: o.items || [],
    totalItems: (o.items || []).reduce((s, i) => s + i.qty, 0) * mult,
    totalPrice: (o.items || []).reduce((s, i) => s + (i.qty * (i.price || 0)), 0) * mult,
    status: o.status || 'sent',
    scaledItems: (o.items || []).map(i => ({ ...i, qty: i.qty * mult }))
  }));

  return [
    ...todayList.map(o => ({ ...o, scaledItems: o.items })),
    ...histList
  ];
}

function renderLaporanPage() {
  const mult = reportPeriod === '30' ? 4 : 1;
  const dailyData = state.dailySales7d.map(d => ({
    day: d.day,
    fullDay: getFullDayName(d.day),
    sold: d.sold * mult,
    revenue: d.revenue * mult
  }));

  const totalSold = dailyData.reduce((s, d) => s + d.sold, 0);
  const totalRev = dailyData.reduce((s, d) => s + d.revenue, 0);
  const peakDay = totalSold > 0
    ? dailyData.reduce((best, cur) => cur.sold > best.sold ? cur : best, dailyData[0])
    : { day: '-', fullDay: '-', sold: 0, revenue: 0 };
  const maxBar = Math.max(1, ...dailyData.map(d => d.sold));

  const barsHtml = dailyData.map(d => {
    const isPeak = totalSold > 0 && d.day === peakDay.day;
    const hPct = d.sold > 0 ? Math.max(12, Math.round((d.sold / maxBar) * 100)) : 4;
    return `
      <div class="chart-col clickable-bar" data-chart-day="${d.day}" title="Klik untuk detail penjualan hari ${d.fullDay}">
        <span class="chart-val">${d.sold}</span>
        <div class="chart-bar ${isPeak ? 'peak' : ''}" style="height:${hPct}%"></div>
        <span class="chart-day ${isPeak ? 'peak' : ''}">${d.day}</span>
      </div>
    `;
  }).join('');

  const sortedBySales = [...state.products].sort((a, b) => b.sold7d - a.sold7d);
  const topProducts = sortedBySales.slice(0, 2);
  const slowProducts = sortedBySales.length > 2 ? sortedBySales.slice(-2).reverse() : [];

  const topHtml = topProducts.map(p => `
    <div class="history-row">
      <div class="history-left">
        <span class="avatar-badge" style="background:${p.color}">${p.badge}</span>
        <span style="font-weight:700;font-size:13px;color:var(--navy);">${p.name}</span>
      </div>
      <span class="chip chip-green">${p.sold7d * mult}</span>
    </div>
  `).join('');

  const slowHtml = slowProducts.map(p => {
    const sub = p.wasOutOfStock ? 'sempat habis stok' : `stok masih ${p.stock}`;
    return `
      <div class="history-row">
        <div class="history-left">
          <span class="avatar-badge" style="background:${p.color}">${p.badge}</span>
          <div>
            <div style="font-weight:700;font-size:13px;color:var(--navy);">${p.name}</div>
            <div class="history-note">${sub}</div>
          </div>
        </div>
        <span class="chip chip-red">${p.sold7d * mult}</span>
      </div>
    `;
  }).join('');

  let saranText = 'Tambahkan produk dan mulai catat pesanan untuk melihat analisis serta saran evaluasi penjualan otomatis.';
  if (state.products.length > 0 && totalSold > 0) {
    const bestName = topProducts[0] ? topProducts[0].name : 'produk terlaris';
    const slowNormal = slowProducts.find(p => !p.wasOutOfStock) || slowProducts[0];
    const slowOos = slowProducts.find(p => p.wasOutOfStock);
    if (slowNormal) {
      saranText =
        `${slowNormal.name} baru terjual ${slowNormal.sold7d * mult} dari ${slowNormal.stock} stok; pertimbangkan promosi. ` +
        `Restok ${bestName} karena paling laris.` +
        (slowOos ? ` Pantau ${slowOos.name} setelah restok.` : '');
    } else {
      saranText = `Produk paling laris saat ini adalah ${bestName}. Pastikan stok tetap aman menjelang hari tersibuk (${peakDay.fullDay}).`;
    }
  }

  const peakSubText = totalSold > 0
    ? `${peakDay.sold} item • ${formatRupiah(peakDay.revenue)}`
    : 'Belum ada transaksi';

  mainContainer.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Laporan Penjualan</h1>
      <div class="report-controls">
        <select id="reportPeriodSelect" class="report-select">
          <option value="7" ${reportPeriod === '7' ? 'selected' : ''}>7 hari terakhir</option>
          <option value="30" ${reportPeriod === '30' ? 'selected' : ''}>30 hari terakhir</option>
        </select>
        <button type="button" class="btn btn-navy" id="downloadExcelBtn">Unduh Excel (.xlsx)</button>
      </div>
    </div>

    <div class="metrics-grid">
      <div class="metric-card clickable" id="repSoldCard" title="Klik untuk melihat daftar pembeli">
        <div class="metric-label">Item terjual ›</div>
        <div class="metric-value">${totalSold}</div>
        <div class="metric-sub">Lihat daftar pembeli</div>
      </div>
      <div class="metric-card clickable" id="repRevenueCard" title="Klik untuk melihat rincian produk terjual & harganya">
        <div class="metric-label">Pendapatan ›</div>
        <div class="metric-value">${formatRupiah(totalRev)}</div>
        <div class="metric-sub">Rincian harga &amp; produk</div>
      </div>
      <div class="metric-card gold-border clickable" id="repPeakCard" title="Klik untuk melihat analisis hari tersibuk">
        <div class="metric-label">Hari tersibuk ›</div>
        <div class="metric-value gold">${peakDay.fullDay}</div>
        <div class="metric-sub">${peakSubText}</div>
      </div>
    </div>

    <div class="report-main-grid">
      <div class="card">
        <div class="card-title">
          <span>Item terjual per hari</span>
          <span style="font-size:11.5px;font-weight:500;color:var(--text-muted);">Klik batang untuk detail</span>
        </div>
        <div class="daily-chart">${barsHtml}</div>
      </div>

      <div class="card">
        <div class="report-group-title">Terlaris</div>
        <div class="history-list">${topHtml || '<p style="color:var(--text-muted);font-size:12.5px;">Belum ada data produk.</p>'}</div>
        <div class="report-group-title spaced">Kurang laku</div>
        <div class="history-list" style="margin-bottom:0;">${slowHtml || '<p style="color:var(--text-muted);font-size:12.5px;">Belum ada perbandingan produk.</p>'}</div>
      </div>
    </div>

    <div class="saran-box">
      <strong>Saran:</strong>
      <p>${saranText}</p>
    </div>
  `;

  document.getElementById('reportPeriodSelect').addEventListener('change', (e) => {
    reportPeriod = e.target.value;
    renderLaporanPage();
  });

  document.getElementById('repSoldCard').addEventListener('click', () => openReportBuyersModal(mult, 'Semua'));
  document.getElementById('repRevenueCard').addEventListener('click', () => openReportRevenueModal(mult));
  document.getElementById('repPeakCard').addEventListener('click', () => openReportPeakDayModal(mult, peakDay.day));

  document.querySelectorAll('[data-chart-day]').forEach(col => {
    col.addEventListener('click', () => openReportPeakDayModal(mult, col.dataset.chartDay));
  });

  document.getElementById('downloadExcelBtn').addEventListener('click', () => {
    exportStyledExcelWorkbook(mult, dailyData, totalSold, totalRev, peakDay, saranText);
  });
}

// 1. Modal Detail Pembeli (saat kartu "Item terjual ›" diklik)
function openReportBuyersModal(mult, channelFilter = 'Semua') {
  const allOrders = getAllReportOrders(mult);
  const filtered = channelFilter === 'Semua'
    ? allOrders
    : allOrders.filter(o => o.channelFull === channelFilter);

  const totalItemsShown = filtered.reduce((s, o) => s + o.totalItems, 0);
  const totalNominalShown = filtered.reduce((s, o) => s + o.totalPrice, 0);

  const tabs = ['Semua', 'WhatsApp', 'Instagram', 'Shopee', 'Lainnya'];
  const tabsHtml = tabs.map(t => `
    <button type="button" class="report-tab-chip ${channelFilter === t ? 'active' : ''}" data-buyer-ch="${t}">${t}</button>
  `).join('');

  const rowsHtml = filtered.map(ord => {
    const itemsSummary = (ord.scaledItems || ord.items || [])
      .map(i => `${i.name} (${i.qty})`)
      .join(', ');
    const stMeta = getOrderStatusMeta(ord);
    return `
      <div class="order-detail-item-row">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
          <span class="chip ${ord.channel === 'WA' ? 'chip-navy' : 'chip-gold'}">${ord.channel}</span>
          <div style="min-width:0;">
            <div style="font-weight:700;color:var(--navy);font-size:13px;">
              #${ord.id} ${ord.customer}
              <span style="font-weight:500;color:var(--text-muted);font-size:11.5px;"> • ${ord.dayLabel}</span>
            </div>
            <div style="font-size:12px;color:var(--text-muted);">${itemsSummary}</div>
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div style="font-weight:700;color:var(--navy);font-size:12.5px;">${ord.totalItems} item</div>
          <div style="font-size:11.5px;color:var(--green);font-weight:600;">${formatRupiah(ord.totalPrice)}</div>
        </div>
      </div>
    `;
  }).join('');

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box modal-box-wide">
        <div class="modal-header">
          <h3>Daftar Pembeli (${reportPeriod} Hari Terakhir)</h3>
          <button type="button" class="modal-close" id="closeBuyersModalBtn">&times;</button>
        </div>

        <p style="color:var(--text-muted);font-size:12.5px;margin-bottom:10px;">
          Menampilkan pembeli dan rincian produk yang dipesan pada periode <strong>${reportPeriod} hari terakhir</strong>.
        </p>

        <div class="report-modal-tabs">${tabsHtml}</div>

        <div class="order-detail-items">
          ${rowsHtml || '<p style="text-align:center;color:var(--text-muted);padding:20px;">Belum ada transaksi pembeli pada filter kanal ini.</p>'}
        </div>

        <div class="order-detail-totals">
          <span>Total (${filtered.length} transaksi • ${totalItemsShown} item)</span>
          <span style="font-size:14.5px;">${formatRupiah(totalNominalShown)}</span>
        </div>

        <div class="modal-actions" style="margin-top:12px;">
          <button type="button" class="btn btn-primary" id="okBuyersModalBtn">TUTUP</button>
        </div>
      </div>
    </div>
  `;

  const close = () => { modalRoot.innerHTML = ''; };
  document.getElementById('closeBuyersModalBtn').addEventListener('click', close);
  document.getElementById('okBuyersModalBtn').addEventListener('click', close);

  document.querySelectorAll('[data-buyer-ch]').forEach(btn => {
    btn.addEventListener('click', () => openReportBuyersModal(mult, btn.dataset.buyerCh));
  });
}

// 2. Modal Detail Pendapatan per Produk (saat kartu "Pendapatan ›" diklik)
function openReportRevenueModal(mult) {
  const productSales = state.products
    .map(p => {
      const qtySold = (p.sold7d || 0) * mult;
      const subtotal = qtySold * (p.price || 0);
      return { ...p, qtySold, subtotal };
    })
    .sort((a, b) => b.subtotal - a.subtotal);

  const grandQty = productSales.reduce((s, p) => s + p.qtySold, 0);
  const grandRev = productSales.reduce((s, p) => s + p.subtotal, 0);

  const rowsHtml = productSales.map(p => {
    const sharePct = grandRev > 0 ? Math.round((p.subtotal / grandRev) * 100) : 0;
    return `
      <div class="order-detail-item-row">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
          <span class="avatar-badge" style="background:${p.color}">${p.badge}</span>
          <div style="min-width:0;">
            <div style="font-weight:700;color:var(--navy);font-size:13px;">${p.name}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">
              ${p.code} • Harga ${formatRupiah(p.price)} × <strong>${p.qtySold} terjual</strong>
            </div>
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div style="font-weight:700;color:var(--navy);font-size:13px;">${formatRupiah(p.subtotal)}</div>
          <span class="chip ${p.qtySold > 0 ? 'chip-green' : 'chip-red'}" style="margin-top:2px;">${sharePct}% omzet</span>
        </div>
      </div>
    `;
  }).join('');

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box modal-box-wide">
        <div class="modal-header">
          <h3>Rincian Pendapatan per Produk</h3>
          <button type="button" class="modal-close" id="closeRevDetailBtn">&times;</button>
        </div>

        <p style="color:var(--text-muted);font-size:12.5px;margin-bottom:12px;">
          Daftar barang yang terjual beserta harga satuan dan kontribusi pendapatan (${reportPeriod} hari terakhir).
        </p>

        <div class="order-detail-items">
          ${rowsHtml || '<p style="text-align:center;color:var(--text-muted);padding:20px;">Belum ada data produk terjual.</p>'}
        </div>

        <div class="order-detail-totals">
          <span>Total Pendapatan (${grandQty} item laku)</span>
          <span style="font-size:15px;">${formatRupiah(grandRev)}</span>
        </div>

        <div class="modal-actions" style="margin-top:12px;">
          <button type="button" class="btn btn-primary" id="okRevDetailBtn">TUTUP</button>
        </div>
      </div>
    </div>
  `;

  const close = () => { modalRoot.innerHTML = ''; };
  document.getElementById('closeRevDetailBtn').addEventListener('click', close);
  document.getElementById('okRevDetailBtn').addEventListener('click', close);
}

// 3. Modal Detail Hari Tersibuk & Rekap Harian (saat kartu "Hari tersibuk ›" atau batang grafik diklik)
function openReportPeakDayModal(mult, highlightShortDay = null) {
  const dailyData = state.dailySales7d.map(d => ({
    day: d.day,
    fullDay: getFullDayName(d.day),
    sold: d.sold * mult,
    revenue: d.revenue * mult
  }));

  const totalSold = dailyData.reduce((s, d) => s + d.sold, 0);
  const totalRev = dailyData.reduce((s, d) => s + d.revenue, 0);
  const avgSold = Math.round(totalSold / 7);
  const peakDay = totalSold > 0
    ? dailyData.reduce((best, cur) => cur.sold > best.sold ? cur : best, dailyData[0])
    : dailyData[0];

  const selectedDayObj = dailyData.find(d => d.day === highlightShortDay) || peakDay;
  const peakShare = totalSold > 0 ? Math.round((selectedDayObj.sold / totalSold) * 100) : 0;

  const daysHtml = dailyData.map(d => {
    const isPeak = totalSold > 0 && d.day === peakDay.day;
    const isFocused = d.day === selectedDayObj.day;
    return `
      <div class="day-breakdown-row ${isPeak || isFocused ? 'is-peak-row' : ''}">
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="font-weight:700;color:var(--navy);font-size:13px;min-width:64px;">${d.fullDay}</span>
          ${isPeak ? '<span class="chip chip-gold">★ Hari Tersibuk</span>' : (d.day === 'Sab' && d.sold === 0 ? '<span class="chip chip-red">Toko Tutup</span>' : '')}
        </div>
        <div style="display:flex;align-items:center;gap:12px;">
          <span style="font-size:12.5px;font-weight:700;color:var(--navy);">${d.sold} item</span>
          <span style="font-size:12.5px;color:var(--text-muted);min-width:96px;text-align:right;">${formatRupiah(d.revenue)}</span>
        </div>
      </div>
    `;
  }).join('');

  modalRoot.innerHTML = `
    <div class="modal-backdrop">
      <div class="modal-box modal-box-wide">
        <div class="modal-header">
          <h3>Detail Penjualan Harian &amp; Hari Tersibuk</h3>
          <button type="button" class="modal-close" id="closePeakModalBtn">&times;</button>
        </div>

        <div class="peak-highlight-banner">
          <div>
            <div style="font-size:11.5px;font-weight:700;color:var(--amber);">
              ${selectedDayObj.day === peakDay.day ? '★ PUNCAK PENJUALAN (HARI TERSIBUK)' : 'DETAIL HARI DIPILIH'}
            </div>
            <div style="font-size:18px;font-weight:700;color:var(--navy);margin-top:2px;">
              Hari ${selectedDayObj.fullDay}
            </div>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
              Menyumbang <strong>${peakShare}%</strong> dari total item terjual (rata-rata ${avgSold} item/hari)
            </div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:16px;font-weight:700;color:var(--navy);">${selectedDayObj.sold} item</div>
            <div style="font-size:12.5px;font-weight:700;color:var(--green);">${formatRupiah(selectedDayObj.revenue)}</div>
          </div>
        </div>

        <div style="font-size:12.5px;font-weight:700;color:var(--navy);margin-bottom:8px;">
          Perbandingan 7 Hari (${reportPeriod} hari terakhir)
        </div>
        <div class="order-detail-items">${daysHtml}</div>

        <div class="saran-box" style="padding:12px 14px;margin-top:10px;">
          <strong>Rekomendasi Operasional:</strong>
          <p style="font-size:12.5px;">
            Lonjakan pesanan tertinggi terjadi pada hari <strong>${peakDay.fullDay}</strong> (${peakDay.sold} item). Pastikan stok produk terlaris sudah dicek dan ditambah minimal 1 hari sebelumnya.
          </p>
        </div>

        <div class="modal-actions" style="margin-top:14px;">
          <button type="button" class="btn btn-primary" id="okPeakModalBtn">TUTUP</button>
        </div>
      </div>
    </div>
  `;

  const close = () => { modalRoot.innerHTML = ''; };
  document.getElementById('closePeakModalBtn').addEventListener('click', close);
  document.getElementById('okPeakModalBtn').addEventListener('click', close);
}

// 4. Generator File Excel (.xlsx) Asli Berwarna & Profesional (Multi-Sheet OpenXML)
function xmlEscape(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeCrc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) ? ((crc >>> 1) ^ 0xEDB88320) : (crc >>> 1);
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function buildStoreZipUint8(entries) {
  const encoder = new TextEncoder();
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const dataBytes = typeof entry.data === 'string' ? encoder.encode(entry.data) : entry.data;
    const crc = makeCrc32(dataBytes);
    const size = dataBytes.length;

    const lfh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lfh.buffer);
    lv.setUint32(0, 0x04034B50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lfh.set(nameBytes, 30);
    localParts.push(lfh, dataBytes);

    const cdh = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cdh.buffer);
    cv.setUint32(0, 0x02014B50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cdh.set(nameBytes, 46);
    centralParts.push(cdh);

    offset += lfh.length + size;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054B50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + 22;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const part of localParts) { out.set(part, pos); pos += part.length; }
  for (const part of centralParts) { out.set(part, pos); pos += part.length; }
  out.set(eocd, pos);
  return out;
}

function xlsxStrCell(ref, text, styleIdx) {
  return `<c r="${ref}" t="inlineStr" s="${styleIdx}"><is><t>${xmlEscape(text)}</t></is></c>`;
}

function xlsxNumCell(ref, num, styleIdx, formula = null) {
  const fTag = formula ? `<f>${xmlEscape(formula)}</f>` : '';
  return `<c r="${ref}" s="${styleIdx}">${fTag}<v>${Number(num || 0)}</v></c>`;
}

function exportStyledExcelWorkbook(mult, dailyData, totalSold, totalRev, peakDay, saranText) {
  const storeName = state.user ? state.user.store : 'StokKu';
  const ownerName = state.user ? state.user.name : 'Admin';
  const periodLabel = reportPeriod === '30' ? '30 Hari Terakhir' : '7 Hari Terakhir';
  const printedDate = formatTodayIndo();
  const avgSold = Math.round(totalSold / 7);

  // Style indices:
  // 0: default
  // 1: Navy Title Banner (white bold 14pt, fill #1B2B4B)
  // 2: Gold Subtitle Banner (navy bold 10pt, fill #E3A21A)
  // 3: Section Header (white bold 10pt, fill #263B63)
  // 4: Table Column Header (white bold 10pt center, fill #1B2B4B)
  // 5: Data Left White
  // 6: Data Left Cream (#FAF6EC)
  // 7: Data Center Bold White
  // 8: Data Center Bold Cream
  // 9: Currency Right White ("Rp "#,##0)
  // 10: Currency Right Cream ("Rp "#,##0)
  // 11: Status Green Badge (fill #E8F5E9, text #1F6B42 bold center)
  // 12: Status Amber/Gold Badge (fill #FFF8E1, text #7A4E00 bold center)
  // 13: Status Red Badge (fill #FFEBEE, text #A52019 bold center)
  // 14: Currency Amber/Gold Highlight (fill #FFF8E1, text #7A4E00 bold right)
  // 15: Saran Box (fill #FFFDF7, gold medium border, wrap left)

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0"/>
  </numFmts>
  <fonts count="7">
    <font><sz val="10"/><name val="Calibri"/><color rgb="FF1B2B4B"/></font>
    <font><b/><sz val="14"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FF1B2B4B"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FF1F6B42"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FF7A4E00"/></font>
    <font><b/><sz val="10"/><name val="Calibri"/><color rgb="FFA52019"/></font>
  </fonts>
  <fills count="10">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1B2B4B"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE3A21A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF263B63"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFAF6EC"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE8F5E9"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF8E1"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFEBEE"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFDF7"/></patternFill></fill>
  </fills>
  <borders count="3">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD8DEE6"/></left>
      <right style="thin"><color rgb="FFD8DEE6"/></right>
      <top style="thin"><color rgb="FFD8DEE6"/></top>
      <bottom style="thin"><color rgb="FFD8DEE6"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="medium"><color rgb="FFE3A21A"/></left>
      <right style="medium"><color rgb="FFE3A21A"/></right>
      <top style="medium"><color rgb="FFE3A21A"/></top>
      <bottom style="medium"><color rgb="FFE3A21A"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="16">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="5" fillId="7" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="9" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

  // ---- SHEET 1: Ringkasan & Penjualan Harian ----
  const s1Rows = [];
  s1Rows.push(`<row r="1" ht="30" customHeight="1">${xlsxStrCell('A1', `STOKKU — LAPORAN PENJUALAN (${storeName.toUpperCase()})`, 1)}${xlsxStrCell('B1', '', 1)}${xlsxStrCell('C1', '', 1)}${xlsxStrCell('D1', '', 1)}${xlsxStrCell('E1', '', 1)}</row>`);
  s1Rows.push(`<row r="2" ht="22" customHeight="1">${xlsxStrCell('A2', `Pemilik: ${ownerName}  |  Periode: ${periodLabel}  |  Dicetak: ${printedDate}`, 2)}${xlsxStrCell('B2', '', 2)}${xlsxStrCell('C2', '', 2)}${xlsxStrCell('D2', '', 2)}${xlsxStrCell('E2', '', 2)}</row>`);
  s1Rows.push(`<row r="4" ht="22" customHeight="1">${xlsxStrCell('A4', '1. RINGKASAN KINERJA PENJUALAN', 3)}${xlsxStrCell('B4', '', 3)}${xlsxStrCell('C4', '', 3)}${xlsxStrCell('D4', '', 3)}${xlsxStrCell('E4', '', 3)}</row>`);
  s1Rows.push(`<row r="5" ht="22" customHeight="1">${xlsxStrCell('A5', 'No', 4)}${xlsxStrCell('B5', 'Metrik Utama', 4)}${xlsxStrCell('C5', 'Nilai', 4)}${xlsxStrCell('D5', 'Keterangan Analisis', 4)}${xlsxStrCell('E5', 'Status', 4)}</row>`);

  s1Rows.push(`<row r="6" ht="20" customHeight="1">${xlsxNumCell('A6', 1, 7)}${xlsxStrCell('B6', 'Total Item Terjual', 5)}${xlsxNumCell('C6', totalSold, 7)}${xlsxStrCell('D6', `Akumulasi unit terjual (${periodLabel})`, 5)}${xlsxStrCell('E6', 'Tercatat', 11)}</row>`);
  s1Rows.push(`<row r="7" ht="20" customHeight="1">${xlsxNumCell('A7', 2, 8)}${xlsxStrCell('B7', 'Total Pendapatan', 6)}${xlsxNumCell('C7', totalRev, 10)}${xlsxStrCell('D7', 'Total omzet kotor penjualan', 6)}${xlsxStrCell('E7', 'Aktif', 11)}</row>`);
  s1Rows.push(`<row r="8" ht="20" customHeight="1">${xlsxNumCell('A8', 3, 7)}${xlsxStrCell('B8', 'Hari Tersibuk', 5)}${xlsxStrCell('C8', peakDay.fullDay, 12)}${xlsxStrCell('D8', `Puncak transaksi: ${peakDay.sold} item (${formatRupiah(peakDay.revenue)})`, 5)}${xlsxStrCell('E8', '★ Puncak', 12)}</row>`);
  s1Rows.push(`<row r="9" ht="20" customHeight="1">${xlsxNumCell('A9', 4, 8)}${xlsxStrCell('B9', 'Rata-rata Terjual / Hari', 6)}${xlsxNumCell('C9', avgSold, 8)}${xlsxStrCell('D9', 'Rata-rata pergerakan barang harian', 6)}${xlsxStrCell('E9', 'Normal', 11)}</row>`);

  s1Rows.push(`<row r="11" ht="22" customHeight="1">${xlsxStrCell('A11', '2. REKAPITULASI PENJUALAN PER HARI', 3)}${xlsxStrCell('B11', '', 3)}${xlsxStrCell('C11', '', 3)}${xlsxStrCell('D11', '', 3)}${xlsxStrCell('E11', '', 3)}</row>`);
  s1Rows.push(`<row r="12" ht="22" customHeight="1">${xlsxStrCell('A12', 'No', 4)}${xlsxStrCell('B12', 'Hari', 4)}${xlsxStrCell('C12', 'Item Terjual', 4)}${xlsxStrCell('D12', 'Pendapatan (Rp)', 4)}${xlsxStrCell('E12', 'Keterangan', 4)}</row>`);

  dailyData.forEach((d, i) => {
    const r = 13 + i;
    const isPeak = totalSold > 0 && d.day === peakDay.day;
    const isAlt = i % 2 === 1;
    const cNo = isPeak ? 12 : (isAlt ? 8 : 7);
    const cDay = isPeak ? 12 : (isAlt ? 6 : 5);
    const cQty = isPeak ? 12 : (isAlt ? 8 : 7);
    const cRev = isPeak ? 14 : (isAlt ? 10 : 9);
    const cStat = isPeak ? 12 : 11;
    const statLabel = isPeak ? '★ HARI TERSIBUK' : (d.day === 'Sab' && d.sold === 0 ? 'Toko Tutup' : (d.sold > 0 ? 'Normal' : 'Belum ada'));
    s1Rows.push(`<row r="${r}" ht="20" customHeight="1">${xlsxNumCell(`A${r}`, i + 1, cNo)}${xlsxStrCell(`B${r}`, d.fullDay, cDay)}${xlsxNumCell(`C${r}`, d.sold, cQty)}${xlsxNumCell(`D${r}`, d.revenue, cRev)}${xlsxStrCell(`E${r}`, statLabel, cStat)}</row>`);
  });

  s1Rows.push(`<row r="20" ht="22" customHeight="1">${xlsxStrCell('A20', '', 12)}${xlsxStrCell('B20', 'TOTAL PENJUALAN', 12)}${xlsxNumCell('C20', totalSold, 12, 'SUM(C13:C19)')}${xlsxNumCell('D20', totalRev, 14, 'SUM(D13:D19)')}${xlsxStrCell('E20', '100% Periode', 12)}</row>`);

  s1Rows.push(`<row r="22" ht="22" customHeight="1">${xlsxStrCell('A22', '3. SARAN EVALUASI & TINDAK LANJUT STOK', 3)}${xlsxStrCell('B22', '', 3)}${xlsxStrCell('C22', '', 3)}${xlsxStrCell('D22', '', 3)}${xlsxStrCell('E22', '', 3)}</row>`);
  s1Rows.push(`<row r="23" ht="42" customHeight="1">${xlsxStrCell('A23', saranText, 15)}${xlsxStrCell('B23', '', 15)}${xlsxStrCell('C23', '', 15)}${xlsxStrCell('D23', '', 15)}${xlsxStrCell('E23', '', 15)}</row>`);

  const sheet1Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="8" customWidth="1"/>
    <col min="2" max="2" width="26" customWidth="1"/>
    <col min="3" max="3" width="18" customWidth="1"/>
    <col min="4" max="4" width="38" customWidth="1"/>
    <col min="5" max="5" width="20" customWidth="1"/>
  </cols>
  <sheetData>${s1Rows.join('')}</sheetData>
  <mergeCells count="6">
    <mergeCell ref="A1:E1"/>
    <mergeCell ref="A2:E2"/>
    <mergeCell ref="A4:E4"/>
    <mergeCell ref="A11:E11"/>
    <mergeCell ref="A22:E22"/>
    <mergeCell ref="A23:E23"/>
  </mergeCells>
</worksheet>`;

  // ---- SHEET 2: Rincian Produk & Daftar Pembeli ----
  const s2Rows = [];
  s2Rows.push(`<row r="1" ht="30" customHeight="1">${xlsxStrCell('A1', `RINCIAN PENDAPATAN PRODUK & DAFTAR PEMBELI — ${storeName.toUpperCase()}`, 1)}${xlsxStrCell('B1', '', 1)}${xlsxStrCell('C1', '', 1)}${xlsxStrCell('D1', '', 1)}${xlsxStrCell('E1', '', 1)}${xlsxStrCell('F1', '', 1)}${xlsxStrCell('G1', '', 1)}${xlsxStrCell('H1', '', 1)}</row>`);
  s2Rows.push(`<row r="2" ht="22" customHeight="1">${xlsxStrCell('A2', `Periode Laporan: ${periodLabel}  |  Dicetak: ${printedDate}`, 2)}${xlsxStrCell('B2', '', 2)}${xlsxStrCell('C2', '', 2)}${xlsxStrCell('D2', '', 2)}${xlsxStrCell('E2', '', 2)}${xlsxStrCell('F2', '', 2)}${xlsxStrCell('G2', '', 2)}${xlsxStrCell('H2', '', 2)}</row>`);
  s2Rows.push(`<row r="4" ht="22" customHeight="1">${xlsxStrCell('A4', 'A. RINCIAN PENDAPATAN & STATUS STOK PER PRODUK', 3)}${xlsxStrCell('B4', '', 3)}${xlsxStrCell('C4', '', 3)}${xlsxStrCell('D4', '', 3)}${xlsxStrCell('E4', '', 3)}${xlsxStrCell('F4', '', 3)}${xlsxStrCell('G4', '', 3)}${xlsxStrCell('H4', '', 3)}</row>`);
  s2Rows.push(`<row r="5" ht="22" customHeight="1">${xlsxStrCell('A5', 'Kode SKU', 4)}${xlsxStrCell('B5', 'Nama Produk', 4)}${xlsxStrCell('C5', 'Harga Satuan (Rp)', 4)}${xlsxStrCell('D5', 'Stok Saat Ini', 4)}${xlsxStrCell('E5', 'Batas Min*', 4)}${xlsxStrCell('F5', 'Terjual', 4)}${xlsxStrCell('G5', 'Pendapatan (Rp)', 4)}${xlsxStrCell('H5', 'Status Stok', 4)}</row>`);

  const sortedProds = [...state.products].sort((a, b) => (b.sold7d * b.price) - (a.sold7d * a.price));
  let curR = 6;
  const prodStartR = curR;
  let sumProdQty = 0;
  let sumProdRev = 0;

  sortedProds.forEach((p, idx) => {
    const qty = (p.sold7d || 0) * mult;
    const rev = qty * (p.price || 0);
    sumProdQty += qty;
    sumProdRev += rev;
    const st = getStockStatus(p);
    const isAlt = idx % 2 === 1;
    const stStyle = st.key === 'habis' ? 13 : (st.key === 'menipis' ? 12 : 11);
    s2Rows.push(`<row r="${curR}" ht="20" customHeight="1">${xlsxStrCell(`A${curR}`, p.code, isAlt ? 8 : 7)}${xlsxStrCell(`B${curR}`, p.name, isAlt ? 6 : 5)}${xlsxNumCell(`C${curR}`, p.price, isAlt ? 10 : 9)}${xlsxNumCell(`D${curR}`, p.stock, isAlt ? 8 : 7)}${xlsxNumCell(`E${curR}`, p.min, isAlt ? 8 : 7)}${xlsxNumCell(`F${curR}`, qty, isAlt ? 8 : 7)}${xlsxNumCell(`G${curR}`, rev, isAlt ? 10 : 9)}${xlsxStrCell(`H${curR}`, st.label, stStyle)}</row>`);
    curR++;
  });

  const prodEndR = Math.max(prodStartR, curR - 1);
  if (sortedProds.length > 0) {
    s2Rows.push(`<row r="${curR}" ht="22" customHeight="1">${xlsxStrCell(`A${curR}`, '', 12)}${xlsxStrCell(`B${curR}`, 'TOTAL PENDAPATAN PRODUK', 12)}${xlsxStrCell(`C${curR}`, '', 12)}${xlsxStrCell(`D${curR}`, '', 12)}${xlsxStrCell(`E${curR}`, '', 12)}${xlsxNumCell(`F${curR}`, sumProdQty, 12, `SUM(F${prodStartR}:F${prodEndR})`)}${xlsxNumCell(`G${curR}`, sumProdRev, 14, `SUM(G${prodStartR}:G${prodEndR})`)}${xlsxStrCell(`H${curR}`, 'Lunas', 11)}</row>`);
    curR += 2;
  } else {
    curR += 1;
  }

  const secBR = curR;
  s2Rows.push(`<row r="${secBR}" ht="22" customHeight="1">${xlsxStrCell(`A${secBR}`, 'B. DAFTAR PEMBELI & TRANSAKSI PENJUALAN', 3)}${xlsxStrCell(`B${secBR}`, '', 3)}${xlsxStrCell(`C${secBR}`, '', 3)}${xlsxStrCell(`D${secBR}`, '', 3)}${xlsxStrCell(`E${secBR}`, '', 3)}${xlsxStrCell(`F${secBR}`, '', 3)}${xlsxStrCell(`G${secBR}`, '', 3)}${xlsxStrCell(`H${secBR}`, '', 3)}</row>`);
  curR++;
  s2Rows.push(`<row r="${curR}" ht="22" customHeight="1">${xlsxStrCell(`A${curR}`, 'No. Order', 4)}${xlsxStrCell(`B${curR}`, 'Waktu / Hari', 4)}${xlsxStrCell(`C${curR}`, 'Kanal', 4)}${xlsxStrCell(`D${curR}`, 'Nama Pembeli', 4)}${xlsxStrCell(`E${curR}`, 'Item yang Dibeli', 4)}${xlsxStrCell(`F${curR}`, 'Jumlah Item', 4)}${xlsxStrCell(`G${curR}`, 'Total Bayar (Rp)', 4)}${xlsxStrCell(`H${curR}`, 'Status', 4)}</row>`);
  curR++;

  const allOrders = getAllReportOrders(mult);
  const ordStartR = curR;
  let sumOrdQty = 0;
  let sumOrdRev = 0;

  allOrders.forEach((o, idx) => {
    const isAlt = idx % 2 === 1;
    const itemDesc = (o.scaledItems || o.items || []).map(i => `${i.name} (${i.qty})`).join(', ');
    const stMeta = getOrderStatusMeta(o);
    const chStyle = o.channel === 'WA' ? 11 : 12;
    const stStyle = stMeta.key === 'sent' ? 11 : 12;
    sumOrdQty += o.totalItems;
    sumOrdRev += o.totalPrice;
    s2Rows.push(`<row r="${curR}" ht="20" customHeight="1">${xlsxStrCell(`A${curR}`, '#' + o.id, isAlt ? 8 : 7)}${xlsxStrCell(`B${curR}`, o.dayLabel, isAlt ? 8 : 7)}${xlsxStrCell(`C${curR}`, o.channelFull, chStyle)}${xlsxStrCell(`D${curR}`, o.customer, isAlt ? 6 : 5)}${xlsxStrCell(`E${curR}`, itemDesc, isAlt ? 6 : 5)}${xlsxNumCell(`F${curR}`, o.totalItems, isAlt ? 8 : 7)}${xlsxNumCell(`G${curR}`, o.totalPrice, isAlt ? 10 : 9)}${xlsxStrCell(`H${curR}`, stMeta.label, stStyle)}</row>`);
    curR++;
  });

  if (allOrders.length > 0) {
    const ordEndR = curR - 1;
    s2Rows.push(`<row r="${curR}" ht="22" customHeight="1">${xlsxStrCell(`A${curR}`, '', 12)}${xlsxStrCell(`B${curR}`, '', 12)}${xlsxStrCell(`C${curR}`, '', 12)}${xlsxStrCell(`D${curR}`, 'TOTAL TRANSAKSI PEMBELI', 12)}${xlsxStrCell(`E${curR}`, `${allOrders.length} pembeli`, 12)}${xlsxNumCell(`F${curR}`, sumOrdQty, 12, `SUM(F${ordStartR}:F${ordEndR})`)}${xlsxNumCell(`G${curR}`, sumOrdRev, 14, `SUM(G${ordStartR}:G${ordEndR})`)}${xlsxStrCell(`H${curR}`, 'Selesai', 11)}</row>`);
  }

  const sheet2Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="13" customWidth="1"/>
    <col min="2" max="2" width="28" customWidth="1"/>
    <col min="3" max="3" width="19" customWidth="1"/>
    <col min="4" max="4" width="20" customWidth="1"/>
    <col min="5" max="5" width="34" customWidth="1"/>
    <col min="6" max="6" width="14" customWidth="1"/>
    <col min="7" max="7" width="20" customWidth="1"/>
    <col min="8" max="8" width="16" customWidth="1"/>
  </cols>
  <sheetData>${s2Rows.join('')}</sheetData>
  <mergeCells count="4">
    <mergeCell ref="A1:H1"/>
    <mergeCell ref="A2:H2"/>
    <mergeCell ref="A4:H4"/>
    <mergeCell ref="A${secBR}:H${secBR}"/>
  </mergeCells>
</worksheet>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Ringkasan &amp; Harian" sheetId="1" r:id="rId1"/>
    <sheet name="Produk &amp; Pembeli" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`;

  const wbRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const zipBytes = buildStoreZipUint8([
    { name: '[Content_Types].xml', data: contentTypesXml },
    { name: '_rels/.rels', data: rootRelsXml },
    { name: 'xl/workbook.xml', data: workbookXml },
    { name: 'xl/_rels/workbook.xml.rels', data: wbRelsXml },
    { name: 'xl/styles.xml', data: stylesXml },
    { name: 'xl/worksheets/sheet1.xml', data: sheet1Xml },
    { name: 'xl/worksheets/sheet2.xml', data: sheet2Xml }
  ]);

  const filename = `Laporan-Penjualan-StokKu-${reportPeriod}-Hari.xlsx`;
  const blob = new Blob([zipBytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Laporan Excel (.xlsx) berhasil diunduh.', filename);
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
