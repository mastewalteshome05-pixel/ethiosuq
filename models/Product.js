const pool = require('../config/database');

class Product {
    static async create(productData) {
        const { store_id, name, price, stock, category, image, description } = productData;
        
        const result = await pool.query(
            `INSERT INTO products (store_id, name, price, stock, category, image, description)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
            [store_id, name, price, stock, category, image, description]
        );
        return result.rows[0];
    }

    static async findById(id) {
        const result = await pool.query(
            `SELECT p.*, s.store_name, u.full_name as seller_name
             FROM products p
             JOIN stores s ON p.store_id = s.id
             JOIN users u ON s.user_id = u.id
             WHERE p.id = $1 AND p.is_active = true`,
            [id]
        );
        return result.rows[0];
    }

    static async findByStoreId(storeId) {
        const result = await pool.query(
            'SELECT * FROM products WHERE store_id = $1 AND is_active = true ORDER BY created_at DESC',
            [storeId]
        );
        return result.rows;
    }

    static async update(id, data) {
        const keys = Object.keys(data);
        const values = Object.values(data);
        const setClause = keys.map((key, i) => `${key} = $${i + 2}`).join(', ');
        
        const result = await pool.query(
            `UPDATE products SET ${setClause} WHERE id = $1 RETURNING *`,
            [id, ...values]
        );
        return result.rows[0];
    }

    static async delete(id) {
        const result = await pool.query(
            'UPDATE products SET is_active = false WHERE id = $1 RETURNING *',
            [id]
        );
        return result.rows[0];
    }

    static async search(query, category = null, minPrice = null, maxPrice = null, limit = 20) {
        let sql = `
            SELECT p.*, s.store_name, s.rating as store_rating
            FROM products p
            JOIN stores s ON p.store_id = s.id
            WHERE p.is_active = true AND s.is_active = true
        `;
        const params = [];
        let paramIndex = 1;

        if (query) {
            sql += ` AND (p.name ILIKE $${paramIndex} OR p.description ILIKE $${paramIndex})`;
            params.push(`%${query}%`);
            paramIndex++;
        }

        if (category) {
            sql += ` AND p.category = $${paramIndex}`;
            params.push(category);
            paramIndex++;
        }

        if (minPrice) {
            sql += ` AND p.price >= $${paramIndex}`;
            params.push(minPrice);
            paramIndex++;
        }

        if (maxPrice) {
            sql += ` AND p.price <= $${paramIndex}`;
            params.push(maxPrice);
            paramIndex++;
        }

        sql += ` ORDER BY p.rating DESC, p.created_at DESC LIMIT $${paramIndex}`;
        params.push(limit);

        const result = await pool.query(sql, params);
        return result.rows;
    }

    static async getTrending(limit = 10) {
        const result = await pool.query(
            `SELECT p.*, s.store_name,
             (SELECT COUNT(*) FROM order_items oi WHERE oi.product_id = p.id) as order_count
             FROM products p
             JOIN stores s ON p.store_id = s.id
             WHERE p.is_active = true AND s.is_active = true
             ORDER BY order_count DESC, p.rating DESC
             LIMIT $1`,
            [limit]
        );
        return result.rows;
    }

    static async getDeals(limit = 10) {
        const result = await pool.query(
            `SELECT p.*, s.store_name
             FROM products p
             JOIN stores s ON p.store_id = s.id
             WHERE p.is_active = true AND s.is_active = true AND p.discount_percent > 0
             ORDER BY p.discount_percent DESC
             LIMIT $1`,
            [limit]
        );
        return result.rows;
    }

    static async updateStock(productId, quantity) {
        const result = await pool.query(
            'UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1 RETURNING *',
            [quantity, productId]
        );
        return result.rows[0];
    }

    static async getByCategory(category, limit = 20) {
        const result = await pool.query(
            `SELECT p.*, s.store_name
             FROM products p
             JOIN stores s ON p.store_id = s.id
             WHERE p.category = $1 AND p.is_active = true AND s.is_active = true
             ORDER BY p.rating DESC
             LIMIT $2`,
            [category, limit]
        );
        return result.rows;
    }
}

module.exports = Product;