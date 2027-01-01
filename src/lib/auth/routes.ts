export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type Access = "public" | "protected";

/**
 * Every API route handler, by path under src/app/api and HTTP method. "protected" handlers must
 * start with `requireUser`. A test fails if a route file or method is missing here, or if a
 * protected handler answers an anonymous caller with anything but 401 (D-007).
 */
export const API_ROUTES: Record<string, Partial<Record<HttpMethod, Access>>> = {
  // FR-002: the caller's own account data and projects.
  account: { GET: "protected" },
  "account/brand": { PUT: "protected" },
  "account/import": { POST: "protected" },
  "account/profile": { PUT: "protected" },
  "auth/callback": { GET: "public" },
  "auth/callback/google": { GET: "public" },
  "auth/email": { POST: "public" },
  "auth/google": { GET: "public" },
  "auth/logout": { POST: "public" },
  "auth/me": { GET: "public" },
  "auth/preview": { POST: "public" },
  "brand/extract": { GET: "protected" },
  "company/lookup": { GET: "protected" },
  // GET only returns the model name and a cost estimate for the editor's confirm dialog.
  generate: { GET: "public", POST: "protected" },
  projects: { GET: "protected", POST: "protected" },
  "projects/[id]": { GET: "protected", PUT: "protected", DELETE: "protected" },
  render: { POST: "public" },
  showcase: { GET: "public" },
  upload: { POST: "protected" },
  "upload/client": { POST: "protected" },
  "video-info": { GET: "public" },
};
