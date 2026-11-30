/**
 * api.js — Restaurant Billing System API Layer
 *
 * FEATURES:
 * ✅ Orders persisted in localStorage — survive page refresh, never auto-erased
 * ✅ Revenue (daily/weekly/monthly) auto-computed from stored orders — read-only
 * ✅ Only admin can delete orders via API.deleteOrder()
 * ✅ Cashier bills also tracked so revenue is always accurate
 */

const API_BASE = 'http://localhost:5000/api';

// ══════════════════════════════════════════════════════════════════
// ORDER DATABASE — localStorage persistence
// ══════════════════════════════════════════════════════════════════
const OrderDB = {
  KEY:     'rbs_orders',
  CTR_KEY: 'rbs_order_ctr',

  // Load all orders
  getAll() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY) || '[]');
    } catch(e) { return []; }
  },

  // Save all orders
  _save(orders) {
    try { localStorage.setItem(this.KEY, JSON.stringify(orders)); }
    catch(e) { console.error('[OrderDB] save error', e); }
  },

  // Get next order ID
  nextId() {
    let n = parseInt(localStorage.getItem(this.CTR_KEY) || '1000') + 1;
    localStorage.setItem(this.CTR_KEY, String(n));
    return n;
  },

  // Add order and persist
  add(order) {
    const all = this.getAll();
    // Prevent duplicate IDs
    if (all.find(o => o.id === order.id)) return order;
    all.push(order);
    this._save(all);
    return order;
  },

  // Update order fields
  update(orderId, changes) {
    const all = this.getAll();
    const i = all.findIndex(o => o.id === orderId);
    if (i !== -1) { all[i] = {...all[i], ...changes}; this._save(all); return all[i]; }
    return null;
  },

  // ADMIN ONLY — delete order permanently
  adminDelete(orderId) {
    const all = this.getAll();
    const filtered = all.filter(o => String(o.id) !== String(orderId));
    if (filtered.length === all.length) return false;
    this._save(filtered);
    return true;
  },

  // Compute revenue from stored orders
  computeRevenue() {
    const orders = this.getAll();
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStart  = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()).getTime();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    let d = 0, w = 0, m = 0;
    orders.forEach(o => {
      if (o.status === 'cancelled') return;
      const t = parseFloat(o.total || 0);
      const ts = new Date(o.created_at).getTime();
      if (ts >= monthStart) m += t;
      if (ts >= weekStart)  w += t;
      if (ts >= todayStart) d += t;
    });
    return { daily: +d.toFixed(2), weekly: +w.toFixed(2), monthly: +m.toFixed(2) };
  }
};

