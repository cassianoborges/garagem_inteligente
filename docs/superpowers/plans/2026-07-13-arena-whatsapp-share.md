# Arena WhatsApp Share Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add two WhatsApp share buttons to the public Arena section — one to share the catalog link from the list page, one to share a specific vehicle from its detail page.

**Architecture:** Pure frontend change. A tiny shared helper (`src/lib/share.ts`) builds and opens a `wa.me` deep link with a pre-filled, URL-encoded message. Two call sites wire it into existing pages: `ArenaPage.tsx` (catalog) and `ArenaDetailPage.tsx` (single vehicle). No backend or routing changes.

**Tech Stack:** React 18 + TypeScript + Vite, lucide-react icons, Tailwind CSS. No test runner is configured in this project (`package.json` has only `dev`/`build`/`preview` — no jest/vitest). Verification for each task is: `tsc` type-check via `npm run build`, plus manual verification in the running dev server (`npm run dev`).

## Global Constraints

- Frontend root is constrained to `max-width: 480px` (`#root`) — buttons must fit the existing mobile-first icon-button sizing already used in the app (e.g. `w-9 h-9` / `p-2.5` glass buttons).
- Arena is a public route (no auth) — do not add any auth-gated behavior to these buttons.
- Share URL must resolve via `window.location.origin`, not a hardcoded domain, so it works correctly in dev/staging/production alike.
- No `navigator.share()` — go straight to the WhatsApp `wa.me` link per approved spec (`docs/superpowers/specs/2026-07-13-arena-whatsapp-share-design.md`).
- No share button on `VehicleCard` / the Arena grid — vehicle share only lives on `ArenaDetailPage`.

---

### Task 1: Shared WhatsApp helper + catalog share button

**Files:**
- Create: `src/lib/share.ts`
- Modify: `src/pages/ArenaPage.tsx:1-3` (imports), `:30-99` (add handler), `:106-120` (header JSX)

**Interfaces:**
- Produces: `shareOnWhatsApp(text: string): void` exported from `src/lib/share.ts` — opens `https://wa.me/?text=<encodeURIComponent(text)>` in a new tab. Task 2 imports this same function.

- [ ] **Step 1: Create the share helper**

Create `src/lib/share.ts`:
```ts
export function shareOnWhatsApp(text: string) {
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
}
```

- [ ] **Step 2: Verify the helper compiles**

Run: `npm run build`
Expected: build succeeds with no TypeScript errors (this file has no callers yet, so this just confirms valid syntax/types).

- [ ] **Step 3: Wire the catalog share button into `ArenaPage.tsx`**

In `src/pages/ArenaPage.tsx`, update the icon import on line 3 from:
```ts
import { Search, X, SlidersHorizontal, ChevronDown, ChevronUp, LogIn } from 'lucide-react';
```
to:
```ts
import { Search, X, SlidersHorizontal, ChevronDown, ChevronUp, LogIn, Share2 } from 'lucide-react';
```

Add a new import right after the existing `VehicleCard`/`types` imports (after line 6):
```ts
import { shareOnWhatsApp } from '../lib/share';
```

Add a handler next to the other handlers, right after `clearFilters` (after line 90, before `const loadMore = ...` on line 92):
```ts
  const handleShareCatalog = () => {
    shareOnWhatsApp(`Confira o catálogo de veículos da Arena AutoCastro: ${window.location.origin}/arena`);
  };
```

Replace the header block (current lines 106-120):
```tsx
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white">Arena</h1>
              <p className="text-xs text-white/40">
                {loading ? 'Buscando...' : `${total} veículo${total !== 1 ? 's' : ''} disponível${total !== 1 ? 'is' : ''}`}
              </p>
            </div>
            <button
              onClick={() => navigate('/login')}
              className="flex items-center gap-1.5 text-xs text-brand-400 font-medium py-1.5 px-3 rounded-xl border border-brand-500/30 hover:bg-brand-500/10 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              Entrar
            </button>
          </div>
```
with:
```tsx
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-white">Arena</h1>
              <p className="text-xs text-white/40">
                {loading ? 'Buscando...' : `${total} veículo${total !== 1 ? 's' : ''} disponível${total !== 1 ? 'is' : ''}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleShareCatalog}
                className="flex items-center justify-center w-8 h-8 rounded-xl border border-surface-500 text-white/60 hover:text-white hover:bg-surface-700 transition-colors"
                aria-label="Compartilhar catálogo"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => navigate('/login')}
                className="flex items-center gap-1.5 text-xs text-brand-400 font-medium py-1.5 px-3 rounded-xl border border-brand-500/30 hover:bg-brand-500/10 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                Entrar
              </button>
            </div>
          </div>
