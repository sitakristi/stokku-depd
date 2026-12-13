// ==========================================================================
// StokKu — Data Store & Seed Data (Toko PlayWithJesus — Final HiFi Sesi 8)
// Penyimpanan persisten berbasis localStorage agar ringan & tanpa instalasi.
// ==========================================================================

const STORAGE_KEY = 'stokku_mvp_state_v1';

const BADGE_COLORS = ['#3B5998', '#6A4C93', '#1F6B42', '#C05621', '#8C6D1F', '#2B6CB0', '#0F766E', '#9D174D'];

function getDefaultState() {
  return {
    user: null, // null = belum login; demo akun: rina@email.com / password123
    registeredUsers: [
      {
        name: 'Rina',
        store: 'Toko PlayWithJesus',
        email: 'rina@email.com',
        password: 'password123',
        isDemo: true
      }
    ],
    products: [
      { id: 1, code: 'BC-01', badge: 'BB', color: '#3B5998', name: 'Bible Bingo', price: 45000, stock: 18, min: 5, sold7d: 48 },
      { id: 2, code: 'BC-02', badge: 'WI', color: '#6A4C93', name: 'Who Am I', price: 35000, stock: 12, min: 5, sold7d: 31 },
      { id: 3, code: 'BC-03', badge: 'HW', color: '#1F6B42', name: 'How Well Do You Know the Bible?', price: 50000, stock: 4, min: 5, sold7d: 14 },
      { id: 4, code: 'AK-01', badge: 'HB', color: '#C05621', name: 'Head Band', price: 30000, stock: 15, min: 5, sold7d: 22 },
      { id: 5, code: 'AK-02', badge: 'JP', color: '#8C6D1F', name: 'Jam Pasir', price: 25000, stock: 0, min: 5, sold7d: 6, wasOutOfStock: true },
      { id: 6, code: 'AK-03', badge: 'SB', color: '#2B6CB0', name: 'Set Bintang', price: 20000, stock: 30, min: 10, sold7d: 4 }
    ],
    nextOrderNum: 9,
    ordersToday: [
      {
        id: '008',
        channel: 'IG',
        channelFull: 'Instagram',
        customer: 'Budi',
        items: [{ productId: 2, name: 'Who Am I', qty: 1, price: 35000 }],
        totalItems: 1,
        totalPrice: 35000,
        isNew: false
      },
      {
        id: '007',
        channel: 'WA',
        channelFull: 'WhatsApp',
        customer: 'Dewi',
        items: [{ productId: 4, name: 'Head Band', qty: 2, price: 30000 }],
        totalItems: 2,
        totalPrice: 60000,
        isNew: false
      }
    ],
    stockHistory: [
      { id: 1, productId: 2, badge: 'WI', color: '#6A4C93', name: 'Who Am I', note: 'Pesanan #008', delta: -1 },
      { id: 2, productId: 4, badge: 'HB', color: '#C05621', name: 'Head Band', note: 'Pesanan #007', delta: -2 },
      { id: 3, productId: 4, badge: 'HB', color: '#C05621', name: 'Head Band', note: 'Restok supplier', delta: 20 },
      { id: 4, productId: 6, badge: 'SB', color: '#2B6CB0', name: 'Set Bintang', note: 'Stok awal', delta: 30 }
    ],
    dailySales7d: [
      { day: 'Sen', sold: 14, revenue: 540000 },
      { day: 'Sel', sold: 19, revenue: 735000 },
      { day: 'Rab', sold: 11, revenue: 425000 },
      { day: 'Kam', sold: 20, revenue: 775000 },
      { day: 'Jum', sold: 17, revenue: 660000 },
      { day: 'Sab', sold: 28, revenue: 1085000 },
      { day: 'Min', sold: 16, revenue: 615000 }
    ],
    alertDismissedThisSession: false
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    return JSON.parse(raw);
  } catch (e) {
    return getDefaultState();
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function resetDemoState() {
  const fresh = getDefaultState();
  fresh.user = fresh.registeredUsers[0];
  saveState(fresh);
  return fresh;
}

function formatRupiah(num) {
  return 'Rp ' + Number(num || 0).toLocaleString('id-ID');
}

function getStockStatus(product) {
  if (product.stock <= 0) {
    return { key: 'habis', label: '• Habis', chipClass: 'chip-red', short: '• Habis (0)' };
  }
  if (product.stock <= product.min) {
    return { key: 'menipis', label: '• Menipis', chipClass: 'chip-amber', short: '• Sisa ' + product.stock };
  }
  return { key: 'aman', label: '• Aman', chipClass: 'chip-green', short: '• Sisa ' + product.stock };
}

function generateNextSKU(products) {
  const prefix = 'AK-';
  let maxNum = 3;
  products.forEach(p => {
    const m = p.code.match(/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  });
  return prefix + String(maxNum + 1).padStart(2, '0');
}

function makeBadgeInitials(name) {
  const parts = (name || 'PR').trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return parts[0].slice(0, 2).toUpperCase();
}
