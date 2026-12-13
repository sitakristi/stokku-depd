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
// ---------- SPRINT 1: AUTENTIKASI & NAVIGASI (US001 & Revisi UT R4) ----------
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
    state.user = found;
    state.alertDismissedThisSession = false;
    saveState(state);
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
    state.user = newUser;
    state.alertDismissedThisSession = false;
    saveState(state);
    enterApp();
    showToast('Akun berhasil dibuat.', `Selamat datang di StokKu, ${name}!`);
  });

  const handleLogout = () => {
    state.user = null;
    saveState(state);
    modalRoot.innerHTML = '';
    appShell.classList.add('hidden');
    authSection.classList.remove('hidden');
    registerCard.classList.add('hidden');
    loginCard.classList.remove('hidden');
  };

  document.getElementById('logoutBtn').addEventListener('click', handleLogout);

  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    if (confirm('Reset seluruh data kembali ke data contoh Toko PlayWithJesus?')) {
      state = resetDemoState();
      renderCurrentPage();
      showToast('Data contoh dikembalikan.', 'Katalog Toko PlayWithJesus siap digunakan.');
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
    renderPlaceholder('Catat Pesanan', 'Modul Catat Pesanan multi-item & potong stok otomatis (US003) akan ditambahkan pada commit Sprint 1 berikutnya.', 'Sprint 1');
  } else if (currentPage === 'stok') {
    renderPlaceholder('Stok Masuk / Keluar', 'Modul Mutasi & Penyesuaian Stok (US006) akan dibangun pada Sprint 2.', 'Sprint 2');
  } else if (currentPage === 'laporan') {
    renderPlaceholder('Laporan Penjualan', 'Modul Laporan Penjualan harian & Unduh CSV (US007) akan dibangun pada Sprint 2.', 'Sprint 2');
  }
}
// ---------- SPRINT 1: DAFTAR PRODUK & MODAL CRUD (US002 & Revisi UT R3) ----------
function renderProdukPage(searchQuery = '') {
  const filtered = state.products.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
          ${rowsHtml || '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px;">Produk tidak ditemukan.</td></tr>'}
        </tbody>
      </table>
    </div>

    <div class="mobile-product-list">
      ${mobileCardsHtml || '<div class="card" style="text-align:center;color:var(--text-muted);">Produk tidak ditemukan.</div>'}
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
// ---------- INITIALIZATION ----------
document.addEventListener('DOMContentLoaded', () => {
  initAuthEvents();
  initNavEvents();
  if (state.user) {
    enterApp();
  }
});
