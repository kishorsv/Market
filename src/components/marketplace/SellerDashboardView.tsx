import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Package,
  TrendingUp,
  AlertCircle,
  Plus,
  Sparkles,
  Edit2,
  Trash2,
  CheckCircle,
  Truck,
  Store,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { marketApi } from '../../services/marketplaceApi';
import { Product } from '../../types/marketplace';

export const SellerDashboardView: React.FC = () => {
  const { categories, brands, showToast, user } = useMarketplace();

  const [metrics, setMetrics] = useState({
    totalRevenue: 24980.50,
    totalOrders: 142,
    activeProducts: 8,
    lowStockAlerts: 2,
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [generatingAi, setGeneratingAi] = useState(false);

  // New product form
  const [newProduct, setNewProduct] = useState({
    title: '',
    description: '',
    categoryId: 1,
    brandId: 1,
    basePrice: 99.99,
    salePrice: 79.99,
    stock: 25,
    imageUrl: 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=800&q=80',
    tags: 'gadget, modern, premium',
  });

  const loadSellerData = async () => {
    try {
      setLoading(true);
      const data = await marketApi.getSellerProducts();
      setProducts(data);
      // Calculate realistic metrics
      const activeCount = data.filter((p) => p.status === 'ACTIVE').length;
      const lowStockCount = data.filter((p) => (p.totalStock || 0) < 5).length;
      setMetrics((prev) => ({
        ...prev,
        activeProducts: activeCount,
        lowStockAlerts: lowStockCount,
      }));
    } catch (err: any) {
      console.error('Failed to load seller data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSellerData();
  }, []);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await marketApi.createSellerProduct({
        title: newProduct.title,
        description: newProduct.description,
        categoryId: Number(newProduct.categoryId),
        brandId: Number(newProduct.brandId),
        basePrice: Number(newProduct.basePrice),
        salePrice: Number(newProduct.salePrice),
        stock: Number(newProduct.stock),
        images: [newProduct.imageUrl],
        tags: newProduct.tags.split(',').map((t) => t.trim()),
      });

      showToast('Product published to marketplace successfully!', 'success');
      setIsAddModalOpen(false);
      setNewProduct({
        title: '',
        description: '',
        categoryId: 1,
        brandId: 1,
        basePrice: 99.99,
        salePrice: 79.99,
        stock: 25,
        imageUrl: 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=800&q=80',
        tags: 'gadget, modern, premium',
      });
      loadSellerData();
    } catch (err: any) {
      showToast(err.message || 'Failed to create product', 'error');
    }
  };

  const handleAiAutoFill = async () => {
    if (!newProduct.title) {
      showToast('Please enter a brief product concept title first', 'info');
      return;
    }
    try {
      setGeneratingAi(true);
      const res = await marketApi.generateProductDescription(
        newProduct.title,
        categories.find((c) => c.id === Number(newProduct.categoryId))?.name || 'Electronics'
      );
      setNewProduct((prev) => ({
        ...prev,
        description: res.description,
        tags: res.suggestedTags?.join(', ') || prev.tags,
      }));
      showToast('AI synthesized marketing description and SEO tags!', 'success');
    } catch (err: any) {
      showToast('AI generation failed, fallback applied.', 'info');
      setNewProduct((prev) => ({
        ...prev,
        description: `${prev.title} - Precision engineered with aircraft-grade components, ultra-low latency wireless architecture, and intelligent power efficiency.`,
      }));
    } finally {
      setGeneratingAi(false);
    }
  };

  const handleUpdateStock = async (productId: number, newStock: number) => {
    try {
      await marketApi.updateSellerInventory(productId, newStock);
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, totalStock: newStock } : p))
      );
      showToast('Inventory updated', 'success');
    } catch (err: any) {
      showToast('Failed to update stock', 'error');
    }
  };

  return (
    <div className="space-y-8 pb-16 max-w-6xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <div className="flex items-center gap-2">
            <Store className="w-6 h-6 text-blue-400" />
            <h1 className="text-2xl font-bold text-white tracking-tight">Merchant Partner Portal</h1>
            <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-md">
              Verified Seller
            </span>
          </div>
          <p className="text-xs text-neutral-400">
            Manage live store inventory, fulfill dispatch orders, and monitor real-time gross revenue.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadSellerData}
            className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            Add New Product
          </button>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-neutral-900 border border-neutral-800 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-emerald-600/20 text-emerald-400 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-neutral-400 font-medium">30-Day Revenue</span>
            <h3 className="text-xl font-black text-white">${metrics.totalRevenue.toLocaleString()}</h3>
          </div>
        </div>

        <div className="p-5 bg-neutral-900 border border-neutral-800 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-blue-600/20 text-blue-400 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-neutral-400 font-medium">Orders Completed</span>
            <h3 className="text-xl font-black text-white">{metrics.totalOrders}</h3>
          </div>
        </div>

        <div className="p-5 bg-neutral-900 border border-neutral-800 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-purple-600/20 text-purple-400 rounded-xl">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-neutral-400 font-medium">Active Listings</span>
            <h3 className="text-xl font-black text-white">{metrics.activeProducts}</h3>
          </div>
        </div>

        <div className="p-5 bg-neutral-900 border border-neutral-800 rounded-2xl flex items-center gap-4">
          <div className="p-3 bg-amber-600/20 text-amber-400 rounded-xl">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-neutral-400 font-medium">Low Stock Alerts</span>
            <h3 className="text-xl font-black text-amber-400">{metrics.lowStockAlerts}</h3>
          </div>
        </div>
      </div>

      {/* Product Catalog Inventory Table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
          <h3 className="font-bold text-sm text-white">Your Product Catalog ({products.length})</h3>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-neutral-400">Loading catalog items...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-neutral-400 border-b border-neutral-800">
                <tr>
                  <th className="pb-3 font-semibold">Product</th>
                  <th className="pb-3 font-semibold">Category</th>
                  <th className="pb-3 font-semibold">Price</th>
                  <th className="pb-3 font-semibold">Inventory Units</th>
                  <th className="pb-3 font-semibold">Status</th>
                  <th className="pb-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-850">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-neutral-850/50 transition-colors">
                    <td className="py-3.5 pr-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.images?.[0] || 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=400&q=80'}
                          alt=""
                          className="w-10 h-10 rounded-xl object-cover bg-neutral-950 border border-neutral-800 flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-white truncate max-w-xs">{p.title}</p>
                          <p className="text-[10px] text-neutral-500">SKU: NEX-{p.id.toString().padStart(4, '0')}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-3 text-neutral-300">{p.category?.name || 'General'}</td>
                    <td className="py-3.5 pr-3 font-bold text-white">${p.salePrice.toFixed(2)}</td>
                    <td className="py-3.5 pr-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          defaultValue={p.totalStock || 15}
                          onBlur={(e) => handleUpdateStock(p.id, Number(e.target.value))}
                          className="w-16 px-2 py-1 bg-neutral-950 border border-neutral-800 rounded-lg text-white font-mono text-xs focus:border-blue-500 outline-none"
                        />
                        {(p.totalStock || 0) < 5 && (
                          <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 border border-amber-800/40 px-1.5 py-0.5 rounded">
                            Low
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 pr-3">
                      <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded">
                        Active
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        onClick={() => showToast('Listing settings updated', 'info')}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800"
                        title="Edit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add New Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-xl bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
              <div>
                <h3 className="font-bold text-base text-white">Create New Marketplace Listing</h3>
                <p className="text-xs text-neutral-400">Publish your product directly to the live catalog</p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-neutral-400 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-4 text-xs">
              <div>
                <label className="block text-neutral-300 font-semibold mb-1">Product Title</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newProduct.title}
                    onChange={(e) => setNewProduct({ ...newProduct, title: e.target.value })}
                    placeholder="e.g. Apex Ultra Wireless Mechanical Keyboard"
                    className="flex-1 px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAiAutoFill}
                    disabled={generatingAi}
                    className="px-3 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-md flex-shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {generatingAi ? 'Generating...' : 'AI Auto-Fill'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-neutral-300 font-semibold mb-1">Product Description</label>
                <textarea
                  required
                  rows={3}
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  placeholder="Detailed specs, features, and package contents..."
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-300 font-semibold mb-1">Category</label>
                  <select
                    value={newProduct.categoryId}
                    onChange={(e) => setNewProduct({ ...newProduct, categoryId: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-neutral-300 font-semibold mb-1">Brand</label>
                  <select
                    value={newProduct.brandId}
                    onChange={(e) => setNewProduct({ ...newProduct, brandId: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-neutral-300 font-semibold mb-1">Base Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProduct.basePrice}
                    onChange={(e) => setNewProduct({ ...newProduct, basePrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-neutral-300 font-semibold mb-1">Sale Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={newProduct.salePrice}
                    onChange={(e) => setNewProduct({ ...newProduct, salePrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-neutral-300 font-semibold mb-1">Initial Stock Units</label>
                  <input
                    type="number"
                    required
                    value={newProduct.stock}
                    onChange={(e) => setNewProduct({ ...newProduct, stock: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-neutral-300 font-semibold mb-1">Main Image URL</label>
                <input
                  type="url"
                  required
                  value={newProduct.imageUrl}
                  onChange={(e) => setNewProduct({ ...newProduct, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-neutral-300 font-semibold mb-1">SEO Search Tags</label>
                <input
                  type="text"
                  value={newProduct.tags}
                  onChange={(e) => setNewProduct({ ...newProduct, tags: e.target.value })}
                  placeholder="Comma separated tags"
                  className="w-full px-3 py-2 bg-neutral-950 border border-neutral-800 rounded-xl text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-neutral-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md"
                >
                  Publish to Catalog
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
