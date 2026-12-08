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
                    "latitude": 3.5688,
                    "longitude": 98.6644,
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
        self.assertAlmostEqual(created_marker["latitude"], 3.5688, places=4)
        self.assertAlmostEqual(created_marker["longitude"], 98.6644, places=4)

        manual_marker = self.client.post(
            "/api/map/markers",
            headers=headers,
            json={
                "name": "Hotspot GPS Warga",
                "marker_type": "hotspot",
                "address": "Jl. Dr. Mansyur",
                "description": "Dilaporkan via GPS",
                "latitude": 3.5655,
                "longitude": 98.6599,
            },
        )
        self.assertEqual(manual_marker.status_code, 201)
        self.assertAlmostEqual(manual_marker.json()["latitude"], 3.5655, places=4)
        self.assertAlmostEqual(manual_marker.json()["longitude"], 98.6599, places=4)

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

        # Rewards & Complex Voucher Redeem + Wallet Use Flow
        rewards_before = self.client.get("/api/rewards", headers=headers).json()
        self.assertGreaterEqual(len(rewards_before["history"]), 1)
        self.assertGreaterEqual(len(rewards_before["catalog"]), 12)
        self.assertIn("categories", rewards_before)

        tree_reward = next(
            r for r in rewards_before["catalog"]
            if r["points"] <= rewards_before["stats"]["available_points"] and not r["requires_target"]
        )
        self.assertGreater(len(tree_reward["terms"]), 0)
        self.assertGreater(len(tree_reward["how_to_use"]), 0)

        redeem = self.client.post(
            "/api/rewards/redeem",
            headers=headers,
            json={
                "reward_id": int(tree_reward["id"]),
                "quantity": 1,
                "redemption_note": "Untuk penghijauan RT.05",
            },
        )
        self.assertEqual(redeem.status_code, 201)
        redeem_data = redeem.json()
        self.assertTrue(redeem_data["voucher_code"].startswith("WW-"))
        self.assertTrue(redeem_data["serial_number"].startswith("SN-"))
        self.assertEqual(len(redeem_data["vouchers"]), 1)
        self.assertEqual(
            redeem_data["user"]["green_points"],
            rewards_before["stats"]["available_points"] - tree_reward["points"],
        )

        # Mark redeemed voucher as used in My Vouchers wallet
        redeemed_id = redeem_data["vouchers"][0]["id"]
        use_res = self.client.post(
            f"/api/rewards/redemptions/{redeemed_id}/use",
            headers=headers,
            json={"note": "Diserahkan ke kader lingkungan"},
        )
        self.assertEqual(use_res.status_code, 200)
        self.assertEqual(use_res.json()["voucher"]["status"], "used")

        # Scan history endpoint + multi-category composition + target_account validation
        scan2 = self.client.post(
            "/api/scans",
            headers=headers,
            json={
                "category_id": elektronik["id"],
                "item_name": "Baterai Bekas",
                "weight_kg": 1.5,
                "scan_method": "qr",
                "scan_code": "WW-ELK-01",
            },
        )
        self.assertEqual(scan2.status_code, 201)

        # Target-required voucher (PDAM / PLN) rejects missing target_account, succeeds when filled
        rewards_after_scan = self.client.get("/api/rewards", headers=headers).json()
        target_vcr = next(
            r for r in rewards_after_scan["catalog"]
            if r["requires_target"] and r["points"] <= rewards_after_scan["stats"]["available_points"]
        )
        missing_target = self.client.post(
            "/api/rewards/redeem",
            headers=headers,
            json={"reward_id": int(target_vcr["id"]), "quantity": 1},
        )
        self.assertEqual(missing_target.status_code, 400)

        valid_target = self.client.post(
            "/api/rewards/redeem",
            headers=headers,
            json={
                "reward_id": int(target_vcr["id"]),
                "quantity": 1,
                "target_account": "542100998877",
            },
        )
        self.assertEqual(valid_target.status_code, 201)
        self.assertEqual(valid_target.json()["target_account"], "542100998877")

        history = self.client.get("/api/scans", headers=headers).json()
        self.assertEqual(len(history), 2)

        analytics2 = self.client.get("/api/analytics?period=30%20Hari", headers=headers).json()
        self.assertEqual(analytics2["total_kg"], 5.5)


if __name__ == "__main__":
    unittest.main()
