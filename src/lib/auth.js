import { cookies } from "next/headers";
import {
  COOKIE_NAMES,
  ROLE_HOME,
  SESSION_MAX_AGE,
  parseCookieHeader,
  signSession,
  verifySession,
} from "./session.js";
import { ApiError } from "./api.js";
import { connectDB } from "./db.js";
import User from "./models/User.js";
import Driver from "./models/Driver.js";
import Admin from "./models/Admin.js";
import "./models/Vehicle.js"; // register the model so `.populate("vehicle")` works in production route bundles

const MODELS = { user: User, driver: Driver, admin: Admin };

function cookieOptions() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: appUrl.startsWith("https://"),
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}

export async function createSession(role, account, { remember = true } = {}) {
  const token = await signSession({
    sub: String(account._id),
    role,
    name: account.name,
    email: account.email,
  });
  const store = await cookies();
  const options = cookieOptions();
  // "Keep me signed in" → persistent 7-day cookie. Otherwise a session cookie
  // that disappears when the browser closes.
  if (!remember) delete options.maxAge;
  store.set(COOKIE_NAMES[role], token, options);
  return token;
}

export async function destroySession(role) {
  const store = await cookies();
  store.set(COOKIE_NAMES[role], "", { ...cookieOptions(), maxAge: 0 });
}

export async function getServerSession(role) {
  const store = await cookies();
  const token = store.get(COOKIE_NAMES[role])?.value;
  const payload = await verifySession(token);
  if (!payload || payload.role !== role) return null;
  return payload;
}

export async function getSessionFromRequest(request, role) {
  if (!role || !COOKIE_NAMES[role]) return null;
  let token = null;
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) {
    token = authorization.slice(7).trim();
  } else {
    token =
      request.cookies?.get?.(COOKIE_NAMES[role])?.value ||
      parseCookieHeader(request.headers.get("cookie") || "")[COOKIE_NAMES[role]];
  }
  const payload = await verifySession(token);
  if (!payload || payload.role !== role) return null;
  return payload;
}

export async function getAnySession(request) {
  for (const role of ["user", "driver", "admin"]) {
    const session = await getSessionFromRequest(request, role);
    if (session) return session;
  }
  return null;
}

export async function getAnyAccount(request) {
  for (const role of ["user", "driver", "admin"]) {
    const session = await getSessionFromRequest(request, role);
    if (!session) continue;
    try {
      return await requireAccount(request, role);
    } catch {
      continue;
    }
  }
  return null;
}

export async function requireAccount(request, role) {
  const session = await getSessionFromRequest(request, role);
  if (!session) {
    throw new ApiError("Please sign in to continue.", 401);
  }
  await connectDB();
  const Model = MODELS[role];
  const account = await Model.findById(session.sub);
  if (!account) {
    throw new ApiError("Your session is no longer valid. Please sign in again.", 401);
  }
  if (account.status !== "active") {
    throw new ApiError(
      role === "admin"
        ? "This administrator account is disabled."
        : "Your account is suspended. Contact RYDORA support.",
      403,
    );
  }
  return { session, account };
}

export const requireUser = (request) => requireAccount(request, "user");
export const requireDriver = (request) => requireAccount(request, "driver");
export const requireAdmin = (request) => requireAccount(request, "admin");

export async function currentUser() {
  const session = await getServerSession("user");
  if (!session) return null;
  await connectDB();
  return User.findById(session.sub).lean();
}

export async function currentDriver() {
  const session = await getServerSession("driver");
  if (!session) return null;
  await connectDB();
  return Driver.findById(session.sub).populate("vehicle").lean();
}

export async function currentAdmin() {
  const session = await getServerSession("admin");
  if (!session) return null;
  await connectDB();
  return Admin.findById(session.sub).lean();
}

export function homeFor(role) {
  return ROLE_HOME[role] || "/";
}
