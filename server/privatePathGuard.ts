/**
 * Mencegah berkas privat server (hash PIN di .data, .env, .git, cache/antrean
 * di server/data) tersaji lewat HTTP. Middleware dev Vite menyajikan isi root
 * proyek, jadi tanpa penjaga ini /.data/pin-auth.json bisa diunduh tanpa login.
 */
import path from "path";
import type { NextFunction, Request, Response } from "express";

/** Setara dengan isPrivateRequestPath untuk `server.fs.deny` Vite. */
export const VITE_FS_DENY = [
  ".env",
  ".env.*",
  "*.{crt,pem}",
  "**/.git/**",
  "**/.data/**",
  "**/server/data/**",
];

export function isPrivateRequestPath(rawUrl: string): boolean {
  let pathname = String(rawUrl || "").split(/[?#]/, 1)[0];
  try {
    // Dekode berulang agar %252e tidak lolos; berhenti bila sudah stabil.
    for (let i = 0; i < 3; i++) {
      const decoded = decodeURIComponent(pathname);
      if (decoded === pathname) break;
      pathname = decoded;
    }
  } catch {
    return true; // Encoding rusak: tidak ada aset sah yang memakainya.
  }
  const segments = path.posix
    .normalize(pathname.replace(/\\/g, "/"))
    .toLowerCase()
    .split("/")
    // Windows mengabaikan titik/spasi di akhir nama dan menerima "nama::$DATA".
    .map((segment) => segment.replace(/:.*$/, "").replace(/[. ]+$/, ""))
    .filter(Boolean);

  return segments.some(
    (segment, i) =>
      segment === ".data" ||
      segment === ".git" ||
      segment === ".env" ||
      segment.startsWith(".env.") ||
      /~\d+(?:\.|$)/.test(segment) || // nama pendek 8.3 Windows, mis. DATA~1
      (segment === "server" && segments[i + 1] === "data")
  );
}

export function blockPrivatePaths(req: Request, res: Response, next: NextFunction): void {
  if (!isPrivateRequestPath(req.originalUrl || req.url)) {
    next();
    return;
  }
  res.setHeader("Cache-Control", "no-store");
  res.status(404).type("text/plain").send("Not found");
}

/**
 * `npm start` menjalankan dist/server.cjs. Bundel itu selalu produksi, jadi
 * NODE_ENV yang lupa diatur tidak boleh menjatuhkannya ke server dev Vite.
 */
export function defaultBundledServerToProduction(
  entry: string | undefined = process.argv[1],
  env: NodeJS.ProcessEnv = process.env
): void {
  if (!env.NODE_ENV?.trim() && /(?:^|[\\/])server\.cjs$/.test(entry || "")) {
    env.NODE_ENV = "production";
  }
}
