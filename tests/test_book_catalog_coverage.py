"""Ensure every publisher-listed process remains represented without duplicate art."""
import json
from pathlib import Path
import runpy
import unittest

ROOT = Path(__file__).resolve().parents[1]
BUILD = runpy.run_path(str(ROOT / "scripts/build-book-catalog.py"))
CANONICAL = BUILD["canonical"]
DIGEST = BUILD["digest"]


class BookCatalogCoverage(unittest.TestCase):
    def test_public_contents_coverage_and_unique_diagrams(self):
        membership = json.loads(
            (ROOT / "content/catalog-drafts/book-membership.sha256.json").read_text()
        )
        expected = set().union(*map(set, membership.values()))
        rows = json.loads((ROOT / "lib/generated/book-catalog.json").read_text())
        published = {DIGEST(CANONICAL(row["name"]).encode()) for row in rows}
        preexisting = {DIGEST(CANONICAL(slug).encode()) for slug in BUILD["existing_slugs"]()}
        self.assertEqual(len(expected), 124)
        self.assertEqual(expected - (published | preexisting), set())
        self.assertEqual(len(published), len(rows))
        self.assertEqual(len({row["slug"] for row in rows}), len(rows))
        self.assertEqual(len({row["diagramSha256"] for row in rows}), len(rows))
        turning = [row for row in rows if row["slug"] == "turning"]
        self.assertEqual([row["name"] for row in turning], ["Turning / Facing"])


if __name__ == "__main__":
    unittest.main()
