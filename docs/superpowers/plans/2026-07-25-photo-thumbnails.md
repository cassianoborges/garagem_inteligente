# Photo Thumbnails for Faster HomePage Load — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the vehicle list on HomePage load fast by serving small pre-generated thumbnails (instead of multi-MB originals) for the cover photo and the photo-gallery strip, without changing photo ordering/cover-selection logic.

**Architecture:** Generate an 800px/quality-75 JPEG thumbnail with `sharp` at upload time, store its path in two new nullable columns on `fotos_veiculos` (`thumb_url`, `thumb_path`), and have the cover-photo SQL query `COALESCE(thumb_url, url)` so it transparently prefers the thumbnail once one exists. A one-off backfill script generates thumbnails for the ~651 photos that already exist.

**Tech Stack:** Node/Express/PostgreSQL backend (compiled JS, no TS source present — see constraints), `sharp` for image resizing, React/TypeScript frontend.

## Global Constraints

- **No git repository exists in `/var/www/autocastro`.** There are no commit steps in this plan — do not run `git commit`. Track task completion via the plan checkboxes only.
- **`backend/src` does not exist on this machine** — only `backend/dist` (the compiled JS actually run by PM2) is present, and there is no build step to regenerate it. Every backend task below edits files under `backend/dist/**` directly, by hand, matching the existing compiled-JS style (plain `require`, `"use strict"`, no TypeScript types).
- **No automated test framework exists in this repo** (no test files, no test script in either `package.json`). Verification steps use direct script execution and DB/file checks instead of a test runner — run exactly the commands given and compare against the stated expected output.
- **Backend deploy:** after editing any file under `backend/dist/**`, run `pm2 restart autocastro-api` (cwd `/var/www/autocastro/backend`, or `pm2 restart autocastro-api` from anywhere since PM2 is global) for changes to take effect. The process runs on port 3005.
- **Frontend deploy:** frontend is served by `serve -s dist -l 5173` (PM2 process `autocastro-frontend`), which reads straight from the built `dist/` folder — no restart needed, just `npm run build` from `/var/www/autocastro` (repo root).
- **Thumbnail spec (must stay identical everywhere it's generated):** `sharp(buffer).resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 75 })`. This exact call is used in both `storage.js` (Task 3) and the backfill script (Task 6) — if one changes, change the other.
- Photo-ordering / cover-selection logic (`ORDER BY ordem, created_at`, video-extension exclusion) is never modified by this plan — only which column (`url` vs `thumb_url`) is selected.

---

## File Structure

- **Modify** `backend/package.json` / `backend/node_modules` — add `sharp` dependency.
- **Modify** `backend/dist/db/fix.js` — extend the existing schema-fix script to add `thumb_url`/`thumb_path` columns to `fotos_veiculos` (this script already inspects `fotos_veiculos` columns; it's the established place for ad-hoc schema fixes here).
- **Modify** `backend/dist/services/storage.js` — `uploadPhoto()` generates a thumbnail alongside the original; `deletePhoto()` accepts and removes an optional thumb path.
- **Modify** `backend/dist/routes/fotos.js` — `POST /:id/fotos` stores the new thumb columns; `DELETE /foto/:fotoId` passes the thumb path to `deletePhoto`.
- **Modify** `backend/dist/routes/veiculos.js` — the two `foto_capa` subqueries prefer `thumb_url`; `DELETE /:id` also cleans up thumb files.
- **Create** `backend/dist/db/backfill_thumbs.js` — one-off script, generates thumbnails for existing photos.
- **Modify** `src/lib/types.ts` — add `thumb_url` to `FotoVeiculo`.
- **Modify** `src/components/PhotoGallery.tsx` — the 64px thumbnail strip prefers `thumb_url`.

---

### Task 1: Install and verify `sharp`

**Files:**
- Modify: `backend/package.json` (dependency added automatically by `npm install`)

**Interfaces:**
- Produces: a working `sharp` module importable via `require('sharp')` from any file under `backend/dist/**`.

- [ ] **Step 1: Install sharp**

```bash
cd /var/www/autocastro/backend
npm install sharp
```

- [ ] **Step 2: Verify it loads and can actually encode an image (exercises the native binary, not just the JS wrapper)**

```bash
cd /var/www/autocastro/backend
node -e "
const sharp = require('sharp');
sharp({ create: { width: 10, height: 10, channels: 3, background: 'red' } })
  .jpeg({ quality: 75 })
  .toBuffer()
  .then(buf => { console.log('OK, buffer bytes:', buf.length); process.exit(0); })
  .catch(err => { console.error('FAIL:', err); process.exit(1); });
"
```

Expected: `OK, buffer bytes: <some number>` and exit code 0. If this fails with a native-binding error, stop and resolve it (e.g. `npm rebuild sharp` or check Node/OS compatibility) before continuing — nothing downstream will work otherwise.

---

### Task 2: Add `thumb_url` / `thumb_path` columns to `fotos_veiculos`

**Files:**
- Modify: `backend/dist/db/fix.js`

**Interfaces:**
- Produces: `fotos_veiculos.thumb_url TEXT NULL`, `fotos_veiculos.thumb_path TEXT NULL` — consumed by Tasks 4, 5, 6.

- [ ] **Step 1: Extend `fix.js` to add the two columns**

Find this block near the end of `backend/dist/db/fix.js`:

```js
        // Verificar fotos_veiculos também
        const fotoCols = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'fotos_veiculos'
    `);
        console.log('Current fotos_veiculos columns:', fotoCols.rows.map((r) => r.column_name).join(', '));
        console.log('\n✨ Fix completed!');
```

Replace it with:

```js
        // Verificar fotos_veiculos também
        const fotoCols = await client.query(`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'fotos_veiculos'
    `);
        console.log('Current fotos_veiculos columns:', fotoCols.rows.map((r) => r.column_name).join(', '));
        const fotoColNames = fotoCols.rows.map((r) => r.column_name);
        for (const col of ['thumb_url', 'thumb_path']) {
            if (!fotoColNames.includes(col)) {
                await client.query(`ALTER TABLE fotos_veiculos ADD COLUMN IF NOT EXISTS ${col} TEXT`);
                console.log(`✅ Added column ${col} to fotos_veiculos`);
            }
            else {
                console.log(`ℹ️  Column ${col} already exists`);
            }
        }
        console.log('\n✨ Fix completed!');
```

- [ ] **Step 2: Run it**

The `db:fix` npm script points at `src/db/fix.ts` (which doesn't exist here) — run the compiled file directly instead:

```bash
cd /var/www/autocastro/backend
node dist/db/fix.js
```

Expected output includes `✅ Added column thumb_url to fotos_veiculos`, `✅ Added column thumb_path to fotos_veiculos`, and ends with `✨ Fix completed!` (exit code 0). Running it a second time should print `ℹ️  Column thumb_url already exists` / `ℹ️  Column thumb_path already exists` instead — confirms it's idempotent.

- [ ] **Step 3: Verify the columns exist directly**

```bash
cd /var/www/autocastro/backend
node -e "
require('dotenv').config();
const { pool } = require('./dist/db/pool');
pool.query(\"SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'fotos_veiculos' AND column_name IN ('thumb_url','thumb_path')\")
  .then(r => { console.log(r.rows); process.exit(0); });
"
```

Expected: two rows, both `data_type: 'text'`, both `is_nullable: 'YES'`.

---

### Task 3: Generate a thumbnail on upload — `storage.js`

**Files:**
- Modify: `backend/dist/services/storage.js`

**Interfaces:**
- Consumes: `sharp` (Task 1).
- Produces: `uploadPhoto(buffer, originalname, mimetype, veiculoId, fotoId)` now resolves to `{ url, storagePath, thumbUrl, thumbPath }` (`thumbUrl`/`thumbPath` are `null` for videos or if thumbnailing fails). `deletePhoto(storagePath, thumbPath)` — `thumbPath` is optional; when provided, also unlinks it. Both consumed by Task 4 (`fotos.js`) and Task 5 (`veiculos.js`).

- [ ] **Step 1: Replace the full contents of `backend/dist/services/storage.js`**

Current content:

```js
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureBucketExists = ensureBucketExists;
exports.uploadPhoto = uploadPhoto;
exports.deletePhoto = deletePhoto;
const fs = require('fs');
const path = require('path');
const dotenv_1 = require("dotenv");
dotenv_1.config();
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../fotos');
const BASE_URL = process.env.BASE_URL || 'https://autocastroback.cvconsultoria.com.br';
function ensureBucketExists() {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    console.log(`✅ Storage local pronto: ${UPLOAD_DIR}`);
}
async function uploadPhoto(buffer, originalname, mimetype, veiculoId, fotoId) {
    const ext = path.extname(originalname).toLowerCase() || '.bin';
    const vehicleDir = path.join(UPLOAD_DIR, veiculoId);
    fs.mkdirSync(vehicleDir, { recursive: true });
    const filename = `${fotoId}${ext}`;
    const storagePath = path.join(vehicleDir, filename);
    fs.writeFileSync(storagePath, buffer);
    const url = `${BASE_URL}/api/foto/${veiculoId}/${filename}`;
    return { url, storagePath };
}
async function deletePhoto(storagePath) {
    try {
        fs.unlinkSync(storagePath);
    }
    catch (e) {
        // ignora se o arquivo não existe
    }
}
```

Replace with:

```js
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureBucketExists = ensureBucketExists;
exports.uploadPhoto = uploadPhoto;
exports.deletePhoto = deletePhoto;
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const dotenv_1 = require("dotenv");
dotenv_1.config();
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../fotos');
const BASE_URL = process.env.BASE_URL || 'https://autocastroback.cvconsultoria.com.br';
function ensureBucketExists() {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    console.log(`✅ Storage local pronto: ${UPLOAD_DIR}`);
}
async function makeThumbnailBuffer(buffer) {
    return sharp(buffer)
        .resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 75 })
        .toBuffer();
}
async function uploadPhoto(buffer, originalname, mimetype, veiculoId, fotoId) {
    const ext = path.extname(originalname).toLowerCase() || '.bin';
    const vehicleDir = path.join(UPLOAD_DIR, veiculoId);
    fs.mkdirSync(vehicleDir, { recursive: true });
    const filename = `${fotoId}${ext}`;
    const storagePath = path.join(vehicleDir, filename);
    fs.writeFileSync(storagePath, buffer);
    const url = `${BASE_URL}/api/foto/${veiculoId}/${filename}`;

    let thumbUrl = null;
    let thumbPath = null;
    if (mimetype.startsWith('image/')) {
        try {
            const thumbBuffer = await makeThumbnailBuffer(buffer);
            const thumbFilename = `${fotoId}_thumb.jpg`;
            thumbPath = path.join(vehicleDir, thumbFilename);
            fs.writeFileSync(thumbPath, thumbBuffer);
            thumbUrl = `${BASE_URL}/api/foto/${veiculoId}/${thumbFilename}`;
        }
        catch (err) {
            console.error(`[thumbnail] Falha ao gerar thumbnail para foto ${fotoId}:`, err.message);
            thumbUrl = null;
            thumbPath = null;
        }
    }

    return { url, storagePath, thumbUrl, thumbPath };
}
async function deletePhoto(storagePath, thumbPath) {
    try {
        fs.unlinkSync(storagePath);
    }
    catch (e) {
        // ignora se o arquivo não existe
    }
    if (thumbPath) {
        try {
            fs.unlinkSync(thumbPath);
        }
        catch (e) {
            // ignora se o arquivo não existe
        }
    }
}
```

- [ ] **Step 2: Verify in isolation, without touching production data**

Run this from `backend/`, pointing `UPLOAD_DIR` at a scratch directory so nothing lands in the real `fotos/` folder:

```bash
cd /var/www/autocastro/backend
SAMPLE=$(find fotos -iname '*.jpg' -o -iname '*.jpeg' | head -1)
echo "Using sample: $SAMPLE ($(du -h "$SAMPLE" | cut -f1))"
UPLOAD_DIR=/tmp/thumb-verify node -e "
const fs = require('fs');
const { uploadPhoto, deletePhoto } = require('./dist/services/storage');
const buffer = fs.readFileSync(process.env.SAMPLE || '$SAMPLE');
uploadPhoto(buffer, 'sample.jpg', 'image/jpeg', 'verify-vehicle', 'verify-foto').then(async (res) => {
  console.log('uploadPhoto result:', res);
  const origSize = fs.statSync(res.storagePath).size;
  const thumbSize = fs.statSync(res.thumbPath).size;
  console.log('original bytes:', origSize, 'thumb bytes:', thumbSize);
  if (!(thumbSize < origSize)) { console.error('FAIL: thumb is not smaller than original'); process.exit(1); }
  await deletePhoto(res.storagePath, res.thumbPath);
  console.log('after delete, original exists:', fs.existsSync(res.storagePath), 'thumb exists:', fs.existsSync(res.thumbPath));
  process.exit(0);
}).catch(err => { console.error('FAIL:', err); process.exit(1); });
"
rm -rf /tmp/thumb-verify
```

Expected: `uploadPhoto result` shows non-null `thumbUrl`/`thumbPath`; `thumb bytes` is meaningfully smaller than `original bytes`; final line shows `original exists: false thumb exists: false`.

---

### Task 4: Wire thumbnail columns into the photo-upload/delete routes — `fotos.js`

**Files:**
- Modify: `backend/dist/routes/fotos.js`

**Interfaces:**
- Consumes: `uploadPhoto()` / `deletePhoto()` from Task 3; `thumb_url`/`thumb_path` columns from Task 2.
- Produces: `POST /:id/fotos` response rows and `GET /:id/fotos` rows now include populated `thumb_url`/`thumb_path` for newly uploaded images.

- [ ] **Step 1: Store the thumb columns on upload**

In `backend/dist/routes/fotos.js`, find:

```js
    const fotoId = (0, uuid_1.v4)();
    const { url, storagePath } = await (0, storage_1.uploadPhoto)(req.file.buffer, req.file.originalname, req.file.mimetype, id, fotoId);
    // Calcular próxima ordem
    const ordemResult = await (0, pool_1.query)('SELECT COALESCE(MAX(ordem), -1) + 1 as proxima FROM fotos_veiculos WHERE veiculo_id = $1', [id]);
    const ordem = ordemResult.rows[0].proxima;
    const result = await (0, pool_1.query)(`INSERT INTO fotos_veiculos (id, veiculo_id, url, storage_path, ordem)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`, [fotoId, id, url, storagePath, ordem]);
    return res.status(201).json(result.rows[0]);
