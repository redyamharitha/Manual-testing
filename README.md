# Manual Testing Project — CraveDash Food Delivery Web Application

![Testing Type](https://img.shields.io/badge/Testing-Manual%20QA-e85d04?style=flat-square)
![Test Cases](https://img.shields.io/badge/Test%20Cases-60%20Identified%20%7C%2055%20Executed-2563eb?style=flat-square)
![Pass Rate](https://img.shields.io/badge/Pass%20Rate-92.7%25%20(51%2F55)-16a34a?style=flat-square)
![Defects](https://img.shields.io/badge/Confirmed%20Defects-4%20(1%20Critical%2C%202%20Major%2C%201%20Medium)-dc2626?style=flat-square)
![Modules](https://img.shields.io/badge/Modules%20Covered-21%2F21-1b1f24?style=flat-square)

An end-to-end, industry-style **Software Quality Assurance (Manual Testing)** portfolio project performed on **CraveDash**, a full-stack Food Delivery Web Application.

This repository demonstrates the complete **STLC (Software Testing Life Cycle)** — from requirement analysis, Test Plan, Test Scenarios, Detailed Test Cases, and Requirement Traceability Matrix (RTM) to live browser execution, genuine screenshot evidence, defect reporting (with Severity vs. Priority analysis), regression/retest planning, and the Final Test Summary Report.

---

## 📊 Test Execution Summary

| Metric | Count | Details |
|---|---:|---|
| **Total Test Cases Identified** | **60** | Across 21 functional modules + out-of-scope matrix |
| **Total Executed** | **55** | 91.7% executed on Google Chrome (Desktop `1280×820` & Mobile `375×812`) |
| **Passed** | **51** | 92.7% of executed *(0 browser console errors)* |
| **Failed** | **4** | 7.3% of executed — 4 real confirmed defects |
| **Blocked** | **0** | None |
| **Not Executed** | **5** | Cross-browser (Firefox/Safari), live payment gateway, SMTP, load testing |

---

## 🐞 Confirmed Defects Found

| Bug ID | Summary | Module | Severity | Priority | Evidence |
|---|---|---|---|---|---|
| **BUG-001** | Mobile layout (`375×812`) hides `.main-nav` with no hamburger menu and overflows horizontally | Homepage / Responsive UI | **Major** | **High** | [Screenshot](QA_Documentation/07_Screenshots_Evidence/02_homepage_mobile_375px_defect.png) |
| **BUG-002** | Checkout card validation accepts expired card date (`01/20`), placing order marked `Paid (Simulated)` | Payment / Checkout | **Critical** | **High** | [Screenshot](QA_Documentation/07_Screenshots_Evidence/08_expired_card_accepted_defect.png) |
| **BUG-003** | Admin can revert a `Delivered` order (`CD-1001`) backwards to `Placed`, inflating Active Orders KPI | Admin / Order Mgmt | **Major** | **Medium** | [Screenshot](QA_Documentation/07_Screenshots_Evidence/11_admin_invalid_status_rollback_defect.png) |
| **BUG-004** | Admin Edit Restaurant allows saving negative `minOrder` (`₹-50`) | Restaurant & Food Mgmt | **Medium** | **Medium** | [Screenshot](QA_Documentation/07_Screenshots_Evidence/12_admin_negative_min_order_defect.png) |

*Plus 1 minor UX enhancement (`OBS-001`): unauthorized deep-link to `#orders` retains stale background content behind the Login modal with no data exposure ([Screenshot](QA_Documentation/07_Screenshots_Evidence/13_unauth_orders_background_ux.png)).*

> **Real-World QA Triage Highlight:** During initial execution, `TC-TRK-002` (Cancel Order) timed out waiting for a re-rendered DOM selector. Rather than logging a false-positive bug, it was manually re-verified against the UI button and `POST /api/orders/CD-1002/cancel` (`200 OK`) — confirming order cancellation works as expected and marking it **Pass**.

---

## 📸 Visual Evidence Preview

| Desktop Homepage (Pass) | Mobile 375px Overflow & Missing Nav (`BUG-001`) |
|---|---|
| ![Desktop Homepage](QA_Documentation/07_Screenshots_Evidence/01_homepage_desktop.png) | ![Mobile Defect](QA_Documentation/07_Screenshots_Evidence/02_homepage_mobile_375px_defect.png) |

| Expired Card Accepted (`BUG-002`) | Admin Reverted Delivered Order (`BUG-003`) |
|---|---|
| ![Expired Card Defect](QA_Documentation/07_Screenshots_Evidence/08_expired_card_accepted_defect.png) | ![Admin Rollback Defect](QA_Documentation/07_Screenshots_Evidence/11_admin_invalid_status_rollback_defect.png) |

| Cart Price Calculation (`SAVE10` Coupon) | Admin Negative Min Order (`BUG-004`) |
|---|---|
| ![Cart Coupon Calculation](QA_Documentation/07_Screenshots_Evidence/06_cart_price_calculation_coupon.png) | ![Negative Min Order Defect](QA_Documentation/07_Screenshots_Evidence/12_admin_negative_min_order_defect.png) |

---

## 📁 QA Deliverables & Documentation

| STLC Phase | Document(s) |
|---|---|
| **1. Test Planning** | [Test_Plan.md](QA_Documentation/01_Test_Plan/Test_Plan.md) |
| **2. Test Scenarios** | [Test_Scenarios.md](QA_Documentation/02_Test_Scenarios/Test_Scenarios.md) *(50 scenarios across 21 modules)* |
| **3. Detailed Test Cases** | [Test_Cases.csv](QA_Documentation/03_Test_Cases/Test_Cases.csv) *(viewable in GitHub)* • [Test_Cases.xlsx](QA_Documentation/03_Test_Cases/Test_Cases.xlsx) *(styled Excel with `COUNTIF` summary)* |
| **4. Traceability (RTM)** | [Requirement_Traceability_Matrix.md](QA_Documentation/09_RTM/Requirement_Traceability_Matrix.md) • [Requirement_Traceability_Matrix.xlsx](QA_Documentation/09_RTM/Requirement_Traceability_Matrix.xlsx) |
| **5. Test Execution Report** | [Test_Execution_Report.md](QA_Documentation/05_Test_Execution_Report/Test_Execution_Report.md) |
| **6. Bug Reports** | [Bug_Reports.md](QA_Documentation/04_Bug_Reports/Bug_Reports.md) • [Bug_Reports.csv](QA_Documentation/04_Bug_Reports/Bug_Reports.csv) • [Bug_Reports.xlsx](QA_Documentation/04_Bug_Reports/Bug_Reports.xlsx) *(with Severity vs Priority tab)* |
| **7. Retesting & Regression** | [Regression_Testing_Report.md](QA_Documentation/06_Regression_Testing_Report/Regression_Testing_Report.md) *(code frozen — bugs marked Open / Pending Developer Fix)* |
| **8. Screenshots Evidence** | [07_Screenshots_Evidence/](QA_Documentation/07_Screenshots_Evidence/) *(13 genuine PNG screenshots)* |
| **9. Final Test Summary** | [Final_Test_Summary_Report.md](QA_Documentation/08_Final_Test_Summary/Final_Test_Summary_Report.md) |
| **Interview Walkthrough** | [Interview_Guide.md](QA_Documentation/10_QA_Interview_Guide/Interview_Guide.md) *(pitch, concepts, examples)* |

---

## 🧠 Testing Techniques Demonstrated
- **Positive & Negative Testing** (happy paths vs invalid credentials, emails, phones, UPI, coupons)
- **Boundary Value Analysis (BVA)** (5-char password vs min 6, qty 21 vs max 20, 5-digit pincode vs 6, coupon min order `₹299 < ₹500`, `0` price, negative fees/minOrder)
- **Equivalence Partitioning** (Veg/Non-Veg filters, coupon tiers, COD/UPI/Card payment classes)
- **State Transition Testing** (order lifecycle `Placed → Confirmed → Preparing → Out for Delivery → Delivered`, cancellation rules)
- **Role-Based Access Control (RBAC)** (Guest vs Customer vs Admin route & API protection)
- **UI & Responsive Testing** (Desktop `1280×820` vs Mobile `375×812` overflow & navigation checks)

---

## 🚀 Run CraveDash Locally (Reproduce Every Test Case & Bug)

**Requirements:** Node.js ≥ 18 (zero external npm dependencies)

```bash
git clone https://github.com/redyamharitha/Manual-testing.git
cd Manual-testing
npm start
```
Open: `http://localhost:3000`

Reset local database to initial seed state anytime:
```bash
npm run reset-db
```

### Demo Credentials
| Role | Email | Password |
|---|---|---|
| Customer | `customer@cravedash.com` | `Customer@123` |
| Admin | `admin@cravedash.com` | `Admin@123` |

### Promo Coupons
- `SAVE10` — 10% off up to ₹150 (min order ₹200)
- `FIRST50` — Flat ₹50 off (min order ₹150)
- `FEAST100` — Flat ₹100 off (min order ₹500)

---

## 📂 Repository Structure
```text
Manual-testing/
├── README.md                          # Portfolio overview, metrics, defects & setup
├── package.json                       # Zero-dependency Node.js project scripts
├── server.js                          # REST API backend & static server
├── data/
│   └── seed.js                        # Auto-seeded users, restaurants, menu & sample order
├── public/
│   ├── index.html                     # Single-page app shell
│   ├── styles.css                     # Responsive stylesheet
│   └── app.js                         # Client-side routing & workflows
└── QA_Documentation/
    ├── 01_Test_Plan/
    ├── 02_Test_Scenarios/
    ├── 03_Test_Cases/                 # Excel + CSV
    ├── 04_Bug_Reports/                # Markdown + Excel + CSV
    ├── 05_Test_Execution_Report/
    ├── 06_Regression_Testing_Report/
    ├── 07_Screenshots_Evidence/       # 13 real PNG screenshots
    ├── 08_Final_Test_Summary/
    ├── 09_RTM/                        # Requirement Traceability Matrix (MD + Excel)
    └── 10_QA_Interview_Guide/         # QA Intern interview prep notes
```

*Author: **Redyam Haritha** — Manual QA Testing Portfolio Project*
