export type MatchTierTone = "strong" | "good" | "medium" | "low";

export interface MatchTier {
  label: string;
  tone: MatchTierTone;
}

export function getMatchTier(score: number): MatchTier {
  if (score >= 80) {
    return { label: "Très bonne affinité", tone: "strong" };
  }
  if (score >= 65) {
    return { label: "Bonne affinité", tone: "good" };
  }
  if (score >= 50) {
    return { label: "Affinité moyenne", tone: "medium" };
  }
  return { label: "Peu adaptée", tone: "low" };
}

export function getMatchTierBadgeClass(tone: MatchTierTone): string {
  switch (tone) {
    case "strong":
      return "ui-status-success";
    case "good":
      return "ui-status-info";
    case "medium":
      return "ui-status-warning";
    case "low":
      return "ui-status-neutral";
  }
}
