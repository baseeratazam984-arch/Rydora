export class ApiClientError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.details = details || null;
  }
}

export async function api(path, { method = "GET", body, headers = {}, signal } = {}) {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const response = await fetch(path, {
    method,
    headers: {
      Accept: "application/json",
      ...(isForm ? {} : body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });

  let data = null;
  const text = await response.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!response.ok || data?.success === false) {
    throw new ApiClientError(
      data?.message || `Request failed (${response.status}).`,
      response.status,
      data?.details || null,
    );
  }
  return data || {};
}

export function uploadFile(file, { type = "avatar", onProgress } = {}) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    form.append("type", type);

    const request = new XMLHttpRequest();
    request.open("POST", "/api/upload");
    request.withCredentials = true;
    request.responseType = "json";

    request.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    request.onload = () => {
      const data = request.response;
      if (request.status >= 200 && request.status < 300 && data?.success) {
        resolve(data.file);
      } else {
        reject(new ApiClientError(data?.message || "Upload failed.", request.status, data?.details));
      }
    };
    request.onerror = () => reject(new ApiClientError("Upload failed. Check your connection.", 0));
    request.send(form);
  });
}

export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
  return error?.message || fallback;
}
