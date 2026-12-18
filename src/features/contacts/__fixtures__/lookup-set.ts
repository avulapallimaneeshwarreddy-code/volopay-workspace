/**
 * Ten SYNTHETIC lookup cases shaped like Tavily responses (invented people, pages and contact values, not real
 * data). Each case lists the hits a search would return, what must be extracted, and decoys that must NOT be.
 */
export interface Hit {
  url: string;
  title: string;
  content: string;
}
export interface LookupCase {
  company: string;
  domain?: string;
  hits: Hit[];
  /** Expected full names, in any order. */
  people: string[];
  /** Expected company-level facts; undefined means "must be absent". */
  linkedin?: string;
  website?: string;
  hq?: string;
  contactEmails?: string[];
}

const li = (slug: string, name: string, role: string, co: string): Hit => ({
  url: `https://www.linkedin.com/in/${slug}`,
  title: `${name} - ${role} - ${co} | LinkedIn`,
  content: `${name}. ${role} at ${co}.`,
});
const liCo = (slug: string, name: string, about: string): Hit => ({
  url: `https://www.linkedin.com/company/${slug}`,
  title: `${name} | LinkedIn`,
  content: about,
});

export const LOOKUP_SET: LookupCase[] = [
  {
    company: "Tata Consultancy Services",
    domain: "tcs.com",
    hits: [
      li("meera-iyer-tcs", "Meera Iyer", "Head of Payments", "Tata Consultancy Services"),
      li("dev-nair-tcs", "Dev Nair", "Director, Partnerships and Alliances", "Tata Consultancy Services"),
      liCo(
        "tata-consultancy-services",
        "Tata Consultancy Services",
        "Tata Consultancy Services delivers IT services and consulting worldwide. Headquarters: Mumbai, India",
      ),
    ],
    people: ["Meera Iyer", "Dev Nair"],
    linkedin: "https://www.linkedin.com/company/tata-consultancy-services",
    website: "https://tcs.com",
    hq: "Mumbai, India",
  },
  {
    company: "HDFC Bank",
    hits: [
      li("rohan-shah-hdfc", "Rohan Shah", "Head of Payments", "HDFC Bank"),
      {
        url: "https://www.hdfcbank.com/contact",
        title: "Contact HDFC Bank",
        content: "HDFC Bank customer line: +91 22 6160 6161. Business enquiries: partnerships@hdfcbank.com",
      },
      liCo("hdfc-bank", "HDFC Bank", "HDFC Bank is a private sector bank. Headquartered in Mumbai, Maharashtra"),
    ],
    people: ["Rohan Shah"],
    linkedin: "https://www.linkedin.com/company/hdfc-bank",
    website: "https://hdfcbank.com",
    hq: "Mumbai, Maharashtra",
    contactEmails: ["partnerships@hdfcbank.com"],
  },
  {
    company: "Reliance Industries",
    hits: [
      li("anita-rao-ril", "Anita Rao", "Vice President, Partnerships", "Reliance Industries"),
      // decoy: another company's company page must never become Reliance's LinkedIn
      liCo("reliance-jio-infocomm", "Jio Platforms", "Jio Platforms is a telecom company."),
    ],
    people: ["Anita Rao"],
  },
  {
    company: "Infosys",
    hits: [
      li("sanjay-pillai-infy", "Sanjay Pillai", "Head of Payments", "Infosys"),
      // decoy: person at a different employer
      li("kiran-das-other", "Kiran Das", "Head of Payments", "Infosyst Rivals Ltd"),
      // decoy: page listing two people with far-apart contact lines
      {
        url: "https://www.infosys.com/leadership",
        title: "Infosys leadership",
        content: `Sanjay Pillai, Head of Payments.${" Filler text.".repeat(30)} Leela Menon: leela.menon@infosys.com`,
      },
    ],
    people: ["Sanjay Pillai"],
    website: "https://infosys.com",
  },
  {
    company: "Zerodha",
    hits: [
      // nothing usable: unparseable profile, jobs page
      { url: "https://www.linkedin.com/in/someone-zerodha", title: "Someone | LinkedIn", content: "Works at Zerodha." },
      { url: "https://jobs.example.com/zerodha", title: "Zerodha jobs", content: "Hiring now." },
    ],
    people: [],
  },
  {
    company: "Razorpay",
    domain: "razorpay.com",
    hits: [
      li("nisha-kapoor-rzp", "Nisha Kapoor", "Director, Partnerships", "Razorpay"),
      {
        url: "https://razorpay.com/about",
        title: "About Razorpay",
        content:
          "Razorpay is a payments platform for businesses in India. Head office: Bengaluru, Karnataka. Call 2026 12 18 for the event.",
      },
    ],
    people: ["Nisha Kapoor"],
    website: "https://razorpay.com",
    hq: "Bengaluru, Karnataka",
  },
  {
    company: "Stripe",
    hits: [
      li("tom-reed-stripe", "Tom Reed", "Head of Payments", "Stripe"),
      {
        url: "https://stripe.com/contact/sales",
        title: "Contact Stripe",
        content: "Reach Stripe sales at sales@stripe.com. Tom Reed may also be reached at tom.reed@gmail.com",
      },
      liCo(
        "stripe",
        "Stripe",
        "Stripe builds economic infrastructure for the internet. Headquarters: San Francisco, California",
      ),
    ],
    people: ["Tom Reed"],
    linkedin: "https://www.linkedin.com/company/stripe",
    website: "https://stripe.com",
    hq: "San Francisco, California",
    contactEmails: ["sales@stripe.com"],
  },
  {
    company: "Microsoft",
    hits: [
      li("clara-wong-msft", "Clara Wong", "Director, Partnerships and Alliances", "Microsoft"),
      {
        url: "https://news.example.com/microsoft-clara-wong",
        title: "Microsoft names Clara Wong alliances lead",
        content:
          "Clara Wong, Director, Partnerships and Alliances at Microsoft, said: write to clara.wong@microsoft.com",
      },
    ],
    people: ["Clara Wong"],
    website: undefined,
  },
  {
    company: "Freshworks",
    hits: [
      li("arun-menon-fw", "Arun Menon", "Head of Payments", "Freshworks"),
      liCo("freshworks-inc", "Freshworks", "Freshworks makes customer engagement software."),
    ],
    people: ["Arun Menon"],
    linkedin: "https://www.linkedin.com/company/freshworks-inc",
  },
  {
    company: "TinyLedger",
    domain: "tinyledger.io",
    hits: [
      li("priya-s-tl", "Priya Sen", "Head of Partnerships", "TinyLedger"),
      {
        url: "https://tinyledger.io/",
        title: "TinyLedger",
        content: "Bookkeeping for small teams. Email hello@tinyledger.io or phone: +1 415 555 0134.",
      },
    ],
    people: ["Priya Sen"],
    website: "https://tinyledger.io",
    contactEmails: ["hello@tinyledger.io"],
  },
];
