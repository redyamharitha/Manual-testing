# Test Scenarios — CraveDash Food Delivery Web Application

Total Modules Covered: **21** | Total Test Scenarios: **50** (mapped to Detailed Test Cases in `03_Test_Cases/Test_Cases.xlsx`)

| Scenario ID | Module | Test Scenario | Test Type |
|---|---|---|---|
| TS-01 | Homepage | Verify homepage renders hero, featured restaurants, offers, and full dish catalog on desktop | Functional / UI |
| TS-02 | Homepage | Verify responsive layout and navigation accessibility on mobile viewport (`375×812`) | UI / Responsive |
| TS-03 | User Registration | Verify empty form submission triggers required field validation | Negative / Validation |
| TS-04 | User Registration | Verify invalid email format is rejected | Negative / Validation |
| TS-05 | User Registration | Verify invalid phone number (< 10 digits) is rejected | Negative / Validation |
| TS-06 | User Registration | Verify mismatched password and confirm password are rejected | Negative / Validation |
| TS-07 | User Registration | Verify password shorter than 6 characters is rejected (BVA) | Boundary Value |
| TS-08 | User Registration | Verify duplicate email registration is rejected | Negative |
| TS-09 | User Registration | Verify valid user registration creates account and logs user in | Positive / Functional |
| TS-10 | User Login & Logout | Verify user can log out cleanly and guest actions reappear | Positive / Functional |
| TS-11 | User Login & Logout | Verify login with invalid password shows error message | Negative |
| TS-12 | User Login & Logout | Verify login with empty credentials is rejected | Validation |
| TS-13 | User Login & Logout | Verify valid customer login displays greeting and protected nav links | Positive / Functional |
| TS-14 | Forgot Password | Verify reset request for unregistered email returns error | Negative |
| TS-15 | Forgot Password | Verify valid reset code allows password reset and login with new password | Positive / E2E |
| TS-16 | Restaurant Listings | Verify all seeded restaurants display on Restaurants page | Positive / Functional |
| TS-17 | Restaurant Listings | Verify filtering restaurants by cuisine returns matching results | Functional |
| TS-18 | Restaurant Listings | Verify sorting restaurants by lowest delivery fee orders correctly | Functional |
| TS-19 | Restaurant Listings | Verify searching non-existent restaurant displays empty state | Negative / UI |
| TS-20 | Food Categories | Verify selecting a food category filters displayed dishes | Functional |
| TS-21 | Food Categories | Verify combining category filter with Veg Only filter excludes non-veg items | Functional |
| TS-22 | Food Search | Verify searching an existing dish displays matching results | Positive / Functional |
| TS-23 | Food Search | Verify searching non-existent dish displays empty state | Negative / UI |
| TS-24 | Food Search | Verify clearing search/filters restores full catalog | Functional |
| TS-25 | Food Details | Verify clicking a dish opens modal with details, rating, prep time, and note field | Positive / UI |
| TS-26 | Food Details | Verify selecting quantity and note inside modal adds item to cart | Positive / Functional |
| TS-27 | Food Details | Verify out-of-stock dish disables Add button in both card and modal | Negative / Validation |
| TS-28 | Add to Cart | Verify single-restaurant cart guard prompts confirmation when adding from another restaurant | Functional / Negative |
| TS-29 | Price Calculation | Verify cart subtotal, 5% GST, delivery fee, and grand total calculate accurately | Functional |
| TS-30 | Price Calculation | Verify valid coupon `SAVE10` applies 10% discount and recalculates GST and total | Positive / Functional |
| TS-31 | Price Calculation | Verify invalid coupon code shows error message | Negative |
| TS-32 | Update Item Quantity | Verify entering quantity above max limit (`21`) is rejected (BVA) | Boundary Value |
| TS-33 | Update Item Quantity | Verify decrementing quantity updates cart badge and subtotal | Functional |
| TS-34 | Price Calculation | Verify coupon minimum order check rejects `FEAST100` when subtotal < ₹500 | Boundary / Negative |
| TS-35 | Remove from Cart | Verify Clear Cart empties cart, shows empty state, and resets badge to `0` | Functional |
| TS-36 | Checkout | Verify guest user clicking Proceed to Checkout is prompted to log in | Security / Access Control |
| TS-37 | Checkout | Verify logged-in user sees saved addresses, payment options, and order summary | Positive / UI |
| TS-38 | Payment Functionality | Verify invalid UPI ID format is rejected during checkout | Negative / Validation |
| TS-39 | Payment Functionality | Verify expired card expiry date (`01/20`) is rejected during checkout | Negative / Boundary |
| TS-40 | Order Tracking | Verify placed order shows order ID, status stepper, receipt, and timestamps | Positive / UI |
| TS-41 | Order History | Verify My Orders lists past and newly placed orders accurately | Positive / Functional |
| TS-42 | Order Tracking | Verify customer can cancel an order while in `Placed` status | Positive / Functional |
| TS-43 | Profile Management | Verify customer can update full name successfully | Positive / Functional |
| TS-44 | Profile Management | Verify invalid phone number is rejected on profile update | Negative / Validation |
| TS-45 | Address Management | Verify invalid 5-digit pincode is rejected when adding address (BVA) | Boundary / Validation |
| TS-46 | Address Management | Verify valid new address is saved and displayed in Profile | Positive / Functional |
| TS-47 | Admin Dashboard | Verify customer role is denied access to `#admin` route | Security / Access Control |
| TS-48 | Admin Dashboard | Verify admin sees KPI metrics and orders management table | Positive / Functional |
| TS-49 | Admin Dashboard | Verify order status transition rules prevent reverting `Delivered` order backwards to `Placed` | Negative / State Machine |
| TS-50 | Restaurant & Food Mgmt | Verify admin restaurant/menu CRUD validations (negative delivery fee, negative min order, zero price) | Validation / Boundary |
