/**
 * app.js — Main Application Controller
 * Handles routing between modules and initializes each page
 */

// ── Toast Notifications ────────────────────────────────────────────────────
function showToast(msg, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const icons = { success: '✅', error: '❌', info: '✨' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type]||'ℹ️'}</span><span>${msg}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.animation = 'fadeOut 0.3s ease forwards';
    setTimeout(() => el.remove(), 300);
  }, duration);
}


// ── Image Upload & Persistence (localStorage) ──────────────────────────────
const ImageStore = {
  prefix: 'platepay_img_',
  save(itemId, dataUrl) {
    try { localStorage.setItem(this.prefix + itemId, dataUrl); } catch(e) {}
  },
  get(itemId) {
    try { return localStorage.getItem(this.prefix + itemId); } catch(e) { return null; }
  },
  remove(itemId) {
    try { localStorage.removeItem(this.prefix + itemId); } catch(e) {}
  },
  // For new items before ID is assigned, use a temp key
  saveTemp(dataUrl) {
    try { localStorage.setItem(this.prefix + 'temp', dataUrl); return dataUrl; } catch(e) { return dataUrl; }
  },
  getTemp() {
    try { return localStorage.getItem(this.prefix + 'temp'); } catch(e) { return null; }
  },
  clearTemp() {
    try { localStorage.removeItem(this.prefix + 'temp'); } catch(e) {}
  }
};

// Patch image_url with localStorage override if available
function resolveImageUrl(item) {
  const stored = ImageStore.get(item.id);
  if (stored) return stored;
  return item.image_url || '';
}

// Handle image file upload in admin modal
function handleImageUpload(input) {
  const file = input.files[0];
  if (!file) return;
  const status = document.getElementById('upload-status');
  const preview = document.getElementById('image-preview');
  const previewWrap = document.getElementById('image-preview-wrap');
  if (status) status.textContent = '⏳ Processing image...';
  const reader = new FileReader();
  reader.onload = function(e) {
    const dataUrl = e.target.result;
    // Show preview
    if (preview) { preview.src = dataUrl; }
    if (previewWrap) { previewWrap.style.display = 'block'; }
    // Store as temp (will be linked to itemId after save)
    ImageStore.saveTemp(dataUrl);
    // Clear the URL field to signal we use uploaded image
    const urlInput = document.getElementById('item-image');
    if (urlInput) urlInput.value = '__uploaded__';
    if (status) status.textContent = '✅ Image ready! It will be saved permanently.';
  };
  reader.onerror = function() {
    if (status) status.textContent = '❌ Failed to read image. Try a URL instead.';
  };
  reader.readAsDataURL(file);
}

// ── Staff Nav Visibility ────────────────────────────────────────────────────
function showStaffNavButtons() {
  document.querySelectorAll('.nav-btn.staff-only').forEach(btn => {
    btn.style.display = '';
  });
  const staffBtn = document.getElementById('staff-access-btn');
  if (staffBtn) staffBtn.style.display = 'none';
}

function showStaffAccessMenu(btn) {
  const dropdown = document.getElementById('staff-dropdown');
  if (!dropdown) return;
  if (dropdown.style.display === 'none' || !dropdown.style.display) {
    dropdown.style.display = 'block';
    setTimeout(() => document.addEventListener('click', closeDropdownOutside), 10);
  } else {
    closeStaffDropdown();
  }
}

function closeStaffDropdown() {
  const dropdown = document.getElementById('staff-dropdown');
  if (dropdown) dropdown.style.display = 'none';
  document.removeEventListener('click', closeDropdownOutside);
}

function closeDropdownOutside(e) {
  const dropdown = document.getElementById('staff-dropdown');
  const btn = document.getElementById('staff-access-btn');
  if (dropdown && !dropdown.contains(e.target) && e.target !== btn && !btn.contains(e.target)) {
    closeStaffDropdown();
  }
}

// ── Contact Page ────────────────────────────────────────────────────────────
function showContactPage() {
  document.getElementById('contact-modal').classList.add('open');
}

// ── Feedback Modal ───────────────────────────────────────────────────
let Feedback = {
  selectedRating: 0,

  open() {
    const modal = document.getElementById('feedback-modal');
    if (!modal) return;

    this.selectedRating = 0;

    // Reset UI
    const starsWrap = document.getElementById('feedback-stars');
    if (starsWrap) {
      starsWrap.querySelectorAll('.star-btn').forEach(btn => {
        btn.classList.remove('selected');
        btn.textContent = '☆';
      });
    }

    const selectedText = document.getElementById('feedback-selected-text');
    if (selectedText) selectedText.textContent = '—';

    document.getElementById('feedback-comment').value = '';
    modal.classList.add('open');
  },

  setRating(val) {
    const rating = parseInt(val, 10) || 0;
    this.selectedRating = rating;

    const starsWrap = document.getElementById('feedback-stars');
    if (starsWrap) {
      starsWrap.querySelectorAll('.star-btn').forEach(btn => {
        const v = parseInt(btn.dataset.value, 10);
        const isSelected = v <= rating;
        btn.classList.toggle('selected', isSelected);
        btn.textContent = isSelected ? '★' : '☆';
      });
    }

    const selectedText = document.getElementById('feedback-selected-text');
    if (selectedText) selectedText.textContent = rating ? String(rating) : '—';
  },

  submit() {
    if (!this.selectedRating) {
      showToast('Please select a rating', 'error');
      return;
    }

    // Optional comment
    const comment = document.getElementById('feedback-comment')?.value?.trim() || '';

    // For now, just show toast (no backend integration in this task)
    showToast(`Thanks for your feedback! ★ ${this.selectedRating}`, 'success', 4000);

    document.getElementById('feedback-modal')?.classList.remove('open');
  }
};

