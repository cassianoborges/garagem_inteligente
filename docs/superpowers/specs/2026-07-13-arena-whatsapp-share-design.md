# Arena WhatsApp Share — Design

## Goal
Let visitors of the public Arena catalog share content via WhatsApp:
1. Share the whole catalog link from the Arena list page.
2. Share a specific vehicle from its detail page.

## Approach
Use WhatsApp's `wa.me` share link (`https://wa.me/?text=<encoded message>`), opened in a new tab/window. No native Web Share API, no backend changes — this is purely a frontend addition.

## Shared helper
`src/lib/share.ts`:
```ts
export function shareOnWhatsApp(text: string) {
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
}
```

## 1. Catalog share — `src/pages/ArenaPage.tsx`
- Add a `Share2` icon button in the header, next to the existing "Entrar" button (around `ArenaPage.tsx:113-119`).
- On click:
  ```ts
  shareOnWhatsApp(`Confira o catálogo de veículos da Arena AutoCastro: ${window.location.origin}/arena`);
  ```

## 2. Vehicle share — `src/pages/ArenaDetailPage.tsx`
- Add a `Share2` icon button top-right over the photo, styled like the existing back button (`ArenaDetailPage.tsx:98-104`), e.g. `absolute top-4 right-4 safe-top glass rounded-xl p-2.5 tap-scale`.
- On click, build message from the loaded `veiculo`:
  ```ts
  const title = [veiculo.marca, veiculo.modelo].filter(Boolean).join(' ') || 'Veículo';
  const anoText = veiculo.ano ? ` (${veiculo.ano})` : '';
  const valorText = veiculo.valor != null
    ? ` - ${Number(veiculo.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 })}`
    : '';
  const url = `${window.location.origin}/arena/${veiculo.id}`;
  shareOnWhatsApp(`Confira este veículo: ${title}${anoText}${valorText}\n${url}`);
  ```
- Only on the detail page — no share button on the `VehicleCard` grid item, per explicit scope decision.

## Non-goals
- No native `navigator.share()` fallback.
- No share button on the vehicle card in the grid.
- No backend/API changes — everything derives from data already loaded on these pages.

## Deployment note
After implementation, requires `npm run build` (and redeploy) to go live in production, same as any other frontend change.
