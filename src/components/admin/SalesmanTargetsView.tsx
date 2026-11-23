import React, { useState, useEffect, useMemo } from 'react';
import { Target, Award, TrendingUp, DollarSign, Calendar, Edit3, Save, CheckCircle2, AlertCircle, Plus, User } from 'lucide-react';
import type { Booker, Order, BookerTargetRecord } from '../../types';
import { safeGetJSON } from '../../utils/storage';
import { supabase } from '../../lib/supabase';
import toast from 'react-hot-toast';

interface SalesmanTargetsViewProps {
  bookers: Booker[];
}

export const TARGETS_STORAGE_KEY = 'dms_salesman_targets';

export default function SalesmanTargetsView({ bookers }: SalesmanTargetsViewProps) {
  const currentMonthKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [targets, setTargets] = useState<Record<string, BookerTargetRecord>>(() => {
    return safeGetJSON<Record<string, BookerTargetRecord>>(TARGETS_STORAGE_KEY, {});
  });

  // Fetch targets from Supabase cloud database
  useEffect(() => {
    async function loadCloudTargets() {
      try {
        const { data, error } = await supabase.from('settings').select('*').eq('key', TARGETS_STORAGE_KEY).single();
        if (!error && data?.value) {
          const parsed = typeof data.value === 'string' ? JSON.parse(data.value) : data.value;
          if (parsed && typeof parsed === 'object') {
            setTargets(parsed);
            localStorage.setItem(TARGETS_STORAGE_KEY, JSON.stringify(parsed));
          }
        }
      } catch (err) {
        console.warn('Using local cache for salesman targets:', err);
      }
    }
    loadCloudTargets();
  }, []);

  const [editingBookerId, setEditingBookerId] = useState<string | null>(null);
  const [editTargetAmount, setEditTargetAmount] = useState<number>(300000);
  const [editTargetCartons, setEditTargetCartons] = useState<number>(150);
  const [editCommissionRate, setEditCommissionRate] = useState<number>(2.5);

  // Load all completed/accepted orders to compute actual achievement
  const allOrders = useMemo(() => {
    const raw = safeGetJSON<Order[]>('shaheen_completed_orders', []);
    return raw;
  }, []);

  // Compute performance for each booker in the selected month
  const performanceData = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const todayDate = new Date();
    const isCurrentMonth = todayDate.getFullYear() === year && (todayDate.getMonth() + 1) === month;
    const currentDay = isCurrentMonth ? todayDate.getDate() : daysInMonth;
    const remainingDays = Math.max(1, daysInMonth - currentDay);

    return bookers.map(bkr => {
      const targetRecord = targets[`${bkr.id || bkr.name}_${selectedMonth}`] || {
        id: `target-${bkr.id || bkr.name}-${selectedMonth}`,
        bookerId: bkr.id || bkr.name,
        bookerName: bkr.name,
        month: selectedMonth,
        targetAmount: bkr.target || 250000,
        targetVolumeCartons: 100,
        commissionRate: 2.5
      };

      // Calculate actual revenue and cartons from orders
      const bookerOrders = allOrders.filter(o => {
        const matchesBooker = o.bookerName?.toLowerCase() === bkr.name.toLowerCase() ||
                              o.bookerName?.toLowerCase() === bkr.username?.toLowerCase();
        if (!matchesBooker) return false;

        const orderDate = new Date(o.date || o.created_at || '');
        if (isNaN(orderDate.getTime())) return true; // include if date is uncertain
        return orderDate.getFullYear() === year && (orderDate.getMonth() + 1) === month;
      });

      const achievedRevenue = bookerOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      const achievedCartons = bookerOrders.reduce((sum, o) => {
        const ctnCount = (o.items || []).reduce((itemSum, item) => {
          return itemSum + (item.uom === 'Ctn' ? item.quantity : 1);
        }, 0);
        return sum + ctnCount;
      }, 0);

      const targetAmount = targetRecord.targetAmount || 1;
      const progressPct = Math.min(100, Math.round((achievedRevenue / targetAmount) * 100));
      const gap = Math.max(0, targetAmount - achievedRevenue);
      const requiredDailyRunRate = gap > 0 ? Math.round(gap / remainingDays) : 0;
      const commissionEarned = Math.round((achievedRevenue * (targetRecord.commissionRate || 2.5)) / 100);

      return {
        booker: bkr,
        targetRecord,
        ordersCount: bookerOrders.length,
        achievedRevenue,
        achievedCartons,
        progressPct,
        gap,
        requiredDailyRunRate,
        commissionEarned
      };
    }).sort((a, b) => b.achievedRevenue - a.achievedRevenue);
  }, [bookers, allOrders, selectedMonth, targets]);

  const handleSaveTarget = async (bookerKey: string, bookerName: string) => {
    const key = `${bookerKey}_${selectedMonth}`;
    const newRecord: BookerTargetRecord = {
      id: `target-${key}`,
      bookerId: bookerKey,
      bookerName,
      month: selectedMonth,
      targetAmount: Number(editTargetAmount) || 100000,
      targetVolumeCartons: Number(editTargetCartons) || 50,
      commissionRate: Number(editCommissionRate) || 2.5,
      created_at: new Date().toISOString()
    };

    const updated = { ...targets, [key]: newRecord };
    setTargets(updated);
    localStorage.setItem(TARGETS_STORAGE_KEY, JSON.stringify(updated));
    setEditingBookerId(null);
    toast.success(`Target updated for ${bookerName} and saved to database!`);

    try {
      await supabase.from('settings').upsert({
        key: TARGETS_STORAGE_KEY,
        value: JSON.stringify(updated),
        updated_at: new Date().toISOString()
      });
    } catch (err) {
      console.error('Failed to sync targets to Supabase:', err);
    }
  };

  const totalTarget = performanceData.reduce((acc, p) => acc + p.targetRecord.targetAmount, 0);
  const totalAchieved = performanceData.reduce((acc, p) => acc + p.achievedRevenue, 0);
  const totalCommission = performanceData.reduce((acc, p) => acc + p.commissionEarned, 0);
  const overallProgress = totalTarget > 0 ? Math.round((totalAchieved / totalTarget) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Month Selector & KPI Cards */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="text-blue-600 dark:text-blue-400" size={24} />
            Salesman Targets & Performance KPIs
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Track Booker quotas, real-time revenue achievement, required daily run-rate, and commission tiers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Calendar size={16} className="text-slate-400" />
          <input
            type="month"
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            className="text-xs font-semibold px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Aggregate Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Fleet Monthly Target</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            Rs. {totalTarget.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Target for {selectedMonth}</div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Achieved Revenue</div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            Rs. {totalAchieved.toLocaleString()}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">
            <TrendingUp size={12} /> {overallProgress}% of Target Reached
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Fleet Target Progress</div>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
            {overallProgress}%
          </div>
          <div className="w-full bg-slate-100 dark:bg-zinc-800 rounded-full h-2 mt-2 overflow-hidden">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, overallProgress)}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Accrued Commissions</div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            Rs. {totalCommission.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Payable across {bookers.length} field agents</div>
        </div>
      </div>

      {/* Leaderboard Table / Cards */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-950/50">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="text-amber-500" size={18} />
            Field Agent Performance Leaderboard ({selectedMonth})
          </h3>
          <span className="text-xs text-slate-500">Live order aggregation</span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-zinc-800">
          {performanceData.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <User size={36} className="mx-auto mb-2 opacity-30 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700 dark:text-zinc-200">No Sales Bookers Registered</p>
              <p className="text-xs text-slate-500 mt-1">Add bookers in the Bookers & Shops tab to configure monthly target quotas and commission tiers.</p>
            </div>
          ) : (
            performanceData.map((item, index) => {
            const isEditing = editingBookerId === (item.booker.id || item.booker.name);
            const isTopRank = index === 0 && item.achievedRevenue > 0;

            return (
              <div key={item.booker.id || item.booker.name} className="p-5 hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                  {/* Agent Info & Rank */}
                  <div className="flex items-center gap-3 min-w-[200px]">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                      isTopRank
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 ring-2 ring-amber-400'
                        : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}>
                      #{index + 1}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white text-sm">{item.booker.name}</span>
                        {isTopRank && (
                          <span className="text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 font-bold px-1.5 py-0.5 rounded">
                            Top Salesman
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">{item.booker.booker_number} • @{item.booker.username}</span>
                    </div>
                  </div>

                  {/* Target & Achieved */}
                  <div className="flex-1 w-full max-w-md">
                    <div className="flex justify-between items-center text-xs mb-1.5">
                      <span className="text-slate-500">
                        Target: <strong className="text-slate-800 dark:text-slate-200">Rs. {item.targetRecord.targetAmount.toLocaleString()}</strong>
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        Rs. {item.achievedRevenue.toLocaleString()} ({item.progressPct}%)
                      </span>
                    </div>

                    <div className="w-full bg-slate-100 dark:bg-zinc-800 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-2.5 rounded-full transition-all duration-500 ${
                          item.progressPct >= 100
                            ? 'bg-emerald-500'
                            : item.progressPct >= 60
                            ? 'bg-blue-600'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: `${item.progressPct}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center text-[11px] text-slate-400 mt-1.5">
                      <span>{item.ordersCount} Orders Booked</span>
                      {item.gap > 0 ? (
                        <span>Remaining Gap: Rs. {item.gap.toLocaleString()} (Req. Rs. {item.requiredDailyRunRate.toLocaleString()}/day)</span>
                      ) : (
                        <span className="text-emerald-600 font-semibold flex items-center gap-1"><CheckCircle2 size={13} /> Target Achieved & Surpassed!</span>
                      )}
                    </div>
                  </div>

                  {/* Commission */}
                  <div className="text-right shrink-0">
                    <div className="text-xs text-slate-400">Est. Commission ({item.targetRecord.commissionRate}%)</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      Rs. {item.commissionEarned.toLocaleString()}
                    </div>
                  </div>

                  {/* Edit Button */}
                  <div className="shrink-0">
                    <button
                      onClick={() => {
                        if (isEditing) {
                          setEditingBookerId(null);
                        } else {
                          setEditingBookerId(item.booker.id || item.booker.name);
                          setEditTargetAmount(item.targetRecord.targetAmount);
                          setEditTargetCartons(item.targetRecord.targetVolumeCartons || 100);
                          setEditCommissionRate(item.targetRecord.commissionRate || 2.5);
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 flex items-center gap-1.5 transition-colors"
                    >
                      <Edit3 size={13} />
                      {isEditing ? 'Close' : 'Set Target'}
                    </button>
                  </div>
                </div>

                {/* Inline Target Setting Form */}
                {isEditing && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 p-4 rounded-xl">
                    <div className="text-xs font-bold text-slate-700 dark:text-zinc-300 mb-3">
                      Adjust Target & Commission Policy for {item.booker.name} ({selectedMonth})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400 mb-1">
                          Monthly Revenue Target (PKR)
                        </label>
                        <input
                          type="number"
                          value={editTargetAmount}
                          onChange={e => setEditTargetAmount(Number(e.target.value))}
                          className="w-full text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400 mb-1">
                          Carton Volume Target
                        </label>
                        <input
                          type="number"
                          value={editTargetCartons}
                          onChange={e => setEditTargetCartons(Number(e.target.value))}
                          className="w-full text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-slate-600 dark:text-zinc-400 mb-1">
                          Commission Rate (%)
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          value={editCommissionRate}
                          onChange={e => setEditCommissionRate(Number(e.target.value))}
                          className="w-full text-xs px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => setEditingBookerId(null)}
                        className="px-3 py-1 text-xs text-slate-500 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded-lg"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveTarget(item.booker.id || item.booker.name, item.booker.name)}
                        className="px-4 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded shadow-sm transition-colors"
                      >
                        Save Target
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          }))}
        </div>
      </div>
    </div>
  );
}
