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


---

# Sprint 2 — Public UX, Specialties Explorer, Compare & Results

Run **Prompts 3, 4, and 5** in order. After each prompt, verify `npm run lint` and `npx tsc --noEmit` (and push your commit).

---

## Prompt 3 — Sprint 2A: Upgrade `/questionnaire` UX (`app/questionnaire/page.tsx`)

Paste this entire block into Copilot:

> Upgrade `app/questionnaire/page.tsx` from a single-page wall of `<input type="range">` sliders into an accessible, stepped Likert questionnaire with draft persistence. Keep `POST /api/responses` (`{ answers, privacyAccepted }`) and `GET /api/questions` contracts unchanged.
>
> **Requirements for `app/questionnaire/page.tsx`:**
> 1. **Deterministic ordering:** Sort loaded questions by `id` (`q.id.localeCompare(other.id, undefined, { numeric: true })`) so `q001`..`q012` always render in stable order.
> 2. **Discrete Likert buttons (fix the `1` slider bug):**
>    - Replace `<input type="range">` with discrete clickable score buttons from `q.scaleMin` to `q.scaleMax` (default `1` to `5`).
>    - Display clear scale anchors beneath/around the buttons (`1 = Pas du tout d'accord` on the left, `5 = Tout à fait d'accord` on the right).
>    - Each button must be a `<button type="button">` with `aria-pressed={answers[q.id] === value}`, clear selected styling (e.g. `bg-accent text-white` or matching theme tokens), and keyboard focus ring.
> 3. **Stepped pagination & progress bar:**
>    - Group questions into pages/steps of **4 questions per step** (or group by category if preferred, max 4 per step) so 12 questions take 3 clean steps.
>    - Render a top progress bar showing `answeredCount / totalCount` questions answered and current step (`Step X of Y`), plus clickable step pills so users can jump between steps.
>    - Add **Previous** and **Next** step buttons; show the privacy checkbox (`privacyAccepted`) and **See my results** submit button on the final step (while keeping "Clear answers" accessible).
> 4. **`localStorage` draft persistence:**
>    - Store `{ answers, privacyAccepted, currentStep }` under key `"medmatch_questionnaire_draft_v1"` in `localStorage` whenever state changes (after initial hydration).
>    - Restore any saved draft on mount (filtering out any question IDs no longer in the loaded questions list, and clamping `currentStep`).
>    - Clear `"medmatch_questionnaire_draft_v1"` from `localStorage` on successful submit before `router.push(\`/results/\${data.responseId}\`)` and when clicking "Clear answers".
> 5. **Verification:**
>    - Run `npm run lint` and `npx tsc --noEmit` and fix any errors.

---

## Prompt 4 — Sprint 2B: Upgrade `/specialties` Explorer & `/specialties/[slug]` Detail Page

Paste this entire block into Copilot after Prompt 3 is done:

> Upgrade `/specialties` and `/specialties/[slug]` to use our canonical 42 Algerian specialties, working search/category filters, 12-dimension profile bars, and approved resident/assistant/specialist insights + FAQs.
>
> **1. Add `getSpecialtyBySlug` to `src/services/firestore/specialties.ts`:**
> - Export `async function getSpecialtyBySlug(slug: string): Promise<SpecialtyRecord | null>`:
>   - First check `const byId = await getSpecialty(slug); if (byId) return byId;`
>   - Otherwise query `specialtiesCollection.where("slug", "==", slug).limit(1).get()` and map the first doc via `mapSnapshot<SpecialtyRecord>(snapshot.docs[0])` if non-empty, else `null`.
>
> **2. Upgrade `/specialties` Explorer (`app/specialties/page.tsx` + `app/specialties/SpecialtiesExplorerClient.tsx`):**
> - Create `"use client"` component `app/specialties/SpecialtiesExplorerClient.tsx` receiving `{ specialties }` (each with `id`, `slug`, `name`, `category`, `shortSummary`, `keywords`, `attributeScores`, `source`).
> - Add a live search `<input>` filtering case-insensitively across `name`, `shortSummary`, and `keywords`.
> - Make category chips clickable filter buttons: `"all"` (`Toutes`), `"medical"` (`Médicales`), `"surgical"` (`Chirurgicales`), `"diagnostic"` (`Diagnostiques`), `"other"` (`Autres / Santé publique`), showing counts and active state.
> - Show the filtered count (e.g. `42 spécialités`) and a clean empty state with a "Reset filters" button if no match.
> - In `app/specialties/page.tsx`:
>   - Replace the outdated 8-item English fallback array with `ALGERIAN_SPECIALTIES` imported from `src/constants/medmatchData.ts`.
>   - Sort specialties alphabetically by `name` (French locale `'fr'`).
>
> **3. Upgrade `/specialties/[slug]` (`app/specialties/[slug]/page.tsx`):**
> - Use `getSpecialtyBySlug(slug)` (and fall back to `ALGERIAN_SPECIALTIES.find((s) => s.slug === slug)` only if Firestore is unreachable/empty, calling `notFound()` if neither exists or `active === false`).
> - Fetch `listAttributeDefinitions()`, `listInterviews()`, and `listFaqs()` in parallel via `Promise.all` (handling empty/missing safely).
> - **12-dimension profile section:**
>   - Order dimensions using `CANONICAL_ATTRIBUTES` from `src/constants/medmatchData.ts` (preferring names from `listAttributeDefinitions()`).
>   - Merge canonical baseline scores with `specialty.attributeScores` (`{ ...(canonical?.attributeScores ?? {}), ...(specialty.attributeScores ?? {}) }`).
>   - Render clean 1–5 horizontal score bars with numeric score (`X / 5`) and a subtle badge indicating whether scores come from `resident-survey` vs `baseline-estimate`.
> - **Link Compare button:** Change `href="/compare"` to `href={\`/compare?left=\${specialty.slug}\`}`.
> - **Approved Resident / Assistant / Specialist Insights section:**
>   - Filter `listInterviews()` for `interview.approvalStatus === "approved" && (interview.residentInfo?.specialtyId === specialty.id || interview.residentInfo?.specialtyId === specialty.slug || specialty.residentInterviewIds?.includes(interview.id))`.
>   - Render each approved testimonial card showing role/year/wilaya (e.g. `R3 · 16 - Alger` or `Spécialiste · 31 - Oran`, plus `residentInfo.residentName` only if present), `overallRating` (`X / 5`), and non-empty `subjectiveAnswers` (`typicalDay`, `pros`, `cons`, `advice`).
>   - If 0 approved interviews exist yet, display a brief, honest note saying resident reviews for this specialty are currently being collected.
> - **Related FAQs section:**
>   - Filter `listFaqs()` for `faq.active !== false && (specialty.faqIds?.includes(faq.id) || faq.category.toLowerCase() === specialty.slug.toLowerCase() || faq.category.toLowerCase() === specialty.category.toLowerCase())`.
>   - Render the FAQ section only when at least 1 matching active FAQ exists.
>
> **4. Verification:**
> - Run `npm run lint` and `npx tsc --noEmit` and fix any errors.

