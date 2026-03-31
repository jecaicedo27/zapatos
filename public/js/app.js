// ===== KICKSZONE - Main App JavaScript =====

const API = '';
let storeConfig = {};
let allProducts = [];
let categories = [];
let cart = JSON.parse(localStorage.getItem('kickszone_cart') || '[]');
let currentModalProduct = null;

// ===== Initialization =====
document.addEventListener('DOMContentLoaded', async () => {
  await loadStoreConfig();
  await loadBanners();
  await loadCategories();
  await loadProducts();
  initScrollEffects();
  initNavbar();
  initCart();
  updateCartUI();
});

// ===== Load Store Config =====
async function loadStoreConfig() {
  try {
    const res = await fetch(`${API}/api/store`);
    storeConfig = await res.json();

    // Update store name
    const logoText = document.getElementById('store-logo-text');
    if (logoText) logoText.textContent = storeConfig.store_name || 'KICKSZONE';

    // Update WhatsApp links
    const waNumber = storeConfig.whatsapp || '573235346823';
    const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent('¡Hola! Me interesa conocer sus productos 👟')}`;

    document.getElementById('hero-whatsapp-btn').href = waLink;
    document.getElementById('cta-whatsapp').href = waLink;
    document.getElementById('whatsapp-float').href = waLink;
    document.getElementById('footer-whatsapp').href = waLink;

    // Footer
    document.getElementById('footer-store-name').textContent = storeConfig.store_name || 'KICKSZONE';
    document.getElementById('footer-store-slogan').textContent = storeConfig.store_slogan || 'Tu estilo, tu actitud.';
    document.getElementById('footer-copyright-name').textContent = storeConfig.store_name || 'KICKSZONE';

    if (storeConfig.email) {
      document.getElementById('footer-email').href = `mailto:${storeConfig.email}`;
      document.getElementById('footer-email').innerHTML = `<i class="fas fa-envelope"></i> ${storeConfig.email}`;
    }

    // Social links
    const socialContainer = document.getElementById('footer-social');
    socialContainer.innerHTML = '';
    if (storeConfig.instagram) {
      socialContainer.innerHTML += `<a href="https://instagram.com/${storeConfig.instagram.replace('@', '')}" target="_blank"><i class="fab fa-instagram"></i></a>`;
    }
    if (storeConfig.facebook) {
      socialContainer.innerHTML += `<a href="${storeConfig.facebook}" target="_blank"><i class="fab fa-facebook-f"></i></a>`;
    }
    if (storeConfig.tiktok) {
      socialContainer.innerHTML += `<a href="https://tiktok.com/${storeConfig.tiktok.replace('@', '@')}" target="_blank"><i class="fab fa-tiktok"></i></a>`;
    }
    socialContainer.innerHTML += `<a href="${waLink}" target="_blank"><i class="fab fa-whatsapp"></i></a>`;
  } catch (err) {
    console.error('Error loading store config:', err);
  }
}

// ===== Load Banners =====
async function loadBanners() {
  try {
    const res = await fetch(`${API}/api/banners`);
    const banners = await res.json();
    const slider = document.getElementById('hero-slider');
    const dotsContainer = document.getElementById('hero-dots');

    if (banners.length === 0) return;

    slider.innerHTML = banners.map((b, i) => `
      <div class="hero-slide ${i === 0 ? 'active' : ''}" data-title="${b.title}" data-subtitle="${b.subtitle}" data-btn-text="${b.button_text}" data-btn-link="${b.button_link}">
        <img src="${b.image_url}" alt="${b.title}" loading="lazy">
      </div>
    `).join('');

    dotsContainer.innerHTML = banners.map((_, i) => `
      <button class="hero-dot ${i === 0 ? 'active' : ''}" data-index="${i}" aria-label="Banner ${i+1}"></button>
    `).join('');

    // Update hero content from first banner
    updateHeroContent(banners[0]);

    // Banner rotation
    let currentSlide = 0;
    const slides = slider.querySelectorAll('.hero-slide');
    const dots = dotsContainer.querySelectorAll('.hero-dot');

    function goToSlide(index) {
      slides[currentSlide].classList.remove('active');
      dots[currentSlide].classList.remove('active');
      currentSlide = index;
      slides[currentSlide].classList.add('active');
      dots[currentSlide].classList.add('active');
      updateHeroContent(banners[currentSlide]);
    }

    dots.forEach(dot => {
      dot.addEventListener('click', () => goToSlide(parseInt(dot.dataset.index)));
    });

    if (banners.length > 1) {
      setInterval(() => {
        goToSlide((currentSlide + 1) % banners.length);
      }, 5000);
    }
  } catch (err) {
    console.error('Error loading banners:', err);
  }
}

function updateHeroContent(banner) {
  const heroLabel = document.querySelector('.hero-label span');
  const heroTitle = document.getElementById('hero-title');
  const heroDescription = document.getElementById('hero-description');

  if (banner.title) {
    heroLabel.textContent = banner.title;
  }
  if (banner.subtitle) {
    heroDescription.textContent = banner.subtitle;
  }
}

// ===== Load Categories =====
async function loadCategories() {
  try {
    const res = await fetch(`${API}/api/categories`);
    categories = await res.json();

    // Categories grid
    const grid = document.getElementById('categories-grid');
    grid.innerHTML = categories.map(c => `
      <div class="category-card animate-on-scroll" onclick="filterByCategory('${c.slug}')">
        <img src="${c.image_url}" alt="${c.name}" loading="lazy">
        <div class="overlay">
          <h3>${c.name}</h3>
          <span class="product-count">${c.product_count} productos</span>
        </div>
      </div>
    `).join('');

    // Filter buttons
    const filtersContainer = document.getElementById('products-filters');
    filtersContainer.innerHTML = `<button class="filter-btn active" data-filter="all" onclick="filterProducts('all', this)">Todos</button>`;
    categories.forEach(c => {
      filtersContainer.innerHTML += `<button class="filter-btn" data-filter="${c.slug}" onclick="filterProducts('${c.slug}', this)">${c.name}</button>`;
    });

    // Footer categories
    const footerCats = document.getElementById('footer-categories');
    footerCats.querySelector('ul').innerHTML = categories.map(c =>
      `<li><a href="#catalogo" onclick="filterByCategory('${c.slug}')">${c.name}</a></li>`
    ).join('');

  } catch (err) {
    console.error('Error loading categories:', err);
  }
}

// ===== Load Products =====
async function loadProducts() {
  try {
    const res = await fetch(`${API}/api/products`);
    allProducts = await res.json();

    renderFeaturedProducts();
    renderProducts(allProducts);
  } catch (err) {
    console.error('Error loading products:', err);
  }
}

function renderFeaturedProducts() {
  const featured = allProducts.filter(p => p.featured);
  const grid = document.getElementById('featured-grid');
  grid.innerHTML = featured.map(p => productCardHTML(p)).join('');
}

function renderProducts(products) {
  const grid = document.getElementById('products-grid');
  if (products.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:60px; color:var(--text-muted);">
      <i class="fas fa-search" style="font-size:2rem; margin-bottom:12px;"></i>
      <p>No se encontraron productos</p>
    </div>`;
    return;
  }
  grid.innerHTML = products.map(p => productCardHTML(p)).join('');
}

