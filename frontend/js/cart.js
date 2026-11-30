/**
 * cart.js — Cart management for the User and Cashier modules
 */

const Cart = (() => {
  let items = {};  // {itemId: {id, name, price, quantity, is_veg}}

  const listeners = [];

  function notify() { listeners.forEach(fn => fn(items)); }

  function add(item) {
    if (items[item.id]) {
      items[item.id].quantity += 1;
    } else {
      items[item.id] = { ...item, quantity: 1 };
    }
    notify();
    return items[item.id].quantity;
  }

  function remove(itemId) {
    if (!items[itemId]) return;
    items[itemId].quantity -= 1;
    if (items[itemId].quantity <= 0) {
      delete items[itemId];
    }
    notify();
  }

  function setQty(itemId, qty) {
    if (qty <= 0) { delete items[itemId]; }
    else if (items[itemId]) { items[itemId].quantity = qty; }
    notify();
  }

  function clear() { items = {}; notify(); }

  function getItems() { return Object.values(items); }

  function getCount() { return Object.values(items).reduce((s, i) => s + i.quantity, 0); }

  function getSubtotal() { return Object.values(items).reduce((s, i) => s + i.price * i.quantity, 0); }

  function getTax(rate = 0.05) { return +(getSubtotal() * rate).toFixed(2); }

  function getTotal() { return +(getSubtotal() + getTax()).toFixed(2); }

  function getQty(itemId) { return items[itemId]?.quantity || 0; }

  function onChange(fn) { listeners.push(fn); }

  function toOrderItems() {
    return getItems().map(i => ({
      id: i.id, name: i.name, price: i.price,
      quantity: i.quantity, is_veg: i.is_veg
    }));
  }

  return { add, remove, setQty, clear, getItems, getCount, getSubtotal, getTax, getTotal, getQty, onChange, toOrderItems };
})();
