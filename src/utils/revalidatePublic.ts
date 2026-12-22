import { revalidatePath } from "next/cache";

export function revalidatePublicPages(slug?: string) {
  revalidatePath("/");
  revalidatePath("/specialties");
  revalidatePath("/compare");
  revalidatePath("/about");
  if (slug) {
    revalidatePath(`/specialties/${slug}`);
  } else {
    revalidatePath("/specialties/[slug]", "page");
  }
}
