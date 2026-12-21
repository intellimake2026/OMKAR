# Original book-based process drafts

This pipeline creates **Proposed** educational process cards from original text and diagrams.
It uses the headings and process membership in the publisher's
[Manufacturing Processes Reference Guide](https://books.industrialpress.com/9780831130497/manufacturing-processes-reference-guide/),
Todd, Allen and Alting, ISBN 9780831130497. The public table of contents lists 124 process names;
the publisher describes the printed guide as covering over 125. Neither is a 1,000-process source.
No textbook profiles, artwork, page scans, or Drive assets are inputs to this pipeline.

Put curated JSON arrays directly in this directory, one file per group or sub-batch. Do not edit
generated metadata or JPEGs by hand. The checked-in membership index contains fingerprints of the
normalized process names listed in each publisher group. A membership match confirms taxonomy only.
The source locator on each generated profile links to the publisher, and the app separately marks
the original explanation and schematic as proposed.

Each row has the following fields:

- `name`: name corresponding to a book process, with familiar abbreviations allowed
  where they are mapped to the same entry.
- `slug`: a unique lowercase hyphen-separated identifier. Never add a duplicate existing process.
- `family`: existing OMKAR browse family.
- `group`: exact publisher group, such as Mechanical Reduction, Deformation, or Surface Coating.
- `overview`: short original explanation in plain text.
- `steps`, `materials`, `uses`: plain-text arrays of general educational descriptions.
- `diagram.shapes`: array of original SVG fragments using only basic shapes,
  on a logical 1408 × 768 canvas. Allowed elements are g, path, rect, circle, ellipse, line,
  polygon, and polyline. Do not add an SVG wrapper, external URLs, text elements, or CSS.
- `diagram.labels`: array of label objects containing a short text string, the label position
  x/y, and its target tx/ty. Keep labels away from the title, artwork, and each other. Use the link
  and note supplied by the common renderer rather than putting source marks inside the art.

Use the Arbor Milling visual language: white background, a muted blue/gray three-dimensional
or sectional schematic with clear component and motion callouts. The renderer supplies the title,
arrowheads, high-contrast typography, and diagram footer. It supports common fill and motion
classes: steel, steel-light, steel-dark, blue, blue-light, blue-dark, white, hatch, outline, axis,
motion, accent, muted, and shadow. Inline safe hex colors and common geometric transforms are
accepted. Review the actual JPEG at full and reduced size so every leader ends at the right feature
and nothing overlaps or clips. The automated preflight cannot do that for you.

With the existing project dependencies installed, run:

~~~sh
python3 -B scripts/build-book-catalog.py
python3 -B scripts/build-book-catalog.py --only abrasive-jet-machining  # optional focused re-render
python3 -B scripts/build-book-catalog.py --check
python3 -B -m unittest discover -s tests -p 'test*batch*.py'
~~~

The renderer uses the existing Next-installed Sharp package. It produces 2816 × 1536 JPEGs
in public/process-diagrams and the app's generated metadata in lib/generated/book-catalog.json.
Full runs skip unchanged diagrams; check mode verifies missing, stale, altered, or wrongly sized
assets without making writes. The bundled Markdown and images use the same cards, detail pages,
and diagram gallery as Wire Drawing and do not require an R2 upload or Supabase data write.
Keep new profiles on the feature branch until the owner reviews them.
