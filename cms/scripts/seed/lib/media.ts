/**
 * Media for the seed: real University of Swat photos and crest (scripts/seed/assets, see data/photos.ts), the
 * official documents and notice images published on uswat.edu.pk (downloaded at seed time, see `remote()`), and
 * generated placeholders.
 *
 * Placeholders are generated locally in fixed ratios so the frontend can rely on consistent aspect
 * ratios. They contain NO text (a heading laid over an image must never compete with words baked into
 * it): just a brand gradient, a faint Gandhara rosette pattern and a mountain or portrait silhouette,
 * varied per image. They are marked as placeholders by their file name (`placeholder-*`), alt text and
 * caption, so the Media Cell can find and replace them (filter the Media Library by "placeholder").
 */
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import type { Core } from '@strapi/strapi';
import { LOCAL_DOCUMENTS } from '../data/documents';
import { LOGO, PHOTOS, photoCaption, type PhotoKey, type SeedPhoto } from '../data/photos';

export const PLACEHOLDER_PREFIX = 'placeholder-';
/** Real photos uploaded by the seed; removed and re-uploaded by `--reset` like placeholders. */
export const PHOTO_PREFIX = 'seed-photo-';
/** Hero photos are uploaded at their own size up to this width (never enlarged). */
export const HERO_MAX_WIDTH = 2400;
/** Official documents and notice images copied from uswat.edu.pk; also replaced by `--reset`. */
export const FILE_PREFIX = 'seed-file-';

/**
 * Downloads from uswat.edu.pk are kept here (git-ignored) so a `--reset` does not fetch ~70 MB again.
 * Relative to the Strapi app root.
 */
const CACHE_DIR = path.join('.seed-cache');

const MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

/** The base of a copied file's Media Library name: the official file name, lower-case, hyphenated. */
function remoteBase(url: string): { base: string; ext: string } {
  const original = decodeURIComponent(new URL(url).pathname.split('/').pop() ?? 'file');
  const ext = path.extname(original).toLowerCase();
  const base = original
    .slice(0, -ext.length)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return { base, ext };
}

/** Media Library name of an official document copied by `remote()` (images are renamed to .webp). */
export const documentFileName = (url: string): string => {
  const { base, ext } = remoteBase(url);
  return `${FILE_PREFIX}${base}${ext}`;
};

export interface RemoteFile {
  /** Official URL on uswat.edu.pk. */
  url: string;
  /** Alt text for images; for documents, the document's title. */
  alt: string;
  /** Page the file was published on, written to the caption as its source. */
  source: string;
}

/** Relative to the Strapi app root: the seed runs compiled from dist/, where these files are not copied. */
const PHOTO_DIR = path.join('scripts', 'seed', 'assets', 'photos');
const BRAND_DIR = path.join('scripts', 'seed', 'assets', 'brand');
/** Official documents kept in the repository (data/documents.ts): used instead of downloading them. */
const DOCUMENT_DIR = path.join('scripts', 'seed', 'assets', 'documents');

/** Fixed sizes: the frontend uses the same ratios in next/image. */
export const RATIOS = {
  hero: { width: 1920, height: 1080 },
  cover: { width: 1600, height: 900 },
  portrait: { width: 800, height: 1000 },
  square: { width: 600, height: 600 },
  og: { width: 1200, height: 630 },
} as const;

export type Ratio = keyof typeof RATIOS;

/** Brand palette from the university logo (green, maroon) and the flag's neutral grey; no gold or yellow. */
const THEMES = {
  green: { from: '#28492c', to: '#0d190e', line: '#e2e5e5', ridge: '#091109' },
  maroon: { from: '#6d1a1c', to: '#3d0e0f', line: '#e2e5e5', ridge: '#250808' },
  grey: { from: '#6c7473', to: '#2a2e2e', line: '#f6f7f7', ridge: '#111313' },
  slate: { from: '#2f4650', to: '#162126', line: '#e2e5e5', ridge: '#0c1417' },
  light_green: { from: '#3d6b42', to: '#1b301d', line: '#e2e5e5', ridge: '#0d190e' },
  dark_green: { from: '#132314', to: '#060c07', line: '#e2e5e5', ridge: '#030603' },
  muted_maroon: { from: '#8a4a4e', to: '#3a1a1c', line: '#e2e5e5', ridge: '#250808' },
} as const;

