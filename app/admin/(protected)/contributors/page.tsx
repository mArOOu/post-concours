import { requireAdminPageSession } from "@/lib/auth/session";
import { listContributors } from "@/src/services/firestore/contributors";
import ContributorsClient from "./ContributorsClient";

export default async function AdminContributorsPage() {
  await requireAdminPageSession();

  const contributors = (await listContributors()).sort((a, b) =>
    a.name.localeCompare(b.name, "fr"),
  );
  const serialized = contributors.map((item) => ({
    id: item.id,
    name: item.name,
    role: item.role,
    handle: item.handle,
    profileUrl: item.profileUrl,
    contributionType: item.contributionType,
    active: item.active !== false,
  }));

  return <ContributorsClient contributors={serialized} />;
}
