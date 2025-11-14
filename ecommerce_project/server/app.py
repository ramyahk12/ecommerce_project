from flask import Flask, request, jsonify, session
from flask_cors import CORS
import mysql.connector
from mysql.connector import pooling
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv
import os

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET", "change_me")
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"

CORS(app,
     supports_credentials=True,
     origins=[os.getenv("CLIENT_ORIGIN", "http://localhost:5173")])

dbconfig = {
    "host": os.getenv("MYSQL_HOST", "localhost"),
    "user": os.getenv("MYSQL_USER", "root"),
    "password": os.getenv("MYSQL_PASSWORD", "12345"),
    "database": os.getenv("MYSQL_DB", "ecommerce"),
}
pool = pooling.MySQLConnectionPool(pool_name="mypool", pool_size=5, **dbconfig)

def db():
    return pool.get_connection()

# ---------- helpers ----------
def current_user():
    uid = session.get("user_id")
    if not uid:
        return None
    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("SELECT id, email, is_admin FROM users WHERE id=%s", (uid,))
        return cur.fetchone()
    finally:
        con.close()

def require_auth():
    user = current_user()
    if not user:
        return jsonify({"error": "Unauthorized"}), 401
    return user

def require_admin():
    user = current_user()
    if not user or not user["is_admin"]:
        return jsonify({"error": "Admin only"}), 403
    return user

# ---------- bootstrap admin ----------
def ensure_admin():
    con = db()
    try:
        cur = con.cursor()
        cur.execute("SELECT id FROM users WHERE email=%s", ("admin@gmail.com",))
        row = cur.fetchone()
        if not row:
            cur.execute(
                "INSERT INTO users(email, password_hash, is_admin) VALUES(%s,%s,%s)",
                ("admin@gmail.com", generate_password_hash("123"), 1),
            )
            con.commit()
    finally:
        con.close()

ensure_admin()

