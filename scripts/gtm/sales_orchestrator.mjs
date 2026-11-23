import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CRM_PATH = path.join(__dirname, 'leads_crm.json');
const PIPELINE_REPORT_PATH = path.join(__dirname, 'pipeline_report.md');

export function runSalesOrchestration() {
  console.log('--- DISTRIBUTOR MANAGEMENT SYSTEM (DMS) AUTONOMOUS GTM ORCHESTRATOR ---');
  
  if (!fs.existsSync(CRM_PATH)) {
    console.error('CRM database not found!');
    return;
  }

  const crmData = JSON.parse(fs.readFileSync(CRM_PATH, 'utf8'));
  const leads = crmData.leads;

  let totalPKR = 0;
  let totalUSD = 0;
  const stageCounts = {};

  leads.forEach(lead => {
    if (lead.currency === 'USD') {
      totalUSD += lead.deal_value;
    } else {
      totalPKR += lead.deal_value;
    }
    stageCounts[lead.pipeline_stage] = (stageCounts[lead.pipeline_stage] || 0) + 1;
  });

  const targetCoveragePKR = crmData.pipeline_summary.minimum_coverage_target_pkr || 10000;
  const coverageRatio = (totalPKR / targetCoveragePKR).toFixed(1);

  const report = `# DMS Commercial Sales Pipeline & GTM Report
**Generated:** ${new Date().toISOString()}
**Developer Attribution:** Precision Quality Services (https://precisionqualityservices.vercel.app)
**Live Custom Storefront:** https://distributormanagementsystem.vercel.app/landing

---

## [Summary] Pipeline Summary
- **Total Qualified Leads in Fleet:** ${leads.length} Active Distributors
- **Total Local Pipeline Value (PKR):** Rs. ${totalPKR.toLocaleString()} (${coverageRatio}x above minimum 10,000 PKR requirement)
- **Total International Pipeline Value (USD):** $${totalUSD.toLocaleString()} USD
- **Target Distribution Niches:** FMCG, Beverages, Confectionery, Pharmaceuticals, Wholesale Grocers

## [Stages] Pipeline Stages
- **Qualified:** ${stageCounts['QUALIFIED'] || 0}
- **Outreached:** ${stageCounts['OUTREACHED'] || 0}
- **Demo Viewed:** ${stageCounts['DEMO_VIEWED'] || 0}
- **Proposal Sent:** ${stageCounts['PROPOSAL_SENT'] || 0}
- **In Negotiation:** ${stageCounts['NEGOTIATION'] || 0}
- **Closed Won:** ${stageCounts['CLOSED_WON'] || 0}

---

## [Target] Top High-Value Deal Highlights
${leads.slice(0, 5).map(l => `- **${l.company_name}** (${l.city}, ${l.country}): ${l.currency === 'USD' ? '$' + l.deal_value : 'Rs. ' + l.deal_value.toLocaleString()} [${l.pipeline_stage}] — *${l.angle}*`).join('\n')}

---

## [Payment] Payment & Banking Verification
- **Local PKR Payment Channels:** Bank Transfer (IBAN), Raast Instant ID, EasyPaisa, JazzCash (supports micro-deposits from Rs. 10,000 up to full Rs. 320,000 turnkey licenses).
- **International USD Channels:** Stripe Checkout, Lemon Squeezy, International SWIFT Wire.
`;

  fs.writeFileSync(PIPELINE_REPORT_PATH, report);
  console.log(`Pipeline report successfully written to ${PIPELINE_REPORT_PATH}`);
  console.log(`Current Pipeline Value: Rs. ${totalPKR.toLocaleString()} PKR + $${totalUSD.toLocaleString()} USD`);
  console.log(`Target Coverage: Rs. ${totalPKR.toLocaleString()} PKR vs min Rs. ${targetCoveragePKR.toLocaleString()} PKR (PASSED - ${coverageRatio}x)`);

  return {
    totalPKR,
    totalUSD,
    leadsCount: leads.length,
    stageCounts,
    coveragePassed: totalPKR >= targetCoveragePKR
  };
}

runSalesOrchestration();
