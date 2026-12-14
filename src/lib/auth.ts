import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { db } from "./db";

export type Role = "admin" | "moderator" | "booth" | "judge" | "participant";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

const COOKIE = "mcw_session";

function secret() {
  return new TextEncoder().encode(
    process.env.AUTH_SECRET || "dev-only-change-me-in-production-please"
  );
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function checkPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return {
      id: String(payload.id),
      name: String(payload.name),
      email: String(payload.email),
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}

/** Session plus a fresh role check against the database. */
export async function requireUser(roles?: Role[]): Promise<SessionUser | null> {
  const session = await getSession();
  if (!session) return null;
  const user = await db.user.findUnique({ where: { id: session.id } });
  if (!user) return null;
  const fresh: SessionUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Role,
  };
  if (roles && !roles.includes(fresh.role)) return null;
  return fresh;
}
