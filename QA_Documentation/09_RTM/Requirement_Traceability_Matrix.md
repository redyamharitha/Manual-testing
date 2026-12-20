# Requirement Traceability Matrix (RTM) — CraveDash

Maps every functional module requirement (`REQ-001` to `REQ-021`) forward to **Test Scenarios**, **Test Cases**, **Execution Status**, and **Defect IDs**, ensuring **100% requirements coverage** across all implemented modules.

> Filterable Excel version: [Requirement_Traceability_Matrix.xlsx](Requirement_Traceability_Matrix.xlsx)

| Req ID | Module / Requirement | Test Scenarios | Mapped Test Case IDs | Total TCs | Passed | Failed | Open Bug / Obs | Coverage Status |
|---|---|---|---|---:|---:|---:|---|---|
| **REQ-001** | User Registration & Validations | TS-03 to TS-09 | `TC-REG-001`..`TC-REG-007` | 7 | 7 | 0 | — | Covered (100% Pass) |
| **REQ-002** | User Login, Logout & Deep-link Auth | TS-10 to TS-13 | `TC-AUTH-001`..`TC-AUTH-004`, `TC-SEC-001` | 5 | 5 | 0 | `OBS-001` | Covered (100% Pass) |
| **REQ-003** | Forgot Password & Reset Flow | TS-14, TS-15 | `TC-FP-001`, `TC-FP-002`, `TC-EXCL-004` | 3 | 2 | 0 | *(SMTP excluded)* | Covered (Local Flow Pass) |
| **REQ-004** | Homepage (Desktop & Mobile UI) | TS-01, TS-02 | `TC-HOME-001`, `TC-HOME-002` | 2 | 1 | 1 | **`BUG-001`** | Defect Open |
| **REQ-005** | Restaurant Listings (Filter/Sort) | TS-16 to TS-19 | `TC-REST-001`..`TC-REST-004` | 4 | 4 | 0 | — | Covered (100% Pass) |
| **REQ-006** | Food Categories & Dietary Filter | TS-20, TS-21 | `TC-CAT-001`, `TC-CAT-002` | 2 | 2 | 0 | — | Covered (100% Pass) |
| **REQ-007** | Food Search & Empty State | TS-22 to TS-24 | `TC-SRCH-001`..`TC-SRCH-003` | 3 | 3 | 0 | — | Covered (100% Pass) |
| **REQ-008** | Food Details Modal & Availability | TS-25 to TS-27 | `TC-DET-001`..`TC-DET-003` | 3 | 3 | 0 | — | Covered (100% Pass) |
| **REQ-009** | Add to Cart & Single-Restaurant Guard | TS-28 | `TC-CART-001` | 1 | 1 | 0 | — | Covered (100% Pass) |
| **REQ-010** | Remove from Cart & Clear Cart | TS-35 | `TC-CART-005` | 1 | 1 | 0 | — | Covered (100% Pass) |
| **REQ-011** | Update Item Quantity & Max Limit | TS-32, TS-33 | `TC-CART-003`, `TC-CART-004` | 2 | 2 | 0 | — | Covered (100% Pass) |
| **REQ-012** | Price Calculation, GST & Coupons | TS-29 to TS-31, TS-34 | `TC-CART-002`, `TC-PRICE-001`..`TC-PRICE-003` | 4 | 4 | 0 | — | Covered (100% Pass) |
| **REQ-013** | Checkout & Guest Protection | TS-36, TS-37 | `TC-CHK-001`, `TC-CHK-002` | 2 | 2 | 0 | — | Covered (100% Pass) |
| **REQ-014** | Address Management (CRUD & Pincode) | TS-45, TS-46 | `TC-ADDR-001`, `TC-ADDR-002` | 2 | 2 | 0 | — | Covered (100% Pass) |
| **REQ-015** | Payment Validation (COD / UPI / Card) | TS-38, TS-39 | `TC-PAY-001`, `TC-PAY-002`, `TC-EXCL-003` | 3 | 1 | 1 | **`BUG-002`** | Defect Open |
| **REQ-016** | Order Placement | TS-39, TS-40 | `TC-TRK-001` *(post-checkout)* | 1 | 1 | 0 | — | Covered (100% Pass) |
| **REQ-017** | Order History | TS-41 | `TC-ORD-001` | 1 | 1 | 0 | — | Covered (100% Pass) |
| **REQ-018** | Order Tracking & Cancellation | TS-40, TS-42 | `TC-TRK-001`, `TC-TRK-002` | 2 | 2 | 0 | — | Covered (100% Pass) |
| **REQ-019** | Profile Management (Edit & Validation) | TS-43, TS-44 | `TC-PROF-001`, `TC-PROF-002` | 2 | 2 | 0 | — | Covered (100% Pass) |
| **REQ-020** | Admin Dashboard, RBAC & Order Status | TS-47 to TS-49 | `TC-ADM-001`..`TC-ADM-003` | 3 | 2 | 1 | **`BUG-003`** | Defect Open |
| **REQ-021** | Admin Restaurant & Menu CRUD | TS-50 | `TC-ADM-004`..`TC-ADM-008` | 5 | 4 | 1 | **`BUG-004`** | Defect Open |
| **NFR-001** | Cross-Browser & Load (Out of Scope) | — | `TC-EXCL-001`, `TC-EXCL-002`, `TC-EXCL-005` | 3 | 0 | 0 | — | Not Executed (Out of Scope) |
