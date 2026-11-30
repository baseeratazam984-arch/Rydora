import { SignJWT, jwtVerify } from "jose";

export const COOKIE_NAMES = {
  user: "rydora_user",
  driver: "rydora_driver",
  admin: "rydora_admin",
};

export const ROLE_HOME = {
  user: "/app",
  driver: "/driver",
  admin: "/admin",
};

export const ROLE_LOGIN = {
  user: "/login",
  driver: "/driver/login",
  admin: "/admin/login",
};

export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secret() {
  const value =
    process.env.JWT_SECRET ||
    "rydora-development-secret-please-set-JWT_SECRET-in-env-file-0123456789";
  return new TextEncoder().encode(value);
}

export async function signSession(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("rydora")
    .setAudience("rydora-app")
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), {
      issuer: "rydora",
      audience: "rydora-app",
    });
    return payload;
  } catch {
    return null;
  }
}

export function parseCookieHeader(header = "") {
  return header.split(";").reduce((acc, part) => {
    const index = part.indexOf("=");
    if (index === -1) return acc;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) acc[key] = decodeURIComponent(value);
    return acc;
  }, {});
}
