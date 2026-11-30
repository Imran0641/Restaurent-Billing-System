"""Admin Routes - Dashboard, Menu Management, Reports"""
from flask import Blueprint, jsonify, request
from db_config import execute_query

admin_bp = Blueprint('admin', __name__)

# ─── Auth ─────────────────────────────────────────────────────────────────────
@admin_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    username = data.get('username', '').strip()
    password = data.get('password', '').strip()
    if not username or not password:
        return jsonify({'success': False, 'message': 'Username and password required'}), 400

    user = execute_query("SELECT * FROM admin_users WHERE username=%s", (username,), fetch='one')
    if not user:
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401

    stored = user.get('password_hash', '')
    # Try bcrypt first, then plain-text fallback (demo)
    match = False
    try:
        import bcrypt
        match = bcrypt.checkpw(password.encode(), stored.encode())
    except Exception:
        match = (stored == password)

    if match:
        return jsonify({'success': True, 'data': {
            'id': user['id'], 'username': user['username'], 'role': user['role']
        }})
    return jsonify({'success': False, 'message': 'Invalid credentials'}), 401

# ─── Dashboard ────────────────────────────────────────────────────────────────
@admin_bp.route('/dashboard', methods=['GET'])
def dashboard():
    total_orders   = execute_query("SELECT COUNT(*) as count FROM orders", fetch='one')
    total_users    = execute_query("SELECT COUNT(*) as count FROM users", fetch='one')
    daily   = execute_query("SELECT COALESCE(SUM(amount),0) as rev FROM payments WHERE DATE(paid_at)=CURDATE() AND status='completed'", fetch='one')
    weekly  = execute_query("SELECT COALESCE(SUM(amount),0) as rev FROM payments WHERE WEEK(paid_at)=WEEK(NOW()) AND YEAR(paid_at)=YEAR(NOW()) AND status='completed'", fetch='one')
    monthly = execute_query("SELECT COALESCE(SUM(amount),0) as rev FROM payments WHERE MONTH(paid_at)=MONTH(NOW()) AND YEAR(paid_at)=YEAR(NOW()) AND status='completed'", fetch='one')
    pending = execute_query("SELECT COUNT(*) as count FROM orders WHERE status IN ('pending','confirmed','preparing')", fetch='one')
    return jsonify({'success': True, 'data': {
        'daily_revenue':   float(daily['rev'])   if daily   else 0,
        'weekly_revenue':  float(weekly['rev'])  if weekly  else 0,
        'monthly_revenue': float(monthly['rev']) if monthly else 0,
        'total_orders':    total_orders['count'] if total_orders else 0,
        'total_users':     total_users['count']  if total_users  else 0,
        'pending_orders':  pending['count']       if pending      else 0,
    }})

# ─── Orders ───────────────────────────────────────────────────────────────────
@admin_bp.route('/orders', methods=['GET'])
def get_orders():
    page   = int(request.args.get('page', 1))
    limit  = int(request.args.get('limit', 20))
    offset = (page - 1) * limit
    orders = execute_query(
        """SELECT o.id, o.table_no, o.total, o.status, o.created_at,
                  u.name as user_name, u.phone as user_phone,
                  p.method as payment_method
           FROM orders o
           LEFT JOIN users    u ON o.user_id  = u.id
           LEFT JOIN payments p ON p.order_id = o.id
           ORDER BY o.created_at DESC
           LIMIT %s OFFSET %s""",
        (limit, offset)
    )
    # Serialise datetime objects
    for o in orders:
        if o.get('created_at'):
            o['created_at'] = str(o['created_at'])
    total = execute_query("SELECT COUNT(*) as count FROM orders", fetch='one')
    return jsonify({'success': True, 'data': orders, 'total': total['count'] if total else 0})

@admin_bp.route('/orders/<int:order_id>/delete', methods=['DELETE'])
def delete_order(order_id):
    execute_query("DELETE FROM order_items WHERE order_id=%s", (order_id,), fetch='none')
    execute_query("DELETE FROM orders WHERE id=%s",            (order_id,), fetch='none')
    return jsonify({'success': True, 'message': f'Order {order_id} deleted'})

# ─── Menu CRUD ────────────────────────────────────────────────────────────────
@admin_bp.route('/menu', methods=['GET'])
def get_menu():
    items = execute_query(
        "SELECT m.*, c.name as category_name FROM menu m JOIN categories c ON m.category_id=c.id ORDER BY c.sort_order, m.name"
    )
    return jsonify({'success': True, 'data': items})

@admin_bp.route('/menu', methods=['POST'])
def add_menu_item():
    data = request.get_json() or {}
    name        = (data.get('name') or '').strip()
    category_id = data.get('category_id')
    price       = data.get('price')
    if not name or not category_id or price is None:
        return jsonify({'success': False, 'message': 'name, category_id and price are required'}), 400

    # image_url can be a remote URL OR a base64 data-URL from the file upload
    image_url   = data.get('image_url') or None
    description = data.get('description', '')
    is_veg      = bool(data.get('is_veg', True))

    iid = execute_query(
        "INSERT INTO menu (name, category_id, price, description, image_url, is_veg) VALUES (%s,%s,%s,%s,%s,%s)",
        (name, category_id, float(price), description, image_url, is_veg),
        fetch='lastrowid'
    )
    return jsonify({'success': True, 'id': iid})

@admin_bp.route('/menu/<int:item_id>', methods=['PUT'])
def update_menu_item(item_id):
    data = request.get_json() or {}

    # image_url: keep existing value if key not provided at all
    if 'image_url' in data:
        image_url = data['image_url'] or None   # empty string → NULL
    else:
        existing  = execute_query("SELECT image_url FROM menu WHERE id=%s", (item_id,), fetch='one')
        image_url = existing['image_url'] if existing else None

    execute_query(
        "UPDATE menu SET name=%s, category_id=%s, price=%s, description=%s, image_url=%s, is_veg=%s, is_available=%s WHERE id=%s",
        (
            data.get('name', ''),
            data.get('category_id'),
            float(data.get('price', 0)),
            data.get('description', ''),
            image_url,
            bool(data.get('is_veg', True)),
            bool(data.get('is_available', True)),
            item_id,
        ),
        fetch='none'
    )
    return jsonify({'success': True})

@admin_bp.route('/menu/<int:item_id>', methods=['DELETE'])
def delete_menu_item(item_id):
    execute_query("UPDATE menu SET is_available=0 WHERE id=%s", (item_id,), fetch='none')
    return jsonify({'success': True})

# ─── Categories ───────────────────────────────────────────────────────────────
@admin_bp.route('/categories', methods=['GET'])
def get_categories():
    rows = execute_query("SELECT * FROM categories ORDER BY sort_order")
    return jsonify({'success': True, 'data': rows})
