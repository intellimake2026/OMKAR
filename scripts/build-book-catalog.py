#!/usr/bin/env python3
"""Build or check the proposed, original OMKAR profiles based on the book taxonomy."""

import argparse
import hashlib
import html
import json
from pathlib import Path
import re
import runpy
import subprocess
import sys
import xml.etree.ElementTree as ET

_validators = runpy.run_path(str(Path(__file__).with_name('validate-process-batch.py')))
existing_slugs = _validators['existing_slugs']
jpeg_dimensions = _validators['jpeg_dimensions']

ROOT = Path(__file__).resolve().parents[1]
DRAFTS = ROOT / "content/catalog-drafts"
MANIFEST = ROOT / "lib/generated/book-catalog.json"
IMAGES = ROOT / "public/process-diagrams"
MEMBERSHIP = "book-membership.sha256.json"
BOOK = "Manufacturing Processes Reference Guide"
BOOK_URL = "https://books.industrialpress.com/9780831130497/manufacturing-processes-reference-guide/"
IMAGE_SIZE = (2816, 1536)
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
ALIASES = {
    "sandblasting": "sand-blasting",
    "stress-relieving": "stress-reliving",
    "cavity-type-edm": "cavity-type-electrical-discharge-machining",
    "edm-cavity-machining": "cavity-type-electrical-discharge-machining",
    "electrical-discharge-grinding": "edm-grinding",
    "wire-edm": "electrical-discharge-machining-wire-cutting",
    "edm-wire-cutting": "electrical-discharge-machining-wire-cutting",
    "ecg": "ecm-grinding",
    "electrochemical-grinding": "ecm-grinding",
    "ecm": "electrochemical-machining",
    "immersion-chemical-milling": "immersion-chemical-milling-blanking",
    "mig-welding": "gas-metal-arc-welding",
    "tig-welding": "gas-tungsten-arc-welding",
    "gmaw": "gas-metal-arc-welding",
    "gtaw": "gas-tungsten-arc-welding",
    "smaw": "shielded-metal-arc-welding",
    "stick-welding": "shielded-metal-arc-welding",
    "resistance-spot-welding": "spot-welding",
    "no-bake-mold-casting": "no-bake-sand-casting",
}
FAMILIES = {
    "Subtractive Manufacturing", "Additive Manufacturing", "Forming", "Casting",
    "Joining", "Surface Engineering & Finishing", "Heat Treatment", "Hybrid Processes",
}
FAMILY_ALIASES = {"Surface Engineering": "Surface Engineering & Finishing",
                  "Finishing": "Surface Engineering & Finishing"}
PRIMITIVES = {"g": "", "path": "d", "rect": "x y width height rx ry",
              "circle": "cx cy r", "ellipse": "cx cy rx ry", "line": "x1 y1 x2 y2",
              "polygon": "points", "polyline": "points"}
COMMON = {
    "class", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin",
    "stroke-dasharray", "stroke-dashoffset", "stroke-opacity", "fill-opacity", "opacity",
    "fill-rule", "transform", "marker-end", "marker-start",
}
COLORS = {"steel", "steel-light", "steel-dark", "blue", "blue-light", "blue-dark",
          "white", "hatch", "outline", "axis", "motion", "accent", "muted", "shadow"}
