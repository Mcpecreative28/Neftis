# Neftis — Product UI Direction

This document is the visual contract for the Neftis product. Apply it to every route and every new component. Do not solve page-specific inconsistency by adding another global CSS override.

## Product character

Neftis is a personal AI workbench: practical, capable, quiet, and technical. The interface should make the user's model connections, conversations, tools, and ongoing work feel like parts of one workspace.

The visual character is **calm technical editorial**:
- Clear and confident, not futuristic theatre.
- Warm neutral surfaces with a restrained olive/lime signal accent.
- Dense enough for real work, but never cramped.
- Distinctive through hierarchy and composition, not decoration.
- Light mode is the default; dark mode is a first-class equivalent.

## Prism Aurora direction (current, supersedes earlier rules)

Neftis now uses the **Prism Aurora** direction: dark-first glassmorphism over an animated aurora gradient mesh with film grain, and a violet → cyan → amber prism accent (`--prism-violet`, `--prism-cyan`, `--prism-rose`, `--prism-amber`). Light mode keeps the same structure on a warm alabaster canvas. This intentionally replaces the earlier "calm technical editorial" olive/lime character and the earlier ban on glass, glow, and decorative gradients. Where the rules below conflict with this section (glass, gradients, ambient background, legacy overrides), this section wins until the legacy chat stylesheets are retired.

Named primitives (defined in `styles/effects.css`) — use these class names, not ad-hoc styling:
- Backgrounds: `.fx-aurora-mesh` (slow `fx-aurora-drift` + `fx-hue-drift`), `.fx-grain` (SVG `feTurbulence` noise), `.fx-dot-grid`.
- Glass and depth: `.fx-glass` (backdrop blur + saturation), `.fx-specular-edge` (1px inset specular highlight), `.fx-spotlight` (pointer-tracked radial highlight via `--fx-x`/`--fx-y`).
- Motion: `.fx-reveal` (`fx-reveal-up`), `.fx-spring-pop`, `.fx-float` (`fx-float-y`), `.fx-ping`, `.fx-shimmer` (`fx-shimmer-sweep`), `.fx-caret` (`fx-caret-blink`), `.fx-orb` (`fx-orb-breathe`).
- Signature focus: `.fx-conic-beam` (rotating conic border via registered `@property --fx-beam-angle`, `fx-beam-spin` on hover/focus-within).
- Type: `.fx-text-prism` (gradient-clipped display text).

Layering:
- `styles/tokens.css` — colour, glass (`--glass-blur`, `--glass-saturate`), prism spectrum, motion tokens for light and dark.
- `styles/effects.css` — named, reusable effect classes and keyframes.
- `styles/prism.css` — app-wide skin: `.prism-ambient`, workspace shell, bento panels, shared page primitives, auth split screen.
- `components/chat/prism.css` — chat skin loaded last inside `ChatApp`: aurora chat canvas, glass sidebar and topbar, centered serif welcome hero, spotlight suggestion cards, floating capsule composer with conic beam ring.
- `app/themes.css` — palettes `graphite`, `ember`, `aurora`, `midnight` override tokens only; `neftis` is the default.
- Fonts: Inter (UI), Instrument Serif (display), JetBrains Mono (eyebrows, indices, metadata), wired in `app/layout.tsx`.

### Soft Prism pass (current)

The second pass keeps Prism Aurora's vocabulary but lowers its cost and hardens its edges:
- Ambient aurora is a static mesh (`.fx-aurora-mesh`, `.prism-ambient`, app shell `::before`); continuous drift is opt-in through `.fx-aurora-drift` only.
- Surfaces are softer: `--line-soft` / `--line-hairline` hairlines, `--shadow-soft`, and lighter glass (`--glass-blur: 12px`, `--glass-saturate: 140%`), with backdrop blur removed on mobile and from large panels.
- Primary actions use the calmer `--gradient-action` instead of the full prism spectrum.
- Scroll edges fade instead of clipping: `.fx-edge-fade-y`, `.fx-edge-fade-y-end`, and a `mask-image` on `.nf-history-list` and `.nf-conversation-scroll`.
- Chat history is grouped by recency (`Today`, `Yesterday`, `Previous 7 days`, `Older`) through `.nf-history-group` / `.nf-history-bucket`; chats store `updatedAt` so existing chats fall into `Older` gracefully.
- Shared controls: pill select triggers with searchable `Dropdown`, 22px `Switch`, round icon buttons, soft glass dialogs/palette (`fx-dialog-panel`, `z-[1000]`) with grouped commands.

Some chat overrides use `!important` with doubled specificity to beat legacy `!important` rules in `chat-layout.css`; new work should extend `components/chat/prism.css` rather than adding another stylesheet.

## Reference principles

Use product-design principles, not copied brand assets or screenshots:
- Linear's 2026 interface refresh emphasizes predictable action placement, restrained navigation, and keeping the main work surface visually dominant: https://linear.app/now/behind-the-latest-design-refresh
- Vercel Geist is a useful reference for precise developer-product typography, neutral surfaces, compact controls, and clear status hierarchy: https://vercel.com/geist

