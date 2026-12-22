---
name: single-metric-display
description: >-
  Enforce the "one information shown once per screen" UI rule across QuizHub
  pages, cards, headers, and dashboards so the same metric, badge, or status is
  never rendered redundantly in multiple places on the same viewport.
---

# QuizHub Single-Representation UI Standard

Activate this skill whenever designing, building, or reviewing a page, dashboard, header, card, or status strip in `src/features/` or `src/app/`.

---

## 1. One Piece of Information, Shown Once

Never display the same metric, counter, status, or label multiple times in the same visible view.

- **Forbidden**:
  - Rendering the same streak in both a top summary card (`Your Streak: 1 Day`) and a separate pill/badge directly below it (`1 day streak`).
  - Repeating the same XP reward, difficulty badge, question count, or status tag in both a page header/pulse strip and an adjacent feature card when they describe the exact same item.
  - Duplicating identical summary counters in both a sidebar widget and the main content area visible side-by-side.
- **Required**:
  - Pick **one** canonical visual slot on the screen for each piece of information (e.g., the top KPI strip *or* the feature card—never both).
  - If an existing page already displays a metric in a summary card, remove or avoid adding a secondary pill/banner showing that same value.

---

## 2. Context-Matched Metric Semantics

Every displayed metric must match the scope of the page where it appears.

- On a domain-specific page (such as `/daily-challenge`), `"Your Streak"` must show **that domain's** streak (consecutive Daily Challenges completed), never an unrelated global counter (such as XP earned from regular quizzes or admin bonuses).
- If a metric is global across domains, label it explicitly for what it is (e.g., `"Activity Streak"` on Profile/Dashboard) and place it on global profile/overview surfaces rather than inside a single-feature page.

---

## 3. Allowed Exceptions

- **Responsive viewport swaps**: Rendering a mobile-only element (`sm:hidden`) paired with a desktop-only equivalent (`hidden sm:flex`) is allowed when only one is visible at any viewport width.
- **Summary vs. breakdown**: Showing an aggregate total alongside a detailed itemized table/chart is allowed when each surface provides distinct information rather than repeating the same scalar value.

---

## 4. UI Review Checklist

Before completing any page or component change:

1. Read the full page composition (`*Page.tsx` plus its child strips/cards) top-to-bottom and list every metric/badge shown to the user.
2. Confirm each scalar metric (streak, XP, rank, count, status) appears **at most once** per visible viewport.
3. Confirm each label accurately reflects the underlying data source without cross-domain confusion.