# ---------- auth ----------
@app.post("/api/auth/register")
def register():
    data = request.get_json(force=True)
    email = (data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()
    if not email or not password:
        return jsonify({"error": "Email & password required"}), 400

    con = db()
    try:
        cur = con.cursor()
        cur.execute("SELECT id FROM users WHERE email=%s", (email,))
        if cur.fetchone():
            return jsonify({"error": "Email already registered"}), 409
        cur.execute(
            "INSERT INTO users(email, password_hash, is_admin) VALUES(%s,%s,0)",
            (email, generate_password_hash(password)),
        )
        con.commit()
        return jsonify({"ok": True}), 201
    finally:
        con.close()

@app.post("/api/auth/login")
def login():
    data = request.get_json(force=True)
    email = (data.get("email") or "").strip().lower()
    password = (data.get("password") or "").strip()

    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("SELECT id, email, password_hash, is_admin FROM users WHERE email=%s", (email,))
        user = cur.fetchone()
        if not user or not check_password_hash(user["password_hash"], password):
            return jsonify({"error": "Invalid credentials"}), 401

        session["user_id"] = user["id"]
        return jsonify({"id": user["id"], "email": user["email"], "is_admin": bool(user["is_admin"])}), 200
    finally:
        con.close()

@app.post("/api/auth/logout")
def logout():
    session.clear()
    return jsonify({"ok": True})

@app.get("/api/auth/me")
def me():
    u = current_user()
    return jsonify(u or {}), (200 if u else 401)

# ---------- products ----------
@app.get("/api/products")
def list_products():
    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("SELECT id, name, description, price, image_url FROM products ORDER BY id DESC")
        return jsonify(cur.fetchall())
    finally:
        con.close()

@app.post("/api/products")
def create_product():
    admin = require_admin()
    if not isinstance(admin, dict):  # it was a response tuple
        return admin

    data = request.get_json(force=True)
    name = data.get("name")
    price = data.get("price")
    description = data.get("description", "")
    image_url = data.get("image_url", "")

    if not name or price is None:
        return jsonify({"error": "name & price required"}), 400

    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute(
            "INSERT INTO products(name, description, price, image_url) VALUES(%s,%s,%s,%s)",
            (name, description, price, image_url),
        )
        con.commit()
        return jsonify({"id": cur.lastrowid}), 201
    finally:
        con.close()

@app.delete("/api/products/<int:pid>")
def delete_product(pid):
    admin = require_admin()
    if not isinstance(admin, dict):
        return admin
    con = db()
    try:
        cur = con.cursor()
        cur.execute("DELETE FROM products WHERE id=%s", (pid,))
        con.commit()
        return jsonify({"ok": True})
    finally:
        con.close()

# ---------- cart ----------
@app.get("/api/cart")
def get_cart():
    u = require_auth()
    if not isinstance(u, dict):
        return u
    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("""
          SELECT ci.product_id, p.name, p.price, p.image_url, ci.quantity
          FROM cart_items ci
          JOIN products p ON p.id = ci.product_id
          WHERE ci.user_id=%s
        """, (u["id"],))
        items = cur.fetchall()
        total = sum([float(i["price"]) * i["quantity"] for i in items])
        return jsonify({"items": items, "total": round(total, 2)})
    finally:
        con.close()

@app.post("/api/cart")
def add_to_cart():
    u = require_auth()
    if not isinstance(u, dict):
        return u
    data = request.get_json(force=True)
    pid = data.get("product_id")
    qty = int(data.get("quantity", 1))
    if not pid or qty < 1:
        return jsonify({"error": "product_id & quantity>=1 required"}), 400

    con = db()
    try:
        cur = con.cursor()
        cur.execute("SELECT id FROM products WHERE id=%s", (pid,))
        if not cur.fetchone():
            return jsonify({"error": "Product not found"}), 404
        cur.execute("""
          INSERT INTO cart_items(user_id, product_id, quantity)
          VALUES(%s,%s,%s)
          ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)
        """, (u["id"], pid, qty))
        con.commit()
        return jsonify({"ok": True}), 201
    finally:
        con.close()

@app.put("/api/cart/<int:pid>")
def update_cart(pid):
    u = require_auth()
    if not isinstance(u, dict):
        return u
    qty = int(request.get_json(force=True).get("quantity", 1))
    if qty < 1:
        return jsonify({"error": "quantity>=1 required"}), 400
    con = db()
    try:
        cur = con.cursor()
        cur.execute("UPDATE cart_items SET quantity=%s WHERE user_id=%s AND product_id=%s", (qty, u["id"], pid))
        con.commit()
        return jsonify({"ok": True})
    finally:
        con.close()

@app.delete("/api/cart/<int:pid>")
def remove_from_cart(pid):
    u = require_auth()
    if not isinstance(u, dict):
        return u
    con = db()
    try:
        cur = con.cursor()
        cur.execute("DELETE FROM cart_items WHERE user_id=%s AND product_id=%s", (u["id"], pid))
        con.commit()
        return jsonify({"ok": True})
    finally:
        con.close()

# ---------- checkout ----------
@app.post("/api/checkout")
def checkout():
    u = require_auth()
    if not isinstance(u, dict):
        return u
    # dummy order: convert cart -> order, clear cart
    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("""
          SELECT ci.product_id, p.price, ci.quantity
          FROM cart_items ci JOIN products p ON p.id=ci.product_id
          WHERE ci.user_id=%s
        """, (u["id"],))
        items = cur.fetchall()
        if not items:
            return jsonify({"error": "Cart is empty"}), 400
        total = sum([float(i["price"]) * i["quantity"] for i in items])

        cur2 = con.cursor()
        cur2.execute("INSERT INTO orders(user_id, total_amount) VALUES(%s,%s)", (u["id"], total))
        order_id = cur2.lastrowid
        oi = [(order_id, it["product_id"], it["quantity"], it["price"]) for it in items]
        cur2.executemany(
            "INSERT INTO order_items(order_id, product_id, quantity, price) VALUES(%s,%s,%s,%s)", oi
        )
        cur2.execute("DELETE FROM cart_items WHERE user_id=%s", (u["id"],))
        con.commit()
        return jsonify({"order_id": order_id, "total": round(total, 2)})
    finally:
        con.close()

# ---------- orders ----------
@app.get("/api/orders")
def my_orders():
    u = require_auth()
    if not isinstance(u, dict):
        return u
    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("""
          SELECT o.id, o.total_amount, o.created_at
          FROM orders o
          WHERE o.user_id=%s ORDER BY o.id DESC
        """, (u["id"],))
        return jsonify(cur.fetchall())
    finally:
        con.close()

@app.get("/api/admin/orders")
def all_orders():
    admin = require_admin()
    if not isinstance(admin, dict):
        return admin
    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("""
          SELECT o.id, u.email, o.total_amount, o.created_at
          FROM orders o JOIN users u ON u.id=o.user_id
          ORDER BY o.id DESC
        """)
        return jsonify(cur.fetchall())
    finally:
        con.close()

if __name__ == "__main__":
    # When you run app.py, it connects to MySQL automatically using .env values
    app.run(host="0.0.0.0", port=5000, debug=True)
