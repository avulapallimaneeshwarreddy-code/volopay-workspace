/**
 * Marketing collateral for the Product library (PMM guides + print-ready PDFs).
 * Dependency-free on purpose: scripts/seed-collateral.mjs imports this file directly.
 * PDF descriptions were written from what is visible on the rendered pages plus the confirmed
 * facts in the facts-and-names guide. No personal names are stored.
 */

export interface PdfCollateral {
  file: string;
  title: string;
  tags: string[];
  /** Chunks of plain-text description (heading -> text). */
  description: { section: string; text: string }[];
}

export const COLLATERAL_TAGS = ["marketing"];
export const COLLATERAL_PRODUCT = "Volopay platform";
/** Facts guide is the one internal guide cleared for external citation. */
export const EXTERNAL_MD = new Set(["facts-and-names.md"]);

export const PDF_COLLATERAL: PdfCollateral[] = [
  {
    file: "company-overview-flyer.pdf",
    title: "Company overview flyer",
    tags: ["marketing", "overview", "company", "flyer"],
    description: [
      {
        section: "Company overview flyer (2 pages, A4)",
        text: "Print-ready company overview flyer for Volopay. Page 1 is the front: the headline reads All-in-one platform for spend, payables and receivables. It lists four products: corporate cards (physical and virtual RuPay cards for every employee, each with its own limits), a UPI wallet for each employee to pay any shop or vendor inside the budget you set, payables (procure to pay in one flow, with orders, receipts and bills matched before anything is paid) and receivables (Volo AI invoices customers, follows up and matches every payment to its invoice). Use it as a first introduction when a partner or prospect wants context on what Volopay is.",
      },
      {
        section: "Front page proof points and call to action",
        text: "The front page says it is trusted by 3,000+ finance teams and shows customer logos in colour (including TVS Motor, OYO, AirAsia, Rapido, Urban Company, Porter, Zetwerk, ISKCON, Zoho, Beardo, BlueStone, Pronto, Atlan, Polygon, CoinDCX and Millennium Hotels and Resorts). A world map marks the live markets: US, UK, UAE, India, Singapore and Australia. Numbers shown: 3,000+ finance teams run on Volopay, $1B+ in payments processed, $30M+ raised from global investors, 130+ countries you can pay into. Security badges: ISO 27001, PCI DSS, SOC 2. The call to action is Book a 30-minute demo, with a QR code to book, sales@volopay.co and volopay.com.",
      },
      {
        section: "Page 2: spend, payables, receivables",
        text: "Page 2 walks through the platform in three blocks. Spend: corporate cards and UPI, with UPI wallets, corporate cards and reimbursements (snap the bill and the money goes back to the employee's bank). Payables, procure to pay: requests and POs, invoices read by AI from email, WhatsApp or the vendor portal, 3-way match, approvals with up to 5 levels routed by amount, department or vendor, vendor checks (penny drop, GSTIN, GSTR-2B and MSME on every bill) and payments from your own bank account in bulk, synced to your ERP. Receivables, contract to cash: contract, invoice, collections by email, WhatsApp and then an AI call, dispute handling, cash application and ERP integration. Phone and web product screens illustrate each block.",
      },
    ],
  },
  {
    file: "welcome-folder.pdf",
    title: "Welcome folder",
    tags: ["marketing", "welcome", "folder", "print"],
    description: [
      {
        section: "Welcome folder (5 pages, print layout)",
        text: "Print-ready presentation folder for Volopay. The cover shows the Volopay logo, a pixel-style V emblem on a dark background and the headline All-in-one platform for spend, payables and receivables. The inside spread opens with the trust statement Trusted by 3,000+ finance teams over a grid of customer logos knocked out to white (including TVS, OYO, AirAsia, Rapido, Urban Company, Porter, Zetwerk, ISKCON, Beardo, Pronto, Atlan, Polygon, CoinDCX, ANTLER, iPlanet and Millennium Hotels and Resorts).",
      },
      {
        section: "Pocket and back cover",
        text: "The pocket panel shows the Volopay emblem connected to four product icons: corporate cards, UPI, payables and receivables. The back cover reads Make finance the easy part, with a Book a demo call to action, a QR code to book a walkthrough with the team, sales@volopay.co and volopay.com. One panel in the print layout is a plain dark inside page. Useful as a leave-behind or welcome pack for meetings and events.",
      },
    ],
  },
  {
    file: "product-insert-sheets.pdf",
    title: "Product insert sheets",
    tags: ["marketing", "product-sheets", "cards", "upi", "payables", "receivables", "reimbursements", "banks", "erp"],
    description: [
      {
        section: "Product insert sheets (14 pages)",
        text: "Set of 14 print-ready insert sheets that slot into the welcome folder, one topic per sheet. Page 1: Spend, pay and get paid, on one platform, with Volopay in numbers (3,000+ finance teams run on Volopay, 6 live markets and growing, $30M+ raised from global investors, $1B+ in payments processed) and the four products. Page 2: Built for finance teams, in 6 markets and growing, a map of the live markets (United States, United Kingdom, UAE, India, Singapore, Australia), payments to vendors in more than 130 countries, and the investors and leaders who back Volopay (Y Combinator, Antler, Google, Rapyd, Venture Souq, Jam Fund, Accial, Soma Capital).",
      },
      {
        section: "Spend sheets",
        text: "Page 3: Expense management for every employee. UPI wallets (pay any shop by scanning a UPI QR, a budget for each wallet, spends synced to your books) and corporate cards (physical and virtual RuPay cards, unlimited virtual cards, limits by person, day or merchant, freeze or unfreeze instantly). Page 4: Reimbursements. Employees claim with a photo of the bill, claims are checked against policy, approved by a manager and paid back to the employee's bank, with card limits, receipts, wallet budgets, policy checks, auto-coding and ERP integration listed across the month.",
      },
      {
        section: "Payables sheets",
        text: "Page 5: Procure to pay, every bill checked. Purchase request, purchase order, goods receipt, invoice read by AI, 3-way match and payment from your own bank account on the due date. Page 6: Vendor checks before every payment: GST checks, TDS, MSME vendors, penny drop and duplicate checks; connected banking lets you pay straight from your own bank account, with banks including HDFC Bank, ICICI Bank, Axis Bank, YES BANK and IDFC FIRST Bank.",
      },
      {
        section: "Receivables sheets",
        text: "Page 7: Receivables, on autopilot. Volo AI reads the contract and issues invoices, follows up on collections, handles disputes, applies cash and posts to the ERP. Page 8: Bring in contracts from anywhere (Salesforce, HubSpot, DocuSign, PandaDoc, Gmail and more) with terms extracted by Volo AI and invoices created and sent for you. Page 9: Volo AI follows up and answers customers by email, WhatsApp and AI calls, on the invoice's schedule. Page 10: Settle disputes with the proof attached (contract, PO and invoice checked). Page 11: Every payment matched to its invoice, with exceptions flagged for the team and entries posted to the books.",
      },
      {
        section: "Reports, integrations and ways of working",
        text: "Page 12: Every report, always up to date, with receivables and billing dashboards ready from the first day. Page 13: Your banks and your books, in one place: connected banks on one side (HDFC Bank, ICICI Bank, Axis Bank, YES BANK, IDFC FIRST Bank) and accounting systems on the other (Tally, Zoho Books, SAP, Oracle NetSuite, QuickBooks, Xero), plus where teams work (Gmail, Outlook, WhatsApp, Slack, DocuSign, Salesforce, HubSpot, Razorpay). Page 14: Built around your process (understand, build, go live, expand), security and control badges (ISO 27001, PCI DSS, SOC 2) and the call to action Make finance the easy part, with a QR code to book a demo, sales@volopay.co and volopay.com.",
      },
    ],
  },
];

/** Remove personal names that appear in the source guides (company and mockup business names stay). */
export function scrubPersonalNames(md: string): string {
  return md
    .replace(/confirmed by Rajith on/g, "confirmed by the marketing team on")
    .replace(/\bRajith kept\b/g, "the team kept")
    .replace(/\bRajith confirmed\b/g, "Marketing confirmed")
    .replace(/Sahyadri Textiles and Rahul Mehta/g, "Sahyadri Textiles")
    .replace(/, contact \*\*Rahul Mehta\*\*/g, "")
    .replace(/^\|\s*Employee on cards\s*\|.*\n/gm, "")
    .replace(/Rahul Mehta · Sahyadri Textiles/g, "Sahyadri Textiles · INV-2041")
    .replace(/, Rahul Mehta/g, "")
    .replace(/Rahul Mehta, /g, "")
    .replace(/\bRahul Mehta\b/g, "a customer contact")
    .replace(/\bRahul Verma\b/g, "an employee");
}

export const PERSONAL_NAME_PATTERN = /Rajith|Rahul|Mehta|Verma/;

export function titleFromFilename(file: string): string {
  const base = file.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  return base.charAt(0).toUpperCase() + base.slice(1);
}
