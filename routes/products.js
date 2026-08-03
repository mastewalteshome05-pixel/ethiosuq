const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const Store = require('../models/Store');
const { authenticate, isSeller } = require('../middleware/auth');

// Get all products with filters
router.get('/', async (req, res) => {
    try {
        const { search, category, minPrice, maxPrice, limit = 20 } = req.query;
        const products = await Product.search(search, category, minPrice, maxPrice, limit);
        res.json(products);
    } catch (error) {
        console.error('Get products error:', error);
        res.status(500).json({ error: 'Failed to get products' });
    }
});

// Get trending products
router.get('/trending', async (req, res) => {
    try {
        const products = await Product.getTrending(10);
        res.json(products);
    } catch (error) {
        console.error('Get trending error:', error);
        res.status(500).json({ error: 'Failed to get trending products' });
    }
});

// Get deals
router.get('/deals', async (req, res) => {
    try {
        const products = await Product.getDeals(10);
        res.json(products);
    } catch (error) {
        console.error('Get deals error:', error);
        res.status(500).json({ error: 'Failed to get deals' });
    }
});

// Get product by ID
router.get('/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }
        res.json(product);
    } catch (error) {
        console.error('Get product error:', error);
        res.status(500).json({ error: 'Failed to get product' });
    }
});

// Create product (seller only)
router.post('/', authenticate, isSeller, async (req, res) => {
    try {
        const store = await Store.findByUserId(req.user.id);
        if (!store) {
            return res.status(404).json({ error: 'Store not found' });
        }

        const product = await Product.create({
            store_id: store.id,
            ...req.body
        });
        res.status(201).json(product);
    } catch (error) {
        console.error('Create product error:', error);
        res.status(500).json({ error: 'Failed to create product' });
    }
});

// Update product (seller only)
router.put('/:id', authenticate, isSeller, async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        const store = await Store.findByUserId(req.user.id);
        if (product.store_id !== store.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        const updated = await Product.update(req.params.id, req.body);
        res.json(updated);
    } catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({ error: 'Failed to update product' });
    }
});

// Delete product (seller only)
router.delete('/:id', authenticate, isSeller, async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return res.status(404).json({ error: 'Product not found' });
        }

        const store = await Store.findByUserId(req.user.id);
        if (product.store_id !== store.id && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        const deleted = await Product.delete(req.params.id);
        res.json({ message: 'Product deleted successfully', product: deleted });
    } catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({ error: 'Failed to delete product' });
    }
});

module.exports = router;