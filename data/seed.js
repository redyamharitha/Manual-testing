const crypto = require('crypto');

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function createSeedData() {
  return {
    meta: {
      nextUserId: 3,
      nextRestaurantId: 6,
      nextMenuItemId: 23,
      nextAddressId: 3,
      nextOrderNumber: 1002
    },
    users: [
      {
        id: 1,
        name: 'Admin Manager',
        email: 'admin@cravedash.com',
        phone: '9876543210',
        passwordHash: hashPassword('Admin@123'),
        role: 'admin',
        createdAt: '2026-12-01T09:00:00.000Z'
      },
      {
        id: 2,
        name: 'Haritha Demo',
        email: 'customer@cravedash.com',
        phone: '9123456789',
        passwordHash: hashPassword('Customer@123'),
        role: 'customer',
        createdAt: '2026-12-05T10:30:00.000Z'
      }
    ],
    sessions: {},
    resetTokens: {},
    addresses: [
      {
        id: 1,
        userId: 2,
        label: 'Home',
        line1: '42 Jubilee Hills Road, Flat 3B',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500033',
        isDefault: true
      },
      {
        id: 2,
        userId: 2,
        label: 'Work',
        line1: 'Tower A, Mindspace IT Park',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500081',
        isDefault: false
      }
    ],
    coupons: [
      { code: 'SAVE10', type: 'percent', value: 10, minOrder: 200, maxDiscount: 150, description: '10% off up to Rs.150 on orders above Rs.200', active: true },
      { code: 'FIRST50', type: 'flat', value: 50, minOrder: 150, maxDiscount: 50, description: 'Flat Rs.50 off on orders above Rs.150', active: true },
      { code: 'FEAST100', type: 'flat', value: 100, minOrder: 500, maxDiscount: 100, description: 'Flat Rs.100 off on orders above Rs.500', active: true }
    ],
    restaurants: [
      {
        id: 1,
        name: 'Deccan Spice Kitchen',
        cuisine: 'Biryani & North Indian',
        description: 'Authentic Hyderabadi dum biryani and slow-cooked Mughlai curries.',
        rating: 4.6,
        deliveryTime: '25-35 mins',
        deliveryFee: 35,
        minOrder: 150,
        address: 'Road No. 12, Banjara Hills, Hyderabad',
        isOpen: true,
        accent: '#e85d04',
        emoji: '🍛'
      },
      {
        id: 2,
        name: 'Napoli Woodfire Pizza',
        cuisine: 'Pizza & Italian',
        description: 'Hand-stretched sourdough pizzas baked fresh in a stone oven.',
        rating: 4.5,
        deliveryTime: '30-40 mins',
        deliveryFee: 40,
        minOrder: 200,
        address: 'Gachibowli Main Road, Hyderabad',
        isOpen: true,
        accent: '#d62828',
        emoji: '🍕'
      },
      {
        id: 3,
        name: 'Urban Burger Barn',
        cuisine: 'Burgers & Fast Food',
        description: 'Juicy gourmet burgers, loaded fries, and creamy milkshakes.',
        rating: 4.3,
        deliveryTime: '20-30 mins',
        deliveryFee: 25,
        minOrder: 120,
        address: 'Madhapur Cyber Towers, Hyderabad',
        isOpen: true,
        accent: '#f77f00',
        emoji: '🍔'
      },
      {
        id: 4,
        name: 'Wok & Lantern',
        cuisine: 'Chinese & Asian',
        description: 'Smoky hakka noodles, dim sum, and fiery Schezwan classics.',
        rating: 4.4,
        deliveryTime: '25-35 mins',
        deliveryFee: 30,
        minOrder: 150,
        address: 'Hitech City, Hyderabad',
        isOpen: true,
        accent: '#b5179e',
        emoji: '🍜'
      },
      {
        id: 5,
        name: 'Sugar & Crumb Bakery',
        cuisine: 'Desserts & Beverages',
        description: 'Artisanal pastries, decadent brownies, and cold-brewed coffee.',
        rating: 4.8,
        deliveryTime: '15-25 mins',
        deliveryFee: 20,
        minOrder: 100,
        address: 'Film Nagar, Hyderabad',
        isOpen: true,
        accent: '#6f4e37',
        emoji: '🍰'
      }
    ],
    menuItems: [
      { id: 1, restaurantId: 1, name: 'Hyderabadi Chicken Dum Biryani', category: 'Biryani', description: 'Fragrant basmati rice layered with spiced tender chicken and saffron.', price: 299, isVeg: false, available: true, rating: 4.8, prepTime: '20 mins', emoji: '🍲' },
      { id: 2, restaurantId: 1, name: 'Paneer Subz Dum Biryani', category: 'Biryani', description: 'Aromatic dum biryani with marinated paneer cubes and fresh herbs.', price: 249, isVeg: true, available: true, rating: 4.5, prepTime: '18 mins', emoji: '🍛' },
      { id: 3, restaurantId: 1, name: 'Butter Chicken Masala', category: 'North Indian', description: 'Char-grilled chicken simmered in a rich velvety tomato butter gravy.', price: 320, isVeg: false, available: true, rating: 4.7, prepTime: '20 mins', emoji: '🍗' },
      { id: 4, restaurantId: 1, name: 'Dal Makhani', category: 'North Indian', description: 'Slow-cooked black lentils finished with cream and roasted butter.', price: 210, isVeg: true, available: true, rating: 4.6, prepTime: '15 mins', emoji: '🥘' },
      { id: 5, restaurantId: 1, name: 'Garlic Butter Naan (2 pcs)', category: 'North Indian', description: 'Soft tandoor-baked flatbread brushed with garlic butter.', price: 90, isVeg: true, available: true, rating: 4.4, prepTime: '8 mins', emoji: '🫓' },

      { id: 6, restaurantId: 2, name: 'Classic Margherita Pizza', category: 'Pizza', description: 'San Marzano tomato sauce, fresh mozzarella, and sweet basil leaves.', price: 279, isVeg: true, available: true, rating: 4.6, prepTime: '18 mins', emoji: '🍕' },
      { id: 7, restaurantId: 2, name: 'Pepperoni Feast Pizza', category: 'Pizza', description: 'Crispy beef pepperoni over melted mozzarella and oregano crust.', price: 399, isVeg: false, available: true, rating: 4.7, prepTime: '20 mins', emoji: '🍕' },
      { id: 8, restaurantId: 2, name: 'Farmhouse Veggie Supreme', category: 'Pizza', description: 'Bell peppers, olives, sweet corn, red onions, and jalapenos.', price: 349, isVeg: true, available: true, rating: 4.5, prepTime: '18 mins', emoji: '🍕' },
      { id: 9, restaurantId: 2, name: 'Cheesy Garlic Breadsticks', category: 'Pizza', description: 'Warm baked dough sticks topped with mozzarella and Italian herbs.', price: 159, isVeg: true, available: true, rating: 4.4, prepTime: '12 mins', emoji: '🥖' },

      { id: 10, restaurantId: 3, name: 'Double Smash Cheese Burger', category: 'Burgers', description: 'Two seared patties, melted cheddar, pickles, and house sauce.', price: 249, isVeg: false, available: true, rating: 4.6, prepTime: '15 mins', emoji: '🍔' },
      { id: 11, restaurantId: 3, name: 'Crispy Paneer Deluxe Burger', category: 'Burgers', description: 'Spiced crispy paneer patty with chipotle mayo and fresh lettuce.', price: 199, isVeg: true, available: true, rating: 4.4, prepTime: '14 mins', emoji: '🍔' },
      { id: 12, restaurantId: 3, name: 'Peri Peri Loaded Fries', category: 'Burgers', description: 'Crispy golden fries tossed in peri peri seasoning with cheese dip.', price: 129, isVeg: true, available: true, rating: 4.5, prepTime: '10 mins', emoji: '🍟' },
      { id: 13, restaurantId: 3, name: 'Classic Vanilla Thickshake', category: 'Beverages', description: 'Rich chilled vanilla bean milkshake topped with whipped cream.', price: 149, isVeg: true, available: true, rating: 4.3, prepTime: '5 mins', emoji: '🥤' },

      { id: 14, restaurantId: 4, name: 'Veg Hakka Noodles', category: 'Chinese', description: 'Wok-tossed noodles with crisp bell peppers, cabbage, and soy glaze.', price: 189, isVeg: true, available: true, rating: 4.4, prepTime: '15 mins', emoji: '🍜' },
      { id: 15, restaurantId: 4, name: 'Chicken Schezwan Fried Rice', category: 'Chinese', description: 'Spicy aromatic fried rice tossed with chicken and Schezwan chili.', price: 229, isVeg: false, available: true, rating: 4.5, prepTime: '16 mins', emoji: '🍚' },
      { id: 16, restaurantId: 4, name: 'Chilli Paneer Dry', category: 'Chinese', description: 'Crispy cottage cheese cubes tossed with garlic, peppers, and scallions.', price: 239, isVeg: true, available: true, rating: 4.6, prepTime: '15 mins', emoji: '🥡' },
      { id: 17, restaurantId: 4, name: 'Steamed Chicken Momos (8 pcs)', category: 'Chinese', description: 'Delicate dumplings stuffed with minced chicken and served with chutney.', price: 179, isVeg: false, available: true, rating: 4.5, prepTime: '14 mins', emoji: '🥟' },

      { id: 18, restaurantId: 5, name: 'Belgian Chocolate Brownie', category: 'Desserts', description: 'Warm fudgy dark chocolate brownie drizzled with ganache.', price: 159, isVeg: true, available: true, rating: 4.9, prepTime: '8 mins', emoji: '🍫' },
      { id: 19, restaurantId: 5, name: 'New York Baked Cheesecake', category: 'Desserts', description: 'Creamy classic cheesecake with buttery biscuit crust and berry compote.', price: 229, isVeg: true, available: true, rating: 4.8, prepTime: '5 mins', emoji: '🍰' },
      { id: 20, restaurantId: 5, name: 'Gulab Jamun Trio (Warm)', category: 'Desserts', description: 'Soft khoya dumplings soaked in rose-cardamom syrup.', price: 119, isVeg: true, available: true, rating: 4.7, prepTime: '6 mins', emoji: '🍮' },
      { id: 21, restaurantId: 5, name: 'Iced Caramel Cold Coffee', category: 'Beverages', description: 'Smooth espresso blended with cold milk, ice, and caramel swirl.', price: 139, isVeg: true, available: true, rating: 4.6, prepTime: '5 mins', emoji: '🧋' },
      { id: 22, restaurantId: 5, name: 'Fresh Mango Mint Cooler', category: 'Beverages', description: 'Refreshing Alphonso mango cooler with crushed mint and lime.', price: 109, isVeg: true, available: false, rating: 4.5, prepTime: '5 mins', emoji: '🥭' }
    ],
    orders: [
      {
        id: 'CD-1001',
        userId: 2,
        restaurantId: 1,
        restaurantName: 'Deccan Spice Kitchen',
        items: [
          { menuItemId: 1, name: 'Hyderabadi Chicken Dum Biryani', price: 299, quantity: 1, note: 'Extra raita' },
          { menuItemId: 5, name: 'Garlic Butter Naan (2 pcs)', price: 90, quantity: 1, note: '' }
        ],
        address: {
          label: 'Home',
          line1: '42 Jubilee Hills Road, Flat 3B',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500033'
        },
        paymentMethod: 'UPI',
        paymentDetails: 'haritha@okaxis',
        paymentStatus: 'Paid',
        deliveryInstructions: 'Call on arrival',
        subtotal: 389,
        deliveryFee: 35,
        tax: 19.45,
        discount: 0,
        couponCode: null,
        total: 443.45,
        status: 'Delivered',
        statusHistory: [
          { status: 'Placed', time: '2026-12-18T12:15:00.000Z' },
          { status: 'Confirmed', time: '2026-12-18T12:17:00.000Z' },
          { status: 'Preparing', time: '2026-12-18T12:22:00.000Z' },
          { status: 'Out for Delivery', time: '2026-12-18T12:38:00.000Z' },
          { status: 'Delivered', time: '2026-12-18T12:52:00.000Z' }
        ],
        createdAt: '2026-12-18T12:15:00.000Z'
      }
    ]
  };
}

module.exports = { createSeedData, hashPassword };