export type Theme = keyof typeof THEMES;

export interface UploadedFile {
  id: number;
  documentId: string;
  url: string;
}

interface UploadService {
  upload(input: {
    data: { fileInfo: { name: string; alternativeText?: string; caption?: string } };
    files: { filepath: string; originalFilename: string; mimetype: string; size: number };
  }): Promise<UploadedFile[]>;
  remove(file: unknown): Promise<unknown>;
}

/** Small deterministic hash, so each placeholder gets its own (stable) composition. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Eight-petal lotus rosette, as carved on Gandhara stupas. */
function rosette(cx: number, cy: number, r: number, color: string, opacity: number): string {
  const petals = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const x = cx + Math.cos(a) * r * 0.55;
    const y = cy + Math.sin(a) * r * 0.55;
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(r * 0.42).toFixed(1)}" ry="${(r * 0.18).toFixed(1)}"
      transform="rotate(${i * 45} ${x.toFixed(1)} ${y.toFixed(1)})" fill="none" stroke="${color}" stroke-width="${(r * 0.05).toFixed(1)}"/>`;
  }).join('');
  return `<g opacity="${opacity}">${petals}<circle cx="${cx}" cy="${cy}" r="${(r * 0.16).toFixed(1)}" fill="${color}"/></g>`;
}

/** Layered ridgelines along the bottom; `seed` shifts the peaks so images differ. */
function mountains(w: number, h: number, color: string, seed: number): string {
  const ridge = (base: number, amp: number, phase: number, opacity: number) => {
    const points: string[] = [];
    const steps = 9;
    for (let i = 0; i <= steps; i += 1) {
      const x = (w * i) / steps;
      const n = Math.sin(i * 1.7 + phase) + Math.sin(i * 0.9 + phase * 2.3) * 0.6;
      points.push(`${x.toFixed(0)} ${(h * base - n * h * amp).toFixed(0)}`);
    }
    return `<path d="M0 ${h} L${points.join(' L')} L${w} ${h} Z" fill="${color}" opacity="${opacity}"/>`;
  };
  const p = (seed % 628) / 100;
  return ridge(0.7, 0.08, p, 0.35) + ridge(0.8, 0.06, p + 1.3, 0.6) + ridge(0.9, 0.035, p + 2.1, 0.9);
}

function portraitSilhouette(w: number, h: number): string {
  const cx = w / 2;
  return `<circle cx="${cx}" cy="${h * 0.38}" r="${w * 0.16}" fill="#ffffff" opacity="0.16"/>
    <path d="M${cx - w * 0.34} ${h} Q${cx - w * 0.3} ${h * 0.62} ${cx} ${h * 0.6} Q${cx + w * 0.3} ${h * 0.62} ${cx + w * 0.34} ${h} Z"
      fill="#ffffff" opacity="0.16"/>`;
}

/** A text-free placeholder: gradient, faint rosettes, silhouette. */
export function placeholderSvg(ratio: Ratio, theme: Theme, key: string): string {
  const { width: w, height: h } = RATIOS[ratio];
  const t = THEMES[theme];
  const seed = hash(key);
  const angle = 20 + (seed % 50);
  const people = ratio === 'portrait';
  const big = Math.min(w, h);
  const rosettes = [
    rosette(w * (0.12 + ((seed >> 3) % 20) / 100), h * 0.22, big * 0.12, t.line, 0.1),
    rosette(w * (0.78 + ((seed >> 7) % 12) / 100), h * 0.3, big * 0.2, t.line, 0.07),
    rosette(w * 0.5, h * (0.12 + ((seed >> 11) % 10) / 100), big * 0.07, t.line, 0.08),
  ].join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="g" gradientTransform="rotate(${angle} 0.5 0.5)">
      <stop offset="0" stop-color="${t.from}"/><stop offset="1" stop-color="${t.to}"/>
    </linearGradient>
    <radialGradient id="glow" cx="${0.2 + (seed % 60) / 100}" cy="0.15" r="0.7">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.14"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  <rect width="${w}" height="${h}" fill="url(#glow)"/>
  ${people ? "" : rosettes}
  ${people ? portraitSilhouette(w, h) : mountains(w, h, t.ridge, seed)}
</svg>`;
}

