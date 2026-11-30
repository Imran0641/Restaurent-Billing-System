# TODO (Receipt + Payment flow)

## Completed
- [x] Updated user CTA text to: **View Receipt**

## Next
- [ ] Add **User Receipt Preview** modal
- [ ] Add **User Confirm Payment** modal (cash/card/upi)
- [ ] Update `frontend/js/app.js`:
  - [ ] Store pending order on `submitUserLogin`
  - [ ] Show receipt preview first
  - [ ] After user confirms payment, call `API.placeOrder`
  - [ ] Then show the existing `#receipt-modal` (complete receipt)
- [ ] Keep cashier flow unchanged
- [ ] Smoke test both user and cashier flows