```

Replace with:

```js
    const fotoId = (0, uuid_1.v4)();
    const { url, storagePath, thumbUrl, thumbPath } = await (0, storage_1.uploadPhoto)(req.file.buffer, req.file.originalname, req.file.mimetype, id, fotoId);
    // Calcular próxima ordem
    const ordemResult = await (0, pool_1.query)('SELECT COALESCE(MAX(ordem), -1) + 1 as proxima FROM fotos_veiculos WHERE veiculo_id = $1', [id]);
    const ordem = ordemResult.rows[0].proxima;
    const result = await (0, pool_1.query)(`INSERT INTO fotos_veiculos (id, veiculo_id, url, storage_path, ordem, thumb_url, thumb_path)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`, [fotoId, id, url, storagePath, ordem, thumbUrl, thumbPath]);
    return res.status(201).json(result.rows[0]);
```

- [ ] **Step 2: Clean up the thumb file on delete**

In the same file, find:

```js
    const foto = fotoResult.rows[0];
    try {
        await (0, storage_1.deletePhoto)(foto.storage_path);
    }
    catch (err) {
        console.error('Storage delete error:', err);
    }
```

Replace with:

```js
    const foto = fotoResult.rows[0];
    try {
        await (0, storage_1.deletePhoto)(foto.storage_path, foto.thumb_path);
    }
    catch (err) {
        console.error('Storage delete error:', err);
    }