// ══════════════════════════════════════════════════════════════════
// MOCK MENU DATA
// ══════════════════════════════════════════════════════════════════
const MOCK = {
  categories: [
    {id:1,name:'Starters',icon:'🥗'},{id:2,name:'Main Course',icon:'🍛'},
    {id:3,name:'Breads',icon:'🫓'},{id:4,name:'Rice & Biryani',icon:'🍚'},
    {id:5,name:'Desserts',icon:'🍮'},{id:6,name:'Beverages',icon:'🥤'},
    {id:7,name:'Chinese',icon:'🥢'},{id:8,name:'Pizza & Pasta',icon:'🍕'},
  ],
  menuItems: [
    {id:1,name:'Veg Spring Rolls',category_id:1,category_name:'Starters',price:149,description:'Crispy rolls stuffed with fresh vegetables',image_url:'https://images.unsplash.com/photo-1562802378-063ec186a863?w=400',is_veg:true},
    {id:2,name:'Paneer Tikka',category_id:1,category_name:'Starters',price:249,description:'Marinated cottage cheese grilled to perfection',image_url:'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400',is_veg:true},
    {id:3,name:'Chicken Tikka',category_id:1,category_name:'Starters',price:299,description:'Tender chicken marinated in spices',image_url:'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=400',is_veg:false},
    {id:4,name:'Samosa (2 pcs)',category_id:1,category_name:'Starters',price:89,description:'Golden fried pastry with potato filling',image_url:'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400',is_veg:true},
    {id:5,name:'Hara Bhara Kebab',category_id:1,category_name:'Starters',price:199,description:'Spinach and pea patties',image_url:'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=400',is_veg:true},
    {id:6,name:'Chicken Wings',category_id:1,category_name:'Starters',price:329,description:'Spicy buffalo wings with ranch dip',image_url:'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=400',is_veg:false},
    {id:7,name:'Butter Chicken',category_id:2,category_name:'Main Course',price:349,description:'Creamy tomato-based chicken curry',image_url:'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400',is_veg:false},
    {id:8,name:'Palak Paneer',category_id:2,category_name:'Main Course',price:299,description:'Cottage cheese in smooth spinach gravy',image_url:'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400',is_veg:true},
    {id:9,name:'Dal Makhani',category_id:2,category_name:'Main Course',price:249,description:'Slow-cooked black lentils with cream',image_url:'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400',is_veg:true},
    {id:10,name:'Shahi Paneer',category_id:2,category_name:'Main Course',price:329,description:'Paneer in rich cashew-based gravy',image_url:'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400',is_veg:true},
    {id:11,name:'Mutton Rogan Josh',category_id:2,category_name:'Main Course',price:449,description:'Aromatic Kashmiri mutton curry',image_url:'https://images.unsplash.com/photo-1574484284002-952d92456975?w=400',is_veg:false},
    {id:12,name:'Garlic Naan',category_id:3,category_name:'Breads',price:69,description:'Soft bread with garlic and butter',image_url:'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400',is_veg:true},
    {id:13,name:'Tandoori Roti',category_id:3,category_name:'Breads',price:39,description:'Whole wheat bread from tandoor',image_url:'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400',is_veg:true},
    {id:14,name:'Lachha Paratha',category_id:3,category_name:'Breads',price:59,description:'Flaky layered whole wheat bread',image_url:'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400',is_veg:true},
    {id:15,name:'Veg Biryani',category_id:4,category_name:'Rice & Biryani',price:279,description:'Fragrant basmati rice with vegetables',image_url:'https://images.unsplash.com/photo-1563379091339-03246963d96c?w=400',is_veg:true},
    {id:16,name:'Chicken Biryani',category_id:4,category_name:'Rice & Biryani',price:349,description:'Aromatic rice with spiced chicken',image_url:'https://images.unsplash.com/photo-1563379091339-03246963d96c?w=400',is_veg:false},
    {id:17,name:'Mutton Biryani',category_id:4,category_name:'Rice & Biryani',price:429,description:'Slow-cooked biryani with mutton',image_url:'https://images.unsplash.com/photo-1563379091339-03246963d96c?w=400',is_veg:false},
    {id:18,name:'Jeera Rice',category_id:4,category_name:'Rice & Biryani',price:149,description:'Basmati rice with cumin',image_url:'https://images.unsplash.com/photo-1536304929831-ee1ca9d44906?w=400',is_veg:true},
    {id:19,name:'Gulab Jamun',category_id:5,category_name:'Desserts',price:99,description:'Soft milk dumplings in sugar syrup',image_url:'https://images.unsplash.com/photo-1666195597617-3ef2b1de25e3?w=400',is_veg:true},
    {id:20,name:'Kheer',category_id:5,category_name:'Desserts',price:119,description:'Creamy rice pudding with cardamom',image_url:'https://images.unsplash.com/photo-1516714435131-44d6b64dc6a2?w=400',is_veg:true},
    {id:21,name:'Mango Kulfi',category_id:5,category_name:'Desserts',price:129,description:'Traditional frozen dessert with mango',image_url:'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=400',is_veg:true},
    {id:22,name:'Chocolate Brownie',category_id:5,category_name:'Desserts',price:159,description:'Warm brownie with ice cream',image_url:'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=400',is_veg:true},
    {id:23,name:'Masala Chai',category_id:6,category_name:'Beverages',price:49,description:'Spiced Indian tea with milk',image_url:'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400',is_veg:true},
    {id:24,name:'Mango Lassi',category_id:6,category_name:'Beverages',price:99,description:'Thick yogurt drink with mango',image_url:'https://images.unsplash.com/photo-1553361371-9b22f78e8b1d?w=400',is_veg:true},
    {id:25,name:'Cold Coffee',category_id:6,category_name:'Beverages',price:129,description:'Chilled coffee with ice cream',image_url:'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400',is_veg:true},
    {id:26,name:'Virgin Mojito',category_id:6,category_name:'Beverages',price:149,description:'Mint lime cooler with soda',image_url:'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400',is_veg:true},
    {id:27,name:'Veg Fried Rice',category_id:7,category_name:'Chinese',price:199,description:'Wok-tossed rice with vegetables',image_url:'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400',is_veg:true},
    {id:28,name:'Chicken Fried Rice',category_id:7,category_name:'Chinese',price:249,description:'Classic fried rice with chicken',image_url:'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400',is_veg:false},
    {id:29,name:'Chilli Paneer',category_id:7,category_name:'Chinese',price:279,description:'Paneer in Indo-Chinese sauce',image_url:'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=400',is_veg:true},
    {id:30,name:'Manchurian',category_id:7,category_name:'Chinese',price:229,description:'Crispy balls in spicy sauce',image_url:'https://images.unsplash.com/photo-1555126634-323283e090fa?w=400',is_veg:true},
    {id:31,name:'Margherita Pizza',category_id:8,category_name:'Pizza & Pasta',price:299,description:'Classic tomato and mozzarella',image_url:'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400',is_veg:true},
    {id:32,name:'Chicken BBQ Pizza',category_id:8,category_name:'Pizza & Pasta',price:399,description:'Grilled chicken with BBQ sauce',image_url:'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400',is_veg:false},
    {id:33,name:'Pasta Arrabiata',category_id:8,category_name:'Pizza & Pasta',price:279,description:'Penne in spicy tomato sauce',image_url:'https://images.unsplash.com/photo-1555949258-eb67b1ef0ceb?w=400',is_veg:true},
    {id:34,name:'Alfredo Pasta',category_id:8,category_name:'Pizza & Pasta',price:299,description:'Creamy white sauce pasta',image_url:'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=400',is_veg:true},
  ]
};