export interface ImageRequest {
  ratio: Ratio;
  /** Stable key, becomes part of the file name (e.g. "news-allama-iqbal-day"). */
  key: string;
  /** What the image should show; used in the alt text ("Placeholder image: …"). */
  title: string;
  /** Kept for call sites; no longer drawn on the image. */
  kicker?: string;
  theme?: Theme;
}

/** Generates and uploads seed media, caching by key so shared images are uploaded once. */
export interface PoliteOptions {
  /** Random pause before every network request, between these bounds. */
  minDelayMs: number;
  maxDelayMs: number;
  /** Extra attempts after a network or 5xx error, waiting retryDelayMs × attempt first. */
  retries: number;
  retryDelayMs: number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class MediaFactory {
  private readonly cache = new Map<string, UploadedFile>();
  private dir = '';
  uploaded = 0;
  photos = 0;
  files = 0;
  /** Official files that could not be fetched (reported at the end of the seed). */
  readonly missing: string[] = [];
  /** Consecutive network failures (no HTTP answer); after three, uswat.edu.pk counts as offline for this run. */
  private networkFailures = 0;
  /** Why downloading stopped for this run (blocked or unreachable); later fetches are skipped. */
  blocked: string | null = null;
  private polite: PoliteOptions = { minDelayMs: 0, maxDelayMs: 0, retries: 0, retryDelayMs: 0 };

  constructor(private readonly strapi: Core.Strapi) {}

  /**
   * Fetch gently: a random pause before every request (one at a time, as the seed already does), retries
   * with a longer wait after network or server errors, and a full stop when the site refuses us.
   */
  setPolite(options: PoliteOptions): void {
    this.polite = options;
  }

  private get service(): UploadService {
    return this.strapi.plugin('upload').service('upload') as unknown as UploadService;
  }

  async init(): Promise<void> {
    this.dir = await mkdtemp(path.join(tmpdir(), 'uswat-seed-'));
  }

  async dispose(): Promise<void> {
    if (this.dir) await rm(this.dir, { recursive: true, force: true });
  }

  private async push(fileName: string, buffer: Buffer, mimetype: string, alt: string, caption: string): Promise<UploadedFile> {
    const filepath = path.join(this.dir, fileName);
    await writeFile(filepath, buffer);
    const { size } = await stat(filepath);
    const [file] = await this.service.upload({
      data: { fileInfo: { name: fileName, alternativeText: alt, caption } },
      files: { filepath, originalFilename: fileName, mimetype, size },
    });
    this.uploaded += 1;
    return file;
  }

  async image(req: ImageRequest): Promise<number> {
    const cacheKey = `${req.ratio}:${req.key}`;
    const hit = this.cache.get(cacheKey);
    if (hit) return hit.id;
    const svg = placeholderSvg(req.ratio, req.theme ?? 'green', req.key);
    const buffer = await sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer();
    const file = await this.push(
      `${PLACEHOLDER_PREFIX}${req.ratio}-${req.key}.webp`,
      buffer,
      'image/webp',
      `Placeholder image: ${req.title}`,
      'PLACEHOLDER — replace with a real photo',
    );
    this.cache.set(cacheKey, file);
    return file.id;
  }

  /**
   * Uploads a real photo from assets/photos as WebP with its credit as the caption.
   * - `hero`: the full photo at its own resolution (max HERO_MAX_WIDTH = 2400px wide), never cropped or enlarged,
   *   WebP quality 85 (90 for `fullSize` photos). The website frames it with the slide's focal point.
   * - `og` / `portrait`: cropped (saliency-aware) to exactly that size, enlarging if needed.
   * - `cover`: cropped to 16:9, never enlarged (max 1600×900).
   * - `original`: the photo's own aspect ratio, max 1600px wide (e.g. campus cards, which crop to
   *   3:2 or 4:5 depending on the screen).
   */
  async photo(key: PhotoKey, ratio: 'hero' | 'og' | 'portrait' | 'cover' | 'original' = 'hero'): Promise<number> {
    const cacheKey = `photo:${ratio}:${key}`;
    const hit = this.cache.get(cacheKey);
    if (hit) return hit.id;
    const photo: SeedPhoto = PHOTOS[key];
    const source = sharp(await readFile(path.join(this.strapi.dirs.app.root, PHOTO_DIR, photo.file))).rotate();
    let resized: ReturnType<typeof sharp>;
    let quality = 80;
    if (ratio === 'hero') {
      resized = source.resize({ width: HERO_MAX_WIDTH, withoutEnlargement: true, kernel: 'lanczos3' });
      quality = photo.fullSize ? 90 : 85;
    } else if (ratio === 'og' || ratio === 'portrait') {
      const { width, height } = RATIOS[ratio];
      resized = source.resize(width, height, { fit: 'cover', position: 'attention', kernel: 'lanczos3' });
    } else if (ratio === 'cover') {
      const { width = 0, height = 0 } = await source.metadata();
      const w = Math.round(Math.min(photo.fullSize ? width : RATIOS.cover.width, width, (height * 16) / 9));
      resized = source.resize(w, Math.round((w * 9) / 16), { fit: 'cover', position: 'attention' });
      if (photo.fullSize) quality = 90;
    } else {
      resized = source.resize({ width: 1600, withoutEnlargement: true });
    }
    const buffer = await resized.webp({ quality }).toBuffer();
    const name = `${PHOTO_PREFIX}${ratio === 'hero' ? '' : `${ratio}-`}${key}.webp`;
    const file = await this.push(name, buffer, 'image/webp', photo.alt, photoCaption(photo));
    this.photos += 1;
    this.cache.set(cacheKey, file);
    return file.id;
  }

  /** Uploads the university crest (transparent PNG) from assets/brand. */
  async logo(): Promise<number> {
    const hit = this.cache.get('logo');
    if (hit) return hit.id;
    const buffer = await readFile(path.join(this.strapi.dirs.app.root, BRAND_DIR, LOGO.file));
    const file = await this.push(`${PHOTO_PREFIX}logo.png`, buffer, 'image/png', LOGO.alt, '');
    this.cache.set('logo', file);
    return file.id;
  }

  /**
   * Uploads another logo from assets/brand as it is (a transparent WebP or PNG, no credit): e.g. a department's own
   * logo. Strapi makes the smaller sizes; the website picks one with next/image.
   */
  async brand(file: string, alt: string): Promise<number> {
    const hit = this.cache.get(`brand:${file}`);
    if (hit) return hit.id;
    const buffer = await readFile(path.join(this.strapi.dirs.app.root, BRAND_DIR, file));
    const mimetype = file.endsWith('.png') ? 'image/png' : 'image/webp';
    const uploaded = await this.push(`${PHOTO_PREFIX}${file}`, buffer, mimetype, alt, '');
    this.cache.set(`brand:${file}`, uploaded);
    return uploaded.id;
  }

  /**
   * Copies an official file from uswat.edu.pk into the Media Library, so the website serves the real
   * document or notice image itself (no placeholders). Images are re-encoded to WebP (max 1600px wide);
   * documents are uploaded as published. Downloads are cached in `.seed-cache/`; a document kept in
 * assets/documents (data/documents.ts) is read from there and never fetched.
   *
   * Returns null (with a warning) when the file can't be fetched, so one dead link on the old site
   * doesn't stop the seed; entries keep their `sourceUrl` to the original.
   *
   * `crop: 'portrait'` cuts an image to 4:5 around the face (office heads), never enlarging it.
   */
  async remote(file: RemoteFile, crop?: 'portrait'): Promise<number | null> {
    const cacheKey = `remote:${crop ?? ''}:${file.url}`;
    const hit = this.cache.get(cacheKey);
    if (hit) return hit.id;

    const { base, ext } = remoteBase(file.url);
    const mimetype = MIME[ext];
    if (!mimetype) throw new Error(`Unsupported file type for ${file.url}`);

    const buffer = await this.fetchCached(file.url);
    if (!buffer) return null;

    const isImage = mimetype.startsWith('image/');
    const caption = `${isImage ? 'Image' : 'Source'}: University of Swat | ${file.source}`;
    const uploaded = isImage
      ? await this.push(
          `${FILE_PREFIX}${crop ? `${crop}-` : ''}${base}.webp`,
          await (crop ? await this.portrait(buffer) : sharp(buffer).rotate().resize({ width: 1600, withoutEnlargement: true })).webp({ quality: 82 }).toBuffer(),
          'image/webp',
          file.alt,
          caption,
        )
      : await this.push(documentFileName(file.url), buffer, mimetype, file.alt, caption);
    this.files += 1;
    this.cache.set(cacheKey, uploaded);
    return uploaded.id;
  }

  /** A 4:5 crop (max 800×1000) of a photo, using sharp's attention strategy to keep the face. */
  private async portrait(buffer: Buffer): Promise<ReturnType<typeof sharp>> {
    const rotated = await sharp(buffer).rotate().toBuffer();
    const { width = 0, height = 0 } = await sharp(rotated).metadata();
    const w = Math.round(Math.min(RATIOS.portrait.width, width, (height * 4) / 5));
    return sharp(rotated).resize(w, Math.round((w * 5) / 4), { fit: 'cover', position: 'attention' });
  }

  /**
   * The first of several candidate URLs that can be fetched, e.g. a WordPress original and then the
   * thumbnail the page shows. Only a failure of the last candidate is reported as missing.
   */
  async remoteFirst(urls: string[], file: Omit<RemoteFile, 'url'>, crop?: 'portrait'): Promise<number | null> {
    for (const [i, url] of urls.entries()) {
      if (i < urls.length - 1 && !(await this.fetchCached(url, true))) continue;
      return this.remote({ ...file, url }, crop);
    }
    return null;
  }

  /** Several remote files, skipping any that can't be fetched. */
  async remoteAll(files: RemoteFile[]): Promise<number[]> {
    const ids: number[] = [];
    for (const file of files) {
      const id = await this.remote(file);
      if (id !== null) ids.push(id);
    }
    return ids;
  }

  private async fetchCached(url: string, quiet = false): Promise<Buffer | null> {
    const local = LOCAL_DOCUMENTS[url];
    if (local) return readFile(path.join(this.strapi.dirs.app.root, DOCUMENT_DIR, local.file));
    const dir = path.join(this.strapi.dirs.app.root, CACHE_DIR);
    const cached = path.join(dir, encodeURIComponent(url).replace(/%/g, '_').slice(-180));
    try {
      return await readFile(cached);
    } catch {
      // not cached yet
    }
    const { minDelayMs, maxDelayMs, retries, retryDelayMs } = this.polite;
    let lastError = '';
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      if (this.networkFailures >= 3) this.blocked ??= 'uswat.edu.pk stopped answering';
      if (this.blocked) {
        if (!quiet) this.missing.push(`skipped (${this.blocked}): ${url}`);
        return null;
      }
      if (attempt > 0) await sleep(retryDelayMs * attempt);
      if (maxDelayMs > 0) await sleep(minDelayMs + Math.random() * (maxDelayMs - minDelayMs));
      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': 'uswat-website-seed' },
          signal: AbortSignal.timeout(180_000),
        });
        this.networkFailures = 0;
        // Refused or rate-limited, or a challenge page instead of the file: bot protection. Stop for this run.
        const html = (response.headers.get('content-type') ?? '').startsWith('text/html');
        if (response.status === 403 || response.status === 429 || (response.ok && html)) {
          this.blocked = response.ok ? 'bot protection page instead of the file' : `HTTP ${response.status}`;
          await response.body?.cancel();
          continue;
        }
        if (response.status >= 500) {
          lastError = `${response.status}`;
          await response.body?.cancel();
          continue;
        }
        if (!response.ok) {
          if (!quiet) this.missing.push(`${response.status} ${url}`);
          return null;
        }
        const buffer = Buffer.from(await response.arrayBuffer());
        await mkdir(dir, { recursive: true });
        await writeFile(cached, buffer);
        return buffer;
      } catch (error) {
        this.networkFailures += 1;
        lastError = error instanceof Error ? error.message : String(error);
      }
    }
    if (!quiet && !this.blocked) this.missing.push(`${lastError} ${url}`);
    else if (!quiet) this.missing.push(`skipped (${this.blocked}): ${url}`);
    return null;
  }

  /** Deletes every placeholder, seed photo and copied official file uploaded by a previous seed run. */
  static async removeAll(strapi: Core.Strapi): Promise<number> {
    const files = (await strapi.db.query('plugin::upload.file').findMany({
      where: { $or: [{ name: { $startsWith: PLACEHOLDER_PREFIX } }, { name: { $startsWith: PHOTO_PREFIX } }, { name: { $startsWith: FILE_PREFIX } }] },
    })) as unknown[];
    const service = strapi.plugin('upload').service('upload') as unknown as UploadService;
    for (const file of files) await service.remove(file);
    return files.length;
  }
}
