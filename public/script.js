// ============================================================
// API Client
// ============================================================
const API = {
    baseURL: '/api',
    token: localStorage.getItem('ethiosuq-token'),

    async request(endpoint, options = {}) {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        const response = await fetch(`${this.baseURL}${endpoint}`, {
            ...options,
            headers
        });

        if (response.status === 401) {
            localStorage.removeItem('ethiosuq-token');
            localStorage.removeItem('ethiosuq-user');
            this.token = null;
            window.location.reload();
        }

        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || 'Request failed');
        }
        return data;
    },

    setToken(token) {
        this.token = token;
        localStorage.setItem('ethiosuq-token', token);
    },

    // Auth
    login(credentials) {
        return this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
    },

    register(userData) {
        return this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    telegramLogin(data) {
        return this.request('/auth/telegram-login', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    getMe() {
        return this.request('/auth/me');
    },

    // Products
    getProducts(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.request(`/products?${query}`);
    },

    getTrending() {
        return this.request('/products/trending');
    },

    getDeals() {
        return this.request('/products/deals');
    },

    getProduct(id) {
        return this.request(`/products/${id}`);
    },

    createProduct(data) {
        return this.request('/products', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    updateProduct(id, data) {
        return this.request(`/products/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },

    deleteProduct(id) {
        return this.request(`/products/${id}`, {
            method: 'DELETE'
        });
    },

    // Stores
    getStores(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.request(`/stores?${query}`);
    },

    getStore(id) {
        return this.request(`/stores/${id}`);
    },

    // Orders
    createOrder(data) {
        return this.request('/orders', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    getMyOrders() {
        return this.request('/orders/my-orders');
    },

    updateOrderStatus(id, status) {
        return this.request(`/orders/${id}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status })
        });
    },

    // Sellers
    registerSeller(data) {
        return this.request('/sellers/register', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },

    getSellerDashboard() {
        return this.request('/sellers/dashboard');
    },

    // Admin
    getAdminDashboard() {
        return this.request('/admin/dashboard');
    },

    getPendingSellers() {
        return this.request('/admin/pending-sellers');
    },

    approveSeller(id) {
        return this.request(`/admin/sellers/${id}/approve`, {
            method: 'PUT'
        });
    },

    rejectSeller(id) {
        return this.request(`/admin/sellers/${id}/reject`, {
            method: 'PUT'
        });
    },

    toggleStore(id) {
        return this.request(`/admin/stores/${id}/toggle`, {
            method: 'PUT'
        });
    },

    verifyStore(id) {
        return this.request(`/admin/stores/${id}/verify`, {
            method: 'PUT'
        });
    },

    getUsers() {
        return this.request('/admin/users');
    },

    getAllOrders() {
        return this.request('/admin/orders');
    }
};

// ============================================================
// App State
// ============================================================
const App = {
    state: {
        user: JSON.parse(localStorage.getItem('ethiosuq-user')) || null,
        cart: JSON.parse(localStorage.getItem('ethiosuq-cart')) || [],
        products: [],
        stores: [],
        orders: [],
        currentCategory: 'all',
        searchQuery: '',
        darkMode: localStorage.getItem('ethiosuq-dark') === 'true'
    },

    init() {
        if (this.state.user) {
            API.token = localStorage.getItem('ethiosuq-token');
        }
        this.applyTheme();
        this.renderAll();
        this.setupEventListeners();
        console.log('✅ EthioSuq App initialized');
    },

    applyTheme() {
        if (this.state.darkMode) {
            document.body.setAttribute('data-theme', 'dark');
            document.getElementById('themeToggle').innerHTML = '<i class="fas fa-sun"></i>';
        }
    },

    toggleTheme() {
        this.state.darkMode = !this.state.darkMode;
        document.body.setAttribute('data-theme', this.state.darkMode ? 'dark' : 'light');
        document.getElementById('themeToggle').innerHTML = this.state.darkMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
        localStorage.setItem('ethiosuq-dark', this.state.darkMode);
    },

    async renderAll() {
        await this.loadProducts();
        await this.loadStores();
        await this.loadOrders();
        this.renderCart();
        this.updateUI();
        this.updateProfile();
        this.updateCartBadge();
    },

    // ... (rest of frontend functions - similar to previous version)
};

// ============================================================
// Initialize App
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

// ============================================================
// Helper Functions (reuse from previous version)
// ============================================================
function showToast(message, type = 'info') {
    // ... (same as before)
}

function navigateTo(pageId) {
    // ... (same as before)
}

function formatPrice(price) {
    return new Intl.NumberFormat('et-ET', {
        style: 'currency',
        currency: 'ETB'
    }).format(price);
}

// Export for use in other files
window.App = App;
window.API = API;
window.showToast = showToast;
window.navigateTo = navigateTo;
window.formatPrice = formatPrice;