# Software Test Plan — CraveDash Food Delivery Web Application

| Document Field | Details |
|---|---|
| **Document ID** | STP-CRAVEDASH-001 |
| **Version** | 1.0 |
| **Project Name** | CraveDash — Food Delivery Web Application |
| **Prepared By** | QA Engineer |
| **Test Type** | Manual Functional, UI, Validation, Boundary, Access Control & Regression Testing |
| **Application URL** | `http://127.0.0.1:3000` |
| **Date** | December 20, 2026 |

---

## 1. Project Overview
**CraveDash** is a local full-stack Food Delivery Web Application enabling customers to discover local restaurants, browse food categories and menus, customize items, manage a cart with promo coupons and server-calculated pricing, manage delivery addresses, place orders with simulated payments (COD / UPI / Card), and track order status. Administrators have a dedicated dashboard to monitor KPI metrics, update order statuses, and perform CRUD operations on restaurants and menu items.

### Application Architecture (Identified in Phase 1)
- **Frontend:** HTML5, CSS3 (responsive layout), Vanilla JavaScript Single-Page Application (hash-based routing)
- **Backend:** Node.js `http` server (v22.19.0) exposing RESTful JSON API endpoints (`/api/*`)
- **Authentication & Security:** `crypto.scryptSync` salted password hashing, Bearer token sessions persisted in DB, role-based access control (`customer`, `admin`)
- **Database:** Local JSON file store (`data/db.json`), auto-seeded from `data/seed.js`
- **External Dependencies:** None (zero external npm packages)

### User Roles Identified
1. **Guest (Unauthenticated):** Can browse homepage, restaurants, menus, dish details, search, filter, and add items to cart; prompted to log in before checkout.
2. **Customer (`customer`):** Full ordering workflow — registration, login/logout, password reset, cart, checkout, address management, simulated payment, order placement, history, tracking, cancellation (while `Placed`/`Confirmed`), and profile management.
3. **Administrator (`admin`):** Access to Admin Dashboard KPIs, order status management, and full CRUD management for restaurants and menu items.

---

## 2. Testing Objectives
- Verify that every implemented module and user workflow operates according to functional expectations.
- Validate form inputs, error messages, boundary conditions, and negative scenarios.
- Verify price calculations (item subtotal, promo discounts, 5% GST, delivery fees, grand total).
- Verify role-based access control and data isolation between guest, customer, and admin roles.
- Verify UI layout, responsiveness (desktop `1280x820` and mobile `375x812`), and usability.
- Identify, document, classify (severity & priority), and attach genuine screenshot evidence for all defects discovered.
- Maintain a clean, interview-ready QA documentation suite without altering the application source code.

---

## 3. Testing Scope

### 3.1 Features In Scope (All 21 Verified Modules)
1. User Registration
2. User Login & Logout
3. Forgot Password & Password Reset (local demo reset code flow)
4. Homepage (desktop & mobile viewport)
5. Restaurant Listings (search, cuisine filter, sort)
6. Food Categories & Veg/Non-Veg Filtering
7. Food Search (global & empty state)
8. Food Details Modal (rating, prep time, note, availability)
9. Add to Cart & Single-Restaurant Guard
10. Remove from Cart & Clear Cart
11. Update Item Quantity (`-`, `+`, numeric input, max limit 20)
12. Price Calculation & Coupon Application (`SAVE10`, `FIRST50`, `FEAST100`)
13. Checkout Workflow
14. Address Management (Add, Edit, Delete, Set Default, Pincode Validation)
15. Payment Functionality (Simulated COD, UPI, Card)
16. Order Placement
17. Order History
18. Order Tracking & Cancellation
19. Profile Management (Edit Name/Phone, Change Password)
20. Admin Dashboard (Access Control, KPIs, Order Status Updates)
21. Admin Restaurant & Menu Item Management (CRUD & Validations)