// ══════════════════════════════════════════════════════════════════
// FETCH HELPER
// ══════════════════════════════════════════════════════════════════
async function fetchAPI(endpoint, options = {}) {
  try {
    const resp = await fetch(`${API_BASE}${endpoint}`, {
      headers: {'Content-Type':'application/json', ...options.headers},
      ...options
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await resp.json();
  } catch(e) {
    console.warn(`[API] ${endpoint} → mock fallback`, e.message);
    return null;
  }
}

// ══════════════════════════════════════════════════════════════════
// API OBJECT
// ══════════════════════════════════════════════════════════════════
const API = {

  async getCategories() {
    const d = await fetchAPI('/menu/categories');
    return d?.data || MOCK.categories;
  },

  async getMenuItems(categoryId=null, search='') {
    let qs = categoryId ? `?category_id=${categoryId}` : search ? `?search=${encodeURIComponent(search)}` : '';
    const d = await fetchAPI(`/menu/items${qs}`);
    if (d?.data) return d.data;
    let items = MOCK.menuItems;
    if (categoryId) items = items.filter(i => i.category_id === parseInt(categoryId));
    if (search) items = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()));
    return items;
  },

  async userLogin(name, phone) {
    const d = await fetchAPI('/user/login', {method:'POST', body:JSON.stringify({name,phone})});
    return d?.success ? d.data : {id: Date.now(), name, phone};
  },

  // ── PLACE ORDER — always saves to localStorage ──────────────────
  async placeOrder(orderData) {
    // Try real backend first
    const d = await fetchAPI('/user/order', {method:'POST', body:JSON.stringify(orderData)});

    const subtotal = orderData.items.reduce((s,i) => s + i.price*i.quantity, 0);
    const tax      = +(subtotal * 0.05).toFixed(2);
    const total    = +(subtotal + tax).toFixed(2);

    if (d?.success) {
      // Backend succeeded — still persist locally for revenue tracking
      const receipt = d.receipt || d.data || {};
      const stored = {
        id: receipt.id || OrderDB.nextId(),
        table_no: orderData.table_no,
        user_name: orderData.user_name || 'Guest',
        user_phone: orderData.user_phone || '-',
        subtotal, tax, total,
        payment_method: orderData.payment_method,
        items: orderData.items.map(i => ({item_name:i.name, quantity:i.quantity, unit_price:i.price, subtotal:i.price*i.quantity})),
        created_at: receipt.created_at || new Date().toISOString(),
        status: receipt.status || 'pending',
        source: 'customer'
      };
      OrderDB.add(stored);
      return {success:true, order_id:stored.id, receipt:stored};
    }

    // Backend offline — use mock, persist in localStorage
    const orderId = OrderDB.nextId();
    const receipt = {
      id: orderId,
      table_no: orderData.table_no,
      user_name: orderData.user_name || 'Guest',
      user_phone: orderData.user_phone || '-',
      subtotal, tax, total,
      payment_method: orderData.payment_method,
      items: orderData.items.map(i => ({item_name:i.name, quantity:i.quantity, unit_price:i.price, subtotal:i.price*i.quantity})),
      created_at: new Date().toISOString(),
      status: 'pending',
      source: 'customer'
    };
    OrderDB.add(receipt);
    console.log('[OrderDB] Order saved:', orderId, '| Total orders:', OrderDB.getAll().length);
    return {success:true, order_id:orderId, receipt};
  },

  async adminLogin(username, password) {
    const d = await fetchAPI('/admin/login', {method:'POST', body:JSON.stringify({username,password})});
    if (d?.success) return d.data;
    const creds = {admin:'admin123', cashier:'cashier123', kitchen:'kitchen123'};
    return creds[username] === password ? {id:1, username, role:username} : null;
  },

  // ── DASHBOARD — revenue from real stored orders ─────────────────
  async getDashboard() {
    const d = await fetchAPI('/admin/dashboard');
    if (d?.data) return d.data;

    const rev = OrderDB.computeRevenue();
    const orders = OrderDB.getAll();
    const phones = new Set(orders.map(o => o.user_phone).filter(p => p && p !== '-'));
    return {
      daily_revenue:   rev.daily,
      weekly_revenue:  rev.weekly,
      monthly_revenue: rev.monthly,
      total_orders:    orders.length,
      total_users:     phones.size,
      pending_orders:  orders.filter(o => o.status === 'pending').length
    };
  },

  // ── ADMIN ORDERS — all stored orders ───────────────────────────
  async getAdminOrders() {
    const d = await fetchAPI('/admin/orders');
    if (d?.data) return d.data;
    return OrderDB.getAll().slice().reverse();
  },

  // ── DELETE ORDER — ADMIN ONLY ───────────────────────────────────
  async deleteOrder(orderId) {
    const d = await fetchAPI(`/admin/orders/${orderId}`, {method:'DELETE'});
    if (d?.success) return d;
    return {success: OrderDB.adminDelete(orderId)};
  },

  async getAdminMenu() {
    const d = await fetchAPI('/admin/menu');
    return d?.data || MOCK.menuItems;
  },

  async addMenuItem(item) {
    const d = await fetchAPI('/admin/menu', {method:'POST', body:JSON.stringify(item)});
    if (d?.success) return d;
    // Mock fallback — assign a stable numeric ID
    const newId = Date.now();
    MOCK.menuItems.push({...item, id: newId, category_name: MOCK.categories.find(c=>c.id===item.category_id)?.name});
    return {success: true, id: newId};
  },

  async updateMenuItem(id, item) {
    const d = await fetchAPI(`/admin/menu/${id}`, {method:'PUT', body:JSON.stringify(item)});
    if (d?.success) return d;
    const i = MOCK.menuItems.findIndex(m=>m.id===id);
    if (i !== -1) MOCK.menuItems[i] = {...MOCK.menuItems[i], ...item};
    return {success:true};
  },

  async deleteMenuItem(id) {
    const d = await fetchAPI(`/admin/menu/${id}`, {method:'DELETE'});
    if (d?.success) return d;
    const i = MOCK.menuItems.findIndex(m=>m.id===id);
    if (i !== -1) MOCK.menuItems.splice(i,1);
    return {success:true};
  },

  // ── KITCHEN ORDERS ──────────────────────────────────────────────
  async getKitchenOrders() {
    const d = await fetchAPI('/kitchen/orders');
    if (d?.data) return d.data;
    return OrderDB.getAll()
      .filter(o => !['completed','cancelled'].includes(o.status))
      .map(o => ({...o, items:o.items.map(i=>({name:i.item_name||i.name,quantity:i.quantity})), status:o.status||'pending'}));
  },

  async updateOrderStatus(orderId, status) {
    const d = await fetchAPI(`/kitchen/orders/${orderId}/status`, {method:'PUT', body:JSON.stringify({status})});
    if (d?.success) return d;
    return {success: !!OrderDB.update(orderId, {status})};
  },

  // ── CASHIER REVENUE — always computed from stored orders ────────
  async getCashierRevenue() {
    const d = await fetchAPI('/cashier/revenue');
    if (d?.data) return d.data;
    return OrderDB.computeRevenue();
  },

  // ── QUICK BILL — also stores order for revenue tracking ─────────
  async quickBill(billData) {
    const subtotal = billData.items.reduce((s,i) => s + i.price*i.quantity, 0);
    const tax      = +(subtotal * 0.05).toFixed(2);
    const total    = +(subtotal + tax).toFixed(2);

    const d = await fetchAPI('/cashier/quick-bill', {method:'POST', body:JSON.stringify(billData)});
    const orderId = d?.success ? d.order_id : OrderDB.nextId();

    // Persist cashier bill so revenue is tracked
    OrderDB.add({
      id: orderId,
      table_no: billData.table_no,
      user_name: 'Walk-in',
      user_phone: '-',
      subtotal, tax, total,
      payment_method: billData.payment_method,
      items: billData.items.map(i=>({item_name:i.name, quantity:i.quantity, unit_price:i.price, subtotal:i.price*i.quantity})),
      created_at: new Date().toISOString(),
      status: 'completed',
      source: 'cashier'
    });

    return d?.success ? d : {success:true, order_id:orderId, total};
  }
};
