// ==========================================================================
// StokKu — Data Store Multi-Akun & Seed Data (Toko PlayWithJesus)
// Data produk, pesanan, riwayat stok & penjualan tersimpan terpisah per akun.
// ==========================================================================

const AUTH_STORAGE_KEY = 'stokku_mvp_auth_v2';
const DATA_STORAGE_PREFIX = 'stokku_mvp_data_v2_';

const BADGE_COLORS = ['#3B5998', '#6A4C93', '#1F6B42', '#C05621', '#8C6D1F', '#2B6CB0', '#0F766E', '#9D174D'];

function getDefaultAuthState() {
  return {
    currentEmail: null,
    registeredUsers: [
      {
        name: 'Rina',
        store: 'Toko PlayWithJesus',
        email: 'rina@email.com',
        password: 'password123',
        isDemo: true
      }
    ]
  };
}

function getDemoAccountData() {
  return {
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
    salesHistory7d: [
      { id: '006', day: 'Sab', channel: 'WA', channelFull: 'WhatsApp', customer: 'Ibu Ruth', items: [{ productId: 1, name: 'Bible Bingo', qty: 6, price: 45000 }, { productId: 2, name: 'Who Am I', qty: 4, price: 35000 }], totalItems: 10, totalPrice: 410000, status: 'sent' },
      { id: '005', day: 'Sab', channel: 'SP', channelFull: 'Shopee', customer: 'Kak Grace', items: [{ productId: 1, name: 'Bible Bingo', qty: 8, price: 45000 }, { productId: 3, name: 'How Well Do You Know the Bible?', qty: 4, price: 50000 }], totalItems: 12, totalPrice: 560000, status: 'sent' },
      { id: '004', day: 'Jum', channel: 'IG', channelFull: 'Instagram', customer: 'Pak Andre', items: [{ productId: 2, name: 'Who Am I', qty: 7, price: 35000 }, { productId: 4, name: 'Head Band', qty: 5, price: 30000 }], totalItems: 12, totalPrice: 395000, status: 'sent' },
      { id: '003', day: 'Kam', channel: 'WA', channelFull: 'WhatsApp', customer: 'Bu Ester', items: [{ productId: 1, name: 'Bible Bingo', qty: 10, price: 45000 }, { productId: 4, name: 'Head Band', qty: 6, price: 30000 }], totalItems: 16, totalPrice: 630000, status: 'sent' },
      { id: '002', day: 'Sel', channel: 'SP', channelFull: 'Shopee', customer: 'Kak Daniel', items: [{ productId: 2, name: 'Who Am I', qty: 9, price: 35000 }, { productId: 3, name: 'How Well Do You Know the Bible?', qty: 5, price: 50000 }], totalItems: 14, totalPrice: 565000, status: 'sent' },
      { id: '001', day: 'Sen', channel: 'WA', channelFull: 'WhatsApp', customer: 'Ibu Maria', items: [{ productId: 1, name: 'Bible Bingo', qty: 12, price: 45000 }, { productId: 4, name: 'Head Band', qty: 4, price: 30000 }], totalItems: 16, totalPrice: 660000, status: 'sent' }
    ],
    alertDismissedThisSession: false
  };
}

function getEmptyAccountData() {
  return {
    products: [],
    salesHistory7d: [],
    nextOrderNum: 1,
    ordersToday: [],
    stockHistory: [],
    dailySales7d: [
      { day: 'Sen', sold: 0, revenue: 0 },
      { day: 'Sel', sold: 0, revenue: 0 },
      { day: 'Rab', sold: 0, revenue: 0 },
      { day: 'Kam', sold: 0, revenue: 0 },
      { day: 'Jum', sold: 0, revenue: 0 },
      { day: 'Sab', sold: 0, revenue: 0 },
      { day: 'Min', sold: 0, revenue: 0 }
    ],
    alertDismissedThisSession: false
  };
}

function getAccountDataKey(email) {
  return DATA_STORAGE_PREFIX + String(email || '').trim().toLowerCase();
}

