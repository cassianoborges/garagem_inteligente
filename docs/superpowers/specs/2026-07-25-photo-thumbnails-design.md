# Photo Thumbnails for Faster HomePage Load — Design

## Goal
The HomePage (vehicle list) loads slowly. Root cause: each `VehicleCard` shows `foto_capa`, which today is always the full-resolution original photo (avg ~500KB, many 4-5MB) served straight from disk with no resizing. Up to 20 cards per page means several tens of MB per page load.

Generate a small thumbnail per photo, serve that for the cover image (and the small photo-strip in the gallery), while keeping ordering/cover-selection logic untouched.

## Context / constraints
- `backend/src` does not exist on this machine (confirmed absent from disk and from the latest backup archive) — only `backend/dist` (compiled JS, run via PM2) is present. **All backend changes in this task are made directly in `backend/dist/**`.** There is no `npm run build` step to regenerate it from source for this change.
- Photo storage is local disk (`backend/fotos/<veiculo_id>/<fotoId>.<ext>`), served via `express.static` at `/api/foto`. (Note: this contradicts the Supabase Storage description in `CLAUDE.md` — out of scope to fix here, just noting the discrepancy.)
- `fotos_veiculos` schema today: `id, veiculo_id, url, storage_path, ordem, created_at`. No thumbnail columns.
- Cover-photo selection is already correct and untouched by this change:
  ```sql
  SELECT url FROM fotos_veiculos f
  WHERE f.veiculo_id = v.id
    AND f.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$'
  ORDER BY f.ordem, f.created_at LIMIT 1
  ```
  This appears twice in `backend/dist/routes/veiculos.js` (list query and get-by-id query).
- No image-processing library installed yet (`sharp`, `jimp` absent).

## Approach
Precompute a thumbnail at upload time (not on-demand), plus a one-off backfill script for the ~651 existing photos. Store the thumbnail path/URL in new nullable DB columns; all read queries `COALESCE` to the original when no thumbnail exists yet, so nothing breaks mid-rollout.

Thumbnail spec: JPEG, longest side 800px, quality 75, generated with `sharp`. One size only (YAGNI — 800px is already ~5-10x smaller than typical originals and works fine downscaled by the browser for the 64px gallery strip too).

## 1. Dependency
Install `sharp` in `backend/` (`npm install sharp` from `backend/`, ships prebuilt binaries for linux x64/node20 — verify it installs cleanly before wiring it in).

## 2. Schema change
Add two nullable columns to `fotos_veiculos`:
```sql
ALTER TABLE fotos_veiculos ADD COLUMN IF NOT EXISTS thumb_url TEXT;
ALTER TABLE fotos_veiculos ADD COLUMN IF NOT EXISTS thumb_path TEXT;
```
Run as a one-off script (same pattern as `db:fix`), since `db:migrate`'s `CREATE TABLE IF NOT EXISTS` won't alter the existing table.

## 3. Upload flow — `backend/dist/services/storage.js`
`uploadPhoto(buffer, originalname, mimetype, veiculoId, fotoId)` additionally, when `mimetype` starts with `image/`:
- Resize `buffer` with `sharp` to max 800px longest side, JPEG q75.
- Write to `<vehicleDir>/<fotoId>_thumb.jpg`.
- Return `thumbUrl` (`${BASE_URL}/api/foto/${veiculoId}/${fotoId}_thumb.jpg`) and `thumbPath` alongside the existing `url`/`storagePath`.
- Wrap the resize in try/catch: on failure (corrupt image, unsupported format, etc.) log and continue with `thumbUrl/thumbPath = null` — never fail the upload because thumbnailing failed.
- For `video/*` mimetypes, skip thumbnailing entirely (`thumbUrl/thumbPath = null`).

`deletePhoto(storagePath, thumbPath)`: also unlink the thumb file if `thumbPath` is present (ignore ENOENT, same as today).

## 4. Routes — `backend/dist/routes/fotos.js`
- `POST /:id/fotos`: pass the new `thumbUrl`/`thumbPath` into the `INSERT INTO fotos_veiculos (..., thumb_url, thumb_path) VALUES (...)`.
- `DELETE /foto/:fotoId`: pass `foto.thumb_path` into `deletePhoto`.
- `GET /:id/fotos` and `PUT /:id/fotos/ordem`: already `SELECT *`, so `thumb_url`/`thumb_path` are returned automatically once the columns exist — no query change needed.

## 5. Cover-photo query — `backend/dist/routes/veiculos.js`
Both occurrences of the `foto_capa` subquery change from `SELECT url` to `SELECT COALESCE(thumb_url, url)`, keeping the same `WHERE`/`ORDER BY`/`LIMIT` untouched:
```sql
(SELECT COALESCE(thumb_url, url) FROM fotos_veiculos f WHERE f.veiculo_id = v.id
 AND f.url !~* '\.(mp4|mov|webm|avi|mkv|m4v|3gp|wmv|flv|ogv)$'
 ORDER BY f.ordem, f.created_at LIMIT 1) AS foto_capa
```

## 6. Backfill script (one-off, run manually once after deploy)
A standalone Node script (not part of the running server) that:
- Selects all rows from `fotos_veiculos` where `thumb_url IS NULL` and `url` doesn't match the video-extension regex.
- For each, reads the original file from `storage_path`, generates the thumbnail with the same `sharp` settings as the upload path, writes `<fotoId>_thumb.jpg` next to the original, updates `thumb_url`/`thumb_path` on the row.
- Processes with limited concurrency (~5 at a time) to avoid a CPU spike.
- Idempotent — safe to re-run; only touches rows still missing `thumb_url`.

## 7. Frontend
- `src/lib/types.ts`: add `thumb_url?: string | null` to `FotoVeiculo`.
- `src/components/VehicleCard.tsx`: **no change** — already renders `veiculo.foto_capa`, which the backend now resolves to the thumbnail automatically.
- `src/components/PhotoGallery.tsx`: `MediaThumb` (the 64px photo-strip thumbnails) uses `foto.thumb_url ?? foto.url` instead of `foto.url`. The main aspect-video preview and the lightbox keep using `foto.url` (full resolution) — unchanged.

## Non-goals
- Not touching photo ordering/cover-selection logic — only which column is returned.
- Not adding multiple thumbnail sizes/responsive `srcset`.
- Not switching storage off local disk / onto Supabase Storage.
- Not moving `backend/dist` back to a `src` + build workflow — out of scope for this task.

## Deployment note
Backend changes are edited directly in `backend/dist/**` (no build step) and picked up on the next PM2 restart of the API process. Frontend changes need `npm run build` + redeploy, same as any other frontend change. The backfill script and the `ALTER TABLE` are run manually, once, after the backend restart.
