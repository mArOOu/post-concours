import { redirect } from "next/navigation";
import { requireAdminPageSession } from "@/lib/auth/session";

export default async function AdminScoresPage() {
  await requireAdminPageSession();
  redirect("/admin/specialty-profiles");
}
