# QA Testing Intern — Interview Walkthrough Guide

Use this quick reference to confidently present the **CraveDash Manual Testing Project** during a QA Intern interview.

---

## 1. 60-Second Project Pitch
> "I executed a complete end-to-end Manual Testing project on **CraveDash**, a full-stack Food Delivery Web Application with 21 functional modules and 3 user roles (Guest, Customer, and Admin). I followed the full STLC: I analyzed the architecture, wrote a formal Test Plan, designed 50 Test Scenarios, built an RTM and 60 detailed Test Cases covering positive, negative, boundary, UI, and RBAC cases, executed 55 in-scope tests in Chrome across desktop (`1280×820`) and mobile (`375×812`) viewports, and logged 4 real defects with genuine screenshot evidence, root-cause analysis, and a regression plan. I kept the source code unmodified to respect the QA vs. development separation."

---

## 2. STLC Mapping to This Repository
1. **Requirement Analysis** → Explored architecture, stack, roles, and API endpoints (`Test_Plan.md` §1)
2. **Test Planning** → Scope, out-of-scope, risks, entry/exit criteria (`01_Test_Plan/Test_Plan.md`)
3. **Test Case Design** → 50 Scenarios, 60 Detailed Test Cases, RTM (`02_Test_Scenarios/`, `03_Test_Cases/`, `09_RTM/`)
4. **Test Environment Setup** → Local Node.js server + clean reset seed DB (`data/seed.js`)
5. **Test Execution & Defect Reporting** → 55 executed, 51 Pass, 4 Fail, 13 real PNG screenshots (`04_Bug_Reports/`, `05_Test_Execution_Report/`, `07_Screenshots_Evidence/`)
6. **Test Closure & Regression Plan** → Retest/Regression matrix + Final Summary (`06_Regression_Testing_Report/`, `08_Final_Test_Summary/`)

---

## 3. Common Interview Questions & Project-Specific Answers

**Q: Explain the difference between Severity and Priority using examples from your project.**
- **Severity** is the technical impact on functionality/data integrity (set by QA). **Priority** is business urgency to fix (decided with Product/Lead).
- **High Severity / High Priority:** `BUG-002` — Checkout accepts expired card `01/20` and marks the order Paid.
- **High Severity / Medium Priority:** `BUG-003` — Admin can revert a `Delivered` order backwards to `Placed`, corrupting order state and inflating KPIs, but restricted to the admin panel.
- **Low Severity / Low Priority:** `OBS-001` — Unauthenticated deep-link `#orders` keeps stale page behind Login modal (cosmetic; zero data leaked).

**Q: What Boundary Value Analysis (BVA) tests did you run?**
- Password minimum length: `5` chars rejected (min `6`).
- Cart item quantity limit: `21` rejected and reverted (max `20`).
- Pincode length: `5` digits rejected (must be `6`).
- Coupon minimum order: `FEAST100` (min `₹500`) rejected at subtotal `₹299`.
- Menu price: `₹0` rejected (must be `> 0`).
- Admin Edit Restaurant: negative `minOrder = -50` uncovered **`BUG-004`**.

**Q: Tell me about a time you avoided filing a false-positive bug.**
- During execution of `TC-TRK-002` (Cancel Order), the first check read an empty `.alert-error` before the async DOM re-render completed. Instead of filing a defect immediately, I reproduced it directly through both the Cancel Order UI button and `POST /api/orders/CD-1002/cancel` (`200 OK`), confirming the dialog and cancellation banner worked cleanly. I marked it **Pass** with a triage note.

**Q: What did you exclude from testing, and why?**
- Firefox/Safari cross-browser testing, real payment gateway webhooks, real SMTP email delivery (local mode uses demo reset code), and 50-user load testing (`TC-EXCL-001`..`005`) were transparently tracked as **Not Executed** rather than faked.
