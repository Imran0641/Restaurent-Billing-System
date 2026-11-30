# Undo yesterdays chnages

## Steps
1. Identify yesterdays changes in frontend/js/app.js and frontend/index.html related to receipt preview + user confirm payment flow.
2. Revert user flow to previous behavior (remove preview/confirm modal logic and restore single-step "Confirm & View Receipt").
3. Remove extra user modals from frontend/index.html: `receipt-preview-modal` and `user-pay-confirm-modal`.
4. Remove UI wiring in frontend/js/app.js: pending order draft, `_pendingOrder`, `showReceiptPreview`, `confirmUserPayment` and related button handlers.
5. Restore original user receipt placement call path (UserModule.submitUserLogin should call API.userLogin + API.placeOrder immediately and show receipt modal).
6. Keep cashier flow unchanged.
7. Smoke test: user dining -> place order; cashier -> quick bill/revenue; admin dashboard loads without JS errors.

