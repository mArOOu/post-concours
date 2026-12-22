import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Timestamp } from "firebase-admin/firestore";
import { getFirebaseAdminDb } from "@/lib/firebase/admin";
import {
  CANONICAL_ATTRIBUTES,
  SPECIALTY_FORM_LABEL_TO_SLUG,
  type CanonicalAttributeId,
} from "@/src/constants/medmatchData";
import { computeWeightedAttributeScores } from "@/src/services/firestore/interviewAggregation";
import {
  createInterview,
  getInterview,
  listInterviews,
  updateInterview,
  type ResidentInterviewRecord,
  type ResidentRole,
} from "@/src/services/firestore/interviews";
import {
  createProfile,
  getProfile,
  updateProfile,
} from "@/src/services/firestore/profiles";
import { getSpecialty, updateSpecialty } from "@/src/services/firestore/specialties";

function parseCsv(content: string): string[][] {
  const clean = content.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField.trim());
      currentField = "";
    } else if (ch === "\r" && next === "\n") {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
      i += 1;
    } else if (ch === "\n" || ch === "\r") {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  return rows.filter((row) => row.some((cell) => cell.length > 0));
}

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getColumn(rowMap: Map<string, string>, patterns: string[]): string {
  for (const pattern of patterns) {
    const normPattern = normalizeHeader(pattern);
    for (const [header, val] of rowMap.entries()) {
      if (header === normPattern || header.includes(normPattern)) {
        if (val !== "") return val;
      }
    }
  }
  return "";
}

function parseScore(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 1 || num > 5) {
    return null;
  }
  return Math.round(num * 100) / 100;
}

function looksLikeInitials(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 8) return false;
  if (["non", "oui"].includes(trimmed.toLowerCase())) return false;
  return /^[A-Za-zÀ-ÿ](\.?\s?[A-Za-zÀ-ÿ]){1,3}\.?$/.test(trimmed);
}

function formatInitials(value: string): string {
  const upper = value.trim().toUpperCase();
  return upper.endsWith(".") ? upper : `${upper}.`;
}

function resolveRole(rawStatus: string): ResidentRole {
  const norm = normalizeHeader(rawStatus);
  if (norm.includes("assistant")) return "assistant";
  if (norm.includes("specialiste")) return "specialist";
  return "resident";
}

