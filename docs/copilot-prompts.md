# GitHub Copilot Prompts — MedMatch Algeria (Sprint 1)

Use these prompts in order with GitHub Copilot Chat (Agent/Edit mode) inside `F:\Programming\post-concours`. Firestore and the canonical 12-dimension / 42-specialty data contract in `src/constants/medmatchData.ts` are already set up.

---

## Prompt 1 — Sprint 1A: Server-Side Admin Session Auth & Locking Down Server Actions

Paste this entire block into Copilot:

> Implement full server-side Firebase session-cookie authentication for `/admin` and lock down all Admin Server Actions in this Next.js 16 App Router project. Do not weaken `firestore.rules`.
>
> **1. Create `lib/auth/session.ts`:**
> - Export `ADMIN_SESSION_COOKIE = "__session"`.
> - Create `createAdminSessionCookie(idToken: string)`:
>   - First verify the token and `admins/{uid}` allowlist using `verifyAdminIdToken(idToken)` from `lib/auth/admin.ts`. Return `null` if unauthorized.
>   - Then call `getFirebaseAdminAuth().createSessionCookie(idToken, { expiresIn: 5 * 24 * 60 * 60 * 1000 })` (5 days) and return `{ sessionCookie, admin }`.
> - Create `getAdminSession(): Promise<AdminPrincipal | null>`:
>   - Read `ADMIN_SESSION_COOKIE` using `await cookies()` from `next/headers`. If missing, return `null`.
>   - Call `getFirebaseAdminAuth().verifySessionCookie(sessionCookie, true)` inside a `try/catch` (return `null` on error).
>   - Verify `await isFirebaseAdminUid(decoded.uid)` from `lib/auth/admin.ts`. Return `{ uid: decoded.uid, email: decoded.email ?? null }` or `null`.
> - Create `requireAdminSession(): Promise<AdminPrincipal>` for Server Actions and Server Components: calls `getAdminSession()`, and throws `new Error("Unauthorized: admin session required.")` if `null`.
> - Also create `requireAdminPageSession(): Promise<AdminPrincipal>` which calls `getAdminSession()` and calls `redirect("/admin/login")` from `next/navigation` if `null`.
>
> **2. Implement `app/api/auth/session/route.ts`:**
> - `POST`: Parse `{ idToken?: string }` from JSON body. Call `createAdminSessionCookie(idToken)`. If missing/invalid token return `401`, if not in `admins` allowlist return `403`, otherwise set the `ADMIN_SESSION_COOKIE` cookie (`httpOnly: true`, `secure: process.env.NODE_ENV === "production"`, `sameSite: "lax"`, `path: "/"`, `maxAge: 5 * 24 * 60 * 60`) and return `{ ok: true, uid, email }`.
> - `DELETE`: Clear `ADMIN_SESSION_COOKIE` (`maxAge: 0`, `path: "/"`) and return `{ ok: true }`.
> - `GET`: Call `getAdminSession()`. Return `{ authenticated: true, uid, email }` (`200`) or `{ authenticated: false }` (`401`).
>
> **3. Move Admin Route Protection Server-Side:**
> - Move all protected admin routes (`app/admin/page.tsx`, `specialties/`, `questions/`, `traits/`, `specialty-profiles/`, `scores/`, `resident-interviews/`, `faq/`, `settings/`, `analytics/`) under a Next.js route group `app/admin/(protected)/` (URL paths remain `/admin/...`), keeping `app/admin/login/page.tsx` outside `(protected)`.
> - Simplify `app/admin/layout.tsx` to just render `{children}`.
> - Create `app/admin/(protected)/layout.tsx` as an async Server Component that calls `const admin = await requireAdminPageSession()` BEFORE rendering `<AdminShell adminEmail={admin.email}>{children}</AdminShell>`.
> - Also add `await requireAdminPageSession()` at the top of `app/admin/(protected)/analytics/page.tsx` (and any other admin Server Component pages that query Firestore directly) so Next.js parallel layout/page rendering never fetches Firestore data for unauthenticated visitors.
>
> **4. Update `app/admin/login/page.tsx` & `src/features/admin/AdminShell.tsx`:**
> - In `app/admin/login/page.tsx`:
>   - After `signInWithEmailAndPassword(...)`, get `const idToken = await credential.user.getIdToken()`, `POST /api/auth/session` with `{ idToken }`.
>   - If `!response.ok`, immediately `await signOut(firebaseClientAuth)` and display the server error message (`"Admin access denied"` / invalid session) instead of redirecting.
>   - Only redirect (`router.replace("/admin"); router.refresh();`) once `/api/auth/session` returns `200`.
>   - Do NOT auto-redirect from `onAuthStateChanged` unless `GET /api/auth/session` confirms an active server session.
> - In `src/features/admin/AdminShell.tsx`:
>   - Accept `{ children, adminEmail }: { children: ReactNode; adminEmail?: string | null }`.
>   - Remove the client-only auth blocker (`onAuthStateChanged` redirect) since the server layout already enforces auth, and add a **Sign out** button in the header that calls `await fetch("/api/auth/session", { method: "DELETE" })`, `await signOut(firebaseClientAuth)`, and `router.replace("/admin/login"); router.refresh();`.
>
> **5. Lock down ALL 7 Admin Server Actions files:**
> - Add `await requireAdminSession();` as the very first line inside every exported `async function` in:
>   1. `app/admin/(protected)/specialties/specialtiesActions.ts`
>   2. `app/admin/(protected)/specialties/SpecialtyFormActions.ts`
>   3. `app/admin/(protected)/questions/questionsActions.ts`
>   4. `app/admin/(protected)/scores/scoresActions.ts`
>   5. `app/admin/(protected)/faq/faqActions.ts`
>   6. `app/admin/(protected)/resident-interviews/interviewsActions.ts`
>   7. `app/admin/(protected)/settings/settingsActions.ts`
> - Keep all existing `revalidatePath` calls working for the unchanged `/admin/...` URLs.
> - Run `npm run lint` and `npx tsc --noEmit` and fix any issues.

