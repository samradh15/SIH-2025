// server/imageIndex.ts
// Autowires images from /public/images (or /public/image) to species using filenames.
// Supported names (case-insensitive, spaces/underscores/hyphens OK):
//   "<Common name>.(jpg|png|webp|avif)"
//   "<Common name> otolith.(jpg|png|webp|avif)"
// Also accepts synonyms for otolith: "ear stone", "ear bone", "sagitta", "lapillus", "asteriscus"

import fs from "fs";
import path from "path";
import { getOceans, getSpecies } from "@/server/data";

export type SpeciesImageSet = {
  photo?: string;    // e.g. "/images/Atlantic cod.jpg"
  otolith?: string;  // e.g. "/images/Atlantic cod otolith.png"
  all: string[];     // every matched file path for this species
};

// --- config / helpers -------------------------------------------------------

const IMAGE_DIRS = [
  path.join(process.cwd(), "public", "images"), // preferred
  path.join(process.cwd(), "public", "image"),  // fallback if you used singular
];

const EXT_SCORE: Record<string, number> = { ".webp": 4, ".avif": 3, ".png": 2, ".jpg": 1, ".jpeg": 1 };

const OTOLITH_REGEX =
  /\b(otolith|ear\s*stone|ear\s*bone|sagitta|lapillus|asteriscus|earstone)\b/i;

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .replace(/\.(jpg|jpeg|png|webp|avif|gif)$/i, "")
    .replace(/[_\-]+/g, " ")
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, "-");

// loose "contains" score: prefer longer exact-ish matches
function scoreMatch(filenameSlug: string, keySlug: string) {
  if (filenameSlug === keySlug) return 1_000;
  if (filenameSlug.includes(keySlug)) return keySlug.length;
  // also allow filename to start with key
  if (filenameSlug.startsWith(keySlug)) return keySlug.length - 0.5;
  return 0;
}

function pickBetter(a?: string, b?: string) {
  if (!a) return b;
  if (!b) return a;
  const ea = EXT_SCORE[path.extname(a).toLowerCase()] ?? 0;
  const eb = EXT_SCORE[path.extname(b).toLowerCase()] ?? 0;
  return eb > ea ? b : a;
}

// --- index building (once per server process) -------------------------------

type Key = { id: string; name: string; slug: string };

let CACHE: {
  byId: Map<string, SpeciesImageSet>;
  built: boolean;
} = { byId: new Map(), built: false };

function ensureBuilt() {
  if (CACHE.built) return;

  // 1) collect known species keys across all oceans
  const keys: Key[] = [];
  for (const o of getOceans()) {
    for (const s of getSpecies(o.id)) {
      const slug = toSlug(s.commonName);
      keys.push({ id: s.id, name: s.commonName, slug });
    }
  }

  // allow duplicate common names (different oceans) to share the same files
  const idsBySlug = new Map<string, string[]>();
  keys.forEach((k) => {
    const list = idsBySlug.get(k.slug) ?? [];
    list.push(k.id);
    idsBySlug.set(k.slug, list);
  });

  // 2) read image files from disk
  const files: string[] = [];
  for (const dir of IMAGE_DIRS) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (!/\.(jpg|jpeg|png|webp|avif)$/i.test(f)) continue;
      files.push(path.join(dir, f));
    }
  }

  // 3) match each file to the best species key
  for (const abs of files) {
    const rel = "/" + path.relative(path.join(process.cwd(), "public"), abs).replace(/\\/g, "/");
    const base = path.basename(abs);
    const isOto = OTOLITH_REGEX.test(base);
    const namePart = base.replace(/\.(jpg|jpeg|png|webp|avif)$/i, "");
    const filenameSlug = toSlug(
      namePart.replace(OTOLITH_REGEX, "").replace(/\s{2,}/g, " ").trim()
    );

    // find slug with highest score
    let bestSlug = "";
    let bestScore = 0;
    for (const slug of idsBySlug.keys()) {
      const sc = scoreMatch(filenameSlug, slug);
      if (sc > bestScore) {
        bestScore = sc;
        bestSlug = slug;
      }
    }
    if (!bestSlug) continue; // no good match, ignore file

    // attach to all species that share this slug
    const ids = idsBySlug.get(bestSlug) ?? [];
    for (const id of ids) {
      const set = CACHE.byId.get(id) ?? { photo: undefined, otolith: undefined, all: [] };
      set.all.push(rel);
      if (isOto) set.otolith = pickBetter(set.otolith, rel);
      else set.photo = pickBetter(set.photo, rel);
      CACHE.byId.set(id, set);
    }
  }

  CACHE.built = true;
}

// --- public API -------------------------------------------------------------

/** Get the best image set for a species (by id). Falls back to a placeholder-free set. */
export function getSpeciesImages(speciesId: string, fallbackCommonName?: string): SpeciesImageSet {
  ensureBuilt();
  const hit = CACHE.byId.get(speciesId);
  if (hit) return { ...hit, all: [...hit.all] };

  // very unlikely: try matching by name (if caller passes one)
  if (fallbackCommonName) {
    const slug = toSlug(fallbackCommonName);
    for (const [id, set] of CACHE.byId) {
      if (toSlug(id) === slug) return { ...set, all: [...set.all] };
    }
  }

  return { photo: undefined, otolith: undefined, all: [] };
}