"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from '@/contexts/ToastContext';
import { CLOTHING_SIZES, PRODUCT_CATEGORIES } from '@/config/productCategories';
import { 
  Package, 
  ImageIcon, 
  DollarSign, 
  Tag, 
  Video, 
  X,
  Upload,
  Link as LinkIcon
} from "lucide-react";

interface ProductForm {
  productName: string;
  description: string;
  price: string;
  originalPrice: string;
  category: string;
  subcategory: string;
  availableSizes: string[];
  stockQuantity: string;
  isActive: boolean;
  featured: boolean;
  marketplaceName: string;
  marketplaceUrl: string;
  imageUrls: string;
  videoUrls: string;
}

interface PreviewFile {
  file: File;
  url: string;
  type: 'image' | 'video';
}

export default function AddProductPage() {
  const toast = useToast();
  const router = useRouter();
  const [modalLoading, setModalLoading] = useState(false);
  const [selectedImages, setSelectedImages] = useState<PreviewFile[]>([]);
  const [selectedVideos, setSelectedVideos] = useState<PreviewFile[]>([]);

  const [form, setForm] = useState<ProductForm>({
    productName: "",
    description: "",
    price: "",
    originalPrice: "",
    category: "electronics",
    subcategory: "",
    availableSizes: [],
    stockQuantity: "",
    isActive: true,
    featured: false,
    marketplaceName: "aliexpress",
    marketplaceUrl: "",
    imageUrls: "",
    videoUrls: ""
  });

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setForm(prev => ({ ...prev, [name]: checked }));
    } else {
      setForm(prev => ({
        ...prev,
        [name]: value,
        ...(name === 'category' ? { subcategory: '' } : {}),
      }));
    }
  };

  const toggleSize = (size: string) => {
    setForm(prev => ({
      ...prev,
      availableSizes: prev.availableSizes.includes(size)
        ? prev.availableSizes.filter(current => current !== size)
        : [...prev.availableSizes, size],
    }));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>, fileType: 'images' | 'videos') => {
    const files = e.target.files;
    if (!files) return;

    const newFiles: PreviewFile[] = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const url = URL.createObjectURL(file);
      const type = file.type.startsWith('image/') ? 'image' : 'video';
      
      if ((fileType === 'images' && type === 'image') || (fileType === 'videos' && type === 'video')) {
        newFiles.push({ file, url, type });
      }
    }

    if (fileType === 'images') {
      setSelectedImages(prev => [...prev, ...newFiles]);
    } else {
      setSelectedVideos(prev => [...prev, ...newFiles]);
    }

    // Reset input
    e.target.value = '';
  };

  const removeFile = (index: number, fileType: 'images' | 'videos') => {
    if (fileType === 'images') {
      setSelectedImages(prev => {
        URL.revokeObjectURL(prev[index].url);
        return prev.filter((_, i) => i !== index);
      });
    } else {
      setSelectedVideos(prev => {
        URL.revokeObjectURL(prev[index].url);
        return prev.filter((_, i) => i !== index);
      });
    }
  };

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    if (form.category === 'clothing' && form.availableSizes.length === 0) {
      toast.error('Select at least one available clothing size');
      return;
    }
    if (form.originalPrice && Number(form.originalPrice) <= Number(form.price)) {
      toast.error('Original price must be greater than the selling price');
      return;
    }
    setModalLoading(true);

    try {
      const formData = new FormData();
      
      // Add form fields
      formData.append('name', form.productName);
      formData.append('description', form.description);
      formData.append('price', form.price);
      if (form.originalPrice) formData.append('originalPrice', form.originalPrice);
      formData.append('category', form.category);
      formData.append('subcategory', form.subcategory);
      formData.append('availableSizes', JSON.stringify(
        form.category === 'clothing' ? form.availableSizes : []
      ));
      formData.append('stockQuantity', form.stockQuantity);
      formData.append('featured', String(form.featured));
      
      // Add URL fields
      if (form.imageUrls.trim()) {
        formData.append('imageUrls', form.imageUrls);
      }
      if (form.videoUrls.trim()) {
        formData.append('videoUrls', form.videoUrls);
      }

      // Add image files
      selectedImages.forEach(({ file }) => {
        formData.append('images', file);
      });

      // Add video files
      selectedVideos.forEach(({ file }) => {
        formData.append('videos', file);
      });

      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: formData
      });

      if (response.ok) {
        toast.success("Product added successfully!");
        router.push("/admin/products");
      } else {
        const errorData = await response.json();
        toast.error("Error: " + errorData.error);
      }
    } catch (error) {
      console.error("Error adding product:", error);
      toast.error("Failed to add product");
    } finally {
      setModalLoading(false);
    }
  }

  return (
    <div className="admin-products-page">
      <div className="admin-products-header">
        <h1>Add New Product</h1>
      </div>
      <form onSubmit={handleAddProduct} className="product-form">
        <div className="form-layout">
          <div className="form-left">
            <div className="media-upload-section">
              <h3><ImageIcon size={18} /> Product Images</h3>
              <div className="upload-area">
                <input
                  type="file"
                  id="images"
                  multiple
                  accept="image/*"
                  onChange={(e) => handleFileSelect(e, 'images')}
                  style={{ display: 'none' }}
                />
                <label htmlFor="images" className="upload-label">
                  <Upload size={24} />
                  <span>Upload Images</span>
                  <small>Supports JPEG, PNG, WebP, GIF</small>
                </label>
              </div>
              
              <div className="form-group">
                <label><LinkIcon size={14} /> Or add image URLs (one per line)</label>
                <textarea
                  name="imageUrls"
                  placeholder="https://example.com/image1.jpg&#10;https://example.com/image2.jpg"
                  rows={3}
                  onChange={handleFormChange}
                />
              </div>
              
              {selectedImages.length > 0 && (
                <div className="preview-grid">
                  {selectedImages.map((file, index) => (
                    <div key={index} className="preview-item">
                      <img src={file.url} alt={`Preview ${index + 1}`} />
                      <button
                        type="button"
                        className="remove-file"
                        onClick={() => removeFile(index, 'images')}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="media-upload-section">
              <h3><Video size={18} /> Product Videos</h3>
              <div className="upload-area">
                <input
                  type="file"
                  id="videos"
                  multiple
                  accept="video/*"
                  onChange={(e) => handleFileSelect(e, 'videos')}
                  style={{ display: 'none' }}
                />
                <label htmlFor="videos" className="upload-label">
                  <Upload size={24} />
                  <span>Upload Videos</span>
                  <small>Supports MP4, WebM, OGG, AVI, MOV</small>
                </label>
              </div>
              
              <div className="form-group">
                <label><LinkIcon size={14} /> Or add video URLs (one per line)</label>
                <textarea
                  name="videoUrls"
                  placeholder="https://example.com/video1.mp4&#10;https://example.com/video2.mp4"
                  rows={3}
                  onChange={handleFormChange}
                />
              </div>
              
              {selectedVideos.length > 0 && (
                <div className="preview-grid">
                  {selectedVideos.map((file, index) => (
                    <div key={index} className="preview-item">
                      <video src={file.url} controls />
                      <button
                        type="button"
                        className="remove-file"
                        onClick={() => removeFile(index, 'videos')}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="marketplace-section">
              <label className="form-label"><LinkIcon size={14} /> Marketplace Source</label>
              <div className="marketplace-grid">
                {["aliexpress", "temu", "amazon", "ebay", "walmart", "other"].map((mp) => (
                  <label key={mp} className={`marketplace-option mp-${mp} ${form.marketplaceName === mp ? "selected" : ""}`}>
                    <input
                      type="radio"
                      name="marketplaceName"
                      value={mp}
                      checked={form.marketplaceName === mp}
                      onChange={handleFormChange}
                    />
                    {mp.charAt(0).toUpperCase() + mp.slice(1)}
                  </label>
                ))}
              </div>
              <div className="form-group">
                <label>Marketplace product URL (optional)</label>
                <input
                  name="marketplaceUrl"
                  placeholder="https://aliexpress.com/item/123"
                  value={form.marketplaceUrl}
                  onChange={handleFormChange}
                />
              </div>
            </div>
          </div>
          <div className="form-right">
            <div className="form-group">
              <label>Product Name</label>
              <input
                name="productName"
                placeholder="e.g., Premium Wireless Headphones"
                value={form.productName}
                onChange={handleFormChange}
                required
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                name="description"
                placeholder="Describe the product features, specifications, and benefits..."
                value={form.description}
                onChange={handleFormChange}
                required
              />
            </div>
            <div className="form-group">
              <label><DollarSign size={14} /> Selling Price</label>
              <input
                name="price"
                type="number"
                step="0.01"
                min="0"
                placeholder="29.99"
                value={form.price}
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
                value={form.originalPrice}
                onChange={handleFormChange}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label><Tag size={14} /> Category</label>
                <select
                  name="category"
                  value={form.category}
                  onChange={handleFormChange}
                  required
                  title="Select product category"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.icon} {cat.label}
                    </option>
                  ))}
                </select>
              </div>
              {PRODUCT_CATEGORIES.find(cat => cat.value === form.category)?.subcategories.length ? (
                <div className="form-group">
                  <label><Tag size={14} /> Subcategory</label>
                  <select
                    name="subcategory"
                    value={form.subcategory}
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
                          checked={form.availableSizes.includes(size)}
                          onChange={() => toggleSize(size)}
                        />
                        <span>{size}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <div className="form-group">
                <label>Stock Quantity</label>
                <input
                  name="stockQuantity"
                  type="number"
                  min="0"
                  placeholder="100"
                  value={form.stockQuantity}
                  onChange={handleFormChange}
                  required
                />
              </div>
            </div>
            <div className="form-checkboxes">
              <label className="checkbox-option">
                <input
                  name="isActive"
                  type="checkbox"
                  checked={form.isActive}
                  onChange={handleFormChange}
                />
                <span>Active (visible on store)</span>
              </label>
              <label className="checkbox-option">
                <input
                  name="featured"
                  type="checkbox"
                  checked={form.featured}
                  onChange={handleFormChange}
                />
                <span>Featured on homepage</span>
              </label>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => router.push("/admin/products")}>Cancel</button>
              <button className="btn btn-success" type="submit" disabled={modalLoading}>
                {modalLoading ? "Saving..." : "Add Product"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