NAMED_COLORS = {"black", "white", "gray", "grey", "transparent", "none", "currentColor"}
NUMBERS = re.compile(r"[-+.\deE%,\s]+")
PATH_COMMANDS = re.compile(r"[-+.\d,\sMmLlHhVvCcSsQqTtAaZzEe]+")
TRANSFORMS = re.compile(r"(?:(?:matrix|translate|scale|rotate|skew[XY])\s*\([-+.\deE,\s]+\)\s*)+")
DEFS = """<defs>
<linearGradient id="steel" x1="0%" y1="0%" x2="10%" y2="100%"><stop stop-color="#687780"/><stop offset=".4" stop-color="#eef2f4"/><stop offset="1" stop-color="#768590"/></linearGradient>
<linearGradient id="blue" x1="0%" y1="0%" x2="85%" y2="100%"><stop stop-color="#cad7df"/><stop offset=".65" stop-color="#96aebf"/><stop offset="1" stop-color="#5d7688"/></linearGradient>
<pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="8" height="8" fill="#dce6eb"/><path d="M0 0V8" stroke="#728999" stroke-width="1.1"/></pattern>
<marker id="arrow" viewBox="0 0 10 8" markerWidth="7" markerHeight="5" refX="9" refY="4" orient="auto-start-reverse"><path d="M0 0 10 4 0 8 2 4Z" fill="#181c20"/></marker>
<marker id="motion-arrow" viewBox="0 0 10 8" markerWidth="8" markerHeight="6" refX="9" refY="4" orient="auto-start-reverse"><path d="M0 0 10 4 0 8 2 4Z" fill="#181c20"/></marker>
</defs>
<style>
.steel{fill:url(#steel)} .steel-light{fill:#dce5e9} .steel-dark{fill:#7f8b94}
.blue{fill:url(#blue)} .blue-light{fill:#b8cbd7} .blue-dark{fill:#547184}
.white{fill:#fff} .hatch{fill:url(#hatch)} .outline{fill:none}
.axis{fill:none;stroke:#718596;stroke-width:2;stroke-dasharray:8 6}
.motion{fill:none;stroke:#181c20;stroke-width:4;marker-end:url(#motion-arrow)}
.accent{fill:#8ba9bc} .muted{fill:#c2cbd0} .shadow{fill:#e8eef1;stroke:none}
</style>"""


def canonical(text):
    key = re.sub(r"\s*\([^)]*\)", "", text.casefold())
    key = re.sub(r"[^a-z0-9]+", "-", key).strip("-")
    return ALIASES.get(key, key)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def short_text(raw, label, maxlen):
    if (not isinstance(raw, str) or not raw.strip() or len(raw.strip()) > maxlen
            or re.search(r"[\x00-\x1f<>\[\]\x60]", raw)):
        raise ValueError(f"{label} must be single-line plain text, at most {maxlen} characters")
    return raw.strip()


def text_array(data, key, low, high, limit):
    vals = data.get(key)
    if not isinstance(vals, list) or not low <= len(vals) <= high:
        raise ValueError(f"{key} must contain {low}–{high} original entries")
    return [short_text(v, key, limit) for v in vals]


def safe_attributes(shape):
    primitive = shape.tag
    if primitive not in PRIMITIVES:
        raise ValueError(f"SVG tag {primitive!r} is not allowed")
    if shape.text and shape.text.strip() or shape.tail and shape.tail.strip():
        raise ValueError("SVG text belongs in diagram labels, not shapes")
    allowed = set(PRIMITIVES[primitive].split()) | COMMON
    for key, value in shape.attrib.items():
        if key not in allowed or len(value) > 2600:
            raise ValueError(f"SVG attribute {key!r} is not allowed")
        if key == "class":
            valid = bool(value.split()) and all(c in COLORS for c in value.split())
        elif key in {"fill", "stroke"}:
            valid = bool(re.fullmatch(r"#[\da-fA-F]{3}(?:[\da-fA-F]{3})?", value)) or (
                value in NAMED_COLORS or value in {"url(#steel)", "url(#blue)", "url(#hatch)"})
        elif key.startswith("marker-"):
            valid = value in {"none", "url(#arrow)", "url(#motion-arrow)"}
        elif key == "stroke-linecap":
            valid = value in {"butt", "round", "square"}
        elif key == "stroke-linejoin":
            valid = value in {"round", "miter", "bevel"}
        elif key == "fill-rule":
            valid = value in {"evenodd", "nonzero"}
        elif key == "transform":
            valid = TRANSFORMS.fullmatch(value.strip())
        elif key == "d":
            valid = PATH_COMMANDS.fullmatch(value)
        else:
            valid = NUMBERS.fullmatch(value)
        if not valid:
            raise ValueError(f"unsafe SVG value {value!r} for {key}")


