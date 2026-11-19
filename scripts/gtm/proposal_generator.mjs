import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CRM_PATH = path.join(__dirname, 'leads_crm.json');
const PROPOSALS_DIR = path.join(__dirname, 'proposals');

if (!fs.existsSync(PROPOSALS_DIR)) {
  fs.mkdirSync(PROPOSALS_DIR, { recursive: true });
}

const crmData = JSON.parse(fs.readFileSync(CRM_PATH, 'utf8'));

export function generateCustomProposalHtml(lead) {
  const isUSD = lead.currency === 'USD';
  const priceDisplay = isUSD 
    ? (lead.target_tier === 'STARTER' ? '$249' : lead.target_tier === 'ENTERPRISE' ? '$599' : '$1,499')
    : (lead.target_tier === 'STARTER' ? 'Rs. 50,000' : lead.target_tier === 'ENTERPRISE' ? 'Rs. 120,000' : 'Rs. 320,000');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Custom Enterprise Proposal - ${lead.company_name}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 40px; color: #1e293b; background: #fff; line-height: 1.6; }
    .header { border-bottom: 2px solid #2563eb; padding-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
    .title { font-size: 26px; font-weight: 900; color: #0f172a; margin: 0; }
    .subtitle { font-size: 14px; color: #64748b; margin-top: 5px; }
    .meta-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 25px 0; display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
    .section-title { font-size: 16px; font-weight: 800; color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; margin-top: 30px; text-transform: uppercase; letter-spacing: 0.05em; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
    th { background: #f1f5f9; text-align: left; padding: 10px; font-weight: 700; border-bottom: 2px solid #cbd5e1; }
    td { padding: 12px 10px; border-bottom: 1px solid #e2e8f0; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #dbeafe; color: #1d4ed8; }
    .price-card { background: #0f172a; color: #fff; border-radius: 16px; padding: 25px; margin-top: 30px; text-align: center; }
    .price-value { font-size: 38px; font-weight: 900; color: #38bdf8; font-family: monospace; }
    .payment-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px; margin-top: 25px; font-size: 13px; color: #166534; }
    .footer { margin-top: 40px; font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 15px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">Bespoke Software Quotation & Scope</h1>
      <div class="subtitle">Custom Distributor Management System (DMS) Suite</div>
    </div>
    <div style="text-align: right;">
      <strong>Date:</strong> ${new Date().toLocaleDateString()}<br>
      <strong>Ref:</strong> PROP-${lead.id}-2026
    </div>
  </div>

  <div class="meta-box">
    <div>
      <strong>Client Enterprise:</strong> ${lead.company_name}<br>
      <strong>Contact Executive:</strong> ${lead.contact_person}<br>
      <strong>Location:</strong> ${lead.city}, ${lead.country}
    </div>
    <div>
      <strong>Industry Niche:</strong> ${lead.niche}<br>
      <strong>Fleet Capacity:</strong> ${lead.fleet_size} Delivery Vans / Bookers<br>
      <strong>Selected Tier:</strong> <span class="badge">${lead.target_tier} EDITION</span>
    </div>
  </div>

  <div class="section-title">Turnkey Custom Scope & Deliverables (3-Day Delivery)</div>
  <table>
    <thead>
      <tr>
        <th>Module</th>
        <th>Included Scope</th>
        <th>Delivery SLA</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>01. Offline Booker App (PWA)</strong></td>
        <td>Field order booking for ${lead.fleet_size} agents. Offline sync, GPS pinging, and instant stock check.</td>
        <td>Day 1</td>
      </tr>
      <tr>
        <td><strong>02. Van & Delivery Sales</strong></td>
        <td>Van loading gate passes, trip sheets, and evening stock & cash return reconciliation.</td>
        <td>Day 2</td>
      </tr>
      <tr>
        <td><strong>03. Trade Schemes & 12+1 Deals</strong></td>
        <td>Pre-configured wholesale bonus rules (12+1 free stock & volume slabs) applied automatically.</td>
        <td>Day 2</td>
      </tr>
      <tr>
        <td><strong>04. 30/60/90 Credit Aging Sheet</strong></td>
        <td>Automated shop khata with overdue debt buckets and WhatsApp payment collection run sheets.</td>
        <td>Day 3</td>
      </tr>
      <tr>
        <td><strong>05. Cashier POS & WhatsApp Invoices</strong></td>
        <td>58mm/80mm thermal receipt printing, GST tax compliance, and instant WhatsApp PDF receipts.</td>
        <td>Day 3</td>
      </tr>
      <tr>
        <td><strong>06. Cloud Setup & Training</strong></td>
        <td>Dedicated cloud database provisioning, custom logo branding, and staff onboarding.</td>
        <td>Day 3</td>
      </tr>
    </tbody>
  </table>

  <div class="price-card">
    <div style="text-transform: uppercase; letter-spacing: 0.1em; font-size: 12px; color: #94a3b8;">Total Turnkey Investment</div>
    <div class="price-value">${priceDisplay} ${lead.currency}</div>
    <div style="font-size: 13px; color: #cbd5e1; margin-top: 5px;">One-time permanent software license • Includes 1 year cloud database & updates</div>
  </div>

  <div class="payment-box">
    <strong>Payment & Deployment Instructions:</strong><br>
    ${lead.currency === 'USD' 
      ? `• International USD Stripe / Wire: Available upon invoice generation.<br>• Pay via credit card, PayPal, or international SWIFT wire.`
      : `• Local PKR Bank Wire / Raast: Instant bank transfer to primary company account.<br>• Advance: 50% on project kickoff, 50% on final turnkey deployment & sign-off.<br>• Micro-settlement options: Raast ID, EasyPaisa, JazzCash accepted.`
    }
  </div>

  <div class="footer">
    Engineered & Backed by <strong>Precision Quality Services</strong> (<a href="https://precisionqualityservices.vercel.app" style="color: #2563eb;">https://precisionqualityservices.vercel.app</a>)<br>
    Official Support WhatsApp: +92 331 7655552 • Valid for 14 Days from issuance
  </div>
</body>
</html>`;
}

export function generateAllProposals() {
  console.log(`Generating B2B proposals for high-priority leads...`);
  for (const lead of crmData.leads) {
    const html = generateCustomProposalHtml(lead);
    const outPath = path.join(PROPOSALS_DIR, `PROPOSAL_${lead.id}_${lead.company_name.replace(/[^a-zA-Z0-9]/g, '_')}.html`);
    fs.writeFileSync(outPath, html);
  }
  console.log(`Successfully generated ${crmData.leads.length} custom proposal documents in scripts/gtm/proposals/`);
}

generateAllProposals();
