# AI Hotel OS design system

## Direction

AI Hotel OS combines premium hospitality presentation with dense operational software. The current system uses deep navy, warm sand, brass accent, pearl surfaces, Inter for UI text, and DM Sans for display headings.

## Existing tokens

- Background: warm pearl `oklch(0.985 0.005 80)`
- Primary: deep navy `oklch(0.24 0.05 255)`
- Accent: brass `oklch(0.78 0.11 65)`
- Sidebar: navy `oklch(0.22 0.04 255)`
- Semantic states: success, warning, destructive, and muted tokens are available in both light and dark themes.

## Interaction rules

- Status labels include text and shape or icon cues. Color is never the only signal.
- Operational tables use deliberate overflow with preserved row context.
- Mutations show a toast, invalidate the affected TanStack Query keys, and surface backend errors.
- Destructive actions require confirmation.
- Mobile workflows keep primary actions reachable and use the existing responsive sidebar.
- New heavy routes or charts should be lazy loaded and wrapped in a stable loading boundary.

## Blueprint alignment

The existing token system already covers the blueprint's midnight, navy, teal, gold, and pearl direction closely. Future refinement should add a formal teal token and a shared status component before expanding the route catalog.
