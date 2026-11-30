import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import { ApiError } from "./api.js";

const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
const DOCUMENT_TYPES = { ...IMAGE_TYPES, "application/pdf": "pdf" };
const MAX_BYTES = 5 * 1024 * 1024;

function cloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET,
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

function uploadToCloudinary(buffer, { folder, resourceType = "image" }) {
  configureCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        use_filename: false,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      },
    );
    stream.end(buffer);
  });
}

export async function saveUpload(file, { type = "avatar" } = {}) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new ApiError("Choose a file to upload.", 422, { file: "Choose a file." });
  }
  const isDocument = ["document", "proof"].includes(type);
  const allowed = isDocument ? DOCUMENT_TYPES : IMAGE_TYPES;
  const extension = allowed[file.type];
  if (!extension) {
    throw new ApiError(
      isDocument
        ? "Upload a JPG, PNG, WEBP or PDF file."
        : "Upload a JPG, PNG, WEBP or GIF image.",
      422,
      { file: "Unsupported file type." },
    );
  }
  if (file.size > MAX_BYTES) {
    throw new ApiError("File is too large. Maximum size is 5 MB.", 413, {
      file: "Maximum size is 5 MB.",
    });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!buffer.length) throw new ApiError("The uploaded file is empty.", 422);

  if (cloudinaryConfigured()) {
    const result = await uploadToCloudinary(buffer, {
      folder: `rydora/${type}`,
      resourceType: extension === "pdf" ? "auto" : "image",
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      storage: "cloudinary",
      private: isDocument,
    };
  }

  const isPrivate = isDocument;
  const folder = path.join(
    process.cwd(),
    isPrivate ? "private" : "public",
    "uploads",
  );
  await mkdir(folder, { recursive: true });
  const filename = `${Date.now()}-${randomUUID()}.${extension}`;
  await writeFile(path.join(folder, filename), buffer);

  return {
    url: isPrivate ? `/api/files/${filename}` : `/uploads/${filename}`,
    publicId: filename,
    storage: "local",
    private: isPrivate,
  };
}

export function isPrivateUploadName(name) {
  return /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif|pdf)$/.test(name || "");
}
