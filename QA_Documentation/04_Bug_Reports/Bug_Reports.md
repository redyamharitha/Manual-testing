# Bug Reports — CraveDash Food Delivery Web Application

> Full filterable Excel sheet available at: [Bug_Reports.xlsx](Bug_Reports.xlsx)

**Total Real Defects Confirmed:** 4 (`1 Critical`, `2 Major`, `1 Medium`)  
**Total UX Observations / Enhancements:** 1 (`Low`)  
**Application Code Status:** Unmodified (intentionally frozen per QA process guidelines).

---

## Severity vs. Priority (Interview Quick Reference)
- **Severity** describes the **technical/functional impact** of a bug on the application (assigned by QA).
- **Priority** describes the **business urgency** for fixing the bug (aligned with Product/Lead).
- **CraveDash Examples:**
  - *Critical Severity / High Priority:* `BUG-002` — Accepting expired cards at checkout directly compromises payment validation and order integrity.
  - *Major Severity / High Priority:* `BUG-001` — Mobile layout clipping and hidden nav links prevent smartphone users from navigating the site.
  - *Major Severity / Medium Priority:* `BUG-003` — Admin reverting `Delivered` orders corrupts order history and KPI metrics, though confined to the admin-only panel.
  - *Low Severity / Low Priority:* `OBS-001` — Background content remains visible behind the Login modal on unauthorized deep-links; zero data leakage.

---

## BUG-001: Mobile layout overflows horizontally & navigation menu disappears at 375px
| Field | Details |
|---|---|
| **Bug ID** | BUG-001 |
| **Module** | Homepage / Responsive UI |
| **Related Test Case** | `TC-HOME-002` |
| **Severity / Priority** | **Major** / **High** |
| **Status** | Open |
| **Environment** | Windows • Google Chrome (Headless CDP) • Viewport `375×812` Mobile |
| **Preconditions** | Server running at `http://127.0.0.1:3000` |
| **Steps to Reproduce** | 1. Open `http://127.0.0.1:3000/#home`<br>2. Set viewport to `375×812` (mobile)<br>3. Inspect header navigation, hero title, search box, and horizontal scroll |
| **Expected Result** | Navigation links remain accessible via a hamburger/drawer menu; all hero text and buttons fit cleanly within `375px` with zero horizontal overflow. |
| **Actual Result** | `.main-nav` renders as `display: none` with no mobile toggle. Hero headline `"Craving Something"`, the Search button, and header `"Sign Up"` button clip/overflow past the right edge (`scrollWidth > clientWidth`). |
| **Evidence** | [02_homepage_mobile_375px_defect.png](../07_Screenshots_Evidence/02_homepage_mobile_375px_defect.png) |

---

## BUG-002: Payment validation accepts expired credit/debit card expiry date (`01/20`)
| Field | Details |
|---|---|
| **Bug ID** | BUG-002 |
| **Module** | Payment Functionality / Checkout |
| **Related Test Case** | `TC-PAY-002` |
| **Severity / Priority** | **Critical** / **High** |
| **Status** | Open |
| **Environment** | Windows • Google Chrome (Headless CDP) • `1280×820` |
| **Preconditions** | Logged in as `customer@cravedash.com`; item in cart meeting minimum order |
| **Steps to Reproduce** | 1. Proceed to `#checkout`<br>2. Select **Credit / Debit Card**<br>3. Enter card `4111111111111111`, expiry `01/20`, CVV `123`<br>4. Click **Place Order** |
| **Expected Result** | System rejects expired card with validation error (e.g., *"Card has expired. Please use a valid expiry date."*). |
| **Actual Result** | Expired card date `01/20` was accepted; Order `CD-1002` was placed and marked **Paid (Simulated)**. |
| **Evidence** | [08_expired_card_accepted_defect.png](../07_Screenshots_Evidence/08_expired_card_accepted_defect.png) |

---

## BUG-003: Admin can revert a `Delivered` order backwards to `Placed` status
| Field | Details |
|---|---|
| **Bug ID** | BUG-003 |
| **Module** | Admin Dashboard / Order Management |
| **Related Test Case** | `TC-ADM-003` |
| **Severity / Priority** | **Major** / **Medium** |
| **Status** | Open |
| **Environment** | Windows • Google Chrome (Headless CDP) • `1280×820` |
| **Preconditions** | Logged in as `admin@cravedash.com`; order `CD-1001` has status `Delivered` |
| **Steps to Reproduce** | 1. Navigate to `#admin` → **Manage Orders**<br>2. Change `CD-1001` status dropdown from **Delivered** to **Placed** |
| **Expected Result** | Terminal statuses (`Delivered`, `Cancelled`) are locked or backward transitions rejected with an error message. |
| **Actual Result** | Order `CD-1001` reverted from `Delivered` back to `Placed`. Toast confirmed `"Order CD-1001 updated to Placed."` and KPI **Active Orders** inflated from `1` to `2`. |
| **Evidence** | [11_admin_invalid_status_rollback_defect.png](../07_Screenshots_Evidence/11_admin_invalid_status_rollback_defect.png) |

---

## BUG-004: Admin Edit Restaurant accepts and saves negative minimum order value (`₹-50`)
| Field | Details |
|---|---|
| **Bug ID** | BUG-004 |
| **Module** | Restaurant & Food Management |
| **Related Test Case** | `TC-ADM-006` |
| **Severity / Priority** | **Medium** / **Medium** |
| **Status** | Open |
| **Environment** | Windows • Google Chrome (Headless CDP) • `1280×820` |
| **Preconditions** | Logged in as `admin@cravedash.com`; on Admin → **Manage Restaurants** |
| **Steps to Reproduce** | 1. Click **Edit** on *Dosa Corner Express*<br>2. Set **Min Order (₹)** to `-50`<br>3. Click **Save Restaurant** |
| **Expected Result** | Validation error shown: *"Minimum order must be 0 or greater."* Update rejected. |
| **Actual Result** | Update succeeded with toast `"Restaurant saved."` and table displayed `₹-50`. |
| **Evidence** | [12_admin_negative_min_order_defect.png](../07_Screenshots_Evidence/12_admin_negative_min_order_defect.png) |

---

## OBS-001 (Minor UX Enhancement): Unauthenticated `#orders` deep-link retains previous page behind modal
| Field | Details |
|---|---|
| **Observation ID** | OBS-001 |
| **Module** | User Login & Logout / UX |
| **Related Test Case** | `TC-SEC-001` |
| **Severity / Priority** | Low / Low |
| **Status** | Open (Enhancement) |
| **Notes** | No private data is exposed. Clearing `#app-main` to a clean auth-prompt backdrop before opening the Login modal would improve visual polish. |
| **Evidence** | [13_unauth_orders_background_ux.png](../07_Screenshots_Evidence/13_unauth_orders_background_ux.png) |
