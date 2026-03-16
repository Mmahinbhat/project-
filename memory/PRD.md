# BijnisBooks ERP - Product Requirements Document

## Original Problem Statement
Build an enterprise-grade ERP system with comprehensive features for retail business management including POS, inventory, purchases, sales, accounting, GST compliance, and multi-store support.

## User Personas
1. **Store Owner/Superadmin** - Full access to all features, manages multiple stores
2. **Store Manager** - Access to POS, inventory, sales for their assigned store
3. **Sales Staff** - Limited to POS operations
4. **Accountant** - Access to accounting, ledger, and reports

## Core Requirements
### Completed Features
- [x] Multi-store POS system with GST support
- [x] Inventory management with stock transfers
- [x] Customer management with loyalty points
- [x] Supplier/vendor management
- [x] Purchase orders and purchase invoices
- [x] Sales invoicing with CGST/SGST breakdown
- [x] Double-entry accounting system
- [x] Central GST configuration (default 5% GST)
- [x] RBAC (Role-Based Access Control)
- [x] Dashboard with analytics
- [x] E-commerce checkout flow for public store
- [x] WhatsApp integration for invoice sharing
- [x] Thermal printer support
- [x] PDF invoice generation with CGST/SGST split

### In Progress
- [ ] Backend refactoring - modular routers created, need to remove duplicates from server.py
- [ ] Performance optimization - lazy loading improvements
- [ ] Purchase Orders link visibility in RBAC

### Backlog (P1-P2)
- [ ] AiSensy WhatsApp API integration (JWT provided)
- [ ] Item-wise GST mapping via HSN codes
- [ ] Store subdomain DNS configuration

## Technical Architecture
```
/app
├── backend
│   ├── routes/              # Modular FastAPI routers
│   │   ├── sales.py
│   │   ├── purchase.py
│   │   ├── inventory.py
│   │   ├── settings.py
│   │   └── ...
│   ├── tests/
│   │   └── test_routers.py
│   ├── utils/deps.py        # JWT and DB utilities
│   └── server.py            # Main server (41K+ lines - needs cleanup)
└── frontend
    └── src/
        ├── pages/
        ├── components/
        └── contexts/
```

## Key Integrations
- MongoDB for data storage
- JWT authentication
- ExchangeRate-API for currency conversion
- WhatsApp Web for invoice sharing

## Session Updates

### March 8, 2026
- **NEW FEATURE: Factory Reset Module** - Admin-only data wipe functionality like mobile phone factory reset
  - Full Factory Reset: Wipe all business data (preserves superadmin + default store)
  - Selective Reset: Choose specific categories (sales, purchases, inventory, items, customers, suppliers, employees, accounting, settings)
  - Backup Download: Download complete JSON backup before reset (158KB with 20+ collections)
  - **Auto-Backup Scheduler**: Automatically downloads backup before any reset operation (enabled by default)
  - **Data Import/Restore**: Upload JSON backup files to restore data with category selection
  - Security: Password + text confirmation ("FACTORY RESET" or "CONFIRM RESET")
  - 4 Tabs: Overview, Restore, Selective Reset, Full Reset
  - Frontend: `/app/frontend/src/pages/FactoryResetPage.js`
  - Backend APIs: `GET /api/admin/backup`, `POST /api/admin/factory-reset`, `POST /api/admin/selective-reset`, `POST /api/admin/restore-from-file`
  - Testing: 100% pass rate (see `/app/test_reports/iteration_135.json`)

- **FIXED Data Freshness Issue**: Disabled frontend caching in `PurchaseInvoicesPage.js`
  - Set `CACHE_TTL = 0` to ensure fresh data on every fetch
  - Previously 30-second cache was causing stale data in dropdowns
- **VERIFIED P0 Issues**:
  - ✅ **Add Item dropdown in Purchase Invoice** - WORKING (4 products visible: JACKET-M, Item-8595ae, Item-9a3596)
  - ✅ **Data freshness** - WORKING (cache disabled, new products appear immediately)
  - ✅ **Employee visibility in attendance** - WORKING (6 employees visible, new employees appear correctly)