def xy(value, name, upper):
    if type(value) not in (int, float) or not 0 <= value <= upper:
        raise ValueError(f"{name} must be within the 1408×768 canvas")
    return float(value)


def svg_for(name, raw):
    if not isinstance(raw, dict) or set(raw) != {"shapes", "labels"}:
        raise ValueError("diagram must contain shapes and labels")
    shapes, labels = raw["shapes"], raw["labels"]
    if not isinstance(shapes, list) or not 1 <= len(shapes) <= 160:
        raise ValueError("diagram.shapes must contain 1–160 safe SVG fragments")
    if not isinstance(labels, list) or not 3 <= len(labels) <= 12:
        raise ValueError("diagram needs 3–12 original part, material, or motion labels")
    if any(not isinstance(s, str) or len(s) > 2600 or "<!" in s or "<?" in s for s in shapes):
        raise ValueError("invalid SVG fragment or declaration")
    try:
        tree = ET.fromstring(f"<omkar>{''.join(shapes)}</omkar>")
    except ET.ParseError as error:
        raise ValueError("diagram SVG fragments are not well-formed") from error
    if tree.text and tree.text.strip():
        raise ValueError("diagram.shapes cannot contain plain text")
    nodes = list(tree.iter())[1:]
    if not 2 <= len(nodes) <= 240:
        raise ValueError("diagram SVG needs 2–240 primitive elements")
    for node in nodes:
        safe_attributes(node)
    art = "".join(ET.tostring(node, encoding="unicode") for node in tree)
    callouts = []
    readable = []
    for item in labels:
        if not isinstance(item, dict) or set(item) != {"text", "x", "y", "tx", "ty"}:
            raise ValueError("diagram labels must have text, x, y, tx, and ty")
        label = short_text(item["text"], "label", 48)
        readable.append(label)
        x, y = xy(item["x"], "x", 1408), xy(item["y"], "y", 768)
        tx, ty = xy(item["tx"], "tx", 1408), xy(item["ty"], "ty", 768)
        if (tx-x)**2 + (ty-y)**2 < 36:
            raise ValueError("callout label and target cannot occupy the same point")
        fontsize = 24 if len(label) < 22 else 21
        est = len(label) * fontsize * .65
        x = max(24, min(x, 1384 - est))
        y = max(154, min(y, 693))
        start = x + min(est, 80) if tx > x else x
        bend = start + (34 if tx > start else -34)
        callouts.append(
            f'<path d="M{start:g} {y+8:g} H{bend:g} L{tx:g} {ty:g}" fill="none" '
            'stroke="#181c20" stroke-width="2.5" marker-end="url(#arrow)"/>'
            f'<text x="{x:g}" y="{y:g}" font-size="{fontsize}" font-weight="800" '
            f'paint-order="stroke" stroke="#fff" stroke-width="4">{html.escape(label.upper())}</text>'
        )
    if len({x.casefold() for x in readable}) != len(readable):
        raise ValueError("diagram labels must not be duplicated")
    title_size = min(62, int(1264 / (len(name) * .68)))
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" width="2816" height="1536" viewBox="0 0 1408 768">'
        f'{DEFS}<rect width="1408" height="768" fill="#fff"/>'
        '<g stroke="#20272d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" '
        f'fill="#a9b7c2">{art}</g>'
        '<g fill="#181c20" font-family="Arial, Liberation Sans, sans-serif">'
        f'<text x="53" y="104" font-size="{title_size}" font-weight="900" '
        f'letter-spacing="1">{html.escape(name.upper())}</text>{"".join(callouts)}'
        '<text x="54" y="731" font-size="16" letter-spacing="1" fill="#4b5865">'
        'OMKAR / PROCESS SCHEMATIC / NOT TO SCALE</text></g></svg>'
    )
    return svg, f"{name} schematic showing " + ", ".join(readable) + "."


