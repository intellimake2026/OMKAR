#!/usr/bin/env python3
"""Validate a private process batch without writing to Git, R2 or Supabase."""

import argparse
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
SIZE_LIMIT = 12 * 1024 * 1024
IMAGE_SIZE = (2816, 1536)
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
# Existing app's broad examples sometimes appear under a narrower title in a source.
ALIASES = {"laser-beam-cutting": "laser-cutting", "turning-facing": "turning"}
DIMENSION_MARKERS = {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA,
                     0xCB, 0xCD, 0xCE, 0xCF}


def nonempty(mapping, key):
    value = mapping.get(key) if isinstance(mapping, dict) else None
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{key} must be nonempty text")
    return value.strip()


def text_slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.casefold()).strip("-")


def require_https(mapping):
    url = nonempty(mapping, "url")
    parsed = urlparse(url)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("source url must be HTTPS without credentials")
    return url


def require_rights(mapping):
    if not isinstance(mapping, dict):
        raise ValueError("rights must be an object")
    if mapping.get("basis") not in {"original", "licensed", "public-domain", "written-permission"}:
        raise ValueError("rights basis must document permission for public display")
    nonempty(mapping, "reference")


def local_asset(folder, obj, suffixes):
    folder = folder.resolve()
    rel = Path(nonempty(obj, "file"))
    path = (folder / rel).resolve()
    if rel.is_absolute() or ".." in rel.parts or not path.is_relative_to(folder) or not path.is_file():
        raise ValueError("asset file must exist inside the private batch directory")
    if path.suffix.lower() not in suffixes:
        raise ValueError(f"unexpected extension on {rel.name}")
    if not 0 < path.stat().st_size <= SIZE_LIMIT:
        raise ValueError(f"empty or oversized asset: {rel.name}")
    data = path.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if obj.get("sha256") != digest:
        raise ValueError(f"checksum does not match: {rel.name}")
    return data, digest, path


def jpeg_dimensions(data):
    """Read the dimensions and require a complete baseline/progressive JPEG."""
    if not data.startswith(b"\xff\xd8") or not data.endswith(b"\xff\xd9"):
        raise ValueError("diagram must be a complete JPEG")
    dimensions = None
    offset = 2
    while offset < len(data):
        if data[offset] != 0xFF:
            break
        while offset < len(data) and data[offset] == 0xFF:
            offset += 1
        if offset >= len(data):
            break
        marker = data[offset]
        offset += 1
        if marker == 0xDA and dimensions:
            return dimensions
        if offset + 2 > len(data):
            break
        length = int.from_bytes(data[offset:offset + 2], "big")
        if length < 2 or offset + length > len(data):
            break
        if marker in DIMENSION_MARKERS and length >= 8:
            height = int.from_bytes(data[offset + 3:offset + 5], "big")
            width = int.from_bytes(data[offset + 5:offset + 7], "big")
            dimensions = (width, height)
        offset += length
    raise ValueError("diagram has no readable JPEG frame and scan")


def classify_batch(payload, folder, existing):
    if not isinstance(payload, dict) or payload.get("version") != 1:
        raise ValueError("expected version 1 batch")
    rows = payload.get("processes")
    if not isinstance(rows, list) or not rows:
        raise ValueError("processes must be a nonempty array")
    namespace = nonempty(payload, "batch")
    if not SLUG.fullmatch(namespace):
        raise ValueError("batch must use a lowercase hyphenated identifier")
    seen_slugs, seen_names, seen_diagrams, seen_profiles = set(), set(), set(), set()
    staged, errors = [], []
    for index, row in enumerate(rows, 1):
        try:
            slug = nonempty(row, "slug")
            name = text_slug(nonempty(row, "name"))
            if not SLUG.fullmatch(slug) or not name:
                raise ValueError("process slug and name must identify the process")
            if any(ALIASES.get(x, x) in existing for x in (slug, name)):
                raise ValueError("already in OMKAR under this name, slug or known alias")
            if slug in seen_slugs or slug in seen_names or name in seen_names or name in seen_slugs:
                raise ValueError("duplicate process slug or name within batch")
            for key in ("family", "group"):
                nonempty(row, key)
            source = row.get("source")
            require_https(source)
            nonempty(source, "title")
            nonempty(source, "locator")
            profile = row.get("profile")
            diagram = row.get("diagram")
            for asset in (profile, diagram):
                if not isinstance(asset, dict):
                    raise ValueError("profile and diagram must be objects")
                require_rights(asset.get("rights"))
            p_data, p_hash, _ = local_asset(folder, profile, {".md"})
            p_text = p_data.decode("utf-8-sig")
            if not p_text.strip():
                raise ValueError("profile must contain Markdown")
            if p_hash in seen_profiles:
                raise ValueError("duplicate Markdown profile within batch")
            d_data, d_hash, _ = local_asset(folder, diagram, {".jpg", ".jpeg"})
            if d_hash in seen_diagrams:
                raise ValueError("diagram is identical to another process diagram")
            if jpeg_dimensions(d_data) != IMAGE_SIZE:
                raise ValueError(f"diagram is not the Arbor Milling canvas size {IMAGE_SIZE[0]}×{IMAGE_SIZE[1]}")
            nonempty(diagram, "alt")
            review = row.get("review")
            if not isinstance(review, dict) or any(review.get(flag) is not True for flag in (
                "profileFacts", "diagramAccuracy", "diagramStyle", "publicDisplayRights"
            )):
                raise ValueError("review must confirm facts, diagram accuracy/style, and public display rights")
            nonempty(review, "reference")
            seen_names.add(name)
            seen_slugs.add(slug)
            seen_profiles.add(p_hash)
            seen_diagrams.add(d_hash)
            prefix = f"content/{namespace}/{slug}/"
            staged.append({"slug": slug, "profileKey": f"{prefix}{p_hash[:16]}.md",
                           "diagramKey": f"{prefix}{d_hash[:16]}.jpeg"})
        except (OSError, ValueError) as error:
            errors.append({"row": index, "error": str(error)})
    return {"checked": len(rows), "ready": len(staged), "errors": errors, "staged": staged}


def existing_slugs():
    catalog = json.loads((ROOT / "lib/generated/drive-catalog.json").read_text(encoding="utf-8"))
    builtins = (ROOT / "lib/processes.ts").read_text(encoding="utf-8")
    return ({entry["slug"] for entry in catalog}
            | {text_slug(entry["name"]) for entry in catalog}
            | set(re.findall(r'^\s*slug:\s*"([a-z0-9-]+)"', builtins, re.M)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path, help="Private batch JSON; asset paths are relative to it")
    args = parser.parse_args()
    try:
        manifest = args.manifest.resolve()
        report = classify_batch(json.loads(manifest.read_text(encoding="utf-8")),
                                manifest.parent, existing_slugs())
    except (OSError, ValueError) as error:
        parser.exit(1, f"Invalid batch: {error}\n")
    print(json.dumps(report, indent=2, ensure_ascii=False))
    return 1 if report["errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