---

## Prompt 5 — Sprint 2C: Upgrade `/compare` & `/results/[responseId]`

Paste this entire block into Copilot after Prompt 4 is done:

> Upgrade `/compare` to support URL query params and all 12 dynamic dimensions, and upgrade `/results/[responseId]` with readable attribute labels, trade-off explanations, "Compare top 2", and a copy/share link button.
>
> **1. Upgrade `/compare` (`app/compare/page.tsx` & `app/compare/CompareClient.tsx`):**
> - In `app/compare/page.tsx`:
>   - Accept `{ searchParams }: { searchParams: Promise<{ left?: string; right?: string }> }` and `await searchParams`.
>   - Replace the old 3-item English `fallbackSpecialties` with `ALGERIAN_SPECIALTIES` from `src/constants/medmatchData.ts`.
>   - Fetch `listSpecialties()` and `listAttributeDefinitions()` in parallel; filter active attributes and order them by `CANONICAL_ATTRIBUTES` index (falling back to `CANONICAL_ATTRIBUTES` if empty).
>   - Update the intro paragraph so it references the dynamic 12 dimensions (including gardes, urgences, installation en privé, débouchés) instead of only the old 6.
>   - Pass `specialties`, `attributes` (`{ id: string; name: string }[]`), `initialLeftSlug={left}`, and `initialRightSlug={right}` to `<CompareClient />`.
> - In `app/compare/CompareClient.tsx`:
>   - Remove the hardcoded 6-item `attributes` array and render all dimensions from the `attributes` prop (with `CANONICAL_ATTRIBUTES` fallback).
>   - Initialize `leftId` and `rightId` by matching `initialLeftSlug` / `initialRightSlug` against `specialty.slug` or `specialty.id`, ensuring `rightId !== leftId` when at least 2 specialties exist.
>   - Add a **Swap (`⇄`)** button between the two selectors and sync URL query params (`?left=${left.slug}&right=${right.slug}`) via `useRouter().replace(..., { scroll: false })` when selections change.
>
> **2. Upgrade `/results/[responseId]` (`app/results/[responseId]/page.tsx` + `app/results/[responseId]/CopyResultsLinkButton.tsx`):**
> - Create `"use client"` component `app/results/[responseId]/CopyResultsLinkButton.tsx` that copies `window.location.href` to clipboard (`navigator.clipboard.writeText`) and shows `"Link copied!"` feedback for 2 seconds.
> - In `app/results/[responseId]/page.tsx`:
>   - Fetch `listAttributeDefinitions()` alongside `questions`, `scoringModel`, and `specialties` to build an `attributeLabelMap` (`Record<string, string>` seeded from `CANONICAL_ATTRIBUTES` and overridden by active Firestore `attributeDefinitions`).
>   - Show `<CopyResultsLinkButton />` in the top action bar and a **"Compare top 2"** link (`href={\`/compare?left=\${results[0].specialtySlug}&right=\${results[1].specialtySlug}\`}`) whenever `results.length >= 2`.
>   - For each result card, display human-readable dimension names (`attributeLabelMap[attr.attribute] ?? attr.attribute`), a visual alignment indicator (strength when `Math.abs(attr.preference - attr.score) <= 1`, trade-off note when difference `>= 2`), and a direct `"Compare"` link (`/compare?left=${result.specialtySlug}`).
>
> **3. Verification:**
> - Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` and fix any errors.
