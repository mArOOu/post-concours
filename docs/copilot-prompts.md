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


---

# Sprint 3 — Refonte UI/UX 100% Français, Mobile-First, Zéro Jargon & Préparation Production

Run **Prompts 6, 7, and 8** in order with GitHub Copilot.

**Règles strictes de design & de texte pour toute l'interface publique :**
- **100 % Français** partout (HTML `lang="fr"`, titres, boutons, navigation, messages d'erreur, confidentialité, résultats).
- **Mobile-first (`375px+` d'abord) :** gros boutons tactiles (`min-h-12`), zéro tableau tassé sur mobile, barre de navigation fixe en bas sur téléphone (`md:hidden`), espacement propre.
- **Zéro jargon :** ne jamais écrire *MVP*, *Likert*, *Normalized*, *Algorithm*, *Scoring model*, *Admin shell*, *Trade-off*, *Traits*, *Snapshot*, ou des libellés bruts (`medical`, `patientContact`). Tout doit être clair et naturel pour un étudiant algérien en médecine après le concours.

---

## Prompt 6 — Sprint 3A: Shell Mobile-First Français, Navigation & Pages Accueil / À propos / Confidentialité / Erreurs

Paste this entire block into Copilot:

> Rebuild the public layout shell, navigation, home page, about page, privacy page, and error/not-found pages to be **100% French, mobile-first, and zero-jargon**. Keep `/admin/*` using its own admin layout (do NOT wrap `/admin/*` in the public navigation).
>
> **1. Update `app/layout.tsx`:**
> - Change `<html lang="en">` to `<html lang="fr">`.
> - Update `metadata`:
>   - `title`: `"MedMatch Algeria — Orientation post-concours de résidanat"`
>   - `description`: `"Trouvez la spécialité médicale faite pour vous en Algérie grâce à un test rapide et aux retours réels des résidents et spécialistes."`
>
> **2. Create reusable public navigation & shell in `src/components/layout/PublicShell.tsx`:**
> - `"use client"` navigation components + wrapper `{ children }: { children: ReactNode }`:
> - **Sticky top header (`bg-background/85 backdrop-blur-md border-b border-border`):**
>   - Left: clean `MedMatch Algeria` logo/wordmark linking to `/`.
>   - Desktop nav (`hidden md:flex`): `Accueil` (`/`), `Spécialités` (`/specialties`), `Comparer` (`/compare`), `À propos` (`/about`).
>   - Right CTA: `Faire le test` (`/questionnaire`, compact primary pill).
> - **Mobile bottom navigation bar (`fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface-elevated/95 backdrop-blur-lg md:hidden`):**
>   - 4 tap-friendly items (`min-h-14` with icon/dot + short French label, highlighted using `usePathname()`):
>     1. `Accueil` (`/`)
>     2. `Test` (`/questionnaire`)
>     3. `Spécialités` (`/specialties`)
>     4. `Comparer` (`/compare`)
> - **Compact footer:** Links to `À propos` (`/about`), `Confidentialité` (`/privacy`), and copyright `MedMatch Algeria`. **Do NOT include any link to `/admin`.**
> - Ensure main content inside `PublicShell` has `pb-24 md:pb-12` so the fixed mobile bottom bar never overlaps buttons or footers on phones.
>
> **3. Rebuild `app/page.tsx` completely (100% French, mobile-first, zero jargon):**
> - Wrap in `<PublicShell>`.
> - **Hero section:**
>   - Badge: `"Orientation post-concours · Algérie"`
>   - H1: `"Trouvez la spécialité qui correspond vraiment à votre vie."`
>   - Short 2-line subtitle: `"En 2 minutes, comparez les 42 spécialités du résidanat algérien selon votre rythme, vos envies et la réalité du terrain."`
>   - Primary full-width-on-mobile CTA (`w-full sm:w-auto`): `"Commencer le test (2 min)"` → `/questionnaire`
>   - Secondary CTA (`w-full sm:w-auto`): `"Explorer les 42 spécialités"` → `/specialties`
> - **3 simple step cards (*Comment ça marche ?*):**
>   1. `"1. Répondez à 12 questions"` — `"Vos priorités sur les gardes, la pratique, le contact patient et l'équilibre de vie."`
>   2. `"2. Découvrez vos meilleurs choix"` — `"Un classement clair des spécialités qui collent le plus à votre profil."`
>   3. `"3. Comparez et lisez les avis"` — `"Consultez les fiches, comparez deux spécialités côte à côte et lisez les retours du terrain."`
> - **Popular specialties grid (*Spécialités les plus consultées*):**
>   - Load active specialties from `listSpecialties()` (fallback to `ALGERIAN_SPECIALTIES` from `src/constants/medmatchData.ts`).
>   - Display 6 cards (preferring `cardiologie`, `radiologie`, `dermatologie`, `pediatrie`, `anesthesie-reanimation`, `chirurgie-generale` when present) where **every card is a clickable `<Link href={\`/specialties/\${sp.slug}\`}>`** showing name, French category label, and `shortSummary`.
> - **Remove ALL old placeholder/jargon elements:** no `"MVP"`, no `"50+ planned"`, no `"15 questions before early results"`, no `"—%"` empty bars, no `"Open admin shell"` button.
>
> **4. Rewrite `app/about/page.tsx`, `app/privacy/page.tsx`, `app/error.tsx`, and `app/not-found.tsx` in plain French:**
> - Wrap `about`, `privacy`, `error`, and `not-found` in `<PublicShell>` (except keep `error.tsx` safe as a client component with clean French copy: `"Une erreur est survenue"`, `"Réessayer"`, `"Retour à l'accueil"`).
> - `app/about/page.tsx`: Clear explanation of MedMatch Algeria's mission for Algerian medical students, zero mention of "MVP" or "hardening the engine".
> - `app/privacy/page.tsx`: Full French translation of the privacy notice (anonymous answers, no account required, shareable link visibility, 90-day retention).
> - `app/not-found.tsx`: Clear French 404 (`"Page introuvable"`, `"Retour à l'accueil"`).
>
> **5. Verify:**
> - Run `npm run lint` and `npx tsc --noEmit` and fix any errors.

---

## Prompt 7 — Sprint 3B: Refonte Mobile-First & 100% Français de `/questionnaire`, `/results/[responseId]`, `/specialties`, `/specialties/[slug]` et `/compare`

Paste this entire block into Copilot after Prompt 6 is done:

> Wrap `/questionnaire`, `/results/[responseId]`, `/specialties`, `/specialties/[slug]`, and `/compare` inside `<PublicShell>` from `src/components/layout/PublicShell.tsx` and rebuild their UI/UX to be **100% French, mobile-first, and completely jargon-free**.
>
> **1. Upgrade `app/questionnaire/page.tsx`:**
> - Translate all UI text to simple French:
>   - Title: `"Trouver ma spécialité"`
>   - Subtitle: `"Indiquez ce qui compte pour vous de 1 (pas du tout) à 5 (tout à fait)."`
>   - Progress: `"Étape X sur Y"`, `"X / Y réponses"`
>   - Buttons: `"Précédent"`, `"Suivant"`, `"Effacer mes réponses"`, `"Voir mes résultats"`, `"Enregistrement..."`
>   - Error & loading states in French (`"Chargement des questions..."`, `"Impossible d'enregistrer vos réponses. Veuillez réessayer."`).
> - **Mobile-first score buttons:**
>   - Render the 5 score buttons (`1` to `5`) in a crisp 5-column horizontal grid (`grid grid-cols-5 gap-2`) so all 5 buttons fit cleanly in one row on 375px phones with `h-12` tap targets.
>   - Labels below: `"1 · Pas du tout"` on left, `"5 · Tout à fait"` on right.
>   - Hide raw technical `category` badges if in English or translate them to clean French (`"Rythme de vie"`, `"Pratique"`, `"Clinique"`, `"Réflexion"`, `"Carrière"`, `"Algérie"`).
> - **Privacy checkbox on final step:** `"J'ai lu la politique de confidentialité et j'accepte l'enregistrement anonyme de mes réponses pour calculer mes résultats."` (linking `"politique de confidentialité"` to `/privacy`).
> - Keep `localStorage` draft persistence (`medmatch_questionnaire_draft_v1`), deterministic `q001`..`q012` sorting, and `POST /api/responses` unchanged.
>
> **2. Upgrade `app/results/[responseId]/page.tsx` & `CopyResultsLinkButton.tsx`:**
> - Translate everything to plain French:
>   - `CopyResultsLinkButton.tsx`: `"Copier le lien"`, `"Lien copié !"`, `"Impossible de copier le lien."`
>   - Page header: `"Vos résultats"`, `"Les spécialités qui vous correspondent le mieux"`, `"Basé sur vos réponses. Plus le score est élevé, plus la spécialité correspond à vos critères."`
>   - Top actions: `"Refaire le test"`, `"Toutes les spécialités"`, `"Copier le lien"`, `"Comparer mon top 2"`.
> - **Mobile-first Top 3 + Compact Rest:**
>   - Highlight the **Top 3** specialties (`#1`, `#2`, `#3`) as featured cards with rank badge, match `%`, readable French criterion labels (`attributeLabelMap`), alignment bar, and plain-French explanations:
>     - `"Point fort"` (when difference `<= 1`)
>     - `"Écart à noter"` (when difference `>= 2`, e.g. `"Vous : 5 · Spécialité : 2"`)
>     - Buttons: `"Voir la fiche"` and `"Comparer"`.
>   - Render specialties `#4` onward in a compact, clean list (or expandable `<details>` section `"Voir les autres spécialités (${results.length - 3})"`) with name, rank, `%`, and direct link so mobile scrolling stays fast and readable.
>
> **3. Upgrade `app/specialties/page.tsx`, `SpecialtiesExplorerClient.tsx`, & `app/specialties/[slug]/page.tsx`:**
> - Create a shared category label helper (e.g. `medical` → `"Médicale"`, `surgical` → `"Chirurgicale"`, `diagnostic` → `"Diagnostique"`, `other` → `"Autre"`) and use it instead of raw English category strings (`medical`, `surgical`, etc.) everywhere.
> - Translate all remaining English UI copy in `app/specialties/page.tsx` and `SpecialtiesExplorerClient.tsx` (`"Les spécialités du résidanat"`, `"Parcourez les 42 spécialités disponibles en Algérie..."`, `"Réinitialiser"`, `"Nom, domaine ou mot-clé..."`).
> - Translate all remaining English headings/buttons in `app/specialties/[slug]/page.tsx`:
>   - `"← Retour aux spécialités"`, `"Faire le test"`, `"En bref"`, `"Une journée type"`, `"Le résidanat"`, `"Mots-clés"`, `"Pathologies fréquentes"`, `"Points forts"`, `"Points faibles"`, `"Profil de la spécialité"`, `"Basé sur des avis terrain"` / `"Estimation initiale"`, `"Avis de résidents, assistants et spécialistes"`, `"Questions fréquentes"`, `"Comparer avec une autre spécialité"`.
>
> **4. Upgrade `app/compare/page.tsx` & `CompareClient.tsx`:**
> - Translate all headings, labels, and buttons to French (`"Comparer deux spécialités"`, `"Première spécialité"`, `"Deuxième spécialité"`, `"Inverser"`, `"Voir la fiche"`, `"Formation & points clés"`, `"Points forts"`, `"Points faibles"`).
> - **Mobile-first comparison rows:**
>   - On `< md`, display each of the 12 criteria as a clean stacked mobile card: criterion title at top, then Specialty A (`left.name` + bar + `X/5`) and Specialty B (`right.name` + bar + `X/5`) stacked underneath.
>   - On `md+`, keep the 3-column desktop comparison grid.
>
> **5. Verify:**
> - Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` and fix any errors.

---

## Prompt 8 — Sprint 3C: Real `/admin` Dashboard, Score Editor Consolidation & Launch Hardening

Paste this entire block into Copilot after Prompt 7 is done:

> Complete the admin polish, rate limiting, 90-day TTL retention, `.env.local.example`, and automated scoring tests for production launch.
>
> **1. Build a real `/admin` Dashboard (`app/admin/(protected)/page.tsx`):**
> - Call `await requireAdminPageSession()` at the top.
> - Fetch `listSpecialties()`, `listQuestions()`, `listResponses()`, and `listInterviews()` in parallel.
> - Render summary cards (Total spécialités actives, Questions actives, Réponses étudiants, Avis terrain approuvés / en attente) and an **État des données (Data health)** checklist alerting the admin when:
>   - Resident interviews have `approvalStatus === "pending-review"` (link to `/admin/resident-interviews`).
>   - Specialties still have `source !== "resident-survey"` (count of baseline estimates).
>   - Active questions are missing `traitIds` or have empty `questionText` (link to `/admin/questions`).
> - Add quick-action links to `/admin/specialties`, `/admin/specialty-profiles`, `/admin/resident-interviews`, and `/admin/analytics`.
>
> **2. Consolidate Duplicate Score Editor:**
> - Update `app/admin/(protected)/scores/page.tsx` to call `await requireAdminPageSession()` and `redirect("/admin/specialty-profiles")` from `next/navigation`, so `/admin/specialty-profiles` is the single canonical 12-dimension score editor.
>
> **3. Protect `POST /api/responses` & Enforce 90-Day Retention:**
> - In `src/services/firestore/responses.ts`:
>   - Add optional `expiresAt?: Timestamp` to `ResponseRecord`.
>   - In `createResponse()`, automatically set `expiresAt: Timestamp.fromMillis(Date.now() + 90 * 24 * 60 * 60 * 1000)` (90 days from creation, matching the `/privacy` notice and ready for a Firestore TTL policy on `responses.expiresAt`).
> - In `app/api/responses/route.ts`:
>   - Add a lightweight in-memory rate limiter keyed by client IP (`x-forwarded-for` first IP or `x-real-ip` fallback `"unknown"`): allow max **15 submissions per 10 minutes** per IP (cleaning expired map entries opportunistically). When exceeded, return HTTP `429` with `{ error: "Trop de soumissions récentes. Veuillez réessayer dans quelques minutes." }`.
>   - Return clear French error messages for invalid payloads/answers (`400`) and server failures (`500`).
>
> **4. Add `.env.local.example` & Scoring Unit Tests:**
> - Create `.env.local.example` with all keys required by `lib/firebase/env.ts` (`NEXT_PUBLIC_FIREBASE_API_KEY=`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID=`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=`, `NEXT_PUBLIC_FIREBASE_APP_ID=`, `FIREBASE_PROJECT_ID=`, `FIREBASE_CLIENT_EMAIL=`, `FIREBASE_PRIVATE_KEY=`), using empty placeholders only.
> - Create `scripts/test-scoring.ts` using `node:assert/strict` (no external test runner needed) testing `computeScoresWithQuestions` across:
>   1. Perfect match (`100%`) vs opposite preferences (`0%`).
>   2. Reverse scoring on `1–5` and `1–10` scales (`min + max - answer`).
>   3. Skipping `active: false` questions and sentinel `0` answers.
>   4. Merging partial Firestore `attributeScores` with canonical baseline scores.
>   5. Safe handling when `scoringModel.weights` is empty (`totalModelWeight === 0` returns `0`, never `NaN`).
> - Add `"test:scoring": "tsx scripts/test-scoring.ts"` to `package.json`.
>
> **5. Verify:**
> - Run `npm run test:scoring`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` and confirm all pass with zero errors.
