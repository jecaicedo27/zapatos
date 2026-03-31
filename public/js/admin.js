// ===== KICKSZONE Admin Panel JavaScript =====

const API = '';
let token = localStorage.getItem('kickszone_admin_token');
let adminUser = JSON.parse(localStorage.getItem('kickszone_admin_user') || 'null');
let adminProducts = [];
let adminCategories = [];
let adminBanners = [];
let editingProductId = null;
let editingCategoryId = null;
let editingBannerId = null;
let existingProductImages = [];

// ===== Init =====
document.addEventListener('DOMContentLoaded', () => {
  if (token && adminUser) {
    showAdminPanel();
  }

  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('settings-form').addEventListener('submit', handleSaveSettings);
});

// ===== Authentication =====
async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');

  try {
    const res = await fetch(`${API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();

    if (!res.ok) {
      errorEl.textContent = data.error || 'Error al iniciar sesión';
      errorEl.style.display = 'block';
      return;
    }

    token = data.token;
    adminUser = data.user;
    localStorage.setItem('kickszone_admin_token', token);
    localStorage.setItem('kickszone_admin_user', JSON.stringify(adminUser));

    showAdminPanel();
  } catch (err) {
    errorEl.textContent = 'Error de conexión';
    errorEl.style.display = 'block';
  }
}

function showAdminPanel() {
  document.getElementById('login-page').style.display = 'none';
  document.getElementById('admin-layout').classList.add('active');

  if (adminUser) {
    document.getElementById('user-name').textContent = adminUser.name || adminUser.username;
    document.getElementById('user-avatar').textContent = (adminUser.name || adminUser.username).charAt(0).toUpperCase();
  }

  loadDashboard();
}

function logout() {
  token = null;
  adminUser = null;
  localStorage.removeItem('kickszone_admin_token');
  localStorage.removeItem('kickszone_admin_user');
  document.getElementById('login-page').style.display = 'flex';
  document.getElementById('admin-layout').classList.remove('active');
}

function authHeaders() {
  return { 'Authorization': `Bearer ${token}` };
}

// ===== Navigation =====
function showSection(section, link) {
  document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
  document.getElementById(`section-${section}`).classList.add('active');

  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
  if (link) link.classList.add('active');

  // Load data for the section
  switch (section) {
    case 'dashboard': loadDashboard(); break;
    case 'products': loadAdminProducts(); break;
    case 'categories': loadAdminCategories(); break;
    case 'banners': loadAdminBanners(); break;
    case 'settings': loadSettings(); break;
  }
}

// ===== Dashboard =====
async function loadDashboard() {
  try {
    const res = await fetch(`${API}/api/store/stats`, { headers: authHeaders() });
    const stats = await res.json();

    document.getElementById('stats-grid').innerHTML = `
      <div class="stat-card">
        <div class="stat-icon pink"><i class="fas fa-shoe-prints"></i></div>
        <div>
          <div class="stat-value">${stats.totalProducts}</div>
          <div class="stat-label">Total Productos</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><i class="fas fa-check-circle"></i></div>
        <div>
          <div class="stat-value">${stats.activeProducts}</div>
          <div class="stat-label">Productos Activos</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon blue"><i class="fas fa-tags"></i></div>
        <div>
          <div class="stat-value">${stats.totalCategories}</div>
          <div class="stat-label">Categorías</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple"><i class="fas fa-star"></i></div>
        <div>
          <div class="stat-value">${stats.featuredProducts}</div>
          <div class="stat-label">Destacados</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon orange"><i class="fas fa-box"></i></div>
        <div>
          <div class="stat-value">${stats.totalStock}</div>
          <div class="stat-label">Stock Total</div>
        </div>
      </div>
    `;

    // Recent products
    const prodsRes = await fetch(`${API}/api/products?active=0`);
    const products = await prodsRes.json();
    const recent = products.slice(0, 5);

    document.getElementById('recent-products-tbody').innerHTML = recent.map(p => {
      const img = p.images && p.images.length > 0 ? p.images[0].image_url : '';
      return `
        <tr>
          <td>${img ? `<img src="${img}" class="table-image">` : '-'}</td>
          <td><strong>${p.name}</strong><br><small style="color:var(--text-muted)">${p.category_name || ''}</small></td>
          <td>${formatPrice(p.sale_price || p.price)}</td>
          <td><span class="table-status ${p.active ? 'active' : 'inactive'}">${p.active ? 'Activo' : 'Inactivo'}</span></td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Error loading dashboard:', err);
  }
}

