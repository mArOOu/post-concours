export type EvidenceTone = "none" | "low" | "medium" | "high";

export interface EvidenceLevel {
  label: string;
  countLabel: string;
  tone: EvidenceTone;
}

export function getEvidenceLevel(count: number): EvidenceLevel {
  const safeCount = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;

  if (safeCount === 0) {
    return {
      label: "Estimation initiale",
      countLabel: "Aucun avis terrain pour l'instant",
      tone: "none",
    };
  }

  const countLabel = `Basé sur ${safeCount} avis`;

  if (safeCount <= 2) {
    return {
      label: "Données limitées",
      countLabel,
      tone: "low",
    };
  }

  if (safeCount <= 5) {
    return {
      label: "Confiance moyenne",
      countLabel,
      tone: "medium",
    };
  }

  return {
    label: "Bonne confiance",
    countLabel,
    tone: "high",
  };
}

export function getEvidenceBadgeClass(tone: EvidenceTone): string {
  switch (tone) {
    case "high":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "medium":
      return "border-sky-200 bg-sky-50 text-sky-800";
    case "low":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "none":
      return "border-border bg-muted/10 text-muted";
  }
}