---

## Prompt 2 — Sprint 1B: Align Scoring Engine & Fix `/api/results` Bugs

Paste this entire block into Copilot after Prompt 1 is done:

> Update the scoring engine and results endpoints to match our locked 12-dimension (1–5 scale) data contract in `src/constants/medmatchData.ts` and fix all scoring bugs.
>
> **1. Refactor `src/services/firestore/scoring.ts`:**
> - Replace the outdated 6-dimension / 36-French-slug hardcoded `SPECIALTY_ATTRIBUTE_PROFILES` and `TRAIT_TO_ATTRIBUTE` with canonical 12-dimension support imported from `CANONICAL_ATTRIBUTES` and `ALGERIAN_SPECIALTIES` in `src/constants/medmatchData.ts` (keep a fallback lookup by `sp.slug` or `sp.id` from `ALGERIAN_SPECIALTIES` only if `sp.attributeScores` is missing).
> - Update `computeScoresWithQuestions` so:
>   - Question input accepts `{ id: string; traitIds?: string[]; weight?: number; reverseScored?: boolean; scaleMin?: number; scaleMax?: number; active?: boolean }`.
>   - Skip inactive questions (`question.active === false`).
>   - Fix reverse scoring so it uses the question's actual scale instead of hardcoded `6 - answer`:
>     `const min = question.scaleMin ?? 1; const max = question.scaleMax ?? 5; const oriented = question.reverseScored ? (min + max - answer) : answer;`
>   - Normalize every answer onto the `1`–`5` canonical axis before averaging into `userAttributes`:
>     `const normalized1to5 = max > min ? 1 + ((oriented - min) / (max - min)) * 4 : 3;`
>   - Handle `totalModelWeight <= 0` safely (avoid `NaN` / division by zero).
>   - Keep `maxPossibleDiff = totalModelWeight * 4` (since both `userAttributes` and specialty `attributeScores` are on `1`–`5`).
>   - Return `topAttributes` sorted by closeness/relevance (or top matching attributes) cleanly.
>
> **2. Create a shared active scoring model helper in `src/services/firestore/settings.ts`:**
> - Export `getActiveScoringModel(): Promise<ScoringModelRecord | null>`:
>   - Query `listScoringModels()`, return the first model where `active === true` (preferring `"baseline-v1"` if multiple are active, or falling back to `getScoringModel("baseline-v1")`).
>
> **3. Fix `app/api/results/[responseId]/route.ts`, `app/results/[responseId]/page.tsx`, and `app/admin/(protected)/analytics/page.tsx`:**
> - In all three files:
>   - Replace hardcoded `getScoringModel("baseline-v1")` with `getActiveScoringModel()`.
>   - Filter `specialties.filter((s) => s.active !== false)` before passing to `computeScoresWithQuestions`.
>   - In `app/api/results/[responseId]/route.ts` (currently line 33 omits `attributeScores`!), pass `attributeScores: s.attributeScores` in the mapped specialty objects just like `app/results/[responseId]/page.tsx` does.
> - Run `npm run lint` and `npx tsc --noEmit` and confirm zero errors.
