import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CRM_PATH = path.join(__dirname, 'leads_crm.json');
const DISPATCH_DIR = path.join(__dirname, 'dispatches');

if (!fs.existsSync(DISPATCH_DIR)) {
  fs.mkdirSync(DISPATCH_DIR, { recursive: true });
}

const crmData = JSON.parse(fs.readFileSync(CRM_PATH, 'utf8'));

export function generatePitch(lead) {
  const isUSD = lead.currency === 'USD';
  const priceDisplay = isUSD 
    ? (lead.target_tier === 'STARTER' ? '$249' : lead.target_tier === 'ENTERPRISE' ? '$599' : '$1,499')
    : (lead.target_tier === 'STARTER' ? 'Rs. 50,000' : lead.target_tier === 'ENTERPRISE' ? 'Rs. 120,000' : 'Rs. 320,000');

  const liveDemoUrl = 'https://distributormanagementsystem.vercel.app/landing';

  // Customized Angle Text
  let customValueHook = '';
  if (lead.niche.includes('Beverage') || lead.niche.includes('Confectionery')) {
    customValueHook = `We noticed your fleet of ${lead.fleet_size} delivery vans operates across ${lead.city}. Our system comes pre-configured with wholesale Trade Schemes (e.g., 12+1 free bonuses & volume slab pricing) plus Van Gate Pass loading sheets that eliminate evening stock discrepancies.`;
  } else if (lead.niche.includes('Pharma')) {
    customValueHook = `For pharmaceutical distribution in ${lead.city}, our system enforces 30/60/90+ day credit aging buckets, preventing overdue retailer debt before shipping new medicine stock.`;
  } else {
    customValueHook = `Tailored for ${lead.niche} wholesale operations in ${lead.city}. Bookers take orders offline on phone/tablet, while the warehouse reconciles van loading vs delivered receipts in real time.`;
  }

  // WhatsApp Pitch Message
  const whatsappPitch = `Salam ${lead.contact_person},\n\n` +
    `I am reaching out regarding *Distributor Management System (DMS)* for *${lead.company_name}*.\n\n` +
    `${customValueHook}\n\n` +
    `*Key Modules Ready in Your Build:*\n` +
    `[Verified] Offline Booker Mobile App (PWA)\n` +
    `[Verified] Van Loading Gate Passes & Evening Reconciliation\n` +
    `[Verified] Shop Ledgers (Khata) & 30/60/90-Day Credit Aging\n` +
    `[Verified] 80mm/58mm Thermal Receipts & WhatsApp PDF Invoicing\n` +
    `[Verified] Turnkey delivery & deployment in 3 days\n\n` +
    `*Custom Software Investment:* ${priceDisplay} (${lead.currency})\n` +
    `*Interactive Live Demo:* ${liveDemoUrl}\n\n` +
    `Would you like to review the live interactive demo on your phone today?`;

  // Professional Cold Email
  const emailPitch = {
    to: lead.email,
    subject: `Custom Distribution & Route ERP for ${lead.company_name} [${lead.fleet_size} Vans]`,
    body: `Dear ${lead.contact_person},

I hope this finds you well.

Managing wholesale distribution across ${lead.city} often comes with two expensive operational leaks:
1. Van inventory shrinkage between morning loading and evening return.
2. Uncollected retailer credit slipping past 60 to 90 days.

We have engineered the Distributor Management System (DMS) — a bespoke, 12-module distribution ERP that solves these bottlenecks permanently.

What makes this system unique for ${lead.company_name}:
• 100% Customized to your ${lead.niche} workflow within 72 hours.
• Offline Field App: Your bookers can take orders in weak cellular zones without data dropouts.
• Automated Trade Schemes: Pre-programmed for 12+1 bonuses and volume discounts.
• Van Gate Pass & Evening Cash Reconciliation: Every carton and rupee is accounted for.
• Built and supported with enterprise SLA by Precision Quality Services.

Investment: ${priceDisplay} ${lead.currency} (One-time turnkey license including 1 year cloud hosting, setup, and data migration).

You can test-drive the live system immediately without credentials:
${liveDemoUrl}

Let us know a convenient time this week for a 10-minute remote walkthrough, or reply directly on WhatsApp at +923317655552.

Best regards,

Enterprise Sales Team
Precision Quality Services
https://precisionqualityservices.vercel.app`
  };

  const cleanPhone = lead.phone.replace(/[^0-9]/g, '');
  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappPitch)}`;

  return {
    leadId: lead.id,
    company: lead.company_name,
    whatsappUrl,
    whatsappPitch,
    emailPitch
  };
}

export function runOutreachGeneration() {
  console.log(`Starting automated B2B outreach generation for ${crmData.leads.length} leads...`);
  const dispatches = [];

  for (const lead of crmData.leads) {
    const pitch = generatePitch(lead);
    dispatches.push(pitch);

    const outPath = path.join(DISPATCH_DIR, `${lead.id}_${lead.company_name.replace(/[^a-zA-Z0-9]/g, '_')}.json`);
    fs.writeFileSync(outPath, JSON.stringify(pitch, null, 2));
  }

  console.log(`Successfully generated ${dispatches.length} customized B2B sales dispatches in scripts/gtm/dispatches/`);
  return dispatches;
}

runOutreachGeneration();
