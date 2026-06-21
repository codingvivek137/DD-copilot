import Anthropic from "@anthropic-ai/sdk";
import { getMockResult } from "./mockAiService.js";

const client = process.env.ANTHROPIC_API_KEY
  ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  : null;

// USE_MOCK_AI=true in .env → zero API cost, realistic fake responses
// Defaults to mock if no API key is set at all, so the app never crashes on a missing key.
const USE_MOCK = process.env.USE_MOCK_AI === "true" || !process.env.ANTHROPIC_API_KEY;

const MODE_INSTRUCTIONS = {
  full: "Produce a full due diligence report with sections: Executive Summary, Key Risks (HIGH/MED/LOW), Growth Opportunities, and Financial Highlights.",
  risk: "Focus entirely on risk identification. Categorize every risk as HIGH, MEDIUM, or LOW with evidence from the documents.",
  growth: "Identify and explain growth vectors, market opportunities, expansion signals, and competitive tailwinds.",
  exec: "Write a crisp executive summary for a board-level audience. Maximum 5 actionable takeaways.",
  financial: "Analyze financial health: revenue trends, gross/net margins, burn rate, debt load, key ratios. Flag every anomaly.",
  competitive: "Assess competitive positioning, defensible moats, market share signals, and threats from competitors.",
};

/**
 * Build the system prompt with actual document text
 */
const buildSystemPrompt = (documents, mode) => {
  const docContext = documents
    .map((doc, i) => {
      const textSnippet = doc.extractedText
        ? doc.extractedText.slice(0, 4000) // ~4k chars per doc
        : `[No text extracted for ${doc.originalName}]`;
      return `\n=== [DOC ${i + 1}] ${doc.originalName} (${doc.fileType}) ===\n${textSnippet}`;
    })
    .join("\n\n");

  return `You are DD·COPILOT — an elite AI financial and strategic analyst operating inside a secure due diligence platform.

LOADED DOCUMENTS (${documents.length} total):
${docContext}

ANALYSIS MODE: ${mode.toUpperCase()}
${MODE_INSTRUCTIONS[mode]}

RESPONSE FORMAT — Return ONLY valid JSON, zero markdown, zero preamble:
{
  "mode": "<mode>",
  "summary": "<2-3 sentence high-level takeaway>",
  "sections": [
    {
      "type": "risk|opportunity|summary|financial",
      "title": "<section title>",
      "severity": "high|medium|low|null",
      "items": [
        {
          "text": "<specific insight, 1-2 sentences, grounded in document content>",
          "source": "<exact document name>",
          "page": <page number or null>,
          "severity": "high|medium|low|null"
        }
      ]
    }
  ],
  "scoreCard": [
    { "label": "<metric name>", "value": "<metric value>", "color": "red|green|amber|cyan" }
  ],
  "confidence": <integer 0-100>,
  "processingNote": "<brief note on data quality or coverage>"
}

Rules:
- Every insight must cite the source document by exact name
- scoreCard must have exactly 3 items relevant to the mode
- Be specific and numerical where data exists
- confidence reflects how complete and consistent the source documents are`;
};

/**
 * Run analysis — uses mock data if USE_MOCK_AI=true, otherwise calls real Claude API
 */
export const runAnalysis = async ({ documents, mode, query }) => {
  const startTime = Date.now();

  // ── MOCK MODE: zero cost, instant, realistic fake data ──
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 900 + Math.random() * 700)); // simulate latency
    const result = getMockResult({ documents, mode, query });
    return {
      result,
      tokensUsed: 0,
      durationMs: Date.now() - startTime,
      mocked: true,
    };
  }

  // ── LIVE MODE: real Claude API call (costs tokens) ──
  const systemPrompt = buildSystemPrompt(documents, mode);

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2000,
    system: systemPrompt,
    messages: [{ role: "user", content: query }],
  });

  const rawText = response.content.map((c) => c.text || "").join("");
  const durationMs = Date.now() - startTime;
  const tokensUsed = response.usage?.input_tokens + response.usage?.output_tokens;

  let parsed;
  try {
    parsed = JSON.parse(rawText.replace(/```json|```/g, "").trim());
  } catch {
    // Graceful fallback if Claude returns non-JSON
    parsed = {
      mode,
      summary: rawText.slice(0, 500),
      sections: [
        {
          type: "summary",
          title: "Analysis Output",
          items: [{ text: rawText, source: "AI Analysis", page: null }],
        },
      ],
      scoreCard: [],
      confidence: 60,
      processingNote: "Returned in text mode (JSON parse failed).",
    };
  }

  return { result: parsed, tokensUsed, durationMs, mocked: false };
};

/**
 * Build default query if user didn't type one
 */
export const buildDefaultQuery = (mode, docCount) => ({
  full: `Run comprehensive due diligence on all ${docCount} document(s). Cover executive summary, risks, growth opportunities, and financial highlights.`,
  risk: `Identify and categorize all material risks across the ${docCount} document(s). Flag HIGH risks prominently.`,
  growth: `Extract growth signals, market opportunities, and expansion vectors from the ${docCount} document(s).`,
  exec: `Generate a concise executive summary of all ${docCount} document(s) for a senior decision-maker.`,
  financial: `Analyze financial health, key metrics, and anomalies across the ${docCount} document(s).`,
  competitive: `Assess competitive positioning, moats, and threats from the ${docCount} document(s).`,
}[mode] || `Analyze all ${docCount} document(s).`);
