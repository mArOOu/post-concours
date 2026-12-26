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
      return "ui-status-success";
    case "medium":
      return "ui-status-info";
    case "low":
      return "ui-status-warning";
    case "none":
      return "ui-status-neutral";
  }
}
