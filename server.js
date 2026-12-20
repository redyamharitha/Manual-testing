const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');
const { createSeedData, hashPassword } = require('./data/seed');

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = path.join(__dirname, 'data', 'db.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

const ORDER_STATUSES = ['Placed', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'];
const TAX_RATE = 0.05;

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  const candidate = crypto.scryptSync(String(password), salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (candidate.length !== original.length) return false;
  return crypto.timingSafeEqual(candidate, original);
}

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  const cookieHeader = req.headers.cookie || '';
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === 'cravedash_token') return decodeURIComponent(rest.join('='));
  }
  return null;
}

function getCurrentUser(db, req) {
  const token = getAuthToken(req);
  if (!token || !db.sessions[token]) return null;
  const session = db.sessions[token];
  const user = db.users.find((u) => u.id === session.userId);
  return user || null;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function isValidPhone(phone) {
  return /^[6-9]\d{9}$/.test(String(phone || '').trim());
}

function isValidPincode(pincode) {
  return /^\d{6}$/.test(String(pincode || '').trim());
}

function calculateOrderTotals(db, itemsInput, couponCode) {
  if (!Array.isArray(itemsInput) || itemsInput.length === 0) {
    return { error: 'Cart is empty. Please add at least one item.' };
  }

  let restaurant = null;
  let subtotal = 0;
  const normalizedItems = [];

  for (const entry of itemsInput) {
    const menuItem = db.menuItems.find((m) => m.id === Number(entry.menuItemId));
    if (!menuItem) {
      return { error: `Menu item #${entry.menuItemId} not found.` };
    }
    if (!menuItem.available) {
      return { error: `"${menuItem.name}" is currently unavailable.` };
    }
    const qty = Number(entry.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
      return { error: `Quantity for "${menuItem.name}" must be an integer between 1 and 20.` };
    }
    const itemRestaurant = db.restaurants.find((r) => r.id === menuItem.restaurantId);
    if (!itemRestaurant) {
      return { error: `Restaurant for "${menuItem.name}" not found.` };
    }
    if (!restaurant) {
      restaurant = itemRestaurant;
    } else if (restaurant.id !== itemRestaurant.id) {
      return { error: 'All items in a single order must belong to the same restaurant.' };
    }
    const lineTotal = roundMoney(menuItem.price * qty);
    subtotal = roundMoney(subtotal + lineTotal);
    normalizedItems.push({
      menuItemId: menuItem.id,
      name: menuItem.name,
      price: menuItem.price,
      quantity: qty,
      lineTotal,
      note: String(entry.note || '').trim().slice(0, 200)
    });
  }

  const deliveryFee = restaurant ? restaurant.deliveryFee : 0;
  let discount = 0;
  let appliedCoupon = null;
  let couponError = null;

  if (couponCode && String(couponCode).trim()) {
    const code = String(couponCode).trim().toUpperCase();
    const coupon = db.coupons.find((c) => c.code === code && c.active);
    if (!coupon) {
      couponError = `Coupon "${code}" is invalid or expired.`;
    } else if (subtotal < coupon.minOrder) {
      couponError = `Minimum order of Rs.${coupon.minOrder} required for coupon "${code}".`;
    } else {
      if (coupon.type === 'percent') {
        discount = Math.min(roundMoney((subtotal * coupon.value) / 100), coupon.maxDiscount);
      } else {
        discount = Math.min(coupon.value, subtotal);
      }
      appliedCoupon = coupon.code;
    }
  }

  const taxableAmount = Math.max(0, roundMoney(subtotal - discount));
  const tax = roundMoney(taxableAmount * TAX_RATE);
  const total = roundMoney(taxableAmount + tax + deliveryFee);

  return {
    restaurant,
    items: normalizedItems,
    subtotal,
    deliveryFee,
    tax,
    discount,
    couponCode: appliedCoupon,
    couponError,
    total
  };
}

async function handleApi(req, res, url) {
  const method = req.method;
  const pathname = url.pathname;
  const db = loadDb();

  try {
    // Health
    if (method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { status: 'ok', app: 'CraveDash', timestamp: new Date().toISOString() });
    }

    // AUTH: Register
    if (method === 'POST' && pathname === '/api/auth/register') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').trim();
      const password = String(body.password || '');
      const confirmPassword = String(body.confirmPassword || '');

      if (name.length < 2) return sendJson(res, 400, { error: 'Full name must be at least 2 characters.' });
      if (!isValidEmail(email)) return sendJson(res, 400, { error: 'Please enter a valid email address.' });
      if (!isValidPhone(phone)) return sendJson(res, 400, { error: 'Please enter a valid 10-digit Indian mobile number starting with 6-9.' });
      if (password.length < 6) return sendJson(res, 400, { error: 'Password must be at least 6 characters long.' });
      if (password !== confirmPassword) return sendJson(res, 400, { error: 'Password and confirm password do not match.' });
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return sendJson(res, 409, { error: 'An account with this email already exists.' });
      }

      const newUser = {
        id: db.meta.nextUserId++,
        name,
        email,
        phone,
        passwordHash: hashPassword(password),
        role: 'customer',
        createdAt: new Date().toISOString()
      };
      db.users.push(newUser);
      const token = crypto.randomBytes(24).toString('hex');
      db.sessions[token] = { userId: newUser.id, createdAt: new Date().toISOString() };
      saveDb(db);
      return sendJson(res, 201, { token, user: sanitizeUser(newUser), message: 'Account created successfully.' });
    }

    // AUTH: Login
    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!email || !password) {
        return sendJson(res, 400, { error: 'Email and password are required.' });
      }
      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return sendJson(res, 401, { error: 'Invalid email or password.' });
      }
      const token = crypto.randomBytes(24).toString('hex');
      db.sessions[token] = { userId: user.id, createdAt: new Date().toISOString() };
      saveDb(db);
      return sendJson(res, 200, { token, user: sanitizeUser(user), message: 'Login successful.' });
    }

    // AUTH: Logout
    if (method === 'POST' && pathname === '/api/auth/logout') {
      const token = getAuthToken(req);
      if (token && db.sessions[token]) {
        delete db.sessions[token];
        saveDb(db);
      }
      return sendJson(res, 200, { message: 'Logged out successfully.' });
    }

    // AUTH: Me
    if (method === 'GET' && pathname === '/api/auth/me') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Not authenticated.' });
      return sendJson(res, 200, { user: sanitizeUser(user) });
    }

    // AUTH: Update Profile
    if (method === 'PUT' && pathname === '/api/auth/profile') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Please log in to update your profile.' });
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      if (name.length < 2) return sendJson(res, 400, { error: 'Full name must be at least 2 characters.' });
      if (!isValidPhone(phone)) return sendJson(res, 400, { error: 'Please enter a valid 10-digit mobile number starting with 6-9.' });
      user.name = name;
      user.phone = phone;
      saveDb(db);
      return sendJson(res, 200, { user: sanitizeUser(user), message: 'Profile updated successfully.' });
    }

    // AUTH: Change Password
    if (method === 'POST' && pathname === '/api/auth/change-password') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Please log in first.' });
      const body = await readJsonBody(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      const confirmPassword = String(body.confirmPassword || '');

      if (!verifyPassword(currentPassword, user.passwordHash)) {
        return sendJson(res, 400, { error: 'Current password is incorrect.' });
      }
      if (newPassword.length < 6) {
        return sendJson(res, 400, { error: 'New password must be at least 6 characters.' });
      }
      if (newPassword !== confirmPassword) {
        return sendJson(res, 400, { error: 'New password and confirmation do not match.' });
      }
      user.passwordHash = hashPassword(newPassword);
      saveDb(db);
      return sendJson(res, 200, { message: 'Password updated successfully.' });
    }

    // AUTH: Forgot Password (Demo local reset token flow)
    if (method === 'POST' && pathname === '/api/auth/forgot-password') {
      const body = await readJsonBody(req);
      const email = String(body.email || '').trim().toLowerCase();
      if (!isValidEmail(email)) return sendJson(res, 400, { error: 'Please enter a valid email address.' });
      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user) {
        return sendJson(res, 404, { error: 'No account found with this email address.' });
      }
      const resetToken = `RST-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      db.resetTokens[resetToken] = {
        userId: user.id,
        email: user.email,
        expiresAt: Date.now() + 15 * 60 * 1000
      };
      saveDb(db);
      return sendJson(res, 200, {
        message: 'Demo password reset code generated (SMTP is disabled in local mode).',
        resetToken,
        expiresInMinutes: 15
      });
    }

    // AUTH: Reset Password
    if (method === 'POST' && pathname === '/api/auth/reset-password') {
      const body = await readJsonBody(req);
      const token = String(body.resetToken || '').trim().toUpperCase();
      const newPassword = String(body.newPassword || '');
      const confirmPassword = String(body.confirmPassword || '');

      const record = db.resetTokens[token];
      if (!record || record.expiresAt < Date.now()) {
        return sendJson(res, 400, { error: 'Invalid or expired reset code.' });
      }
      if (newPassword.length < 6) {
        return sendJson(res, 400, { error: 'New password must be at least 6 characters.' });
      }
      if (newPassword !== confirmPassword) {
        return sendJson(res, 400, { error: 'New password and confirmation do not match.' });
      }
      const user = db.users.find((u) => u.id === record.userId);
      if (!user) return sendJson(res, 404, { error: 'Account not found.' });
      user.passwordHash = hashPassword(newPassword);
      delete db.resetTokens[token];
      saveDb(db);
      return sendJson(res, 200, { message: 'Password reset successful. You can now log in.' });
    }

    // RESTAURANTS: List
    if (method === 'GET' && pathname === '/api/restaurants') {
      const search = (url.searchParams.get('search') || '').trim().toLowerCase();
      const cuisine = (url.searchParams.get('cuisine') || '').trim().toLowerCase();
      const sort = (url.searchParams.get('sort') || '').trim();

      let list = db.restaurants.slice();
      if (search) {
        list = list.filter((r) => {
          const nameMatch = r.name.toLowerCase().includes(search) || r.cuisine.toLowerCase().includes(search);
          const dishMatch = db.menuItems.some((m) => m.restaurantId === r.id && m.name.toLowerCase().includes(search));
          return nameMatch || dishMatch;
        });
      }
      if (cuisine && cuisine !== 'all') {
        list = list.filter((r) => r.cuisine.toLowerCase().includes(cuisine));
      }
      if (sort === 'rating') list.sort((a, b) => b.rating - a.rating);
      else if (sort === 'deliveryFee') list.sort((a, b) => a.deliveryFee - b.deliveryFee);
      else if (sort === 'minOrder') list.sort((a, b) => a.minOrder - b.minOrder);

      return sendJson(res, 200, { restaurants: list });
    }

    // RESTAURANTS: Details + Menu
    const restaurantMatch = pathname.match(/^\/api\/restaurants\/(\d+)$/);
    if (method === 'GET' && restaurantMatch) {
      const id = Number(restaurantMatch[1]);
      const restaurant = db.restaurants.find((r) => r.id === id);
      if (!restaurant) return sendJson(res, 404, { error: 'Restaurant not found.' });
      const menuItems = db.menuItems.filter((m) => m.restaurantId === id);
      return sendJson(res, 200, { restaurant, menuItems });
    }

    // CATEGORIES
    if (method === 'GET' && pathname === '/api/categories') {
      const counts = {};
      for (const item of db.menuItems) {
        counts[item.category] = (counts[item.category] || 0) + 1;
      }
      const categories = Object.entries(counts).map(([name, count]) => ({ name, count }));
      return sendJson(res, 200, { categories });
    }

    // MENU: Search & Filter
    if (method === 'GET' && pathname === '/api/menu') {
      const search = (url.searchParams.get('search') || '').trim().toLowerCase();
      const category = (url.searchParams.get('category') || '').trim().toLowerCase();
      const veg = url.searchParams.get('veg');
      const restaurantId = url.searchParams.get('restaurantId');

      let items = db.menuItems.map((m) => {
        const rest = db.restaurants.find((r) => r.id === m.restaurantId);
        return {
          ...m,
          restaurantName: rest ? rest.name : 'Unknown',
          restaurantOpen: rest ? rest.isOpen : false,
          deliveryFee: rest ? rest.deliveryFee : 0
        };
      });

      if (restaurantId) items = items.filter((m) => m.restaurantId === Number(restaurantId));
      if (category && category !== 'all') items = items.filter((m) => m.category.toLowerCase() === category);
      if (veg === 'true') items = items.filter((m) => m.isVeg === true);
      if (veg === 'false') items = items.filter((m) => m.isVeg === false);
      if (search) {
        items = items.filter((m) =>
          m.name.toLowerCase().includes(search) ||
          m.description.toLowerCase().includes(search) ||
          m.category.toLowerCase().includes(search) ||
          m.restaurantName.toLowerCase().includes(search)
        );
      }

      return sendJson(res, 200, { items });
    }

    // MENU: Single Dish Details
    const menuMatch = pathname.match(/^\/api\/menu\/(\d+)$/);
    if (method === 'GET' && menuMatch) {
      const id = Number(menuMatch[1]);
      const item = db.menuItems.find((m) => m.id === id);
      if (!item) return sendJson(res, 404, { error: 'Menu item not found.' });
      const restaurant = db.restaurants.find((r) => r.id === item.restaurantId);
      return sendJson(res, 200, { item, restaurant });
    }

    // COUPONS
    if (method === 'GET' && pathname === '/api/coupons') {
      return sendJson(res, 200, { coupons: db.coupons.filter((c) => c.active) });
    }

    // PRICING: Calculate cart totals
    if (method === 'POST' && pathname === '/api/pricing/calculate') {
      const body = await readJsonBody(req);
      const calc = calculateOrderTotals(db, body.items, body.couponCode);
      if (calc.error) return sendJson(res, 400, { error: calc.error });
      return sendJson(res, 200, {
        restaurantId: calc.restaurant.id,
        restaurantName: calc.restaurant.name,
        minOrder: calc.restaurant.minOrder,
        subtotal: calc.subtotal,
        deliveryFee: calc.deliveryFee,
        tax: calc.tax,
        discount: calc.discount,
        couponCode: calc.couponCode,
        couponError: calc.couponError,
        total: calc.total
      });
    }

    // ADDRESSES
    if (pathname === '/api/addresses' && method === 'GET') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Please log in to view addresses.' });
      const addresses = db.addresses.filter((a) => a.userId === user.id);
      return sendJson(res, 200, { addresses });
    }

    if (pathname === '/api/addresses' && method === 'POST') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Please log in to add an address.' });
      const body = await readJsonBody(req);
      const label = String(body.label || 'Home').trim();
      const line1 = String(body.line1 || '').trim();
      const city = String(body.city || '').trim();
      const state = String(body.state || '').trim();
      const pincode = String(body.pincode || '').trim();
      const isDefault = Boolean(body.isDefault);

      if (line1.length < 5) return sendJson(res, 400, { error: 'Street address must be at least 5 characters.' });
      if (city.length < 2) return sendJson(res, 400, { error: 'City is required.' });
      if (state.length < 2) return sendJson(res, 400, { error: 'State is required.' });
      if (!isValidPincode(pincode)) return sendJson(res, 400, { error: 'Pincode must be a valid 6-digit number.' });

      const userAddresses = db.addresses.filter((a) => a.userId === user.id);
      const makeDefault = isDefault || userAddresses.length === 0;
      if (makeDefault) {
        for (const a of userAddresses) a.isDefault = false;
      }

      const addr = {
        id: db.meta.nextAddressId++,
        userId: user.id,
        label,
        line1,
        city,
        state,
        pincode,
        isDefault: makeDefault
      };
      db.addresses.push(addr);
      saveDb(db);
      return sendJson(res, 201, { address: addr, message: 'Address saved successfully.' });
    }

    const addressDefaultMatch = pathname.match(/^\/api\/addresses\/(\d+)\/default$/);
    if (method === 'POST' && addressDefaultMatch) {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
      const id = Number(addressDefaultMatch[1]);
      const addr = db.addresses.find((a) => a.id === id && a.userId === user.id);
      if (!addr) return sendJson(res, 404, { error: 'Address not found.' });
      for (const a of db.addresses.filter((x) => x.userId === user.id)) {
        a.isDefault = a.id === id;
      }
      saveDb(db);
      return sendJson(res, 200, { message: 'Default address updated.', address: addr });
    }

    const addressMatch = pathname.match(/^\/api\/addresses\/(\d+)$/);
    if (addressMatch && method === 'PUT') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
      const id = Number(addressMatch[1]);
      const addr = db.addresses.find((a) => a.id === id && a.userId === user.id);
      if (!addr) return sendJson(res, 404, { error: 'Address not found.' });
      const body = await readJsonBody(req);
      const label = String(body.label || addr.label).trim();
      const line1 = String(body.line1 || '').trim();
      const city = String(body.city || '').trim();
      const state = String(body.state || '').trim();
      const pincode = String(body.pincode || '').trim();
      if (line1.length < 5) return sendJson(res, 400, { error: 'Street address must be at least 5 characters.' });
      if (city.length < 2) return sendJson(res, 400, { error: 'City is required.' });
      if (state.length < 2) return sendJson(res, 400, { error: 'State is required.' });
      if (!isValidPincode(pincode)) return sendJson(res, 400, { error: 'Pincode must be a valid 6-digit number.' });
      addr.label = label;
      addr.line1 = line1;
      addr.city = city;
      addr.state = state;
      addr.pincode = pincode;
      saveDb(db);
      return sendJson(res, 200, { address: addr, message: 'Address updated successfully.' });
    }

    if (addressMatch && method === 'DELETE') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
      const id = Number(addressMatch[1]);
      const idx = db.addresses.findIndex((a) => a.id === id && a.userId === user.id);
      if (idx === -1) return sendJson(res, 404, { error: 'Address not found.' });
      const [removed] = db.addresses.splice(idx, 1);
      if (removed.isDefault) {
        const remaining = db.addresses.find((a) => a.userId === user.id);
        if (remaining) remaining.isDefault = true;
      }
      saveDb(db);
      return sendJson(res, 200, { message: 'Address deleted.' });
    }

    // ORDERS: Customer History
    if (pathname === '/api/orders' && method === 'GET') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Please log in to view orders.' });
      const orders = db.orders
        .filter((o) => o.userId === user.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return sendJson(res, 200, { orders });
    }

    // ORDERS: Place Order
    if (pathname === '/api/orders' && method === 'POST') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Please log in to place an order.' });
      const body = await readJsonBody(req);
      const calc = calculateOrderTotals(db, body.items, body.couponCode);
      if (calc.error) return sendJson(res, 400, { error: calc.error });
      if (!calc.restaurant.isOpen) {
        return sendJson(res, 400, { error: `"${calc.restaurant.name}" is currently closed.` });
      }
      if (calc.subtotal < calc.restaurant.minOrder) {
        return sendJson(res, 400, { error: `Minimum order for "${calc.restaurant.name}" is Rs.${calc.restaurant.minOrder}.` });
      }
      if (body.couponCode && calc.couponError) {
        return sendJson(res, 400, { error: calc.couponError });
      }

      const address = db.addresses.find((a) => a.id === Number(body.addressId) && a.userId === user.id);
      if (!address) return sendJson(res, 400, { error: 'Please select a valid delivery address.' });

      const paymentMethod = String(body.paymentMethod || '').trim();
      let paymentDetails = '';
      let paymentStatus = 'Pending';

      if (paymentMethod === 'COD') {
        paymentDetails = 'Pay on delivery';
        paymentStatus = 'Pending (COD)';
      } else if (paymentMethod === 'UPI') {
        const upiId = String(body.upiId || '').trim();
        if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/.test(upiId)) {
          return sendJson(res, 400, { error: 'Please enter a valid UPI ID (e.g., name@okaxis).' });
        }
        paymentDetails = upiId;
        paymentStatus = 'Paid (Simulated)';
      } else if (paymentMethod === 'Card') {
        const cardNumber = String(body.cardNumber || '').replace(/\s+/g, '');
        const cardExpiry = String(body.cardExpiry || '').trim();
        const cardCvv = String(body.cardCvv || '').trim();
        if (!/^\d{16}$/.test(cardNumber)) {
          return sendJson(res, 400, { error: 'Card number must be 16 digits.' });
        }
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) {
          return sendJson(res, 400, { error: 'Card expiry must be in MM/YY format.' });
        }
        if (!/^\d{3,4}$/.test(cardCvv)) {
          return sendJson(res, 400, { error: 'CVV must be 3 or 4 digits.' });
        }
        paymentDetails = `Card ending ${cardNumber.slice(-4)}`;
        paymentStatus = 'Paid (Simulated)';
      } else {
        return sendJson(res, 400, { error: 'Please select a valid payment method (COD, UPI, or Card).' });
      }

      const now = new Date().toISOString();
      const orderId = `CD-${db.meta.nextOrderNumber++}`;
      const order = {
        id: orderId,
        userId: user.id,
        restaurantId: calc.restaurant.id,
        restaurantName: calc.restaurant.name,
        items: calc.items.map(({ lineTotal, ...rest }) => rest),
        address: {
          label: address.label,
          line1: address.line1,
          city: address.city,
          state: address.state,
          pincode: address.pincode
        },
        paymentMethod,
        paymentDetails,
        paymentStatus,
        deliveryInstructions: String(body.deliveryInstructions || '').trim().slice(0, 250),
        subtotal: calc.subtotal,
        deliveryFee: calc.deliveryFee,
        tax: calc.tax,
        discount: calc.discount,
        couponCode: calc.couponCode,
        total: calc.total,
        status: 'Placed',
        statusHistory: [{ status: 'Placed', time: now }],
        createdAt: now
      };
      db.orders.push(order);
      saveDb(db);
      return sendJson(res, 201, { order, message: `Order ${orderId} placed successfully!` });
    }

    // ORDERS: Single order (track/receipt)
    const orderMatch = pathname.match(/^\/api\/orders\/(CD-\d+)$/i);
    if (orderMatch && method === 'GET') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
      const id = orderMatch[1].toUpperCase();
      const order = db.orders.find((o) => o.id === id);
      if (!order) return sendJson(res, 404, { error: 'Order not found.' });
      if (user.role !== 'admin' && order.userId !== user.id) {
        return sendJson(res, 403, { error: 'You do not have permission to view this order.' });
      }
      return sendJson(res, 200, { order });
    }

    // ORDERS: Cancel order
    const orderCancelMatch = pathname.match(/^\/api\/orders\/(CD-\d+)\/cancel$/i);
    if (orderCancelMatch && method === 'POST') {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
      const id = orderCancelMatch[1].toUpperCase();
      const order = db.orders.find((o) => o.id === id);
      if (!order) return sendJson(res, 404, { error: 'Order not found.' });
      if (user.role !== 'admin' && order.userId !== user.id) {
        return sendJson(res, 403, { error: 'Forbidden.' });
      }
      if (!['Placed', 'Confirmed'].includes(order.status)) {
        return sendJson(res, 400, { error: `Order cannot be cancelled once it is "${order.status}".` });
      }
      order.status = 'Cancelled';
      order.statusHistory.push({ status: 'Cancelled', time: new Date().toISOString() });
      saveDb(db);
      return sendJson(res, 200, { order, message: `Order ${order.id} cancelled.` });
    }

    // ADMIN ROUTES
    if (pathname.startsWith('/api/admin/')) {
      const user = getCurrentUser(db, req);
      if (!user) return sendJson(res, 401, { error: 'Authentication required.' });
      if (user.role !== 'admin') return sendJson(res, 403, { error: 'Admin access required.' });

      if (method === 'GET' && pathname === '/api/admin/dashboard') {
        const nonCancelled = db.orders.filter((o) => o.status !== 'Cancelled');
        const revenue = roundMoney(nonCancelled.reduce((sum, o) => sum + o.total, 0));
        return sendJson(res, 200, {
          metrics: {
            totalOrders: db.orders.length,
            activeOrders: db.orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status)).length,
            revenue,
            totalRestaurants: db.restaurants.length,
            openRestaurants: db.restaurants.filter((r) => r.isOpen).length,
            totalMenuItems: db.menuItems.length,
            totalCustomers: db.users.filter((u) => u.role === 'customer').length
          }
        });
      }

      if (method === 'GET' && pathname === '/api/admin/orders') {
        const orders = db.orders
          .map((o) => {
            const cust = db.users.find((u) => u.id === o.userId);
            return { ...o, customerName: cust ? cust.name : 'Unknown', customerEmail: cust ? cust.email : '' };
          })
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        return sendJson(res, 200, { orders });
      }

      const adminOrderStatusMatch = pathname.match(/^\/api\/admin\/orders\/(CD-\d+)\/status$/i);
      if (method === 'PATCH' && adminOrderStatusMatch) {
        const id = adminOrderStatusMatch[1].toUpperCase();
        const order = db.orders.find((o) => o.id === id);
        if (!order) return sendJson(res, 404, { error: 'Order not found.' });
        const body = await readJsonBody(req);
        const status = String(body.status || '').trim();
        if (!ORDER_STATUSES.includes(status)) {
          return sendJson(res, 400, { error: 'Invalid order status.' });
        }
        order.status = status;
        if (!order.statusHistory.some((h) => h.status === status)) {
          order.statusHistory.push({ status, time: new Date().toISOString() });
        }
        saveDb(db);
        return sendJson(res, 200, { order, message: `Order ${order.id} updated to ${status}.` });
      }

      // Admin Restaurant CRUD
      if (method === 'POST' && pathname === '/api/admin/restaurants') {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        const cuisine = String(body.cuisine || '').trim();
        const deliveryTime = String(body.deliveryTime || '25-35 mins').trim();
        const deliveryFee = Number(body.deliveryFee);
        const minOrder = Number(body.minOrder);
        if (name.length < 2) return sendJson(res, 400, { error: 'Restaurant name must be at least 2 characters.' });
        if (!cuisine) return sendJson(res, 400, { error: 'Cuisine is required.' });
        if (Number.isNaN(deliveryFee) || deliveryFee < 0) return sendJson(res, 400, { error: 'Delivery fee must be 0 or greater.' });
        if (Number.isNaN(minOrder) || minOrder < 0) return sendJson(res, 400, { error: 'Minimum order must be 0 or greater.' });

        const rest = {
          id: db.meta.nextRestaurantId++,
          name,
          cuisine,
          description: String(body.description || '').trim() || 'Delicious freshly prepared dishes.',
          rating: Number(body.rating) || 4.2,
          deliveryTime,
          deliveryFee: roundMoney(deliveryFee),
          minOrder: roundMoney(minOrder),
          address: String(body.address || 'Hyderabad').trim(),
          isOpen: body.isOpen !== false,
          accent: '#e85d04',
          emoji: String(body.emoji || '🍽️')
        };
        db.restaurants.push(rest);
        saveDb(db);
        return sendJson(res, 201, { restaurant: rest, message: 'Restaurant added.' });
      }

      const adminRestMatch = pathname.match(/^\/api\/admin\/restaurants\/(\d+)$/);
      if (method === 'PUT' && adminRestMatch) {
        const id = Number(adminRestMatch[1]);
        const rest = db.restaurants.find((r) => r.id === id);
        if (!rest) return sendJson(res, 404, { error: 'Restaurant not found.' });
        const body = await readJsonBody(req);
        if (body.name !== undefined) {
          if (String(body.name).trim().length < 2) return sendJson(res, 400, { error: 'Name too short.' });
          rest.name = String(body.name).trim();
        }
        if (body.cuisine !== undefined) rest.cuisine = String(body.cuisine).trim();
        if (body.deliveryTime !== undefined) rest.deliveryTime = String(body.deliveryTime).trim();
        if (body.deliveryFee !== undefined) {
          if (Number(body.deliveryFee) < 0) return sendJson(res, 400, { error: 'Delivery fee cannot be negative.' });
          rest.deliveryFee = roundMoney(body.deliveryFee);
        }
        if (body.minOrder !== undefined) rest.minOrder = roundMoney(body.minOrder);
        if (body.description !== undefined) rest.description = String(body.description).trim();
        if (body.address !== undefined) rest.address = String(body.address).trim();
        if (body.isOpen !== undefined) rest.isOpen = Boolean(body.isOpen);
        saveDb(db);
        return sendJson(res, 200, { restaurant: rest, message: 'Restaurant updated.' });
      }

      if (method === 'DELETE' && adminRestMatch) {
        const id = Number(adminRestMatch[1]);
        const idx = db.restaurants.findIndex((r) => r.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Restaurant not found.' });
        db.restaurants.splice(idx, 1);
        db.menuItems = db.menuItems.filter((m) => m.restaurantId !== id);
        saveDb(db);
        return sendJson(res, 200, { message: 'Restaurant and its menu items deleted.' });
      }

      // Admin Menu CRUD
      if (method === 'POST' && pathname === '/api/admin/menu') {
        const body = await readJsonBody(req);
        const restaurantId = Number(body.restaurantId);
        const rest = db.restaurants.find((r) => r.id === restaurantId);
        if (!rest) return sendJson(res, 400, { error: 'Valid restaurant is required.' });
        const name = String(body.name || '').trim();
        const category = String(body.category || '').trim();
        const price = Number(body.price);
        if (name.length < 2) return sendJson(res, 400, { error: 'Item name must be at least 2 characters.' });
        if (!category) return sendJson(res, 400, { error: 'Category is required.' });
        if (Number.isNaN(price) || price <= 0) return sendJson(res, 400, { error: 'Price must be greater than 0.' });

        const item = {
          id: db.meta.nextMenuItemId++,
          restaurantId,
          name,
          category,
          description: String(body.description || '').trim() || 'Freshly cooked to order.',
          price: roundMoney(price),
          isVeg: Boolean(body.isVeg),
          available: body.available !== false,
          rating: 4.5,
          prepTime: String(body.prepTime || '15 mins').trim(),
          emoji: String(body.emoji || '🍲')
        };
        db.menuItems.push(item);
        saveDb(db);
        return sendJson(res, 201, { item, message: 'Menu item added.' });
      }

      const adminMenuMatch = pathname.match(/^\/api\/admin\/menu\/(\d+)$/);
      if (method === 'PUT' && adminMenuMatch) {
        const id = Number(adminMenuMatch[1]);
        const item = db.menuItems.find((m) => m.id === id);
        if (!item) return sendJson(res, 404, { error: 'Menu item not found.' });
        const body = await readJsonBody(req);
        if (body.name !== undefined) item.name = String(body.name).trim();
        if (body.category !== undefined) item.category = String(body.category).trim();
        if (body.description !== undefined) item.description = String(body.description).trim();
        if (body.price !== undefined) {
          if (Number(body.price) <= 0) return sendJson(res, 400, { error: 'Price must be greater than 0.' });
          item.price = roundMoney(body.price);
        }
        if (body.isVeg !== undefined) item.isVeg = Boolean(body.isVeg);
        if (body.available !== undefined) item.available = Boolean(body.available);
        saveDb(db);
        return sendJson(res, 200, { item, message: 'Menu item updated.' });
      }

      if (method === 'DELETE' && adminMenuMatch) {
        const id = Number(adminMenuMatch[1]);
        const idx = db.menuItems.findIndex((m) => m.id === id);
        if (idx === -1) return sendJson(res, 404, { error: 'Menu item not found.' });
        db.menuItems.splice(idx, 1);
        saveDb(db);
        return sendJson(res, 200, { message: 'Menu item deleted.' });
      }
    }

    return sendJson(res, 404, { error: 'API endpoint not found.' });
  } catch (err) {
    return sendJson(res, 400, { error: err.message || 'Bad request.' });
  }
}

function serveStatic(req, res, url) {
  let reqPath = decodeURIComponent(url.pathname);
  if (reqPath === '/') reqPath = '/index.html';
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback for client routes
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname.startsWith('/api/')) {
    return handleApi(req, res, url);
  }
  return serveStatic(req, res, url);
});

const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  console.log(`CraveDash Food Delivery App running at http://localhost:${PORT} (bound to ${HOST})`);
});
