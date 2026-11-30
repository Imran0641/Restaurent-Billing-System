"""User Routes - Login, Place Orders, Payments"""
from flask import Blueprint, jsonify, request
from db_config import execute_query

user_bp = Blueprint('user', __name__)


@user_bp.route('/login', methods=['POST'])
def login():
    data  = request.get_json() or {}
    name  = data.get('name',  '').strip()
    phone = data.get('phone', '').strip()
    if not name or not phone:
        return jsonify({'success': False, 'message': 'Name and phone are required'}), 400

    user = execute_query("SELECT * FROM users WHERE phone=%s", (phone,), fetch='one')
    if not user:
        uid  = execute_query("INSERT INTO users (name, phone) VALUES (%s,%s)", (name, phone), fetch='lastrowid')
        user = {'id': uid, 'name': name, 'phone': phone}
    return jsonify({'success': True, 'data': user})


@user_bp.route('/order', methods=['POST'])
def place_order():
    data           = request.get_json() or {}
    user_id        = data.get('user_id')
    table_no       = data.get('table_no')
    items          = data.get('items', [])
    payment_method = data.get('payment_method', 'cash')
    notes          = data.get('notes', '')

    if not table_no or not items:
        return jsonify({'success': False, 'message': 'Table number and items required'}), 400

    subtotal = sum(i['price'] * i['quantity'] for i in items)
    tax      = round(subtotal * 0.05, 2)
    total    = round(subtotal + tax, 2)

    order_id = execute_query(
        "INSERT INTO orders (user_id, table_no, subtotal, tax, total, status, notes) VALUES (%s,%s,%s,%s,%s,'pending',%s)",
        (user_id, table_no, subtotal, tax, total, notes),
        fetch='lastrowid'
    )

    for item in items:
        execute_query(
            "INSERT INTO order_items (order_id, item_id, quantity, unit_price, subtotal) VALUES (%s,%s,%s,%s,%s)",
            (order_id, item['id'], item['quantity'], item['price'], item['price'] * item['quantity']),
            fetch='none'
        )

    execute_query(
        "INSERT INTO payments (order_id, method, amount, status) VALUES (%s,%s,%s,'completed')",
        (order_id, payment_method, total),
        fetch='none'
    )

    receipt = build_receipt(order_id)
    return jsonify({'success': True, 'order_id': order_id, 'receipt': receipt})


def build_receipt(order_id):
    order = execute_query(
        """SELECT o.*, u.name as user_name, u.phone as user_phone, p.method as payment_method
           FROM orders o
           LEFT JOIN users    u ON o.user_id  = u.id
           LEFT JOIN payments p ON p.order_id = o.id
           WHERE o.id=%s""",
        (order_id,), fetch='one'
    )
    if order:
        # FIX: serialise datetime
        if order.get('created_at'):
            order['created_at'] = str(order['created_at'])
        order['items'] = execute_query(
            "SELECT oi.*, m.name as item_name FROM order_items oi JOIN menu m ON oi.item_id=m.id WHERE oi.order_id=%s",
            (order_id,)
        )
    return order


@user_bp.route('/receipt/<int:order_id>', methods=['GET'])
def get_receipt(order_id):
    receipt = build_receipt(order_id)
    if receipt:
        return jsonify({'success': True, 'data': receipt})
    return jsonify({'success': False, 'message': 'Order not found'}), 404