function productCardHTML(product) {
  const primaryImage = product.images && product.images.length > 0
    ? product.images.find(i => i.is_primary) || product.images[0]
    : null;

  const imageUrl = primaryImage ? primaryImage.image_url : '/img/placeholder.png';
  const hasSale = product.sale_price && product.sale_price < product.price;
  const displayPrice = hasSale ? product.sale_price : product.price;

  let badges = '';
  if (hasSale) badges += '<span class="badge badge-sale">Oferta</span>';
  if (product.featured) badges += '<span class="badge badge-featured">⭐ Destacado</span>';

  const sizesHTML = product.sizes.slice(0, 5).map(s => `<span>${s}</span>`).join('') +
    (product.sizes.length > 5 ? `<span>+${product.sizes.length - 5}</span>` : '');

  return `
    <div class="product-card animate-on-scroll" data-product-id="${product.id}">
      <div class="product-card-image">
        <img src="${imageUrl}" alt="${product.name}" loading="lazy">
        <div class="product-card-badges">${badges}</div>
        <div class="product-card-actions">
          <button onclick="openProductModal(${product.id})" title="Ver detalle">
            <i class="fas fa-eye"></i>
          </button>
        </div>
      </div>
      <div class="product-card-body">
        <div class="product-card-category">${product.category_name || 'Sin categoría'}</div>
        <h3 class="product-card-name">${product.name}</h3>
        <div class="product-card-sizes">${sizesHTML}</div>
        <div class="product-card-footer">
          <div class="product-price">
            <span class="current">${formatPrice(displayPrice)}</span>
            ${hasSale ? `<span class="original">${formatPrice(product.price)}</span>` : ''}
          </div>
          <button class="btn-add-cart" onclick="quickAddToCart(${product.id})" title="Agregar al carrito">
            <i class="fas fa-plus"></i>
          </button>
        </div>
      </div>
    </div>
  `;
}

