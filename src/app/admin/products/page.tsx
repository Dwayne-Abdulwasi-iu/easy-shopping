"use client"

import Link from 'next/link'
import { ShoppingBag, Plus, Edit, Trash2, X, Home, Upload, Image, Tag, DollarSign, Package, Link as LinkIcon, Search, Filter } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useToast } from '@/contexts/ToastContext'
import { CLOTHING_SIZES, getProductCategoryLabel, getProductCategoryValue, getProductSubcategoryLabel, PRODUCT_CATEGORIES } from '@/config/productCategories'

interface Product {
  id: string
  name: string
  description: string
  price: number
  originalPrice?: number
  imageUrl: string
  category: string
  subcategory?: string
  availableSizes?: string[]
  isActive: boolean
  inStock: boolean
  featured?: boolean
  stockQuantity: number
  marketplaceLink?: string
  marketplaceName?: string
}

const MARKETPLACES = [
  { value: 'aliexpress', label: 'AliExpress', color: '#e62e04' },
  { value: 'temu', label: 'Temu', color: '#fb7701' },
  { value: 'amazon', label: 'Amazon', color: '#ff9900' },
  { value: 'ebay', label: 'eBay', color: '#e53238' },
  { value: 'walmart', label: 'Walmart', color: '#0071ce' },
  { value: 'other', label: 'Other Source', color: '#6b7280' },
]

