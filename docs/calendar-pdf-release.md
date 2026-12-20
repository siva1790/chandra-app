# Calendar PDF release check

Every production build runs `npm run check:calendar-pdfs` before Vite. It checks all
16 downloads, including page counts, the event dates printed on each month,
March 2027 Holi labels, digital month destinations and website links, and print
annotations. The reviewed manifest pairs monthly engine results (including
names and IDs) with the SHA-256 digest of each approved file. A changed event
on an already populated date also requires review.

The four editions have distinct sources. English uses Bengaluru Amavasyant,
Hindi uses Ujjain Purnimant, Tamil uses Chennai Tamil Solar and Telugu uses
Hyderabad Telugu. The latter two carry additional regional dates listed in
the check. Keep their published festival sets when updating translated pages.
In the 2027 English PDF, Vat Purnima appears once on June 18, while the app
also returns it on June 19. The PDF also carries the regional Sharad Navratri
entry alongside Amavasya on September 30. These existing editorial differences
were retained in the Holi release.

When the check flags a change:

1. Compare the affected month's event records with the approved edition. Review
   any festival-specific differences against that edition's sources.
2. Regenerate affected files in both themes and formats. Verify the annual
   overview, day markers, printed event groups and retained translations.
   The English renderer is in `src/calendarPdf.js`. The Hindi print generator
   and the format conversion script are in `scripts/`. These are not full
   replacements for the regional artwork or its editorial supplements.
3. Render affected pages and check the digital links. After reviewing the
   output, run `node scripts/check-calendar-pdfs.mjs --record-reviewed` to
   record the reviewed hashes. This command still checks the PDFs themselves.
   Do not use it as an automatic build step.
4. Run `npm run build` and `node --test tests/*.test.mjs`. Commit the
   affected PDFs with the updated manifest. After the approved release,
   check the live file hashes against the manifest.
