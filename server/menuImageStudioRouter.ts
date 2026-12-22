// LOFT BAR RAMA 5 — Server-Side Menu Image Storage, Upload & Duplicate-Audit Router
// Security:
//   - Server-side admin auth (D1 RBAC Admin Session + CSRF OR verified Firebase ID Token with Owner/Admin/Manager role)
//   - Strict category slug allowlist (18 folders) & Product ID regex validation
//   - Path confinement verified via path.resolve().startsWith(baseMenuDir + path.sep)
//   - Magic-byte image verification (PNG / JPEG / WebP only, max 8MB — blocks SVG/HTML/XSS)
//   - SHA-256 content-hash deduplication & 1-by-1 generation queue lock

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { parseCookies } from '../shared/auth-core/crypto';
import { resolveSessionFromToken } from '../shared/auth-core/dbHelpers';
import {
  isAdminPanelRole,
  SESSION_COOKIE_NAME,
  verifyCsrfAndOrigin,
} from '../shared/auth-core/httpUtils';
import type { AuthEnvConfig, D1LikeDatabase } from '../shared/auth-core/types';
import {
  ALLOWED_MENU_CATEGORY_SLUGS,
  buildMenuImagePrompt,
  getCategoryFolderSpec,
  isSharedFallbackMenuImage,
  MENU_CATEGORY_FOLDERS,
  sanitizeMenuProductId,
  stripImageQuery,
} from '../shared/menu-images/promptBuilder';

export interface MenuImageManifestRecord {
  productId: string;
  categoryId: string;
  categorySlug: string;
  filename: string;
  imageUrl: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  sizeBytes: number;
  sha256: string;
  source: 'custom_uploaded' | 'ai_generated';
  updatedAt: string;
  updatedBy: string;
}

interface MenuImageManifestFile {
  version: 1;
  updatedAt: string;
  items: Record<string, MenuImageManifestRecord>;
}

interface FirebaseConfigFile {
  projectId?: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

interface VerifiedAdminActor {
  uid: string;
  email: string;
  role: string;
  authSource: 'd1_rbac' | 'firebase';
}

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED_EXTENSIONS = new Set(['png', 'jpg', 'webp']);
const BOOTSTRAPPED_OWNER_EMAIL = 'hs8vqy@gmail.com';
const FIREBASE_ALLOWED_ROLES = new Set(['OWNER', 'ADMIN', 'MANAGER']);

function detectImageMagicBytes(
  buf: Buffer
): { ext: 'png' | 'jpg' | 'webp'; mimeType: 'image/png' | 'image/jpeg' | 'image/webp' } | null {
  if (buf.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', mimeType: 'image/png' };
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mimeType: 'image/jpeg' };
  }

  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return { ext: 'webp', mimeType: 'image/webp' };
  }

  return null;
}

function resolveConfinedPath(baseDir: string, categorySlug: string, filename: string): string | null {
  if (!ALLOWED_MENU_CATEGORY_SLUGS.has(categorySlug)) return null;
  if (!/^[a-zA-Z0-9_-]{1,128}\.(png|jpg|webp)$/.test(filename)) return null;

  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, categorySlug, filename);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) return null;
  return resolvedTarget;
}

