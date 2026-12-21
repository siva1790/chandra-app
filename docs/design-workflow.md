# Website design and owner approvals

Read [AGENTS.md](../AGENTS.md) first. Paths in code spans and commands are relative to the repository root unless stated otherwise.

## Website design workflow

Follow this sequence for **every new or revised website feature, page, component or section**, including small layout and interaction changes. Use two distinct owner approvals.

1. **Show a separate mockup.** Read the [design system](../chandra-design-system.html) first. Show the proposed change in page context before editing application files. Include mobile and desktop views and relevant tablet layouts. Make interactions testable when behaviour matters. Explain the primary action, expected result, important edge cases and any proposed departures from existing patterns. Identify simulated data.
2. **Review and revise.** Invite the owner to review usability, functionality and logic. Apply feedback to the mockup and show each revision with a short description of what changed. Repeat until the owner explicitly approves the current design for development. If calculations are affected, include the proposed rule, affected outputs and dated examples in this review and obtain explicit approval of the method. This can be part of the same approval.
3. **Record approved decisions.** After approval, add new or changed patterns and examples to the [design system](../chandra-design-system.html) before using them in the app. For approved calculation changes, update the [private specification](../calculation-spec.private.html) with the method and expected results. Keep unapproved proposals in the mockup. Reuse existing guidance when it already covers the design.
4. **Implement and verify.** Develop only the approved scope. If implementation requires a material design, behaviour or calculation change, return to the mockup and review the difference first. Compare the result with the approved mockup, check responsive layouts and accessibility, run relevant regression tests and reconcile the documentation with the implementation.
5. **Request release approval.** Give the owner a working preview link, a concise change summary, test results, any known limitations and instructions for seeing time-sensitive or uncommon states. Explicitly ask whether to publish this reviewed version. Wait for approval. Design approval alone never authorizes production. If the owner requests revisions, show the revised preview and request release approval for that version.
6. **Publish and verify.** Follow the [deployment rules](../AGENTS.md#deployment) and applicable documentation reviews. Release only the approved changes. Check the affected live pages and interactions, then report the live links and verification results.

Use the [frontend guide](frontend-guidelines.md) and [accessibility checks](accessibility-guidelines.md) for the mockup and implementation. The primary agent consolidates review findings before requesting each decision. A reviewer cannot grant either approval.
