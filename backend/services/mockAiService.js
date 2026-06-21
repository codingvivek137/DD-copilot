/**
 * mockAiService.js
 * ────────────────────────────────────────────────────────────────────────
 * Generates realistic, document-aware fake analysis results so the app
 * is fully demoable with ZERO Anthropic API spend. Toggle with:
 *
 *   USE_MOCK_AI=true   in backend/.env
 *
 * Swap to live Claude calls anytime by setting USE_MOCK_AI=false
 * (and providing a real ANTHROPIC_API_KEY) — no other code changes needed.
 * ────────────────────────────────────────────────────────────────────────
 */

const RISK_BANK = [
  { text: "Customer concentration risk: top 3 clients represent a disproportionate share of revenue, creating renewal-cycle exposure.", severity: "high" },
  { text: "Elevated debt-to-equity ratio relative to sector median suggests reduced balance sheet flexibility.", severity: "high" },
  { text: "Key-person dependency identified in technical leadership with no documented succession plan.", severity: "medium" },
  { text: "Pending litigation disclosed in legal proceedings section could result in material liability.", severity: "medium" },
  { text: "Vendor contracts show short renewal windows, introducing supply continuity risk.", severity: "low" },
  { text: "Regulatory environment in the core market is tightening, with compliance costs trending upward.", severity: "medium" },
  { text: "Working capital cycle has lengthened over the trailing four quarters.", severity: "low" },
];

const OPPORTUNITY_BANK = [
  { text: "Recurring revenue mix has expanded year-over-year, improving forward revenue predictability.", severity: "low" },
  { text: "Total addressable market is expanding faster than current penetration rate, leaving runway for organic growth.", severity: null },
  { text: "Recent product launch shows early adoption metrics ahead of comparable historical launches.", severity: null },
  { text: "Gross margin trend is improving on the back of operating leverage and pricing discipline.", severity: "low" },
  { text: "Expansion into adjacent verticals is supported by existing infrastructure and minimal incremental capex.", severity: null },
  { text: "Customer retention metrics outperform sector benchmarks, indicating strong product-market fit.", severity: "low" },
];

const FINANCIAL_BANK = [
  { text: "Revenue grew year-over-year with margin expansion driven by operating cost discipline.", severity: "low" },
  { text: "Operating cash flow conversion remains healthy relative to reported net income.", severity: "low" },
  { text: "Burn rate has moderated over the past two reporting periods, extending runway.", severity: "low" },
  { text: "Accounts receivable days outstanding increased, warranting a closer look at collections.", severity: "medium" },
  { text: "EBITDA margin trails sector average, though the gap has narrowed in recent filings.", severity: "medium" },
];

const SCORE_PRESETS = {
  full: [
    { label: "Risk Score", value: "6.4/10", color: "amber" },
    { label: "Growth Index", value: "7.8/10", color: "green" },
    { label: "Overall Health", value: "B+", color: "cyan" },
  ],
  risk: [
    { label: "High Risks", value: "2", color: "red" },
    { label: "Medium Risks", value: "3", color: "amber" },
    { label: "Risk Score", value: "6.4/10", color: "amber" },
  ],
  growth: [
    { label: "TAM Growth", value: "+18% YoY", color: "green" },
    { label: "Retention", value: "94%", color: "green" },
    { label: "Growth Index", value: "7.8/10", color: "cyan" },
  ],
  exec: [
    { label: "Confidence", value: "82%", color: "cyan" },
    { label: "Key Risks", value: "2 High", color: "amber" },
    { label: "Recommendation", value: "Proceed", color: "green" },
  ],
  financial: [
    { label: "Revenue Growth", value: "+22% YoY", color: "green" },
    { label: "Gross Margin", value: "61%", color: "cyan" },
    { label: "Burn Rate", value: "Moderating", color: "amber" },
  ],
  competitive: [
    { label: "Moat Strength", value: "Moderate", color: "amber" },
    { label: "Market Share", value: "14%", color: "cyan" },
    { label: "Differentiation", value: "High", color: "green" },
  ],
};

const SUMMARY_BANK = {
  full: "The target company shows solid revenue momentum and improving margins, offset by customer concentration and balance sheet risks that warrant deeper diligence before close.",
  risk: "Two high-severity risks were identified — customer concentration and elevated leverage — alongside several medium-priority items requiring management clarification.",
  growth: "Growth signals are strong: expanding TAM, improving retention, and early traction on new product lines suggest meaningful upside if execution risk is managed.",
  exec: "Overall the opportunity merits proceeding to the next diligence phase, contingent on resolving customer concentration risk and validating the litigation disclosure.",
  financial: "Financial trends are directionally positive — revenue growth with margin expansion — though receivables and EBITDA margin lag sector benchmarks.",
  competitive: "The company holds a moderate but defensible market position, with differentiation strong enough to resist near-term competitive pressure.",
};

const pick = (arr, n) => {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
};

const attachSources = (items, documents) =>
  items.map((item) => ({
    ...item,
    source: documents.length
      ? documents[Math.floor(Math.random() * documents.length)].originalName
      : "Sample Document.pdf",
    page: Math.floor(Math.random() * 60) + 1,
  }));

/**
 * Build a mock structured result matching the exact schema the real
 * Claude prompt produces, so the frontend renders identically either way.
 */
export const getMockResult = ({ documents = [], mode = "full", query = "" }) => {
  const sections = [];

  if (mode === "full" || mode === "risk") {
    sections.push({
      type: "risk",
      title: "Key Risks",
      severity: "high",
      items: attachSources(pick(RISK_BANK, mode === "risk" ? 5 : 3), documents),
    });
  }

  if (mode === "full" || mode === "growth") {
    sections.push({
      type: "opportunity",
      title: "Growth Opportunities",
      severity: null,
      items: attachSources(pick(OPPORTUNITY_BANK, mode === "growth" ? 5 : 3), documents),
    });
  }

  if (mode === "full" || mode === "financial") {
    sections.push({
      type: "financial",
      title: "Financial Highlights",
      severity: "medium",
      items: attachSources(pick(FINANCIAL_BANK, mode === "financial" ? 5 : 3), documents),
    });
  }

  if (mode === "competitive") {
    sections.push({
      type: "opportunity",
      title: "Competitive Positioning",
      severity: null,
      items: attachSources(pick(OPPORTUNITY_BANK, 4), documents),
    });
    sections.push({
      type: "risk",
      title: "Competitive Threats",
      severity: "medium",
      items: attachSources(pick(RISK_BANK, 2), documents),
    });
  }

  if (mode === "exec") {
    sections.push({
      type: "summary",
      title: "Key Takeaways",
      severity: null,
      items: attachSources(pick([...RISK_BANK, ...OPPORTUNITY_BANK], 4), documents),
    });
  }

  return {
    mode,
    summary: SUMMARY_BANK[mode] || SUMMARY_BANK.full,
    sections,
    scoreCard: SCORE_PRESETS[mode] || SCORE_PRESETS.full,
    confidence: 75 + Math.floor(Math.random() * 18),
    processingNote: `[MOCK DATA] Simulated analysis across ${documents.length} document(s) — no API call made. Set USE_MOCK_AI=false in .env to use live Claude.`,
  };
};
