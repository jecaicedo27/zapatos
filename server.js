const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase } = require('./database/init');
const { authenticateToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize database
const db = initDatabase();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Import routes
const authRoutes = require('./routes/auth')(db);
const productRoutes = require('./routes/products')(db);
const categoryRoutes = require('./routes/categories')(db);
const bannerRoutes = require('./routes/banners')(db);
const storeRoutes = require('./routes/store')(db);

// Public routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/banners', bannerRoutes);
app.use('/api/store', storeRoutes);

// Protected admin routes (POST/PUT/DELETE)
app.use('/api/admin/products', authenticateToken, productRoutes);
app.use('/api/admin/categories', authenticateToken, categoryRoutes);
app.use('/api/admin/banners', authenticateToken, bannerRoutes);
app.use('/api/admin/store', authenticateToken, storeRoutes);
app.use('/api/admin/auth', authenticateToken, authRoutes);

// SPA fallback
app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🔥 KICKSZONE Server running at http://localhost:${PORT}`);
  console.log(`📦 Admin panel: http://localhost:${PORT}/admin.html`);
  console.log(`📁 Database: ${path.join(__dirname, 'database', 'store.db')}\n`);
});