Neftis keeps its own olive/lime accent and warmer neutral balance. Do not import Linear's indigo or Vercel's blue as a new brand palette.

## Foundations

### Token file (canonical)

All tokens live in `styles/tokens.css`, imported once through `app/globals.css`. It defines colour roles, typography, spacing, radius, shadow and motion durations for light and dark, and exposes them to Tailwind 4 through `@theme inline`. `app/themes.css` palettes only override tokens. Component code must not hard-code colours and must not use `!important`. Legacy stylesheets are replaced one by one; never stack a new stylesheet on top of an old one.

### Color roles

Use semantic roles, not page-specific hard-coded colors:
- `--bg`: app canvas.
- `--surface`: primary panel, navigation and form surface.
- `--surface-2`: grouped or inset surface.
- `--line`: default boundary and separators.
- `--text`: primary content.
- `--muted` and `--dim`: secondary content and metadata.
- `--accent` and `--accent-ink`: primary action and active state.
- `--danger`: destructive/error state.

Accent is a signal, not a background fill. Reserve semantic red, amber, and green for status.

### Typography

- Use Inter/system sans for interface and headings.
- Use a monospace face only for code, model IDs, keys, and machine-readable values.
- Headings use compact line-height and restrained negative tracking.
- Body copy remains readable at 12–14px in dense areas; do not shrink critical labels.
- Use tabular numerals for token counts, dates, and metrics.

### Spacing and shape

- Use a 4px spacing base.
- Controls: 9–11px radius.
- Standard bento panels: 14–18px radius.
- Featured/entry panels: 20–22px radius.
- Borders do most of the structural work. Shadows stay subtle and are reserved for separation, not decoration.

## Layout architecture

### One shared workspace shell

Authenticated non-chat pages use `WorkspaceShell` for:
- the product bar,
- account context,
- responsive sidebar navigation,
- active route state,
- mobile navigation behavior.

Do not create a second page-specific topbar/sidebar. Page components own only their content composition.

The ChatApp keeps its dedicated conversation canvas and conversation history because chat is a distinct working mode. It must use the same tokens, typography, interaction states, and panel language.

### Bento composition

Use the shared `BentoGrid` and `BentoPanel` primitives for page composition.

- Design each page around one dominant task or information area.
- Use a 12-column desktop grid with explicit spans (12, 8/4, 7/5, 6/6, or 4/4/4).
- Mix panel proportions only when the content hierarchy justifies it.
- Do not turn every row, list item, or control into a card.
- Lists and tables remain lists and tables inside a bento surface.
- A panel may span the full grid; bento does not mean every tile must be small.
- At tablet widths, collapse toward two columns. On narrow phones, stack to one column where content needs the width.
- Avoid horizontal overflow; graph canvases may scroll inside their own bounded panel.

### Page patterns

- **Login/Register:** one brand/context panel plus one form panel; compact workspace-area tiles; no unrelated marketing hero or separate auth palette.
- **Dashboard:** status and usage are full-width anchors; metrics are compact; recent work and setup areas use unequal spans.
- **Projects/Activity/Artifacts:** one clear content panel with strong row hierarchy; project cards can use a two-up grid.
- **Model Library:** provider/model hierarchy, search and selected model are distinct; never flatten the registry into identical feature cards.
- **Connectors:** directory, connected instances and detail/action panels share one grid; connection state must be easy to scan.
- **Settings:** settings groups are bento panels; related options stay together.
- **Memory:** summary metrics, graph canvas and selected-node details have separate roles.
- **Chat/API/Skills/Personality/Plugins:** preserve the conversation-first shell; configuration panels use the same bento spans and surface roles.

## Interaction contract

Every interactive component must have:
- visible hover and keyboard focus states,
- a clear active/selected state,
- disabled and loading states,
- readable error and empty states,
- touch targets that remain usable on mobile.

Motion should be short and purposeful. Respect `prefers-reduced-motion`. Do not animate layout for decoration.

## Avoid

- Global selectors that restyle unrelated page classes.
- Stacking another stylesheet over existing page CSS to force a new look.
- One-size-fits-all card grids.
- Neon glow, excessive blur, glass blobs, or decorative gradients.
- Large empty hero panels that displace the actual task.
- Fake metrics, placeholder activity, or invented system status.
- Browser-native-looking selects when a custom component already exists.
- Different font families, accent palettes, or radii on individual routes.

## Acceptance checklist

Before merging a visual change:
1. Confirm it uses the shared tokens and shared shell where applicable.
2. Confirm page composition is authored in the component tree, not inferred from broad selectors.
3. Check light and dark themes.
4. Check 360–390px mobile, tablet, and wide desktop layouts.
5. Check keyboard focus, loading, empty, error, and disabled states.
6. Run lint and production build.
7. Do not claim visual QA unless the actual browser/device view was inspected.
