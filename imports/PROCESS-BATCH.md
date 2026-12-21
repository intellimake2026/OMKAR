# Staging new manufacturing processes

The [Manufacturing Processes Reference Guide](https://books.industrialpress.com/9780831130497/manufacturing-processes-reference-guide/)
provides the organizing taxonomy and describes over 125 processes. It does not supply 1,000 distinct process
profiles. To grow beyond it, retain the taxonomy, explicitly cite supplemental primary sources for each new
process, and keep process variants separate from tool/material choices and aliases. Do not pad the catalog
with duplicates, variant names without evidence, or unreviewed diagrams.

## Arbor Milling diagram standard

Use the [existing Arbor Milling diagram](https://omkar-rust.vercel.app/api/media/arbor-milling/0)
as a layout example, not as reusable artwork. Produce an original or licensed illustration for each process.
Export each as a landscape JPEG on a **2816 × 1536** canvas (11:6). Give it a white background and a
large, clear isometric view in grayscale and muted steel blue. Put a bold title at the upper left and
use short, high-contrast labels with black leader arrows to identify relevant tool, workpiece, fixture,
and motion/flow. Where applicable, distinguish feed and rotation with different arrows. Keep labels
out of the artwork where possible, avoid clipping them, and supply alt text. Do not add parts,
forces, tool motion, or process parameters that the reviewed sources do not support.

## Private preflight

Put the batch manifest and its Markdown and JPEG files in a private directory **outside the Git checkout**.
Do not include publisher text or artwork or share private originals/review records in a public repository.
Review each profile for factual accuracy, each diagram for format and technical correctness, and both the
profile and diagram for public display rights. A source citation alone does not clear publication rights.
For image formats other than JPEG, export from the authorized original after reviewing the drawing; simply
renaming the file or stretching the artwork does not meet the standard.

Use this shape for the private manifest (replace all example values; generate SHA‑256 checksums over the
actual local bytes). The review reference should point to the internal record confirming these checks.
The source locator should identify the supporting page, section, or document revision.

~~~json
{
  "version": 1,
  "batch": "catalog-batch-001",
  "processes": [
    {
      "slug": "example-process",
      "name": "Example Process",
      "family": "Example Family",
      "group": "Example Group",
      "source": {
        "title": "Source document title",
        "url": "https://example.com/source",
        "locator": "Section or page"
      },
      "profile": {
        "file": "example-process.md",
        "sha256": "checksum-of-the-markdown-file",
        "rights": { "basis": "original", "reference": "Internal permission record" }
      },
      "diagram": {
        "file": "example-process.jpeg",
        "sha256": "checksum-of-the-jpeg-file",
        "alt": "Short description of the diagram",
        "rights": { "basis": "original", "reference": "Internal permission record" }
      },
      "review": {
        "profileFacts": true,
        "diagramAccuracy": true,
        "diagramStyle": true,
        "publicDisplayRights": true,
        "reference": "Internal review record"
      }
    }
  ]
}
~~~

Run locally with Python 3.9+:

~~~sh
python3 scripts/validate-process-batch.py /path/outside/repo/batch.json
~~~

The preflight compares against the checked-in catalog and built-in examples (including known aliases),
flags duplicates in the batch, checks asset paths, filenames, SHA-256 and JPEG frame metadata, and
prints content-addressed object keys for eligible rows. A batch with any errors exits nonzero.
It does **not** certify the technical accuracy, fully decode images, determine copyright status, query the
live catalog, upload assets, register processes, or approve submissions. Keep the report private.
Before promotion, match pending and published slugs and synonyms in Supabase too. Use the existing
review and publication workflow to make reviewed content visible; do not use the Drive V2 historical
uploader for a different batch.
