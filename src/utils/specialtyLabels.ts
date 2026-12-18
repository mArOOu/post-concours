const categoryLabels: Record<string, string> = {
  medical: "Médicale",
  surgical: "Chirurgicale",
  diagnostic: "Diagnostique",
  other: "Autre",
};

export function getSpecialtyCategoryLabel(category: string): string {
  return categoryLabels[category.toLowerCase()] ?? "Autre";
}