### 3.2 Features Out of Scope / Excluded
- **Real Payment Gateway Integration:** Payments (UPI/Card) are simulated locally; no bank/PCI gateway exists.
- **Email / SMS Delivery (SMTP/OTP):** Forgot Password generates a local demo reset code instead of sending real emails.
- **Performance / Load / Stress Testing:** High-concurrency load testing is excluded from this manual QA scope.
- **Automated CI/CD Pipeline Integration:** This project focuses on manual QA documentation and execution methodology.
- **Cross-Browser Matrix (Safari/Firefox):** Executed on Google Chrome (Windows); Firefox/Safari noted as limitations.
- **Real-Time GPS Delivery Map:** Order tracking is step-based (5 stages), not live GPS map tracking.

---

## 4. Testing Approach
A structured **Black-Box Manual Testing** approach combining:
- **Positive Testing:** Valid end-to-end flows verifying happy paths.
- **Negative Testing:** Invalid credentials, malformed emails/phones/UPI/pincodes, unauthorized access.
- **Boundary Value Analysis (BVA):** Password length (5 vs 6 chars), quantity limits (20 vs 21), pincode length (5 vs 6 digits), coupon minimum order threshold (`₹299 < ₹500`), zero/negative pricing.
- **Equivalence Partitioning:** Veg/Non-Veg filters, coupon tiers, payment method types, user roles.
- **UI & Responsive Testing:** Desktop (`1280×820`) vs mobile (`375×812`) rendering, layout overflow, navigation visibility, modals, toasts, and empty states.
- **State Transition & Access Control Testing:** Order status transitions, cancellation rules, guest vs customer vs admin authorization.
- **Retesting & Regression Planning:** Documenting defect verification steps and regression impact scope (note: application code remains intentionally unmodified per project guidelines).

---

## 5. Testing Environment & Tools
| Component | Specification |
|---|---|
| **Operating System** | Windows |
| **Runtime** | Node.js v22.19.0 |
| **Browser** | Google Chrome (via Chrome DevTools Protocol, Desktop `1280×820` & Mobile `375×812`) |
| **Application Server** | `http://127.0.0.1:3000` (local loopback) |
| **Database** | `data/db.json` (reset to clean seed state before test execution) |
| **Documentation Tools** | Markdown (`.md`), Microsoft Excel (`.xlsx` generated via Python `openpyxl`) |
| **Evidence Capture** | Genuine browser PNG screenshots stored in `07_Screenshots_Evidence/` |

---

## 6. Entry Criteria
- Application source code is complete, syntactically verified, and runnable locally.
- Database seed state (`data/seed.js`) is reset cleanly before execution begins.
- Demo credentials (customer and admin) are available and verified.
- Test Plan, Test Scenarios, and Detailed Test Cases are prepared prior to execution.

## 7. Exit Criteria
- All planned test cases across the 21 in-scope modules have been executed and logged.
- Every failed test case has a corresponding formal Bug Report with reproduction steps, severity, priority, and screenshot evidence.
- Test Execution Report, Regression Testing Report, and Final Test Summary Report are generated.
- Excel workbooks (`Test_Cases.xlsx` and `Bug_Reports.xlsx`) are generated and verified.

---

## 8. Risks and Limitations
| Risk / Limitation | Impact | Mitigation / Note |
|---|---|---|
| Local JSON file DB (`data/db.json`) | No ACID transactions or concurrent write locking | Suitable for single-user manual QA demo; noted as production limitation |
| Simulated payment & demo reset code | Real gateway/SMTP behavior cannot be verified | Validation logic is tested; integration gaps clearly documented |
| Application code frozen during QA | Fixes cannot be re-executed unless developer patches bugs | Regression & retest status clearly marked *Pending Developer Fix* (no fake passes) |
| Single browser engine (Chrome) | Minor CSS/rendering quirks on Safari/Firefox may be missed | Explicitly reported in Final Summary |
