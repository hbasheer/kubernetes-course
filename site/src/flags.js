export async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function checkFlag(lesson, input) {
  const candidate = input.trim();
  if (candidate === "") return null;
  const hash = await sha256Hex(candidate);
  const match = lesson.lab.flags.find((f) => f.hash === hash);
  return match ? match.id : null;
}
