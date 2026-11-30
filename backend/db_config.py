"""
Database Configuration for Restaurant Billing System
Loads credentials from .env file — copy .env.example to .env and fill in your values.
"""
import mysql.connector
from mysql.connector import pooling
import os

# Load .env file if python-dotenv is available
try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(os.path.dirname(__file__), '.env'))
except ImportError:
    pass

DB_CONFIG = {
    'host':     os.getenv('DB_HOST', 'localhost'),
    'port':     int(os.getenv('DB_PORT', 3306)),
    'user':     os.getenv('DB_USER', 'root'),
    'password': os.getenv('DB_PASSWORD', ''),        # set in .env
    'database': os.getenv('DB_NAME', 'restaurant_db'),
    'charset':  'utf8mb4',
    'autocommit': True,
    'connect_timeout': 10,
}

connection_pool = None


def init_pool():
    global connection_pool
    try:
        connection_pool = pooling.MySQLConnectionPool(
            pool_name="restaurant_pool",
            pool_size=10,
            **DB_CONFIG
        )
        print("✅ Database connection pool created successfully")
        return True
    except Exception as e:
        print(f"❌ Database pool creation failed: {e}")
        print("   → Check your .env file (DB_HOST, DB_USER, DB_PASSWORD, DB_NAME)")
        connection_pool = None
        return False


def get_db():
    """Get a database connection from the pool."""
    global connection_pool
    if connection_pool is None:
        init_pool()
    if connection_pool:
        try:
            return connection_pool.get_connection()
        except Exception:
            pass
    # Fallback: direct connection (raises if DB unreachable)
    return mysql.connector.connect(**DB_CONFIG)


def execute_query(query, params=None, fetch='all'):
    """Execute a query and return results.

    fetch values:
      'all'       -> list of dicts
      'one'       -> single dict or None
      'lastrowid' -> int, last inserted row id
      'rowcount'  -> int, affected rows
      'none'      -> None (fire-and-forget)
    """
    conn = None
    cursor = None
    try:
        conn = get_db()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(query, params or ())

        if fetch == 'all':
            return cursor.fetchall()
        elif fetch == 'one':
            return cursor.fetchone()
        elif fetch == 'lastrowid':
            conn.commit()
            return cursor.lastrowid
        elif fetch == 'rowcount':
            conn.commit()
            return cursor.rowcount
        else:          # 'none' or anything else
            conn.commit()
            return None
    except Exception as e:
        if conn:
            try:
                conn.rollback()
            except Exception:
                pass
        raise e
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()


def check_connection():
    """Quick test — returns (True, None) or (False, error_msg)."""
    try:
        conn = get_db()
        conn.close()
        return True, None
    except Exception as e:
        return False, str(e)


# Initialize pool on module load
init_pool()