function loadAccountData(user) {
  if (!user) return getEmptyAccountData();
  try {
    const raw = localStorage.getItem(getAccountDataKey(user.email));
    if (raw) return JSON.parse(raw);
  } catch (e) {
    // fallback below
  }
  const initial = user.isDemo ? getDemoAccountData() : getEmptyAccountData();
  localStorage.setItem(getAccountDataKey(user.email), JSON.stringify(initial));
  return initial;
}

function loadState() {
  let auth = getDefaultAuthState();
  try {
    const rawAuth = localStorage.getItem(AUTH_STORAGE_KEY);
    if (rawAuth) {
      const parsed = JSON.parse(rawAuth);
      if (parsed && Array.isArray(parsed.registeredUsers)) {
        auth = parsed;
      }
    }
  } catch (e) {
    auth = getDefaultAuthState();
  }

  // Pastikan akun demo rina@email.com selalu tersedia
  if (!auth.registeredUsers.some(u => u.email.toLowerCase() === 'rina@email.com')) {
    auth.registeredUsers.unshift(getDefaultAuthState().registeredUsers[0]);
  }

  const activeUser = auth.currentEmail
    ? auth.registeredUsers.find(u => u.email.toLowerCase() === auth.currentEmail.toLowerCase()) || null
    : null;

  const accountData = activeUser ? loadAccountData(activeUser) : getEmptyAccountData();
  if (activeUser && activeUser.isDemo && !Array.isArray(accountData.salesHistory7d)) {
    accountData.salesHistory7d = getDemoAccountData().salesHistory7d;
  }

  return {
    user: activeUser,
    registeredUsers: auth.registeredUsers,
    ...accountData
  };
}

function saveState(state) {
  const auth = {
    currentEmail: state.user ? state.user.email.toLowerCase() : null,
    registeredUsers: state.registeredUsers
  };
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));

  if (state.user) {
    const accountData = {
      products: state.products,
      nextOrderNum: state.nextOrderNum,
      ordersToday: state.ordersToday,
      stockHistory: state.stockHistory,
      dailySales7d: state.dailySales7d,
      salesHistory7d: state.salesHistory7d || [],
      alertDismissedThisSession: state.alertDismissedThisSession
    };
    localStorage.setItem(getAccountDataKey(state.user.email), JSON.stringify(accountData));
  }
}

function attachUserAccountToState(state, user) {
  const accountData = loadAccountData(user);
  state.user = user;
  state.products = accountData.products;
  state.nextOrderNum = accountData.nextOrderNum;
  state.ordersToday = accountData.ordersToday;
  state.stockHistory = accountData.stockHistory;
  state.dailySales7d = accountData.dailySales7d;
  state.salesHistory7d = Array.isArray(accountData.salesHistory7d) ? accountData.salesHistory7d : (user.isDemo ? getDemoAccountData().salesHistory7d : []);
  state.alertDismissedThisSession = false;
  saveState(state);
  return state;
}

function resetDemoState(currentState) {
  const activeUser = currentState && currentState.user ? currentState.user : null;
  if (!activeUser) return loadState();
  const freshData = activeUser.isDemo ? getDemoAccountData() : getEmptyAccountData();
  currentState.products = freshData.products;
  currentState.nextOrderNum = freshData.nextOrderNum;
  currentState.ordersToday = freshData.ordersToday;
  currentState.stockHistory = freshData.stockHistory;
  currentState.dailySales7d = freshData.dailySales7d;
  currentState.salesHistory7d = freshData.salesHistory7d || [];
  currentState.alertDismissedThisSession = false;
  saveState(currentState);
  return currentState;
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
  if (!products || products.length === 0) return 'PR-01';
  const hasAK = products.some(p => String(p.code || '').startsWith('AK-'));
  const prefix = hasAK ? 'AK-' : 'PR-';
  let maxNum = 0;
  products.forEach(p => {
    const m = String(p.code || '').match(/(\d+)$/);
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
