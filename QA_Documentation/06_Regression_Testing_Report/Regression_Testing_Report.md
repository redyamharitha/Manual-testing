# Retesting & Regression Testing Report — CraveDash

## Status of Phase 7 (Honest Reporting)
Per the project QA mandate, **application source code has NOT been modified** and no defects have been patched by QA. Therefore, all 4 confirmed defects remain **Open — Pending Developer Fix**, and **no defect is falsely marked Retested/Closed**.

---

## 1. Defect Retest Plan (Once Fixes Are Delivered)
| Bug ID | Required Developer Fix | Retest Test Cases | Current Retest Status |
|---|---|---|---|
| **BUG-001** | Add mobile hamburger/drawer menu and fix flex/overflow rules under `@media (max-width: 820px)` | `TC-HOME-002` (+ check `390×844`, `768×1024`) | Pending Developer Fix |
| **BUG-002** | Validate card `MM/YY` against current UTC/local month & year in `POST /api/orders` | `TC-PAY-002` (+ boundary: previous month, current month, next month) | Pending Developer Fix |
| **BUG-003** | Enforce valid order status state machine in `PATCH /api/admin/orders/:id/status` | `TC-ADM-003` (+ test `Cancelled → Placed`, `Preparing → Placed`) | Pending Developer Fix |
| **BUG-004** | Add `if (Number.isNaN(minOrder) || minOrder < 0)` check in `PUT /api/admin/restaurants/:id` | `TC-ADM-006` (+ edit `deliveryFee: -1`, `minOrder: 0` valid boundary) | Pending Developer Fix |

---

## 2. Targeted Regression Test Suite (Impact Matrix)
When developers patch the bugs above, execute the following **regression scope** to confirm fixes do not break working features:

| Fixed Defect | Related Areas to Regress | Specific Test Cases |
|---|---|---|
| **BUG-001** (Mobile CSS/Nav) | Desktop header layout, modal sizing, cart & checkout responsiveness | `TC-HOME-001`, `TC-REST-001`, `TC-DET-001`, `TC-CHK-002` |
| **BUG-002** (Card Expiry Check) | Valid Card payment, COD payment, UPI payment, coupon discount total | `TC-PAY-001`, `TC-PRICE-001`, `TC-TRK-001`, `TC-TRK-002` |
| **BUG-003** (Order Status FSM) | Forward lifecycle (`Placed→Confirmed→Preparing→Out for Delivery→Delivered`), Admin KPIs, Customer Cancel button visibility | `TC-ADM-002`, `TC-ORD-001`, `TC-TRK-001`, `TC-TRK-002` |
| **BUG-004** (Admin Edit Validation) | Creating new restaurants, editing valid restaurant fields, menu CRUD, cart minimum-order guard | `TC-ADM-004`, `TC-ADM-005`, `TC-ADM-007`, `TC-ADM-008` |

---

## 3. Diagnostic Verification Performed in Cycle 1
- **`TC-TRK-002` (Cancel Order):** Initial script timing check flagged an empty `.alert-error` selector prior to DOM re-render. Targeted re-verification (`debug_cancel.js` + direct API check) confirmed `POST /api/orders/CD-1002/cancel` returns `200 OK` and UI displays `"This order was cancelled."` — updated to **Pass** in `Test_Cases.xlsx`. No defect existed in Cancel Order functionality.
