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
  currentPage = 'dashboard';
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
    renderPlaceholder('Daftar Produk', 'Modul Daftar Produk & Modal Tambah Produk (US002) akan ditambahkan pada commit Sprint 1 berikutnya.', 'Sprint 1');
  } else if (currentPage === 'pesanan') {
    renderPlaceholder('Catat Pesanan', 'Modul Catat Pesanan multi-item & potong stok otomatis (US003) akan ditambahkan pada commit Sprint 1 berikutnya.', 'Sprint 1');
  } else if (currentPage === 'stok') {
    renderPlaceholder('Stok Masuk / Keluar', 'Modul Mutasi & Penyesuaian Stok (US006) akan dibangun pada Sprint 2.', 'Sprint 2');
  } else if (currentPage === 'laporan') {
    renderPlaceholder('Laporan Penjualan', 'Modul Laporan Penjualan harian & Unduh CSV (US007) akan dibangun pada Sprint 2.', 'Sprint 2');
  }
}
// ---------- INITIALIZATION ----------
document.addEventListener('DOMContentLoaded', () => {
  initAuthEvents();
  initNavEvents();
  if (state.user) {
    enterApp();
  }
});
