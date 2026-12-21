import copy
import json
from pathlib import Path
import runpy
import tempfile
import unittest

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
batch = runpy.run_path(str(SCRIPTS / "build-book-catalog.py"))
svg_for = batch["svg_for"]
read_drafts = batch["read_drafts"]
record = batch["record"]
canonical = batch["canonical"]


class BookCatalogTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.folder = Path(self.temp.name)
        self.draft = {
            "name": "Abrasive Jet Machining",
            "slug": "abrasive-jet-machining",
            "family": "Subtractive Manufacturing",
            "group": "Mechanical Reduction",
            "overview": "An abrasive jet removes material from the target surface.",
            "steps": ["Direct the jet toward the work.", "Move the jet over the intended area."],
            "materials": ["Glass"], "uses": ["Cutting or surface work"],
            "diagram": {
                "shapes": ['<rect class="steel" x="500" y="420" width="340" height="84"/>',
                           '<path d="M670 215 V411" class="motion"/>'],
                "labels": [
                    {"text": "Workpiece", "x": 330, "y": 449, "tx": 560, "ty": 460},
                    {"text": "Abrasive jet", "x": 831, "y": 259, "tx": 670, "ty": 300},
                    {"text": "Target area", "x": 924, "y": 473, "tx": 708, "ty": 423},
                ],
            },
        }

    def assert_invalid(self, row, match):
        (self.folder / "drafts.json").write_text(json.dumps([row]))
        with self.assertRaisesRegex(ValueError, match):
            read_drafts(self.folder)

    def test_book_entry_is_rendered_and_attributed(self):
        (self.folder / "drafts.json").write_text(json.dumps([self.draft]))
        row, svg, alt = read_drafts(self.folder)[0]
        value = record(row, svg, alt)
        self.assertIn('width="2816" height="1536" viewBox="0 0 1408 768"', svg)
        self.assertIn("ABRASIVE JET MACHINING", svg)
        self.assertIn("ABRASIVE JET", svg)
        self.assertIn("ISBN 9780831130497", value["markdown"])
        self.assertIn("original to OMKAR", value["markdown"])
        self.assertIn("Workpiece, Abrasive jet, Target area", value["alt"])
        self.assertEqual(value["diagram"], "/process-diagrams/abrasive-jet-machining.jpeg")

    def test_book_membership_requires_correct_group(self):
        self.assert_invalid({**self.draft, "group": "Annealing"}, "not in the publisher")
        self.assert_invalid({**self.draft, "name": "Unlisted process"}, "not in the publisher")

    def test_rejects_existing_and_alias_normalizes(self):
        self.assertEqual(canonical("Stress Relieving"), "stress-reliving")
        self.assertEqual(canonical("Gas Metal Arc Welding (MIG)"), "gas-metal-arc-welding")
        self.assert_invalid({**self.draft, "name": "Arbor Milling", "slug": "arbor-milling"},
                            "duplicate or invalid process")

    def test_rejects_reused_canonical_names(self):
        duplicate = {**self.draft, "slug": "duplicate-slug"}
        (self.folder / "drafts.json").write_text(json.dumps([self.draft, duplicate]))
        with self.assertRaisesRegex(ValueError, "duplicate or invalid process"):
            read_drafts(self.folder)

    def test_rejects_unsafe_or_external_svg(self):
        candidates = [
            ('<script/>', "not allowed"),
            ('<image href="https://example.com/example.jpg"/>', "not allowed"),
            ('<rect width="300" height="200" onclick="event()"/>', "not allowed"),
            ('<path d="M0 0H9" fill="url(https://example.com/paint)"/>', "unsafe SVG"),
            ('<path d="M0 0H9" style="fill: #000"/>', "not allowed"),
            ('<!DOCTYPE svg>', "invalid SVG"),
        ]
        for fragment, error in candidates:
            diagram = copy.deepcopy(self.draft["diagram"])
            diagram["shapes"].append(fragment)
            self.assert_invalid({**self.draft, "diagram": diagram}, error)

    def test_checks_source_fragment_and_label_bounds(self):
        for key, value, error in [("ty", 900, "within the"), ("text", "<a>unsafe</a>", "plain text")]:
            diagram = copy.deepcopy(self.draft["diagram"])
            diagram["labels"][0][key] = value
            self.assert_invalid({**self.draft, "diagram": diagram}, error)

    def test_escapes_labels_for_svg(self):
        self.draft["diagram"]["labels"][0]["text"] = "Tool & workpiece"
        image, _ = svg_for(self.draft["name"], self.draft["diagram"])
        self.assertIn("TOOL &amp; WORKPIECE", image)


if __name__ == "__main__":
    unittest.main()
