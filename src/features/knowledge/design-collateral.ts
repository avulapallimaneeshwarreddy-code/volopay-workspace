/**
 * Screen proofs of the printed marketing pieces for the Design library.
 * Dependency-free on purpose: scripts/seed-design.mjs imports this file directly.
 * Descriptions were written from what is visible on each rendered PNG. No personal names, phone numbers or
 * emails from the visiting cards (or from the mock product screens) are stored in chunk text.
 */

export interface DesignProof {
  /** Source name inside the unpacked zip folder, and the object name in the bucket ({ws}/design/<file>). */
  file: string;
  title: string;
  /** Product / campaign tag (stored in assets.product). */
  product: string;
  tags: string[];
  description: string;
}

export const DESIGN_LIBRARY = "design";
export const DESIGN_BASE_TAGS = ["png", "screen-proof", "print"];
/** Words that must never appear in stored chunk text (card holders and mock demo-screen people). */
export const DESIGN_NAME_PATTERN =
  /Ashleeta|Jesudas|Rajith|Shaji|Rahul|Mehta|Verma|Arjun|Priya|Neha|Kapoor|Ananya|Karan|\+\d/;

const dark = "Dark (near-black) layout with the Volopay logo top left and a faint pixel-grid pattern top right.";

export const DESIGN_PROOFS: DesignProof[] = [
  {
    file: "flyer-front.png",
    title: "Company overview flyer, front (screen proof)",
    product: "Company overview flyer",
    tags: ["flyer", "overview"],
    description: `Screen proof, A4 portrait, front of the company overview flyer. ${dark} Headline: All-in-one platform for spend, payables and receivables, the last line in a coral-to-purple gradient. Four product blocks with pixel-style icons: Corporate cards, UPI wallet, Payables and Receivables, each with a one-line description. Below, a Trusted by 3,000+ finance teams strip of 18 customer logos in colour. A dotted world map marks the live markets (US, UK, UAE, India, Singapore, Australia) next to four numbers: 3,000+ finance teams, $1B+ in payments processed, $30M+ raised, 130+ countries; badges ISO 27001, PCI DSS and SOC 2. The bottom has the call to action Book a 30-minute demo, a QR code framed in a gradient border labelled Scan to book, sales@volopay.co and volopay.com.`,
  },
  {
    file: "flyer-back.png",
    title: "Company overview flyer, back (screen proof)",
    product: "Company overview flyer",
    tags: ["flyer", "overview"],
    description: `Screen proof, A4 portrait, back of the company overview flyer. ${dark} Three stacked sections with coloured lead words. Spend: Corporate cards and UPI, with UPI wallets, Corporate cards and Reimbursements, beside a composition of two phone screens and a black virtual RuPay card. Payables: Procure to pay, with a cropped web screenshot of an Invoices list on the left and six short blocks on the right (requests and POs, invoices read by AI, 3-way match, approvals, vendor checks, payments). Receivables: Contract to cash, a six-step list (contract, invoice, collections, dispute, cash application, ERP integration) beside a cropped Receivables dashboard with an aging bar and a Volo AI on a call card ending in a Promise to pay recorded banner. The footer carries sales@volopay.co and volopay.com.`,
  },
  {
    file: "folder-1-cover.png",
    title: "Welcome folder, front cover (screen proof)",
    product: "Welcome folder",
    tags: ["folder", "welcome", "cover"],
    description: `Screen proof of panel 1, the front cover of the welcome folder (portrait, shown without bleed or crop marks). Near-black background with a faint pixel grid, the Volopay logo top left and a large pixel-art circular V emblem built from white squares in the upper half. Headline at the bottom: All-in-one platform for spend, payables and receivables., with the second and third lines in the coral-to-purple gradient.`,
  },
  {
    file: "folder-2-inside-left.png",
    title: "Welcome folder, inside left (screen proof)",
    product: "Welcome folder",
    tags: ["folder", "welcome", "inside"],
    description: `Screen proof of panel 2, the inside left of the welcome folder. Near-black background with the pixel-grid pattern in the top right. Headline Trusted by 3,000+ finance teams. (gradient on the second line) over a grid of 20 customer logos in white or grey on black, four per row across five rows, including TVS, OYO, AirAsia, rapido, Urban Company, PORTER, ZETWERK, ISKCON, Elevation, BEARDO, Burger Singh, Pronto, atlan, polygon, CoinDCX, ANTLER, iPlanet and Millennium Hotels and Resorts.`,
  },
  {
    file: "folder-3-inside-right.png",
    title: "Welcome folder, inside right (screen proof)",
    product: "Welcome folder",
    tags: ["folder", "welcome", "inside"],
    description: `Screen proof of panel 3, the inside right of the welcome folder. The panel is a plain solid black page with no visible text, logo or artwork; it is the empty side that faces the inserts.`,
  },
  {
    file: "folder-4-pocket-flap.png",
    title: "Welcome folder, pocket flap (screen proof)",
    product: "Welcome folder",
    tags: ["folder", "welcome", "pocket"],
    description: `Screen proof of panel 4, the pocket flap of the welcome folder. Only the lower part carries artwork: a black angled shape (slanted on the left edge) on an otherwise white page. On it, a pixel-art V emblem on the left is joined by curved lines to four items on the right: a pixel card icon labelled Corporate cards, a pixel QR icon beside the UPI (Unified Payments Interface) logo, a document icon labelled Payables and a document icon labelled Receivables. The upper area is blank white, which is the die-cut area of the pocket.`,
  },
  {
    file: "folder-5-back-cover.png",
    title: "Welcome folder, back cover (screen proof)",
    product: "Welcome folder",
    tags: ["folder", "welcome", "cover"],
    description: `Screen proof of panel 5, the back cover of the welcome folder. Near-black background with the Volopay logo top left and the pixel-grid pattern top right. Headline: Make finance the easy part. (gradient on the second line). Bottom left is a QR code in a gradient frame with the Volopay V in its centre, next to Book a demo, the line Scan to book a walkthrough with our team., sales@volopay.co and volopay.com.`,
  },
  {
    file: "insert-01-sheet-1-front-at-a-glance.png",
    title: "Insert sheet 1 front: At a glance (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "overview"],
    description: `Screen proof of insert sheet 1, front. ${dark} Headline Spend, pay and get paid, on one platform. with a short intro paragraph about one login and one set of controls synced to the books. A two-by-two grid of the four products with pixel icons: Corporate cards, UPI wallet (with the UPI logo), Payables and Receivables, each with a short description. A footer band titled Volopay in numbers shows four figures: 3,000+ finance teams, 6 live markets and growing, $30M+ raised from global investors, $1B+ in payments processed.`,
  },
  {
    file: "insert-02-sheet-1-back-markets-and-backers.png",
    title: "Insert sheet 1 back: Markets and backers (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "markets", "investors"],
    description: `Screen proof of insert sheet 1, back. ${dark} Eyebrow Where we work and headline Built for finance teams, in 6 markets and growing. A paragraph says more than 3,000 finance teams run on Volopay across 6 markets and vendors can be paid in more than 130 countries. A dotted world map carries flag pins labelled United States, United Kingdom, UAE, India, Singapore and Australia. The lower part, Backed by investors and leaders from, shows eight logos: Y Combinator, ANTLER, Google, Rapyd, VentureSouq, Soma Capital, Jam Fund and Accial Capital.`,
  },
  {
    file: "insert-03-sheet-2-front-spend.png",
    title: "Insert sheet 2 front: Spend (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "spend", "upi", "cards"],
    description: `Screen proof of insert sheet 2, front. ${dark} Eyebrow Spend and headline Expense management for every employee. Two feature sections separated by rules. UPI wallets: a merchant QR card beside a phone screen showing a UPI payment of 640 rupees with a wallet budget bar and a within-limit tick, with the bullets Pay any UPI QR, A budget for every wallet and Spends synced to your books. Corporate cards: a phone Cards screen overlapped by a black virtual RuPay card, with the bullets Unlimited virtual cards, Limits by person, day or merchant and Freeze or unfreeze instantly. A footnote says UPI wallets and RuPay cards are for businesses in India.`,
  },
  {
    file: "insert-04-sheet-2-back-spend-features.png",
    title: "Insert sheet 2 back: Spend features and reimbursements (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "spend", "reimbursements"],
    description: `Screen proof of insert sheet 2, back. ${dark} Eyebrow Spend. Top: a photographed paper restaurant receipt tilted beside a phone New claim screen (bill photo, amount, category, policy check, Submitted, Approved and Paid back steps) with the heading Reimbursements and the bullets Claim with a photo of the bill, Checked against your policy and Paid back to their bank account. Middle: three columns, Before they spend (card limits, wallet budgets, approvals), As they pay (receipts, policy checks, claims) and At month end (auto-coding, ERP integration, paid back). Bottom: a cropped web Expenses dashboard with four summary tiles, filter chips for Cards, UPI and Reimbursements, and a table with Approved and Paid back statuses and a Synced to Tally badge.`,
  },
  {
    file: "insert-05-sheet-3-front-payables.png",
    title: "Insert sheet 3 front: Payables (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "payables"],
    description: `Screen proof of insert sheet 3, front. ${dark} Eyebrow Payables and headline Procure to pay, every bill checked. with an intro about every step running in Volopay. The left column is a six-step list with icons: Purchase request, Purchase order, Goods receipt, Invoice, 3-way match and Payment. The right side is a large cropped web Bills screen on a light background: Email, WhatsApp and Vendor portal source chips, and a table of vendors with amounts and status pills such as 3-way matched, Waiting for GRN, Pay on a date, Price mismatch and Paid.`,
  },
  {
    file: "insert-06-sheet-3-back-payables-checks.png",
    title: "Insert sheet 3 back: Payables checks (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "payables", "banks"],
    description: `Screen proof of insert sheet 3, back. ${dark} Eyebrow Payables and headline Vendor checks, before every payment. The left column lists five checks with icons: GST checks, TDS, MSME vendors, Penny drop and Duplicate bills. On the right is a cropped web Bill checks screen with taxable value, CGST, SGST and bill total and seven rows with green ticks and pills (Verified, Matched, Claimable, Applied, Flagged, Name match, Clear). The lower section, Connected banking, reads Pay straight from your own bank, followed by Connect accounts at banks including and five white bank logos: HDFC Bank, ICICI Bank, Axis Bank, YES Bank and IDFC FIRST Bank.`,
  },
  {
    file: "insert-07-sheet-4-front-receivables.png",
    title: "Insert sheet 4 front: Receivables (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "receivables"],
    description: `Screen proof of insert sheet 4, front. ${dark} Eyebrow Receivables and headline Receivables, on autopilot. with an intro about Volo AI doing the work from the signed contract to cash in the bank. Six short blocks in two rows: Contract import, Invoicing, Collections, Dispute management, Cash application and ERP integration. Below, a large cropped web Home dashboard on a light background with Outstanding, Collected and Paid on time cards (a donut and two sparklines), an Aging bar, a Volo AI activity checklist and an Overdue customers table with next-step pills.`,
  },
  {
    file: "insert-08-sheet-4-back-contracts-and-invoicing.png",
    title: "Insert sheet 4 back: Contracts and invoicing (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "receivables", "contracts", "invoicing"],
    description: `Screen proof of insert sheet 4, back. ${dark} Top half, Contracts: headline Bring in contracts from anywhere. with three short blocks (From the tools you use, Terms extracted by Volo AI, ERP integration). On the right, app icons for Salesforce, HubSpot, DocuSign, PandaDoc, Gmail, Outlook, Google Drive and Volopay feed lines into a Master Services Agreement card overlaid by a purple Extracted by Volo AI panel listing monthly fee, billing day, a PO with its expiry and the renewal date. Bottom half, Invoicing: headline Every invoice, created and sent for you. with an invoice card marked Created from contract, three Checked by Volo AI items, and four delivery channels: Email, Supplier portal, E-invoice and WhatsApp.`,
  },
  {
    file: "insert-09-sheet-5-front-collections.png",
    title: "Insert sheet 5 front: Collections (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "receivables", "collections"],
    description: `Screen proof of insert sheet 5, front. ${dark} Eyebrow Collections and headline Volo AI follows up and answers customers. Three light cards: Calls late payers (an AI call transcript with a waveform, a timer and a Promise to pay recorded bar), Answers customer emails (a Gmail reply with two PDF attachments) and Sends reminders on time (a WhatsApp reminder with a pay link and a reply). The footer is a five-step timeline, How Volo AI follows up on one invoice: 7 days before due email reminder, on the due date WhatsApp nudge, 2 days overdue follow-up email, 5 days overdue AI call, and Promise kept, paid and matched.`,
  },
  {
    file: "insert-10-sheet-5-back-disputes.png",
    title: "Insert sheet 5 back: Disputes (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "receivables", "disputes"],
    description: `Screen proof of insert sheet 5, back. ${dark} Eyebrow Disputes and headline Settle disputes with the proof attached. An intro says Volo AI pauses reminders, finds the signed terms and drafts a reply. Three steps: Reminders paused, Proof checked and Dispute resolved. Below is a large cropped web dispute screen: a red disputed-amount pill, a customer email quoted at the top, a purple-bordered Volo AI suggests card with a draft reply, an attached addendum PDF and Send reply and Edit buttons, and a What Volo AI checked list for the contract (green tick), the PO (red warning, never revised) and the invoice (green tick).`,
  },
  {
    file: "insert-11-sheet-6-front-cash-application.png",
    title: "Insert sheet 6 front: Cash application (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "receivables", "cash-application", "erp"],
    description: `Screen proof of insert sheet 6, front. ${dark} Eyebrow Cash application and headline Every payment, matched to its invoice. A flow diagram in three columns: Payments in (a virtual account credit, a Razorpay payment and a NEFT transfer, as white cards), a central Volo AI sparkle tile, and Invoices updated (a part-paid invoice with an extra amount flagged for review and two paid invoices) joined by coloured curves. The footer has an Exceptions for your team card (Volo AI flagged an amount, with a Review button) and a Posted to your ERP grid of six logos: Tally, Zoho Books, SAP, Oracle NetSuite, QuickBooks and Xero.`,
  },
  {
    file: "insert-12-sheet-6-back-reports.png",
    title: "Insert sheet 6 back: Reports (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "receivables", "reports"],
    description: `Screen proof of insert sheet 6, back. ${dark} Eyebrow Reporting and headline Every report, always up to date. An intro says standard receivables reports are ready from the first day and anything else can be asked of Volo AI in plain words. A large cropped web Reports screen shows a Volo AI prompt box with the query Billed vs still to bill, top five customers and a horizontal bar chart, suggestion chips (DSO by customer, Aging by collector, Revenue by product) and a Ready from day one grid of nine report tiles with mini charts: revenue by line item, days sales outstanding, receivables aging, disputes by reason, cash application, collector performance, renewals and expiring POs, credit notes and unbilled revenue.`,
  },
  {
    file: "insert-13-sheet-7-front-connected.png",
    title: "Insert sheet 7 front: Connected banks and books (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "integrations", "banks", "erp"],
    description: `Screen proof of insert sheet 7, front. ${dark} Eyebrow Connected and headline Your banks and your books, in one place. A hub diagram with a circular Volopay logo in the centre. Left column, Your banks, white tiles for HDFC Bank, ICICI Bank, Axis Bank, YES Bank, IDFC FIRST Bank and Volopay accounts. Right column, Your books, tiles for Tally, Zoho Books, SAP, Oracle NetSuite, QuickBooks and Xero. A bottom row of eight app icons: Gmail, Outlook, WhatsApp, Slack, DocuSign, Salesforce, HubSpot and Razorpay. Three captions: Connected banking, Your accounting system and Where your team works.`,
  },
  {
    file: "insert-14-sheet-7-back-working-with-volopay.png",
    title: "Insert sheet 7 back: Working with Volopay (screen proof)",
    product: "Product insert sheets",
    tags: ["insert-sheet", "process", "security"],
    description: `Screen proof of insert sheet 7, back. ${dark} Eyebrow Working with Volopay and headline Built around your process. An intro says the work is outcome-based. Four ruled rows with a large word on the left and one sentence on the right: Understand, Build, Go live and Expand. A Security and control row shows three badges, ISO 27001 (information security), PCI DSS (card data protection) and SOC 2 (independent audit). The footer has Book a demo, Make finance the easy part., sales@volopay.co, volopay.com and a QR code in a gradient frame labelled Scan to book.`,
  },
  {
    file: "visiting-card-1-front.png",
    title: "Visiting card design 1, front (screen proof)",
    product: "Visiting cards",
    tags: ["visiting-card", "stationery"],
    description: `Screen proof of the front of a landscape business card (1400 by 840 px, about 5:3). Near-black background with the white Volopay logo top left and a large pixel-art circular V emblem made of white squares on the right, fading into a grid of outlined squares. Bottom left: the cardholder name in large white text and the job title in small caps with a coral-to-purple gradient. This is a layout description only; the name and title are intentionally not recorded here.`,
  },
  {
    file: "visiting-card-1-back.png",
    title: "Visiting card design 1, back (screen proof)",
    product: "Visiting cards",
    tags: ["visiting-card", "stationery"],
    description: `Screen proof of the back of a landscape business card (1400 by 840 px). Near-black background with a dotted pattern in the upper right that fades from pink-purple dots into the dark. Bottom left: four contact lines, each with a small grey line icon (phone, email, website, LinkedIn), set in white. Bottom right: a white rounded square holding a black QR code. The contact details are intentionally not recorded here.`,
  },
  {
    file: "visiting-card-2-front.png",
    title: "Visiting card design 2, front (screen proof)",
    product: "Visiting cards",
    tags: ["visiting-card", "stationery"],
    description: `Screen proof of the front of a second landscape business card, same template as design 1: near-black background, white Volopay logo top left, large pixel-art circular V emblem on the right fading into an outlined-square grid, and at the bottom left the cardholder name in large white text with the job title in small gradient capitals. Only the layout is described; the name and title are intentionally not recorded here.`,
  },
  {
    file: "visiting-card-2-back.png",
    title: "Visiting card design 2, back (screen proof)",
    product: "Visiting cards",
    tags: ["visiting-card", "stationery"],
    description: `Screen proof of the back of the second landscape business card, same template as design 1: near-black background, a pink-purple dotted pattern fading in from the upper right, four contact lines with grey icons (phone, email, website, LinkedIn) at the bottom left, and a white rounded square with a black QR code at the bottom right. The contact details are intentionally not recorded here.`,
  },
];