// ===== Filter Products =====
function filterProducts(slug, btn) {
  // Update active filter
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const filtered = slug === 'all' ? allProducts : allProducts.filter(p => p.category_slug === slug);
  renderProducts(filtered);
  refreshScrollAnimations();
}

function filterByCategory(slug) {
  document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => {
    const btn = document.querySelector(`.filter-btn[data-filter="${slug}"]`);
    filterProducts(slug, btn);
  }, 500);
}

// Search
document.getElementById('search-input')?.addEventListener('input', function(e) {
  const query = e.target.value.toLowerCase().trim();
  if (!query) {
    renderProducts(allProducts);
    return;
  }
  const filtered = allProducts.filter(p =>
    p.name.toLowerCase().includes(query) ||
    p.description.toLowerCase().includes(query) ||
    (p.category_name && p.category_name.toLowerCase().includes(query))
  );
  renderProducts(filtered);
  refreshScrollAnimations();
});

// ===== Product Modal =====
function openProductModal(productId) {
  const product = allProducts.find(p => p.id === productId);
  if (!product) return;

  currentModalProduct = product;

  const modal = document.getElementById('product-modal');
  const primaryImage = product.images && product.images.length > 0
    ? (product.images.find(i => i.is_primary) || product.images[0])
    : null;

  document.getElementById('modal-img').src = primaryImage ? primaryImage.image_url : '/img/placeholder.png';
  document.getElementById('modal-category').textContent = product.category_name || '';
  document.getElementById('modal-name').textContent = product.name;
  document.getElementById('modal-description').textContent = product.description;

  // Price
  const hasSale = product.sale_price && product.sale_price < product.price;
  const priceHTML = hasSale
    ? `<span class="current">${formatPrice(product.sale_price)}</span>
       <span class="original">${formatPrice(product.price)}</span>
       <span class="discount">-${Math.round((1 - product.sale_price / product.price) * 100)}%</span>`
    : `<span class="current">${formatPrice(product.price)}</span>`;
  document.getElementById('modal-price').innerHTML = priceHTML;

  // Thumbnails
  const thumbsContainer = document.getElementById('modal-thumbs');
  thumbsContainer.innerHTML = (product.images || []).map((img, i) =>
    `<img src="${img.image_url}" alt="Thumb ${i+1}" class="${i === 0 ? 'active' : ''}" onclick="changeModalImage('${img.image_url}', this)">`
  ).join('');

  // Sizes
  const sizesContainer = document.getElementById('modal-sizes');
  sizesContainer.innerHTML = (product.sizes || []).map((s, i) =>
    `<button class="size-btn ${i === 0 ? 'selected' : ''}" onclick="selectSize(this)">${s}</button>`
  ).join('');

  // Colors
  const colorsContainer = document.getElementById('modal-colors');
  colorsContainer.innerHTML = (product.colors || []).map((c, i) =>
    `<button class="color-btn ${i === 0 ? 'selected' : ''}" onclick="selectColor(this)">${c}</button>`
  ).join('');

  // Reset quantity
  document.getElementById('qty-input').value = 1;

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('product-modal').classList.remove('active');
  document.body.style.overflow = '';
  currentModalProduct = null;
}

