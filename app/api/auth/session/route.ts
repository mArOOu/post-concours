import { NextResponse } from "next/server";
import { getAdminSession, createAdminSessionCookie, ADMIN_SESSION_COOKIE } from "@/lib/auth/session";

const SESSION_MAX_AGE_SECONDS = 5 * 24 * 60 * 60;

function isInvalidIdTokenError(error: unknown) {
  if (!error || typeof error !== "object" || !("code" in error)) {
    return false;
  }

  return [
    "auth/argument-error",
    "auth/id-token-expired",
    "auth/id-token-revoked",
    "auth/invalid-id-token",
    "auth/user-disabled",
    "auth/user-not-found",
  ].includes(String(error.code));
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  const idToken =
    body && typeof body === "object" && "idToken" in body
      ? body.idToken
      : undefined;

  if (typeof idToken !== "string" || !idToken) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  try {
    const result = await createAdminSessionCookie(idToken);

    if (!result) {
      return NextResponse.json(
        { error: "Admin access denied" },
        { status: 403 },
      );
    }

    const response = NextResponse.json({
      ok: true,
      uid: result.admin.uid,
      email: result.admin.email,
    });

    response.cookies.set(ADMIN_SESSION_COOKIE, result.sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return response;
  } catch (error) {
    if (isInvalidIdTokenError(error)) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    throw error;
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function GET() {
  const admin = await getAdminSession();

  if (!admin) {
    return NextResponse.json(
      { authenticated: false },
      { status: 401 },
    );
  }

  return NextResponse.json({
    authenticated: true,
    uid: admin.uid,
    email: admin.email,
  });
}