function openFeedbackModal() {
  Feedback.open();
}

function submitFeedback() {
  Feedback.submit();
}

function submitContactForm() {
  const name = document.getElementById('contact-name').value.trim();

  const email = document.getElementById('contact-email').value.trim();
  const msg = document.getElementById('contact-message').value.trim();
  if (!name || !msg) { showToast('Please fill in your name and message', 'error'); return; }
  showToast('Message sent! We\'ll get back to you soon. 😊', 'success', 4000);
  document.getElementById('contact-name').value = '';
  document.getElementById('contact-email').value = '';
  document.getElementById('contact-message').value = '';
  setTimeout(() => document.getElementById('contact-modal').classList.remove('open'), 1500);
}

// ── Page Router ────────────────────────────────────────────────────────────
const Pages = {
  current: null,
  show(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const p = document.getElementById(pageId);
    if (p) { p.classList.add('active'); this.current = pageId; }
    document.querySelectorAll('.nav-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.page === pageId);
    });
  }
};

// ── Format Helpers ─────────────────────────────────────────────────────────
function fmt(n) { return '₹' + parseFloat(n || 0).toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2}); }
function fmtDate(d) { return new Date(d).toLocaleString('en-IN', {dateStyle:'medium', timeStyle:'short'}); }
function timeSince(d) {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  return `${Math.floor(s/3600)}h ago`;
}

