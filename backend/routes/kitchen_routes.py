"""Kitchen Routes - Order management for kitchen staff"""
from flask import Blueprint, jsonify, request
from db_config import execute_query

kitchen_bp = Blueprint('kitchen', __name__)

VALID_STATUSES = ['pending', 'confirmed', 'preparing', 'ready', 'completed']


def _serialize(obj):
    """Convert datetime/Decimal objects to JSON-serializable types."""
    if obj is None:
        return None
    return str(obj)


@kitchen_bp.route('/orders', methods=['GET'])
def get_orders():
    status_filter = request.args.get('status', '')
    if status_filter:
        orders = execute_query(
            """SELECT o.id, o.table_no, o.status, o.created_at, o.notes,
                      u.name as user_name
               FROM orders o LEFT JOIN users u ON o.user_id=u.id
               WHERE o.status=%s ORDER BY o.created_at ASC""",
            (status_filter,)
        )
    else:
        orders = execute_query(
            """SELECT o.id, o.table_no, o.status, o.created_at, o.notes,
                      u.name as user_name
               FROM orders o LEFT JOIN users u ON o.user_id=u.id
               WHERE o.status NOT IN ('completed','cancelled')
               ORDER BY o.created_at ASC"""
        )

    for order in orders:
        # FIX: serialise datetime so JSON encoder doesn't crash
        if order.get('created_at'):
            order['created_at'] = str(order['created_at'])
        order['items'] = execute_query(
            "SELECT oi.quantity, m.name FROM order_items oi JOIN menu m ON oi.item_id=m.id WHERE oi.order_id=%s",
            (order['id'],)
        )

    return jsonify({'success': True, 'data': orders})


@kitchen_bp.route('/orders/<int:order_id>/status', methods=['PUT'])
def update_status(order_id):
    data = request.get_json() or {}
    new_status = data.get('status')
    if new_status not in VALID_STATUSES:
        return jsonify({'success': False, 'message': 'Invalid status'}), 400
    execute_query("UPDATE orders SET status=%s WHERE id=%s", (new_status, order_id), fetch='none')
    return jsonify({'success': True, 'message': f'Order {order_id} updated to {new_status}'})
