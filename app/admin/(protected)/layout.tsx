import type { ReactNode } from "react";
import { requireAdminPageSession } from "@/lib/auth/session";
import AdminShell from "@/src/features/admin/AdminShell";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const admin = await requireAdminPageSession();

  return <AdminShell adminEmail={admin.email}>{children}</AdminShell>;
}
