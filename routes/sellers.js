const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Store = require('../models/Store');
const User = require('../models/User');
const { authenticate, isAdmin } = require('../middleware/auth');

// Register as seller (pending approval)
router.post('/register', async (req, res) => {
    try {
        const { store_name, full_name, phone, email, city, address, business_type, logo, password } = req.body;

        // Check if pending application exists
        const existing = await Store.getPending();
        if (existing.find(s => s.phone === phone)) {
            return res.status(400).json({ error: 'Application already submitted' });
        }

        const password_hash = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO pending_sellers (store_name, full_name, phone, email, city, address, business_type, logo, password_hash)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
            [store_name, full_name, phone, email, city, address, business_type, logo, password_hash]
        );

        res.status(201).json({ message: 'Application submitted successfully', pending: result.rows[0] });
    } catch (error) {
        console.error('Seller registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Get pending sellers (admin only)
router.get('/pending', authenticate, isAdmin, async (req, res) => {
    try {
        const pending = await Store.getPending();
        res.json(pending);
    } catch (error) {
        console.error('Get pending error:', error);
        res.status(500).json({ error: 'Failed to get pending sellers' });
    }
});

// Approve seller (admin only)
router.put('/approve/:id', authenticate, isAdmin, async (req, res) => {
    try {
        const result = await Store.approvePending(req.params.id);
        if (!result) {
            return res.status(404).json({ error: 'Pending seller not found' });
        }
        res.json({ message: 'Seller approved successfully', user: result.user, store: result.store });
    } catch (error) {
        console.error('Approve seller error:', error);
        res.status(500).json({ error: 'Failed to approve seller' });
    }
});

// Reject seller (admin only)
router.put('/reject/:id', authenticate, isAdmin, async (req, res) => {
    try {
        const result = await Store.rejectPending(req.params.id);
        if (!result) {
            return res.status(404).json({ error: 'Pending seller not found' });
        }
        res.json({ message: 'Seller rejected', pending: result });
    } catch (error) {
        console.error('Reject seller error:', error);
        res.status(500).json({ error: 'Failed to reject seller' });
    }
});

// Get seller dashboard data
router.get('/dashboard', authenticate, async (req, res) => {
    try {
        const store = await Store.findByUserId(req.user.id);
        if (!store) {
            return res.status(404).json({ error: 'Store not found' });
        }

        const products = await Product.findByStoreId(store.id);
        const orders = await Order.findByStoreId(store.id);
        const revenue = orders
            .filter(o => o.status === 'delivered')
            .reduce((sum, o) => sum + parseFloat(o.total), 0);

        res.json({
            store,
            products: products.length,
            orders: orders.length,
            revenue,
            rating: store.rating || 0
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ error: 'Failed to get dashboard data' });
    }
});

module.exports = router;