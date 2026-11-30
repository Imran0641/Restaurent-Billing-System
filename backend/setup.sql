-- Restaurant Billing System — Database Setup
-- Run once: mysql -u root -p < setup.sql

CREATE DATABASE IF NOT EXISTS restaurant_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE restaurant_db;

-- ── Categories ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  icon       VARCHAR(10)  DEFAULT '🍽️',
  sort_order INT          DEFAULT 0
);

-- ── Menu Items ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS menu (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  category_id  INT           NOT NULL,
  name         VARCHAR(200)  NOT NULL,
  description  TEXT,
  price        DECIMAL(10,2) NOT NULL,
  image_url    TEXT,                     -- URL or base64 data-URL
  is_veg       TINYINT(1)    DEFAULT 1,
  is_available TINYINT(1)    DEFAULT 1,
  created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- ── Users ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(200) NOT NULL,
  phone      VARCHAR(20)  NOT NULL UNIQUE,
  created_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- ── Admin / Staff Users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('admin','cashier','kitchen') DEFAULT 'cashier',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ── Orders ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT           NULL,
  table_no   VARCHAR(20)   NOT NULL,
  subtotal   DECIMAL(10,2) DEFAULT 0,
  tax        DECIMAL(10,2) DEFAULT 0,
  total      DECIMAL(10,2) DEFAULT 0,
  status     ENUM('pending','confirmed','preparing','ready','completed','cancelled') DEFAULT 'pending',
  notes      TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ── Order Items ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  order_id   INT           NOT NULL,
  item_id    INT           NOT NULL,
  quantity   INT           DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  subtotal   DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (item_id)  REFERENCES menu(id)
);

-- ── Payments ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id       INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT           NOT NULL,
  method   ENUM('cash','card','upi','online') DEFAULT 'cash',
  amount   DECIMAL(10,2) NOT NULL,
  status   ENUM('pending','completed','failed') DEFAULT 'pending',
  paid_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- ── Seed: Default Categories ───────────────────────────────────────────────
INSERT IGNORE INTO categories (id, name, icon, sort_order) VALUES
  (1,'Starters','🥗',1),(2,'Main Course','🍛',2),(3,'Breads','🫓',3),
  (4,'Rice & Biryani','🍚',4),(5,'Desserts','🍮',5),(6,'Beverages','🥤',6),
  (7,'Chinese','🥢',7),(8,'Pizza & Pasta','🍕',8);

-- ── Seed: Admin Users (plain-text passwords for demo — change in production) ──
INSERT IGNORE INTO admin_users (username, password_hash, role) VALUES
  ('admin',   'admin123',   'admin'),
  ('cashier', 'cashier123', 'cashier'),
  ('kitchen', 'kitchen123', 'kitchen');

SELECT 'Setup complete! Tables created and seeded.' AS result;
