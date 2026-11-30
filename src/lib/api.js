import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(message, status = 400, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function ok(data = {}, status = 200) {
  return NextResponse.json({ success: true, ...data }, { status });
}

export function fail(message, status = 400, details = null) {
  return NextResponse.json(
    { success: false, message, ...(details ? { details } : {}) },
    { status },
  );
}

export function fieldErrors(error) {
  if (error instanceof ZodError) {
    const details = {};
    for (const issue of error.issues) {
      const key = issue.path.join(".") || "form";
      if (!details[key]) details[key] = issue.message;
    }
    return details;
  }
  return null;
}

export async function handle(fn) {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiError) {
      return fail(error.message, error.status, error.details);
    }
    if (error instanceof ZodError) {
      return fail("Please check the highlighted fields.", 422, fieldErrors(error));
    }
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || "record";
      return fail(
        `A record with this ${field.replace(/([A-Z])/g, " $1").toLowerCase()} already exists.`,
        409,
      );
    }
    if (error?.name === "CastError") {
      return fail("Invalid identifier.", 400);
    }
    console.error("[RYDORA API]", error);
    return fail(
      process.env.NODE_ENV === "production"
        ? "Something went wrong. Please try again."
        : error.message || "Something went wrong.",
      500,
    );
  }
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new ApiError("Invalid JSON body.", 400);
  }
}

export function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ApiError(
      "Please check the highlighted fields.",
      422,
      fieldErrors(result.error),
    );
  }
  return result.data;
}

export function pagination(searchParams, defaultLimit = 20, maxLimit = 100) {
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(
    maxLimit,
    Math.max(1, Number.parseInt(searchParams.get("limit") || String(defaultLimit), 10) || defaultLimit),
  );
  return { page, limit, skip: (page - 1) * limit };
}

export function escapeRegex(value = "") {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
