const pool = require('../config/database');

class Order {
    static async create(orderData) {
        const { user_id, store_id, total, delivery_fee, delivery_address, items } = orderData;
        
        const result = await pool.query(
            `INSERT INTO orders (user_id, store_id, total, delivery_fee, delivery_address, status)
             VALUES ($1, $2, $3, $4, $5, 'pending') RETURNING *`,
            [user_id, store_id, total, delivery_fee, delivery_address]
        );
        const order = result.rows[0];

        // Insert order items
        for (const item of items) {
            await pool.query(
                `INSERT INTO order_items (order_id, product_id, quantity, price)
                 VALUES ($1, $2, $3, $4)`,
                [order.id, item.product_id, item.quantity, item.price]
            );
        }

        // Update product stock
        for (const item of items) {
            await pool.query(
                'UPDATE products SET stock = stock - $1 WHERE id = $2',
                [item.quantity, item.product_id]
            );
        }

        return order;
    }

    static async findById(id) {
        const result = await pool.query(
            `SELECT o.*, u.full_name as customer_name, s.store_name
             FROM orders o
             JOIN users u ON o.user_id = u.id
             JOIN stores s ON o.store_id = s.id
             WHERE o.id = $1`,
            [id]
        );
        return result.rows[0];
    }

    static async findByUserId(userId, limit = 20) {
        const result = await pool.query(
            `SELECT o.*, s.store_name
             FROM orders o
             JOIN stores s ON o.store_id = s.id
             WHERE o.user_id = $1
             ORDER BY o.created_at DESC
             LIMIT $2`,
            [userId, limit]
        );
        return result.rows;
    }

    static async findByStoreId(storeId, limit = 20) {
        const result = await pool.query(
            `SELECT o.*, u.full_name as customer_name
             FROM orders o
             JOIN users u ON o.user_id = u.id
             WHERE o.store_id = $1
             ORDER BY o.created_at DESC
             LIMIT $2`,
            [storeId, limit]
        );
        return result.rows;
    }

    static async updateStatus(id, status) {
        const result = await pool.query(
            'UPDATE orders SET status = $1, delivered_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [status, id]
        );
        return result.rows[0];
    }

    static async getItems(orderId) {
        const result = await pool.query(
            `SELECT oi.*, p.name as product_name
             FROM order_items oi
             JOIN products p ON oi.product_id = p.id
             WHERE oi.order_id = $1`,
            [orderId]
        );
        return result.rows;
    }

    static async getAll(limit = 50, offset = 0) {
        const result = await pool.query(
            `SELECT o.*, u.full_name as customer_name, s.store_name
             FROM orders o
             JOIN users u ON o.user_id = u.id
             JOIN stores s ON o.store_id = s.id
             ORDER BY o.created_at DESC
             LIMIT $1 OFFSET $2`,
            [limit, offset]
        );
        return result.rows;
    }

    static async count() {
        const result = await pool.query('SELECT COUNT(*) FROM orders');
        return parseInt(result.rows[0].count);
    }

    static async countByStatus(status) {
        const result = await pool.query('SELECT COUNT(*) FROM orders WHERE status = $1', [status]);
        return parseInt(result.rows[0].count);
    }

    static async getRevenue() {
        const result = await pool.query(
            'SELECT COALESCE(SUM(total), 0) FROM orders WHERE status = $1',
            ['delivered']
        );
        return parseFloat(result.rows[0].sum);
    }
}

module.exports = Order;