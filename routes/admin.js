const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Store = require('../models/Store');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { authenticate, isAdmin } = require('../middleware/auth');

// Dashboard stats
router.get('/dashboard', authenticate, isAdmin, async (req, res) => {
    try {
        const totalUsers = await User.count();
        const totalSellers = await User.countByRole('seller');
        const totalOrders = await Order.count();
        const revenue = await Order.getRevenue();
        const pendingSellers = await Store.getPending();

        res.json({
            totalUsers,
            totalSellers,
            totalOrders,
            revenue,
            pendingSellers: pendingSellers.length
        });
    } catch (error) {
        console.error('Admin dashboard error:', error);
        res.status(500).json({ error: 'Failed to get dashboard data' });
    }
});

// Get all users
router.get('/users', authenticate, isAdmin, async (req, res) => {
    try {
        const users = await User.getAll();
        res.json(users);
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Failed to get users' });
    }
});

// Block/unblock user
router.put('/users/:id/block', authenticate, isAdmin, async (req, res) => {
    try {
        const { is_blocked } = req.body;
        const user = await User.update(req.params.id, { is_blocked });
        res.json({ message: 'User updated', user });
    } catch (error) {
        console.error('Block user error:', error);
        res.status(500).json({ error: 'Failed to block user' });
    }
});

// Get all stores
router.get('/stores', authenticate, isAdmin, async (req, res) => {
    try {
        const stores = await Store.getAll(100);
        res.json(stores);
    } catch (error) {
        console.error('Get stores error:', error);
        res.status(500).json({ error: 'Failed to get stores' });
    }
});

// Toggle store active status
router.put('/stores/:id/toggle', authenticate, isAdmin, async (req, res) => {
    try {
        const store = await Store.toggleActive(req.params.id);
        res.json({ message: 'Store status updated', store });
    } catch (error) {
        console.error('Toggle store error:', error);
        res.status(500).json({ error: 'Failed to toggle store' });
    }
});

// Toggle store verification
router.put('/stores/:id/verify', authenticate, isAdmin, async (req, res) => {
    try {
        const store = await Store.toggleVerify(req.params.id);
        res.json({ message: 'Store verification updated', store });
    } catch (error) {
        console.error('Verify store error:', error);
        res.status(500).json({ error: 'Failed to verify store' });
    }
});

// Get all orders
router.get('/orders', authenticate, isAdmin, async (req, res) => {
    try {
        const orders = await Order.getAll(100);
        res.json(orders);
    } catch (error) {
        console.error('Get orders error:', error);
        res.status(500).json({ error: 'Failed to get orders' });
    }
});

// Get pending sellers
router.get('/pending-sellers', authenticate, isAdmin, async (req, res) => {
    try {
        const pending = await Store.getPending();
        res.json(pending);
    } catch (error) {
        console.error('Get pending sellers error:', error);
        res.status(500).json({ error: 'Failed to get pending sellers' });
    }
});

// Revenue analytics
router.get('/analytics/revenue', authenticate, isAdmin, async (req, res) => {
    try {
        const revenue = await Order.getRevenue();
        const totalOrders = await Order.count();
        const deliveredOrders = await Order.countByStatus('delivered');

        res.json({
            revenue,
            totalOrders,
            deliveredOrders,
            platformFee: revenue * 0.05 // 5% platform fee
        });
    } catch (error) {
        console.error('Revenue analytics error:', error);
        res.status(500).json({ error: 'Failed to get revenue analytics' });
    }
});

module.exports = router;