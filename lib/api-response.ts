import { NextResponse } from "next/server";

/* ================= API RESPONSE TYPES ================= */

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  errors?: Record<string, string[]>;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: PaginationMeta;
}

/* ================= SUCCESS RESPONSES ================= */

export function successResponse<T>(
  data: T,
  message?: string,
  statusCode: number = 200
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      message,
    },
    { status: statusCode }
  );
}

export function createdResponse<T>(
  data: T,
  message: string = "Created successfully"
): NextResponse<ApiResponse<T>> {
  return successResponse(data, message, 201);
}

export function paginatedResponse<T>(
  data: T[],
  pagination: { total: number; page: number; limit: number },
  message?: string
): NextResponse<PaginatedResponse<T>> {
  const pages = Math.ceil(pagination.total / pagination.limit);
  
  return NextResponse.json(
    {
      success: true,
      data,
      message,
      pagination: {
        ...pagination,
        pages,
        hasNext: pagination.page < pages,
        hasPrev: pagination.page > 1,
      },
    },
    { status: 200 }
  );
}

/* ================= ERROR RESPONSES ================= */

export function errorResponse(
  message: string,
  statusCode: number = 500,
  errors?: Record<string, string[]>
): NextResponse<ApiResponse<null>> {
  return NextResponse.json(
    {
      success: false,
      error: message,
      message,
      errors,
    },
    { status: statusCode }
  );
}

export function badRequestResponse(
  message: string = "Bad request",
  errors?: Record<string, string[]>
): NextResponse<ApiResponse<null>> {
  return errorResponse(message, 400, errors);
}

export function unauthorizedResponse(
  message: string = "Unauthorized"
): NextResponse<ApiResponse<null>> {
  return errorResponse(message, 401);
}

export function forbiddenResponse(
  message: string = "Forbidden"
): NextResponse<ApiResponse<null>> {
  return errorResponse(message, 403);
}

export function notFoundResponse(
  message: string = "Not found"
): NextResponse<ApiResponse<null>> {
  return errorResponse(message, 404);
}

export function conflictResponse(
  message: string = "Conflict"
): NextResponse<ApiResponse<null>> {
  return errorResponse(message, 409);
}

export function serverErrorResponse(
  message: string = "Internal server error"
): NextResponse<ApiResponse<null>> {
  return errorResponse(message, 500);
}

/* ================= ERROR HANDLER ================= */

export function handleApiError(error: unknown): NextResponse<ApiResponse<null>> {
  console.error("API Error:", error);

  if (error instanceof Error) {
    // Handle mongoose validation errors
    if (error.name === "ValidationError") {
      return badRequestResponse("Validation failed", {
        validation: [error.message],
      });
    }

    // Handle mongoose duplicate key errors
    if (error.name === "MongoServerError" && (error as { code?: number }).code === 11000) {
      return conflictResponse("Duplicate entry found");
    }

    // Handle mongoose cast errors (invalid ObjectId)
    if (error.name === "CastError") {
      return badRequestResponse("Invalid ID format");
    }

    return serverErrorResponse(error.message);
  }

  return serverErrorResponse("An unexpected error occurred");
}