// ═══════════════════════════════════════════════════════════════
// USER MODULE
// ═══════════════════════════════════════════════════════════════
const UserModule = {
  categories: [],
  allItems: [],
  selectedCategory: null,
  searchQuery: '',

  async init() {
    await this.loadMenu();
    this.bindSearch();
    this.bindCategories();
    this.bindCart();
    Cart.onChange(() => this.updateBillingBar());
  },

  async loadMenu() {
    const [cats, items] = await Promise.all([API.getCategories(), API.getMenuItems()]);
    this.categories = cats;
    this.allItems = items;
    this.renderCategories();
    this.renderAllSections(items);
  },

  renderCategories() {
    const wrap = document.getElementById('cat-pills');
    if (!wrap) return;
    wrap.innerHTML = `<button class="cat-pill active" data-id="">🍽️ All</button>` +
      this.categories.map(c => `<button class="cat-pill" data-id="${c.id}">${c.icon} ${c.name}</button>`).join('');
    wrap.querySelectorAll('.cat-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        wrap.querySelectorAll('.cat-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const id = btn.dataset.id ? parseInt(btn.dataset.id) : null;
        this.selectedCategory = id;
        this.filterAndRender();
      });
    });
  },

  filterAndRender() {
    let items = this.allItems;
    if (this.selectedCategory) items = items.filter(i => i.category_id === this.selectedCategory);
    if (this.searchQuery) items = items.filter(i => i.name.toLowerCase().includes(this.searchQuery.toLowerCase()));
    this.renderAllSections(items);
  },

  renderAllSections(items) {
    const container = document.getElementById('menu-sections');
    if (!container) return;

    const byCategory = {};
    items.forEach(item => {
      const key = item.category_id;
      if (!byCategory[key]) byCategory[key] = { name: item.category_name, icon: this.categories.find(c=>c.id===key)?.icon || '🍽️', items: [] };
      byCategory[key].items.push(item);
    });

    if (Object.keys(byCategory).length === 0) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><p>No items found. Try a different search.</p></div>`;
      return;
    }

    container.innerHTML = Object.values(byCategory).map(cat => `
      <section class="category-section fade-in">
        <div class="category-heading">
          <span class="cat-emoji">${cat.icon}</span>
          <h2>${cat.name}</h2>
          <div class="cat-divider"></div>
        </div>
        <div class="carousel-wrapper">
          <button class="carousel-btn prev" onclick="UserModule.scrollCarousel(this, -1)">‹</button>
          <div class="carousel-track-outer">
            <div class="carousel-track">
              ${cat.items.map(item => this.renderFoodCard(item)).join('')}
            </div>
          </div>
          <button class="carousel-btn next" onclick="UserModule.scrollCarousel(this, 1)">›</button>
        </div>
      </section>
    `).join('');
    this.updateCardButtons();
  },

  renderFoodCard(item) {
    const qty = Cart.getQty(item.id);
    const qtyHtml = qty > 0
      ? `<div class="qty-control">
           <button class="qty-btn" onclick="UserModule.changeQty(${item.id}, -1)">−</button>
           <span class="qty-num">${qty}</span>
           <button class="qty-btn" onclick="UserModule.changeQty(${item.id}, 1)">+</button>
         </div>`
      : `<button class="add-btn" onclick="UserModule.addItem(${item.id})">+ Add</button>`;

    const resolvedImg = resolveImageUrl(item);
    const img = resolvedImg
      ? `<img class="food-card-img" src="${resolvedImg}" alt="${item.name}" loading="lazy" onerror="this.parentElement.innerHTML='<div class=food-card-img-placeholder>🍽️</div>'">`
      : `<div class="food-card-img-placeholder">🍽️</div>`;

    return `
      <div class="food-card" data-item-id="${item.id}">
        ${img}
        <div class="food-card-body">
          <div class="food-card-name">${item.name}</div>
          <div class="food-card-desc">${item.description || ''}</div>
          <div class="food-card-footer">
            <div style="display:flex;align-items:center;gap:6px">
              <div class="veg-dot ${item.is_veg ? 'veg' : 'nonveg'}"></div>
              <span class="food-price">${fmt(item.price)}</span>
            </div>
            <div id="card-action-${item.id}">${qtyHtml}</div>
          </div>
        </div>
      </div>`;
  },

  addItem(itemId) {
    const item = this.allItems.find(i => i.id === itemId);
    if (!item) return;
    Cart.add(item);
    this.updateCardButtons();
    showToast(`${item.name} added to cart`, 'success', 1500);
  },

  changeQty(itemId, delta) {
    const item = this.allItems.find(i => i.id === itemId);
    if (!item) return;
    if (delta > 0) Cart.add(item);
    else Cart.remove(itemId);
    this.updateCardButtons();
  },

  updateCardButtons() {
    this.allItems.forEach(item => {
      const el = document.getElementById(`card-action-${item.id}`);
      if (!el) return;
      const qty = Cart.getQty(item.id);
      el.innerHTML = qty > 0
        ? `<div class="qty-control">
             <button class="qty-btn" onclick="UserModule.changeQty(${item.id}, -1)">−</button>
             <span class="qty-num">${qty}</span>
             <button class="qty-btn" onclick="UserModule.changeQty(${item.id}, 1)">+</button>
           </div>`
        : `<button class="add-btn" onclick="UserModule.addItem(${item.id})">+ Add</button>`;
    });
  },

  updateBillingBar() {
    const bar = document.getElementById('billing-bar');
    const count = Cart.getCount();
    if (bar) {
      bar.classList.toggle('visible', count > 0);
      const el = document.getElementById('bill-count');
      const el2 = document.getElementById('bill-total');
      if (el) el.textContent = count;
      if (el2) el2.textContent = fmt(Cart.getTotal());
    }
  },

  bindSearch() {
    const input = document.getElementById('search-input');
    if (!input) return;
    let timeout;
    input.addEventListener('input', e => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        this.searchQuery = e.target.value;
        this.filterAndRender();
      }, 300);
    });
  },

  bindCategories() {},

  bindCart() {
    const proceedBtn = document.getElementById('proceed-btn');
    if (proceedBtn) proceedBtn.addEventListener('click', () => this.openUserLogin());
  },

  scrollCarousel(btn, dir) {
    const track = btn.closest('.carousel-wrapper').querySelector('.carousel-track');
    const cardWidth = 236;
    const current = parseInt(track.style.transform?.replace(/[^-\d]/g,'') || 0);
    const maxScroll = -(track.children.length - 3) * cardWidth;
    const next = Math.min(0, Math.max(maxScroll, current + dir * -cardWidth * 3));
    track.style.transform = `translateX(${next}px)`;
  },

  openUserLogin() {
    if (Cart.getCount() === 0) { showToast('Cart is empty!', 'error'); return; }
    const tableSelect = document.getElementById('table-select');
    const table = tableSelect?.value;
    if (!table) { showToast('Please select a table number', 'error'); return; }

    // Step 1: show amount to pay first, then let user enter username + select payment.
    this.renderAmountToPay();


    // Ensure final receipt modal stays closed until after payment confirmation.
    document.getElementById('receipt-modal')?.classList.remove('open');

    const modal = document.getElementById('user-login-modal');
    modal?.classList.add('open');

    // Default hide UPI box until user selects a UPI method
    const upiBox = document.getElementById('upi-box');
    if (upiBox) upiBox.style.display = 'none';

    // Clear previous selection
    document.querySelectorAll('#user-login-modal .pay-method-btn').forEach(b => b.classList.remove('selected'));
  },

  renderAmountToPay() {
    const total = Cart.getTotal();
    const el = document.getElementById('user-amount-to-pay');
    if (!el) return;
    el.textContent = fmt(total);
  },



  async submitUserLogin() {
    const name = document.getElementById('ul-name').value.trim();
    const phone = document.getElementById('ul-phone').value.trim();
    if (!name || !phone) { showToast('Please fill in name and phone', 'error'); return; }
    if (!/^\d{10}$/.test(phone)) { showToast('Enter a valid 10-digit phone number', 'error'); return; }

    const selectedPayment = document.querySelector('.pay-method-btn.selected');
    if (!selectedPayment) { showToast('Please select a payment method', 'error'); return; }

    const tableNo = document.getElementById('table-select').value;
    if (!tableNo) { showToast('Please select a table number', 'error'); return; }

    const items = Cart.toOrderItems();
    const payment_method = selectedPayment.dataset.method;

    const user = await API.userLogin(name, phone);
    const result = await API.placeOrder({
      user_id: user.id,
      user_name: name,
      user_phone: phone,
      table_no: tableNo,
      items,
      payment_method
    });

    if (!result?.success) {
      showToast('Payment failed. Please try again.', 'error');
      return;
    }

    document.getElementById('user-login-modal')?.classList.remove('open');

    // First show the final receipt modal (Order Confirmed)
    this.showReceipt(result.receipt || result);

    Cart.clear();
    this.updateBillingBar();
    if (typeof CashierModule !== 'undefined') CashierModule.loadRevenue();
    if (typeof AdminModule !== 'undefined' && AdminModule.currentSection === 'dashboard') AdminModule.loadDashboard();
  },

  showReceipt(order) {
    const items = order.items || [];
    const subtotal = items.reduce((s,i) => s + parseFloat(i.subtotal || i.unit_price * i.quantity), 0);
    const tax = order.tax || +(subtotal * 0.05).toFixed(2);
    const total = order.total || +(subtotal + tax).toFixed(2);

    document.getElementById('receipt-content').innerHTML = `
      <div class="receipt">
        <div class="receipt-header">
          <div style="font-size:2rem">🍽️</div>
          <div class="receipt-restaurant">PlatePay Restaurant</div>
          <div class="receipt-sub">Powered by PlatePay</div>
          <div class="receipt-sub" style="margin-top:4px">${fmtDate(order.created_at || new Date())}</div>
        </div>
        <hr class="receipt-divider">
        <div class="receipt-row"><span>Order #${order.id || 'N/A'}</span><span>Table: ${order.table_no}</span></div>
        <div class="receipt-row"><span>Guest: ${order.user_name || 'Guest'}</span><span>${order.user_phone || ''}</span></div>
        <hr class="receipt-divider">
        ${items.map(i => `<div class="receipt-row"><span>${i.quantity}x ${i.item_name || i.name}</span><span>${fmt(i.subtotal || i.unit_price * i.quantity)}</span></div>`).join('')}
        <hr class="receipt-divider">
        <div class="receipt-row"><span>Subtotal</span><span>${fmt(subtotal)}</span></div>
        <div class="receipt-row"><span>GST (5%)</span><span>${fmt(tax)}</span></div>
        <div class="receipt-row total"><span>TOTAL</span><span>${fmt(total)}</span></div>
        <hr class="receipt-divider">
        <div class="receipt-row"><span>Payment</span><span>${(order.payment_method||'').toUpperCase()}</span></div>
        <div class="receipt-footer">
          <p>Thank you for dining with us! 🙏</p>
          <p>Visit us again soon</p>
        </div>
      </div>`;
    // After Order Confirmed modal, user can see name & mobile preview already captured on the receipt.
    // Keep this modal open; user closes it to return.
    document.getElementById('receipt-modal').classList.add('open');
    showToast('Order placed successfully! 🎉', 'success');
  },

  printReceipt() {
    const content = document.getElementById('receipt-content').innerHTML;
    const w = window.open('', '_blank');
    w.document.write(`<html><head><title>Receipt</title>
      <style>body{font-family:monospace;padding:20px;background:white;color:#1a1a1a}
      .receipt-row{display:flex;justify-content:space-between;margin:6px 0;font-size:13px}
      .receipt-row.total{font-weight:bold;font-size:15px}
      .receipt-divider{border:none;border-top:1px dashed #ccc;margin:10px 0}
      .receipt-header{text-align:center;margin-bottom:16px}
      .receipt-restaurant{font-size:18px;font-weight:bold}
      .receipt-sub{font-size:12px;color:#666}</style>
    </head><body>${content}</body></html>`);
    w.print();
    w.close();
  }
};

// ═══════════════════════════════════════════════════════════════
// ADMIN MODULE
// ═══════════════════════════════════════════════════════════════
const AdminModule = {
  currentSection: 'dashboard',
  menuItems: [],
  categories: [],

  async init() {
    await this.loadDashboard();
    await this.loadCategories();
    this.bindSidebar();
  },

  bindSidebar() {
    document.querySelectorAll('.sidebar-link[data-section]').forEach(link => {
      link.addEventListener('click', async () => {
        const section = link.dataset.section;
        document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
        const el = document.getElementById(`admin-${section}`);
        if (el) el.classList.add('active');
        this.currentSection = section;
        if (section === 'dashboard') await this.loadDashboard();
        if (section === 'menu') await this.loadMenuItems();
        if (section === 'orders') await this.loadOrders();
        if (section === 'kitchen') { await this.loadKitchenOrders(); this.startKitchenPolling(); }
      });
    });
  },

  async loadDashboard() {
    const data = await API.getDashboard();
    const set = (id, val) => { const el=document.getElementById(id); if(el) el.textContent=val; };
    set('admin-daily-rev', fmt(data.daily_revenue));
    set('admin-weekly-rev', fmt(data.weekly_revenue));
    set('admin-monthly-rev', fmt(data.monthly_revenue));
    set('admin-total-orders', data.total_orders);
    set('admin-total-users', data.total_users);
    set('admin-pending-orders', data.pending_orders);
  },

  async loadCategories() {
    this.categories = await API.getCategories();
    const sel = document.getElementById('item-category');
    if (sel) {
      sel.innerHTML = '<option value="">Select Category</option>' +
        this.categories.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join('');
    }
  },

  async loadMenuItems() {
    this.menuItems = await API.getAdminMenu();
    const tbody = document.getElementById('menu-tbody');
    if (!tbody) return;
    if (!this.menuItems.length) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:40px">No menu items</td></tr>';
      return;
    }
    tbody.innerHTML = this.menuItems.map(item => `
      <tr>
        <td><img src="${resolveImageUrl(item)}" style="width:44px;height:44px;border-radius:8px;object-fit:cover;background:var(--bg-surface)" onerror="this.style.display='none'"></td>
        <td><span style="font-weight:600;color:var(--text-primary)">${item.name}</span></td>
        <td><span class="badge badge-muted">${item.category_name||''}</span></td>
        <td style="color:var(--gold);font-weight:600">${fmt(item.price)}</td>
        <td><span class="badge ${item.is_veg ? 'badge-green' : 'badge-red'}">${item.is_veg ? '🟢 Veg' : '🔴 Non-Veg'}</span></td>
        <td>
          <button class="btn btn-outline btn-sm" onclick="AdminModule.editItem(${item.id})">✏️ Edit</button>
          <button class="btn btn-danger btn-sm" style="margin-left:6px" onclick="AdminModule.deleteItem(${item.id})">🗑️</button>
        </td>
      </tr>`).join('');
  },

  async loadOrders() {
    const orders = await API.getAdminOrders();
    const tbody = document.getElementById('orders-tbody');
    if (!tbody) return;
    if (!orders.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:40px">No orders yet</td></tr>';
      return;
    }
        tbody.innerHTML = orders.map(o => `
      <tr>
        <td style="color:var(--gold);font-weight:600">#${o.id}</td>
        <td>${o.user_name || 'Walk-in'}</td>
        <td>${o.user_phone || '—'}</td>
        <td>Table ${o.table_no}</td>
        <td style="color:var(--gold)">${fmt(o.total)}</td>
        <td><span class="badge badge-blue">${(o.payment_method||'—').toUpperCase()}</span></td>
        <td><span class="badge ${o.source==='cashier'?'badge-muted':'badge-green'}">${o.source==='cashier'?'Cashier':'Customer'}</span></td>
        <td><span class="badge status-${o.status||'pending'}">${o.status||'pending'}</span></td>
        <td>
          <button class="btn btn-danger btn-sm" onclick="AdminModule.deleteOrder(${o.id})" style="padding:4px 8px;font-size:0.75rem" title="Admin Only: Permanently delete this order">🗑️ Delete</button>
        </td>
      </tr>`).join('');
  },

  openAddItem() {
    document.getElementById('menu-form').reset();
    document.getElementById('edit-item-id').value = '';
    document.getElementById('item-image').value = '';
    document.getElementById('menu-modal-title').textContent = 'Add New Item';
    const previewWrap = document.getElementById('image-preview-wrap');
    const preview = document.getElementById('image-preview');
    const uploadStatus = document.getElementById('upload-status');
    if (previewWrap) previewWrap.style.display = 'none';
    if (preview) preview.src = '';
    if (uploadStatus) uploadStatus.textContent = '';
    ImageStore.clearTemp();
    document.getElementById('menu-modal').classList.add('open');
  },

  editItem(id) {
    const item = this.menuItems.find(i => i.id === id);
    if (!item) return;
    document.getElementById('edit-item-id').value = id;
    document.getElementById('item-name').value = item.name;
    document.getElementById('item-category').value = item.category_id;
    document.getElementById('item-price').value = item.price;
    document.getElementById('item-desc').value = item.description || '';
    document.getElementById('item-veg').value = item.is_veg ? '1' : '0';
    document.getElementById('menu-modal-title').textContent = 'Edit Item';
    // Resolve image - check localStorage first
    const storedImg = ImageStore.get(id);
    const urlInput = document.getElementById('item-image');
    const preview = document.getElementById('image-preview');
    const previewWrap = document.getElementById('image-preview-wrap');
    const uploadStatus = document.getElementById('upload-status');
    ImageStore.clearTemp();
    if (storedImg) {
      // Has a locally stored image
      if (urlInput) urlInput.value = '__uploaded__';
      if (preview) { preview.src = storedImg; }
      if (previewWrap) previewWrap.style.display = 'block';
      if (uploadStatus) uploadStatus.textContent = '✅ Using uploaded photo (saved)';
      ImageStore.saveTemp(storedImg);
    } else {
      if (urlInput) urlInput.value = item.image_url || '';
      if (previewWrap) previewWrap.style.display = 'none';
      if (preview) preview.src = '';
      if (uploadStatus) uploadStatus.textContent = '';
    }
    document.getElementById('menu-modal').classList.add('open');
  },

  async saveItem() {
    const id = document.getElementById('edit-item-id').value;
    const rawImageUrl     = document.getElementById('item-image').value.trim();
    const uploadedDataUrl = ImageStore.getTemp();

    // FIX: when a file was uploaded, send the actual data-URL to the backend
    // so it is persisted in the DB (image_url column supports TEXT/LONGTEXT).
    // Only fall back to empty when truly no image is provided.
    let dbImageUrl;
    if (rawImageUrl === '__uploaded__') {
      dbImageUrl = uploadedDataUrl || '';   // data-URL → store in DB
    } else {
      dbImageUrl = rawImageUrl;             // plain URL or empty
    }

    const itemData = {
      name:        document.getElementById('item-name').value.trim(),
      category_id: parseInt(document.getElementById('item-category').value),
      price:       parseFloat(document.getElementById('item-price').value),
      description: document.getElementById('item-desc').value.trim(),
      image_url:   dbImageUrl,
      is_veg:      document.getElementById('item-veg').value === '1',
      is_available: true
    };
    if (!itemData.name || !itemData.category_id || !itemData.price) {
      showToast('Please fill all required fields', 'error'); return;
    }
    const result = id ? await API.updateMenuItem(parseInt(id), itemData) : await API.addMenuItem(itemData);
    if (result?.success) {
      // FIX: result.id may be undefined in mock path — fall back to Date.now()
      const savedId = id ? parseInt(id) : (result.id || Date.now());
      if (dbImageUrl && savedId) {
        // Always persist image in localStorage too (fast local read)
        ImageStore.save(savedId, dbImageUrl);
      } else if (!dbImageUrl && savedId) {
        ImageStore.remove(savedId);
      }
      ImageStore.clearTemp();
      showToast(id ? 'Item updated!' : 'Item added!', 'success');
      document.getElementById('menu-modal').classList.remove('open');
      await this.loadMenuItems();
    } else { showToast('Failed to save item', 'error'); }
  },

  async deleteItem(id) {
    if (!confirm('Delete this item?')) return;
    const result = await API.deleteMenuItem(id);
    if (result?.success) {
      ImageStore.remove(id); // Clean up stored image
      showToast('Item deleted', 'success');
      await this.loadMenuItems();
    }
  },


  // ── Kitchen Order Management ──────────────────────────────────
  kitchenOrders: [],
  kitchenFilter: 'all',
  kitchenPollInterval: null,

  async loadKitchenOrders() {
    this.kitchenOrders = await API.getKitchenOrders();
    this.renderKitchenOrders();
  },

  filterKitchen(filter, btn) {
    this.kitchenFilter = filter;
    document.querySelectorAll('.kitchen-tab').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    this.renderKitchenOrders();
  },

  renderKitchenOrders() {
    const container = document.getElementById('admin-kitchen-orders');
    if (!container) return;

    const all = this.kitchenOrders;
    const counts = {all: all.length, pending: 0, confirmed: 0, preparing: 0, ready: 0};
    all.forEach(o => { if (counts[o.status] !== undefined) counts[o.status]++; });

    Object.keys(counts).forEach(k => {
      const el = document.getElementById('kitchen-tab-' + k);
      if (el) el.textContent = counts[k];
    });
    const countEl = document.getElementById('admin-kitchen-count');
    if (countEl) countEl.textContent = all.filter(o => !['completed','cancelled'].includes(o.status)).length;

    const filtered = this.kitchenFilter === 'all' ? all : all.filter(o => o.status === this.kitchenFilter);

    if (!filtered.length) {
      const msg = this.kitchenFilter === 'all' ? 'No active orders. Kitchen is all clear!' : 'No ' + this.kitchenFilter + ' orders.';
      container.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">🍳</div><p>' + msg + '</p></div>';
      return;
    }
    container.innerHTML = filtered.map(order => this.renderKitchenCard(order)).join('');
  },

  renderKitchenCard(order) {
    const statusColors = {pending:'badge-gold', confirmed:'badge-blue', preparing:'badge-orange', ready:'badge-green', cancelled:'badge-red'};
    const nextStatus   = {pending:'confirmed', confirmed:'preparing', preparing:'ready', ready:'completed'};
    const nextLabel    = {pending:'✅ Accept', confirmed:'🍳 Start Cooking', preparing:'✔ Mark Ready', ready:'🚀 Complete'};
    const items        = order.items || [];
    const elapsed      = timeSince(order.created_at || new Date());

    const itemsHtml = items.map(i => '<li><span>' + (i.name || i.item_name) + '</span><span class="order-qty">×' + i.quantity + '</span></li>').join('');
    const notesHtml = order.notes ? '<div style="margin-top:8px;font-size:0.78rem;color:var(--text-muted);font-style:italic">📝 ' + order.notes + '</div>' : '';
    const nextBtn   = nextStatus[order.status]
      ? '<button class="status-btn" onclick="AdminModule.updateKitchenStatus(' + order.id + ',\'' + nextStatus[order.status] + '\')">' + nextLabel[order.status] + '</button>'
      : '';
    const cancelBtn = '<button class="status-btn" style="color:var(--red);border-color:rgba(224,92,92,0.3)" onclick="AdminModule.updateKitchenStatus(' + order.id + ',\'cancelled\')">✗ Cancel</button>';
    const statusBadge = statusColors[order.status] || 'badge-muted';
    const userInfo = order.user_name ? ' · ' + order.user_name : '';

    return '<div class="order-card fade-in" id="admin-order-' + order.id + '">' +
      '<div class="order-card-header">' +
        '<div>' +
          '<div class="order-table-no">Table ' + order.table_no + ' <span style="font-size:0.75rem;color:var(--text-muted);font-weight:400">— #' + order.id + '</span></div>' +
          '<div class="order-time">⏱ ' + elapsed + userInfo + '</div>' +
        '</div>' +
        '<span class="badge ' + statusBadge + '">' + order.status + '</span>' +
      '</div>' +
      '<div class="order-card-body">' +
        '<ul class="order-items-list">' + itemsHtml + '</ul>' +
        notesHtml +
        '<div class="status-btn-group">' + nextBtn + cancelBtn + '</div>' +
      '</div>' +
    '</div>';
  },

    async updateKitchenStatus(orderId, newStatus) {
    const result = await API.updateOrderStatus(orderId, newStatus);
    if (result?.success) {
      showToast(`Order #\${orderId} → \${newStatus}`, 'success', 2000);
      if (newStatus === 'completed' || newStatus === 'cancelled') {
        this.kitchenOrders = this.kitchenOrders.filter(o => o.id !== orderId);
      } else {
        const o = this.kitchenOrders.find(o => o.id === orderId);
        if (o) o.status = newStatus;
      }
      this.renderKitchenOrders();
      // Refresh dashboard pending count
      if (this.currentSection === 'kitchen') this.loadDashboard();
    }
  },

  startKitchenPolling() {
    if (this.kitchenPollInterval) clearInterval(this.kitchenPollInterval);
    this.kitchenPollInterval = setInterval(async () => {
      if (this.currentSection === 'kitchen') await this.loadKitchenOrders();
    }, 15000);
  },

  stopKitchenPolling() {
    if (this.kitchenPollInterval) clearInterval(this.kitchenPollInterval);
  },

  /** ADMIN ONLY — permanently remove a customer order */
  async deleteOrder(id) {
    if (!confirm('Permanently delete this order? This cannot be undone.')) return;
    const result = await API.deleteOrder(id);
    if (result?.success) {
      showToast('Order deleted', 'success');
      await this.loadOrders();
      await this.loadDashboard(); // refresh revenue after deletion
    } else {
      showToast('Failed to delete order', 'error');
    }
  }
};

// ═══════════════════════════════════════════════════════════════
// CASHIER MODULE
// ═══════════════════════════════════════════════════════════════
const CashierModule = {
  cart: {},
  menuItems: [],
  selectedPayment: 'cash',

  async init() {
    this.menuItems = await API.getMenuItems();
    await this.loadRevenue();
    this.renderMenu();
    this.bindPaymentMethods();
  },

  async loadRevenue() {
    const data = await API.getCashierRevenue();
    const set = (id,v) => { const el=document.getElementById(id); if(el) el.textContent=fmt(v); };
    set('c-daily', data.daily); set('c-weekly', data.weekly); set('c-monthly', data.monthly);
  },

  renderMenu() {
    const container = document.getElementById('cashier-menu-items');
    if (!container) return;
    const cats = {};
    this.menuItems.forEach(item => {
      if (!cats[item.category_name]) cats[item.category_name] = [];
      cats[item.category_name].push(item);
    });
    container.innerHTML = Object.entries(cats).map(([cat, items]) => `
      <div style="margin-bottom:24px">
        <h3 style="font-size:0.9rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:10px">${cat}</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px">
          ${items.map(item => `
            <button class="cashier-item-btn" data-id="${item.id}"
              style="padding:10px;background:var(--bg-surface);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);color:var(--text-primary);cursor:pointer;transition:var(--transition);text-align:left"
              onclick="CashierModule.addToCart(${item.id})"
              onmouseover="this.style.borderColor='var(--gold)'"
              onmouseout="this.style.borderColor='var(--border-subtle)'">
              <div style="font-size:0.85rem;font-weight:600">${item.name}</div>
              <div style="color:var(--gold);font-size:0.9rem;margin-top:4px">${fmt(item.price)}</div>
            </button>`).join('')}
        </div>
      </div>`).join('');
  },

  addToCart(itemId) {
    const item = this.menuItems.find(i => i.id === itemId);
    if (!item) return;
    if (this.cart[itemId]) this.cart[itemId].quantity++;
    else this.cart[itemId] = {...item, quantity: 1};
    this.renderBill();
  },

  removeFromCart(itemId) {
    delete this.cart[itemId];
    this.renderBill();
  },

  renderBill() {
    const list = document.getElementById('cashier-bill-items');
    const items = Object.values(this.cart);
    if (!list) return;

    if (!items.length) {
      list.innerHTML = '<div class="empty-state" style="padding:30px 0"><div class="empty-icon">🛒</div><p>Click items to add</p></div>';
    } else {
      list.innerHTML = items.map(i => `
        <div class="bill-item-row">
          <span class="bill-item-name">${i.quantity}× ${i.name}</span>
          <span class="bill-item-price">${fmt(i.price * i.quantity)}</span>
          <button class="bill-item-remove" onclick="CashierModule.removeFromCart(${i.id})">×</button>
        </div>`).join('');
    }

    const subtotal = items.reduce((s,i) => s + i.price * i.quantity, 0);
    const tax = +(subtotal * 0.05).toFixed(2);
    const total = +(subtotal + tax).toFixed(2);

    const set = (id,v) => { const el=document.getElementById(id); if(el) el.textContent=v; };
    set('c-subtotal', fmt(subtotal)); set('c-tax', fmt(tax)); set('c-total', fmt(total));
  },

  bindPaymentMethods() {
    document.querySelectorAll('#cashier-page .pay-method-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#cashier-page .pay-method-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.selectedPayment = btn.dataset.method;
      });
    });
    document.querySelector('#cashier-page .pay-method-btn')?.classList.add('selected');
  },

  openPayConfirm() {
    const items = Object.values(this.cart);
    if (!items.length) { showToast('Add items first', 'error'); return; }

    const totalEl = document.getElementById('c-total');
    const payTotal = totalEl?.textContent || '₹0.00';

    const modalTotal = document.getElementById('cashier-pay-total');
    if (modalTotal) modalTotal.textContent = payTotal;

    const methodEl = document.getElementById('cashier-pay-method');
    if (methodEl) methodEl.textContent = (this.selectedPayment || 'cash').toUpperCase();

    document.getElementById('cashier-pay-modal')?.classList.add('open');
  },

  async confirmPay() {
    document.getElementById('cashier-pay-modal')?.classList.remove('open');
    return await this.generateBill();
  },

  async generateBill() {
    const items = Object.values(this.cart);
    if (!items.length) { showToast('Add items first', 'error'); return; }
    const table = document.getElementById('cashier-table').value || 'Walk-in';
    const result = await API.quickBill({
      table_no: table,
      items: items.map(i => ({id: i.id, name: i.name, price: i.price, quantity: i.quantity})),
      payment_method: this.selectedPayment
    });
    if (result?.success) {
      showToast(`Bill generated! Total: ${fmt(result.total)}`, 'success');
      this.cart = {};
      this.renderBill();

      showToast('Payment successful ✅', 'success');

      // If backend returned receipt (itemized), show the same receipt modal as user flow
      if (result.receipt) {
        const order = result.receipt;
        const items = order.items || [];
        const subtotal = items.reduce((s,i) => s + parseFloat(i.subtotal || i.unit_price * i.quantity), 0);
        const tax = order.tax || +(subtotal * 0.05).toFixed(2);
        const total = order.total || +(subtotal + tax).toFixed(2);

        document.getElementById('receipt-content').innerHTML = `
          <div class="receipt">
            <div class="receipt-header">
              <div style="font-size:2rem">🍽️</div>
              <div class="receipt-restaurant">PlatePay Restaurant</div>
              <div class="receipt-sub">Powered by PlatePay</div>
              <div class="receipt-sub" style="margin-top:4px">${fmtDate(order.created_at || new Date())}</div>
            </div>
            <hr class="receipt-divider">
            <div class="receipt-row"><span>Order #${order.id || 'N/A'}</span><span>Table: ${order.table_no}</span></div>
            <div class="receipt-row"><span>Guest: Walk-in</span><span>—</span></div>
            <hr class="receipt-divider">
            ${items.map(i => `<div class="receipt-row"><span>${i.quantity}x ${i.item_name || i.name}</span><span>${fmt(i.subtotal || i.unit_price * i.quantity)}</span></div>`).join('')}
            <hr class="receipt-divider">
            <div class="receipt-row"><span>Subtotal</span><span>${fmt(subtotal)}</span></div>
            <div class="receipt-row"><span>GST (5%)</span><span>${fmt(tax)}</span></div>
            <div class="receipt-row total"><span>TOTAL</span><span>${fmt(total)}</span></div>
            <hr class="receipt-divider">
            <div class="receipt-row"><span>Payment</span><span>${(order.payment_method || '').toUpperCase()}</span></div>
            <div class="receipt-footer">
              <p>Thank you for dining with us! 🔤</p>
              <p>Visit us again soon</p>
            </div>
          </div>`;

        document.getElementById('receipt-modal').classList.add('open');
      }

      await this.loadRevenue();
    }

  }
};



