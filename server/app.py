from flask import Flask, request, jsonify, session
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv
import mysql.connector
from mysql.connector import pooling
import os

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET", "supersecret123")

# CORS FIX

CORS(app,
    supports_credentials=True,
    resources={r"/*": {"origins": ["http://localhost:5173",
                                   "http://localhost:5174",
                                   "http://localhost:5175",
                                   "http://localhost:5176",
                                   "http://localhost:5177",
                                   "http://localhost:3000"]}}
    )

# DB CONNECTION
dbconfig = {
    "host": os.getenv("MYSQL_HOST", "localhost"),
    "user": os.getenv("MYSQL_USER", "root"),
    "password": os.getenv("MYSQL_PASSWORD", "1234"),
    "database": os.getenv("MYSQL_DB", "ecommerce"),
}

pool = pooling.MySQLConnectionPool(pool_name="mypool",
                                   pool_size=5,
                                   **dbconfig)

def db():
    return pool.get_connection()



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


# DEFAULT ADMIN
def ensure_admin():
    con = db()
    try:
        cur = con.cursor()
        cur.execute("SELECT id FROM users WHERE email=%s", ("admin@gmail.com",))
        row = cur.fetchone()

        if not row:
            cur.execute(
                "INSERT INTO users(email, password_hash, is_admin) VALUES(%s,%s,1)",
                ("admin@gmail.com", generate_password_hash("123"))
            )
            con.commit()
    finally:
        con.close()

ensure_admin()


#  AUTH 
@app.post("/api/auth/register")
def register():
    data = request.get_json()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({"error": "Email & password required"}), 400

    con = db()
    try:
        cur = con.cursor()
        cur.execute("SELECT id FROM users WHERE email=%s", (email,))
        if cur.fetchone():
            return jsonify({"error": "Email already exists"}), 409

        cur.execute(
            "INSERT INTO users(email, password_hash, is_admin) VALUES(%s,%s,0)",
            (email, generate_password_hash(password))
        )
        con.commit()
        return jsonify({"success": True}), 201
    finally:
        con.close()


@app.post("/api/auth/login")
def login():
    data = request.get_json()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("SELECT * FROM users WHERE email=%s", (email,))
        user = cur.fetchone()

        if not user or not check_password_hash(user["password_hash"], password):
            return jsonify({"error": "Invalid credentials"}), 401

        session["user_id"] = user["id"]

        return jsonify({
            "id": user["id"],
            "email": user["email"],
            "is_admin": bool(user["is_admin"])
        })
    finally:
        con.close()


@app.post("/api/auth/logout")
def logout():
    session.clear()
    return jsonify({"success": True})


@app.get("/api/auth/me")
def me():
    user = current_user()
    if not user:
        return jsonify({}), 401
    return jsonify(user)


# PRODUCTS 
@app.get("/api/products")
def get_products():
    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("SELECT * FROM products ORDER BY id DESC")
        return jsonify(cur.fetchall())
    finally:
        con.close()


@app.post("/api/products")
def add_product():
    admin = require_admin()
    if not isinstance(admin, dict):
        return admin

    data = request.get_json()
    name = data.get("name")
    price = data.get("price")

    if not name or price is None:
        return jsonify({"error": "name & price required"}), 400

    con = db()
    try:
        cur = con.cursor()
        cur.execute(
            "INSERT INTO products(name, description, price, image_url) VALUES(%s,%s,%s,%s)",
            (name, data.get("description", ""), price, data.get("image_url", ""))
        )
        con.commit()
        return jsonify({"id": cur.lastrowid}), 201
    finally:
        con.close()


#  CART 
@app.get("/api/cart")
def get_cart():
    user = require_auth()
    if not isinstance(user, dict):
        return user

    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("""
            SELECT ci.product_id, ci.quantity, p.name, p.price, p.image_url
            FROM cart_items ci
            JOIN products p ON p.id = ci.product_id
            WHERE ci.user_id=%s
        """, (user["id"],))

        items = cur.fetchall()
        total = sum(float(i["price"]) * i["quantity"] for i in items)

        return jsonify({"items": items, "total": total})
    finally:
        con.close()


