const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all stores
router.get('/', async (req, res) => {
    try {
        const { search, limit = 20 } = req.query;
        
        let sql = `
            SELECT s.*, u.full_name as owner_name
            FROM stores s
            LEFT JOIN users u ON s.user_id = u.id
            WHERE s.is_active = true
        `;
        const params = [];

        if (search) {
            sql += ` AND (s.store_name ILIKE $1 OR s.description ILIKE $1)`;
            params.push(`%${search}%`);
        }

        sql += ` ORDER BY s.rating DESC, s.followers DESC LIMIT $${params.length + 1}`;
        params.push(limit);

        const result = await pool.query(sql, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Get stores error:', error);
        res.status(500).json({ error: 'Failed to get stores' });
    }
});

// Get store by ID
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT s.*, u.full_name as owner_name
             FROM stores s
             LEFT JOIN users u ON s.user_id = u.id
             WHERE s.id = $1 AND s.is_active = true`,
            [req.params.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Store not found' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Get store error:', error);
        res.status(500).json({ error: 'Failed to get store' });
    }
});

module.exports = router;