export default function AdminProductsPage() {
  const toast = useToast()
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [form, setForm] = useState<Partial<Product>>({})
  const [modalLoading, setModalLoading] = useState(false)
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [imagePreview, setImagePreview] = useState('')
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

  useEffect(() => {
    fetchProducts()
  }, [])

  useEffect(() => {
    if (!selectedImageFile) {
      setImagePreview(form.imageUrl || '')
    }
  }, [form.imageUrl, selectedImageFile])

  useEffect(() => {
    if (!selectedImageFile) return

    const previewUrl = URL.createObjectURL(selectedImageFile)
    setImagePreview(previewUrl)
    return () => URL.revokeObjectURL(previewUrl)
  }, [selectedImageFile])

  async function fetchProducts() {
    setIsLoading(true)
    try {
      const res = await fetch('/api/admin/products', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      if (res.ok) {
        const data = await res.json()
        setProducts(data.products || [])
      }
    } catch (e) {
      // handle error
    } finally {
      setIsLoading(false)
    }
  }

  function openAddModal() {
    setSelectedImageFile(null)
    setForm({
      isActive: true,
      inStock: true,
      featured: false,
      stockQuantity: 10,
      category: 'electronics',
      subcategory: '',
      availableSizes: [],
      marketplaceName: 'aliexpress'
    })
    setImagePreview('')
    setShowAddModal(true)
  }

  function openEditModal(product: Product) {
    setSelectedImageFile(null)
    setSelectedProduct(product)
    setForm({
      ...product,
      name: product.name || '',
      category: getProductCategoryValue(product.category || 'electronics'),
      availableSizes: product.availableSizes || [],
    })
    setImagePreview(product.imageUrl)
    setShowEditModal(true)
  }

  function openDeleteModal(product: Product) {
    setSelectedProduct(product)
    setShowDeleteModal(true)
  }

  function closeModals({ resetForm = false } = {}) {
    setShowAddModal(false)
    setShowEditModal(false)
    setShowDeleteModal(false)
    setSelectedProduct(null)
    if (resetForm) setForm({})
    setImagePreview('')
    setSelectedImageFile(null)
    setModalLoading(false)
  }

  const handleModalOverlayClick = () => {
    closeModals({ resetForm: false })
  }

  const handleDeleteModalOverlayClick = () => {
    closeModals()
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault()
    if (form.category === 'clothing' && !form.availableSizes?.length) {
      toast.error('Select at least one available clothing size')
      return
    }
    if (form.originalPrice && Number(form.originalPrice) <= Number(form.price)) {
      toast.error('Original price must be greater than the selling price')
      return
    }
    setModalLoading(true)
    try {
      const productData = {
        ...form,
        price: parseFloat(String(form.price)),
        originalPrice: form.originalPrice ? parseFloat(String(form.originalPrice)) : '',
        stockQuantity: parseInt(String(form.stockQuantity)) || 0,
        inStock: (parseInt(String(form.stockQuantity)) || 0) > 0,
      }
      const formData = new FormData()
      Object.entries(productData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && !(key === 'imageUrl' && selectedImageFile)) {
          formData.append(key, String(value))
        }
      })
      if (selectedImageFile) formData.append('images', selectedImageFile)

      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: formData
      })
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to add product')
      }
      await fetchProducts()
      closeModals({ resetForm: true })
      toast.success('Product added successfully')
    } catch (error) {
      console.error('Error adding product:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to add product')
    } finally {
      setModalLoading(false)
    }
  }

  async function handleEditProduct(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedProduct) return
    if (form.category === 'clothing' && !form.availableSizes?.length) {
      toast.error('Select at least one available clothing size')
      return
    }
    if (form.originalPrice && Number(form.originalPrice) <= Number(form.price)) {
      toast.error('Original price must be greater than the selling price')
      return
    }
    setModalLoading(true)
    try {
      const productData = {
        ...form,
        price: parseFloat(String(form.price)),
        originalPrice: form.originalPrice ? parseFloat(String(form.originalPrice)) : '',
        stockQuantity: parseInt(String(form.stockQuantity)) || 0,
        inStock: (parseInt(String(form.stockQuantity)) || 0) > 0,
      }
      const formData = new FormData()
      Object.entries(productData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && !(key === 'imageUrl' && selectedImageFile)) {
          formData.append(key, String(value))
        }
      })
      if (selectedImageFile) formData.append('images', selectedImageFile)

      const res = await fetch(`/api/admin/products/${selectedProduct.id}`, {
        method: 'PUT',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: formData
      })
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to update product')
      }
      await fetchProducts()
      closeModals()
      toast.success('Product updated successfully')
    } catch (error) {
      console.error('Error updating product:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to update product')
    } finally {
      setModalLoading(false)
    }
  }

  async function handleDeleteProduct() {
    if (!selectedProduct) return
    setModalLoading(true)
    try {
      const res = await fetch(`/api/admin/products/${selectedProduct.id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      if (res.ok) {
        await fetchProducts()
        closeModals()
      }
    } catch (e) {}
    setModalLoading(false)
  }

  function handleFormChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    setForm(prev => {
      return {
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
        ...(name === 'category' ? { subcategory: '' } : {})
      }
    })
    if (name === 'imageUrl') setSelectedImageFile(null)
  }

  function toggleSize(size: string) {
    setForm(prev => {
      const currentSizes = prev.availableSizes || []
      return {
        ...prev,
        availableSizes: currentSizes.includes(size)
          ? currentSizes.filter(current => current !== size)
          : [...currentSizes, size]
      }
    })
  }

  function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file && !file.type.startsWith('image/')) {
      toast.error('Please select an image file')
      e.target.value = ''
      return
    }
    if (file) setSelectedImageFile(file)
    e.target.value = ''
  }

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.description.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = filterCategory === 'all' || getProductCategoryValue(product.category) === filterCategory
    return matchesSearch && matchesCategory
  })

  const calculateDiscount = () => {
    if (form.originalPrice && form.price) {
      const original = parseFloat(String(form.originalPrice))
      const current = parseFloat(String(form.price))
      if (original > current) {
        return Math.round(((original - current) / original) * 100)
      }
    }
    return 0
  }

  const ProductFormModal = ({ isEdit = false }: { isEdit?: boolean }) => (
    <div className="modal-overlay" onClick={handleModalOverlayClick}>
      <div className="admin-product-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{isEdit ? 'Edit Product' : 'Add New Product'}</h3>
          <button className="modal-close" onClick={handleModalOverlayClick} title="Close"><X /></button>
        </div>
        
        <form onSubmit={isEdit ? handleEditProduct : handleAddProduct} className="product-form">
          <div className="form-layout">
            {/* Left Column - Image Preview */}
            <div className="form-left">
              <div className="image-preview-section">
                <label className="form-label">Product Image</label>
                <div className="image-preview-box">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Preview" onError={() => setImagePreview('')} />
                  ) : (
                    <div className="image-placeholder">
                      <Image size={48} />
                      <span>Image Preview</span>
                    </div>
                  )}
                </div>
                <div className="form-group">
                  <input
                    id="product-image-file"
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    style={{ display: 'none' }}
                  />
                  <label htmlFor="product-image-file" className="upload-label">
                    <Upload size={20} />
                    <span>Choose an image from your device</span>
                    <small>JPG, PNG, GIF or WebP</small>
                  </label>
                  {selectedImageFile && <span className="form-hint">{selectedImageFile.name}</span>}
                  <label><LinkIcon size={14} /> Or use an image URL</label>
                  <input 
                    name="imageUrl" 
                    placeholder="https://example.com/product-image.jpg" 
                    value={form.imageUrl || ''} 
                    onChange={handleFormChange} 
                    required={!selectedImageFile}
                  />
                  <span className="form-hint">Paste a direct link, or choose an image file above</span>
                </div>
              </div>

              {/* Marketplace Source */}
              <div className="marketplace-section">
                <label className="form-label"><LinkIcon size={14} /> Marketplace Source</label>
                <div className="marketplace-grid">
                  {MARKETPLACES.map(mp => (
                    <label 
                      key={mp.value} 
                      className={`marketplace-option ${form.marketplaceName === mp.value ? 'selected' : ''} mp-${mp.value}`}
                    >
                      <input
                        type="radio"
                        name="marketplaceName"
                        value={mp.value}
                        checked={form.marketplaceName === mp.value}
                        onChange={handleFormChange}
                      />
                      <span>{mp.label}</span>
                    </label>
                  ))}
                </div>
                <div className="form-group mt-12">
                  <input 
                    name="marketplaceLink" 
                    placeholder="Marketplace product URL (optional)" 
                    value={form.marketplaceLink || ''} 
                    onChange={handleFormChange} 
                  />
                </div>
              </div>
            </div>

            {/* Right Column - Product Details */}
            <div className="form-right">
              <div className="form-group">
                <label><Package size={14} /> Product Name</label>
                <input 
                  name="name" 
                  placeholder="e.g., Premium Wireless Headphones" 
                  value={form.name || ''} 
                  onChange={handleFormChange} 
                  required 
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea 
                  name="description" 
                  placeholder="Describe the product features, specifications, and benefits..." 
                  value={form.description || ''} 
                  onChange={handleFormChange} 
                  required 
                  rows={4}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label><DollarSign size={14} /> Selling Price</label>
                  <input 
                    name="price" 
                    type="number" 
                    step="0.01"
                    min="0"
                    placeholder="29.99" 
                    value={form.price || ''} 
                    onChange={handleFormChange} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label>Original Price (Optional)</label>
                  <input 
                    name="originalPrice" 
                    type="number" 
                    step="0.01"
                    min="0"
                    placeholder="49.99" 
                    value={form.originalPrice || ''} 
                    onChange={handleFormChange} 
                  />
                </div>
              </div>

              {calculateDiscount() > 0 && (
                <div className="discount-badge">
                  🎉 {calculateDiscount()}% OFF - Customers will see this as a deal!
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label><Tag size={14} /> Category</label>
                  <select 
                    name="category" 
                    value={form.category || 'electronics'} 
                    onChange={handleFormChange} 
                    required
                    title="Select product category"
                  >
                    {PRODUCT_CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>
                        {cat.icon} {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Stock Quantity</label>
                  <input 
                    name="stockQuantity" 
                    type="number" 
                    min="0"
                    placeholder="100" 
                    value={form.stockQuantity || ''} 
                    onChange={handleFormChange} 
                    required 
                  />
                </div>
              </div>
              {PRODUCT_CATEGORIES.find(cat => cat.value === form.category)?.subcategories.length ? (
                <div className="form-group">
                  <label><Tag size={14} /> Subcategory</label>
                  <select
                    name="subcategory"
                    value={form.subcategory || ''}
                    onChange={handleFormChange}
                    required
                    title="Select product subcategory"
                  >
                    <option value="">Select a subcategory</option>
                    {PRODUCT_CATEGORIES.find(cat => cat.value === form.category)?.subcategories.map(subcategory => (
                      <option key={subcategory.value} value={subcategory.value}>{subcategory.label}</option>
                    ))}
                  </select>
                </div>
              ) : null}
              {form.category === 'clothing' && (
                <fieldset className="form-group">
                  <legend>Available Sizes</legend>
                  <div className="product-size-options">
                    {CLOTHING_SIZES.map(size => (
                      <label key={size} className="checkbox-option">
                        <input
                          type="checkbox"
                          checked={(form.availableSizes || []).includes(size)}
                          onChange={() => toggleSize(size)}
                        />
                        <span>{size}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <div className="form-checkboxes">
                <label className="checkbox-option">
                  <input 
                    name="isActive" 
                    type="checkbox" 
                    checked={form.isActive !== false} 
                    onChange={handleFormChange} 
                  />
                  <span>Active (visible on store)</span>
                </label>
                <label className="checkbox-option">
                  <input
                    name="featured"
                    type="checkbox"
                    checked={form.featured === true}
                    onChange={handleFormChange}
                  />
                  <span>Featured on homepage</span>
                </label>
              </div>

              <div className="form-actions">
                <button type="button" className="btn btn-outline" onClick={() => closeModals({ resetForm: true })}>Cancel</button>
                <button className={`btn ${isEdit ? 'btn-primary' : 'btn-success'}`} type="submit" disabled={modalLoading}>
                  {modalLoading ? 'Saving...' : (isEdit ? 'Update Product' : 'Add Product')}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )

  return (
    <div className="admin-products-page">
      <div className="admin-products-header">
        <div className="header-left">
          <h1>Product Management</h1>
          <p>Manage your marketplace products - add from AliExpress, Temu, Amazon, and more</p>
        </div>
        <div className="header-actions">
          <Link href="/" className="btn btn-outline"><Home size={16} /> Home</Link>
          <Link href="/admin/products/new" className="btn btn-success">
            <Plus size={18} /> Add Product
          </Link>
        </div>
      </div>

      <div className="products-toolbar">
        <div className="search-box">
          <Search size={18} />
          <input 
            type="text" 
            placeholder="Search products..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="filter-box">
          <Filter size={18} />
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} title="Filter by category">
            <option value="all">All Categories</option>
            {PRODUCT_CATEGORIES.map(cat => (
              <option key={cat.value} value={cat.value}>{cat.icon} {cat.label}</option>
            ))}
          </select>
        </div>
        <div className="products-count">
          {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
        </div>
      </div>

      {isLoading ? (
        <div className="products-loading">
          <div className="spinner-fancy"></div>
          <p>Loading products...</p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="no-products">
          <Package size={64} />
          <h3>No products found</h3>
          <p>Start by adding your first product from a marketplace</p>
          <button className="btn btn-success" onClick={openAddModal}>
            <Plus size={18} /> Add Your First Product
          </button>
        </div>
      ) : (
        <div className="admin-products-grid">
          {filteredProducts.map(product => (
            <div key={product.id} className="admin-product-card">
              <div className="product-image">
                <img src={product.imageUrl} alt={product.name} />
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="discount-tag">
                    -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                  </span>
                )}
                {!product.isActive && <span className="inactive-tag">Inactive</span>}
              </div>
              <div className="product-details">
                <div className="product-category">
                  {PRODUCT_CATEGORIES.find(c => c.value === getProductCategoryValue(product.category))?.icon || '📦'} {getProductCategoryLabel(product.category)}
                  {product.subcategory ? ` · ${getProductSubcategoryLabel(product.category, product.subcategory)}` : ''}
                </div>
                <h3 className="product-name">{product.name}</h3>
                <p className="product-desc">{product.description}</p>
                <div className="product-pricing">
                  <span className="current-price">${product.price.toFixed(2)}</span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="original-price">${product.originalPrice.toFixed(2)}</span>
                  )}
                </div>
                <div className="product-meta">
                  <span className={`stock-badge ${product.inStock ? 'in-stock' : 'out-stock'}`}>
                    {product.inStock ? `${product.stockQuantity} in stock` : 'Out of stock'}
                  </span>
                  {product.marketplaceName && (
                    <span className={`marketplace-badge mp-badge-${product.marketplaceName}`}>
                      {product.marketplaceName}
                    </span>
                  )}
                </div>
              </div>
              <div className="product-actions">
                <Link href={`/admin/products/${product.id}/edit`} className="btn btn-sm btn-primary">
                  <Edit size={14} /> Edit
                </Link>
                <button className="btn btn-sm btn-danger" onClick={() => openDeleteModal(product)}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="admin-footer">
        <Link href="/admin/dashboard" className="btn btn-outline">← Back to Dashboard</Link>
      </div>

      {/* Edit Product Modal */}
      {showEditModal && selectedProduct && <ProductFormModal isEdit />}

      {/* Delete Product Modal */}
      {showDeleteModal && selectedProduct && (
        <div className="modal-overlay" onClick={handleDeleteModalOverlayClick}>
          <div className="delete-modal" onClick={e => e.stopPropagation()}>
            <div className="delete-icon">
              <Trash2 size={32} />
            </div>
            <h3>Delete Product?</h3>
            <p>Are you sure you want to delete <strong>{selectedProduct.name}</strong>?</p>
            <p className="delete-warning">This action cannot be undone.</p>
            <div className="delete-actions">
              <button className="btn btn-outline" onClick={handleDeleteModalOverlayClick}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDeleteProduct} disabled={modalLoading}>
                {modalLoading ? 'Deleting...' : 'Delete Product'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