@app.post("/api/cart")
def add_cart():
    user = require_auth()
    if not isinstance(user, dict):
        return user

    data = request.get_json()
    pid = data.get("product_id")
    qty = max(1, int(data.get("quantity", 1)))

    con = db()
    try:
        cur = con.cursor()
        cur.execute(
            """
            INSERT INTO cart_items (user_id, product_id, quantity)
            VALUES (%s, %s, %s)
            ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)
            """,
            (user["id"], pid, qty)
        )
        con.commit()
        return jsonify({"success": True}), 201
    finally:
        con.close()


@app.put("/api/cart/<int:pid>")
def update_qty(pid):
    user = require_auth()
    if not isinstance(user, dict):
        return user

    qty = int(request.get_json().get("quantity", 1))
    if qty < 1:
        return jsonify({"error": "qty >= 1 required"}), 400

    con = db()
    try:
        cur = con.cursor()
        cur.execute(
            "UPDATE cart_items SET quantity=%s WHERE user_id=%s AND product_id=%s",
            (qty, user["id"], pid)
        )
        con.commit()
        return jsonify({"success": True})
    finally:
        con.close()


@app.delete("/api/cart/<int:pid>")
def remove_item(pid):
    user = require_auth()
    if not isinstance(user, dict):
        return user

    con = db()
    try:
        cur = con.cursor()
        cur.execute(
            "DELETE FROM cart_items WHERE user_id=%s AND product_id=%s",
            (user["id"], pid)
        )
        con.commit()
        return jsonify({"success": True})
    finally:
        con.close()


# CHECKOUT 
@app.post("/api/checkout")
def checkout():
    user = require_auth()
    if not isinstance(user, dict):
        return user

    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("""
            SELECT ci.product_id, ci.quantity, p.price
            FROM cart_items ci JOIN products p ON p.id=ci.product_id
            WHERE ci.user_id=%s
        """, (user["id"],))

        items = cur.fetchall()
        if not items:
            return jsonify({"error": "Cart empty"}), 400

        total = sum(float(i["price"]) * i["quantity"] for i in items)

        # Create order
        cur2 = con.cursor()
        cur2.execute("INSERT INTO orders(user_id, total_amount) VALUES(%s,%s)",
                     (user["id"], total))

        order_id = cur2.lastrowid

        oi = [(order_id, i["product_id"], i["quantity"], i["price"]) for i in items]

        cur2.executemany(
            "INSERT INTO order_items(order_id, product_id, quantity, price) VALUES(%s,%s,%s,%s)",
            oi
        )

        cur2.execute("DELETE FROM cart_items WHERE user_id=%s", (user["id"],))

        con.commit()
        return jsonify({"order_id": order_id, "total": total})

    finally:
        con.close()


# ORDERS
@app.get("/api/orders")
def my_orders():
    user = require_auth()
    if not isinstance(user, dict):
        return user

    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("""
            SELECT id, total_amount, created_at
            FROM orders
            WHERE user_id=%s
            ORDER BY id DESC
        """, (user["id"],))
        return jsonify(cur.fetchall())
    finally:
        con.close()


@app.get("/api/admin/orders")
def admin_orders():
    admin = require_admin()
    if not isinstance(admin, dict):
        return admin

    con = db()
    try:
        cur = con.cursor(dictionary=True)
        cur.execute("""
            SELECT o.id, u.email, o.total_amount, o.created_at
            FROM orders o
            JOIN users u ON u.id = o.user_id
            ORDER BY o.id DESC
        """)
        return jsonify(cur.fetchall())
    finally:
        con.close()


# RUN SERVER 
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
