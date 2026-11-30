"""Cashier Routes"""
from flask import Blueprint, jsonify, request
from db_config import execute_query

cashier_bp = Blueprint('cashier', __name__)

def build_receipt(order_id):
    order = execute_query(
        """SELECT o.*, 
                  p.method as payment_method
           FROM orders o
           LEFT JOIN payments p ON p.order_id = o.id
           WHERE o.id=%s""",
        (order_id,), fetch='one'
    )
    if order:
        if order.get('created_at'):
            order['created_at'] = str(order['created_at'])
        order['items'] = execute_query(
            """SELECT oi.quantity, oi.unit_price, oi.subtotal, m.name as item_name
               FROM order_items oi
               JOIN menu m ON oi.item_id=m.id
              WHERE oi.order_id=%s""",
            (order_id,)
        )
    return order


@cashier_bp.route('/quick-bill', methods=['POST'])
def quick_bill():
    data = request.get_json() or {}
    table_no = data.get('table_no', 'Walk-in')
    items = data.get('items', [])
    payment_method = data.get('payment_method', 'cash')

    subtotal = sum(i['price'] * i['quantity'] for i in items)
    tax = round(subtotal * 0.05, 2)
    total = round(subtotal + tax, 2)

    order_id = execute_query(
        "INSERT INTO orders (table_no, subtotal, tax, total, status) VALUES (%s,%s,%s,%s,'completed')",
        (table_no, subtotal, tax, total), fetch='lastrowid'
    )

    for item in items:
        execute_query(
            "INSERT INTO order_items (order_id, item_id, quantity, unit_price, subtotal) VALUES (%s,%s,%s,%s,%s)",
            (order_id, item['id'], item['quantity'], item['price'], item['price'] * item['quantity']), fetch='none'
        )

    execute_query(
        "INSERT INTO payments (order_id, method, amount, status) VALUES (%s,%s,%s,'completed')",
        (order_id, payment_method, total), fetch='none'
    )

    receipt = build_receipt(order_id)
    return jsonify({'success': True, 'order_id': order_id, 'total': total, 'receipt': receipt})


@cashier_bp.route('/revenue', methods=['GET'])
def revenue():
    daily = execute_query("SELECT COALESCE(SUM(amount),0) as rev FROM payments WHERE DATE(paid_at)=CURDATE() AND status='completed'", fetch='one')
    weekly = execute_query("SELECT COALESCE(SUM(amount),0) as rev FROM payments WHERE WEEK(paid_at)=WEEK(NOW()) AND YEAR(paid_at)=YEAR(NOW()) AND status='completed'", fetch='one')
    monthly = execute_query("SELECT COALESCE(SUM(amount),0) as rev FROM payments WHERE MONTH(paid_at)=MONTH(NOW()) AND YEAR(paid_at)=YEAR(NOW()) AND status='completed'", fetch='one')
    return jsonify({'success': True, 'data': {
        'daily': float(daily['rev']) if daily else 0,
        'weekly': float(weekly['rev']) if weekly else 0,
        'monthly': float(monthly['rev']) if monthly else 0
    }})