def read_drafts(folder):
    membership = json.loads((DRAFTS / MEMBERSHIP).read_text(encoding="utf-8"))
    occupied = {canonical(s) for s in existing_slugs()}
    names, slugs = set(), set(occupied)
    valid, errors = [], []
    for path in sorted(folder.glob("*.json")):
        if path.name == MEMBERSHIP:
            continue
        records = json.loads(path.read_text(encoding="utf-8"))
        if not isinstance(records, list):
            raise ValueError(f"{path.name} must be an array of process drafts")
        for number, row in enumerate(records, 1):
            try:
                if not isinstance(row, dict) or set(row) != {
                    "name", "slug", "family", "group", "overview", "steps", "materials", "uses", "diagram"
                }:
                    raise ValueError("process draft fields do not match the documented schema")
                name = short_text(row["name"], "name", 70)
                slug = short_text(row["slug"], "slug", 70)
                group = short_text(row["group"], "group", 40)
                family = FAMILY_ALIASES.get(row["family"], row["family"]) if isinstance(row["family"], str) else None
                normalized = canonical(name)
                if group not in membership or digest(normalized.encode()) not in membership[group]:
                    raise ValueError(f"{name} is not in the publisher’s {group} table-of-contents group")
                if family not in FAMILIES:
                    raise ValueError("family must match an existing OMKAR filter")
                # The book combines turning and facing. Upgrade the original turning
                # entry at its existing URL rather than creating a duplicate process.
                is_turning_upgrade = (slug == "turning" and normalized == "turning-facing"
                                      and group == "Mechanical Reduction")
                existing_slug = canonical(slug) in slugs and not (
                    is_turning_upgrade and canonical(slug) in occupied and normalized not in names)
                if not SLUG.fullmatch(slug) or existing_slug or normalized in occupied or normalized in names:
                    raise ValueError("duplicate or invalid process name/slug (including existing OMKAR entries)")
                if canonical(slug) in names or normalized in slugs:
                    raise ValueError("process name conflicts with another row’s slug")
                row = {**row, "name": name, "slug": slug, "group": group, "family": family,
                       "overview": short_text(row["overview"], "overview", 850),
                       "steps": text_array(row, "steps", 2, 8, 260),
                       "materials": text_array(row, "materials", 1, 12, 100),
                       "uses": text_array(row, "uses", 1, 12, 130)}
                svg, alt = svg_for(name, row["diagram"])
                slugs.add(canonical(slug))
                names.add(normalized)
                valid.append((row, svg, alt))
            except ValueError as error:
                errors.append(f"{path.name} row {number}: {error}")
    if errors:
        raise ValueError("\n" + "\n".join(errors))
    return sorted(valid, key=lambda item: (item[0]["group"], item[0]["name"]))


def markdown(row):
    def steps(items):
        return "\n".join(f"{n}. **{wording}**" if len(wording.split()) <= 4
                         else f"{n}. **{' '.join(wording.split()[:3])}** {' '.join(wording.split()[3:])}"
                         for n, wording in enumerate(items, 1))
    def bullets(items):
        return "\n".join(f"* {item}" for item in items)
    return (
        f"# {row['name']}\n\n"
        f"### 1. Process Overview & Definition\n\n{row['overview']}\n\n"
        f"* **Process Classification:** {row['group']} → {row['name']}\n\n"
        f"### 2. Process Steps\n\n{steps(row['steps'])}\n\n"
        f"### 3. Typical Materials\n\n{bullets(row['materials'])}\n\n"
        f"### 4. Applications\n\n{bullets(row['uses'])}\n\n"
        f"### 5. Inputs and Outputs\n\n**Typical starting materials:** {', '.join(row['materials'])}.\n\n"
        f"**Result shown in the process sequence:** {row['steps'][-1]}\n\n"
        f"### 6. Diagram Callouts\n\n{bullets([item['text'] for item in row['diagram']['labels']])}\n\n"
        f"### 7. Evidence\n\nThis process is listed under **{row['group']}** in "
        f"[Todd, Allen and Alting, {BOOK}, Industrial Press]({BOOK_URL}), ISBN 9780831130497. "
        "The introductory explanation and schematic are original to OMKAR and proposed for review. "
        "They are not copies of the book, engineering specifications, or operating instructions.\n"
    )


