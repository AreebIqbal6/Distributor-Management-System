import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, Smartphone, Truck, Package, ShoppingBag, Receipt, Gift, BookOpen, Clock, 
  Target, Wallet, BarChart3, CheckCircle2, ArrowRight, MessageCircle, DollarSign, Calculator, 
  Sparkles, ExternalLink, Globe, Layers, Users, Phone, Mail, Award, Zap
} from 'lucide-react';
import { openWhatsAppMessage } from '../utils/whatsapp';

export default function CommercialLandingView() {
  const navigate = useNavigate();
  const [currency, setCurrency] = useState<'USD' | 'PKR'>('USD');
  const [vanCount, setVanCount] = useState<number>(4);
  const [monthlyTurnover, setMonthlyTurnover] = useState<number>(3000000); // PKR default 3M, or $12k USD

  // WhatsApp sales lead router
  const salesPhone = '923317655552';

  const handleWhatsAppInquiry = (tierName: string, priceStr: string) => {
    const text = `*CUSTOM SOFTWARE INQUIRY - DISTRIBUTOR MANAGEMENT SYSTEM*\n\n` +
      `Hello! I am interested in purchasing the *${tierName}* (${priceStr}).\n` +
      `My business needs custom distribution software for:\n` +
      `• Fleet / Bookers: ${vanCount} field units\n` +
      `• Estimated Monthly Turnover: ${currency === 'USD' ? `$${(monthlyTurnover / 280).toFixed(0)}` : `Rs. ${monthlyTurnover.toLocaleString()}`}\n\n` +
      `Please share the live demo login and customization details.`;
    openWhatsAppMessage(salesPhone, text);
  };

  // Interactive ROI computation
  const estimatedLeakage = useMemo(() => {
    const turnover = currency === 'USD' ? monthlyTurnover / 280 : monthlyTurnover;
    // Industry average: 3.5% lost to van stock shrinkage + 2% delayed bad debt recovery
    const shrinkage = turnover * 0.035;
    const badDebtDelay = turnover * 0.02;
    const totalLost = shrinkage + badDebtDelay;
    const monthlySavingsWithDMS = totalLost * 0.75; // recovers 75% of leakages
    return {
      totalLost: Math.round(totalLost),
      savings: Math.round(monthlySavingsWithDMS)
    };
  }, [monthlyTurnover, currency]);

  const modules = [
    { id: '01', title: 'Booker Order App', icon: <Smartphone size={22} />, desc: 'Offline-ready mobile PWA for field salesmen. Geo-tagging, carton/box unit conversions, instant cloud sync.' },
    { id: '02', title: 'Van & Delivery Sales', icon: <Truck size={22} />, desc: 'Van loading gate passes, route trip sheets, spot selling, and strict end-of-day stock & cash reconciliation.' },
    { id: '03', title: 'Route Beat Management', icon: <Globe size={22} />, desc: 'Organize shops into geocoded delivery beats and areas. Schedule Monday-to-Saturday salesmen routes.' },
    { id: '04', title: 'Warehouse & Stock Control', icon: <Package size={22} />, desc: 'Multi-UOM stock receiving, min-stock triggers, batch tracking, automated SKU sequencing, and stock valuation.' },
    { id: '05', title: 'Purchase & Supplier Bills', icon: <Layers size={22} />, desc: 'Direct PO generation, vendor payables ledger, cost-price tracking, and goods received note audits.' },
    { id: '06', title: 'POS Cashier & Invoicing', icon: <Receipt size={22} />, desc: 'High-speed counter POS with 80mm/58mm thermal receipts, GST tax invoicing, and instant WhatsApp PDF dispatch.' },
    { id: '07', title: 'Trade Schemes & Promotions', icon: <Gift size={22} />, desc: 'Buy 12+1 Free bonuses, volume slab discounts, and brand promotional offers automatically evaluated in cart.' },
    { id: '08', title: 'Shop Ledgers & Digital Khata', icon: <BookOpen size={22} />, desc: 'Double-entry customer khata, running balances, payment logs, and one-click PDF statements for retailers.' },
    { id: '09', title: 'Credit Recovery & Aging', icon: <Clock size={22} />, desc: '30/60/90+ days credit aging buckets, bad-debt prevention alerts, and exportable route recovery collection sheets.' },
    { id: '10', title: 'Salesman Targets & KPIs', icon: <Target size={22} />, desc: 'Set monthly revenue & carton targets per Booker. Track live progress bars, required daily run-rates, and commissions.' },
    { id: '11', title: 'Cash Book & Shift Handover', icon: <Wallet size={22} />, desc: 'Daily drawer float reconciliation, shift-end Z-Reports, cash-in/cash-out, and categorized petty expense vouchers.' },
    { id: '12', title: 'Gross Profit & Business BI', icon: <BarChart3 size={22} />, desc: 'True gross profit analytics (Revenue minus COGS), top-selling SKUs, category breakdowns, and executive PDF reports.' }
  ];

  const pricingTiers = [
    {
      name: 'Starter Distribution Suite',
      usdPrice: '$249',
      pkrPrice: 'Rs. 50,000',
      period: 'One-time license',
      badge: 'For Growing Wholesalers',
      popular: false,
      features: [
        'Complete POS Counter & Cashier terminal',
        'Booker Order App (up to 5 field agents)',
        'Warehouse Inventory & Minimum Stock alerts',
        'Khata Shop Ledgers & PDF Statements',
        'Thermal Receipt & WhatsApp PDF invoice printing',
        '1 Year Cloud Database Hosting & Backups',
        'Free Setup & Data Import Assistance'
      ]
    },
    {
      name: 'Custom Enterprise Fleet Edition',
      usdPrice: '$599',
      pkrPrice: 'Rs. 120,000',
      period: 'One-time turnkey license',
      badge: '★ Most Popular & Recommended',
      popular: true,
      features: [
        'Everything in Starter Suite +',
        'Unlimited Bookers & Field Salesmen',
        'Van Sales, Gate Passes & Evening Reconciliation',
        'Trade Schemes Engine (Buy X Get Y Free & Volume Slabs)',
        'Credit Recovery Aging Sheet (30/60/90+ Days)',
        'Salesman Targets & Incentive KPI Leaderboard',
        'Custom Brand Logo, Receipts & Domain Setup',
        'Customized to your exact distribution model in 3 days',
        'Dedicated VIP WhatsApp Support SLA'
      ]
    },
    {
      name: 'Full White-Label & Source Code',
      usdPrice: '$1,499',
      pkrPrice: 'Rs. 320,000',
      period: 'Full IP & Ownership',
      badge: 'For Tech Agencies & Large Chains',
      popular: false,
      features: [
        'Complete React, TypeScript & Vite Source Code',
        'Full Intellectual Property & Resale Rights',
        'Private Cloud / Self-Hosted Supabase Deployment',
        'Multi-Warehouse & Multi-Branch Architecture',
        'Bespoke feature development by senior engineering team',
        'Direct Developer API & Webhooks Access',
        'Lifetime updates & architectural advisory'
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-blue-600 selection:text-white">
      {/* Top Banner Navigation */}
      <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/select-role')}>
          <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center p-1.5 shadow-sm">
            <img src="/logo_transparent.png" alt="DMS" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="text-sm font-black tracking-tight text-white flex items-center gap-1.5">
              Distributor Management System
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                PRO
              </span>
            </div>
            <div className="text-[10px] text-slate-400 font-medium">Enterprise Wholesale & Route ERP</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Currency Toggle */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-xs font-bold">
            <button
              onClick={() => setCurrency('USD')}
              className={`px-2.5 py-1 rounded-md transition-all ${currency === 'USD' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              USD ($)
            </button>
            <button
              onClick={() => setCurrency('PKR')}
              className={`px-2.5 py-1 rounded-md transition-all ${currency === 'PKR' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              PKR (Rs.)
            </button>
          </div>

          <button
            onClick={() => navigate('/select-role')}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-800 hover:bg-slate-900 text-slate-300 transition-colors"
          >
            Launch System →
          </button>

          <button
            onClick={() => handleWhatsAppInquiry('Enterprise Solution', currency === 'USD' ? '$599' : 'Rs. 120,000')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 transition-all active:scale-95"
          >
            <MessageCircle size={14} />
            <span>Order Custom Build</span>
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 px-6 max-w-6xl mx-auto text-center overflow-hidden">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-bold mb-6 animate-pulse">
          <Sparkles size={13} />
          100% Custom Software Tailored to Your Distribution Fleet in 3 Days
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-tight max-w-4xl mx-auto">
          Control Bookers, Vans, Stock, Recovery & Ledgers From One System.
        </h1>

        <p className="text-lg sm:text-xl text-slate-400 mt-6 max-w-2xl mx-auto leading-relaxed">
          Engineered specifically for FMCG, Beverages, Confectionery, Pharma & General Wholesalers. Eliminate van inventory shrinkage, automate credit recovery, and streamline your field sales operations.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
          <button
            onClick={() => handleWhatsAppInquiry('Custom Build Consultation', 'Custom Quote')}
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-extrabold text-sm shadow-xl shadow-blue-500/25 flex items-center justify-center gap-2 transition-all active:scale-95"
          >
            <MessageCircle size={18} />
            <span>Get Custom Software Quote on WhatsApp</span>
          </button>

          <button
            onClick={() => navigate('/select-role')}
            className="w-full sm:w-auto px-8 py-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-bold text-sm flex items-center justify-center gap-2 transition-all"
          >
            <span>Try Live Interactive System</span>
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Trust Badges */}
        <div className="flex flex-wrap items-center justify-center gap-6 mt-12 text-xs text-slate-400 font-semibold border-t border-slate-900 pt-8">
          <span className="flex items-center gap-1.5"><CheckCircle2 size={15} className="text-emerald-400" /> Offline Booker PWA App</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 size={15} className="text-emerald-400" /> 80mm/58mm Thermal Printing</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 size={15} className="text-emerald-400" /> WhatsApp Direct PDF Dispatch</span>
          <span className="flex items-center gap-1.5"><CheckCircle2 size={15} className="text-emerald-400" /> Van Stock Gate Pass Audits</span>
        </div>
      </section>

      {/* 12 Modules Grid */}
      <section className="py-16 px-6 max-w-6xl mx-auto border-t border-slate-900">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-black text-white tracking-tight">
            The Complete 12-Module Distribution Suite
          </h2>
          <p className="text-slate-400 text-sm mt-2 max-w-xl mx-auto">
            Everything your distribution company needs to operate smoothly without manual registers or lost cash.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {modules.map(m => (
            <div
              key={m.id}
              className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 hover:border-blue-500/50 hover:bg-slate-900/90 transition-all duration-300 group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-11 h-11 rounded-xl bg-blue-600/10 border border-blue-500/20 text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                  {m.icon}
                </div>
                <span className="text-xs font-mono font-bold text-slate-500 group-hover:text-blue-400 transition-colors">
                  MODULE {m.id}
                </span>
              </div>
              <h3 className="text-base font-bold text-white mb-2">{m.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive ROI Calculator Lead Magnet */}
      <section className="py-16 px-6 max-w-4xl mx-auto">
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 border border-blue-500/30 rounded-3xl p-8 sm:p-12 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

          <div className="flex items-center gap-2.5 text-blue-400 text-xs font-bold uppercase tracking-wider mb-2">
            <Calculator size={16} /> Interactive Value & Leakage Estimator
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            How Much Is Manual Distribution Costing Your Business?
          </h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-2 mb-8">
            Most distribution businesses lose 3–5% of monthly revenue to van stock shrinkage, math errors, and unrecovered overdue shop debts.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-300 mb-2">
                  <span>Number of Delivery Vans / Bookers</span>
                  <span className="text-blue-400 font-mono text-sm">{vanCount} Units</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={25}
                  value={vanCount}
                  onChange={e => setVanCount(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-slate-300 mb-2">
                  <span>Estimated Monthly Turnover</span>
                  <span className="text-blue-400 font-mono text-sm">
                    {currency === 'USD' ? `$${(monthlyTurnover / 280).toLocaleString()}` : `Rs. ${monthlyTurnover.toLocaleString()}`}
                  </span>
                </div>
                <input
                  type="range"
                  min={500000}
                  max={20000000}
                  step={500000}
                  value={monthlyTurnover}
                  onChange={e => setMonthlyTurnover(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Calculated Output Box */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Estimated Monthly Losses Prevented</div>
                <div className="text-3xl font-black text-emerald-400 mt-1 font-mono">
                  {currency === 'USD' ? `$${estimatedLeakage.savings.toLocaleString()}` : `Rs. ${estimatedLeakage.savings.toLocaleString()}`}
                </div>
                <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                  By enforcing strict van gate passes and 30/60/90-day aging recovery, DMS typically recovers this capital within <strong>14 days of deployment</strong>.
                </p>
              </div>

              <button
                onClick={() => handleWhatsAppInquiry('ROI Inquiry', `${currency === 'USD' ? `$${estimatedLeakage.savings}` : `Rs. ${estimatedLeakage.savings}`}/mo savings`)}
                className="mt-6 w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all"
              >
                <MessageCircle size={15} />
                <span>Recover This Capital Now</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-6 max-w-6xl mx-auto border-t border-slate-900">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold mb-3">
            <DollarSign size={13} /> Transparent Wholesale Investment
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Choose Your Customized Distribution Package
          </h2>
          <p className="text-slate-400 text-sm mt-2 max-w-lg mx-auto">
            Available in both international USD and local Pakistani Rupee (PKR). No hidden fees. Tailored to your company within 72 hours.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {pricingTiers.map(tier => {
            const price = currency === 'USD' ? tier.usdPrice : tier.pkrPrice;
            return (
              <div
                key={tier.name}
                className={`rounded-3xl p-8 flex flex-col justify-between transition-all duration-300 relative ${
                  tier.popular
                    ? 'bg-gradient-to-b from-blue-950/60 to-slate-900 border-2 border-blue-500 shadow-2xl shadow-blue-500/20 scale-105 z-10'
                    : 'bg-slate-900/60 border border-slate-800'
                }`}
              >
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-400 mb-2">
                    {tier.badge}
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2">{tier.name}</h3>

                  <div className="my-6">
                    <span className="text-4xl font-black text-white font-mono">{price}</span>
                    <span className="text-xs text-slate-400 ml-2 font-medium">/ {tier.period}</span>
                  </div>

                  <div className="border-t border-slate-800/80 my-6" />

                  <ul className="space-y-3 text-xs text-slate-300">
                    {tier.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-800/60">
                  <button
                    onClick={() => handleWhatsAppInquiry(tier.name, price)}
                    className={`w-full py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                      tier.popular
                        ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 active:scale-95'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    <MessageCircle size={15} />
                    <span>Purchase & Deploy {tier.name.split(' ')[0]}</span>
                  </button>
                  <p className="text-[10px] text-center text-slate-500 mt-2">
                    Accepts Bank Wire, Raast, Stripe & EasyPaisa / JazzCash
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Developer & Architecture Credit Footer */}
      <footer className="border-t border-slate-900 py-12 px-6 max-w-6xl mx-auto text-center text-xs text-slate-500">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300">Distributor Management System</span>
            <span>•</span>
            <span>Commercial Enterprise Edition</span>
          </div>

          <div>
            Custom Software Engineered & Deployed by{' '}
            <a
              href="https://precisionqualityservices.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:underline font-bold"
            >
              Precision Quality Services
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
