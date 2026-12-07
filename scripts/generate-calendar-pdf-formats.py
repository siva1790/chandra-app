"""Derive the digital and print downloads from the approved top-binding PDFs.

Run from the project root with PyMuPDF installed. Pass a font directory with
Nirmala.ttc if the Windows system fonts are unavailable on the build machine.
"""

from pathlib import Path
import argparse
import re

import pymupdf as pdf


DOWNLOADS = Path("public/downloads/calendar-2027")
SHIFT = 26
WEBSITE = "https://chandrapanchang.app/"
PROMPTS = {
    "Bengaluru": "Select a month to open its calendar.",
    "Tamil": "நாட்காட்டியைத் திறக்க ஒரு மாதத்தைத் தேர்ந்தெடுக்கவும்.",
    "Telugu": "క్యాలెండర్ తెరవడానికి ఒక నెలను ఎంచుకోండి.",
    "Hindi": "कैलेंडर खोलने के लिए कोई महीना चुनें।",
}


def remove_links(page):
    for link in page.get_links():
        page.delete_link(link)


def month_tiles(page):
    # Identify the twelve mini calendar panels by their shared dimensions.
    panels = [
        path["rect"]
        for path in page.get_drawings()
        if 173 < path["rect"].width < 175 and 102 < path["rect"].height < 110
    ]
    if len(panels) != 12:
        raise ValueError("Expected 12 month panels on the cover")
    return sorted(panels, key=lambda rect: (round(rect.y0, 1), rect.x0))


def shifted(rect, dy):
    return pdf.Rect(rect.x0, rect.y0 + dy, rect.x1, rect.y1 + dy)


def add_navigation_hint(page, prompt, dark, font_dir):
    ink = "#B5BDD1" if dark else "#414C60"
    if prompt.isascii():
        width = pdf.get_text_length(prompt, fontname="helv", fontsize=9)
        page.insert_text((783 - width, 124), prompt, fontname="helv", fontsize=9,
                         color=pdf.utils.getColor(ink))
        return
    css = f"body {{ margin: 0; font-size: 9pt; color: {ink}; text-align: right; }}"
    archive = pdf.Archive(str(font_dir))
    css += '@font-face { font-family: Nirmala; src: url(Nirmala.ttc); } body { font-family: Nirmala; }'
    # The hint sits between the cover heading and its first row of months.
    spare, _ = page.insert_htmlbox((448, 115, 783, 131), prompt, css=css, archive=archive, scale_low=1)
    if spare < 0:
        raise ValueError("The digital month instruction does not fit")


def build_formats(path, font_dir):
    digital = path.with_stem(path.stem + "-Digital")
    edition = next(key for key in PROMPTS if "-" + key + "-" in path.stem)
    dark = path.stem.endswith("-Dark")
    paper = (11 / 255, 16 / 255, 32 / 255) if dark else (1, 1, 1)
    with pdf.open(path) as doc:
        panels = month_tiles(doc[0])
        # Retain the website and source links when regenerating from an
        # already prepared print PDF.
        previous = pdf.open(digital) if digital.is_file() else None
        try:
            links = []
            for index, page in enumerate(doc):
                existing = [link for link in page.get_links() if link["kind"] == pdf.LINK_URI]
                if not existing and previous:
                    existing = [
                        {**link, "from": shifted(link["from"], SHIFT)}
                        for link in previous[index].get_links()
                        if link["kind"] == pdf.LINK_URI
                    ]
                if not any(link["uri"].rstrip("/") == WEBSITE.rstrip("/") for link in existing):
                    existing.append({"kind": pdf.LINK_URI, "uri": WEBSITE, "from": pdf.Rect(712, 518, 793, 589)})
                links.append(existing)
                remove_links(page)
            if previous:
                previous.close()
                previous = None

            # Print retains the artwork, including the scannable QR, without
            # any PDF link annotations or bookmarks.
            doc.set_toc([])
            print_bytes = doc.tobytes(garbage=4, deflate=True)
            for index, page in enumerate(doc):
                page.add_redact_annot((290, 13, 552, 36), fill=False, cross_out=False)
                page.apply_redactions(
                    images=pdf.PDF_REDACT_IMAGE_NONE,
                    graphics=pdf.PDF_REDACT_LINE_ART_REMOVE_IF_COVERED,
                    text=pdf.PDF_REDACT_TEXT_REMOVE,
                )

                # Remove the unused top binding space while leaving the
                # original type, calendar cells and QR code at full size.
                stream = doc.get_new_xref()
                doc.update_object(stream, "<<>>")
                offset = f"q 1 0 0 1 0 {SHIFT} cm\n".encode()
                doc.update_stream(stream, offset + page.read_contents() + b"\nQ\n")
                page.set_contents(stream)
                page.draw_rect(page.rect, color=None, fill=paper, overlay=False)
                # Some approved editions draw the dashed punch outlines as
                # compound paths that survive redaction of individual marks.
                page.draw_rect((0, 0, page.rect.width, 12), color=None, fill=paper)
                for link in links[index]:
                    page.insert_link({
                        "kind": pdf.LINK_URI, "uri": link["uri"], "from": shifted(link["from"], -SHIFT),
                    })
            cover = doc[0]
            add_navigation_hint(cover, PROMPTS[edition], dark, font_dir)
            for index, panel in enumerate(panels, 1):
                cover.insert_link({
                    "kind": pdf.LINK_GOTO, "from": shifted(panel, -SHIFT),
                    "page": index, "to": pdf.Point(0, 0),
                })
            digital_bytes = doc.tobytes(garbage=4, deflate=True)
        finally:
            if previous:
                previous.close()

    digital.write_bytes(digital_bytes)
    path.write_bytes(print_bytes)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--font-dir", type=Path, default=Path("C:/Windows/Fonts"))
    args = parser.parse_args()
    if not (args.font_dir / "Nirmala.ttc").is_file():
        parser.error("Nirmala.ttc is required for the translated navigation hints")
    for path in sorted(DOWNLOADS.glob("*.pdf")):
        if re.fullmatch(r"Chandra-Panchang-2027-(Bengaluru-Amavasyant|Tamil-Solar|Telugu-Amavasyant|Hindi-Purnimant)(-Dark)?\.pdf", path.name):
            build_formats(path, args.font_dir)
            print(path.name)


if __name__ == "__main__":
    main()
