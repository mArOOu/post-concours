import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  isFirebaseAdminUid,
  verifyAdminIdToken,
  type AdminPrincipal,
} from "@/lib/auth/admin";
import { getFirebaseAdminAuth } from "@/lib/firebase/admin";

export const ADMIN_SESSION_COOKIE = "__session";

const SESSION_EXPIRES_IN_MS = 5 * 24 * 60 * 60 * 1000;

export async function createAdminSessionCookie(idToken: string) {
  const admin = await verifyAdminIdToken(idToken);

  if (!admin) {
    return null;
  }

  const sessionCookie = await getFirebaseAdminAuth().createSessionCookie(
    idToken,
    { expiresIn: SESSION_EXPIRES_IN_MS },
  );

  return { sessionCookie, admin };
}

export async function getAdminSession(): Promise<AdminPrincipal | null> {
  const sessionCookie = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;

  if (!sessionCookie) {
    return null;
  }

  let decoded;
  try {
    decoded = await getFirebaseAdminAuth().verifySessionCookie(
      sessionCookie,
      true,
    );
  } catch {
    return null;
  }

  if (!(await isFirebaseAdminUid(decoded.uid))) {
    return null;
  }

  return {
    uid: decoded.uid,
    email: decoded.email ?? null,
  };
}

export async function requireAdminSession(): Promise<AdminPrincipal> {
  const admin = await getAdminSession();

  if (!admin) {
    throw new Error("Unauthorized: admin session required.");
  }

  return admin;
}

export async function requireAdminPageSession(): Promise<AdminPrincipal> {
  const admin = await getAdminSession();

  if (!admin) {
    redirect("/admin/login");
  }

  return admin;
}