// ===== Products CRUD =====
async function loadAdminProducts() {
  try {
    const res = await fetch(`${API}/api/products?active=0`);
    adminProducts = await res.json();

    const tbody = document.getElementById('products-tbody');
    if (adminProducts.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><i class="fas fa-shoe-prints"></i><p>No hay productos</p></div></td></tr>';
      return;
    }

    tbody.innerHTML = adminProducts.map(p => {
      const img = p.images && p.images.length > 0 ? p.images[0].image_url : '';
      return `
        <tr>
          <td>${img ? `<img src="${img}" class="table-image">` : '-'}</td>
          <td><strong>${p.name}</strong>${p.featured ? ' ⭐' : ''}</td>
          <td>${p.category_name || '-'}</td>
          <td>${p.sale_price ? `<s style="color:var(--text-muted)">${formatPrice(p.price)}</s> ${formatPrice(p.sale_price)}` : formatPrice(p.price)}</td>
          <td>${p.stock}</td>
          <td><span class="table-status ${p.active ? 'active' : 'inactive'}">${p.active ? 'Activo' : 'Inactivo'}</span></td>
          <td>
            <div class="table-actions">
              <button onclick="editProduct(${p.id})" title="Editar"><i class="fas fa-edit"></i></button>
              <button class="delete" onclick="deleteProduct(${p.id})" title="Eliminar"><i class="fas fa-trash"></i></button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Error loading products:', err);
  }
}

function openProductModal(product = null) {
  editingProductId = product ? product.id : null;
  existingProductImages = [];
  document.getElementById('product-modal-title').textContent = product ? 'Editar Producto' : 'Nuevo Producto';

  // Load categories for dropdown
  loadCategoriesDropdown();

  if (product) {
    document.getElementById('prod-id').value = product.id;
    document.getElementById('prod-name').value = product.name;
    document.getElementById('prod-description').value = product.description || '';
    document.getElementById('prod-price').value = product.price;
    document.getElementById('prod-sale-price').value = product.sale_price || '';
    document.getElementById('prod-stock').value = product.stock || 0;
    document.getElementById('prod-featured').checked = product.featured;
    document.getElementById('prod-active').checked = product.active;
    document.getElementById('prod-sizes').value = (product.sizes || []).join(', ');
    document.getElementById('prod-colors').value = (product.colors || []).join(', ');

    // Show existing images
    existingProductImages = product.images || [];
    const previewGrid = document.getElementById('prod-image-preview');
    previewGrid.innerHTML = existingProductImages.map(img => `
      <div class="image-preview-item">
        <img src="${img.image_url}" alt="Product image">
        <div class="remove-img" onclick="removeExistingImage(${img.id}, this)"><i class="fas fa-times"></i></div>
      </div>
    `).join('');
  } else {
    document.getElementById('product-form').reset();
    document.getElementById('prod-active').checked = true;
    document.getElementById('prod-image-preview').innerHTML = '';
  }

  document.getElementById('product-modal-overlay').classList.add('active');
}

function closeProductModal() {
  document.getElementById('product-modal-overlay').classList.remove('active');
  editingProductId = null;
  existingProductImages = [];
}

async function loadCategoriesDropdown() {
  try {
    const res = await fetch(`${API}/api/categories/all`);
    const cats = await res.json();
    const select = document.getElementById('prod-category');
    select.innerHTML = '<option value="">Sin categoría</option>' +
      cats.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

    // Set selected if editing
    if (editingProductId) {
      const product = adminProducts.find(p => p.id === editingProductId);
      if (product && product.category_id) {
        select.value = product.category_id;
      }
    }
  } catch (err) {
    console.error('Error loading categories:', err);
  }
}

function previewProductImages(input) {
  const previewGrid = document.getElementById('prod-image-preview');
  // Keep existing images, add new ones
  const files = Array.from(input.files);
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const div = document.createElement('div');
      div.className = 'image-preview-item';
      div.innerHTML = `<img src="${e.target.result}" alt="Preview"><div class="remove-img" onclick="this.parentElement.remove()"><i class="fas fa-times"></i></div>`;
      previewGrid.appendChild(div);
    };
    reader.readAsDataURL(file);
  });
}

async function removeExistingImage(imageId, el) {
  try {
    await fetch(`${API}/api/admin/products/images/${imageId}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    el.parentElement.remove();
    existingProductImages = existingProductImages.filter(i => i.id !== imageId);
    showAdminToast('Imagen eliminada', 'success');
  } catch (err) {
    showAdminToast('Error al eliminar imagen', 'error');
  }
}

async function saveProduct() {
  const formData = new FormData();
  formData.append('name', document.getElementById('prod-name').value);
  formData.append('description', document.getElementById('prod-description').value);
  formData.append('price', document.getElementById('prod-price').value);
  formData.append('sale_price', document.getElementById('prod-sale-price').value);
  formData.append('category_id', document.getElementById('prod-category').value);
  formData.append('stock', document.getElementById('prod-stock').value || '0');
  formData.append('featured', document.getElementById('prod-featured').checked ? '1' : '0');
  formData.append('active', document.getElementById('prod-active').checked ? '1' : '0');

  const sizesStr = document.getElementById('prod-sizes').value;
  const colorsStr = document.getElementById('prod-colors').value;
  formData.append('sizes', JSON.stringify(sizesStr.split(',').map(s => s.trim()).filter(s => s)));
  formData.append('colors', JSON.stringify(colorsStr.split(',').map(s => s.trim()).filter(s => s)));

  // Append new image files
  const imageInput = document.getElementById('prod-images');
  if (imageInput.files.length > 0) {
    for (let i = 0; i < imageInput.files.length; i++) {
      formData.append('images', imageInput.files[i]);
    }
  }

  try {
    const url = editingProductId
      ? `${API}/api/admin/products/${editingProductId}`
      : `${API}/api/admin/products`;

    const res = await fetch(url, {
      method: editingProductId ? 'PUT' : 'POST',
      headers: authHeaders(),
      body: formData
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error);
    }

    closeProductModal();
    loadAdminProducts();
    showAdminToast(editingProductId ? 'Producto actualizado' : 'Producto creado', 'success');
  } catch (err) {
    showAdminToast('Error: ' + err.message, 'error');
  }
}

async function editProduct(id) {
  const product = adminProducts.find(p => p.id === id);
  if (product) openProductModal(product);
}

async function deleteProduct(id) {
  if (!confirm('¿Estás seguro de eliminar este producto?')) return;

  try {
    await fetch(`${API}/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    loadAdminProducts();
    showAdminToast('Producto eliminado', 'success');
  } catch (err) {
    showAdminToast('Error al eliminar', 'error');
  }
}

// ===== Categories CRUD =====
async function loadAdminCategories() {
  try {
    const res = await fetch(`${API}/api/categories/all`);
    adminCategories = await res.json();

    const tbody = document.getElementById('categories-tbody');
    if (adminCategories.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><i class="fas fa-tags"></i><p>No hay categorías</p></div></td></tr>';
      return;
    }

    tbody.innerHTML = adminCategories.map(c => `
      <tr>
        <td>${c.image_url ? `<img src="${c.image_url}" class="table-image">` : '-'}</td>
        <td><strong>${c.name}</strong></td>
        <td>${c.product_count || 0}</td>
        <td>${c.display_order}</td>
        <td><span class="table-status ${c.active ? 'active' : 'inactive'}">${c.active ? 'Activa' : 'Inactiva'}</span></td>
        <td>
          <div class="table-actions">
            <button onclick="editCategory(${c.id})" title="Editar"><i class="fas fa-edit"></i></button>
            <button class="delete" onclick="deleteCategory(${c.id})" title="Eliminar"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    console.error('Error loading categories:', err);
  }
}

function openCategoryModal(category = null) {
  editingCategoryId = category ? category.id : null;
  document.getElementById('category-modal-title').textContent = category ? 'Editar Categoría' : 'Nueva Categoría';

  if (category) {
    document.getElementById('cat-id').value = category.id;
    document.getElementById('cat-name').value = category.name;
    document.getElementById('cat-description').value = category.description || '';
    document.getElementById('cat-order').value = category.display_order;
    document.getElementById('cat-active').checked = category.active;
    document.getElementById('cat-image-preview').innerHTML = category.image_url
      ? `<div class="image-preview-item"><img src="${category.image_url}" alt="Category"></div>` : '';
  } else {
    document.getElementById('category-form').reset();
    document.getElementById('cat-active').checked = true;
    document.getElementById('cat-image-preview').innerHTML = '';
  }

  document.getElementById('category-modal-overlay').classList.add('active');
}

function closeCategoryModal() {
  document.getElementById('category-modal-overlay').classList.remove('active');
  editingCategoryId = null;
}

function previewCatImage(input) {
  const preview = document.getElementById('cat-image-preview');
  if (input.files[0]) {
    const reader = new FileReader();
    reader.onload = (e) => {
      preview.innerHTML = `<div class="image-preview-item"><img src="${e.target.result}" alt="Preview"></div>`;
    };
    reader.readAsDataURL(input.files[0]);
  }
}

async function saveCategory() {
  const formData = new FormData();
  formData.append('name', document.getElementById('cat-name').value);
  formData.append('description', document.getElementById('cat-description').value);
  formData.append('display_order', document.getElementById('cat-order').value);
  formData.append('active', document.getElementById('cat-active').checked ? '1' : '0');

  const imageInput = document.getElementById('cat-image');
  if (imageInput.files[0]) {
    formData.append('image', imageInput.files[0]);
  } else if (editingCategoryId) {
    const cat = adminCategories.find(c => c.id === editingCategoryId);
    if (cat) formData.append('existing_image', cat.image_url);
  }

  try {
    const url = editingCategoryId
      ? `${API}/api/admin/categories/${editingCategoryId}`
      : `${API}/api/admin/categories`;

    const res = await fetch(url, {
      method: editingCategoryId ? 'PUT' : 'POST',
      headers: authHeaders(),
      body: formData
    });

    if (!res.ok) throw new Error((await res.json()).error);

    closeCategoryModal();
    loadAdminCategories();
    showAdminToast(editingCategoryId ? 'Categoría actualizada' : 'Categoría creada', 'success');
  } catch (err) {
    showAdminToast('Error: ' + err.message, 'error');
  }
}

function editCategory(id) {
  const cat = adminCategories.find(c => c.id === id);
  if (cat) openCategoryModal(cat);
}

async function deleteCategory(id) {
  if (!confirm('¿Estás seguro de eliminar esta categoría? Los productos quedarán sin categoría.')) return;

  try {
    await fetch(`${API}/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    loadAdminCategories();
    showAdminToast('Categoría eliminada', 'success');
  } catch (err) {
    showAdminToast('Error al eliminar', 'error');
  }
}

// ===== Banners CRUD =====
async function loadAdminBanners() {
  try {
    const res = await fetch(`${API}/api/banners/all`);
    adminBanners = await res.json();

    const tbody = document.getElementById('banners-tbody');
    if (adminBanners.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6"><div class="empty-state"><i class="fas fa-images"></i><p>No hay banners</p></div></td></tr>';
      return;
    }

    tbody.innerHTML = adminBanners.map(b => `
      <tr>
        <td><img src="${b.image_url}" class="table-image" style="width:100px;height:50px;"></td>
        <td><strong>${b.title || '(Sin título)'}</strong></td>
        <td>${b.subtitle || '-'}</td>
        <td>${b.display_order}</td>
        <td><span class="table-status ${b.active ? 'active' : 'inactive'}">${b.active ? 'Activo' : 'Inactivo'}</span></td>
        <td>
          <div class="table-actions">
            <button onclick="editBanner(${b.id})" title="Editar"><i class="fas fa-edit"></i></button>
            <button class="delete" onclick="deleteBanner(${b.id})" title="Eliminar"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    console.error('Error loading banners:', err);
  }
}

function openBannerModal(banner = null) {
  editingBannerId = banner ? banner.id : null;
  document.getElementById('banner-modal-title').textContent = banner ? 'Editar Banner' : 'Nuevo Banner';

  if (banner) {
    document.getElementById('ban-id').value = banner.id;
    document.getElementById('ban-title').value = banner.title || '';
    document.getElementById('ban-subtitle').value = banner.subtitle || '';
    document.getElementById('ban-btn-text').value = banner.button_text || 'Comprar Ahora';
    document.getElementById('ban-btn-link').value = banner.button_link || '#catalogo';
    document.getElementById('ban-order').value = banner.display_order;
    document.getElementById('ban-active').checked = banner.active;
    document.getElementById('ban-image-preview').innerHTML = banner.image_url
      ? `<div class="image-preview-item" style="width:150px;height:80px;"><img src="${banner.image_url}" alt="Banner"></div>` : '';
  } else {
    document.getElementById('banner-form').reset();
    document.getElementById('ban-active').checked = true;
    document.getElementById('ban-btn-text').value = 'Comprar Ahora';
    document.getElementById('ban-btn-link').value = '#catalogo';
    document.getElementById('ban-image-preview').innerHTML = '';
  }

  document.getElementById('banner-modal-overlay').classList.add('active');
}

function closeBannerModal() {
  document.getElementById('banner-modal-overlay').classList.remove('active');
  editingBannerId = null;
}

function previewBannerImage(input) {
  const preview = document.getElementById('ban-image-preview');
  if (input.files[0]) {
    const reader = new FileReader();
    reader.onload = (e) => {
      preview.innerHTML = `<div class="image-preview-item" style="width:150px;height:80px;"><img src="${e.target.result}" alt="Preview"></div>`;
    };
    reader.readAsDataURL(input.files[0]);
  }
}

async function saveBanner() {
  const formData = new FormData();
  formData.append('title', document.getElementById('ban-title').value);
  formData.append('subtitle', document.getElementById('ban-subtitle').value);
  formData.append('button_text', document.getElementById('ban-btn-text').value);
  formData.append('button_link', document.getElementById('ban-btn-link').value);
  formData.append('display_order', document.getElementById('ban-order').value);
  formData.append('active', document.getElementById('ban-active').checked ? '1' : '0');

  const imageInput = document.getElementById('ban-image');
  if (imageInput.files[0]) {
    formData.append('image', imageInput.files[0]);
  } else if (editingBannerId) {
    const banner = adminBanners.find(b => b.id === editingBannerId);
    if (banner) formData.append('existing_image', banner.image_url);
  }

  try {
    const url = editingBannerId
      ? `${API}/api/admin/banners/${editingBannerId}`
      : `${API}/api/admin/banners`;

    const res = await fetch(url, {
      method: editingBannerId ? 'PUT' : 'POST',
      headers: authHeaders(),
      body: formData
    });

    if (!res.ok) throw new Error((await res.json()).error);

    closeBannerModal();
    loadAdminBanners();
    showAdminToast(editingBannerId ? 'Banner actualizado' : 'Banner creado', 'success');
  } catch (err) {
    showAdminToast('Error: ' + err.message, 'error');
  }
}

function editBanner(id) {
  const banner = adminBanners.find(b => b.id === id);
  if (banner) openBannerModal(banner);
}

async function deleteBanner(id) {
  if (!confirm('¿Estás seguro de eliminar este banner?')) return;

  try {
    await fetch(`${API}/api/admin/banners/${id}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    loadAdminBanners();
    showAdminToast('Banner eliminado', 'success');
  } catch (err) {
    showAdminToast('Error al eliminar', 'error');
  }
}

// ===== Settings =====
async function loadSettings() {
  try {
    const res = await fetch(`${API}/api/store`);
    const config = await res.json();

    document.getElementById('cfg-store-name').value = config.store_name || '';
    document.getElementById('cfg-store-slogan').value = config.store_slogan || '';
    document.getElementById('cfg-whatsapp').value = config.whatsapp || '';
    document.getElementById('cfg-email').value = config.email || '';
    document.getElementById('cfg-instagram').value = config.instagram || '';
    document.getElementById('cfg-facebook').value = config.facebook || '';
    document.getElementById('cfg-tiktok').value = config.tiktok || '';
    document.getElementById('cfg-currency').value = config.currency || 'COP';
    document.getElementById('cfg-address').value = config.address || '';
  } catch (err) {
    console.error('Error loading settings:', err);
  }
}

async function handleSaveSettings(e) {
  e.preventDefault();

  const formData = new FormData();
  formData.append('store_name', document.getElementById('cfg-store-name').value);
  formData.append('store_slogan', document.getElementById('cfg-store-slogan').value);
  formData.append('whatsapp', document.getElementById('cfg-whatsapp').value);
  formData.append('email', document.getElementById('cfg-email').value);
  formData.append('instagram', document.getElementById('cfg-instagram').value);
  formData.append('facebook', document.getElementById('cfg-facebook').value);
  formData.append('tiktok', document.getElementById('cfg-tiktok').value);
  formData.append('currency', document.getElementById('cfg-currency').value);
  formData.append('address', document.getElementById('cfg-address').value);

  try {
    const res = await fetch(`${API}/api/admin/store`, {
      method: 'PUT',
      headers: authHeaders(),
      body: formData
    });

    if (!res.ok) throw new Error((await res.json()).error);

    showAdminToast('Configuración guardada', 'success');
  } catch (err) {
    showAdminToast('Error: ' + err.message, 'error');
  }
}

// ===== Utilities =====
function formatPrice(price) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(price);
}

function showAdminToast(message, type = 'success') {
  const container = document.getElementById('admin-toast');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icon = type === 'success' ? '✅' : '❌';
  toast.innerHTML = `${icon} ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// Close modals with Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeProductModal();
    closeCategoryModal();
    closeBannerModal();
  }
});

// Close modals on overlay click
document.querySelectorAll('.admin-modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      closeProductModal();
      closeCategoryModal();
      closeBannerModal();
    }
  });
});
