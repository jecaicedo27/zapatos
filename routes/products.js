const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `product_${uuidv4()}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

module.exports = function(db) {
  const router = express.Router();

  // GET all products (public)
  router.get('/', (req, res) => {
    try {
      const { category, featured, search, active } = req.query;
      let query = `
        SELECT p.*, c.name as category_name, c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE 1=1
      `;
      const params = [];

      if (active !== '0') {
        query += ' AND p.active = 1';
      }
      if (category) {
        query += ' AND c.slug = ?';
        params.push(category);
      }
      if (featured === '1') {
        query += ' AND p.featured = 1';
      }
      if (search) {
        query += ' AND (p.name LIKE ? OR p.description LIKE ?)';
        params.push(`%${search}%`, `%${search}%`);
      }

      query += ' ORDER BY p.featured DESC, p.created_at DESC';

      const products = db.prepare(query).all(...params);

      // Attach images to each product
      const imgStmt = db.prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY display_order');
      const result = products.map(p => ({
        ...p,
        sizes: JSON.parse(p.sizes || '[]'),
        colors: JSON.parse(p.colors || '[]'),
        images: imgStmt.all(p.id)
      }));

      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET single product
  router.get('/:id', (req, res) => {
    try {
      const product = db.prepare(`
        SELECT p.*, c.name as category_name, c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.id = ?
      `).get(req.params.id);

      if (!product) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      const images = db.prepare('SELECT * FROM product_images WHERE product_id = ? ORDER BY display_order').all(product.id);

      res.json({
        ...product,
        sizes: JSON.parse(product.sizes || '[]'),
        colors: JSON.parse(product.colors || '[]'),
        images
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // CREATE product (admin)
  router.post('/', upload.array('images', 5), (req, res) => {
    try {
      const { name, description, price, sale_price, category_id, sizes, colors, featured, active, stock } = req.body;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

      const result = db.prepare(`
        INSERT INTO products (name, slug, description, price, sale_price, category_id, sizes, colors, featured, active, stock)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        name, slug, description || '',
        parseFloat(price), sale_price ? parseFloat(sale_price) : null,
        category_id ? parseInt(category_id) : null,
        sizes || '[]', colors || '[]',
        featured === '1' || featured === 'true' ? 1 : 0,
        active === '0' || active === 'false' ? 0 : 1,
        parseInt(stock) || 0
      );

      const productId = result.lastInsertRowid;

      // Save images
      if (req.files && req.files.length > 0) {
        const imgStmt = db.prepare('INSERT INTO product_images (product_id, image_url, display_order, is_primary) VALUES (?, ?, ?, ?)');
        req.files.forEach((file, index) => {
          imgStmt.run(productId, `/uploads/${file.filename}`, index, index === 0 ? 1 : 0);
        });
      }

      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
      const images = db.prepare('SELECT * FROM product_images WHERE product_id = ?').all(productId);

      res.status(201).json({ ...product, sizes: JSON.parse(product.sizes), colors: JSON.parse(product.colors), images });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // UPDATE product (admin)
  router.put('/:id', upload.array('images', 5), (req, res) => {
    try {
      const { name, description, price, sale_price, category_id, sizes, colors, featured, active, stock } = req.body;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

      db.prepare(`
        UPDATE products SET
          name = ?, slug = ?, description = ?, price = ?, sale_price = ?,
          category_id = ?, sizes = ?, colors = ?, featured = ?, active = ?, stock = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(
        name, slug, description || '',
        parseFloat(price), sale_price ? parseFloat(sale_price) : null,
        category_id ? parseInt(category_id) : null,
        sizes || '[]', colors || '[]',
        featured === '1' || featured === 'true' ? 1 : 0,
        active === '0' || active === 'false' ? 0 : 1,
        parseInt(stock) || 0,
        req.params.id
      );

      // Add new images if uploaded
      if (req.files && req.files.length > 0) {
        const maxOrder = db.prepare('SELECT MAX(display_order) as maxOrder FROM product_images WHERE product_id = ?').get(req.params.id);
        let order = (maxOrder?.maxOrder || 0) + 1;
        const existingCount = db.prepare('SELECT COUNT(*) as count FROM product_images WHERE product_id = ?').get(req.params.id);

        const imgStmt = db.prepare('INSERT INTO product_images (product_id, image_url, display_order, is_primary) VALUES (?, ?, ?, ?)');
        req.files.forEach((file) => {
          imgStmt.run(req.params.id, `/uploads/${file.filename}`, order++, existingCount.count === 0 ? 1 : 0);
        });
      }

      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
      const images = db.prepare('SELECT * FROM product_images WHERE product_id = ?').all(req.params.id);

      res.json({ ...product, sizes: JSON.parse(product.sizes), colors: JSON.parse(product.colors), images });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE product (admin)
  router.delete('/:id', (req, res) => {
    try {
      // Delete associated images from disk
      const images = db.prepare('SELECT image_url FROM product_images WHERE product_id = ?').all(req.params.id);
      images.forEach(img => {
        const filePath = path.join(__dirname, '..', img.image_url);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });

      db.prepare('DELETE FROM product_images WHERE product_id = ?').run(req.params.id);
      db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
      res.json({ message: 'Producto eliminado' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE a specific image
  router.delete('/images/:imageId', (req, res) => {
    try {
      const img = db.prepare('SELECT * FROM product_images WHERE id = ?').get(req.params.imageId);
      if (img) {
        const filePath = path.join(__dirname, '..', img.image_url);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        db.prepare('DELETE FROM product_images WHERE id = ?').run(req.params.imageId);
      }
      res.json({ message: 'Imagen eliminada' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
