# Pages stay mounted and are hidden with `visibility` and `inert`

The GM switches **Pages** mid-session and must find each one exactly as they left it: filters, selection, open sections and scroll position. All five **Pages** are therefore rendered at once, stacked in the same area, and the inactive ones are hidden with `visibility: hidden` plus `inert`, so focus and screen readers skip them. Conditional rendering would lose that state, and `display: none` does not reliably keep a scroll container's position.

## Consequences

- Effects in a hidden **Page** keep running. A **Page** that polls, plays media or listens to `window` events must pause or guard that work itself.
- Keyboard shortcuts are handled once by the shell, not by each **Page**, so a hidden **Page** never reacts to them.
