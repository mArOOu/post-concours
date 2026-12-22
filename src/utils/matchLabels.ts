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
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "good":
      return "border-accent/25 bg-accent/10 text-accent";
    case "medium":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "low":
      return "border-border bg-muted/10 text-muted";
  }
}
