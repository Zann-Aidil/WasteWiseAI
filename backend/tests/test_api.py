"""Automated tests for WasteWise FastAPI backend (single-scan atomic propagation, WebSocket, and all routers)."""

import os
import sys
import tempfile
import unittest
from pathlib import Path

# Point DATABASE_URL to an isolated temporary SQLite file before importing app modules
TEST_DB_FILE = Path(tempfile.gettempdir()) / "wastewise_test_suite.db"
if TEST_DB_FILE.exists():
    TEST_DB_FILE.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB_FILE.as_posix()}"

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402
from main import app  # noqa: E402


class WasteWiseBackendTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.client_ctx = TestClient(app)
        cls.client = cls.client_ctx.__enter__()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client_ctx.__exit__(None, None, None)
        if TEST_DB_FILE.exists():
            try:
                TEST_DB_FILE.unlink()
            except OSError:
                pass

    def test_01_health_seed_and_demo_login(self) -> None:
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "ok")

        cats = self.client.get("/api/categories")
        self.assertEqual(cats.status_code, 200)
        self.assertGreaterEqual(len(cats.json()), 4)

        login = self.client.post(
            "/api/auth/login",
            json={"email": "budi@wastewise.id", "password": "123456"},
        )
        self.assertEqual(login.status_code, 200)
        self.assertEqual(login.json()["user"]["email"], "budi@wastewise.id")

    def test_02_register_single_scan_updates_all_features_and_redeem(self) -> None:
        reg = self.client.post(
            "/api/auth/register",
            json={
                "name": "Tester MPPL",
                "email": "tester@wastewise.id",
                "password": "password123",
                "kelurahan": "Kel. Medan Baru",
                "rt": "RT.05",
            },
        )
        self.assertEqual(reg.status_code, 201)
        token = reg.json()["token"]
        headers = {"Authorization": f"Bearer {token}"}

        lookup = self.client.get("/api/scans/lookup?code=899123456789", headers=headers)
        self.assertEqual(lookup.status_code, 200)
        self.assertTrue(lookup.json()["matched"])

        categories = self.client.get("/api/categories").json()
        organik = next(c for c in categories if c["slug"] == "organik")
        elektronik = next(c for c in categories if c["slug"] == "elektronik")

        with self.client.websocket_connect("/ws") as ws:
            scan_res = self.client.post(
                "/api/scans",
                headers=headers,
                json={
                    "category_id": organik["id"],
                    "item_name": "Sisa Sayuran Dapur",
                    "weight_kg": 4.0,
                    "scan_method": "photo",
                    "report_hotspot": True,
                    "hotspot_name": "Hotspot Uji Jalan Baru",
                    "share_to_community": True,
                },
            )
            self.assertEqual(scan_res.status_code, 201)
            scan_data = scan_res.json()
            self.assertTrue(scan_data["hotspot_created"])
            self.assertTrue(scan_data["post_created"])
            self.assertGreaterEqual(scan_data["user"]["green_points"], 200)

            ws_msg = ws.receive_json()
            self.assertEqual(ws_msg["event"], "data_updated")
            self.assertEqual(ws_msg["payload"]["source"], "scan")

        # Dashboard
        dash = self.client.get("/api/dashboard", headers=headers).json()
        self.assertEqual(dash["weekly_stats"]["waste_kg"], 4.0)
        self.assertEqual(dash["weekly_stats"]["total_scans"], 1)
        self.assertEqual(dash["recent_scans"][0]["item_name"], "Sisa Sayuran Dapur")

        # Map markers & resolve
        map_data = self.client.get("/api/map/markers?filter_type=Hotspot", headers=headers).json()
        created_marker = next(m for m in map_data["markers"] if m["name"] == "Hotspot Uji Jalan Baru")
        resolved = self.client.patch(f"/api/map/markers/{created_marker['id']}/resolve", headers=headers)
        self.assertEqual(resolved.status_code, 200)
        self.assertEqual(resolved.json()["status"], "resolved")

        # Community post, like, comment
        comm = self.client.get("/api/community", headers=headers).json()
        self.assertTrue(any("Sisa Sayuran Dapur" in p["content"] for p in comm["feed"]))
        self.assertTrue(any(r["isYou"] and r["pts"] == scan_data["user"]["green_points"] for r in comm["leaderboard"]["rows"]))

        post_res = self.client.post(
            "/api/community/posts",
            headers=headers,
            json={"content": "Ayo pilah sampah rutin!", "tag": "Tips Pilah"},
        )
        self.assertEqual(post_res.status_code, 201)
        new_post_id = post_res.json()["id"]

        like_res = self.client.post(f"/api/community/posts/{new_post_id}/like", headers=headers)
        self.assertEqual(like_res.status_code, 200)
        self.assertTrue(like_res.json()["liked"])
        self.assertEqual(like_res.json()["likes"], 1)

        comment_res = self.client.post(
            f"/api/community/posts/{new_post_id}/comments",
            headers=headers,
            json={"content": "Mantap!"},
        )
        self.assertEqual(comment_res.status_code, 201)
        self.assertEqual(comment_res.json()["comments_count"], 1)

        # Analytics
        analytics = self.client.get("/api/analytics?period=7%20Hari", headers=headers).json()
        self.assertEqual(analytics["total_kg"], 4.0)
        org_comp = next(c for c in analytics["composition"] if c["label"] == "Organik")
        self.assertEqual(org_comp["pct"], 100)

        # Rewards & Redeem
        rewards_before = self.client.get("/api/rewards", headers=headers).json()
        self.assertGreaterEqual(len(rewards_before["history"]), 1)
        tree_reward = next(
            r for r in rewards_before["catalog"]
            if r["points"] <= rewards_before["stats"]["available_points"]
        )
        redeem = self.client.post(
            "/api/rewards/redeem",
            headers=headers,
            json={"reward_id": int(tree_reward["id"])},
        )
        self.assertEqual(redeem.status_code, 201)
        self.assertTrue(redeem.json()["voucher_code"].startswith("WW-"))
        self.assertEqual(
            redeem.json()["user"]["green_points"],
            rewards_before["stats"]["available_points"] - tree_reward["points"],
        )

        # Scan history endpoint + multi-category composition
        scan2 = self.client.post(
            "/api/scans",
            headers=headers,
            json={
                "category_id": elektronik["id"],
                "item_name": "Baterai Bekas",
                "weight_kg": 1.0,
                "scan_method": "qr",
                "scan_code": "WW-ELK-01",
            },
        )
        self.assertEqual(scan2.status_code, 201)

        history = self.client.get("/api/scans", headers=headers).json()
        self.assertEqual(len(history), 2)

        analytics2 = self.client.get("/api/analytics?period=30%20Hari", headers=headers).json()
        self.assertEqual(analytics2["total_kg"], 5.0)


if __name__ == "__main__":
    unittest.main()
