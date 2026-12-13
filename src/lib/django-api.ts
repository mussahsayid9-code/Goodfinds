export function djangoApiUrl(path: string) {
  const configuredUrl = process.env.DJANGO_API_URL;
  if (!configuredUrl) {
    throw new Error("DJANGO_API_URL is not configured.");
  }

  const baseUrl = new URL(configuredUrl);
  if (!new Set(["http:", "https:"]).has(baseUrl.protocol)) {
    throw new Error("DJANGO_API_URL must use HTTP or HTTPS.");
  }
  if (baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash) {
    throw new Error("DJANGO_API_URL must not contain credentials or query data.");
  }
  if (process.env.NODE_ENV === "production" && baseUrl.protocol !== "https:") {
    throw new Error("DJANGO_API_URL must use HTTPS in production.");
  }

  const base = baseUrl.toString().replace(/\/+$/, "");
  return `${base}/${path.replace(/^\/+/, "")}`;
}
