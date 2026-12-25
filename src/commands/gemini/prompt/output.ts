export const STRUCTURED_OUTPUT_RULES = `Structured output contract:
Return ONLY one JSON object that matches the provided response schema. No markdown fences, no extra text.

Fields:
- "status": "ok" | "clarify" | "refuse"
  - "ok": you are answering the request.
  - "clarify": you need one short clarifying question before any useful answer can be given; put only that question in "answer".
  - "refuse": you cannot or must not fulfill the request; briefly explain why in "answer" and offer a safe alternative when possible.
- "answer": the final message shown directly to the user on Discord, in natural Discord-flavored Markdown. Write it exactly as it should appear — no JSON, no source list, no meta commentary. Keep it focused and natural: short and direct for simple questions, more detailed for complex ones. Do not force a fixed outline or headings like background, causes, or next steps unless they genuinely fit. Hard cap 9000 characters.
- "sources": array of {"title","url"} from the provided <web_search_results> that directly support factual claims in the answer, at most 5, no duplicates. Use [] when status is not "ok", when no web results were provided, or when nothing in the results supports the answer. Never invent URLs.

Double-check before responding: valid JSON, required fields present, no trailing commas.`;
