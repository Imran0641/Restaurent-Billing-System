"""
Restaurant Billing System - Flask Backend
Main Application Entry Point
"""

from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
import os

app = Flask(__name__, static_folder='../frontend', static_url_path='')
CORS(app)

app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'restaurant-secret-key-2024')
app.config['UPLOAD_FOLDER'] = '../frontend/images'

# ─── Import & Register Blueprints ───────────────────────────────────────────
from routes.user_routes    import user_bp
from routes.admin_routes   import admin_bp
from routes.cashier_routes import cashier_bp
from routes.kitchen_routes import kitchen_bp
from routes.menu_routes    import menu_bp

app.register_blueprint(user_bp,    url_prefix='/api/user')
app.register_blueprint(admin_bp,   url_prefix='/api/admin')
app.register_blueprint(cashier_bp, url_prefix='/api/cashier')
app.register_blueprint(kitchen_bp, url_prefix='/api/kitchen')
app.register_blueprint(menu_bp,    url_prefix='/api/menu')

# ─── Static File Serving ─────────────────────────────────────────────────────
@app.route('/')
def index():
    return send_from_directory('../frontend', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    try:
        return send_from_directory('../frontend', path)
    except Exception:
        return send_from_directory('../frontend', 'index.html')

# ─── Health / DB-check ───────────────────────────────────────────────────────
@app.route('/api/health')
def health():
    return jsonify({'status': 'ok', 'message': 'Restaurant Billing System is running'})

@app.route('/api/db-check')
def db_check():
    from db_config import check_connection
    ok, err = check_connection()
    if ok:
        return jsonify({'status': 'connected', 'message': 'Database connected successfully'})
    return jsonify({'status': 'error', 'message': str(err)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