def record(row, svg, alt):
    slug = row["slug"]
    values = {key: row[key] for key in ("name", "slug", "group", "family", "materials")}
    overview = row["overview"]
    summary = overview if len(overview) <= 175 else overview[:164].rsplit(" ", 1)[0] + "…"
    return {
        **values, "summary": summary, "description": overview,
        "applications": row["uses"], "markdown": markdown(row), "alt": alt,
        "diagramLabels": [label["text"] for label in row["diagram"]["labels"]],
        "diagramSteps": row["steps"],
        "diagram": f"/process-diagrams/{slug}.jpeg",
        "diagramSourceSha256": digest(svg.encode()),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="require exact metadata and valid unchanged JPEGs")
    parser.add_argument("--only", metavar="SLUG", help="render this one process; validate all others")
    parser.add_argument("--from", dest="source", type=Path, default=DRAFTS, help="folder of original draft arrays")
    args = parser.parse_args()
    if args.check and args.only:
        parser.error("--check validates all entries and cannot use --only")
    try:
        drafts = read_drafts(args.source.resolve())
        if args.only and args.only not in {row["slug"] for row, _, _ in drafts}:
            raise ValueError(f"no candidate process {args.only}")
        previous = json.loads(MANIFEST.read_text(encoding="utf-8"))
        prior = {row["slug"]: row for row in previous}
        jobs = []
        results = []
        for row, svg, alt in drafts:
            result = record(row, svg, alt)
            slug = row["slug"]
            output = IMAGES / f"{slug}.jpeg"
            old = prior.get(slug, {})
            existing = output.read_bytes() if output.is_file() else b""
            reusable = (bool(existing) and old.get("diagramSha256") == digest(existing)
                        and old.get("diagramSourceSha256") == result["diagramSourceSha256"]
                        and jpeg_dimensions(existing) == IMAGE_SIZE)
            if not reusable or args.only == slug:
                if args.check or args.only is not None and args.only != slug:
                    raise ValueError(f"{slug}: JPEG is missing or stale; regenerate the batch")
                jobs.append({"slug": slug, "svg": svg})
            results.append((result, output))
        stale = set(prior) - {r["slug"] for r, _ in results}
        if stale:
            raise ValueError(f"previously generated records disappeared: {', '.join(sorted(stale))}; review deletions first")
        if jobs:
            subprocess.run(["node", str(ROOT / "scripts/render-book-diagrams.mjs"), str(IMAGES)],
                           input=json.dumps(jobs, ensure_ascii=False), text=True, check=True)
        for row, output in results:
            image = output.read_bytes()
            if jpeg_dimensions(image) != IMAGE_SIZE:
                raise ValueError(f"{output.name} must be a {IMAGE_SIZE[0]}×{IMAGE_SIZE[1]} JPEG")
            row["diagramSha256"] = digest(image)
        manifest = json.dumps([r for r, _ in results], indent=2, ensure_ascii=False) + "\n"
        if args.check:
            if MANIFEST.read_text(encoding="utf-8") != manifest:
                raise ValueError("generated catalog is stale; regenerate before committing")
        else:
            MANIFEST.write_text(manifest, encoding="utf-8")
        print(f"{len(drafts)} original book entries validated; {len(jobs)} JPEGs rendered.")
        return 0
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        print(f"Catalog build failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
