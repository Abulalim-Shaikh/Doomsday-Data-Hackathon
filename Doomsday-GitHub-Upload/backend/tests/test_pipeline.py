"""
Acceptance tests for the dataset-only ClaimLens backend pipeline.

Run from inside backend/:
    python -m unittest tests/test_pipeline.py -v
"""

from http.server import HTTPServer
import json
from pathlib import Path
import re
import sys
import threading
import unittest
import urllib.error
import urllib.request

BACKEND_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from pipeline import analyzer, classifier, retrieval  # noqa: E402
from server import DummyBackendHandler  # noqa: E402


class PipelineAcceptanceTests(unittest.TestCase):
    """Runs all 9 project acceptance tests and logs exact model/retrieval outputs."""

    def test_1_flat_earth_wire_style_not_likely_credible(self):
        text = (
            "The Earth is flat and NASA confirmed the moon landing was filmed in Nevada "
            "last year, officials said on Tuesday."
        )
        res = analyzer.analyze_text(text)
        print(
            f"\n[Test 1] verdict={res['verdict']}, out_of_domain={res['out_of_domain']}, "
            f"max_sim={res['max_similarity']}, clf={res['classifier']}, agree={res['signals_agree']}"
        )
        self.assertNotEqual(res["verdict"], "LIKELY_CREDIBLE")
        self.assertEqual(res["verdict"], "SUSPICIOUS")
        self.assertTrue(
            res["out_of_domain"],
            f"Expected out_of_domain=True, got False (max_similarity={res['max_similarity']})",
        )

    def test_2_eiffel_tower_out_of_domain(self):
        text = "The Eiffel Tower is located in Paris, France."
        res = analyzer.analyze_text(text)
        print(
            f"\n[Test 2] verdict={res['verdict']}, out_of_domain={res['out_of_domain']}, "
            f"max_sim={res['max_similarity']}, clf={res['classifier']}"
        )
        self.assertEqual(res["verdict"], "SUSPICIOUS")
        self.assertTrue(
            res["out_of_domain"],
            f"Expected out_of_domain=True, got False (max_similarity={res['max_similarity']})",
        )

    def test_3_gibberish_out_of_domain(self):
        text = "asdf qwer zxcv lorem ipsum dolor sit amet"
        res = analyzer.analyze_text(text)
        print(
            f"\n[Test 3] verdict={res['verdict']}, out_of_domain={res['out_of_domain']}, "
            f"max_sim={res['max_similarity']}, clf={res['classifier']}"
        )
        self.assertEqual(res["verdict"], "SUSPICIOUS")
        self.assertTrue(
            res["out_of_domain"],
            f"Expected out_of_domain=True, got False (max_similarity={res['max_similarity']})",
        )

    def test_4_no_who_dtp_keyword_trigger(self):
        text = (
            "A made-up memo claimed the world health organization canceled every dtp vaccine "
            "program on Mars after secret moon hearings."
        )
        res = analyzer.analyze_text(text)
        print(
            f"\n[Test 4] verdict={res['verdict']}, out_of_domain={res['out_of_domain']}, "
            f"max_sim={res['max_similarity']}, clf={res['classifier']}"
        )
        self.assertNotEqual(res["verdict"], "LIKELY_CREDIBLE")

    def test_5_blog_style_clickbait_flags(self):
        text = (
            "BREAKING: Shady officials busted in ridiculous cover-up!!! "
            "Share this before it gets deleted!!!"
        )
        res = analyzer.analyze_text(text)
        flag_types = {f["type"] for f in res["style_flags"]}
        print(
            f"\n[Test 5] verdict={res['verdict']}, flags={sorted(flag_types)}, clf={res['classifier']}"
        )
        self.assertIn(res["verdict"], ("LIKELY_UNRELIABLE", "SUSPICIOUS"))
        self.assertIn("all_caps", flag_types)
        self.assertIn("clickbait", flag_types)

    def test_6_wire_style_political_paragraph(self):
        text = (
            "WASHINGTON — The Senate voted late on Tuesday to advance the bipartisan funding bill "
            "after committee negotiations wrapped up, officials said. Administration officials told "
            "reporters the legislation includes revised defense spending targets for next fiscal year."
        )
        res = analyzer.analyze_text(text)
        print(
            f"\n[Test 6] verdict={res['verdict']}, clf={res['classifier']}, "
            f"out_of_domain={res['out_of_domain']}, max_sim={res['max_similarity']}, "
            f"signals={res['signals']}"
        )
        self.assertGreater(res["classifier"]["probability"], 0.65)
        self.assertEqual(res["classifier"]["label"], "REAL")
        self.assertIn(res["verdict"], ("LIKELY_CREDIBLE", "SUSPICIOUS"))

    def test_7_evidence_ids_valid_and_explanation_grounded(self):
        text = (
            "The United States will have to work with other countries to deny North Korea "
            "access to basics like oil and will have to consider whether to impose secondary "
            "sanctions on those doing business with North Korea, US Secretary of State Rex "
            "Tillerson said on Tuesday."
        )
        res = analyzer.analyze_text(text)
        index = retrieval._get_index()
        valid_ids = set(int(x) for x in index["article_ids"])

        returned_ids = set()
        for claim in res["claims"]:
            for ev in claim["evidence"]:
                art_id = ev["article_id"]
                self.assertIn(art_id, valid_ids)
                self.assertIn(ev["label"], ("REAL", "FAKE"))
                self.assertNotIn("url", ev)
                returned_ids.add(art_id)

        self.assertGreater(len(returned_ids), 0, "Expected at least 1 retrieved dataset article.")
        cited_in_explanation = {int(m) for m in re.findall(r"article #(\d+)", res["explanation"])}
        self.assertTrue(
            cited_in_explanation.issubset(returned_ids),
            f"Explanation cited {cited_in_explanation} outside retrieved {returned_ids}",
        )
        print(f"\n[Test 7] valid retrieved_ids={sorted(returned_ids)}, cited={sorted(cited_in_explanation)}")

    def test_8_no_banned_external_domains_in_source(self):
        banned = ("nih.gov", "who.int", "unicef", "cochrane", "sagepub")
        hits = []
        for root_dir in (BACKEND_DIR, REPO_ROOT / "frontend" / "src"):
            for path in root_dir.rglob("*"):
                if not path.is_file():
                    continue
                if any(part in ("__pycache__", "models", "node_modules", "dist", "tests") for part in path.parts):
                    continue
                if path.suffix.lower() not in (".py", ".js", ".jsx", ".html", ".css", ".md"):
                    continue
                content = path.read_text(encoding="utf-8", errors="ignore").lower()
                for token in banned:
                    if token in content:
                        hits.append((str(path), token))
        print(f"\n[Test 8] banned_domain_hits={hits}")
        self.assertEqual(hits, [])

    def test_9_missing_model_returns_503(self):
        model_path = classifier.MODEL_PATH
        backup_path = model_path.with_suffix(".joblib.bak")
        self.assertTrue(model_path.exists(), "Expected trained model to exist before test 9.")

        server = HTTPServer(("127.0.0.1", 0), DummyBackendHandler)
        port = server.server_address[1]
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()

        model_path.rename(backup_path)
        try:
            req = urllib.request.Request(
                f"http://127.0.0.1:{port}/analyze",
                data=json.dumps({"text": "Test passage when model is missing."}).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with self.assertRaises(urllib.error.HTTPError) as ctx:
                urllib.request.urlopen(req, timeout=5)
            status = ctx.exception.code
            body = json.loads(ctx.exception.read().decode("utf-8"))
            print(f"\n[Test 9] status={status}, detail={body.get('detail')}")
            self.assertEqual(status, 503)
        finally:
            backup_path.rename(model_path)
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
