import jwt, { JwtPayload, SignOptions } from "jsonwebtoken";

/* ================= TYPES ================= */

export interface TokenPayload {
  userId: string;
  role: "admin" | "sales";
  deviceId?: string;
}

export interface DecodedToken extends JwtPayload, TokenPayload {}

/* ================= CONFIG ================= */

const JWT_SECRET = process.env.JWT_SECRET || "your-super-secret-key-change-in-production";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "your-refresh-secret-key-change-in-production";

const ACCESS_TOKEN_EXPIRY = "7d"; // 7 days
const REFRESH_TOKEN_EXPIRY = "30d"; // 30 days

/* ================= GENERATE TOKENS ================= */

export function generateAccessToken(payload: TokenPayload): string {
  const options: SignOptions = {
    expiresIn: ACCESS_TOKEN_EXPIRY,
    algorithm: "HS256",
  };

  return jwt.sign(payload, JWT_SECRET, options);
}

export function generateRefreshToken(payload: TokenPayload): string {
  const options: SignOptions = {
    expiresIn: REFRESH_TOKEN_EXPIRY,
    algorithm: "HS256",
  };

  return jwt.sign(payload, JWT_REFRESH_SECRET, options);
}

export function generateTokenPair(payload: TokenPayload): {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
} {
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
    expiresIn: ACCESS_TOKEN_EXPIRY,
  };
}

/* ================= VERIFY TOKENS ================= */

export function verifyAccessToken(token: string): DecodedToken | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as DecodedToken;
    return decoded;
  } catch (err) {
    console.error("JWT Access Verification failed:", err);
    return null;
  }
}

export function verifyRefreshToken(token: string): DecodedToken | null {
  try {
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET) as DecodedToken;
    return decoded;
  } catch (err) {
    console.error("JWT Refresh Verification failed:", err);
    return null;
  }
}

/* ================= EXTRACT TOKEN FROM HEADER ================= */

export function extractTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader) return null;

  // Support "Bearer <token>" format
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return authHeader;
}

/* ================= DECODE TOKEN WITHOUT VERIFICATION ================= */

export function decodeToken(token: string): DecodedToken | null {
  try {
    return jwt.decode(token) as DecodedToken;
  } catch {
    return null;
  }
}
