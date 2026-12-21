"""Check the replacement asset files and the content shown in reading guides."""
import json
from pathlib import Path
import runpy
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
jpeg_dimensions = runpy.run_path(str(ROOT / "scripts/validate-process-batch.py"))["jpeg_dimensions"]


class ProcessDiagramRepairs(unittest.TestCase):
    def test_book_manifest_keeps_callout_and_sequence_text(self):
        rows = json.loads((ROOT / "lib/generated/book-catalog.json").read_text())
        for row in rows:
            with self.subTest(row["slug"]):
                self.assertGreaterEqual(len(row["diagramLabels"]), 3)
                self.assertGreaterEqual(len(row["diagramSteps"]), 2)
                self.assertIn("Inputs and Outputs", row["markdown"])
                self.assertIn("Diagram Callouts", row["markdown"])

    def test_original_replacements_have_editable_assets_and_exact_formats(self):
        repairs = json.loads((ROOT / "lib/generated/original-diagram-repairs.json").read_text())
        self.assertTrue({"circular-sawing", "honing", "gear-hobbing", "band-filing"} <= repairs.keys())
        for slug, record in repairs.items():
            with self.subTest(slug):
                jpeg = ROOT / "public/process-diagrams" / f"{slug}.jpeg"
                svg = ROOT / "content/processes/diagram-originals" / f"{slug}.svg"
                svg_root = ET.parse(svg).getroot()
                self.assertTrue(svg_root.tag.endswith("svg"))
                self.assertEqual(jpeg_dimensions(jpeg.read_bytes()), (2816, 1536))
                self.assertTrue(record["alt"].strip() and record["notes"].strip())
                self.assertGreaterEqual(len(record["labels"]), 4)
                self.assertGreaterEqual(len(record["steps"]), 2)

    def test_centerless_preserves_correct_original_store_index(self):
        legacy = json.loads((ROOT / "lib/generated/verified-legacy-diagrams.json").read_text())
        self.assertEqual(legacy["centerless-grinding"]["visible"], [1])
        self.assertIn("Regulating Wheel", legacy["centerless-grinding"]["figures"]["1"]["labels"])


if __name__ == "__main__":
    unittest.main()
