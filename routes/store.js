const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => cb(null, `logo_${uuidv4()}${path.extname(file.originalname)}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

module.exports = function(db) {
  const router = express.Router();

  // GET store config (public)
  router.get('/', (req, res) => {
    try {
      const config = db.prepare('SELECT * FROM store_config WHERE id = 1').get();
      res.json(config || {});
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // UPDATE store config (admin)
  router.put('/', upload.single('logo'), (req, res) => {
    try {
      const { store_name, store_slogan, whatsapp, instagram, facebook, tiktok, email, address, currency } = req.body;
      let logo_url = req.body.existing_logo || '';
      if (req.file) {
        logo_url = `/uploads/${req.file.filename}`;
      }

      db.prepare(`
        UPDATE store_config SET
          store_name = ?, store_slogan = ?, whatsapp = ?,
          instagram = ?, facebook = ?, tiktok = ?,
          email = ?, address = ?, logo_url = ?, currency = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
      `).run(
        store_name || 'KICKSZONE', store_slogan || '', whatsapp || '',
        instagram || '', facebook || '', tiktok || '',
        email || '', address || '', logo_url, currency || 'COP'
      );

      const config = db.prepare('SELECT * FROM store_config WHERE id = 1').get();
      res.json(config);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET dashboard stats (admin)
  router.get('/stats', (req, res) => {
    try {
      const totalProducts = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
      const activeProducts = db.prepare('SELECT COUNT(*) as count FROM products WHERE active = 1').get().count;
      const totalCategories = db.prepare('SELECT COUNT(*) as count FROM categories WHERE active = 1').get().count;
      const featuredProducts = db.prepare('SELECT COUNT(*) as count FROM products WHERE featured = 1').get().count;
      const totalStock = db.prepare('SELECT SUM(stock) as total FROM products').get().total || 0;

      res.json({ totalProducts, activeProducts, totalCategories, featuredProducts, totalStock });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
