import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Clock, AlertTriangle, ShieldAlert, CheckCircle, Search, Filter, Printer, MessageCircle, DollarSign, MapPin, Phone, User, Calendar, X } from 'lucide-react';
import type { Order, Shop, LedgerPayment } from '../../types';
import { getCurrencySymbol } from '../../utils/currency';
import { formatPakistaniPhone } from '../../utils/formatPhone';
import { openWhatsAppMessage } from '../../utils/whatsapp';
import toast from 'react-hot-toast';

interface CreditAgingRecoveryViewProps {
  pastOrders: Order[];
  payments: LedgerPayment[];
  onRecordPayment: (clientName: string, amount: number, notes: string) => void;
}

export default function CreditAgingRecoveryView({
  pastOrders,
  payments,
  onRecordPayment
}: CreditAgingRecoveryViewProps) {
  const sym = getCurrencySymbol();
  const [selectedArea, setSelectedArea] = useState<string>('ALL');
  const [search, setSearch] = useState<string>('');
  const [selectedAgingFilter, setSelectedAgingFilter] = useState<'ALL' | '0_30' | '31_60' | '61_90' | '90_PLUS'>('ALL');

  // Quick Collect State
  const [collectShopName, setCollectShopName] = useState<string | null>(null);
  const [collectAmount, setCollectAmount] = useState<number>(0);
  const [collectNotes, setCollectNotes] = useState<string>('');
  const [isPrintingRunSheet, setIsPrintingRunSheet] = useState(false);

  // 1. Group orders and payments by client, compute aging
  const agingData = useMemo(() => {
    const now = Date.now();
    const MS_PER_DAY = 24 * 60 * 60 * 1000;

    const map = new Map<string, {
      clientName: string;
      area: string;
      phone: string;
      totalBilled: number;
      totalPaid: number;
      balance: number;
      unpaidInvoices: { total: number; ageDays: number; dateStr: string }[];
      lastPaymentDate?: string;
    }>();

    // Sum orders
    pastOrders.forEach(o => {
      if (o.status === 'REJECTED' || (o as any).status === 'CANCELLED') return;
      const client = o.clientName || (o as any).client_name || 'Walk-in Customer';
      if (!map.has(client)) {
        map.set(client, {
          clientName: client,
          area: o.area || 'General',
          phone: o.phone || (o as any).contactNumber || '',
          totalBilled: 0,
          totalPaid: 0,
          balance: 0,
          unpaidInvoices: []
        });
      }
      const entry = map.get(client)!;
      entry.totalBilled += Number(o.total) || 0;
      if (o.area && entry.area === 'General') entry.area = o.area;
      if (o.phone && !entry.phone) entry.phone = o.phone;

      // Age calculation
      const orderTime = new Date(o.date || o.created_at || '').getTime();
      const ageDays = isNaN(orderTime) ? 0 : Math.floor((now - orderTime) / MS_PER_DAY);
      entry.unpaidInvoices.push({
        total: Number(o.total) || 0,
        ageDays,
        dateStr: o.date ? new Date(o.date).toLocaleDateString() : 'N/A'
      });
    });

    // Sum payments
    payments.forEach(p => {
      if (!map.has(p.clientName)) {
        map.set(p.clientName, {
          clientName: p.clientName,
          area: 'General',
          phone: '',
          totalBilled: 0,
          totalPaid: 0,
          balance: 0,
          unpaidInvoices: []
        });
      }
      const entry = map.get(p.clientName)!;
      entry.totalPaid += Number(p.amount) || 0;
      entry.lastPaymentDate = p.date;
    });

    // Compute net balance and distribute into aging buckets (FIFO)
    return Array.from(map.values()).map(client => {
      const netBalance = Math.max(0, client.totalBilled - client.totalPaid);
      let remainingBalance = netBalance;

      let b0_30 = 0;
      let b31_60 = 0;
      let b61_90 = 0;
      let b90_plus = 0;

      // Sort invoices oldest first to allocate paid amounts
      const sortedInvoices = [...client.unpaidInvoices].sort((a, b) => b.ageDays - a.ageDays);

      for (const inv of sortedInvoices) {
        if (remainingBalance <= 0) break;
        const unpaidPortion = Math.min(inv.total, remainingBalance);
        remainingBalance -= unpaidPortion;

        if (inv.ageDays > 90) {
          b90_plus += unpaidPortion;
        } else if (inv.ageDays > 60) {
          b61_90 += unpaidPortion;
        } else if (inv.ageDays > 30) {
          b31_60 += unpaidPortion;
        } else {
          b0_30 += unpaidPortion;
        }
      }

      // If any remnant balance exists (e.g. unbilled opening balance)
      if (remainingBalance > 0) {
        b90_plus += remainingBalance;
      }

      let riskLevel: 'NORMAL' | 'ATTENTION' | 'OVERDUE' | 'CRITICAL' = 'NORMAL';
      if (b90_plus > 0) riskLevel = 'CRITICAL';
      else if (b61_90 > 0) riskLevel = 'OVERDUE';
      else if (b31_60 > 0) riskLevel = 'ATTENTION';

      return {
        ...client,
        balance: netBalance,
        b0_30,
        b31_60,
        b61_90,
        b90_plus,
        riskLevel
      };
    }).filter(c => c.balance > 0);
  }, [pastOrders, payments]);

  // Unique areas for filtering
  const areasList = useMemo(() => {
    const set = new Set<string>();
    agingData.forEach(d => {
      if (d.area && d.area !== 'General') set.add(d.area);
    });
    return Array.from(set).sort();
  }, [agingData]);

  // Filtered List
  const filteredList = useMemo(() => {
    return agingData.filter(d => {
      const matchesSearch = d.clientName.toLowerCase().includes(search.toLowerCase()) ||
                            (d.phone && d.phone.includes(search));
      const matchesArea = selectedArea === 'ALL' || d.area === selectedArea;

      let matchesAging = true;
      if (selectedAgingFilter === '0_30') matchesAging = d.b0_30 > 0;
      else if (selectedAgingFilter === '31_60') matchesAging = d.b31_60 > 0;
      else if (selectedAgingFilter === '61_90') matchesAging = d.b61_90 > 0;
      else if (selectedAgingFilter === '90_PLUS') matchesAging = d.b90_plus > 0;

      return matchesSearch && matchesArea && matchesAging;
    }).sort((a, b) => b.balance - a.balance);
  }, [agingData, search, selectedArea, selectedAgingFilter]);

  // Aggregate Totals
  const totalOutstanding = agingData.reduce((sum, d) => sum + d.balance, 0);
  const total0_30 = agingData.reduce((sum, d) => sum + d.b0_30, 0);
  const total31_60 = agingData.reduce((sum, d) => sum + d.b31_60, 0);
  const total61_90 = agingData.reduce((sum, d) => sum + d.b61_90, 0);
  const total90_plus = agingData.reduce((sum, d) => sum + d.b90_plus, 0);

  const handlePrintRunSheet = () => {
    if (filteredAgingData.length === 0) {
      toast.error('No recovery accounts match current filter to print.');
      return;
    }
    setIsPrintingRunSheet(true);
  };

  const handleWhatsAppReminder = (client: any) => {
    const text = `*CREDIT STATEMENT & RECOVERY REMINDER*\n` +
      `Dear ${client.clientName},\n` +
      `Your current outstanding balance is *${sym} ${client.balance.toLocaleString()}*.\n` +
      (client.b90_plus > 0 ? `Overdue (90+ Days): ${sym} ${client.b90_plus.toLocaleString()}\n` : '') +
      (client.b61_90 > 0 ? `Overdue (60+ Days): ${sym} ${client.b61_90.toLocaleString()}\n` : '') +
      `Kindly arrange payment to ensure uninterrupted stock delivery.\n` +
      `Thank you for your business.`;

    if (client.phone) {
      openWhatsAppMessage(client.phone, text);
    } else {
      toast.error('No phone number recorded for this shop');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-4 sm:p-5 shadow-sm w-full min-w-0">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
            <Clock className="text-indigo-600 dark:text-indigo-400 shrink-0" size={24} />
            <span>Credit Recovery & Aging</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Automated 30/60/90+ days aging buckets, bad debt risk analysis, and Route Recovery run sheets.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={handlePrintRunSheet}
            className="w-full sm:w-auto justify-center px-4 py-2 text-xs font-semibold rounded bg-slate-900 dark:bg-zinc-100 text-white dark:text-slate-900 hover:bg-slate-800 flex items-center gap-2 shadow-sm transition-all shrink-0"
          >
            <Printer size={15} /> Print Route Recovery Sheet
          </button>
        </div>
      </div>

      {/* Aging Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Receivables</div>
          <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
            {sym} {totalOutstanding.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">{agingData.length} Shops with Balance</div>
        </div>

        <div
          onClick={() => setSelectedAgingFilter(selectedAgingFilter === '0_30' ? 'ALL' : '0_30')}
          className={`cursor-pointer border rounded-xl p-4 transition-all shadow-sm ${
            selectedAgingFilter === '0_30'
              ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-400 dark:border-blue-700 ring-2 ring-blue-500/20'
              : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 hover:border-blue-300'
          }`}
        >
          <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Current (0–30 Days)</div>
          <div className="text-xl font-black text-blue-700 dark:text-blue-300 mt-1">
            {sym} {total0_30.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 mt-1">Standard credit terms</div>
        </div>

        <div
          onClick={() => setSelectedAgingFilter(selectedAgingFilter === '31_60' ? 'ALL' : '31_60')}
          className={`cursor-pointer border rounded-xl p-4 transition-all shadow-sm ${
            selectedAgingFilter === '31_60'
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 ring-2 ring-amber-500/20'
              : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 hover:border-amber-300'
          }`}
        >
          <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">31–60 Days (Attention)</div>
          <div className="text-xl font-black text-amber-700 dark:text-amber-300 mt-1">
            {sym} {total31_60.toLocaleString()}
          </div>
          <div className="text-[10px] text-amber-600/80 mt-1">Follow-up due</div>
        </div>

        <div
          onClick={() => setSelectedAgingFilter(selectedAgingFilter === '61_90' ? 'ALL' : '61_90')}
          className={`cursor-pointer border rounded-xl p-4 transition-all shadow-sm ${
            selectedAgingFilter === '61_90'
              ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-400 dark:border-orange-700 ring-2 ring-orange-500/20'
              : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 hover:border-orange-300'
          }`}
        >
          <div className="text-[10px] font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider">61–90 Days (Overdue)</div>
          <div className="text-xl font-black text-orange-700 dark:text-orange-300 mt-1">
            {sym} {total61_90.toLocaleString()}
          </div>
          <div className="text-[10px] text-orange-600/80 mt-1">Urgent recovery</div>
        </div>

        <div
          onClick={() => setSelectedAgingFilter(selectedAgingFilter === '90_PLUS' ? 'ALL' : '90_PLUS')}
          className={`cursor-pointer border rounded-xl p-4 transition-all shadow-sm col-span-2 sm:col-span-1 ${
            selectedAgingFilter === '90_PLUS'
              ? 'bg-red-50 dark:bg-red-950/40 border-red-400 dark:border-red-700 ring-2 ring-red-500/20'
              : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 hover:border-red-300'
          }`}
        >
          <div className="text-[10px] font-bold text-red-600 dark:text-red-400 uppercase tracking-wider flex items-center gap-1">
            <AlertTriangle size={11} /> 90+ Days (Critical)
          </div>
          <div className="text-xl font-black text-red-600 dark:text-red-400 mt-1">
            {sym} {total90_plus.toLocaleString()}
          </div>
          <div className="text-[10px] text-red-500/80 mt-1">Hold orders</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by shop name or phone..."
            className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter size={15} className="text-slate-400 shrink-0" />
          <select
            value={selectedArea}
            onChange={e => setSelectedArea(e.target.value)}
            className="text-xs font-semibold px-3 py-2 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full sm:w-auto"
          >
            <option value="ALL">All Route Areas ({agingData.length})</option>
            {areasList.map(a => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Recovery Sheet Table */}
      <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-zinc-950/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 dark:border-zinc-800">
                <th className="py-3 px-4">Shop & Contact</th>
                <th className="py-3 px-3">Route / Area</th>
                <th className="py-3 px-3 text-right">0–30 Days</th>
                <th className="py-3 px-3 text-right">31–60 Days</th>
                <th className="py-3 px-3 text-right">61–90 Days</th>
                <th className="py-3 px-3 text-right">90+ Days</th>
                <th className="py-3 px-4 text-right">Total Due</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No shops found with overdue balance matching filters.
                  </td>
                </tr>
              ) : (
                filteredList.map(client => (
                  <tr key={client.clientName} className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-white text-sm">{client.clientName}</div>
                      {client.phone && (
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Phone size={10} /> {formatPakistaniPhone(client.phone)}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-semibold text-[11px]">
                        {client.area}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right font-medium text-slate-600 dark:text-zinc-300">
                      {client.b0_30 > 0 ? `${sym} ${client.b0_30.toLocaleString()}` : '-'}
                    </td>

                    <td className="py-3 px-3 text-right font-medium text-amber-600 dark:text-amber-400">
                      {client.b31_60 > 0 ? `${sym} ${client.b31_60.toLocaleString()}` : '-'}
                    </td>

                    <td className="py-3 px-3 text-right font-bold text-orange-600 dark:text-orange-400">
                      {client.b61_90 > 0 ? `${sym} ${client.b61_90.toLocaleString()}` : '-'}
                    </td>

                    <td className="py-3 px-3 text-right font-black text-red-600 dark:text-red-400">
                      {client.b90_plus > 0 ? `${sym} ${client.b90_plus.toLocaleString()}` : '-'}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="font-black text-slate-900 dark:text-white text-sm">
                        {sym} {client.balance.toLocaleString()}
                      </div>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        client.riskLevel === 'CRITICAL'
                          ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                          : client.riskLevel === 'OVERDUE'
                          ? 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300'
                          : client.riskLevel === 'ATTENTION'
                          ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                      }`}>
                        {client.riskLevel}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            setCollectShopName(client.clientName);
                            setCollectAmount(client.balance);
                          }}
                          className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all"
                        >
                          Collect
                        </button>
                        <button
                          onClick={() => handleWhatsAppReminder(client)}
                          title="WhatsApp Reminder"
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors"
                        >
                          <MessageCircle size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Collect Payment Modal */}
      {collectShopName && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => {
            setCollectShopName(null);
            setCollectAmount(0);
            setCollectNotes('');
          }}
        >
          <div 
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg w-full max-w-md p-6 shadow-2xl space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <DollarSign className="text-emerald-600" size={20} />
              Record Credit Recovery
            </h3>
            <p className="text-xs text-slate-500">
              Recover payment from <strong className="text-slate-800 dark:text-slate-200">{collectShopName}</strong>
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
                Amount Collected ({sym})
              </label>
              <input
                type="number"
                min={1}
                value={collectAmount}
                onChange={e => setCollectAmount(Number(e.target.value))}
                className="w-full text-sm font-bold px-3 py-2 rounded-lg bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-zinc-400 mb-1">
                Payment Notes / Receipt Ref
              </label>
              <input
                type="text"
                value={collectNotes}
                onChange={e => setCollectNotes(e.target.value)}
                placeholder="e.g. Cash recovery by Booker Ali / Cheque #1024"
                className="w-full text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCollectShopName(null)}
                className="px-3.5 py-1.5 text-xs text-slate-600 dark:text-zinc-400 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (collectAmount <= 0) {
                    toast.error('Please enter valid amount');
                    return;
                  }
                  onRecordPayment(collectShopName, collectAmount, collectNotes);
                  setCollectShopName(null);
                  setCollectAmount(0);
                  setCollectNotes('');
                  toast.success(`Recovery payment of ${sym} ${collectAmount.toLocaleString()} recorded!`);
                }}
                className="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm"
              >
                Confirm Recovery
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Route Recovery Sheet Printable Modal */}
      {isPrintingRunSheet && createPortal(
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm print:p-0 print:bg-white"
          onClick={() => setIsPrintingRunSheet(false)}
        >
          <div 
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl w-full max-w-4xl shadow-2xl overflow-hidden print:border-none print:shadow-none print:w-full print:max-w-none"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-6 py-3 border-b border-slate-200 dark:border-zinc-800 flex justify-between items-center bg-slate-50 dark:bg-zinc-800/50 print:hidden">
              <span className="text-xs font-bold text-slate-700 dark:text-zinc-200">Route Recovery Sheet Preview ({filteredAgingData.length} Accounts)</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Printer size={14} /> Print Run Sheet
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintingRunSheet(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="p-8 text-slate-900 font-sans print:p-6 bg-white">
              <div className="text-center border-b pb-4 mb-4 border-slate-200">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 uppercase">Distributor Management System</h1>
                <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mt-0.5">Route Credit Recovery & Aging Run Sheet</p>
                <p className="text-[11px] text-slate-500 mt-1">Area: {selectedArea === 'ALL' ? 'All Route Areas' : selectedArea} • Date: {new Date().toLocaleDateString()}</p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs mb-4 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div>Total Targeted Accounts: <span className="font-bold">{filteredAgingData.length}</span></div>
                <div>Filter Category: <span className="font-bold">{selectedAgingFilter === 'ALL' ? 'All Aging Buckets' : selectedAgingFilter}</span></div>
                <div>Total Outstanding: <span className="font-bold text-red-600">{sym} {filteredAgingData.reduce((s, d) => s + d.balance, 0).toLocaleString()}</span></div>
              </div>

              <table className="w-full text-xs border border-slate-300">
                <thead className="bg-slate-100 text-slate-800">
                  <tr>
                    <th className="p-2 border border-slate-300 text-left w-10">#</th>
                    <th className="p-2 border border-slate-300 text-left">Shop / Client Name</th>
                    <th className="p-2 border border-slate-300 text-left">Area</th>
                    <th className="p-2 border border-slate-300 text-left">Phone</th>
                    <th className="p-2 border border-slate-300 text-right">Balance Due</th>
                    <th className="p-2 border border-slate-300 text-center w-28">Amount Collected</th>
                    <th className="p-2 border border-slate-300 text-center w-24">Shopkeeper Sign</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredAgingData.map((client, idx) => (
                    <tr key={client.clientName}>
                      <td className="p-2 border border-slate-300 text-slate-500">{idx + 1}</td>
                      <td className="p-2 border border-slate-300 font-bold text-slate-900">{client.clientName}</td>
                      <td className="p-2 border border-slate-300 text-slate-600">{client.area || '-'}</td>
                      <td className="p-2 border border-slate-300 text-slate-600">{client.phone || '-'}</td>
                      <td className="p-2 border border-slate-300 text-right font-mono font-bold text-slate-900">{sym} {client.balance.toLocaleString()}</td>
                      <td className="p-2 border border-slate-300 bg-slate-50"></td>
                      <td className="p-2 border border-slate-300 bg-slate-50"></td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="grid grid-cols-2 gap-8 pt-8 mt-6 border-t border-slate-200 text-center text-[11px] text-slate-600">
                <div>
                  <div className="border-t border-slate-400 pt-1 font-semibold">Recovery Officer / Field Salesman</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Signature & Date</div>
                </div>
                <div>
                  <div className="border-t border-slate-400 pt-1 font-semibold">Accounts / Cashier Handover</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Signature & Date</div>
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