function loadFirebaseAppletConfig(rootDir: string): FirebaseConfigFile | null {
  try {
    const configPath = path.resolve(rootDir, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(raw) as FirebaseConfigFile;
  } catch {
    return null;
  }
}

async function verifyFirebaseAdminToken(
  idToken: string,
  fbConfig: FirebaseConfigFile | null
): Promise<VerifiedAdminActor | null> {
  if (!idToken || !fbConfig?.apiKey || !fbConfig?.projectId) return null;

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!lookupRes.ok) return null;
    const payload = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = payload.users?.[0];
    if (!user?.localId || !user.email || !user.emailVerified) return null;

    const emailLower = user.email.toLowerCase();
    if (emailLower === BOOTSTRAPPED_OWNER_EMAIL) {
      return {
        uid: user.localId,
        email: emailLower,
        role: 'OWNER',
        authSource: 'firebase',
      };
    }

    // Verify staff role document in Firestore using the caller's verified Firebase token
    const dbId = fbConfig.firestoreDatabaseId || '(default)';
    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      fbConfig.projectId
    )}/databases/${encodeURIComponent(dbId)}/documents/users/${encodeURIComponent(user.localId)}`;
    const docRes = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!docRes.ok) return null;
    const docData = (await docRes.json()) as {
      fields?: {
        role?: { stringValue?: string };
        isActive?: { booleanValue?: boolean };
      };
    };
    const role = docData.fields?.role?.stringValue || '';
    const isActive = docData.fields?.isActive?.booleanValue === true;
    if (!isActive || !FIREBASE_ALLOWED_ROLES.has(role)) return null;

    return {
      uid: user.localId,
      email: emailLower,
      role,
      authSource: 'firebase',
    };
  } catch {
    return null;
  }
}

export function createMenuImageStudioRouter(options: {
  rootDir: string;
  db: D1LikeDatabase;
  authEnv: AuthEnvConfig;
  toWebRequest: (req: express.Request) => Request;
}): express.Router {
  const router = express.Router();
  const baseMenuDir = path.resolve(options.rootDir, 'public', 'menu');
  const distMenuDir = path.resolve(options.rootDir, 'dist', 'menu');
  const manifestPath = path.resolve(baseMenuDir, '_manifest.json');
  const fbConfig = loadFirebaseAppletConfig(options.rootDir);

  // Ensure all 18 category folders exist on disk
  fs.mkdirSync(baseMenuDir, { recursive: true });
  for (const spec of MENU_CATEGORY_FOLDERS) {
    fs.mkdirSync(path.resolve(baseMenuDir, spec.slug), { recursive: true });
  }

  let activeGenerationProductId: string | null = null;

  const readManifest = (): MenuImageManifestFile => {
    try {
      if (fs.existsSync(manifestPath)) {
        const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as MenuImageManifestFile;
        if (parsed && typeof parsed.items === 'object' && parsed.items !== null) {
          return parsed;
        }
      }
    } catch {
      // Rebuild from disk below if manifest is corrupt
    }
    return { version: 1, updatedAt: new Date().toISOString(), items: {} };
  };

  const writeManifest = (manifest: MenuImageManifestFile): void => {
    manifest.updatedAt = new Date().toISOString();
    const tmpPath = `${manifestPath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(manifest, null, 2), 'utf8');
    fs.renameSync(tmpPath, manifestPath);
  };

  const syncManifestWithDisk = (): MenuImageManifestFile => {
    const manifest = readManifest();
    let changed = false;

    // 1. Prune entries whose files no longer exist on disk
    for (const [productId, rec] of Object.entries(manifest.items)) {
      const target = resolveConfinedPath(baseMenuDir, rec.categorySlug, rec.filename);
      if (!target || !fs.existsSync(target)) {
        delete manifest.items[productId];
        changed = true;
      }
    }

    // 2. Discover any valid image files placed manually inside /public/menu/<slug>/<productId>.<ext>
    for (const spec of MENU_CATEGORY_FOLDERS) {
      const folderAbs = path.resolve(baseMenuDir, spec.slug);
      if (!fs.existsSync(folderAbs)) continue;
      for (const entry of fs.readdirSync(folderAbs, { withFileTypes: true })) {
        if (!entry.isFile()) continue;
        const match = entry.name.match(/^([a-zA-Z0-9_-]{1,128})\.(png|jpg|webp)$/);
        if (!match) continue;
        const [, prodId, ext] = match;
        if (!ALLOWED_EXTENSIONS.has(ext)) continue;
        const absFile = resolveConfinedPath(baseMenuDir, spec.slug, entry.name);
        if (!absFile) continue;

        const existing = manifest.items[prodId];
        const stat = fs.statSync(absFile);
        if (!existing || existing.filename !== entry.name || existing.sizeBytes !== stat.size) {
          const buf = fs.readFileSync(absFile);
          const detected = detectImageMagicBytes(buf);
          if (!detected) continue;
          const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
          manifest.items[prodId] = {
            productId: prodId,
            categoryId: spec.categoryId,
            categorySlug: spec.slug,
            filename: entry.name,
            imageUrl: `/menu/${spec.slug}/${entry.name}`,
            mimeType: detected.mimeType,
            sizeBytes: stat.size,
            sha256,
            source: existing?.source ?? 'custom_uploaded',
            updatedAt: stat.mtime.toISOString(),
            updatedBy: existing?.updatedBy ?? 'disk',
          };
          changed = true;
        }
      }
    }

    if (changed || !fs.existsSync(manifestPath)) {
      writeManifest(manifest);
    }
    return manifest;
  };

  const computeDuplicateHashGroups = (items: Record<string, MenuImageManifestRecord>) => {
    const byHash = new Map<string, string[]>();
    for (const rec of Object.values(items)) {
      const list = byHash.get(rec.sha256) ?? [];
      list.push(rec.productId);
      byHash.set(rec.sha256, list);
    }
    const groups: Array<{ sha256: string; productIds: string[] }> = [];
    for (const [sha256, productIds] of byHash.entries()) {
      if (productIds.length > 1) {
        groups.push({ sha256, productIds });
      }
    }
    return groups;
  };

  const verifyAdminAuth = async (req: express.Request): Promise<VerifiedAdminActor | null> => {
    // 1. Check D1 RBAC Admin Session cookie (+ CSRF validation on mutations)
    const cookies = parseCookies(req.headers.cookie ?? null);
    const sessionToken = cookies[SESSION_COOKIE_NAME];
    if (sessionToken) {
      const authCtx = await resolveSessionFromToken(options.db, sessionToken);
      if (authCtx && isAdminPanelRole(authCtx.user.role)) {
        const method = req.method.toUpperCase();
        if (method !== 'GET' && method !== 'HEAD') {
          const webReq = options.toWebRequest(req);
          const csrfCheck = verifyCsrfAndOrigin(webReq, options.authEnv, authCtx.csrfToken);
          if (!csrfCheck.ok) return null;
        }
        return {
          uid: authCtx.user.id,
          email: authCtx.user.email,
          role: authCtx.user.role,
          authSource: 'd1_rbac',
        };
      }
    }

    // 2. Check Firebase Auth ID Token (for OWNER/ADMIN/MANAGER signed in via Firebase)
    const authHeader = req.get('authorization') || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const verified = await verifyFirebaseAdminToken(token, fbConfig);
      if (verified) return verified;
    }

    return null;
  };

  const mirrorToDistIfPresent = (categorySlug: string, filename: string, buf: Buffer | null) => {
    const distRoot = path.resolve(options.rootDir, 'dist');
    if (!fs.existsSync(distRoot)) return;
    const distFolder = path.resolve(distMenuDir, categorySlug);
    const distFile = resolveConfinedPath(distMenuDir, categorySlug, filename);
    if (!distFile) return;

    try {
      if (buf === null) {
        if (fs.existsSync(distFile)) fs.unlinkSync(distFile);
      } else {
        fs.mkdirSync(distFolder, { recursive: true });
        fs.writeFileSync(distFile, buf);
      }
    } catch {
      // Non-fatal mirror sync
    }
  };

  const removeOldProductFiles = (productId: string, keepSlug?: string, keepFilename?: string) => {
    for (const spec of MENU_CATEGORY_FOLDERS) {
      for (const ext of ALLOWED_EXTENSIONS) {
        const candidateName = `${productId}.${ext}`;
        if (spec.slug === keepSlug && candidateName === keepFilename) continue;
        const abs = resolveConfinedPath(baseMenuDir, spec.slug, candidateName);
        if (abs && fs.existsSync(abs)) {
          fs.unlinkSync(abs);
          mirrorToDistIfPresent(spec.slug, candidateName, null);
        }
      }
    }
  };

  // JSON body parser scoped strictly to /api/menu-images/* (10MB cap for base64 image uploads)
  router.use(express.json({ limit: '11mb' }));

  // Public read-only status & manifest (used by /menu, /budget, and Admin Studio)
  router.get('/status', (_req, res) => {
    try {
      const manifest = syncManifestWithDisk();
      const duplicateHashes = computeDuplicateHashGroups(manifest.items);

      res
        .status(200)
        .setHeader('Cache-Control', 'no-store')
        .setHeader('X-Content-Type-Options', 'nosniff')
        .json({
          ok: true,
          aiImageGenerationAvailable: false,
          aiImageGenerationNotice:
            'ยังไม่ได้เปิดใช้งาน Paid Gemini Image API Key — สามารถใช้ระบบ Prompt Studio 219 เมนู และอัปโหลดภาพเองแยกตามรหัสสินค้าได้ทันที',
          activeGenerationProductId,
          totalStoredImages: Object.keys(manifest.items).length,
          duplicateHashGroups: duplicateHashes,
          categories: MENU_CATEGORY_FOLDERS,
          items: manifest.items,
          updatedAt: manifest.updatedAt,
        });
    } catch (error) {
      console.error('[MenuImageStudio] GET /status error:', error);
      res.status(500).json({ ok: false, error: 'ไม่สามารถอ่านสถานะคลังภาพเมนูได้' });
    }
  });

  // Upload a custom image for a single productId (authenticated admin only)
  router.post('/upload', async (req, res) => {
    try {
      const actor = await verifyAdminAuth(req);
      if (!actor) {
        res.status(401).json({
          ok: false,
          code: 'UNAUTHORIZED',
          error: 'ต้องเข้าสู่ระบบผู้ดูแลร้าน (Admin / Manager) ก่อนอัปโหลดภาพเมนู',
        });
        return;
      }

      const body = (req.body ?? {}) as {
        productId?: unknown;
        categoryId?: unknown;
        dataUrl?: unknown;
      };

      const productId = typeof body.productId === 'string' ? sanitizeMenuProductId(body.productId) : null;
      const categoryId = typeof body.categoryId === 'string' ? body.categoryId.trim() : '';
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';

      if (!productId || !categoryId || !dataUrl) {
        res.status(400).json({ ok: false, error: 'ข้อมูลสินค้าหรือไฟล์ภาพไม่ครบถ้วน' });
        return;
      }

      const folderSpec = getCategoryFolderSpec(categoryId);
      const base64Match = dataUrl.match(/^data:image\/(?:png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
      const rawBase64 = base64Match ? base64Match[1] : dataUrl;

      let buf: Buffer;
      try {
        buf = Buffer.from(rawBase64, 'base64');
      } catch {
        res.status(400).json({ ok: false, error: 'รูปแบบไฟล์ภาพไม่ถูกต้อง' });
        return;
      }

      if (buf.length === 0 || buf.length > MAX_UPLOAD_BYTES) {
        res.status(413).json({
          ok: false,
          error: 'ขนาดไฟล์ภาพต้องไม่เกิน 8 MB',
        });
        return;
      }

      const detected = detectImageMagicBytes(buf);
      if (!detected) {
        res.status(400).json({
          ok: false,
          error: 'รองรับเฉพาะไฟล์ภาพ PNG, JPG หรือ WebP ที่ถูกต้องเท่านั้น',
        });
        return;
      }

      const filename = `${productId}.${detected.ext}`;
      const targetPath = resolveConfinedPath(baseMenuDir, folderSpec.slug, filename);
      if (!targetPath) {
        res.status(400).json({ ok: false, error: 'เส้นทางจัดเก็บไฟล์ไม่ถูกต้อง' });
        return;
      }

      const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
      const manifest = syncManifestWithDisk();

      // Check whether another product already uses this exact image hash
      const duplicateProductIds = Object.values(manifest.items)
        .filter((item) => item.productId !== productId && item.sha256 === sha256)
        .map((item) => item.productId);

      // Write atomically & remove any older extension for this productId only
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      const tmpFile = `${targetPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
      fs.writeFileSync(tmpFile, buf);
      fs.renameSync(tmpFile, targetPath);
      removeOldProductFiles(productId, folderSpec.slug, filename);
      mirrorToDistIfPresent(folderSpec.slug, filename, buf);

      const cacheBuster = Date.now();
      const record: MenuImageManifestRecord = {
        productId,
        categoryId: folderSpec.categoryId,
        categorySlug: folderSpec.slug,
        filename,
        imageUrl: `/menu/${folderSpec.slug}/${filename}?v=${cacheBuster}`,
        mimeType: detected.mimeType,
        sizeBytes: buf.length,
        sha256,
        source: 'custom_uploaded',
        updatedAt: new Date().toISOString(),
        updatedBy: actor.email || actor.uid,
      };

      manifest.items[productId] = record;
      writeManifest(manifest);

      res
        .status(200)
        .setHeader('Cache-Control', 'no-store')
        .setHeader('X-Content-Type-Options', 'nosniff')
        .json({
          ok: true,
          record,
          duplicateProductIds,
          warning:
            duplicateProductIds.length > 0
              ? `คำเตือน: ภาพนี้มีค่า Hash ตรงกับสินค้ารหัส ${duplicateProductIds.join(', ')}`
              : null,
        });
    } catch (error) {
      console.error('[MenuImageStudio] POST /upload error:', error);
      res.status(500).json({ ok: false, error: 'ไม่สามารถบันทึกภาพเมนูได้' });
    }
  });

  // Sequential 1-by-1 image generation endpoint (prepares item-specific commercial prompt & enforces paid-key consent)
  router.post('/generate', async (req, res) => {
    try {
      const actor = await verifyAdminAuth(req);
      if (!actor) {
        res.status(401).json({
          ok: false,
          code: 'UNAUTHORIZED',
          error: 'ต้องเข้าสู่ระบบผู้ดูแลร้าน (Admin / Manager) ก่อนใช้งานระบบสร้างภาพ',
        });
        return;
      }

      const body = (req.body ?? {}) as {
        productId?: unknown;
        categoryId?: unknown;
        productNameTh?: unknown;
        categoryNameTh?: unknown;
      };

      const productId = typeof body.productId === 'string' ? sanitizeMenuProductId(body.productId) : null;
      const categoryId = typeof body.categoryId === 'string' ? body.categoryId.trim() : '';
      const productNameTh =
        typeof body.productNameTh === 'string' ? body.productNameTh.trim().slice(0, 160) : '';
      const categoryNameTh =
        typeof body.categoryNameTh === 'string' ? body.categoryNameTh.trim().slice(0, 120) : '';

      if (!productId || !categoryId || !productNameTh) {
        res.status(400).json({ ok: false, error: 'กรุณาระบุ productId, categoryId และชื่อเมนูให้ครบถ้วน' });
        return;
      }

      if (activeGenerationProductId && activeGenerationProductId !== productId) {
        res.status(409).json({
          ok: false,
          code: 'GENERATION_LOCKED',
          error: `ระบบกำลังประมวลผลรายการ ${activeGenerationProductId} อยู่ (ระบบทำงานทีละ 1 รายการเพื่อป้องกันซ้ำซ้อน)`,
        });
        return;
      }

      activeGenerationProductId = productId;
      try {
        const analysis = buildMenuImagePrompt({
          productId,
          productNameTh,
          categoryId,
          categoryNameTh,
        });

        // User declined Paid API Key setup — do NOT invoke paid Gemini image models automatically.
        res
          .status(200)
          .setHeader('Cache-Control', 'no-store')
          .setHeader('X-Content-Type-Options', 'nosniff')
          .json({
            ok: false,
            code: 'PAID_IMAGE_API_DISABLED',
            message:
              'ระบบสร้างภาพอัตโนมัติด้วย Gemini Image ต้องใช้ Paid API Key (ซึ่งถูกปิดไว้ตามการตั้งค่าของคุณ) — ระบบได้สร้าง Commercial Prompt เฉพาะเมนูนี้ให้แล้ว สามารถคัดลอก Prompt หรือกด "อัปโหลดภาพเอง" เพื่อบันทึกเข้าโฟลเดอร์เมนูได้ทันที',
            analysis,
          });
      } finally {
        activeGenerationProductId = null;
      }
    } catch (error) {
      activeGenerationProductId = null;
      console.error('[MenuImageStudio] POST /generate error:', error);
      res.status(500).json({ ok: false, error: 'เกิดข้อผิดพลาดระหว่างประมวลผลเมนู' });
    }
  });

  // Duplicate & coverage audit across all menu products (authenticated admin only)
  router.post('/audit', async (req, res) => {
    try {
      const actor = await verifyAdminAuth(req);
      if (!actor) {
        res.status(401).json({
          ok: false,
          code: 'UNAUTHORIZED',
          error: 'ต้องเข้าสู่ระบบผู้ดูแลร้านก่อนตรวจสอบภาพซ้ำ',
        });
        return;
      }

      const body = (req.body ?? {}) as {
        products?: Array<{ id?: string; nameTh?: string; categoryId?: string; imageUrl?: string }>;
      };
      const products = Array.isArray(body.products) ? body.products.slice(0, 500) : [];
      const manifest = syncManifestWithDisk();

      const missingOrPlaceholderIds: string[] = [];
      const brokenFileIds: string[] = [];
      const uniqueReadyIds: string[] = [];
      const urlToProducts = new Map<string, string[]>();

      for (const p of products) {
        const pid = typeof p.id === 'string' ? sanitizeMenuProductId(p.id) : null;
        if (!pid) continue;

        const manifestRec = manifest.items[pid];
        const effectiveUrl = manifestRec?.imageUrl || p.imageUrl || '';
        const cleanUrl = stripImageQuery(effectiveUrl);

        if (!cleanUrl || isSharedFallbackMenuImage(cleanUrl)) {
          missingOrPlaceholderIds.push(pid);
          continue;
        }

        // Verify local /menu/... file exists on disk
        if (cleanUrl.startsWith('/menu/')) {
          const parts = cleanUrl.slice('/menu/'.length).split('/');
          if (parts.length !== 2) {
            brokenFileIds.push(pid);
            continue;
          }
          const abs = resolveConfinedPath(baseMenuDir, parts[0], parts[1]);
          if (!abs || !fs.existsSync(abs)) {
            brokenFileIds.push(pid);
            continue;
          }
        }

        uniqueReadyIds.push(pid);
        const list = urlToProducts.get(cleanUrl) ?? [];
        list.push(pid);
        urlToProducts.set(cleanUrl, list);
      }

      const duplicateUrlGroups: Array<{ imageUrl: string; productIds: string[] }> = [];
      for (const [imageUrl, productIds] of urlToProducts.entries()) {
        if (productIds.length > 1) {
          duplicateUrlGroups.push({ imageUrl, productIds });
        }
      }

      const duplicateHashGroups = computeDuplicateHashGroups(manifest.items);

      res
        .status(200)
        .setHeader('Cache-Control', 'no-store')
        .setHeader('X-Content-Type-Options', 'nosniff')
        .json({
          ok: true,
          auditedAt: new Date().toISOString(),
          totalProducts: products.length,
          uniqueReadyCount: uniqueReadyIds.length,
          missingOrPlaceholderCount: missingOrPlaceholderIds.length,
          brokenFileCount: brokenFileIds.length,
          duplicateUrlGroupCount: duplicateUrlGroups.length,
          duplicateHashGroupCount: duplicateHashGroups.length,
          missingOrPlaceholderIds,
          brokenFileIds,
          duplicateUrlGroups,
          duplicateHashGroups,
        });
    } catch (error) {
      console.error('[MenuImageStudio] POST /audit error:', error);
      res.status(500).json({ ok: false, error: 'ไม่สามารถตรวจสอบภาพซ้ำได้' });
    }
  });

  // Delete a single product's stored image (authenticated admin only)
  router.delete('/:productId', async (req, res) => {
    try {
      const actor = await verifyAdminAuth(req);
      if (!actor) {
        res.status(401).json({
          ok: false,
          code: 'UNAUTHORIZED',
          error: 'ต้องเข้าสู่ระบบผู้ดูแลร้านก่อนลบภาพเมนู',
        });
        return;
      }

      const productId = sanitizeMenuProductId(req.params.productId || '');
      if (!productId) {
        res.status(400).json({ ok: false, error: 'รหัสสินค้าไม่ถูกต้อง' });
        return;
      }

      removeOldProductFiles(productId);
      const manifest = syncManifestWithDisk();
      delete manifest.items[productId];
      writeManifest(manifest);

      res
        .status(200)
        .setHeader('Cache-Control', 'no-store')
        .json({ ok: true, productId });
    } catch (error) {
      console.error('[MenuImageStudio] DELETE error:', error);
      res.status(500).json({ ok: false, error: 'ไม่สามารถลบภาพเมนูได้' });
    }
  });

  return router;
}
