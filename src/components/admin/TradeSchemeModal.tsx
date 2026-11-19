import React, { useState, useEffect } from 'react';
import { Tag, Plus, Trash2, CheckCircle2, XCircle, Sparkles, X, Gift, Percent, DollarSign, Calendar } from 'lucide-react';
import type { Product, TradeScheme } from '../../types';
import { getTradeSchemes, saveTradeSchemesToCloud, fetchTradeSchemesFromCloud } from '../../utils/schemeEngine';
import toast from 'react-hot-toast';

interface TradeSchemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
}

export default function TradeSchemeModal({ isOpen, onClose, products }: TradeSchemeModalProps) {
  const [schemes, setSchemes] = useState<TradeScheme[]>([]);
  const [isAdding, setIsAdding] = useState(false);

  // New Scheme Form State
  const [name, setName] = useState('');
  const [type, setType] = useState<TradeScheme['type']>('BUY_X_GET_Y_FREE');
  const [productId, setProductId] = useState('all-products');
  const [buyQuantity, setBuyQuantity] = useState(12);
  const [freeQuantity, setFreeQuantity] = useState(1);
  const [discountPercent, setDiscountPercent] = useState(5);
  const [discountAmount, setDiscountAmount] = useState(50);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSchemes(getTradeSchemes());
      fetchTradeSchemesFromCloud().then(cloudSchemes => {
        setSchemes(cloudSchemes);
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleActive = async (id: string) => {
    const updated = schemes.map(s => s.id === id ? { ...s, isActive: !s.isActive } : s);
    setSchemes(updated);
    await saveTradeSchemesToCloud(updated);
    toast.success('Scheme status updated in cloud database');
  };

  const handleDelete = async (id: string) => {
    const updated = schemes.filter(s => s.id !== id);
    setSchemes(updated);
    await saveTradeSchemesToCloud(updated);
    toast.success('Scheme removed from cloud database');
  };

  const handleAddScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter scheme name');
      return;
    }

    const targetProduct = products.find(p => p.id === productId || p.barcode === productId);
    const productName = productId === 'all-products' ? 'All Products' : targetProduct?.name || 'Selected Item';

    const newScheme: TradeScheme = {
      id: `scheme-${Date.now()}`,
      name: name.trim(),
      type,
      productId,
      productName,
      buyQuantity: Number(buyQuantity) || 1,
      freeQuantity: type === 'BUY_X_GET_Y_FREE' ? Number(freeQuantity) || 1 : undefined,
      freeProductId: type === 'BUY_X_GET_Y_FREE' ? productId : undefined,
      freeProductName: type === 'BUY_X_GET_Y_FREE' ? productName : undefined,
      discountPercent: type === 'VOLUME_SLAB' ? Number(discountPercent) || 0 : undefined,
      discountAmount: type === 'TRADE_DISCOUNT' ? Number(discountAmount) || 0 : undefined,
      minQuantity: type === 'VOLUME_SLAB' ? Number(buyQuantity) || 1 : undefined,
      isActive: true,
      notes: notes.trim(),
      created_at: new Date().toISOString()
    };

    const updated = [newScheme, ...schemes];
    setSchemes(updated);
    await saveTradeSchemesToCloud(updated);
    toast.success(`Scheme "${newScheme.name}" saved to database!`);

    // Reset Form
    setName('');
    setType('BUY_X_GET_Y_FREE');
    setProductId('all-products');
    setBuyQuantity(12);
    setFreeQuantity(1);
    setDiscountPercent(5);
    setNotes('');
    setIsAdding(false);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-950/50 gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-sm shrink-0">
              <Gift size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap min-w-0">
                <span>Trade Schemes & Deals</span>
                <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 shrink-0">
                  Wholesale Engine
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                Buy X Get Y Free, Volume Slabs, & Trade Discounts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-lg transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Action Bar */}
        <div className="px-6 py-3 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50 dark:bg-zinc-900">
          <div className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
            Active Schemes: <span className="text-indigo-600 dark:text-indigo-400">{schemes.filter(s => s.isActive).length}</span> of {schemes.length}
          </div>
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="px-3.5 py-1.5 text-xs font-semibold rounded bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Plus size={14} />
            {isAdding ? 'Close Form' : 'Create New Scheme'}
          </button>
        </div>

        {/* Content Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Add Scheme Form */}
          {isAdding && (
            <form onSubmit={handleAddScheme} className="bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/50 rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-indigo-100 dark:border-indigo-900/40">
                <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                  <Sparkles size={14} /> New Promotional Trade Offer
                </span>
                <span className="text-[11px] text-slate-500">Auto-applies at checkout</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">Scheme Title *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. Baker Biscuits 12+1 Free Promo"
                    className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">Scheme Model *</label>
                  <select
                    value={type}
                    onChange={e => setType(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                  >
                    <option value="BUY_X_GET_Y_FREE">🎁 Buy X Get Y Free (e.g. 12+1 Bonus)</option>
                    <option value="VOLUME_SLAB">📊 Volume Slab Discount (% Off)</option>
                    <option value="TRADE_DISCOUNT">🏷️ Trade Discount (Flat Rs. Off per Unit)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">Applicable Product</label>
                  <select
                    value={productId}
                    onChange={e => setProductId(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                  >
                    <option value="all-products">🌟 All Products (Universal Scheme)</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku || p.barcode})
                      </option>
                    ))}
                  </select>
                </div>

                {type === 'BUY_X_GET_Y_FREE' ? (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">Buy Quantity (Cartons/Units)</label>
                      <input
                        type="number"
                        min={1}
                        value={buyQuantity}
                        onChange={e => setBuyQuantity(Number(e.target.value))}
                        className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">Free Quantity Bonus</label>
                      <input
                        type="number"
                        min={1}
                        value={freeQuantity}
                        onChange={e => setFreeQuantity(Number(e.target.value))}
                        className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                ) : type === 'VOLUME_SLAB' ? (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">Minimum Volume Threshold</label>
                      <input
                        type="number"
                        min={1}
                        value={buyQuantity}
                        onChange={e => setBuyQuantity(Number(e.target.value))}
                        className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">Discount Percentage (%)</label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={discountPercent}
                        onChange={e => setDiscountPercent(Number(e.target.value))}
                        className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">Flat Discount / Unit (Rs.)</label>
                      <input
                        type="number"
                        min={1}
                        value={discountAmount}
                        onChange={e => setDiscountAmount(Number(e.target.value))}
                        className="w-full text-xs px-3 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold rounded bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
                >
                  Save & Activate Scheme
                </button>
              </div>
            </form>
          )}

          {/* Existing Schemes List */}
          {schemes.length === 0 ? (
            <div className="text-center py-12 text-slate-400 dark:text-zinc-500">
              <Gift size={36} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm font-medium">No Trade Schemes Created Yet</p>
              <p className="text-xs">Create your first wholesale promotion like 12+1 Free or Volume Slab discount.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {schemes.map(scheme => (
                <div
                  key={scheme.id}
                  className={`p-4 rounded-xl border transition-all ${
                    scheme.isActive
                      ? 'bg-white dark:bg-zinc-800/80 border-slate-200 dark:border-zinc-700 shadow-sm'
                      : 'bg-slate-50 dark:bg-zinc-900/50 border-slate-200/50 dark:border-zinc-800/50 opacity-60'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className={`p-2.5 rounded-xl shrink-0 ${
                        scheme.type === 'BUY_X_GET_Y_FREE'
                          ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400'
                          : scheme.type === 'VOLUME_SLAB'
                          ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400'
                          : 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400'
                      }`}>
                        {scheme.type === 'BUY_X_GET_Y_FREE' ? <Gift size={18} /> : scheme.type === 'VOLUME_SLAB' ? <Percent size={18} /> : <DollarSign size={18} />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white break-words">{scheme.name}</h4>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            scheme.isActive
                              ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-zinc-700 text-slate-600 dark:text-zinc-300'
                          }`}>
                            {scheme.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-zinc-300 mt-1 break-words">
                          {scheme.type === 'BUY_X_GET_Y_FREE' && (
                            <span>Buy <strong className="text-blue-600 dark:text-blue-400">{scheme.buyQuantity}</strong> Units/Ctns &rarr; Get <strong className="text-emerald-600 dark:text-emerald-400">{scheme.freeQuantity}</strong> FREE</span>
                          )}
                          {scheme.type === 'VOLUME_SLAB' && (
                            <span>Orders &ge; <strong className="text-blue-600 dark:text-blue-400">{scheme.minQuantity || scheme.buyQuantity}</strong> Units &rarr; <strong className="text-emerald-600 dark:text-emerald-400">{scheme.discountPercent}% OFF</strong></span>
                          )}
                          {scheme.type === 'TRADE_DISCOUNT' && (
                            <span>Trade Discount: <strong className="text-emerald-600 dark:text-emerald-400">Rs. {scheme.discountAmount} off</strong> per unit</span>
                          )}
                          {' • '}Target: <span className="font-semibold">{scheme.productName || 'All Items'}</span>
                        </p>

                        {scheme.notes && (
                          <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1 italic break-words">
                            "{scheme.notes}"
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                      <button
                        onClick={() => handleToggleActive(scheme.id)}
                        className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors ${
                          scheme.isActive
                            ? 'bg-slate-100 hover:bg-slate-200 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-slate-700 dark:text-zinc-200'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {scheme.isActive ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        onClick={() => handleDelete(scheme.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                        title="Delete Scheme"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 flex justify-between items-center text-xs text-slate-500 dark:text-zinc-400">
          <span>Active schemes are evaluated automatically in Cart and printed on invoice</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 font-semibold text-slate-700 dark:text-zinc-200 bg-slate-200 dark:bg-zinc-800 hover:bg-slate-300 dark:hover:bg-zinc-700 rounded-lg transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
