---
name: import-order
description: Enforce deterministic top-of-file import ordering and numbered priority groups across the Next.js/React frontend codebase. Bans mid-file imports, unorganized dependencies, and misplaced type/mock declarations.
---

# Frontend Import Ordering Standards

Use this skill whenever authoring, reviewing, or refactoring TypeScript and React code in the frontend. This skill guides AI agents to scan files, identify misplaced or mid-file imports, and reorganize them into deterministic, numbered priority groups.

---

## 1. Core Mandates for the Agent

1. **Zero Mid-File Imports (Strict Top-of-File Mandate)**:
   - **All** static `import` statements must reside in a single, consolidated block at the very top of the file.
   - **Forbidden**:
     - Declaring helper functions, variables, or constants above imports.
     - Declaring TypeScript `interface`, `type`, or `enum` declarations above imports.
     - Declaring test mocks (`vi.mock(...)`, `jest.mock(...)`, `const mockFn = vi.fn()`) above imports.
     - Interleaving `export { ... } from '...'` in the middle of imports.
   - **Permitted Before Imports**:
     - File directives: `"use client";` or `"use server";` (must be on line 1).
     - File-level license headers, JSDoc banners, or top-of-file comments.

2. **Deterministic Numbered Groups**:
   - Imports must be grouped strictly by their assigned group number (0 to 10).
   - Groups must appear in ascending numerical order.
   - Each group must be separated from adjacent groups by **exactly one blank line**.
   - No blank lines inside a single group.

3. **Internal Alphabetization**:
   - Within each group, sort imports alphabetically by module specifier.
   - Within import braces `{ ... }`, sort named imports alphabetically.

---

## 2. Numbered Priority Groups (Frontend)

When organizing or reviewing imports, categorize every import into one of these 11 numbered groups:

| Order | Group Category | Path Patterns & Identification |
|---|---|---|
| **0** | **File Directives** | `"use client";`, `"use server";` (Must be on line 1) |
| **1** | **Node.js Built-ins** | Native Node modules using `node:` scheme (`node:path`, `node:fs`, `node:crypto`, `node:process`) |
| **2** | **Core Framework** | React & Next.js core modules (`react`, `react-dom`, `next`, `next/navigation`, `next/link`, `next/image`, `next/headers`) |
| **3** | **Third-Party Libraries** | External npm dependencies (`@tanstack/*`, `zustand`, `lucide-react`, `zod`, `clsx`, `tailwind-merge`, `date-fns`, etc.) |
| **4** | **Internal Core, Config & Providers** | App infrastructure, client singletons, and providers (`@/core/*`, `@/config/*`, `@/providers/*`, `@/lib/*`) |
| **5** | **Feature Modules** | Domain features and feature hooks/services (`@/features/*`) |
| **6** | **UI Components** | Shared design system and layout components (`@/components/ui/*`, `@/components/layouts/*`, `@/components/*`) |
| **7** | **Shared Helpers, Utilities & Hooks** | Cross-feature utilities, formatters, and global hooks (`@/utils/*`, `@/hooks/*`, `@/shared/*`, `@/helpers/*`) |
| **8** | **Relative Imports** | Parent (`../`) and sibling (`./`) directory modules |
| **9** | **Type-Only Imports** | Explicit type imports (`import type { ... }`). Isolates types for clean compilation. |
| **10** | **Stylesheets & Side-Effects** | CSS/SCSS and side-effect imports (`import './styles.css';`). Placed last for proper style cascade. |

---

## 3. Agent Scanning & Audit Procedure

When tasked with scanning, checking, or fixing import order in a file or directory:

### Step 1: Scan for Mid-File Imports
Read the target file from top to bottom.
- Note line numbers of the first non-directive, non-comment code statement (such as `const`, `function`, `interface`, `type`, `class`, `vi.mock`, `describe`).
- If any static `import` appears after that statement, the file violates the top-of-file rule.
- To scan multiple files quickly across the project, run:
  ```bash
  grep -rnE "^import " src/ --exclude-dir=node_modules
  ```
  Inspect files where imports appear deep in the file (e.g. line 20+).

### Step 2: Extract All Static Imports
- Extract every static import (`import ... from '...'`, `import '...'`, and `import type { ... } from '...'`), including multiline imports.
- Do NOT extract dynamic `await import(...)` or `React.lazy(() => import(...))` calls inside functions.

### Step 3: Classify & Sort into Numbered Groups
- Assign each extracted import to its numbered group (0 to 10) according to the table above.
- Sort imports within each group alphabetically by source path.
- Sort named bindings inside `{ ... }` alphabetically.

### Step 4: Reassemble the Top-of-File Block
1. Place file directive (e.g., `"use client";`) on line 1, followed by a blank line.
2. Output each numbered group that contains imports in ascending order (1 through 10).
3. Insert **exactly one blank line** between different groups.
4. Insert **one blank line** after the final import group before the rest of the file begins.

### Step 5: Place Types, Mocks, and Code Below
- All `interface` and `type` definitions belong **below** the import block.
- In test files (`*.spec.ts`, `*.spec.tsx`), all `vi.mock(...)` calls belong **below** the import block.
- Verify with `read_file` or test execution that no syntax errors or broken references were introduced.

---

## 4. Canonical Examples & Patterns

### ❌ Violation Example 1: Interfaces Defined Above Imports
```tsx
// ❌ BAD: Interfaces declared before imports
"use client";

export interface UseAuditResult {
  before: null;
  after: string | null;
}

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";

export function AuditView() { ... }
```

```tsx
// ✅ GOOD: Imports grouped at top, interfaces below
"use client";

import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";

export interface UseAuditResult {
  before: null;
  after: string | null;
}

export function AuditView() { ... }
```

---

### ❌ Violation Example 2: Test Mocks Declared Above Imports
```tsx
// ❌ BAD: vi.mock declared before imports
import { render } from "@testing-library/react";

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: vi.fn(),
}));

import { ProtectedShell } from "./ProtectedShell";
import { useAuth } from "@/features/auth/hooks/use-auth";
```

```tsx
// ✅ GOOD: All imports first, mocks declared below
import { render } from "@testing-library/react";

import { ProtectedShell } from "@/app/(protected)/_components/ProtectedShell";
import { useAuth } from "@/features/auth/hooks/use-auth";

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: vi.fn(),
}));
```

---

### Canonical Full Frontend Layout
```tsx
"use client";

import path from "node:path";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useQuery } from "@tanstack/react-query";
import { Trophy, Users } from "lucide-react";
import { z } from "zod";

import { apiClient } from "@/lib/api/client";
import { useSocket } from "@/lib/realtime/useSocket";

import { useQuizAttempt } from "@/features/attempt/hooks/useQuizAttempt";
import { submitAnswer } from "@/features/quiz/services/quiz.service";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";

import { cn } from "@/utils/cn";
import { formatTimeRemaining } from "@/utils/formatters";

import { SubQuestionItem } from "../components/SubQuestionItem";
import { QuizStatusBar } from "./QuizStatusBar";

import type { QuizAttemptDto, QuestionViewModel } from "@/features/attempt/types";
import type { QuizStatusProps } from "./QuizStatusBar";

import "./quiz-interactive.css";

// --- Components, types, interfaces, and local logic follow below ---
```
