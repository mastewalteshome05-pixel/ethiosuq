const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Store = require('../models/Store');
const { authenticate } = require('../middleware/auth');

// Register
router.post('/register', async (req, res) => {
    try {
        const { full_name, email, phone, password, role, telegram_id } = req.body;

        // Check if user exists
        const existingUser = await User.findByEmail(email) || await User.findByPhone(phone);
        if (existingUser) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const user = await User.create({ full_name, email, phone, password, role, telegram_id });
        const token = User.generateToken(user);

        res.json({ user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role }, token });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, phone, password } = req.body;
        const identifier = email || phone;

        let user = await User.findByEmail(identifier);
        if (!user) {
            user = await User.findByPhone(identifier);
        }

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isValid = await User.comparePassword(user, password);
        if (!isValid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const token = User.generateToken(user);
        res.json({ user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role }, token });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Telegram Login
router.post('/telegram-login', async (req, res) => {
    try {
        const { telegram_id, first_name, last_name, username } = req.body;

        let user = await User.findByTelegramId(telegram_id);
        
        if (!user) {
            const full_name = first_name + (last_name ? ' ' + last_name : '');
            const email = username ? username + '@telegram.com' : `user_${telegram_id}@telegram.com`;
            
            user = await User.create({
                full_name,
                email,
                phone: '',
                password: Math.random().toString(36).slice(-8),
                role: 'user',
                telegram_id
            });
        }

        const token = User.generateToken(user);
        res.json({ user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role }, token });
    } catch (error) {
        console.error('Telegram login error:', error);
        res.status(500).json({ error: 'Telegram login failed' });
    }
});

// Get current user
router.get('/me', authenticate, async (req, res) => {
    res.json({ user: req.user });
});

// Logout (client side)
router.post('/logout', authenticate, async (req, res) => {
    res.json({ message: 'Logged out successfully' });
});

module.exports = router;