- **Testing Results**: 
  - Backend: 66% pass rate (4 passed, 2 skipped due to test data constraints)
  - Frontend: 100% pass rate
  - See `/app/test_reports/iteration_133.json` for details
- **Code Review Verified**:
  - `InventoryService.process_return` correctly adds stock back for sale_return type
  - `delete_stock_transfer` correctly reverses stock using InventoryService

### March 4, 2026
- **FIXED RBAC Module Count**: Updated RBAC Permissions page to show all **84 modules** (was showing 78)
  - Added missing modules: `superadmin_dashboard`, `subscriptions`, `rbac_admin`, `autoheal`, `settings`, `stock_receiver`, `smart_scanner`
  - Synced `PermissionContext.js` with `RBACPermissionsPage.js` for consistency
  - Updated module count in User Management and Role Templates tabs

- **REFACTORED PDF Generation**: Created centralized utility at `/app/frontend/src/utils/invoicePdfGenerator.js`
  - Eliminates duplicated PDF code across POSPage.js, SalesPage.js, ReceiptGenerator.js
  - Professional A4 invoice format with proper alignment
  - Includes MRP column, CGST/SGST split, Terms & Conditions
- Updated POSPage.js, SalesPage.js, ReceiptGenerator.js to use the centralized utility
- Testing confirmed: PDF generation working correctly with proper formatting

### March 2, 2026
- Fixed PDF and thermal print formats to show CGST/SGST breakdown instead of single GST line
- Updated 10+ files across POS, Sales, Invoices, Receipts, Quotations, and more
- All invoice formats now show: `CGST (X%): ₹amount` + `SGST (X%): ₹amount`

## Test Credentials
- **Superadmin**: superadmin@bijnisbooks.com / admin123
- **Test Store**: Test Store (default)

## Known Issues
1. ~~Purchase Orders link not visible for some users~~ - **RESOLVED**: Visible for superadmin. Non-superadmin users need `purchase_orders` permission in RBAC
2. Large server.py file (42K+ lines) with duplicate code from modular routers - **REFACTORING PLANNED**
3. ~~Add Item dropdown not visible in Purchase Invoice~~ - **RESOLVED** (March 8, 2026): Cache disabled
4. ~~Data staleness/latency issues~~ - **RESOLVED** (March 8, 2026): Cache TTL set to 0
5. ~~Stock transfer deletion not reversing stock~~ - **RESOLVED** (March 8, 2026): Added "approved" status check
6. ~~Sales return stock update not working~~ - **RESOLVED** (March 8, 2026): E2E tested and verified

## Backend Refactoring Roadmap (P2-8)
**Current State**: server.py is 42,013 lines with duplicate code from modular routers

**Existing Routes (in /app/backend/routes/):**
- accounting_reports.py, auth.py, chat.py, customers.py, ecommerce.py
- employees.py, fabric_catalogue.py, face_attendance.py, gst_reports.py
- hr.py, inventory.py, items.py, ledger.py, purchase_orders.py
- quotations.py, recycle_bin.py, reports.py, salary.py, sales_orders.py
- settings.py, stock.py, superadmin.py, users.py

**Priority Modules to Extract from server.py:**
1. **Auth & Users** (Lines 2615-3640): Authentication, login, register, forgot password
2. **RBAC** (Lines 4421-5188): Role-based access control
3. **Sales & Returns** (Lines 16500-17500): Sales transactions and returns
4. **Purchases** (Lines 10000-12000): Purchase invoices and returns
5. **Stock Transfers** (Lines 15000-15700): Inter-store transfers
6. **Factory Reset** (Lines 41629-41860): New admin data wipe module

**Approach:**
- Extract one module at a time
- Update imports in server.py
- Test thoroughly after each extraction
- Remove duplicate code from server.py
