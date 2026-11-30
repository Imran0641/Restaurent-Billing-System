"""Menu Routes - Fetch categories and menu items"""
from flask import Blueprint, jsonify, request
from db_config import execute_query

menu_bp = Blueprint('menu', __name__)

@menu_bp.route('/categories', methods=['GET'])
def get_categories():
    rows = execute_query("SELECT * FROM categories ORDER BY sort_order")
    return jsonify({'success': True, 'data': rows})

@menu_bp.route('/items', methods=['GET'])
def get_items():
    category_id = request.args.get('category_id')
    search = request.args.get('search', '')
    if category_id:
        rows = execute_query(
            "SELECT m.*, c.name as category_name FROM menu m JOIN categories c ON m.category_id=c.id WHERE m.category_id=%s AND m.is_available=1",
            (category_id,)
        )
    elif search:
        rows = execute_query(
            "SELECT m.*, c.name as category_name FROM menu m JOIN categories c ON m.category_id=c.id WHERE m.name LIKE %s AND m.is_available=1",
            (f'%{search}%',)
        )
    else:
        rows = execute_query(
            "SELECT m.*, c.name as category_name FROM menu m JOIN categories c ON m.category_id=c.id WHERE m.is_available=1 ORDER BY c.sort_order, m.name"
        )
    return jsonify({'success': True, 'data': rows})

@menu_bp.route('/items/<int:item_id>', methods=['GET'])
def get_item(item_id):
    row = execute_query("SELECT * FROM menu WHERE id=%s", (item_id,), fetch='one')
    if row:
        return jsonify({'success': True, 'data': row})
    return jsonify({'success': False, 'message': 'Item not found'}), 404
