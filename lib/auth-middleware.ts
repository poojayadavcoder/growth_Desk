/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { extractTokenFromHeader, verifyAccessToken, DecodedToken } from "./jwt";
import { unauthorizedResponse, forbiddenResponse } from "./api-response";

/* ================= TYPES ================= */

export interface AuthenticatedRequest extends NextRequest {
  user?: DecodedToken;
}

type RouteHandler = (
  req: AuthenticatedRequest,
  context?: { params: Promise<Record<string, string>> }
) => Promise<NextResponse<any>>;

/* ================= AUTH MIDDLEWARE ================= */

/**
 * Middleware that requires a valid JWT token
 * Attaches decoded user info to request
 */
export function withAuth(handler: RouteHandler): RouteHandler {
  return async (req: AuthenticatedRequest, context) => {
    const authHeader = req.headers.get("authorization");
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return unauthorizedResponse("No token provided");
    }

    const decoded = verifyAccessToken(token);
    if (!decoded) {
      return unauthorizedResponse("Invalid or expired token");
    }

    // Attach user info to request
    req.user = decoded;

    return handler(req, context);
  };
}

/**
 * Middleware that requires admin role
 */
export function withAdminAuth(handler: RouteHandler): RouteHandler {
  return withAuth(async (req: AuthenticatedRequest, context) => {
    if (req.user?.role !== "admin") {
      return forbiddenResponse("Admin access required");
    }

    return handler(req, context);
  });
}

/**
 * Middleware that requires sales person role
 */
export function withSalesAuth(handler: RouteHandler): RouteHandler {
  return withAuth(async (req: AuthenticatedRequest, context) => {
    if (req.user?.role !== "sales" && req.user?.role !== "admin") {
      return forbiddenResponse("Sales person access required");
    }

    return handler(req, context);
  });
}

/**
 * Middleware that allows both admin and sales roles
 */
export function withUserAuth(handler: RouteHandler): RouteHandler {
  return withAuth(async (req: AuthenticatedRequest, context) => {
    if (!["admin", "sales"].includes(req.user?.role || "")) {
      return forbiddenResponse("Access denied");
    }

    return handler(req, context);
  });
}

/* ================= HELPER TO GET USER FROM REQUEST ================= */

export function getUserFromRequest(req: AuthenticatedRequest): DecodedToken | null {
  return req.user || null;
}

export function getUserIdFromRequest(req: AuthenticatedRequest): string | null {
  return req.user?.userId || null;
}

