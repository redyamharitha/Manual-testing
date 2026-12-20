(() => {
  const state = {
    token: localStorage.getItem('cravedash_token') || null,
    user: null,
    cart: JSON.parse(localStorage.getItem('cravedash_cart') || '[]'),
    couponCode: localStorage.getItem('cravedash_coupon') || '',
    pricing: null,
    restaurants: [],
    categories: [],
    coupons: [],
    menuItems: [],
    addresses: [],
    selectedCategory: 'All',
    searchQuery: '',
    vegFilter: 'all',
    sortBy: 'rating',
    adminTab: 'orders'
  };

  const mainEl = document.getElementById('app-main');
  const modalRoot = document.getElementById('modal-root');
  const modalBody = document.getElementById('modal-body');
  const toastRoot = document.getElementById('toast-root');

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatMoney(num) {
    return `₹${Number(num || 0).toFixed(2)}`;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  function toast(message, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    toastRoot.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function saveCart() {
    localStorage.setItem('cravedash_cart', JSON.stringify(state.cart));
    localStorage.setItem('cravedash_coupon', state.couponCode || '');
    updateCartBadge();
  }

  function updateCartBadge() {
    const count = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cart-badge').textContent = String(count);
  }

  function openModal(html) {
    modalBody.innerHTML = html;
    modalRoot.classList.remove('hidden');
  }

  function closeModal() {
    modalRoot.classList.add('hidden');
    modalBody.innerHTML = '';
  }

  async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function updateAuthUI() {
    const guest = document.getElementById('auth-guest-actions');
    const userBox = document.getElementById('auth-user-actions');
    const navOrders = document.getElementById('nav-orders');
    const navProfile = document.getElementById('nav-profile');
    const navAdmin = document.getElementById('nav-admin');

    if (state.user) {
      guest.classList.add('hidden');
      userBox.classList.remove('hidden');
      document.getElementById('user-greeting').textContent = `Hi, ${state.user.name.split(' ')[0]}`;
      navOrders.classList.remove('hidden');
      navProfile.classList.remove('hidden');
      if (state.user.role === 'admin') navAdmin.classList.remove('hidden');
      else navAdmin.classList.add('hidden');
    } else {
      guest.classList.remove('hidden');
      userBox.classList.add('hidden');
      navOrders.classList.add('hidden');
      navProfile.classList.add('hidden');
      navAdmin.classList.add('hidden');
    }
  }

  function setActiveNav(route) {
    document.querySelectorAll('.nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.route === route);
    });
  }

  function statusBadge(status) {
    const slug = String(status || '').toLowerCase().replace(/\s+/g, '-');
    return `<span class="badge badge-${esc(slug)}">${esc(status)}</span>`;
  }

  async function refreshBaseData() {
    const [restRes, catRes, couponRes, menuRes] = await Promise.all([
      api('/api/restaurants'),
      api('/api/categories'),
      api('/api/coupons'),
      api('/api/menu')
    ]);
    state.restaurants = restRes.restaurants;
    state.categories = catRes.categories;
    state.coupons = couponRes.coupons;
    state.menuItems = menuRes.items;
  }

  async function initAuth() {
    if (!state.token) {
      state.user = null;
      updateAuthUI();
      return;
    }
    try {
      const data = await api('/api/auth/me');
      state.user = data.user;
    } catch {
      state.token = null;
      state.user = null;
      localStorage.removeItem('cravedash_token');
    }
    updateAuthUI();
  }

  function navigate(hash) {
    if (location.hash === hash) renderRoute();
    else location.hash = hash;
  }

  // ==================== AUTH MODALS ====================
  function showLoginModal() {
    openModal(`
      <h2>Log In to CraveDash</h2>
      <p class="muted small">Access saved addresses, checkout, and order tracking.</p>
      <div id="login-error" class="alert alert-error hidden"></div>
      <form id="login-form" novalidate>
        <div class="form-group">
          <label for="login-email">Email Address</label>
          <input class="form-control" id="login-email" type="email" placeholder="customer@cravedash.com" required />
        </div>
        <div class="form-group">
          <label for="login-password">Password</label>
          <input class="form-control" id="login-password" type="password" placeholder="Enter your password" required />
        </div>
        <button class="btn btn-primary btn-block" type="submit" id="login-submit">Log In</button>
      </form>
      <div style="display:flex;justify-content:space-between;margin-top:14px;font-size:0.88rem;">
        <a href="#" id="link-forgot-password">Forgot password?</a>
        <a href="#" id="link-switch-register">Create an account</a>
      </div>
    `);

    document.getElementById('link-forgot-password').onclick = (e) => { e.preventDefault(); showForgotPasswordModal(); };
    document.getElementById('link-switch-register').onclick = (e) => { e.preventDefault(); showRegisterModal(); };
    document.getElementById('login-form').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('login-error');
      errBox.classList.add('hidden');
      try {
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const data = await api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        state.token = data.token;
        state.user = data.user;
        localStorage.setItem('cravedash_token', data.token);
        updateAuthUI();
        closeModal();
        toast(`Welcome back, ${data.user.name}!`, 'success');
        renderRoute();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    };
  }

  function showRegisterModal() {
    openModal(`
      <h2>Create Account</h2>
      <p class="muted small">Join CraveDash to order from top local restaurants.</p>
      <div id="reg-error" class="alert alert-error hidden"></div>
      <form id="register-form" novalidate>
        <div class="form-group">
          <label for="reg-name">Full Name</label>
          <input class="form-control" id="reg-name" type="text" placeholder="Enter your full name" required />
        </div>
        <div class="form-group">
          <label for="reg-email">Email Address</label>
          <input class="form-control" id="reg-email" type="email" placeholder="you@example.com" required />
        </div>
        <div class="form-group">
          <label for="reg-phone">Phone Number</label>
          <input class="form-control" id="reg-phone" type="tel" placeholder="10-digit mobile number" maxlength="10" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="reg-password">Password</label>
            <input class="form-control" id="reg-password" type="password" placeholder="Min 6 characters" required />
          </div>
          <div class="form-group">
            <label for="reg-confirm">Confirm Password</label>
            <input class="form-control" id="reg-confirm" type="password" placeholder="Re-enter password" required />
          </div>
        </div>
        <button class="btn btn-primary btn-block" type="submit" id="reg-submit">Sign Up</button>
      </form>
      <p class="small muted" style="text-align:center;margin-top:14px;">
        Already have an account? <a href="#" id="link-switch-login">Log In</a>
      </p>
    `);

    document.getElementById('link-switch-login').onclick = (e) => { e.preventDefault(); showLoginModal(); };
    document.getElementById('register-form').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('reg-error');
      errBox.classList.add('hidden');
      try {
        const data = await api('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name: document.getElementById('reg-name').value.trim(),
            email: document.getElementById('reg-email').value.trim(),
            phone: document.getElementById('reg-phone').value.trim(),
            password: document.getElementById('reg-password').value,
            confirmPassword: document.getElementById('reg-confirm').value
          })
        });
        state.token = data.token;
        state.user = data.user;
        localStorage.setItem('cravedash_token', data.token);
        updateAuthUI();
        closeModal();
        toast('Account created successfully!', 'success');
        renderRoute();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    };
  }

  function showForgotPasswordModal() {
    openModal(`
      <h2>Forgot Password</h2>
      <p class="muted small">Enter your registered email to receive a local demo reset code.</p>
      <div id="fp-error" class="alert alert-error hidden"></div>
      <div id="fp-info" class="alert alert-info hidden"></div>
      <form id="fp-request-form" novalidate>
        <div class="form-group">
          <label for="fp-email">Registered Email</label>
          <input class="form-control" id="fp-email" type="email" placeholder="customer@cravedash.com" required />
        </div>
        <button class="btn btn-primary btn-block" type="submit" id="fp-request-btn">Get Reset Code</button>
      </form>
      <form id="fp-reset-form" class="hidden" style="margin-top:16px;" novalidate>
        <div class="form-group">
          <label for="fp-token">Reset Code</label>
          <input class="form-control" id="fp-token" type="text" placeholder="RST-XXXXXX" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="fp-new-password">New Password</label>
            <input class="form-control" id="fp-new-password" type="password" placeholder="Min 6 chars" required />
          </div>
          <div class="form-group">
            <label for="fp-confirm-password">Confirm Password</label>
            <input class="form-control" id="fp-confirm-password" type="password" placeholder="Confirm" required />
          </div>
        </div>
        <button class="btn btn-success btn-block" type="submit" id="fp-reset-btn">Reset Password</button>
      </form>
      <p class="small muted" style="text-align:center;margin-top:12px;">
        <a href="#" id="fp-back-login">Back to Log In</a>
      </p>
    `);

    document.getElementById('fp-back-login').onclick = (e) => { e.preventDefault(); showLoginModal(); };
    document.getElementById('fp-request-form').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('fp-error');
      const infoBox = document.getElementById('fp-info');
      errBox.classList.add('hidden');
      infoBox.classList.add('hidden');
      try {
        const data = await api('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: document.getElementById('fp-email').value.trim() })
        });
        infoBox.innerHTML = `${esc(data.message)}<br/><strong>Demo Reset Code:</strong> <code id="demo-reset-code">${esc(data.resetToken)}</code>`;
        infoBox.classList.remove('hidden');
        document.getElementById('fp-token').value = data.resetToken;
        document.getElementById('fp-reset-form').classList.remove('hidden');
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    };

    document.getElementById('fp-reset-form').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('fp-error');
      errBox.classList.add('hidden');
      try {
        const data = await api('/api/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            resetToken: document.getElementById('fp-token').value.trim(),
            newPassword: document.getElementById('fp-new-password').value,
            confirmPassword: document.getElementById('fp-confirm-password').value
          })
        });
        toast(data.message, 'success');
        showLoginModal();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    };
  }

  // ==================== CART LOGIC ====================
  function addToCart(item, qty = 1, note = '') {
    if (!item.available) {
      toast(`"${item.name}" is currently out of stock.`, 'error');
      return;
    }
    const existingRestId = state.cart.length ? state.cart[0].restaurantId : null;
    if (existingRestId && existingRestId !== item.restaurantId) {
      const replace = confirm('Your cart contains items from another restaurant. Replace cart with this item?');
      if (!replace) return;
      state.cart = [];
      state.couponCode = '';
    }
    const existing = state.cart.find((c) => c.menuItemId === item.id);
    if (existing) {
      const updated = existing.quantity + qty;
      if (updated > 20) {
        toast('Maximum quantity per item is 20.', 'error');
        return;
      }
      existing.quantity = updated;
      if (note) existing.note = note;
    } else {
      state.cart.push({
        menuItemId: item.id,
        restaurantId: item.restaurantId,
        restaurantName: item.restaurantName || '',
        name: item.name,
        price: item.price,
        emoji: item.emoji,
        isVeg: item.isVeg,
        quantity: qty,
        note: note || ''
      });
    }
    saveCart();
    toast(`Added "${item.name}" to cart.`, 'success');
  }

  function removeFromCart(menuItemId) {
    state.cart = state.cart.filter((c) => c.menuItemId !== menuItemId);
    if (!state.cart.length) state.couponCode = '';
    saveCart();
  }

  function updateCartQty(menuItemId, newQty) {
    const qty = Number(newQty);
    if (!Number.isInteger(qty) || qty < 1) {
      removeFromCart(menuItemId);
      return;
    }
    if (qty > 20) {
      toast('Maximum allowed quantity per item is 20.', 'error');
      return;
    }
    const item = state.cart.find((c) => c.menuItemId === menuItemId);
    if (item) {
      item.quantity = qty;
      saveCart();
    }
  }

  // ==================== DISH DETAILS MODAL ====================
  async function showDishModal(menuItemId) {
    try {
      const { item, restaurant } = await api(`/api/menu/${menuItemId}`);
      openModal(`
        <div style="display:flex;gap:16px;align-items:center;margin-bottom:14px;">
          <div class="dish-emoji" style="width:84px;height:84px;font-size:2.8rem;">${esc(item.emoji)}</div>
          <div>
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
              <span class="diet-dot ${item.isVeg ? '' : 'nonveg'}" title="${item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}"></span>
              <span class="badge badge-neutral">${esc(item.category)}</span>
              ${item.available ? '<span class="badge badge-open">Available</span>' : '<span class="badge badge-closed">Out of Stock</span>'}
            </div>
            <h2 style="margin:0;">${esc(item.name)}</h2>
            <div class="small muted">${esc(restaurant ? restaurant.name : '')} • ⭐ ${esc(item.rating)} • ⏱ ${esc(item.prepTime)}</div>
          </div>
        </div>
        <p>${esc(item.description)}</p>
        <div style="font-size:1.25rem;font-weight:800;margin:12px 0;">${formatMoney(item.price)}</div>
        <div class="form-group">
          <label for="dish-note">Special Cooking Instructions (Optional)</label>
          <input class="form-control" id="dish-note" type="text" maxlength="200" placeholder="e.g., Less spicy, no onions" />
        </div>
        <div style="display:flex;gap:12px;align-items:center;margin-top:16px;">
          <div class="qty-control">
            <button type="button" id="dish-qty-minus">-</button>
            <input type="number" id="dish-qty-input" value="1" min="1" max="20" />
            <button type="button" id="dish-qty-plus">+</button>
          </div>
          <button class="btn btn-primary" style="flex:1;" id="dish-add-btn" ${!item.available ? 'disabled' : ''}>
            ${item.available ? 'Add to Cart' : 'Currently Unavailable'}
          </button>
        </div>
      `);
      const qtyInput = document.getElementById('dish-qty-input');
      document.getElementById('dish-qty-minus').onclick = () => {
        qtyInput.value = String(Math.max(1, Number(qtyInput.value || 1) - 1));
      };
      document.getElementById('dish-qty-plus').onclick = () => {
        qtyInput.value = String(Math.min(20, Number(qtyInput.value || 1) + 1));
      };
      document.getElementById('dish-add-btn').onclick = () => {
        const qty = Math.max(1, Math.min(20, parseInt(qtyInput.value, 10) || 1));
        const note = document.getElementById('dish-note').value.trim();
        addToCart({ ...item, restaurantName: restaurant ? restaurant.name : '' }, qty, note);
        closeModal();
      };
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  // ==================== VIEWS ====================
  function renderDishCard(item) {
    return `
      <div class="dish-card" data-dish-id="${item.id}">
        <div class="dish-info">
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="diet-dot ${item.isVeg ? '' : 'nonveg'}"></span>
            <span class="small muted">${esc(item.category)}${item.restaurantName ? ` • ${esc(item.restaurantName)}` : ''}</span>
          </div>
          <h4 class="dish-title" data-open-dish="${item.id}">${esc(item.name)}</h4>
          <p class="small muted" style="margin:2px 0 8px;">${esc(item.description)}</p>
          <div style="margin-top:auto;display:flex;align-items:center;gap:10px;">
            <span class="price">${formatMoney(item.price)}</span>
            <span class="small muted">⭐ ${esc(item.rating)}</span>
            ${!item.available ? '<span class="badge badge-closed">Out of Stock</span>' : ''}
          </div>
        </div>
        <div class="dish-side">
          <div class="dish-emoji" data-open-dish="${item.id}">${esc(item.emoji)}</div>
          <button class="btn btn-primary btn-sm" data-add-dish="${item.id}" ${!item.available ? 'disabled' : ''}>
            ${item.available ? '+ Add' : 'N/A'}
          </button>
        </div>
      </div>
    `;
  }

  function bindDishEvents(container) {
    container.querySelectorAll('[data-open-dish]').forEach((el) => {
      el.onclick = () => showDishModal(Number(el.dataset.openDish));
    });
    container.querySelectorAll('[data-add-dish]').forEach((btn) => {
      btn.onclick = () => {
        const item = state.menuItems.find((m) => m.id === Number(btn.dataset.addDish));
        if (item) addToCart(item, 1);
      };
    });
  }

  async function renderHome() {
    setActiveNav('home');
    await refreshBaseData();
    const filteredDishes = state.menuItems.filter((item) => {
      const catOk = state.selectedCategory === 'All' || item.category === state.selectedCategory;
      const vegOk = state.vegFilter === 'all' || (state.vegFilter === 'veg' ? item.isVeg : !item.isVeg);
      const q = state.searchQuery.trim().toLowerCase();
      const searchOk = !q || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q) || item.restaurantName.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      return catOk && vegOk && searchOk;
    });

    mainEl.innerHTML = `
      <div class="container">
        <section class="hero">
          <div>
            <h1>Craving Something Delicious?</h1>
            <p>Order hot, fresh food from your favorite local kitchens — fast delivery, transparent pricing, and real-time order tracking.</p>
            <form class="hero-search" id="hero-search-form">
              <input id="hero-search-input" type="text" placeholder="Search dishes, cuisines, or restaurants..." value="${esc(state.searchQuery)}" />
              <button class="btn btn-primary" type="submit" id="hero-search-btn">Search</button>
            </form>
          </div>
          <div class="hero-stats">
            <div class="hero-stat-card"><strong>${state.restaurants.length}</strong><span>Top Kitchens</span></div>
            <div class="hero-stat-card"><strong>${state.menuItems.length}</strong><span>Fresh Dishes</span></div>
            <div class="hero-stat-card"><strong>25 min</strong><span>Avg. Delivery</span></div>
            <div class="hero-stat-card"><strong>4.6 ★</strong><span>Avg. Rating</span></div>
          </div>
        </section>

        <section class="section">
          <div class="section-header">
            <h2>Exclusive Offers</h2>
          </div>
          <div class="coupon-strip">
            ${state.coupons.map((c) => `
              <div class="coupon-card">
                <div>
                  <div class="coupon-code">${esc(c.code)}</div>
                  <div class="small muted">${esc(c.description)}</div>
                </div>
                <button class="btn btn-outline btn-sm" data-copy-coupon="${esc(c.code)}">Apply</button>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="section">
          <div class="section-header">
            <h2>Featured Restaurants</h2>
            <a href="#restaurants" class="btn btn-outline btn-sm">View All</a>
          </div>
          <div class="card-grid">
            ${state.restaurants.slice(0, 4).map((r) => `
              <div class="card restaurant-card" data-open-rest="${r.id}">
                <div class="restaurant-banner" style="background:${esc(r.accent)};">
                  <span>${esc(r.emoji)}</span>
                  <span class="badge ${r.isOpen ? 'badge-open' : 'badge-closed'}">${r.isOpen ? 'Open Now' : 'Closed'}</span>
                </div>
                <div class="card-body">
                  <h3 class="restaurant-title">${esc(r.name)}</h3>
                  <div class="small muted">${esc(r.cuisine)}</div>
                  <div class="meta-row">
                    <span>⭐ ${esc(r.rating)}</span>
                    <span>⏱ ${esc(r.deliveryTime)}</span>
                    <span>Min ₹${esc(r.minOrder)}</span>
                    <span>Fee ₹${esc(r.deliveryFee)}</span>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="section" id="browse-dishes">
          <div class="section-header">
            <h2>Browse Dishes by Category</h2>
            <div style="display:flex;gap:8px;align-items:center;">
              <select id="home-veg-filter" class="form-control" style="width:auto;padding:7px 10px;">
                <option value="all" ${state.vegFilter === 'all' ? 'selected' : ''}>All Dietary</option>
                <option value="veg" ${state.vegFilter === 'veg' ? 'selected' : ''}>Veg Only</option>
                <option value="nonveg" ${state.vegFilter === 'nonveg' ? 'selected' : ''}>Non-Veg Only</option>
              </select>
              ${(state.searchQuery || state.selectedCategory !== 'All' || state.vegFilter !== 'all') ? '<button class="btn btn-outline btn-sm" id="home-clear-filters">Clear</button>' : ''}
            </div>
          </div>

          <div class="category-chips" style="margin-bottom:18px;">
            <button class="chip ${state.selectedCategory === 'All' ? 'active' : ''}" data-cat="All">All (${state.menuItems.length})</button>
            ${state.categories.map((c) => `
              <button class="chip ${state.selectedCategory === c.name ? 'active' : ''}" data-cat="${esc(c.name)}">${esc(c.name)} (${c.count})</button>
            `).join('')}
          </div>

          ${filteredDishes.length ? `
            <div class="dish-grid">
              ${filteredDishes.map(renderDishCard).join('')}
            </div>
          ` : `
            <div class="empty-state">
              <div class="empty-icon">🔍</div>
              <h3>No dishes match your search</h3>
              <p class="muted">Try clearing your filters or searching for Biryani, Pizza, or Burger.</p>
              <button class="btn btn-primary btn-sm" id="empty-clear-btn">Show All Dishes</button>
            </div>
          `}
        </section>
      </div>
    `;

    document.getElementById('hero-search-form').onsubmit = (e) => {
      e.preventDefault();
      state.searchQuery = document.getElementById('hero-search-input').value;
      renderHome().then(() => {
        document.getElementById('browse-dishes')?.scrollIntoView({ behavior: 'smooth' });
      });
    };
    document.getElementById('home-veg-filter').onchange = (e) => {
      state.vegFilter = e.target.value;
      renderHome();
    };
    document.getElementById('home-clear-filters')?.addEventListener('click', () => {
      state.searchQuery = '';
      state.selectedCategory = 'All';
      state.vegFilter = 'all';
      renderHome();
    });
    document.getElementById('empty-clear-btn')?.addEventListener('click', () => {
      state.searchQuery = '';
      state.selectedCategory = 'All';
      state.vegFilter = 'all';
      renderHome();
    });
    mainEl.querySelectorAll('[data-cat]').forEach((chip) => {
      chip.onclick = () => {
        state.selectedCategory = chip.dataset.cat;
        renderHome();
      };
    });
    mainEl.querySelectorAll('[data-open-rest]').forEach((card) => {
      card.onclick = () => navigate(`#restaurant/${card.dataset.openRest}`);
    });
    mainEl.querySelectorAll('[data-copy-coupon]').forEach((btn) => {
      btn.onclick = () => {
        state.couponCode = btn.dataset.copyCoupon;
        saveCart();
        toast(`Coupon "${state.couponCode}" saved! Open cart to see your discount.`, 'success');
      };
    });
    bindDishEvents(mainEl);
  }

  async function renderRestaurants() {
    setActiveNav('restaurants');
    await refreshBaseData();
    const cuisines = [...new Set(state.restaurants.flatMap((r) => r.cuisine.split('&').map((s) => s.trim())))];

    mainEl.innerHTML = `
      <div class="container">
        <div class="section-header">
          <h2>All Restaurants</h2>
          <span class="muted small" id="rest-count">${state.restaurants.length} restaurants available</span>
        </div>
        <div class="filters-bar">
          <input id="rest-search" type="text" placeholder="Search by restaurant name, cuisine, or dish..." />
          <select id="rest-cuisine">
            <option value="all">All Cuisines</option>
            ${cuisines.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
          </select>
          <select id="rest-sort">
            <option value="rating">Sort: Highest Rated</option>
            <option value="deliveryFee">Sort: Lowest Delivery Fee</option>
            <option value="minOrder">Sort: Lowest Min Order</option>
          </select>
        </div>
        <div id="rest-results" class="card-grid"></div>
      </div>
    `;

    async function loadFiltered() {
      const q = document.getElementById('rest-search').value.trim();
      const cuisine = document.getElementById('rest-cuisine').value;
      const sort = document.getElementById('rest-sort').value;
      const params = new URLSearchParams();
      if (q) params.set('search', q);
      if (cuisine !== 'all') params.set('cuisine', cuisine);
      if (sort) params.set('sort', sort);
      const { restaurants } = await api(`/api/restaurants?${params.toString()}`);
      document.getElementById('rest-count').textContent = `${restaurants.length} restaurant(s) found`;
      const grid = document.getElementById('rest-results');
      if (!restaurants.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🍽️</div><h3>No restaurants found</h3><p class="muted">Try adjusting your search or cuisine filter.</p></div>`;
        return;
      }
      grid.innerHTML = restaurants.map((r) => `
        <div class="card restaurant-card" data-open-rest="${r.id}">
          <div class="restaurant-banner" style="background:${esc(r.accent)};">
            <span>${esc(r.emoji)}</span>
            <span class="badge ${r.isOpen ? 'badge-open' : 'badge-closed'}">${r.isOpen ? 'Open' : 'Closed'}</span>
          </div>
          <div class="card-body">
            <h3 class="restaurant-title">${esc(r.name)}</h3>
            <div class="small muted">${esc(r.cuisine)}</div>
            <p class="small" style="margin:8px 0;">${esc(r.description)}</p>
            <div class="meta-row">
              <span>⭐ ${esc(r.rating)}</span>
              <span>⏱ ${esc(r.deliveryTime)}</span>
              <span>Min ₹${esc(r.minOrder)}</span>
              <span>Fee ₹${esc(r.deliveryFee)}</span>
            </div>
          </div>
        </div>
      `).join('');
      grid.querySelectorAll('[data-open-rest]').forEach((card) => {
        card.onclick = () => navigate(`#restaurant/${card.dataset.openRest}`);
      });
    }

    document.getElementById('rest-search').oninput = loadFiltered;
    document.getElementById('rest-cuisine').onchange = loadFiltered;
    document.getElementById('rest-sort').onchange = loadFiltered;
    loadFiltered();
  }

  async function renderRestaurantDetail(id) {
    setActiveNav('restaurants');
    try {
      const { restaurant, menuItems } = await api(`/api/restaurants/${id}`);
      state.menuItems = state.menuItems.map((m) => (m.restaurantId === restaurant.id ? { ...m, ...menuItems.find((x) => x.id === m.id) } : m));
      for (const mi of menuItems) {
        if (!state.menuItems.some((m) => m.id === mi.id)) {
          state.menuItems.push({ ...mi, restaurantName: restaurant.name });
        }
      }
      mainEl.innerHTML = `
        <div class="container">
          <a href="#restaurants" class="btn btn-outline btn-sm" style="margin-bottom:14px;">← Back to Restaurants</a>
          <div class="rest-header">
            <div class="rest-header-left">
              <div class="rest-big-emoji" style="background:${esc(restaurant.accent)};">${esc(restaurant.emoji)}</div>
              <div>
                <h1 style="margin:0 0 4px;font-size:1.6rem;">${esc(restaurant.name)}</h1>
                <div class="muted">${esc(restaurant.cuisine)} • ${esc(restaurant.address)}</div>
                <div class="meta-row" style="padding-top:6px;">
                  <span class="badge ${restaurant.isOpen ? 'badge-open' : 'badge-closed'}">${restaurant.isOpen ? 'Open Now' : 'Currently Closed'}</span>
                  <span>⭐ ${esc(restaurant.rating)}</span>
                  <span>⏱ ${esc(restaurant.deliveryTime)}</span>
                  <span>Min Order ₹${esc(restaurant.minOrder)}</span>
                  <span>Delivery Fee ₹${esc(restaurant.deliveryFee)}</span>
                </div>
              </div>
            </div>
          </div>
          ${!restaurant.isOpen ? '<div class="alert alert-error">This restaurant is currently closed and not accepting orders.</div>' : ''}
          <div class="section-header">
            <h2>Menu (${menuItems.length} items)</h2>
          </div>
          <div class="dish-grid">
            ${menuItems.map((m) => renderDishCard({ ...m, restaurantName: restaurant.name })).join('')}
          </div>
        </div>
      `;
      bindDishEvents(mainEl);
    } catch (err) {
      mainEl.innerHTML = `<div class="container"><div class="alert alert-error">${esc(err.message)}</div><a href="#restaurants" class="btn btn-outline">Back</a></div>`;
    }
  }

  async function renderCart() {
    setActiveNav('');
    if (!state.cart.length) {
      mainEl.innerHTML = `
        <div class="container">
          <div class="empty-state">
            <div class="empty-icon">🛒</div>
            <h2>Your cart is empty</h2>
            <p class="muted">Add delicious dishes from our restaurants to get started.</p>
            <a href="#home" class="btn btn-primary">Explore Menu</a>
          </div>
        </div>
      `;
      return;
    }

    let pricing = null;
    let pricingError = null;
    try {
      pricing = await api('/api/pricing/calculate', {
        method: 'POST',
        body: JSON.stringify({
          items: state.cart.map((c) => ({ menuItemId: c.menuItemId, quantity: c.quantity, note: c.note })),
          couponCode: state.couponCode
        })
      });
      state.pricing = pricing;
    } catch (err) {
      pricingError = err.message;
    }

    mainEl.innerHTML = `
      <div class="container">
        <div class="section-header">
          <h2>Your Cart</h2>
          <button class="btn btn-danger-outline btn-sm" id="btn-clear-cart">Clear Cart</button>
        </div>
        ${pricingError ? `<div class="alert alert-error">${esc(pricingError)}</div>` : ''}
        <div class="two-col">
          <div class="panel">
            <h3>${pricing ? esc(pricing.restaurantName) : 'Cart Items'}</h3>
            ${state.cart.map((item) => `
              <div class="cart-item" data-cart-item="${item.menuItemId}">
                <div style="flex:1;">
                  <div style="display:flex;align-items:center;gap:6px;font-weight:700;">
                    <span class="diet-dot ${item.isVeg ? '' : 'nonveg'}"></span>
                    <span>${esc(item.name)}</span>
                  </div>
                  <div class="small muted">${formatMoney(item.price)} each${item.note ? ` • Note: ${esc(item.note)}` : ''}</div>
                </div>
                <div class="qty-control">
                  <button type="button" data-qty-dec="${item.menuItemId}">-</button>
                  <input type="number" min="1" max="20" value="${item.quantity}" data-qty-input="${item.menuItemId}" />
                  <button type="button" data-qty-inc="${item.menuItemId}">+</button>
                </div>
                <div style="min-width:80px;text-align:right;font-weight:700;">${formatMoney(item.price * item.quantity)}</div>
                <button class="btn btn-danger-outline btn-sm" data-remove-item="${item.menuItemId}" aria-label="Remove item">🗑️</button>
              </div>
            `).join('')}
          </div>

          <div class="panel">
            <h3>Bill Summary</h3>
            <div class="form-group">
              <label for="coupon-input">Apply Promo Code</label>
              <div style="display:flex;gap:8px;">
                <input class="form-control" id="coupon-input" type="text" placeholder="SAVE10 / FIRST50 / FEAST100" value="${esc(state.couponCode)}" />
                <button class="btn btn-outline btn-sm" id="btn-apply-coupon" type="button">Apply</button>
              </div>
              ${pricing && pricing.couponError ? `<div class="small" style="color:var(--danger);margin-top:4px;" id="coupon-error">${esc(pricing.couponError)}</div>` : ''}
              ${pricing && pricing.couponCode ? `<div class="small" style="color:var(--success);margin-top:4px;" id="coupon-success">Coupon "${esc(pricing.couponCode)}" applied! <a href="#" id="btn-remove-coupon">Remove</a></div>` : ''}
            </div>

            ${pricing ? `
              <div class="summary-row"><span>Item Subtotal</span><span id="sum-subtotal">${formatMoney(pricing.subtotal)}</span></div>
              ${pricing.discount > 0 ? `<div class="summary-row discount-text"><span>Promo Discount</span><span id="sum-discount">-${formatMoney(pricing.discount)}</span></div>` : ''}
              <div class="summary-row"><span>GST / Taxes (5%)</span><span id="sum-tax">${formatMoney(pricing.tax)}</span></div>
              <div class="summary-row"><span>Delivery Fee</span><span id="sum-delivery">${formatMoney(pricing.deliveryFee)}</span></div>
              <div class="summary-row total"><span>Grand Total</span><span id="sum-total">${formatMoney(pricing.total)}</span></div>
              ${pricing.subtotal < pricing.minOrder ? `<div class="alert alert-info" style="margin-top:12px;">Add ${formatMoney(pricing.minOrder - pricing.subtotal)} more to meet minimum order of ${formatMoney(pricing.minOrder)}.</div>` : ''}
              <button class="btn btn-primary btn-block" id="btn-proceed-checkout" style="margin-top:14px;" ${pricing.subtotal < pricing.minOrder ? 'disabled' : ''}>Proceed to Checkout</button>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-clear-cart').onclick = () => {
      state.cart = [];
      state.couponCode = '';
      saveCart();
      renderCart();
      toast('Cart cleared.', 'info');
    };
    document.getElementById('btn-apply-coupon').onclick = () => {
      state.couponCode = document.getElementById('coupon-input').value.trim().toUpperCase();
      saveCart();
      renderCart();
    };
    document.getElementById('btn-remove-coupon')?.addEventListener('click', (e) => {
      e.preventDefault();
      state.couponCode = '';
      saveCart();
      renderCart();
    });
    mainEl.querySelectorAll('[data-qty-dec]').forEach((b) => {
      b.onclick = () => {
        const id = Number(b.dataset.qtyDec);
        const item = state.cart.find((c) => c.menuItemId === id);
        if (item) { updateCartQty(id, item.quantity - 1); renderCart(); }
      };
    });
    mainEl.querySelectorAll('[data-qty-inc]').forEach((b) => {
      b.onclick = () => {
        const id = Number(b.dataset.qtyInc);
        const item = state.cart.find((c) => c.menuItemId === id);
        if (item) { updateCartQty(id, item.quantity + 1); renderCart(); }
      };
    });
    mainEl.querySelectorAll('[data-qty-input]').forEach((inp) => {
      inp.onchange = () => {
        updateCartQty(Number(inp.dataset.qtyInput), parseInt(inp.value, 10));
        renderCart();
      };
    });
    mainEl.querySelectorAll('[data-remove-item]').forEach((b) => {
      b.onclick = () => {
        removeFromCart(Number(b.dataset.removeItem));
        toast('Item removed from cart.', 'info');
        renderCart();
      };
    });
    document.getElementById('btn-proceed-checkout')?.addEventListener('click', () => {
      if (!state.user) {
        toast('Please log in to proceed to checkout.', 'info');
        showLoginModal();
        return;
      }
      navigate('#checkout');
    });
  }

  async function renderCheckout() {
    setActiveNav('');
    if (!state.user) {
      toast('Please log in to access checkout.', 'info');
      showLoginModal();
      navigate('#cart');
      return;
    }
    if (!state.cart.length) {
      navigate('#cart');
      return;
    }

    const [addrRes, pricing] = await Promise.all([
      api('/api/addresses'),
      api('/api/pricing/calculate', {
        method: 'POST',
        body: JSON.stringify({
          items: state.cart.map((c) => ({ menuItemId: c.menuItemId, quantity: c.quantity, note: c.note })),
          couponCode: state.couponCode
        })
      })
    ]);
    state.addresses = addrRes.addresses;
    const defaultAddr = state.addresses.find((a) => a.isDefault) || state.addresses[0];
    let selectedAddressId = defaultAddr ? defaultAddr.id : null;
    let paymentMethod = 'COD';

    mainEl.innerHTML = `
      <div class="container">
        <a href="#cart" class="btn btn-outline btn-sm" style="margin-bottom:14px;">← Back to Cart</a>
        <div class="two-col">
          <div>
            <div class="panel" style="margin-bottom:18px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                <h3 style="margin:0;">1. Delivery Address</h3>
                <button class="btn btn-outline btn-sm" id="btn-checkout-add-addr" type="button">+ New Address</button>
              </div>
              <div id="checkout-addresses">
                ${state.addresses.length ? state.addresses.map((a) => `
                  <label class="option-card ${a.id === selectedAddressId ? 'selected' : ''}" data-addr-card="${a.id}">
                    <input type="radio" name="addressId" value="${a.id}" ${a.id === selectedAddressId ? 'checked' : ''} />
                    <div>
                      <strong>${esc(a.label)} ${a.isDefault ? '<span class="badge badge-info">Default</span>' : ''}</strong>
                      <div class="small muted">${esc(a.line1)}, ${esc(a.city)}, ${esc(a.state)} - ${esc(a.pincode)}</div>
                    </div>
                  </label>
                `).join('') : '<div class="alert alert-info">No saved addresses yet. Please add one to place your order.</div>'}
              </div>
              <div class="form-group" style="margin-top:12px;">
                <label for="delivery-instructions">Delivery Instructions (Optional)</label>
                <input class="form-control" id="delivery-instructions" type="text" placeholder="e.g., Leave at the gate, ring bell twice" />
              </div>
            </div>

            <div class="panel">
              <h3>2. Payment Method <span class="badge badge-neutral">Simulated Demo</span></h3>
              <div id="checkout-error" class="alert alert-error hidden"></div>
              <label class="option-card selected" data-pay-card="COD">
                <input type="radio" name="paymentMethod" value="COD" checked />
                <div><strong>Cash on Delivery (COD)</strong><div class="small muted">Pay with cash or UPI upon delivery.</div></div>
              </label>
              <label class="option-card" data-pay-card="UPI">
                <input type="radio" name="paymentMethod" value="UPI" />
                <div><strong>UPI</strong><div class="small muted">Enter your UPI ID (e.g., haritha@okaxis).</div></div>
              </label>
              <div id="pay-upi-fields" class="hidden" style="margin:8px 0 12px 26px;">
                <input class="form-control" id="upi-id" type="text" placeholder="example@okaxis" />
              </div>
              <label class="option-card" data-pay-card="Card">
                <input type="radio" name="paymentMethod" value="Card" />
                <div><strong>Credit / Debit Card</strong><div class="small muted">Demo card form (no real charge).</div></div>
              </label>
              <div id="pay-card-fields" class="hidden" style="margin:8px 0 12px 26px;">
                <div class="form-group">
                  <input class="form-control" id="card-number" type="text" maxlength="19" placeholder="16-digit card number" />
                </div>
                <div class="form-row">
                  <input class="form-control" id="card-expiry" type="text" maxlength="5" placeholder="MM/YY" />
                  <input class="form-control" id="card-cvv" type="password" maxlength="4" placeholder="CVV" />
                </div>
              </div>
            </div>
          </div>

          <div class="panel">
            <h3>Order Summary</h3>
            <div class="small muted" style="margin-bottom:10px;">From <strong>${esc(pricing.restaurantName)}</strong></div>
            ${state.cart.map((c) => `
              <div class="summary-row">
                <span>${esc(c.name)} × ${c.quantity}</span>
                <span>${formatMoney(c.price * c.quantity)}</span>
              </div>
            `).join('')}
            <hr style="border:none;border-top:1px solid var(--border);margin:10px 0;" />
            <div class="summary-row"><span>Subtotal</span><span>${formatMoney(pricing.subtotal)}</span></div>
            ${pricing.discount > 0 ? `<div class="summary-row discount-text"><span>Discount (${esc(pricing.couponCode)})</span><span>-${formatMoney(pricing.discount)}</span></div>` : ''}
            <div class="summary-row"><span>GST (5%)</span><span>${formatMoney(pricing.tax)}</span></div>
            <div class="summary-row"><span>Delivery Fee</span><span>${formatMoney(pricing.deliveryFee)}</span></div>
            <div class="summary-row total"><span>Total Payable</span><span>${formatMoney(pricing.total)}</span></div>
            <button class="btn btn-primary btn-block" id="btn-place-order" style="margin-top:14px;">Place Order</button>
          </div>
        </div>
      </div>
    `;

    mainEl.querySelectorAll('[data-addr-card]').forEach((card) => {
      card.onclick = () => {
        selectedAddressId = Number(card.dataset.addrCard);
        mainEl.querySelectorAll('[data-addr-card]').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        card.querySelector('input').checked = true;
      };
    });

    mainEl.querySelectorAll('[data-pay-card]').forEach((card) => {
      card.onclick = () => {
        paymentMethod = card.dataset.payCard;
        mainEl.querySelectorAll('[data-pay-card]').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        card.querySelector('input').checked = true;
        document.getElementById('pay-upi-fields').classList.toggle('hidden', paymentMethod !== 'UPI');
        document.getElementById('pay-card-fields').classList.toggle('hidden', paymentMethod !== 'Card');
      };
    });

    document.getElementById('btn-checkout-add-addr').onclick = () => showAddressModal(null, () => renderCheckout());

    document.getElementById('btn-place-order').onclick = async () => {
      const errBox = document.getElementById('checkout-error');
      errBox.classList.add('hidden');
      try {
        const data = await api('/api/orders', {
          method: 'POST',
          body: JSON.stringify({
            items: state.cart.map((c) => ({ menuItemId: c.menuItemId, quantity: c.quantity, note: c.note })),
            couponCode: pricing.couponCode || '',
            addressId: selectedAddressId,
            paymentMethod,
            upiId: document.getElementById('upi-id')?.value || '',
            cardNumber: document.getElementById('card-number')?.value || '',
            cardExpiry: document.getElementById('card-expiry')?.value || '',
            cardCvv: document.getElementById('card-cvv')?.value || '',
            deliveryInstructions: document.getElementById('delivery-instructions').value.trim()
          })
        });
        state.cart = [];
        state.couponCode = '';
        saveCart();
        toast(data.message, 'success');
        navigate(`#order/${data.order.id}`);
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    };
  }

  async function renderOrders() {
    setActiveNav('orders');
    if (!state.user) {
      showLoginModal();
      return;
    }
    const { orders } = await api('/api/orders');
    mainEl.innerHTML = `
      <div class="container">
        <div class="section-header">
          <h2>My Orders</h2>
          <span class="muted small">${orders.length} order(s)</span>
        </div>
        ${orders.length ? `
          <div style="display:flex;flex-direction:column;gap:14px;">
            ${orders.map((o) => `
              <div class="panel">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                  <div>
                    <strong>${esc(o.id)}</strong> • ${esc(o.restaurantName)}
                    <div class="small muted">${formatDate(o.createdAt)} • ${esc(o.paymentMethod)} (${esc(o.paymentStatus)})</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:10px;">
                    ${statusBadge(o.status)}
                    <strong>${formatMoney(o.total)}</strong>
                    <a href="#order/${esc(o.id)}" class="btn btn-outline btn-sm">Track / Details</a>
                  </div>
                </div>
                <div class="small muted" style="margin-top:8px;">
                  ${o.items.map((i) => `${esc(i.name)} × ${i.quantity}`).join(', ')}
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-icon">📦</div>
            <h3>No orders yet</h3>
            <p class="muted">When you place an order, it will appear here with live tracking.</p>
            <a href="#home" class="btn btn-primary">Order Now</a>
          </div>
        `}
      </div>
    `;
  }

  async function renderOrderDetail(orderId) {
    setActiveNav('orders');
    if (!state.user) { showLoginModal(); return; }
    try {
      const { order } = await api(`/api/orders/${orderId}`);
      const steps = ['Placed', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered'];
      const currentIdx = steps.indexOf(order.status);
      const canCancel = ['Placed', 'Confirmed'].includes(order.status);

      mainEl.innerHTML = `
        <div class="container">
          <a href="#orders" class="btn btn-outline btn-sm" style="margin-bottom:14px;">← Back to My Orders</a>
          <div class="panel">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
              <div>
                <h2 style="margin:0;">Order ${esc(order.id)}</h2>
                <div class="muted small">${esc(order.restaurantName)} • Placed on ${formatDate(order.createdAt)}</div>
              </div>
              <div style="display:flex;align-items:center;gap:10px;">
                ${statusBadge(order.status)}
                ${canCancel ? `<button class="btn btn-danger-outline btn-sm" id="btn-cancel-order">Cancel Order</button>` : ''}
              </div>
            </div>

            ${order.status === 'Cancelled' ? `
              <div class="alert alert-error" style="margin-top:16px;">This order was cancelled.</div>
            ` : `
              <div class="stepper">
                ${steps.map((s, idx) => {
                  const hist = order.statusHistory.find((h) => h.status === s);
                  const cls = idx < currentIdx ? 'done' : idx === currentIdx ? 'current' : '';
                  return `<div class="step ${cls}"><div>${esc(s)}</div><div class="small">${hist ? formatDate(hist.time) : 'Pending'}</div></div>`;
                }).join('')}
              </div>
            `}

            <div class="two-col" style="margin-top:18px;">
              <div>
                <h3>Items Ordered</h3>
                ${order.items.map((i) => `
                  <div class="summary-row">
                    <span>${esc(i.name)} × ${i.quantity}${i.note ? ` <em class="muted">(${esc(i.note)})</em>` : ''}</span>
                    <span>${formatMoney(i.price * i.quantity)}</span>
                  </div>
                `).join('')}
                <hr style="border:none;border-top:1px solid var(--border);margin:10px 0;" />
                <div class="summary-row"><span>Subtotal</span><span>${formatMoney(order.subtotal)}</span></div>
                ${order.discount > 0 ? `<div class="summary-row discount-text"><span>Discount (${esc(order.couponCode || '')})</span><span>-${formatMoney(order.discount)}</span></div>` : ''}
                <div class="summary-row"><span>GST (5%)</span><span>${formatMoney(order.tax)}</span></div>
                <div class="summary-row"><span>Delivery Fee</span><span>${formatMoney(order.deliveryFee)}</span></div>
                <div class="summary-row total"><span>Total Paid</span><span>${formatMoney(order.total)}</span></div>
              </div>
              <div>
                <h3>Delivery & Payment</h3>
                <p class="small"><strong>Address (${esc(order.address.label)}):</strong><br/>
                  ${esc(order.address.line1)}, ${esc(order.address.city)}, ${esc(order.address.state)} - ${esc(order.address.pincode)}
                </p>
                <p class="small"><strong>Payment Method:</strong> ${esc(order.paymentMethod)} (${esc(order.paymentDetails)})<br/>
                  <strong>Payment Status:</strong> ${esc(order.paymentStatus)}
                </p>
                ${order.deliveryInstructions ? `<p class="small"><strong>Instructions:</strong> ${esc(order.deliveryInstructions)}</p>` : ''}
              </div>
            </div>
          </div>
        </div>
      `;

      document.getElementById('btn-cancel-order')?.addEventListener('click', async () => {
        if (!confirm(`Cancel order ${order.id}?`)) return;
        try {
          await api(`/api/orders/${order.id}/cancel`, { method: 'POST' });
          toast(`Order ${order.id} cancelled.`, 'info');
          renderOrderDetail(order.id);
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    } catch (err) {
      mainEl.innerHTML = `<div class="container"><div class="alert alert-error">${esc(err.message)}</div></div>`;
    }
  }

  function showAddressModal(addr, onSaved) {
    openModal(`
      <h2>${addr ? 'Edit Address' : 'Add New Address'}</h2>
      <div id="addr-error" class="alert alert-error hidden"></div>
      <form id="addr-form" novalidate>
        <div class="form-group">
          <label for="addr-label">Label</label>
          <select class="form-control" id="addr-label">
            <option value="Home" ${addr?.label === 'Home' ? 'selected' : ''}>Home</option>
            <option value="Work" ${addr?.label === 'Work' ? 'selected' : ''}>Work</option>
            <option value="Other" ${addr?.label === 'Other' ? 'selected' : ''}>Other</option>
          </select>
        </div>
        <div class="form-group">
          <label for="addr-line1">Street Address / Flat / Landmark</label>
          <input class="form-control" id="addr-line1" type="text" value="${esc(addr?.line1 || '')}" placeholder="Flat 3B, Jubilee Hills" required />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label for="addr-city">City</label>
            <input class="form-control" id="addr-city" type="text" value="${esc(addr?.city || '')}" required />
          </div>
          <div class="form-group">
            <label for="addr-state">State</label>
            <input class="form-control" id="addr-state" type="text" value="${esc(addr?.state || '')}" required />
          </div>
        </div>
        <div class="form-group">
          <label for="addr-pincode">Pincode (6 digits)</label>
          <input class="form-control" id="addr-pincode" type="text" maxlength="6" value="${esc(addr?.pincode || '')}" required />
        </div>
        <button class="btn btn-primary btn-block" type="submit" id="addr-save-btn">Save Address</button>
      </form>
    `);

    document.getElementById('addr-form').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('addr-error');
      errBox.classList.add('hidden');
      const payload = {
        label: document.getElementById('addr-label').value,
        line1: document.getElementById('addr-line1').value.trim(),
        city: document.getElementById('addr-city').value.trim(),
        state: document.getElementById('addr-state').value.trim(),
        pincode: document.getElementById('addr-pincode').value.trim()
      };
      try {
        if (addr) await api(`/api/addresses/${addr.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        else await api('/api/addresses', { method: 'POST', body: JSON.stringify(payload) });
        closeModal();
        toast('Address saved.', 'success');
        if (onSaved) onSaved();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    };
  }

  async function renderProfile() {
    setActiveNav('profile');
    if (!state.user) { showLoginModal(); return; }
    const { addresses } = await api('/api/addresses');
    state.addresses = addresses;

    mainEl.innerHTML = `
      <div class="container">
        <h2>My Profile & Addresses</h2>
        <div class="two-col">
          <div>
            <div class="panel" style="margin-bottom:18px;">
              <h3>Account Details</h3>
              <div id="prof-msg" class="alert hidden"></div>
              <form id="profile-form" novalidate>
                <div class="form-group">
                  <label>Email Address (Read-only)</label>
                  <input class="form-control" type="email" value="${esc(state.user.email)}" disabled />
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="prof-name">Full Name</label>
                    <input class="form-control" id="prof-name" type="text" value="${esc(state.user.name)}" />
                  </div>
                  <div class="form-group">
                    <label for="prof-phone">Phone Number</label>
                    <input class="form-control" id="prof-phone" type="tel" maxlength="10" value="${esc(state.user.phone)}" />
                  </div>
                </div>
                <button class="btn btn-primary" type="submit" id="prof-save-btn">Update Profile</button>
              </form>
            </div>

            <div class="panel">
              <h3>Change Password</h3>
              <div id="pwd-msg" class="alert hidden"></div>
              <form id="password-form" novalidate>
                <div class="form-group">
                  <label for="pwd-current">Current Password</label>
                  <input class="form-control" id="pwd-current" type="password" />
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label for="pwd-new">New Password</label>
                    <input class="form-control" id="pwd-new" type="password" />
                  </div>
                  <div class="form-group">
                    <label for="pwd-confirm">Confirm New Password</label>
                    <input class="form-control" id="pwd-confirm" type="password" />
                  </div>
                </div>
                <button class="btn btn-outline" type="submit" id="pwd-save-btn">Update Password</button>
              </form>
            </div>
          </div>

          <div class="panel">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <h3 style="margin:0;">Saved Addresses</h3>
              <button class="btn btn-primary btn-sm" id="btn-add-address">+ Add</button>
            </div>
            ${addresses.length ? addresses.map((a) => `
              <div class="option-card" style="flex-direction:column;gap:6px;cursor:default;">
                <div style="display:flex;justify-content:space-between;width:100%;align-items:center;">
                  <strong>${esc(a.label)} ${a.isDefault ? '<span class="badge badge-info">Default</span>' : ''}</strong>
                  <div style="display:flex;gap:6px;">
                    ${!a.isDefault ? `<button class="btn btn-outline btn-sm" data-default-addr="${a.id}">Set Default</button>` : ''}
                    <button class="btn btn-outline btn-sm" data-edit-addr="${a.id}">Edit</button>
                    <button class="btn btn-danger-outline btn-sm" data-del-addr="${a.id}">Delete</button>
                  </div>
                </div>
                <div class="small muted">${esc(a.line1)}, ${esc(a.city)}, ${esc(a.state)} - ${esc(a.pincode)}</div>
              </div>
            `).join('') : '<p class="muted small">No saved addresses yet.</p>'}
          </div>
        </div>
      </div>
    `;

    document.getElementById('profile-form').onsubmit = async (e) => {
      e.preventDefault();
      const box = document.getElementById('prof-msg');
      try {
        const data = await api('/api/auth/profile', {
          method: 'PUT',
          body: JSON.stringify({
            name: document.getElementById('prof-name').value.trim(),
            phone: document.getElementById('prof-phone').value.trim()
          })
        });
        state.user = data.user;
        updateAuthUI();
        box.className = 'alert alert-success';
        box.textContent = data.message;
      } catch (err) {
        box.className = 'alert alert-error';
        box.textContent = err.message;
      }
    };

    document.getElementById('password-form').onsubmit = async (e) => {
      e.preventDefault();
      const box = document.getElementById('pwd-msg');
      try {
        const data = await api('/api/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({
            currentPassword: document.getElementById('pwd-current').value,
            newPassword: document.getElementById('pwd-new').value,
            confirmPassword: document.getElementById('pwd-confirm').value
          })
        });
        box.className = 'alert alert-success';
        box.textContent = data.message;
        document.getElementById('password-form').reset();
      } catch (err) {
        box.className = 'alert alert-error';
        box.textContent = err.message;
      }
    };

    document.getElementById('btn-add-address').onclick = () => showAddressModal(null, () => renderProfile());
    mainEl.querySelectorAll('[data-edit-addr]').forEach((b) => {
      b.onclick = () => showAddressModal(addresses.find((a) => a.id === Number(b.dataset.editAddr)), () => renderProfile());
    });
    mainEl.querySelectorAll('[data-default-addr]').forEach((b) => {
      b.onclick = async () => {
        await api(`/api/addresses/${b.dataset.defaultAddr}/default`, { method: 'POST' });
        toast('Default address updated.', 'success');
        renderProfile();
      };
    });
    mainEl.querySelectorAll('[data-del-addr]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm('Delete this address?')) return;
        await api(`/api/addresses/${b.dataset.delAddr}`, { method: 'DELETE' });
        toast('Address deleted.', 'info');
        renderProfile();
      };
    });
  }

  // ==================== ADMIN ====================
  function showAdminRestModal(rest, onSaved) {
    openModal(`
      <h2>${rest ? 'Edit Restaurant' : 'Add Restaurant'}</h2>
      <div id="ar-err" class="alert alert-error hidden"></div>
      <form id="ar-form" novalidate>
        <div class="form-group">
          <label>Name</label>
          <input class="form-control" id="ar-name" value="${esc(rest?.name || '')}" />
        </div>
        <div class="form-row">
          <div class="form-group"><label>Cuisine</label><input class="form-control" id="ar-cuisine" value="${esc(rest?.cuisine || '')}" /></div>
          <div class="form-group"><label>Delivery Time</label><input class="form-control" id="ar-time" value="${esc(rest?.deliveryTime || '25-35 mins')}" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Delivery Fee (₹)</label><input class="form-control" id="ar-fee" type="number" value="${rest?.deliveryFee ?? 30}" /></div>
          <div class="form-group"><label>Min Order (₹)</label><input class="form-control" id="ar-min" type="number" value="${rest?.minOrder ?? 150}" /></div>
        </div>
        <div class="form-group"><label>Address</label><input class="form-control" id="ar-addr" value="${esc(rest?.address || 'Hyderabad')}" /></div>
        <div class="form-group"><label><input type="checkbox" id="ar-open" ${rest?.isOpen !== false ? 'checked' : ''} /> Open for orders</label></div>
        <button class="btn btn-primary btn-block" type="submit" id="ar-save">Save Restaurant</button>
      </form>
    `);
    document.getElementById('ar-form').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('ar-err');
      errBox.classList.add('hidden');
      const payload = {
        name: document.getElementById('ar-name').value.trim(),
        cuisine: document.getElementById('ar-cuisine').value.trim(),
        deliveryTime: document.getElementById('ar-time').value.trim(),
        deliveryFee: Number(document.getElementById('ar-fee').value),
        minOrder: Number(document.getElementById('ar-min').value),
        address: document.getElementById('ar-addr').value.trim(),
        isOpen: document.getElementById('ar-open').checked
      };
      try {
        if (rest) await api(`/api/admin/restaurants/${rest.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        else await api('/api/admin/restaurants', { method: 'POST', body: JSON.stringify(payload) });
        closeModal();
        toast('Restaurant saved.', 'success');
        onSaved();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    };
  }

  function showAdminMenuModal(item, restaurants, onSaved) {
    openModal(`
      <h2>${item ? 'Edit Menu Item' : 'Add Menu Item'}</h2>
      <div id="am-err" class="alert alert-error hidden"></div>
      <form id="am-form" novalidate>
        <div class="form-group">
          <label>Restaurant</label>
          <select class="form-control" id="am-rest" ${item ? 'disabled' : ''}>
            ${restaurants.map((r) => `<option value="${r.id}" ${item?.restaurantId === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Dish Name</label><input class="form-control" id="am-name" value="${esc(item?.name || '')}" /></div>
        <div class="form-row">
          <div class="form-group"><label>Category</label><input class="form-control" id="am-cat" value="${esc(item?.category || 'Biryani')}" /></div>
          <div class="form-group"><label>Price (₹)</label><input class="form-control" id="am-price" type="number" step="0.01" value="${item?.price ?? ''}" /></div>
        </div>
        <div class="form-group"><label>Description</label><textarea class="form-control" id="am-desc">${esc(item?.description || '')}</textarea></div>
        <div style="display:flex;gap:16px;margin-bottom:14px;">
          <label><input type="checkbox" id="am-veg" ${item?.isVeg ? 'checked' : ''} /> Vegetarian</label>
          <label><input type="checkbox" id="am-avail" ${item?.available !== false ? 'checked' : ''} /> Available</label>
        </div>
        <button class="btn btn-primary btn-block" type="submit" id="am-save">Save Menu Item</button>
      </form>
    `);
    document.getElementById('am-form').onsubmit = async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('am-err');
      errBox.classList.add('hidden');
      const payload = {
        restaurantId: Number(document.getElementById('am-rest').value),
        name: document.getElementById('am-name').value.trim(),
        category: document.getElementById('am-cat').value.trim(),
        price: Number(document.getElementById('am-price').value),
        description: document.getElementById('am-desc').value.trim(),
        isVeg: document.getElementById('am-veg').checked,
        available: document.getElementById('am-avail').checked
      };
      try {
        if (item) await api(`/api/admin/menu/${item.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        else await api('/api/admin/menu', { method: 'POST', body: JSON.stringify(payload) });
        closeModal();
        toast('Menu item saved.', 'success');
        onSaved();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    };
  }

  async function renderAdmin() {
    setActiveNav('admin');
    if (!state.user || state.user.role !== 'admin') {
      mainEl.innerHTML = `<div class="container"><div class="alert alert-error">Access denied. Admin privileges are required to view this page.</div><a href="#home" class="btn btn-outline">Go Home</a></div>`;
      return;
    }

    const [{ metrics }, { orders }] = await Promise.all([
      api('/api/admin/dashboard'),
      api('/api/admin/orders')
    ]);
    await refreshBaseData();

    mainEl.innerHTML = `
      <div class="container">
        <div class="section-header">
          <h2>Admin Dashboard</h2>
          <span class="badge badge-info">Administrator</span>
        </div>
        <div class="kpi-grid">
          <div class="kpi-card"><span>Total Orders</span><strong>${metrics.totalOrders}</strong></div>
          <div class="kpi-card"><span>Active Orders</span><strong>${metrics.activeOrders}</strong></div>
          <div class="kpi-card"><span>Total Revenue</span><strong>${formatMoney(metrics.revenue)}</strong></div>
          <div class="kpi-card"><span>Restaurants (Open)</span><strong>${metrics.openRestaurants}/${metrics.totalRestaurants}</strong></div>
          <div class="kpi-card"><span>Menu Items</span><strong>${metrics.totalMenuItems}</strong></div>
          <div class="kpi-card"><span>Customers</span><strong>${metrics.totalCustomers}</strong></div>
        </div>

        <div class="tab-bar">
          <button class="tab-btn ${state.adminTab === 'orders' ? 'active' : ''}" data-admin-tab="orders">Manage Orders</button>
          <button class="tab-btn ${state.adminTab === 'restaurants' ? 'active' : ''}" data-admin-tab="restaurants">Manage Restaurants</button>
          <button class="tab-btn ${state.adminTab === 'menu' ? 'active' : ''}" data-admin-tab="menu">Manage Menu Items</button>
        </div>

        <div class="panel" id="admin-tab-content"></div>
      </div>
    `;

    mainEl.querySelectorAll('[data-admin-tab]').forEach((b) => {
      b.onclick = () => { state.adminTab = b.dataset.adminTab; renderAdmin(); };
    });

    const content = document.getElementById('admin-tab-content');
    if (state.adminTab === 'orders') {
      const statuses = ['Placed', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'];
      content.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Order ID</th><th>Customer</th><th>Restaurant</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>
              ${orders.map((o) => `
                <tr>
                  <td><strong>${esc(o.id)}</strong></td>
                  <td>${esc(o.customerName)}<br/><span class="small muted">${esc(o.customerEmail)}</span></td>
                  <td>${esc(o.restaurantName)}</td>
                  <td>${formatMoney(o.total)}</td>
                  <td>${esc(o.paymentMethod)}</td>
                  <td>
                    <select class="form-control" style="padding:6px 8px;width:auto;" data-order-status="${esc(o.id)}">
                      ${statuses.map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      content.querySelectorAll('[data-order-status]').forEach((sel) => {
        sel.onchange = async () => {
          try {
            await api(`/api/admin/orders/${sel.dataset.orderStatus}/status`, {
              method: 'PATCH',
              body: JSON.stringify({ status: sel.value })
            });
            toast(`Order ${sel.dataset.orderStatus} updated to ${sel.value}.`, 'success');
            renderAdmin();
          } catch (err) {
            toast(err.message, 'error');
          }
        };
      });
    } else if (state.adminTab === 'restaurants') {
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 style="margin:0;">Restaurants</h3>
          <button class="btn btn-primary btn-sm" id="btn-admin-add-rest">+ Add Restaurant</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Name</th><th>Cuisine</th><th>Min Order</th><th>Fee</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${state.restaurants.map((r) => `
                <tr>
                  <td><strong>${esc(r.name)}</strong></td>
                  <td>${esc(r.cuisine)}</td>
                  <td>₹${esc(r.minOrder)}</td>
                  <td>₹${esc(r.deliveryFee)}</td>
                  <td><span class="badge ${r.isOpen ? 'badge-open' : 'badge-closed'}">${r.isOpen ? 'Open' : 'Closed'}</span></td>
                  <td style="white-space:nowrap;">
                    <button class="btn btn-outline btn-sm" data-edit-rest="${r.id}">Edit</button>
                    <button class="btn btn-danger-outline btn-sm" data-del-rest="${r.id}">Delete</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      document.getElementById('btn-admin-add-rest').onclick = () => showAdminRestModal(null, () => renderAdmin());
      content.querySelectorAll('[data-edit-rest]').forEach((b) => {
        b.onclick = () => showAdminRestModal(state.restaurants.find((r) => r.id === Number(b.dataset.editRest)), () => renderAdmin());
      });
      content.querySelectorAll('[data-del-rest]').forEach((b) => {
        b.onclick = async () => {
          if (!confirm('Delete this restaurant and all its menu items?')) return;
          await api(`/api/admin/restaurants/${b.dataset.delRest}`, { method: 'DELETE' });
          toast('Restaurant deleted.', 'info');
          renderAdmin();
        };
      });
    } else {
      content.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <h3 style="margin:0;">Menu Items</h3>
          <button class="btn btn-primary btn-sm" id="btn-admin-add-menu">+ Add Menu Item</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Dish</th><th>Restaurant</th><th>Category</th><th>Price</th><th>Type</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              ${state.menuItems.map((m) => `
                <tr>
                  <td><strong>${esc(m.name)}</strong></td>
                  <td>${esc(m.restaurantName)}</td>
                  <td>${esc(m.category)}</td>
                  <td>${formatMoney(m.price)}</td>
                  <td>${m.isVeg ? 'Veg' : 'Non-Veg'}</td>
                  <td><span class="badge ${m.available ? 'badge-open' : 'badge-closed'}">${m.available ? 'Available' : 'Out of Stock'}</span></td>
                  <td style="white-space:nowrap;">
                    <button class="btn btn-outline btn-sm" data-edit-menu="${m.id}">Edit</button>
                    <button class="btn btn-danger-outline btn-sm" data-del-menu="${m.id}">Delete</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      document.getElementById('btn-admin-add-menu').onclick = () => showAdminMenuModal(null, state.restaurants, () => renderAdmin());
      content.querySelectorAll('[data-edit-menu]').forEach((b) => {
        b.onclick = () => showAdminMenuModal(state.menuItems.find((m) => m.id === Number(b.dataset.editMenu)), state.restaurants, () => renderAdmin());
      });
      content.querySelectorAll('[data-del-menu]').forEach((b) => {
        b.onclick = async () => {
          if (!confirm('Delete this menu item?')) return;
          await api(`/api/admin/menu/${b.dataset.delMenu}`, { method: 'DELETE' });
          toast('Menu item deleted.', 'info');
          renderAdmin();
        };
      });
    }
  }

  // ==================== ROUTER ====================
  async function renderRoute() {
    const hash = location.hash || '#home';
    try {
      if (hash === '#home' || hash === '#') return await renderHome();
      if (hash === '#restaurants') return await renderRestaurants();
      if (hash.startsWith('#restaurant/')) return await renderRestaurantDetail(Number(hash.split('/')[1]));
      if (hash === '#cart') return await renderCart();
      if (hash === '#checkout') return await renderCheckout();
      if (hash === '#orders') return await renderOrders();
      if (hash.startsWith('#order/')) return await renderOrderDetail(hash.split('/')[1]);
      if (hash === '#profile') return await renderProfile();
      if (hash === '#admin') return await renderAdmin();
      return await renderHome();
    } catch (err) {
      mainEl.innerHTML = `<div class="container"><div class="alert alert-error">Failed to load view: ${esc(err.message)}</div></div>`;
    }
  }

  // ==================== GLOBAL EVENTS ====================
  document.getElementById('modal-close').onclick = closeModal;
  modalRoot.onclick = (e) => { if (e.target === modalRoot) closeModal(); };
  document.getElementById('btn-open-login').onclick = showLoginModal;
  document.getElementById('btn-open-register').onclick = showRegisterModal;
  document.getElementById('btn-open-cart').onclick = () => navigate('#cart');
  document.getElementById('btn-logout').onclick = async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch {}
    state.token = null;
    state.user = null;
    localStorage.removeItem('cravedash_token');
    updateAuthUI();
    toast('Logged out successfully.', 'info');
    navigate('#home');
  };
  window.addEventListener('hashchange', renderRoute);

  (async () => {
    updateCartBadge();
    await initAuth();
    await renderRoute();
  })();
})();
