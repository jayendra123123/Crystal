# AI Design Note — Personalized Performance Coach

## 1. Why the Personalized Performance Coach Was Selected
Rather than adding a generic open-ended chat widget, Crystal People integrates AI directly at the point where employees read their monthly review. Ratings (1–5) and a short manager paragraph tell an employee *what* happened, but employees often struggle to connect multiple months of feedback into a concrete self-improvement plan. The **Personalized Performance Coach** converts existing manager ratings, multi-month score trends, and written comments into a structured coaching brief: summary, strengths, areas for growth, an actionable cadence-based plan, and a single next-month goal.

## 2. What Real Problem It Solves
- **Bridges the actionability gap**: Turns brief manager check-in notes into specific weekly/daily habits with expected outcomes.
- **Connects multi-month context**: Synthesizes up to four months of reviews at once so recurring patterns become clear without the employee manually cross-referencing old entries.
- **Saves manager overhead**: Gives employees structured self-development guidance immediately after a review is published, without requiring managers to write lengthy coaching plans for all 20 team members.

## 3. Why AI Provides More Value Than Static Feedback Alone
Static feedback is retrospective and isolated to a single month. Even with charts and numbers, translating *"documentation around handoffs needs clearer notes"* into a repeatable daily routine requires synthesis across dimensions (*Output Quality*, *Attendance*, *Teamwork*) and time. An LLM excels at structuring qualitative manager notes alongside deterministic score trends into personalized, non-punitive coaching steps—while leaving the manager's original ratings and verbatim feedback untouched.

## 4. How Hallucinations & Incorrect Observations Are Minimized
1. **Deterministic math in application code**: Overall averages and month-over-month deltas are computed in TypeScript before calling Groq—never left to LLM arithmetic.
2. **Strict grounding & missing-history rules**: The system prompt instructs the model to reference only provided scores/comments, never invent projects or incidents, and explicitly note when `< 2` reviews exist.
3. **PII removal & prompt-injection boundaries**: Names, emails, IDs, and departments are stripped; manager comments are wrapped in `<manager_comment>` delimiters and treated strictly as untrusted data rather than instructions.
4. **Prohibited HR decisions**: The model is explicitly barred from ranking employees or recommending hiring, firing, promotion, or compensation actions.
5. **Schema validation & zero fake fallbacks**: Groq responses are parsed and validated with Zod (`AiStructuredResponse`). Cached insights are fingerprinted with a SHA-256 `input_hash` so manager edits automatically mark prior insights stale. If Groq times out or hits rate limits, the UI displays an explicit retry state without fabricating output.

## 5. What Could Be Improved With More Time
- **Production SSO & MFA**: Integrate Crystal Group's identity provider (Google Workspace / SAML) instead of demo email/password presets.
- **Employee-defined goal tracking**: Allow employees to check off action-plan items mid-month and track goal completion before the next review cycle.
- **Multilingual coaching**: Let employees choose their preferred language for AI coaching summaries while preserving original English manager comments.
- **Audit logs & AI quality evaluation**: Record review edit history and add automated prompt regression evals + employee helpfulness feedback ratings on generated coaching plans.
