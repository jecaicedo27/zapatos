const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'uploads')),
  filename: (req, file, cb) => cb(null, `banner_${uuidv4()}${path.extname(file.originalname)}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

module.exports = function(db) {
  const router = express.Router();

  // GET active banners (public)
  router.get('/', (req, res) => {
    try {
      const banners = db.prepare('SELECT * FROM banners WHERE active = 1 ORDER BY display_order').all();
      res.json(banners);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET all banners (admin)
  router.get('/all', (req, res) => {
    try {
      const banners = db.prepare('SELECT * FROM banners ORDER BY display_order').all();
      res.json(banners);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // CREATE banner
  router.post('/', upload.single('image'), (req, res) => {
    try {
      const { title, subtitle, button_text, button_link, display_order, active } = req.body;
      const image_url = req.file ? `/uploads/${req.file.filename}` : '';

      if (!image_url) {
        return res.status(400).json({ error: 'La imagen es requerida' });
      }

      const result = db.prepare(`
        INSERT INTO banners (title, subtitle, button_text, button_link, image_url, display_order, active)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(title || '', subtitle || '', button_text || 'Comprar Ahora', button_link || '#catalogo', image_url, parseInt(display_order) || 0, active === '0' ? 0 : 1);

      const banner = db.prepare('SELECT * FROM banners WHERE id = ?').get(result.lastInsertRowid);
      res.status(201).json(banner);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // UPDATE banner
  router.put('/:id', upload.single('image'), (req, res) => {
    try {
      const { title, subtitle, button_text, button_link, display_order, active } = req.body;
      let image_url = req.body.existing_image || '';
      if (req.file) {
        image_url = `/uploads/${req.file.filename}`;
      }

      db.prepare(`
        UPDATE banners SET
          title = ?, subtitle = ?, button_text = ?, button_link = ?,
          image_url = ?, display_order = ?, active = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(title || '', subtitle || '', button_text || 'Comprar Ahora', button_link || '#catalogo', image_url, parseInt(display_order) || 0, active === '0' ? 0 : 1, req.params.id);

      const banner = db.prepare('SELECT * FROM banners WHERE id = ?').get(req.params.id);
      res.json(banner);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE banner
  router.delete('/:id', (req, res) => {
    try {
      db.prepare('DELETE FROM banners WHERE id = ?').run(req.params.id);
      res.json({ message: 'Banner eliminado' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
};
