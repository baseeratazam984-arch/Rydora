import { readFile } from "node:fs/promises";
import path from "node:path";
import { handle, ApiError } from "@/lib/api";
import { getSessionFromRequest } from "@/lib/auth";
import { isPrivateUploadName } from "@/lib/upload";

const CONTENT_TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
};

export async function GET(request, { params }) {
  return handle(async () => {
    const { name } = await params;
    if (!isPrivateUploadName(name)) throw new ApiError("File not found.", 404);

    const [driverSession, adminSession] = await Promise.all([
      getSessionFromRequest(request, "driver"),
      getSessionFromRequest(request, "admin"),
    ]);
    if (!driverSession && !adminSession) {
      throw new ApiError("You are not authorised to view this document.", 403);
    }

    const extension = name.split(".").pop().toLowerCase();
    const filePath = path.join(process.cwd(), "private", "uploads", name);
    try {
      const buffer = await readFile(filePath);
      return new Response(new Uint8Array(buffer), {
        headers: {
          "Content-Type": CONTENT_TYPES[extension] || "application/octet-stream",
          "Content-Disposition": `inline; filename="${name}"`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch {
      throw new ApiError("File not found.", 404);
    }
  });
}
