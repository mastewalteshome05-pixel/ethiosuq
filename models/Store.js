const pool = require('../config/database');

class Store {
    static async create(storeData) {
        const { user_id, store_name, description, logo, category, city, address, business_type } = storeData;
        
        const result = await pool.query(
            `INSERT INTO stores (user_id, store_name, description, logo, category, city, address, business_type)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            [user_id, store_name, description, logo, category, city, address, business_type]
        );
        return result.rows[0];
    }

    static async findById(id) {
        const result = await pool.query('SELECT * FROM stores WHERE id = $1', [id]);
        return result.rows[0];
    }

    static async findByUserId(userId) {
        const result = await pool.query('SELECT * FROM stores WHERE user_id = $1', [userId]);
        return result.rows[0];
    }

    static async update(id, data) {
        const keys = Object.keys(data);
        const values = Object.values(data);
        const setClause = keys.map((key, i) => `${key} = $${i + 2}`).join(', ');
        
        const result = await pool.query(
            `UPDATE stores SET ${setClause} WHERE id = $1 RETURNING *`,
            [id, ...values]
        );
        return result.rows[0];
    }

    static async getAll(limit = 50, offset = 0) {
        const result = await pool.query(
            `SELECT s.*, u.full_name as owner_name 
             FROM stores s
             LEFT JOIN users u ON s.user_id = u.id
             WHERE s.is_active = true
             ORDER BY s.rating DESC, s.followers DESC
             LIMIT $1 OFFSET $2`,
            [limit, offset]
        );
        return result.rows;
    }

    static async getPending() {
        const result = await pool.query(
            `SELECT * FROM pending_sellers WHERE status = 'pending' ORDER BY created_at ASC`
        );
        return result.rows;
    }

    static async approvePending(id) {
        const pending = await pool.query(
            'SELECT * FROM pending_sellers WHERE id = $1',
            [id]
        );
        if (pending.rows.length === 0) return null;

        const seller = pending.rows[0];
        
        // Create user
        const userResult = await pool.query(
            `INSERT INTO users (full_name, email, phone, password_hash, role)
             VALUES ($1, $2, $3, $4, 'seller') RETURNING *`,
            [seller.full_name, seller.email, seller.phone, seller.password_hash]
        );
        const user = userResult.rows[0];

        // Create store
        const storeResult = await pool.query(
            `INSERT INTO stores (user_id, store_name, description, logo, category, city, address, business_type, is_verified)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
            [user.id, seller.store_name, '', seller.logo, '', seller.city, seller.address, seller.business_type, true]
        );

        // Update pending status
        await pool.query(
            'UPDATE pending_sellers SET status = $1 WHERE id = $2',
            ['approved', id]
        );

        return { user, store: storeResult.rows[0] };
    }

    static async rejectPending(id) {
        const result = await pool.query(
            'UPDATE pending_sellers SET status = $1 WHERE id = $2 RETURNING *',
            ['rejected', id]
        );
        return result.rows[0];
    }

    static async toggleActive(id) {
        const store = await this.findById(id);
        if (!store) return null;
        
        const result = await pool.query(
            'UPDATE stores SET is_active = $1 WHERE id = $2 RETURNING *',
            [!store.is_active, id]
        );
        return result.rows[0];
    }

    static async toggleVerify(id) {
        const store = await this.findById(id);
        if (!store) return null;
        
        const result = await pool.query(
            'UPDATE stores SET is_verified = $1 WHERE id = $2 RETURNING *',
            [!store.is_verified, id]
        );
        return result.rows[0];
    }

    static async count() {
        const result = await pool.query('SELECT COUNT(*) FROM stores WHERE is_active = true');
        return parseInt(result.rows[0].count);
    }

    static async getTopRated(limit = 10) {
        const result = await pool.query(
            `SELECT s.*, u.full_name as owner_name 
             FROM stores s
             LEFT JOIN users u ON s.user_id = u.id
             WHERE s.is_active = true
             ORDER BY s.rating DESC
             LIMIT $1`,
            [limit]
        );
        return result.rows;
    }
}

module.exports = Store;