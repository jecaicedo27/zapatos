const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => cb(null, `cat_${uuidv4()}${path.extname(file.originalname)}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

module.exports = function(db) {
  const router = express.Router();

  // GET all categories
  router.get('/', (req, res) => {
    try {
      const categories = db.prepare(`
        SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.active = 1) as product_count
        FROM categories c
        WHERE c.active = 1
        ORDER BY c.display_order
      `).all();
      res.json(categories);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET all categories (admin - includes inactive)
  router.get('/all', (req, res) => {
    try {
      const categories = db.prepare(`
        SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) as product_count
        FROM categories c
        ORDER BY c.display_order
      `).all();
      res.json(categories);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // CREATE category
  router.post('/', upload.single('image'), (req, res) => {
    try {
      const { name, description, display_order, active } = req.body;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const image_url = req.file ? `/uploads/${req.file.filename}` : '';

      const result = db.prepare(`
        INSERT INTO categories (name, slug, description, image_url, display_order, active)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(name, slug, description || '', image_url, parseInt(display_order) || 0, active === '0' ? 0 : 1);

      const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid);
      res.status(201).json(category);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // UPDATE category
  router.put('/:id', upload.single('image'), (req, res) => {
    try {
      const { name, description, display_order, active } = req.body;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

      let image_url = req.body.existing_image || '';
      if (req.file) {
        image_url = `/uploads/${req.file.filename}`;
      }

      db.prepare(`
        UPDATE categories SET
          name = ?, slug = ?, description = ?, image_url = ?,
          display_order = ?, active = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(name, slug, description || '', image_url, parseInt(display_order) || 0, active === '0' ? 0 : 1, req.params.id);

      const category = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
      res.json(category);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE category
  router.delete('/:id', (req, res) => {
    try {
      db.prepare('UPDATE products SET category_id = NULL WHERE category_id = ?').run(req.params.id);
      db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
      res.json({ message: 'Categoría eliminada' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