```

- [ ] **Step 4: Verify the build**

Run: `npm run build`
Expected: build succeeds with no TypeScript errors (unused-import or JSX errors would fail here).

- [ ] **Step 5: Manually verify in the browser**

Run: `npm run dev`, open `http://localhost:5173/arena`.
- Confirm a small share icon button now appears to the left of "Entrar" in the header.
- Click it. Expected: a new tab opens to `https://wa.me/?text=Confira%20o%20cat%C3%A1logo...` (or WhatsApp Web/app if installed) with the message pre-filled and the `/arena` URL included.

- [ ] **Step 6: Commit**

```bash
git add src/lib/share.ts src/pages/ArenaPage.tsx
git commit -m "feat: add WhatsApp share button for Arena catalog"
```
(Skip this step if the working directory is not a git repository.)

---

### Task 2: Vehicle share button on `ArenaDetailPage`

**Files:**
- Modify: `src/pages/ArenaDetailPage.tsx:1-8` (imports), `:56-65` (add message builder near `details`), `:98-105` (add button next to back button)

**Interfaces:**
- Consumes: `shareOnWhatsApp(text: string): void` from `src/lib/share.ts` (Task 1).

- [ ] **Step 1: Add imports, share message builder, and the button**

In `src/pages/ArenaDetailPage.tsx`, update the lucide-react import on lines 3-6 from:
```ts
import {
  ArrowLeft, Car, Calendar, Palette, Gauge, Fuel, RotateCw,
  DoorOpen, Wind, Hash, FileText
} from 'lucide-react';
```
to:
```ts
import {
  ArrowLeft, Car, Calendar, Palette, Gauge, Fuel, RotateCw,
  DoorOpen, Wind, Hash, FileText, Share2
} from 'lucide-react';
```

Add a new import after line 8 (`import { Veiculo, FotoVeiculo } from '../lib/types';`):
```ts
import { shareOnWhatsApp } from '../lib/share';
```

Next, build the share message and add the button in the same step:

In `src/pages/ArenaDetailPage.tsx`, right after the `details` array definition (after line 65, `].filter(d => d.value);`), add:
```ts
  const veiculoTitle = [veiculo.marca, veiculo.modelo].filter(Boolean).join(' ') || 'Veículo';
  const anoText = veiculo.ano ? ` (${veiculo.ano})` : '';
  const valorText = veiculo.valor != null
    ? ` - ${Number(veiculo.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })}`
    : '';

  const handleShareVeiculo = () => {
    const url = `${window.location.origin}/arena/${veiculo.id}`;
    shareOnWhatsApp(`Confira este veículo: ${veiculoTitle}${anoText}${valorText}\n${url}`);
  };
```

Replace the back-button block (current lines 98-104):
```tsx
        {/* Back button */}
        <button
          onClick={() => navigate('/arena')}
          className="absolute top-4 left-4 safe-top glass rounded-xl p-2.5 tap-scale"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      </div>
```
with:
```tsx
        {/* Back button */}
        <button
          onClick={() => navigate('/arena')}
          className="absolute top-4 left-4 safe-top glass rounded-xl p-2.5 tap-scale"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        {/* Share button */}
        <button
          onClick={handleShareVeiculo}
          className="absolute top-4 right-4 safe-top glass rounded-xl p-2.5 tap-scale"
          aria-label="Compartilhar veículo"
        >
          <Share2 className="w-5 h-5" />
        </button>
      </div>
```

- [ ] **Step 2: Verify the build**

Run: `npm run build`
Expected: build succeeds with no TypeScript errors.

- [ ] **Step 3: Manually verify in the browser**

Run: `npm run dev`, open `http://localhost:5173/arena`, click into any vehicle to reach its detail page.
- Confirm a share icon button now appears top-right over the photo, mirroring the back button's style top-left.
- Click it. Expected: a new tab opens to `https://wa.me/?text=...` with a message containing "Confira este veículo: {marca} {modelo}", the year in parentheses if present, the formatted price if present, and the vehicle's own `/arena/<id>` URL.
- Test a vehicle with `ano` or `valor` set to `null`/missing to confirm those pieces are cleanly omitted (no stray "(null)" or " - " with nothing after it).

- [ ] **Step 4: Commit**

```bash
git add src/pages/ArenaDetailPage.tsx
git commit -m "feat: add WhatsApp share button for individual Arena vehicle"
```
(Skip this step if the working directory is not a git repository.)

---

## Post-implementation

Per the approved spec, this frontend-only change requires `npm run build` and redeploying the built assets to reflect on production (`https://autocastro.cvconsultoria.com.br`) — same as any other frontend change.