function slugifyFallback(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function resolveSpecialtySlug(label: string, otherLabel: string): string | null {
  if (!label) return null;
  if (normalizeHeader(label).startsWith("autre")) {
    return otherLabel ? slugifyFallback(otherLabel) : null;
  }
  if (SPECIALTY_FORM_LABEL_TO_SLUG[label]) {
    return SPECIALTY_FORM_LABEL_TO_SLUG[label];
  }
  const norm = normalizeHeader(label);
  for (const [key, slug] of Object.entries(SPECIALTY_FORM_LABEL_TO_SLUG)) {
    if (normalizeHeader(key) === norm) {
      return slug;
    }
  }
  return slugifyFallback(label);
}

const DIMENSION_HEADER_MATCHERS: Record<CanonicalAttributeId, string[]> = {
  lifestyle: ["1. equilibre vie", "equilibre vie professionnelle"],
  workHours: ["2. charge horaire", "penibilite des gardes"],
  stress: ["3. niveau de stress", "charge emotionnelle"],
  emergencies: ["4. frequence des situations d'urgence", "situations d'urgence"],
  procedures: ["5. aspect manuel", "gestes techniques et chirurgie"],
  patientContact: ["6. contact direct", "patients et leurs familles"],
  longTermFollowUp: ["7. suivi des patients", "au long cours"],
  intellectual: ["8. complexite diagnostique", "intensite intellectuelle"],
  income: ["9. potentiel de revenu", "potentiel de revenu en algerie"],
  privatePractice: ["10. facilite d'installation", "secteur prive"],
  jobDemand: ["11. demande et debouches", "marche algerien"],
  trainingQuality: ["12. qualite globale de la formation", "plateau technique"],
};

async function recalculateSpecialtyAggregates(dryRun: boolean) {
  const allInterviews = await listInterviews();
  const approved = allInterviews.filter((item) => item.approvalStatus === "approved");

  const grouped = new Map<string, ResidentInterviewRecord[]>();
  for (const interview of approved) {
    const specialtyId = interview.residentInfo?.specialtyId;
    if (!specialtyId) continue;
    const bucket = grouped.get(specialtyId) ?? [];
    bucket.push(interview);
    grouped.set(specialtyId, bucket);
  }

  for (const [specialtyId, interviews] of grouped.entries()) {
    const aggregatedScores = computeWeightedAttributeScores(interviews);

    const count = interviews.length;
    const confidence = Math.round(Math.min(1, count / 10) * 100) / 100;
    const interviewIds = interviews.map((i) => i.id);

    if (dryRun) {
      console.log(
        `[dry-run] Aggregate ${specialtyId}: ${count} approved interviews, confidence=${confidence}, scores=${JSON.stringify(aggregatedScores)}`,
      );
      continue;
    }

    const existingProfile = await getProfile(specialtyId);
    if (existingProfile) {
      await updateProfile(specialtyId, {
        algorithmVersion: "2.1.0",
        scores: aggregatedScores,
        confidence,
        numberOfResidents: count,
      });
    } else {
      await createProfile({
        id: specialtyId,
        specialtyId,
        algorithmVersion: "2.1.0",
        scores: aggregatedScores,
        confidence,
        numberOfResidents: count,
        updatedAt: Timestamp.now(),
      });
    }

    const specialty = await getSpecialty(specialtyId);
    if (specialty) {
      const mergedScores = {
        ...(specialty.attributeScores ?? {}),
        ...aggregatedScores,
      };
      await updateSpecialty(specialtyId, {
        attributeScores: mergedScores,
        residentInterviewIds: Array.from(
          new Set([...(specialty.residentInterviewIds ?? []), ...interviewIds]),
        ),
        source: "resident-survey",
        updatedBy: "import-form",
      });
    }
  }
}

const LEGACY_SPECIALTY_SLUG_ALIASES: Record<string, string[]> = {
  "chirurgie-viscerale": ["chirurgie-digestive"],
  oncologie: ["carcinologie-medicale"],
  "chirurgie-cardiovasculaire": ["chirurgie-thoracique-cv"],
};

function computeFormDocId(
  timestampRaw: string,
  idx: number,
  specialtyId: string,
  role: ResidentRole,
  wilaya: string,
  pros: unknown,
): string {
  const hashInput = `${timestampRaw || idx}|${specialtyId}|${role}|${wilaya}|${pros}`;
  return `form-${createHash("sha256").update(hashInput).digest("hex").slice(0, 16)}`;
}

async function main() {
  const args = process.argv.slice(2);
  const flagSet = new Set(args.map((a) => a.toLowerCase()));
  const approve = flagSet.has("--approve") || flagSet.has("approve");
  const dryRun = flagSet.has("--dry-run") || flagSet.has("dry-run");
  const overwrite = flagSet.has("--overwrite") || flagSet.has("overwrite");
  const csvArg = args.find(
    (a) =>
      !a.startsWith("--") &&
      a.toLowerCase() !== "approve" &&
      a.toLowerCase() !== "dry-run" &&
      a.toLowerCase() !== "overwrite",
  );

  if (!csvArg) {
    console.error(
      "Usage: npm run import:form -- <path-to-csv> [--approve] [--dry-run] [--overwrite]",
    );
    process.exit(1);
  }

  const resolvedPath = path.resolve(process.cwd(), csvArg);
  const rawCsv = await readFile(resolvedPath, "utf8");
  const rows = parseCsv(rawCsv);

  if (rows.length < 2) {
    console.log("CSV has no data rows.");
    return;
  }

  const headers = rows[0].map(normalizeHeader);
  const dataRows = rows.slice(1);
  const approvalStatus = approve ? "approved" : "pending-review";

  let imported = 0;
  let updated = 0;
  let skippedExisting = 0;
  let skipped = 0;

  for (let idx = 0; idx < dataRows.length; idx += 1) {
    const row = dataRows[idx];
    const rowMap = new Map<string, string>();
    headers.forEach((h, colIdx) => {
      rowMap.set(h, row[colIdx] ?? "");
    });

    const timestampRaw = getColumn(rowMap, ["horodateur", "timestamp"]);
    const specialtyRaw = getColumn(rowMap, ["quelle est votre specialite"]);
    const otherSpecialtyRaw = getColumn(rowMap, ["precisez votre specialite"]);
    const specialtyId = resolveSpecialtySlug(specialtyRaw, otherSpecialtyRaw);

    if (!specialtyId) {
      console.warn(`Row ${idx + 2}: skipped (unrecognized specialty "${specialtyRaw}").`);
      skipped += 1;
      continue;
    }

    const statusRaw = getColumn(rowMap, ["quel est votre statut actuel"]);
    const role = resolveRole(statusRaw);
    const wilaya = getColumn(rowMap, ["wilaya de formation"]);
    const hospital = getColumn(rowMap, ["etablissement"]);
    const gender = getColumn(rowMap, ["genre"]);
    const year =
      role === "resident"
        ? getColumn(rowMap, ["annee de residanat"])
        : getColumn(rowMap, ["annees d'exercice"]);

    const consentRaw = getColumn(rowMap, [
      "autorisez-vous la publication",
      "temoignage anonymise",
    ]);
    const consentNorm = normalizeHeader(consentRaw);
    const creditFieldRaw = getColumn(rowMap, ["prenom ou initiales"]);
    const isStrictAnonymous = consentNorm.startsWith("non");
    const allowCredit =
      consentNorm.includes("prenom") || consentNorm.includes("initiales");
    const autoInitialsCredit =
      !allowCredit && !isStrictAnonymous && looksLikeInitials(creditFieldRaw);
    const creditedName = allowCredit
      ? creditFieldRaw
      : autoInitialsCredit
        ? formatInitials(creditFieldRaw)
        : "";

    const normalizedScores: Record<string, number> = {};
    for (const attr of CANONICAL_ATTRIBUTES) {
      const val = getColumn(rowMap, DIMENSION_HEADER_MATCHERS[attr.id]);
      const parsed = parseScore(val);
      if (parsed !== null) {
        normalizedScores[attr.id] = parsed;
      }
    }

    const objectiveAnswers: Record<string, unknown> = {
      statusLabel: statusRaw,
      hoursPerWeek: getColumn(rowMap, ["heures de travail moyennes"]),
      gardesPerMonth: getColumn(rowMap, ["gardes par mois", "gardes ou d'astreintes"]),
      sleepOnGuard: getColumn(rowMap, ["sommeil moyen pendant une garde"]),
      residencyAutonomy: parseScore(
        getColumn(rowMap, ["autonomie et pratique reelle"]),
      ),
      yearsExperience: getColumn(rowMap, ["annees d'exercice"]),
      practiceSector: getColumn(rowMap, ["secteur d'exercice principal"]),
      fellowshipAbroadNeed: getColumn(rowMap, ["fellowship a l'etranger"]),
      dominantActivities: getColumn(rowMap, ["activites dominantes"]),
      ...(creditFieldRaw ? { creditFieldRaw } : {}),
    };

    const subjectiveAnswers: Record<string, unknown> = {
      overallRating: parseScore(getColumn(rowMap, ["note globale"])),
      wouldChooseAgain: getColumn(rowMap, ["si c'etait a refaire"]),
      typicalDay: getColumn(rowMap, ["journee type"]),
      pros: getColumn(rowMap, ["points forts"]),
      cons: getColumn(rowMap, ["points faibles"]),
      whoShouldAvoid: getColumn(rowMap, ["devrait eviter"]),
      advice: getColumn(rowMap, ["meilleur conseil"]),
      consentChoice: consentRaw,
    };

    const docId = computeFormDocId(
      timestampRaw,
      idx,
      specialtyId,
      role,
      wilaya,
      subjectiveAnswers.pros,
    );

    const residentInfo = {
      specialtyId,
      role,
      ...(wilaya ? { wilaya } : {}),
      ...(hospital ? { hospital } : {}),
      ...(year ? { year } : {}),
      ...(gender ? { gender } : {}),
      ...(creditedName ? { residentName: creditedName } : {}),
      ...(autoInitialsCredit ? { creditApproved: true } : {}),
    };

    if (dryRun) {
      console.log(
        `[dry-run] Row ${idx + 2} -> ${docId} (${specialtyId}, ${role}, scores=${Object.keys(normalizedScores).length}/12, status=${approvalStatus})`,
      );
      imported += 1;
      continue;
    }

    let existing = await getInterview(docId);
    let existingId = docId;
    if (!existing) {
      for (const legacySlug of LEGACY_SPECIALTY_SLUG_ALIASES[specialtyId] ?? []) {
        const legacyDocId = computeFormDocId(
          timestampRaw,
          idx,
          legacySlug,
          role,
          wilaya,
          subjectiveAnswers.pros,
        );
        const legacyMatch = await getInterview(legacyDocId);
        if (legacyMatch) {
          existing = legacyMatch;
          existingId = legacyDocId;
          break;
        }
      }
    }

    if (existing) {
      if (!overwrite) {
        skippedExisting += 1;
        continue;
      }
      await updateInterview(existingId, {
        residentInfo,
        objectiveAnswers,
        subjectiveAnswers,
        normalizedScores,
        approvalStatus: approve ? "approved" : existing.approvalStatus,
      });
      updated += 1;
    } else {
      await createInterview({
        id: docId,
        residentInfo,
        objectiveAnswers,
        subjectiveAnswers,
        normalizedScores,
        approvalStatus,
      });
      imported += 1;
    }
  }

  // Ensure Firestore client is initialized even on dry-run aggregate check
  getFirebaseAdminDb();
  await recalculateSpecialtyAggregates(dryRun);

  console.log(
    `Import complete${dryRun ? " (dry-run)" : ""}: ${imported} created, ${updated} updated, ${skippedExisting} existing untouched, ${skipped} skipped.`,
  );
}

main().catch((error) => {
  console.error("Form import failed.", error);
  process.exitCode = 1;
});
