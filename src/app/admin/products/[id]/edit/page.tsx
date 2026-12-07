"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Upload, Image, Link as LinkIcon, Tag, DollarSign } from "lucide-react";
import { API_URL } from "@/config/api";
import { useToast } from "@/contexts/ToastContext";
import { CLOTHING_SIZES, getProductCategoryValue, PRODUCT_CATEGORIES } from "@/config/productCategories";

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const toast = useToast();
  const [form, setForm] = useState({
    imageUrl: "",
    marketplaceUrl: "",
    name: "",
    description: "",
    price: "",
    originalPrice: "",
    category: "electronics",
    subcategory: "",
    availableSizes: [] as string[],
    stockQuantity: "",
    isActive: true,
    featured: false,
    marketplaceName: "aliexpress",
  });
  const [imagePreview, setImagePreview] = useState("");
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    if (!selectedImageFile) return;

    const previewUrl = URL.createObjectURL(selectedImageFile);
    setImagePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImageFile]);

  useEffect(() => {
    async function fetchProduct() {
      if (!params.id) return;
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const res = await fetch(`${API_URL}/api/admin/products/${params.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setForm({
          ...data.product,
          imageUrl: data.product.image || data.product.imageUrl || "",
          category: getProductCategoryValue(data.product.category || "electronics"),
          stockQuantity: data.product.stockQuantity?.toString() || data.product.stock?.toString() || "",
          availableSizes: Array.isArray(data.product.availableSizes) ? data.product.availableSizes : [],
        });
        setImagePreview(data.product.image || data.product.imageUrl || "");
      }
    }
    fetchProduct();
  }, [params.id]);

  function handleFormChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
      ...(name === "category" ? { subcategory: "" } : {}),
    }));
    if (name === "imageUrl") setSelectedImageFile(null);
  }

  function toggleSize(size: string) {
    setForm(prev => ({
      ...prev,
      availableSizes: prev.availableSizes.includes(size)
        ? prev.availableSizes.filter(current => current !== size)
        : [...prev.availableSizes, size],
    }));
  }

  function handleImageFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file && !file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      e.target.value = "";
      return;
    }
    if (file) setSelectedImageFile(file);
    e.target.value = "";
  }

  async function handleEditProduct(e: React.FormEvent) {
    e.preventDefault();
    if (form.category === "clothing" && form.availableSizes.length === 0) {
      toast.error("Select at least one available clothing size");
      return;
    }
    if (form.originalPrice && Number(form.originalPrice) <= Number(form.price)) {
      toast.error("Original price must be greater than the selling price");
      return;
    }
    setModalLoading(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const productData = {
        ...form,
        price: parseFloat(String(form.price)),
        originalPrice: form.originalPrice ? parseFloat(String(form.originalPrice)) : "",
        stockQuantity: parseInt(String(form.stockQuantity)) || 0,
        inStock: (parseInt(String(form.stockQuantity)) || 0) > 0,
      };
      const formData = new FormData();
      Object.entries(productData).forEach(([key, value]) => {
        if (value !== undefined && value !== null && !(key === "imageUrl" && selectedImageFile)) {
          formData.append(key, String(value));
        }
      });
      if (selectedImageFile) formData.append("images", selectedImageFile);

      const res = await fetch(`${API_URL}/api/admin/products/${params.id}`, {
        method: "PUT",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: formData,
      });
      if (res.ok) {
        toast.success("Product updated successfully");
        router.push("/admin/products");
      } else {
        const errorData = await res.json();
        toast.error(errorData.error || "Failed to update product");
      }
    } catch (error) {
      console.error("Error updating product:", error);
      toast.error(error instanceof Error ? error.message : "Failed to update product");
    } finally {
      setModalLoading(false);
    }
  }

  return (
    <div className="admin-products-page">
      <div className="admin-products-header">
        <h1>Edit Product</h1>
      </div>
      <form onSubmit={handleEditProduct} className="product-form">
        <div className="form-layout">
          <div className="form-left">
            <div className="image-preview-section">
              <label className="form-label">Product Image</label>
              <div className="image-preview-box">
                {imagePreview ? (
                  <img src={imagePreview} alt="Preview" onError={() => setImagePreview("")} />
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
                  style={{ display: "none" }}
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
                  value={form.imageUrl}
                  onChange={handleFormChange}
                  required={!selectedImageFile}
                />
                <span className="form-hint">Paste a direct link, or choose an image file above</span>
              </div>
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
                name="name"
                placeholder="e.g., Premium Wireless Headphones"
                value={form.name}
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
            {form.category === "clothing" && (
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
              <button className="btn btn-primary" type="submit" disabled={modalLoading}>
                {modalLoading ? "Saving..." : "Update Product"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