```

- [ ] **Step 3: Restart the API**

```bash
pm2 restart autocastro-api
pm2 logs autocastro-api --lines 20 --nostream
```

Expected: process restarts cleanly, log tail shows the normal startup lines (e.g. `✅ Storage local pronto`) with no stack trace/crash loop.

- [ ] **Step 4: Verify with a real end-to-end upload against a disposable test row**

This requires an existing `veiculo_id` you own. Get one and a valid JWT first (replace `SEU_EMAIL`/`SUA_SENHA` with real login credentials for this AutoCastro account):

```bash
cd /var/www/autocastro/backend
TOKEN=$(curl -s -X POST http://localhost:3005/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"SEU_EMAIL","senha":"SUA_SENHA"}' | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).token))")
VEICULO_ID=$(curl -s http://localhost:3005/api/veiculos?limit=1 -H "Authorization: Bearer $TOKEN" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).data[0].id))")
echo "veiculo: $VEICULO_ID"
SAMPLE=$(find fotos -iname '*.jpg' | head -1)
RESP=$(curl -s -X POST "http://localhost:3005/api/veiculos/$VEICULO_ID/fotos" \
  -H "Authorization: Bearer $TOKEN" \
  -F "foto=@$SAMPLE")
echo "$RESP"
FOTO_ID=$(echo "$RESP" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).id))")
curl -s -X DELETE "http://localhost:3005/api/veiculos/foto/$FOTO_ID" -H "Authorization: Bearer $TOKEN"
```

Expected: the POST response JSON has non-null `thumb_url` (ending in `_thumb.jpg`) and `thumb_path`. The DELETE call returns `{"success":true}`. This uploads and immediately deletes a real test photo on an existing vehicle, so it leaves no lasting data behind.

---

### Task 5: Prefer the thumbnail in the cover-photo query and clean it up on vehicle delete — `veiculos.js`

**Files:**
- Modify: `backend/dist/routes/veiculos.js`

**Interfaces:**
- Consumes: `thumb_url` column (Task 2), `deletePhoto(storagePath, thumbPath)` (Task 3).
- Produces: `GET /api/veiculos` and `GET /api/veiculos?busca=...` responses' `foto_capa` field now returns the thumbnail URL when one exists — consumed directly by `VehicleCard.tsx` (no frontend change needed there).

- [ ] **Step 1: Update both `foto_capa` subqueries**

In `backend/dist/routes/veiculos.js`, this exact line appears twice (in the no-`busca` branch and the `busca` branch of `GET /`):

```js
              (SELECT url FROM fotos_veiculos f WHERE f.veiculo_id = v.id AND f.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$' ORDER BY f.ordem, f.created_at LIMIT 1) AS foto_capa,
```

and

```js
          (SELECT url FROM fotos_veiculos f WHERE f.veiculo_id = v.id AND f.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$' ORDER BY f.ordem, f.created_at LIMIT 1) AS foto_capa,
```

(the only difference is leading whitespace — both are the same query, one just has 2 extra spaces of indentation). Replace the `SELECT url` in **both** with `SELECT COALESCE(thumb_url, url)`, keeping everything else (including each line's own indentation) identical:

```js
              (SELECT COALESCE(thumb_url, url) FROM fotos_veiculos f WHERE f.veiculo_id = v.id AND f.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$' ORDER BY f.ordem, f.created_at LIMIT 1) AS foto_capa,
```

```js
          (SELECT COALESCE(thumb_url, url) FROM fotos_veiculos f WHERE f.veiculo_id = v.id AND f.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$' ORDER BY f.ordem, f.created_at LIMIT 1) AS foto_capa,
```

- [ ] **Step 2: Clean up thumb files when a vehicle is deleted**

Find, in the `DELETE /:id` handler:

```js
    const fotos = await (0, pool_1.query)(
        'SELECT storage_path FROM fotos_veiculos WHERE veiculo_id = $1',
        [id]
    );
    if (fotos.rows.length > 0) {
        const { deletePhoto } = await Promise.resolve().then(() => __importStar(require('../services/storage')));
        for (const foto of fotos.rows) {
            try {
                await deletePhoto(foto.storage_path);
            } catch { }
        }
    }
```

Replace with:

```js
    const fotos = await (0, pool_1.query)(
        'SELECT storage_path, thumb_path FROM fotos_veiculos WHERE veiculo_id = $1',
        [id]
    );
    if (fotos.rows.length > 0) {
        const { deletePhoto } = await Promise.resolve().then(() => __importStar(require('../services/storage')));
        for (const foto of fotos.rows) {
            try {
                await deletePhoto(foto.storage_path, foto.thumb_path);
            } catch { }
        }
    }
```

- [ ] **Step 3: Restart the API**

```bash
pm2 restart autocastro-api
pm2 logs autocastro-api --lines 20 --nostream
```

Expected: clean restart, no crash.

- [ ] **Step 4: Verify `foto_capa` now returns the thumbnail for the photo uploaded/left over in Task 4's test (if you re-upload one), and falls back to `url` for older photos**

```bash
cd /var/www/autocastro/backend
node -e "
require('dotenv').config();
const { pool } = require('./dist/db/pool');
pool.query(\"SELECT id, thumb_url, url FROM fotos_veiculos WHERE thumb_url IS NOT NULL LIMIT 1\")
  .then(r => { console.log('has thumb:', r.rows[0]); return pool.query(\"SELECT id, thumb_url, url FROM fotos_veiculos WHERE thumb_url IS NULL LIMIT 1\"); })
  .then(r => { console.log('no thumb yet:', r.rows[0]); process.exit(0); });
"
```

Then confirm the list endpoint reflects it (reuse `$TOKEN` from Task 4, or log in again the same way):

```bash
curl -s "http://localhost:3005/api/veiculos?limit=3" -H "Authorization: Bearer $TOKEN" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const j=JSON.parse(d);console.log(j.data.map(v=>({id:v.id, foto_capa:v.foto_capa})));})"
```

Expected: for any vehicle whose top photo already has a `thumb_url` (none will yet, until Task 6 backfills — this is just confirming the query logic doesn't error and returns a sensible `url`-based fallback today).

---

### Task 6: Backfill thumbnails for existing photos

**Files:**
- Create: `backend/dist/db/backfill_thumbs.js`

**Interfaces:**
- Consumes: `sharp` (Task 1), `pool` from `backend/dist/db/pool.js`, `thumb_url`/`thumb_path` columns (Task 2). Uses the exact same resize/quality settings as `storage.js` (Task 3) — see Global Constraints.
- Produces: `thumb_url`/`thumb_path` populated on all pre-existing, non-video `fotos_veiculos` rows.

- [ ] **Step 1: Create the script**

`backend/dist/db/backfill_thumbs.js`:

```js
"use strict";
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const dotenv = require('dotenv');
dotenv.config();
const { pool } = require('./pool');

const VIDEO_EXT_RE = /\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$/i;
const CONCURRENCY = 5;

async function makeThumbnailBuffer(buffer) {
    return sharp(buffer)
        .resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 75 })
        .toBuffer();
}

async function processOne(row) {
    const { id, veiculo_id, url, storage_path } = row;
    if (VIDEO_EXT_RE.test(url)) {
        return { id, skipped: true };
    }
    try {
        const buffer = fs.readFileSync(storage_path);
        const thumbBuffer = await makeThumbnailBuffer(buffer);
        const thumbFilename = `${id}_thumb.jpg`;
        const thumbPath = path.join(path.dirname(storage_path), thumbFilename);
        fs.writeFileSync(thumbPath, thumbBuffer);
        const thumbUrl = url.replace(/\/[^/]+$/, `/${thumbFilename}`);
        await pool.query('UPDATE fotos_veiculos SET thumb_url = $1, thumb_path = $2 WHERE id = $3', [thumbUrl, thumbPath, id]);
        return { id, ok: true };
    }
    catch (err) {
        console.error(`[backfill] Falha na foto ${id} (veiculo ${veiculo_id}):`, err.message);
        return { id, error: err.message };
    }
}

async function run() {
    const { rows } = await pool.query(
        `SELECT id, veiculo_id, url, storage_path FROM fotos_veiculos WHERE thumb_url IS NULL ORDER BY created_at`
    );
    console.log(`Encontradas ${rows.length} fotos sem thumbnail.`);
    let done = 0, ok = 0, skipped = 0, failed = 0;
    for (let i = 0; i < rows.length; i += CONCURRENCY) {
        const batch = rows.slice(i, i + CONCURRENCY);
        const results = await Promise.all(batch.map(processOne));
        for (const r of results) {
            done++;
            if (r.skipped) skipped++;
            else if (r.ok) ok++;
            else failed++;
        }
        console.log(`Progresso: ${done}/${rows.length}`);
    }
    console.log(`\n✨ Backfill completo. ok=${ok} skipped=${skipped} failed=${failed}`);
    process.exit(failed > 0 ? 1 : 0);
}

run().catch(err => {
    console.error('❌ Backfill error:', err);
    process.exit(1);
});
```

- [ ] **Step 2: Run it**

```bash
cd /var/www/autocastro/backend
node dist/db/backfill_thumbs.js
```

Expected: prints `Encontradas 651 fotos sem thumbnail.` (or however many are currently in the DB), progress lines, then `✨ Backfill completo. ok=<N> skipped=<M> failed=0` with exit code 0. If `failed` is nonzero, read the `[backfill] Falha na foto ...` lines above it before deciding whether to re-run (it's safe to re-run — it only touches rows still missing `thumb_url`).

- [ ] **Step 3: Verify against the DB and disk**

```bash
cd /var/www/autocastro/backend
node -e "
require('dotenv').config();
const { pool } = require('./dist/db/pool');
Promise.all([
  pool.query(\"SELECT COUNT(*) FROM fotos_veiculos WHERE thumb_url IS NOT NULL\"),
  pool.query(\"SELECT COUNT(*) FROM fotos_veiculos WHERE thumb_url IS NULL AND url !~* '\\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)\$'\"),
]).then(([withThumb, missingNonVideo]) => {
  console.log('with thumb_url:', withThumb.rows[0].count);
  console.log('non-video still missing thumb_url (should be 0):', missingNonVideo.rows[0].count);
  process.exit(0);
});
"
find fotos -iname '*_thumb.jpg' | wc -l
```

Expected: `non-video still missing thumb_url` is `0`; the `_thumb.jpg` file count roughly matches `with thumb_url` count.

- [ ] **Step 4: Confirm the HomePage query now actually returns thumbnails**

Reuse `$TOKEN` from Task 4 (or log in again):

```bash
curl -s "http://localhost:3005/api/veiculos?limit=3" -H "Authorization: Bearer $TOKEN" | node -e "let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>{const j=JSON.parse(d);console.log(j.data.map(v=>({id:v.id, foto_capa:v.foto_capa})));})"
```

Expected: `foto_capa` values now end in `_thumb.jpg` for vehicles that have a non-video photo.

---

### Task 7: Frontend — use `thumb_url` in the photo-gallery strip

**Files:**
- Modify: `src/lib/types.ts`
- Modify: `src/components/PhotoGallery.tsx`

**Interfaces:**
- Consumes: `thumb_url` field now present on `FotoVeiculo` objects returned by the backend (Tasks 4-6).
- Produces: `FotoVeiculo.thumb_url?: string | null` — no other component depends on this type change (`VehicleCard.tsx` only reads `veiculo.foto_capa`, already updated server-side).

- [ ] **Step 1: Add the field to the type**

In `src/lib/types.ts`, find the `FotoVeiculo` interface (starts around line 37) and add `thumb_url` next to `url`. Read the file first to get the exact current field list, then add:

```ts
  thumb_url?: string | null;
```

as a new property in that interface (keep every existing field as-is).

- [ ] **Step 2: Use it in the 64px thumbnail strip**

In `src/components/PhotoGallery.tsx`, find:

```tsx
function MediaThumb({ url }: { url: string; active: boolean }) {
  if (isVideoUrl(url)) {
    return (
      <video
        src={url}
        className="w-full h-full object-cover"
        muted
        playsInline
        preload="metadata"
      />
    );
  }
  return <img src={url} alt="" className="w-full h-full object-cover" />;
}
```

and the call site:

```tsx
      <button type="button" onClick={onSelect} className="w-full h-full">
        <MediaThumb url={foto.url} active={active} />
      </button>
```

Replace `MediaThumb`'s prop with the full `foto` object (so it can pick `thumb_url` for images but keep `url` for the video-detection/playback path) and update the call site:

```tsx
function MediaThumb({ foto }: { foto: FotoVeiculo; active: boolean }) {
  if (isVideoUrl(foto.url)) {
    return (
      <video
        src={foto.url}
        className="w-full h-full object-cover"
        muted
        playsInline
        preload="metadata"
      />
    );
  }
  return <img src={foto.thumb_url ?? foto.url} alt="" className="w-full h-full object-cover" />;
}
```

```tsx
      <button type="button" onClick={onSelect} className="w-full h-full">
        <MediaThumb foto={foto} active={active} />
      </button>
```

(`foto` is already in scope inside `SortableThumb`, which receives it as a prop — no new imports needed since `FotoVeiculo` is already imported at the top of this file.)

- [ ] **Step 3: Build and typecheck**

```bash
cd /var/www/autocastro
npm run build
```

Expected: builds successfully (`tsc && vite build`) with no type errors. If `tsc` complains about `MediaThumb`'s prop shape, double check every call site of `MediaThumb` was updated (there should be exactly one, in `SortableThumb`).

- [ ] **Step 4: Manual visual check**

Open the app in a browser (`https://autocastro.cvconsultoria.com.br/`), open any vehicle with multiple photos, open the browser devtools Network tab, and confirm the small photo-strip thumbnails load `..._thumb.jpg` URLs (not the full-size originals).

---

### Task 8: Final end-to-end verification

**Files:** none (verification only).

- [ ] **Step 1: Confirm HomePage payload size dropped**

In a browser devtools Network tab, open `https://autocastro.cvconsultoria.com.br/` (or `http://77.42.69.91:5173/`) freshly (empty cache), and check the total transferred size of the `foto_capa` image requests for the visible vehicle cards. Each should now be roughly in the tens-of-KB to ~150KB range (800px/quality-75 JPEGs), not multiple MB.

- [ ] **Step 2: Confirm a freshly uploaded photo still becomes the cover correctly, respecting ordering**

Using the app UI: open an existing vehicle, add a new photo, and use the "set as cover" (star) action from `PhotoGallery`. Reload the HomePage list and confirm that vehicle's card now shows that same newly-set-cover photo (as a thumbnail) — i.e. cover selection still honors `ordem` exactly as before, just via the smaller image.

- [ ] **Step 3: Confirm deleting a photo also removes its thumbnail file from disk**

```bash
cd /var/www/autocastro/backend
BEFORE=$(find fotos -iname '*_thumb.jpg' | wc -l)
# delete a photo you don't need via the app UI (PhotoGallery trash icon), then:
AFTER=$(find fotos -iname '*_thumb.jpg' | wc -l)
echo "before=$BEFORE after=$AFTER"
```

Expected: `AFTER` is `BEFORE - 1` (assuming the deleted photo wasn't a video, which never had a thumb file).
