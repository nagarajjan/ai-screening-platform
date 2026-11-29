---
name: screening-platform
description: Architecture and rules for building generic, domain-category and audience-driven conversational AI screening platforms with shareable audience links, two-stage validation, and analytical insight reports.
---

# Generic AI Screening & Diagnostic Platform Skill

## Core Architecture Rules
1. **100% Domain-Agnostic & Configuration-Driven:**
   - Never hardcode domain logic, form fields, or report options.
   - All agent behavior, validation rules, voice normalization maps, and report templates must read dynamically from the campaign's `CampaignBlueprint` JSON record.

2. **Two-Stage Participant Funnel (`/screen/[slug]`):**
   - **Stage 1 (Audience Gatekeeper):** Render structured pre-screen fields (`select`, `multi_select`, `boolean`, `numeric`, `regex_text`). Enforce `hard_stop` inclusion/exclusion rules immediately before starting the conversational interview.
   - **Stage 2 (Listen -> Normalize -> Validate -> Digest Loop):**
     - **Normalize:** Apply `asr_normalization_map` to spoken/typed input to fix domain acronyms without mutating `raw_input`.
     - **Validate:** Check the normalized answer against the active question's `validation_rule`. If incomplete, stay on the current question and ask one targeted clarifying follow-up.
     - **Digest & Record:** When valid, reply briefly summarizing the participant's key point to confirm understanding, persist structured JSON insights (`summary`, `entities`, `sentiment_flag`, `matched_signals`), and advance.
     - **Silence Handling:** In Voice mode, re-prompt politely up to 2 times on silence before closing gracefully and compiling partial results.

3. **Executive Report Structure (`/report/[sessionId]`):**
   - Must always render 5 distinct sections dynamically adapted to the campaign's `domain_category` and `audience_type`:
     1. Executive Verdict & Audience Fit Snapshot
     2. Positive vs. Negative Signal Matrix (with verbatim evidence)
     3. Category-by-Category Insight Breakdown (grouped by Owner's `insight_categories`)
     4. Strategic Recommendations with 3 Actionable Options & Progressive Roadmap
     5. Annotated Full Verbatim Transcript
