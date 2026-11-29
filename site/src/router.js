export function parseRoute(hash) {
  const path = hash.replace(/^#/, "");
  if (path === "" || path === "/") return { name: "home" };
  const match = /^\/lesson\/([^/]+)$/.exec(path);
  if (match) return { name: "lesson", id: match[1] };
  return { name: "not-found" };
}
