const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const TelegramBot = require('node-telegram-bot-api');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const storeRoutes = require('./routes/stores');
const orderRoutes = require('./routes/orders');
const sellerRoutes = require('./routes/sellers');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/sellers', sellerRoutes);
app.use('/api/admin', adminRoutes);

// Serve static files
app.use(express.static('public'));

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Telegram Bot Integration
const token = process.env.TELEGRAM_BOT_TOKEN;
if (token) {
    const bot = new TelegramBot(token, { polling: true });

    bot.on('message', (msg) => {
        const chatId = msg.chat.id;
        const userName = msg.from.first_name || 'Estimategue';
        bot.sendMessage(chatId, `ሰላም ${userName}! EthioSuq ሰርቨር ጋር በሰላም ተገናኝተዋል 🚀`);
    });

    console.log('🤖 Telegram bot is running...');
} else {
    console.log('⚠️ TELEGRAM_BOT_TOKEN is not set in environment variables.');
}

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 EthioSuq Server running on port ${PORT}`);
    console.log(`📱 API: http://localhost:${PORT}/api`);
    console.log(`🌐 Web: http://localhost:${PORT}`);
});

module.exports = app;