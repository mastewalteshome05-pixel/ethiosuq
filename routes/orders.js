const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const Store = require('../models/Store');
const { authenticate, isSeller, isAdmin } = require('../middleware/auth');

// Create order
router.post('/', authenticate, async (req, res) => {
    try {
        const { items, delivery_address, store_id } = req.body;

        // Validate items and calculate total
        let total = 0;
        const orderItems = [];
        let delivery_fee = 50;

        for (const item of items) {
            const product = await Product.findById(item.product_id);
            if (!product || !product.is_active) {
                return res.status(400).json({ error: `Product ${item.product_id} not available` });
            }
            if (product.stock < item.quantity) {
                return res.status(400).json({ error: `Insufficient stock for ${product.name}` });
            }
            const price = product.discount_percent > 0 ? 
                product.price * (1 - product.discount_percent / 100) : 
                product.price;
            total += price * item.quantity;
            orderItems.push({ ...item, price });
        }

        const order = await Order.create({
            user_id: req.user.id,
            store_id,
            total,
            delivery_fee,
            delivery_address,
            items: orderItems
        });

        res.status(201).json(order);
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ error: 'Failed to create order' });
    }
});

// Get user orders
router.get('/my-orders', authenticate, async (req, res) => {
    try {
        const orders = await Order.findByUserId(req.user.id);
        res.json(orders);
    } catch (error) {
        console.error('Get orders error:', error);
        res.status(500).json({ error: 'Failed to get orders' });
    }
});

// Get order by ID
router.get('/:id', authenticate, async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        // Check access
        if (req.user.id !== order.user_id && req.user.role !== 'admin') {
            const store = await Store.findByUserId(req.user.id);
            if (!store || store.id !== order.store_id) {
                return res.status(403).json({ error: 'Unauthorized' });
            }
        }

        const items = await Order.getItems(req.params.id);
        res.json({ ...order, items });
    } catch (error) {
        console.error('Get order error:', error);
        res.status(500).json({ error: 'Failed to get order' });
    }
});

// Update order status (seller/admin only)
router.put('/:id/status', authenticate, async (req, res) => {
    try {
        const { status } = req.body;
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ error: 'Order not found' });
        }

        // Check access
        if (req.user.role !== 'admin') {
            const store = await Store.findByUserId(req.user.id);
            if (!store || store.id !== order.store_id) {
                return res.status(403).json({ error: 'Unauthorized' });
            }
        }

        const updated = await Order.updateStatus(req.params.id, status);
        res.json(updated);
    } catch (error) {
        console.error('Update order status error:', error);
        res.status(500).json({ error: 'Failed to update order status' });
    }
});

module.exports = router;