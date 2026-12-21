# Accessibility review

Read [AGENTS.md](../AGENTS.md) first. Paths in code spans and commands are relative to the repository root unless stated otherwise.

Use the [design system](../chandra-design-system.html) as the authority for typography, contrast, control sizes and motion. Apply the [interaction policy](frontend-guidelines.md#interaction-and-motion-policy).

- Check readable text, wrapping, target sizes and focus outlines across the documented breakpoints and with enlarged text. Verify both sides of each changed breakpoint.
- Verify keyboard order, visible focus, semantic landmarks, accessible names, state announcements, Escape handling and focus restoration. Hidden and closing controls must leave the tab order.
- Exercise touch, mouse, keyboard and reduced motion. Check rapid reversals, disabled states, errors and empty results. Distinguish automated checks from manual assistive technology testing.
- Preserve independent actions on event cards. Confirm that activating a date or title selects the intended day or summary and the separate book link opens the article. Check multi-event dates and events without articles.
- Record reproducible steps, affected viewports and unverified behaviour for the primary agent.
