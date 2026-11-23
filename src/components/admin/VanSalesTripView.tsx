import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Truck, Plus, CheckCircle2, AlertTriangle, Printer, Search, Calendar, DollarSign, Package, User, MapPin, X, ArrowRight, ShieldCheck, ChevronDown, Check } from 'lucide-react';
import type { Order, Product, VanTripSheet } from '../../types';
import { getCurrencySymbol } from '../../utils/currency';
import { safeGetJSON } from '../../utils/storage';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

interface VanSalesTripViewProps {
  pastOrders: Order[];
  products: Product[];
}

export const VAN_TRIPS_STORAGE_KEY = 'dms_van_trip_sheets';

export const DEFAULT_VAN_TRIPS: VanTripSheet[] = [];

export default function VanSalesTripView({ pastOrders, products }: VanSalesTripViewProps) {
  const sym = getCurrencySymbol();
  const [trips, setTrips] = useState<VanTripSheet[]>(() => {
    return safeGetJSON<VanTripSheet[]>(VAN_TRIPS_STORAGE_KEY, []);
  });

  const [isLoadingCloud, setIsLoadingCloud] = useState(false);

  // Fetch van trips strictly from Supabase cloud database on mount
  useEffect(() => {
    async function loadCloudTrips() {
      setIsLoadingCloud(true);
      try {
        const { data, error } = await supabase.from('settings').select('*').eq('key', VAN_TRIPS_STORAGE_KEY).single();
        if (!error && data?.value) {
          const parsed = typeof data.value === 'string' ? JSON.parse(data.value) : data.value;
          if (Array.isArray(parsed)) {
            setTrips(parsed);
            localStorage.setItem(VAN_TRIPS_STORAGE_KEY, JSON.stringify(parsed));
          }
        }
      } catch (err) {
        console.warn('Using local cache for van trips:', err);
      } finally {
        setIsLoadingCloud(false);
      }
    }
    loadCloudTrips();
  }, []);

  const [isCreatingTrip, setIsCreatingTrip] = useState(false);
  const [reconcilingTrip, setReconcilingTrip] = useState<VanTripSheet | null>(null);
  const [printingTrip, setPrintingTrip] = useState<VanTripSheet | null>(null);

  // New Trip Form State
  const [vanNumber, setVanNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [routeArea, setRouteArea] = useState('');
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [spotSaleItems, setSpotSaleItems] = useState<{ productId: string; quantity: number }[]>([]);

  // Reconciliation State
  const [reconcileCash, setReconcileCash] = useState<number>(0);
  const [reconcileExpenses, setReconcileExpenses] = useState<number>(0);
  const [reconcileReturnedItems, setReconcileReturnedItems] = useState<Record<string, number>>({});
  const [reconcileNotes, setReconcileNotes] = useState<string>('');

  const saveTrips = async (updated: VanTripSheet[]) => {
    setTrips(updated);
    localStorage.setItem(VAN_TRIPS_STORAGE_KEY, JSON.stringify(updated));
    try {
      await supabase.from('settings').upsert({
        key: VAN_TRIPS_STORAGE_KEY,
        value: JSON.stringify(updated),
        updated_at: new Date().toISOString()
      });
    } catch (err) {
      console.error('Failed to sync van trips to Supabase:', err);
    }
  };

  // Pending dispatched / unfulfilled orders suitable for loading
  const dispatchableOrders = useMemo(() => {
    return pastOrders.filter(o => o.status === 'Pending' || o.status === 'Acknowledged' || o.status === 'Dispatched');
  }, [pastOrders]);

  const handleCreateTrip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vanNumber.trim() || !driverName.trim()) {
      toast.error('Van number and driver name are required');
      return;
    }

    const loadedMap = new Map<string, { productId: string; productName: string; quantityLoaded: number; uom: string }>();

    // Aggregate from selected orders
    pastOrders.filter(o => selectedOrderIds.includes(String(o.receiptNumber || o.id))).forEach(o => {
      (o.items || []).forEach(item => {
        const key = item.id || item.barcode;
        if (!loadedMap.has(key)) {
          loadedMap.set(key, {
            productId: key,
            productName: item.name,
            quantityLoaded: 0,
            uom: item.uom || 'Ctn'
          });
        }
        loadedMap.get(key)!.quantityLoaded += Number(item.quantity) || 0;
      });
    });

    // Add spot sale items
    spotSaleItems.forEach(spot => {
      const prod = products.find(p => p.id === spot.productId);
      if (prod && spot.quantity > 0) {
        if (!loadedMap.has(prod.id)) {
          loadedMap.set(prod.id, {
            productId: prod.id,
            productName: prod.name,
            quantityLoaded: 0,
            uom: 'Ctn'
          });
        }
        loadedMap.get(prod.id)!.quantityLoaded += spot.quantity;
      }
    });

    const newTrip: VanTripSheet = {
      id: `trip-${Date.now()}`,
      tripNumber: `TRIP-${new Date().getFullYear()}-${String(trips.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString(),
      vanNumber: vanNumber.trim(),
      driverName: driverName.trim(),
      routeArea: routeArea.trim() || 'General Route',
      loadedItems: Array.from(loadedMap.values()),
      assignedOrders: selectedOrderIds,
      returnedItems: [],
      cashCollected: 0,
      fuelExpenses: 0,
      status: 'DISPATCHED',
      notes: `Dispatched with ${selectedOrderIds.length} orders.`,
      created_at: new Date().toISOString()
    };

    const updated = [newTrip, ...trips];
    saveTrips(updated);
    toast.success(`Trip ${newTrip.tripNumber} dispatched!`);

    // Reset
    setVanNumber('');
    setDriverName('');
    setRouteArea('');
    setSelectedOrderIds([]);
    setSpotSaleItems([]);
    setIsCreatingTrip(false);
  };

  const handleOpenReconcile = (trip: VanTripSheet) => {
    setReconcilingTrip(trip);
    // Expected cash = sum of assigned orders
    const expectedCash = pastOrders
      .filter(o => trip.assignedOrders.includes(String(o.receiptNumber || o.id)))
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    setReconcileCash(trip.cashCollected || expectedCash);
    setReconcileExpenses(trip.fuelExpenses || 0);
    setReconcileNotes(trip.notes || '');

    const initialReturns: Record<string, number> = {};
    trip.loadedItems.forEach(item => {
      const prev = trip.returnedItems.find(r => r.productId === item.productId);
      initialReturns[item.productId] = prev ? prev.quantityReturned : 0;
    });
    setReconcileReturnedItems(initialReturns);
  };

  const handleSaveReconciliation = () => {
    if (!reconcilingTrip) return;

    const returnedList = reconcilingTrip.loadedItems.map(item => ({
      productId: item.productId,
      productName: item.productName,
      quantityReturned: Number(reconcileReturnedItems[item.productId]) || 0,
      uom: item.uom
    }));

    const updated = trips.map(t => {
      if (t.id === reconcilingTrip.id) {
        return {
          ...t,
          returnedItems: returnedList,
          cashCollected: Number(reconcileCash) || 0,
          fuelExpenses: Number(reconcileExpenses) || 0,
          status: 'RECONCILED' as const,
          notes: reconcileNotes
        };
      }
      return t;
    });

    saveTrips(updated);
    toast.success(`Trip ${reconcilingTrip.tripNumber} reconciled & closed!`);
    setReconcilingTrip(null);
  };

  const activeDispatchedCount = trips.filter(t => t.status === 'DISPATCHED').length;
  const totalTripsCount = trips.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-sm max-w-full min-w-0">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            <Truck className="text-indigo-600 dark:text-indigo-400 shrink-0" size={24} />
            <span>Van & Delivery Sales Trips</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Van loading gate passes, delivery route trips, spot sales, and end-of-day stock & cash reconciliation.
          </p>
        </div>

        <button
          onClick={() => setIsCreatingTrip(true)}
          className="w-full md:w-auto justify-center px-4 py-2 text-xs font-semibold rounded bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2 shadow-sm transition-all shrink-0"
        >
          <Plus size={15} /> Create Van Trip / Gate Pass
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Vans on Route</div>
          <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
            {activeDispatchedCount} Vans Dispatched
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Currently making route deliveries</div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Recorded Trips</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            {totalTripsCount} Trips
          </div>
          <div className="text-[11px] text-slate-400 mt-1">All-time fleet deliveries</div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-4 shadow-sm">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Gate Pass Audit Status</div>
          <div className={`text-2xl font-black mt-1 flex items-center gap-1.5 ${
            totalTripsCount === 0 
              ? 'text-slate-600 dark:text-zinc-400' 
              : activeDispatchedCount === 0 
              ? 'text-emerald-600 dark:text-emerald-400' 
              : 'text-amber-600 dark:text-amber-400'
          }`}>
            <ShieldCheck size={22} /> {
              totalTripsCount === 0 
                ? 'Ready for Dispatch' 
                : activeDispatchedCount === 0 
                ? '100% Reconciled' 
                : `${trips.filter(t => t.status === 'RECONCILED').length}/${totalTripsCount} Reconciled`
            }
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {totalTripsCount === 0 ? 'No open van dispatches' : 'Stock & cash handover audit'}
          </div>
        </div>
      </div>

      {/* Trips List */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-slate-50/50 dark:bg-zinc-950/50">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Truck size={17} className="text-slate-500 shrink-0" />
            <span>Van Dispatch & Delivery Trip Records</span>
          </h3>
          <span className="text-xs text-slate-500">Includes Gate Pass details & return audits</span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-zinc-800">
          {trips.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Truck size={36} className="mx-auto mb-2 opacity-30 text-slate-400" />
              <p className="text-sm font-medium text-slate-700 dark:text-zinc-200">No Van Delivery Trips Recorded</p>
              <p className="text-xs text-slate-500 mt-1">Click &ldquo;+ Create Van Trip / Gate Pass&rdquo; to load inventory and assign orders to a delivery van.</p>
            </div>
          ) : (
            trips.map(trip => (
              <div key={trip.id} className="p-4 sm:p-5 hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                  {/* Trip Details */}
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className={`p-3 rounded-xl shrink-0 ${
                      trip.status === 'DISPATCHED'
                        ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400'
                        : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                    }`}>
                      <Truck size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span className="font-bold text-sm text-slate-900 dark:text-white">{trip.tripNumber}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          trip.status === 'DISPATCHED'
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 animate-pulse'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                        }`}>
                          {trip.status}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(trip.date).toLocaleDateString()}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-zinc-300 mt-1">
                        <span className="flex items-center gap-1 font-semibold text-slate-800 dark:text-zinc-200">
                          <Truck size={12} /> {trip.vanNumber}
                        </span>
                        <span className="flex items-center gap-1">
                          <User size={12} /> Driver: {trip.driverName}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin size={12} /> Route: {trip.routeArea}
                        </span>
                      </div>

                      {/* Loaded Breakdown */}
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {trip.loadedItems.map((item, idx) => (
                          <span key={idx} className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-medium">
                            {item.productName}: <strong>{item.quantityLoaded} {item.uom}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Financials & Status */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div className="text-left sm:text-right">
                      <div className="text-[11px] text-slate-400">Cash Reconciled</div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {sym} {trip.cashCollected.toLocaleString()}
                      </div>
                      {trip.fuelExpenses > 0 && (
                        <div className="text-[10px] text-amber-600">
                          Fuel Exp: {sym} {trip.fuelExpenses.toLocaleString()}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenReconcile(trip)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded transition-all ${
                          trip.status === 'DISPATCHED'
                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                            : 'bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200'
                        }`}
                      >
                        {trip.status === 'DISPATCHED' ? 'Reconcile Van' : 'View Settlement'}
                      </button>
                      <button
                        onClick={() => {
                          if (!trip.items || trip.items.length === 0) {
                            toast.error('Cannot print Gate Pass for a trip with no loaded items.');
                            return;
                          }
                          setPrintingTrip(trip);
                        }}
                        title="Print Gate Pass"
                        className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
                      >
                        <Printer size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Create Van Trip Modal */}
      {isCreatingTrip && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setIsCreatingTrip(false)}
        >
          <div 
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg w-full max-w-2xl shadow-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-zinc-800 gap-3">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap min-w-0 flex-1">
                <Truck className="text-blue-600 shrink-0" size={20} />
                <span>Generate Van Loading Gate Pass & Trip</span>
              </h3>
              <button onClick={() => setIsCreatingTrip(false)} className="text-slate-400 hover:text-slate-600 shrink-0 p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateTrip} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    Van / Vehicle No. *
                  </label>
                  <input
                    type="text"
                    required
                    value={vanNumber}
                    onChange={e => setVanNumber(e.target.value)}
                    placeholder="e.g. KHI-8291 (Shehzore)"
                    className="w-full text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    Driver / Salesman *
                  </label>
                  <input
                    type="text"
                    required
                    value={driverName}
                    onChange={e => setDriverName(e.target.value)}
                    placeholder="e.g. Tariq Mehmood"
                    className="w-full text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
                    Route / Beat Area *
                  </label>
                  <input
                    type="text"
                    required
                    value={routeArea}
                    onChange={e => setRouteArea(e.target.value)}
                    placeholder="e.g. Saddar & Clifton"
                    className="w-full text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 font-semibold"
                  />
                </div>
              </div>

              {/* Select Orders to Load */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                  Select Booked Orders to Load onto this Van ({dispatchableOrders.length} Available)
                </label>
                <div className="border border-slate-200 dark:border-zinc-700 rounded-xl p-3 max-h-48 overflow-y-auto space-y-2 bg-slate-50/50 dark:bg-zinc-950/40">
                  {dispatchableOrders.length === 0 ? (
                    <div className="text-xs text-slate-400 py-3 text-center">
                      No pending orders to dispatch. You can still load spot sale stock below.
                    </div>
                  ) : (
                    dispatchableOrders.map(o => {
                      const idStr = String(o.receiptNumber || o.id);
                      const isChecked = selectedOrderIds.includes(idStr);
                      return (
                        <label key={idStr} className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              if (isChecked) {
                                setSelectedOrderIds(selectedOrderIds.filter(id => id !== idStr));
                              } else {
                                setSelectedOrderIds([...selectedOrderIds, idStr]);
                              }
                            }}
                            className="rounded text-blue-600"
                          />
                          <div className="flex-1 flex justify-between">
                            <span className="font-semibold text-slate-800 dark:text-zinc-200">
                              #{o.receiptNumber || o.id} • {o.clientName || 'Walk-in'} ({o.area || 'General'})
                            </span>
                            <span className="font-bold text-blue-600">
                              {sym} {Number(o.total || 0).toLocaleString()}
                            </span>
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsCreatingTrip(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded shadow-sm transition-colors"
                >
                  Generate Gate Pass & Dispatch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reconcile Trip Modal */}
      {reconcilingTrip && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setReconcilingTrip(null)}
        >
          <div 
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg w-full max-w-2xl shadow-2xl p-4 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-zinc-800 gap-3">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap min-w-0">
                  <CheckCircle2 className="text-emerald-600 shrink-0" size={20} />
                  <span>End-of-Day Van Reconciliation ({reconcilingTrip.tripNumber})</span>
                </h3>
                <p className="text-xs text-slate-500 truncate mt-0.5">
                  {reconcilingTrip.vanNumber} • Driver: {reconcilingTrip.driverName}
                </p>
              </div>
              <button onClick={() => setReconcilingTrip(null)} className="text-slate-400 hover:text-slate-600 shrink-0 p-1">
                <X size={18} />
              </button>
            </div>

            {/* Returned Stock Entry */}
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-zinc-200 mb-2">
                1. Returned Unsold Stock Handover
              </h4>
              <div className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-zinc-950 text-slate-500 font-semibold border-b border-slate-200 dark:border-zinc-800">
                    <tr>
                      <th className="p-2.5">Item Name</th>
                      <th className="p-2.5 text-center">Loaded Qty</th>
                      <th className="p-2.5 text-right">Returned Unsold</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {reconcilingTrip.loadedItems.map(item => (
                      <tr key={item.productId}>
                        <td className="p-2.5 font-semibold text-slate-800 dark:text-zinc-200">{item.productName}</td>
                        <td className="p-2.5 text-center font-bold text-blue-600">{item.quantityLoaded} {item.uom}</td>
                        <td className="p-2.5 text-right">
                          <input
                            type="number"
                            min={0}
                            max={item.quantityLoaded}
                            value={reconcileReturnedItems[item.productId] ?? 0}
                            onChange={e => setReconcileReturnedItems({
                              ...reconcileReturnedItems,
                              [item.productId]: Number(e.target.value) || 0
                            })}
                            className="w-20 text-center font-bold px-2 py-1 rounded bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Handover */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                  2. Cash Handed Over ({sym}) *
                </label>
                <input
                  type="number"
                  value={reconcileCash}
                  onChange={e => setReconcileCash(Number(e.target.value))}
                  className="w-full text-sm font-black px-3 py-2 rounded-lg bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-emerald-600 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1">
                  Fuel / Toll Expenses Deducted ({sym})
                </label>
                <input
                  type="number"
                  value={reconcileExpenses}
                  onChange={e => setReconcileExpenses(Number(e.target.value))}
                  className="w-full text-sm font-semibold px-3 py-2 rounded-lg bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-amber-600 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-300 mb-1">
                Settlement Notes & Warehouse Inspector Sign-off
              </label>
              <input
                type="text"
                value={reconcileNotes}
                onChange={e => setReconcileNotes(e.target.value)}
                placeholder="e.g. All stock accounted for; drawer float accepted."
                className="w-full text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setReconcilingTrip(null)}
                className="px-4 py-2 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveReconciliation}
                className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm"
              >
                Complete & Sign Off Trip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gate Pass Printable Modal */}
      {printingTrip && createPortal(
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm print:p-0 print:bg-white"
          onClick={() => setPrintingTrip(null)}
        >
          <div 
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-2xl shadow-2xl overflow-hidden print:border-none print:shadow-none print:w-full print:max-w-none"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-6 py-3 border-b border-slate-200 dark:border-zinc-800 flex justify-between items-center bg-slate-50 dark:bg-zinc-800/50 print:hidden">
              <span className="text-xs font-bold text-slate-700 dark:text-zinc-200">Van Gate Pass Preview</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Printer size={14} /> Print Pass
                </button>
                <button
                  type="button"
                  onClick={() => setPrintingTrip(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-8 text-slate-900 font-sans print:p-6 bg-white">
              <div className="text-center border-b pb-4 mb-4 border-slate-200">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 uppercase">Distributor Management System</h1>
                <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mt-0.5">Van Loading Gate Pass & Delivery Trip</p>
                <p className="text-[11px] text-slate-500 mt-1">Official Gate Clearance & Dispatch Authorization</p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs mb-6 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
                <div>
                  <div className="text-slate-500 font-medium">Trip Ref / Gate Pass #:</div>
                  <div className="font-bold text-slate-900 font-mono text-sm">{printingTrip.tripNumber}</div>
                  <div className="text-slate-500 font-medium mt-2">Vehicle / Van Number:</div>
                  <div className="font-bold text-slate-900">{printingTrip.vanNumber}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-medium">Driver / Salesman:</div>
                  <div className="font-bold text-slate-900">{printingTrip.driverName}</div>
                  <div className="text-slate-500 font-medium mt-2">Route / Delivery Area:</div>
                  <div className="font-bold text-slate-900">{printingTrip.routeArea}</div>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Dispatched Inventory Load</h4>
                {printingTrip.loadedInventory.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No specific stock line items recorded for this trip.</p>
                ) : (
                  <table className="w-full text-xs border border-slate-200">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="p-2 text-left border-b border-slate-200 w-12">#</th>
                        <th className="p-2 text-left border-b border-slate-200">Item Description</th>
                        <th className="p-2 text-right border-b border-slate-200 w-28">Quantity Loaded</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {printingTrip.loadedInventory.map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-2 text-slate-400">{idx + 1}</td>
                          <td className="p-2 font-semibold text-slate-800">{item.productName}</td>
                          <td className="p-2 text-right font-bold text-slate-900">{item.loadedQty} {item.unit || 'Ctns'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {printingTrip.status === 'RECONCILED' && (
                <div className="mb-6 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs">
                  <div className="font-bold text-emerald-800 mb-1">Reconciliation Settlement</div>
                  <div className="text-slate-700">Cash Handover: <span className="font-bold">{sym} {printingTrip.cashCollected.toLocaleString()}</span></div>
                  {printingTrip.fuelExpenses > 0 && (
                    <div className="text-slate-700">Fuel & Trip Expenses: <span className="font-bold">{sym} {printingTrip.fuelExpenses.toLocaleString()}</span></div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-3 gap-6 pt-8 mt-6 border-t border-slate-200 text-center text-[11px] text-slate-600">
                <div>
                  <div className="border-t border-slate-400 pt-1 font-semibold">Loaded & Dispatched By</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Warehouse Dispatcher</div>
                </div>
                <div>
                  <div className="border-t border-slate-400 pt-1 font-semibold">Driver Acknowledgment</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{printingTrip.driverName}</div>
                </div>
                <div>
                  <div className="border-t border-slate-400 pt-1 font-semibold">Gate Security Clearance</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Security Gate Officer</div>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
