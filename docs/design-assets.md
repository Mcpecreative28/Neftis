# Neftis V2 design assets

This document records the shared visual asset sources used by the application. Prefer these maintained upstream libraries over hand-drawing new generic icons.

| Purpose | Upstream | License / use |
|---|---|---|
| Interface icons | [tabler/tabler-icons](https://github.com/tabler/tabler-icons) | MIT; primary SVG icon family, React package is tree-shakeable |
| Provider/service logos | [pheralb/svgl](https://github.com/pheralb/svgl) | MIT project; use official brand marks only where relevant |
| Brand SVG collection | [simple-icons/simple-icons](https://github.com/simple-icons/simple-icons) | CC0 SVG icon files; preserve brand usage guidelines |
| UI primitives | [shadcn-ui/ui](https://github.com/shadcn-ui/ui) | MIT; copy and adapt individual accessible components |
| AI chat primitives | [assistant-ui/assistant-ui](https://github.com/assistant-ui/assistant-ui) | MIT; presentation/reference layer only unless custom backend compatibility is proven |

## Implementation rules

- The current Neftis icon API in `components/chat/icons.tsx` is the compatibility layer for Tabler icons. Migrate call sites gradually rather than changing every page's icon API at once.
- Prefer inline SVG/React icon imports over remote image requests for common interface icons.
- Brand logos are not substitutes for interface icons. Use them only in provider/service lists and preserve each brand's proportions.
- Avoid importing entire icon registries dynamically; import only the icons actually used so bundlers can tree-shake unused symbols.
- Use static SVG or CSS for small visual details. Do not add Lottie or large animated assets for ordinary loading states.
- Do not copy full templates or their product layout. Borrow reusable primitives and adapt them to Neftis' product contract and existing backend.