// ═══════════════════════════════════════════════════════════════
// AUTH & ROUTING
// ═══════════════════════════════════════════════════════════════
const Auth = {
  sessions: {},

  async loginAdmin(username, password, role) {
    const user = await API.adminLogin(username, password);
    if (user && user.role === role) {
      this.sessions[role] = user;
      return user;
    }
    return null;
  },

  isLoggedIn(role) { return !!this.sessions[role]; }
};

// ═══════════════════════════════════════════════════════════════
// INITIALIZE
// ═══════════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', async () => {
  // Show user page by default
  Pages.show('user-page');

  // Nav buttons
  document.querySelectorAll('.nav-btn[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = btn.dataset.page;
      if (page === 'admin-page') { showAdminLoginIfNeeded(); }
      else if (page === 'cashier-page') { showCashierLoginIfNeeded(); }
      else { Pages.show(page); }
    });
  });

  // Initialize user module
  await UserModule.init();

  // Payment method selection (user module)
  document.querySelectorAll('#user-login-modal .pay-method-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#user-login-modal .pay-method-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      const upiBox = document.getElementById('upi-box');
      if (upiBox) upiBox.style.display = btn.dataset.method === 'upi' ? 'block' : 'none';
    });
  });

  // Modal close buttons
  document.querySelectorAll('.modal-close, [data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.modal-overlay')?.classList.remove('open');
    });
  });

  // Close modal on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.classList.remove('open');
    });
  });
});

