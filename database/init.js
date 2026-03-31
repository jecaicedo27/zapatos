const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'store.db');

function initDatabase() {
  const db = new Database(DB_PATH);

  // Enable WAL mode for better performance
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS store_config (
      id INTEGER PRIMARY KEY DEFAULT 1,
      store_name TEXT DEFAULT 'KICKSZONE',
      store_slogan TEXT DEFAULT 'Tu estilo, tu actitud',
      whatsapp TEXT DEFAULT '573235346823',
      instagram TEXT DEFAULT '',
      facebook TEXT DEFAULT '',
      tiktok TEXT DEFAULT '',
      email TEXT DEFAULT '',
      address TEXT DEFAULT '',
      logo_url TEXT DEFAULT '',
      currency TEXT DEFAULT 'COP',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT DEFAULT 'Administrador',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      display_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT DEFAULT '',
      price REAL NOT NULL,
      sale_price REAL DEFAULT NULL,
      category_id INTEGER,
      sizes TEXT DEFAULT '[]',
      colors TEXT DEFAULT '[]',
      featured INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      stock INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      image_url TEXT NOT NULL,
      display_order INTEGER DEFAULT 0,
      is_primary INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS banners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT DEFAULT '',
      subtitle TEXT DEFAULT '',
      button_text TEXT DEFAULT 'Comprar Ahora',
      button_link TEXT DEFAULT '#catalogo',
      image_url TEXT NOT NULL,
      display_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Seed data only if tables are empty
  const configCount = db.prepare('SELECT COUNT(*) as count FROM store_config').get();
  if (configCount.count === 0) {
    db.prepare(`
      INSERT INTO store_config (store_name, store_slogan, whatsapp, instagram, currency)
      VALUES (?, ?, ?, ?, ?)
    `).run('KICKSZONE', 'Tu estilo, tu actitud 🔥', '573235346823', '@kickszone', 'COP');
  }

  const adminCount = db.prepare('SELECT COUNT(*) as count FROM admin_users').get();
  if (adminCount.count === 0) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO admin_users (username, password, name)
      VALUES (?, ?, ?)
    `).run('admin', hashedPassword, 'Administrador');
  }

  const catCount = db.prepare('SELECT COUNT(*) as count FROM categories').get();
  if (catCount.count === 0) {
    const insertCat = db.prepare(`
      INSERT INTO categories (name, slug, description, image_url, display_order, active)
      VALUES (?, ?, ?, ?, ?, 1)
    `);

    insertCat.run('Sneakers', 'sneakers', 'Zapatillas urbanas para todos los estilos', '/uploads/category_sneakers.png', 1);
    insertCat.run('Botas', 'botas', 'Botas con actitud para cualquier ocasión', '/uploads/category_boots.png', 2);
    insertCat.run('Sandalias', 'sandalias', 'Frescura y estilo para tus días de relax', '/uploads/category_sandals.png', 3);
  }

  const prodCount = db.prepare('SELECT COUNT(*) as count FROM products').get();
  if (prodCount.count === 0) {
    const insertProd = db.prepare(`
      INSERT INTO products (name, slug, description, price, sale_price, category_id, sizes, colors, featured, active, stock)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);

    const insertImg = db.prepare(`
      INSERT INTO product_images (product_id, image_url, display_order, is_primary)
      VALUES (?, ?, 0, 1)
    `);

    // Sneakers
    let result = insertProd.run(
      'Air Pulse Neon',
      'air-pulse-neon',
      'Zapatillas urbanas con diseño futurista. Suela con amortiguación premium y acabados en neón que brillan en la oscuridad. Perfectas para destacar en cualquier lugar.',
      289900, 249900, 1,
      JSON.stringify(['36', '37', '38', '39', '40', '41', '42', '43']),
      JSON.stringify(['Blanco/Rosa', 'Negro/Verde']),
      1, 25
    );
    insertImg.run(result.lastInsertRowid, '/uploads/sneaker_1.png');

    result = insertProd.run(
      'Street High Elite',
      'street-high-elite',
      'High-tops retro con estilo basketball. Diseño clásico reinventado con materiales premium y colores eléctricos. El complemento perfecto para tu outfit urbano.',
      329900, null, 1,
      JSON.stringify(['38', '39', '40', '41', '42', '43', '44']),
      JSON.stringify(['Negro/Azul', 'Blanco/Rojo']),
      1, 18
    );
    insertImg.run(result.lastInsertRowid, '/uploads/sneaker_2.png');

    result = insertProd.run(
      'Cloud Platform',
      'cloud-platform',
      'Plataformas chunky que elevan tu estilo. Diseño audaz con suela gruesa y colores pasteles que combinan con todo. Comodidad y tendencia en cada paso.',
      269900, 229900, 1,
      JSON.stringify(['35', '36', '37', '38', '39', '40']),
      JSON.stringify(['Morado/Blanco', 'Rosa/Blanco']),
      1, 30
    );
    insertImg.run(result.lastInsertRowid, '/uploads/sneaker_3.png');

    result = insertProd.run(
      'Velocity Runner',
      'velocity-runner',
      'Running shoes de alto rendimiento. Tecnología de amortiguación avanzada con diseño aerodinámico. Para quienes no se detienen.',
      349900, 299900, 1,
      JSON.stringify(['38', '39', '40', '41', '42', '43', '44', '45']),
      JSON.stringify(['Rojo/Negro', 'Azul/Gris']),
      0, 22
    );
    insertImg.run(result.lastInsertRowid, '/uploads/sneaker_4.png');

    // Botas
    result = insertProd.run(
      'Urban Combat Pro',
      'urban-combat-pro',
      'Botas de combate con actitud urbana. Cuero premium resistente al agua con suela táctica antideslizante. El poder en cada paso.',
      399900, null, 2,
      JSON.stringify(['36', '37', '38', '39', '40', '41', '42', '43']),
      JSON.stringify(['Negro', 'Café Oscuro']),
      1, 15
    );
    insertImg.run(result.lastInsertRowid, '/uploads/boot_1.png');

    result = insertProd.run(
      'Chelsea Classic',
      'chelsea-classic',
      'Chelsea boots en gamuza premium. Elegancia atemporal con un toque moderno. Elásticos laterales para fácil calce y suela de goma natural.',
      359900, 319900, 2,
      JSON.stringify(['37', '38', '39', '40', '41', '42', '43']),
      JSON.stringify(['Café', 'Negro', 'Gris']),
      0, 20
    );
    insertImg.run(result.lastInsertRowid, '/uploads/boot_2.png');

    // Sandalias
    result = insertProd.run(
      'Minimal Breeze',
      'minimal-breeze',
      'Sandalias planas minimalistas en cuero genuino. Diseño limpio y versátil que combina con todo. Plantilla anatómica para máxima comodidad.',
      179900, 149900, 3,
      JSON.stringify(['35', '36', '37', '38', '39', '40']),
      JSON.stringify(['Tan', 'Negro', 'Blanco']),
      0, 35
    );
    insertImg.run(result.lastInsertRowid, '/uploads/sandal_1.png');

    result = insertProd.run(
      'Sport Slide X',
      'sport-slide-x',
      'Slides deportivas con diseño ergonómico. Suela con tecnología de absorción de impacto y acabados premium. Perfectas para después del entrenamiento.',
      149900, null, 3,
      JSON.stringify(['36', '37', '38', '39', '40', '41', '42', '43']),
      JSON.stringify(['Negro/Verde Neón', 'Blanco/Azul']),
      0, 40
    );
    insertImg.run(result.lastInsertRowid, '/uploads/sandal_2.png');
  }

  // Seed banners
  const bannerCount = db.prepare('SELECT COUNT(*) as count FROM banners').get();
  if (bannerCount.count === 0) {
    const insertBanner = db.prepare(`
      INSERT INTO banners (title, subtitle, button_text, button_link, image_url, display_order, active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);

    insertBanner.run(
      'Nueva Colección 2026',
      'Descubre los estilos que van a dominar las calles este año',
      'Ver Colección', '#catalogo',
      '/uploads/hero_banner_1.png', 1
    );
    insertBanner.run(
      'Tu Estilo, Tu Regla',
      'Envío gratis en compras mayores a $200.000',
      'Comprar Ahora', '#catalogo',
      '/uploads/hero_banner_2.png', 2
    );
  }

  return db;
}

module.exports = { initDatabase, DB_PATH };
