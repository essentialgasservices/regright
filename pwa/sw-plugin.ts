import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import type { Plugin } from "vite";

function collectPhotos(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return collectPhotos(path);
    if (entry.isFile() && /\.(avif|gif|jpe?g|png|webp)$/i.test(entry.name))
      return [path];
    return [];
  });
}

/** Emits dist/sw.js with a precache list of every built file and a content-hash version. */
export function offlineServiceWorker(): Plugin {
  let publicDir = "";
  return {
    name: "regright:offline-sw",
    apply: "build",
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter(
        (f) => !f.endsWith(".map") && f !== "sw.js" && !f.startsWith("_"),
      );
      const publicFiles = [
        "favicon.svg",
        "icon-192.png",
        "icon-512.png",
        "icon-maskable-512.png",
        "apple-touch-icon.png",
        "manifest.webmanifest",
      ];
      const photoFiles = publicDir
        ? collectPhotos(resolve(publicDir, "photos"))
            .map((path) => relative(publicDir, path).split(sep).join("/"))
            .sort()
        : [];
      const urls = [
        "/",
        ...new Set([
          ...[...files, ...publicFiles].map((f) => "/" + f),
          ...photoFiles.map(
            (f) => "/" + f.split("/").map(encodeURIComponent).join("/"),
          ),
        ]),
      ].sort();
      const hash = createHash("sha256");
      for (const f of files) {
        const item = bundle[f]!;
        hash.update(f);
        hash.update(item.type === "chunk" ? item.code : String(item.source));
      }
      if (publicDir) {
        for (const f of [...publicFiles, ...photoFiles]) {
          hash.update(f);
          hash.update(readFileSync(join(publicDir, f)));
        }
      }
      const version = hash.digest("hex").slice(0, 12);
      const template = readFileSync(
        new URL("./sw-template.js", import.meta.url),
        "utf8",
      );
      const source = template
        .replace("__VERSION__", version)
        .replace("__PRECACHE_URLS__", JSON.stringify(urls, null, 2));
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    },
  };
}
