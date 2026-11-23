import type { LedgerPayment } from '../types/index';
import React, { useState, useEffect } from 'react';
import { BookOpen, Search, Plus, Trash2, ArrowUpRight, ArrowDownRight, Printer, MessageCircle, Clock, Check, X } from 'lucide-react';
import { getCurrencySymbol } from '../utils/currency';
import { generateLedgerStatementWhatsAppText, openWhatsAppMessage } from '../utils/whatsapp';
import CreditAgingRecoveryView from '../components/admin/CreditAgingRecoveryView';
import toast from 'react-hot-toast';



interface LedgerViewProps {
  pastOrders: any[];
}

export default function LedgerView({ pastOrders }: LedgerViewProps) {
  const sym = getCurrencySymbol();
  const [ledgerTab, setLedgerTab] = useState<'accounts' | 'aging'>('accounts');
  const [payments, setPayments] = useState<LedgerPayment[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Partial<LedgerPayment>>({ amount: 0, clientName: '', notes: '' });

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('shaheen_ledger_payments') || '[]');
    setPayments(saved);
  }, []);

  const handleSave = () => {
    if (!formData.clientName || !formData.amount || formData.amount <= 0) {
      toast.error('Client Name and a valid Amount are required');
      return;
    }
    const newPayment: LedgerPayment = {
      id: Date.now().toString(),
      clientName: formData.clientName,
      amount: formData.amount,
      date: new Date().toISOString(),
      notes: formData.notes || ''
    };
    const updated = [newPayment, ...payments];
    setPayments(updated);
    localStorage.setItem('shaheen_ledger_payments', JSON.stringify(updated));
    setIsModalOpen(false);
    toast.success('Payment recorded');
  };

  const handleRecordRecoveryPayment = (clientName: string, amount: number, notes: string) => {
    const newPayment: LedgerPayment = {
      id: Date.now().toString(),
      clientName,
      amount,
      date: new Date().toISOString(),
      notes: notes || 'Credit Recovery Collection'
    };
    const updated = [newPayment, ...payments];
    setPayments(updated);
    localStorage.setItem('shaheen_ledger_payments', JSON.stringify(updated));
  };

  const handleDelete = (id: string) => {
    toast((t) => (
      <span className="flex flex-col gap-2">
        <span className="font-semibold text-slate-900">Delete this payment record?</span>
        <div className="flex gap-2 justify-end mt-2">
          <button 
            className="px-3 py-1 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded text-xs font-bold transition-colors" 
            onClick={() => toast.dismiss(t.id)}
          >Cancel</button>
          <button 
            className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs font-bold transition-colors"
            onClick={() => {
              toast.dismiss(t.id);
              const updated = payments.filter(p => p.id !== id);
              setPayments(updated);
              localStorage.setItem('shaheen_ledger_payments', JSON.stringify(updated));
              toast.success('Payment deleted');
            }}
          >Delete</button>
        </div>
      </span>
    ), { duration: 10000 });
  };

  // Group by client
  const clientsMap = new Map<string, { billed: number; paid: number }>();

  // Calculate billed
  pastOrders.forEach(order => {
    if (order.status === 'CANCELLED') return;
    const client = order.clientName || order.client_name || 'Walk-in Customer';
    if (!clientsMap.has(client)) clientsMap.set(client, { billed: 0, paid: 0 });
    clientsMap.get(client)!.billed += (order.total || 0);
  });

  // Calculate paid
  payments.forEach(payment => {
    if (!clientsMap.has(payment.clientName)) clientsMap.set(payment.clientName, { billed: 0, paid: 0 });
    clientsMap.get(payment.clientName)!.paid += payment.amount;
  });

  const clientsList = Array.from(clientsMap.entries()).map(([name, data]) => ({
    name,
    billed: data.billed,
    paid: data.paid,
    balance: data.billed - data.paid
  })).filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

  const totalReceivables = clientsList.reduce((acc, c) => acc + c.balance, 0);

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#0a0a0c] overflow-y-auto overflow-x-hidden max-w-full">
      <div className="p-4 sm:p-6 md:p-8 max-w-full">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 md:mb-8 shrink-0">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <BookOpen size={28} className="text-blue-600 shrink-0" />
              Ledger / Khata
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium text-sm">Manage client balances and payments</p>
          </div>
          
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search clients..." 
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800/50 rounded-xl pl-10 pr-4 py-2 text-sm focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
              />
            </div>
            <button 
              onClick={() => { setFormData({ amount: 0, clientName: '', notes: '' }); setIsModalOpen(true); }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 shrink-0"
            >
              <Plus size={18} />
              Log Payment
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-zinc-800 mb-6 md:mb-8 shrink-0 overflow-x-auto no-scrollbar scroll-smooth flex-nowrap w-full">
          <button 
            onClick={() => setLedgerTab('accounts')}
            className={`px-4 sm:px-6 py-3 font-bold text-sm transition-colors border-b-2 shrink-0 whitespace-nowrap ${ledgerTab === 'accounts' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
          >
            Khata & Client Accounts
          </button>
          <button 
            onClick={() => setLedgerTab('aging')}
            className={`px-4 sm:px-6 py-3 font-bold text-sm transition-colors border-b-2 shrink-0 whitespace-nowrap ${ledgerTab === 'aging' ? 'border-blue-600 text-blue-600 dark:text-blue-400' : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
          >
            Credit Recovery & Aging Analysis
          </button>
        </div>

        {ledgerTab === 'aging' ? (
          <CreditAgingRecoveryView
            pastOrders={pastOrders}
            payments={payments}
            onRecordPayment={handleRecordRecoveryPayment}
          />
        ) : (
          <>
            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 shrink-0">
          <div className="bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800/50 p-5 rounded-2xl flex items-center justify-between">
            <div>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Total Outstanding</p>
              <p className="text-2xl font-black text-slate-900 dark:text-slate-50">{sym} {totalReceivables.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <ArrowUpRight size={24} />
            </div>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800/50 rounded-2xl overflow-hidden shadow-sm shrink-0 mb-12">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-slate-50/90 dark:bg-zinc-800/50 border-b border-slate-200 dark:border-zinc-800/50 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-4 font-semibold">Client Name</th>
                  <th className="px-6 py-4 font-semibold text-right">Total Billed</th>
                  <th className="px-6 py-4 font-semibold text-right">Total Paid</th>
                  <th className="px-6 py-4 font-semibold text-right">Balance</th>
                  <th className="px-6 py-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/50">
                {clientsList.length > 0 ? clientsList.map(c => (
                  <tr key={c.name} className="hover:bg-slate-50 dark:hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-50">{c.name}</td>
                    <td className="px-6 py-4 text-right text-slate-600 dark:text-slate-400">{sym} {c.billed.toLocaleString()}</td>
                    <td className="px-6 py-4 text-right text-green-600 dark:text-green-400 font-medium">{sym} {c.paid.toLocaleString()}</td>
                    <td className="px-6 py-4 text-right font-bold text-slate-900 dark:text-white">
                       <span className={c.balance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500'}>
                         {sym} {c.balance.toLocaleString()}
                       </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {c.balance > 0 && (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              const rawStore = localStorage.getItem('shaheen_store_name');
                              const storeName = (!rawStore || rawStore.toLowerCase().includes('shaheen')) ? 'Distributor Management System' : rawStore;
                              const bankDetails = localStorage.getItem('shaheen_bank_details') || undefined;
                              
                              const matchingOrder = (pastOrders || []).find((o: any) => 
                                String(o.clientName || o.client_name || '').toLowerCase() === c.name.toLowerCase() && 
                                (o.contactNumber || o.client_phone || o.contact_number)
                              );
                              const clientPhone = matchingOrder ? (matchingOrder.contactNumber || matchingOrder.client_phone || matchingOrder.contact_number) : undefined;
                              
                              const text = generateLedgerStatementWhatsAppText({
                                clientName: c.name,
                                storeName,
                                totalBilled: c.billed,
                                totalPaid: c.paid,
                                balanceDue: c.balance,
                                bankDetails
                              });
                              
                              if (navigator.clipboard?.writeText) {
                                navigator.clipboard.writeText(text).catch(() => {});
                              }
                              toast.success(`WhatsApp statement created for ${c.name}!`);
                              openWhatsAppMessage(clientPhone, text);
                            }}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-900/50 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap"
                            title="Send WhatsApp Khata Statement Reminder"
                          >
                            <MessageCircle size={14} /> Remind
                          </button>
                          <button
                            onClick={() => {
                              const newPayment: LedgerPayment = {
                                id: Date.now().toString(),
                                clientName: c.name,
                                amount: c.balance,
                                date: new Date().toISOString(),
                                notes: 'Full balance settled'
                              };
                              const updated = [newPayment, ...payments];
                              setPayments(updated);
                              localStorage.setItem('shaheen_ledger_payments', JSON.stringify(updated));
                              toast.success(`Marked ${c.name} as fully paid (${sym} ${c.balance.toLocaleString()})`);
                            }}
                            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold transition-colors whitespace-nowrap"
                          >
                            <span className="flex items-center gap-1"><Check size={14} /> Mark Paid</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-500">No clients found matching your search.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Payments Log */}
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4 shrink-0">Recent Payments</h2>
        <div className="bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800/50 rounded-2xl overflow-hidden shadow-sm shrink-0">
           <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50/90 dark:bg-zinc-800/50 border-b border-slate-200 dark:border-zinc-800/50 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Client</th>
                    <th className="px-6 py-4 font-semibold">Notes</th>
                    <th className="px-6 py-4 font-semibold text-right">Amount</th>
                    <th className="px-6 py-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-zinc-800/50">
                  {payments.slice(0, 50).map(p => (
                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/30 transition-colors">
                      <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{new Date(p.date).toLocaleDateString('en-PK')}</td>
                      <td className="px-6 py-4 font-medium text-slate-900 dark:text-slate-50">{p.clientName}</td>
                      <td className="px-6 py-4 text-slate-500 dark:text-slate-400 truncate max-w-[200px]">{p.notes || '-'}</td>
                      <td className="px-6 py-4 text-right font-bold text-green-600 dark:text-green-400">+{sym} {p.amount.toLocaleString()}</td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => handleDelete(p.id)} className="text-slate-400 hover:text-red-500 transition-colors p-1"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                  {payments.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-500">No payments recorded yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
           </div>
        </div>
          </>
        )}

      </div>

      {/* Payment Modal */}
      {isModalOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div 
            className="bg-white dark:bg-[#111113] rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 dark:border-zinc-800"
            onClick={(e) => e.stopPropagation()}
          >
             <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex justify-between items-center">
                <h3 className="font-bold text-lg text-slate-900 dark:text-slate-50">Log Received Payment</h3>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors"><X size={18} /></button>
             </div>
             <div className="p-6 flex flex-col gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Client Name</label>
                  <input 
                    type="text" 
                    value={formData.clientName}
                    onChange={e => setFormData({...formData, clientName: e.target.value})}
                    placeholder="E.g., Ali Super Store"
                    list="clients-list"
                    className="w-full bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white text-sm"
                  />
                  <datalist id="clients-list">
                    {Array.from(clientsMap.keys()).map(name => <option key={name} value={name} />)}
                  </datalist>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Amount Received ({sym})</label>
                  <input 
                    type="number" 
                    value={formData.amount || ''}
                    onChange={e => setFormData({...formData, amount: parseInt(e.target.value) || 0})}
                    placeholder="0"
                    className="w-full bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 font-mono font-bold text-blue-600 dark:text-blue-400 text-lg"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Notes / Reference (Optional)</label>
                  <input 
                    type="text" 
                    value={formData.notes}
                    onChange={e => setFormData({...formData, notes: e.target.value})}
                    placeholder="E.g., Cash, Check #123"
                    className="w-full bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-zinc-800 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white text-sm"
                  />
                </div>
             </div>
             <div className="px-6 py-4 bg-slate-50 dark:bg-zinc-900/30 border-t border-slate-200 dark:border-zinc-800 flex justify-end gap-3">
               <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded-xl transition-colors">Cancel</button>
               <button onClick={handleSave} className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-colors shadow-sm">Save Payment</button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