function showAdminLoginIfNeeded() {
  if (Auth.isLoggedIn('admin')) {
    Pages.show('admin-page');
    AdminModule.init();
  } else {
    document.getElementById('admin-login-modal').classList.add('open');
  }
}

function showCashierLoginIfNeeded() {
  if (Auth.isLoggedIn('cashier')) {
    Pages.show('cashier-page');
    CashierModule.init();
  } else {
    document.getElementById('cashier-login-modal').classList.add('open');
  }
}


async function submitAdminLogin() {
  const u = document.getElementById('admin-username').value.trim();
  const p = document.getElementById('admin-password').value;
  const btn = document.getElementById('admin-login-btn');
  btn.disabled = true; btn.textContent = '⏳ Logging in...';
  const user = await Auth.loginAdmin(u, p, 'admin');
  btn.disabled = false; btn.textContent = 'Login';
  if (user) {
    document.getElementById('admin-login-modal').classList.remove('open');
    showStaffNavButtons();
    Pages.show('admin-page');
    await AdminModule.init();
    showToast('Welcome, Admin! 👋', 'success');
  } else { showToast('Invalid credentials', 'error'); }
}

async function submitCashierLogin() {
  const u = document.getElementById('cashier-username').value.trim();
  const p = document.getElementById('cashier-password').value;
  const user = await Auth.loginAdmin(u, p, 'cashier');
  if (user) {
    document.getElementById('cashier-login-modal').classList.remove('open');
    showStaffNavButtons();
    Pages.show('cashier-page');
    await CashierModule.init();
    showToast('Welcome, Cashier! 💰', 'success');
  } else { showToast('Invalid credentials', 'error'); }
}

