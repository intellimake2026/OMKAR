import hashlib
import importlib.util
from pathlib import Path
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts/validate-process-batch.py"
SPEC = importlib.util.spec_from_file_location("validate_process_batch", SCRIPT)
validator = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(validator)


def jpeg_headers(width=2816, height=1536):
    # A minimal JPEG frame/scan header fixture for metadata parser tests.
    return (
        b"\xff\xd8\xff\xc0\x00\x0b\x08"
        + height.to_bytes(2, "big") + width.to_bytes(2, "big")
        + b"\x01\x01\x11\x00\xff\xda\x00\x08\x01\x01\x00\x00\x3f\x00\x00\xff\xd9"
    )


class ProcessBatchTests(unittest.TestCase):
    def setUp(self):
        self.workspace = tempfile.TemporaryDirectory()
        self.addCleanup(self.workspace.cleanup)
        self.root = Path(self.workspace.name)
        self.rights = {"basis": "original", "reference": "Test fixture"}

    def row(self, slug="sample-process", image=jpeg_headers(), profile=b"# Test profile\n"):
        def asset(name, data):
            (self.root / name).write_bytes(data)
            return {"file": name, "sha256": hashlib.sha256(data).hexdigest(), "rights": self.rights}
        return {
            "slug": slug, "name": slug.replace("-", " ").title(),
            "family": "Test family", "group": "Test group",
            "source": {"title": "Test source", "url": "https://example.com/source", "locator": "Example section"},
            "profile": asset(slug + ".md", profile),
            "diagram": {**asset(slug + ".jpeg", image), "alt": "Test diagram"},
            "review": {"profileFacts": True, "diagramAccuracy": True, "diagramStyle": True,
                       "publicDisplayRights": True, "reference": "Test review"},
        }

    def batch(self, rows, existing=None):
        return validator.classify_batch({"version": 1, "batch": "test-batch", "processes": rows},
                                        self.root, existing or set())

    def test_ready_row_has_content_addressed_keys(self):
        row = self.row()
        report = self.batch([row])
        self.assertEqual(report["ready"], 1)
        self.assertFalse(report["errors"])
        self.assertEqual(report["staged"][0]["diagramKey"],
                         "content/test-batch/sample-process/" + row["diagram"]["sha256"][:16] + ".jpeg")

    def test_existing_catalog_and_alias_collisions(self):
        report = self.batch([self.row("arbor-milling"), self.row("laser-beam-cutting")],
                            validator.existing_slugs())
        self.assertEqual(report["ready"], 0)
        self.assertEqual(len(report["errors"]), 2)
        self.assertTrue(all("already in OMKAR" in issue["error"] for issue in report["errors"]))

    def test_mismatched_canvas_size(self):
        report = self.batch([self.row(image=jpeg_headers(640, 480))])
        self.assertIn("canvas size", report["errors"][0]["error"])

    def test_rejects_non_jpeg_and_missing_rights(self):
        wrong_type = self.row("wrong-type", image=b"not a jpeg")
        wrong_rights = self.row("wrong-rights")
        wrong_rights["diagram"]["rights"] = {"basis": "unknown"}
        report = self.batch([wrong_type, wrong_rights])
        self.assertIn("JPEG", report["errors"][0]["error"])
        self.assertIn("permission", report["errors"][1]["error"])

    def test_rejects_reused_diagram_and_conflicting_review(self):
        a = self.row("first-process")
        b = self.row("second-process", profile=b"# Another process\n")
        c = self.row("third-process", image=jpeg_headers()[:-4] + b"abc\xff\xd9",
                     profile=b"# Third process\n")
        c["review"]["diagramAccuracy"] = False
        report = self.batch([a, b, c])
        self.assertEqual(report["ready"], 1)
        self.assertIn("identical", report["errors"][0]["error"])
        self.assertIn("review must confirm", report["errors"][1]["error"])

    def test_prevents_path_escape_and_detects_modified_asset(self):
        changed = self.row("changed")
        (self.root / changed["diagram"]["file"]).write_bytes(jpeg_headers(800, 600))
        escape = self.row("escape")
        escape["diagram"]["file"] = "../escape.jpeg"
        report = self.batch([changed, escape])
        self.assertIn("checksum", report["errors"][0]["error"])
        self.assertIn("private batch directory", report["errors"][1]["error"])


if __name__ == "__main__":
    unittest.main()