function changeModalImage(url, thumb) {
  document.getElementById('modal-img').src = url;
  document.querySelectorAll('#modal-thumbs img').forEach(t => t.classList.remove('active'));
  if (thumb) thumb.classList.add('active');
}

function selectSize(btn) {
  document.querySelectorAll('#modal-sizes .size-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
}

function selectColor(btn) {
  document.querySelectorAll('#modal-colors .color-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
}

document.getElementById('modal-close')?.addEventListener('click', closeModal);
document.getElementById('product-modal')?.addEventListener('click', (e) => {
  if (e.target.id === 'product-modal') closeModal();
});

// Quantity controls
document.getElementById('qty-minus')?.addEventListener('click', () => {
  const input = document.getElementById('qty-input');
  if (parseInt(input.value) > 1) input.value = parseInt(input.value) - 1;
});

document.getElementById('qty-plus')?.addEventListener('click', () => {
  const input = document.getElementById('qty-input');
  if (parseInt(input.value) < 10) input.value = parseInt(input.value) + 1;
});

// Add to cart from modal
document.getElementById('modal-add-cart')?.addEventListener('click', () => {
  if (!currentModalProduct) return;

  const size = document.querySelector('#modal-sizes .size-btn.selected')?.textContent || '';
  const color = document.querySelector('#modal-colors .color-btn.selected')?.textContent || '';
  const qty = parseInt(document.getElementById('qty-input').value) || 1;

  addToCart(currentModalProduct, size, color, qty);
  closeModal();
});

// ===== Cart Functions =====
function initCart() {
  document.getElementById('cart-toggle')?.addEventListener('click', openCart);
  document.getElementById('cart-close')?.addEventListener('click', closeCart);
  document.getElementById('cart-overlay')?.addEventListener('click', closeCart);
  document.getElementById('cart-checkout')?.addEventListener('click', checkout);
}

function openCart() {
  document.getElementById('cart-sidebar').classList.add('open');
  document.getElementById('cart-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  document.getElementById('cart-sidebar').classList.remove('open');
  document.getElementById('cart-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

function quickAddToCart(productId) {
  const product = allProducts.find(p => p.id === productId);
  if (!product) return;

  const defaultSize = product.sizes[0] || '';
  const defaultColor = product.colors[0] || '';
  addToCart(product, defaultSize, defaultColor, 1);
}

function addToCart(product, size, color, qty) {
  const primaryImage = product.images && product.images.length > 0
    ? (product.images.find(i => i.is_primary) || product.images[0])
    : null;

  const existingIndex = cart.findIndex(item =>
    item.id === product.id && item.size === size && item.color === color
  );

  if (existingIndex >= 0) {
    cart[existingIndex].qty += qty;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.sale_price && product.sale_price < product.price ? product.sale_price : product.price,
      size,
      color,
      qty,
      image: primaryImage ? primaryImage.image_url : ''
    });
  }

  saveCart();
  updateCartUI();
  showToast(`${product.name} agregado al carrito`, 'success');
}

function removeFromCart(index) {
  cart.splice(index, 1);
  saveCart();
  updateCartUI();
}

function saveCart() {
  localStorage.setItem('kickszone_cart', JSON.stringify(cart));
}

function updateCartUI() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  document.getElementById('cart-count').textContent = count;
  document.getElementById('cart-sidebar-count').textContent = count;
  document.getElementById('cart-total-amount').textContent = formatPrice(total);

  const cartItems = document.getElementById('cart-items');
  const cartEmpty = document.getElementById('cart-empty');
  const cartFooter = document.getElementById('cart-footer');

  if (cart.length === 0) {
    cartEmpty.style.display = 'flex';
    cartFooter.style.display = 'none';
    // Remove item elements but keep the empty notice
    cartItems.querySelectorAll('.cart-item').forEach(el => el.remove());
  } else {
    cartEmpty.style.display = 'none';
    cartFooter.style.display = 'block';

    // Re-render items
    cartItems.querySelectorAll('.cart-item').forEach(el => el.remove());
    cart.forEach((item, index) => {
      const el = document.createElement('div');
      el.className = 'cart-item';
      el.innerHTML = `
        <div class="cart-item-image">
          <img src="${item.image}" alt="${item.name}">
        </div>
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-details">Talla: ${item.size} | Color: ${item.color} | Cant: ${item.qty}</div>
          <div class="cart-item-bottom">
            <span class="cart-item-price">${formatPrice(item.price * item.qty)}</span>
            <button class="cart-item-remove" onclick="removeFromCart(${index})">
              <i class="fas fa-trash"></i> Eliminar
            </button>
          </div>
        </div>
      `;
      cartItems.appendChild(el);
    });
  }
}

// ===== Checkout via WhatsApp =====
function checkout() {
  if (cart.length === 0) return;

  const waNumber = storeConfig.whatsapp || '573235346823';
  const storeName = storeConfig.store_name || 'KICKSZONE';

  let message = `🛒 *Nuevo Pedido - ${storeName}*\n\n`;

  cart.forEach((item, i) => {
    message += `*${i + 1}. ${item.name}*\n`;
    message += `   Talla: ${item.size}\n`;
    message += `   Color: ${item.color}\n`;
    message += `   Cantidad: ${item.qty}\n`;
    message += `   Precio: ${formatPrice(item.price * item.qty)}\n\n`;
  });

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  message += `💰 *Total: ${formatPrice(total)}*\n\n`;
  message += `¡Quiero hacer este pedido! 🔥`;

  const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;
  window.open(waLink, '_blank');
}

// ===== Navbar =====
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const menuToggle = document.getElementById('menu-toggle');
  const navMenu = document.getElementById('navbar-nav');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 80) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  menuToggle?.addEventListener('click', () => {
    navMenu.classList.toggle('open');
    const icon = menuToggle.querySelector('i');
    if (navMenu.classList.contains('open')) {
      icon.className = 'fas fa-times';
    } else {
      icon.className = 'fas fa-bars';
    }
  });
}

function closeMenu() {
  const navMenu = document.getElementById('navbar-nav');
  const menuToggle = document.getElementById('menu-toggle');
  navMenu.classList.remove('open');
  if (menuToggle) {
    menuToggle.querySelector('i').className = 'fas fa-bars';
  }
}

// ===== Scroll Animations =====
function initScrollEffects() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  document.querySelectorAll('.animate-on-scroll').forEach(el => {
    observer.observe(el);
  });

  // Re-observe after content loads
  window._scrollObserver = observer;
}

function refreshScrollAnimations() {
  if (!window._scrollObserver) return;
  document.querySelectorAll('.animate-on-scroll:not(.visible)').forEach(el => {
    window._scrollObserver.observe(el);
  });
}

// ===== Utilities =====
function formatPrice(price) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: storeConfig.currency || 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(price);
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icon = type === 'success' ? '✅' : '❌';
  toast.innerHTML = `<span>${icon}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ===== Keyboard shortcuts =====
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal();
    closeCart();
    closeMenu();
  }
});
