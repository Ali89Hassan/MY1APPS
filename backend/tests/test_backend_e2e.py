"""End-to-end pytest suite for Iraqi Generator Management Platform backend."""
import io
import json
import pytest
import requests


# ---------- Health & Auth ----------
class TestHealthAndAuth:
    def test_root(self, base_url, anon_client):
        r = anon_client.get(f"{base_url}/api/")
        assert r.status_code == 200
        data = r.json()
        assert data.get("status") == "ok"
        assert "app" in data

    def test_dashboard_requires_auth(self, base_url, anon_client):
        r = anon_client.get(f"{base_url}/api/dashboard/stats")
        assert r.status_code == 401

    def test_auth_me_with_bearer(self, base_url, api_client):
        r = api_client.get(f"{base_url}/api/auth/me")
        assert r.status_code == 200
        u = r.json()
        assert u["email"] == "demo.tester@example.com"
        assert u["user_id"] == "user_testdemo01"

    def test_dashboard_stats_shape(self, base_url, api_client):
        r = api_client.get(f"{base_url}/api/dashboard/stats")
        assert r.status_code == 200
        d = r.json()
        for k in [
            "total_subscribers", "revenue_today", "revenue_month",
            "revenue_year", "overdue_debts", "fuel_consumed_month",
            "generators", "open_faults", "revenue_trend",
        ]:
            assert k in d, f"missing key {k}"
        assert isinstance(d["revenue_trend"], list)
        assert len(d["revenue_trend"]) == 7
        assert isinstance(d["generators"], dict)


# ---------- Seed (idempotent) ----------
class TestSeed:
    def test_seed_creates_demo(self, base_url, api_client):
        r = api_client.post(f"{base_url}/api/dev/seed")
        assert r.status_code == 200
        d = r.json()
        assert d["ok"] is True
        assert d["generators"] >= 3
        assert d["subscribers"] >= 8

    def test_seed_idempotent(self, base_url, api_client):
        r1 = api_client.post(f"{base_url}/api/dev/seed").json()
        r2 = api_client.post(f"{base_url}/api/dev/seed").json()
        assert r1["generators"] == r2["generators"]
        assert r1["subscribers"] == r2["subscribers"]


# ---------- Subscribers CRUD ----------
class TestSubscribers:
    created_id = None

    def test_list_after_seed(self, base_url, api_client):
        r = api_client.get(f"{base_url}/api/subscribers")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        assert len(items) >= 8

    def test_create_subscriber(self, base_url, api_client):
        payload = {
            "full_name": "TEST_مشترك جديد",
            "phone": "07700000001",
            "area": "الكرادة",
            "amperes": 7,
            "status": "active",
        }
        r = api_client.post(f"{base_url}/api/subscribers", json=payload)
        assert r.status_code == 200
        d = r.json()
        assert d["full_name"] == payload["full_name"]
        assert d["amperes"] == 7
        assert d["id"].startswith("sub_")
        TestSubscribers.created_id = d["id"]

        # verify persistence
        g = api_client.get(f"{base_url}/api/subscribers/{d['id']}")
        assert g.status_code == 200
        assert g.json()["phone"] == "07700000001"

    def test_update_subscriber(self, base_url, api_client):
        sid = TestSubscribers.created_id
        assert sid
        r = api_client.put(f"{base_url}/api/subscribers/{sid}", json={
            "full_name": "TEST_مشترك محدث",
            "phone": "07700000002",
            "amperes": 10,
            "status": "active",
        })
        assert r.status_code == 200
        assert r.json()["amperes"] == 10
        g = api_client.get(f"{base_url}/api/subscribers/{sid}").json()
        assert g["full_name"] == "TEST_مشترك محدث"

    def test_search_subscribers(self, base_url, api_client):
        r = api_client.get(f"{base_url}/api/subscribers", params={"search": "TEST_"})
        assert r.status_code == 200
        items = r.json()
        assert any("TEST_" in s["full_name"] for s in items)

    def test_delete_subscriber(self, base_url, api_client):
        sid = TestSubscribers.created_id
        r = api_client.delete(f"{base_url}/api/subscribers/{sid}")
        assert r.status_code == 200
        assert r.json()["deleted"] == 1
        g = api_client.get(f"{base_url}/api/subscribers/{sid}")
        assert g.status_code == 404


# ---------- Generators CRUD ----------
class TestGenerators:
    created_id = None

    def test_list(self, base_url, api_client):
        r = api_client.get(f"{base_url}/api/generators")
        assert r.status_code == 200
        assert len(r.json()) >= 3

    def test_create_update_delete(self, base_url, api_client):
        r = api_client.post(f"{base_url}/api/generators", json={
            "name": "TEST_مولدة اختبار",
            "capacity_kva": 100,
            "area": "test_area",
            "status": "running",
            "price_per_ampere": 12000,
        })
        assert r.status_code == 200
        gid = r.json()["id"]
        TestGenerators.created_id = gid
        assert gid.startswith("gen_")

        u = api_client.put(f"{base_url}/api/generators/{gid}", json={
            "name": "TEST_مولدة اختبار",
            "capacity_kva": 100,
            "status": "stopped",
        })
        assert u.status_code == 200
        assert u.json()["status"] == "stopped"

        d = api_client.delete(f"{base_url}/api/generators/{gid}")
        assert d.status_code == 200
        assert d.json()["deleted"] == 1


# ---------- Invoices ----------
class TestInvoices:
    def test_create_auto_amount(self, base_url, api_client):
        subs = api_client.get(f"{base_url}/api/subscribers").json()
        assert subs
        sub = subs[0]
        r = api_client.post(f"{base_url}/api/invoices", json={
            "subscriber_id": sub["id"],
            "month": "2026-02",
        })
        assert r.status_code == 200
        inv = r.json()
        expected = float(sub["amperes"]) * float(inv["price_per_ampere"])
        assert abs(inv["amount"] - expected) < 0.001
        assert inv["status"] == "unpaid"

    def test_generate_month_idempotent(self, base_url, api_client):
        r1 = api_client.post(f"{base_url}/api/invoices/generate-month",
                             params={"month": "2026-03"})
        assert r1.status_code == 200
        c1 = r1.json()["created"]
        assert c1 >= 1
        r2 = api_client.post(f"{base_url}/api/invoices/generate-month",
                             params={"month": "2026-03"})
        assert r2.status_code == 200
        assert r2.json()["created"] == 0


# ---------- Payments ----------
class TestPayments:
    def test_payment_updates_invoice(self, base_url, api_client):
        # find an unpaid invoice
        invs = api_client.get(f"{base_url}/api/invoices",
                              params={"status": "unpaid"}).json()
        assert invs
        inv = invs[0]
        # partial payment
        half = inv["amount"] / 2
        r = api_client.post(f"{base_url}/api/payments", json={
            "invoice_id": inv["id"],
            "subscriber_id": inv["subscriber_id"],
            "amount": half,
            "method": "cash",
        })
        assert r.status_code == 200
        # check partial
        invs2 = api_client.get(f"{base_url}/api/invoices",
                               params={"status": "partial"}).json()
        assert any(i["id"] == inv["id"] for i in invs2)
        # complete payment
        r2 = api_client.post(f"{base_url}/api/payments", json={
            "invoice_id": inv["id"],
            "subscriber_id": inv["subscriber_id"],
            "amount": inv["amount"] - half,
            "method": "cash",
        })
        assert r2.status_code == 200
        invs3 = api_client.get(f"{base_url}/api/invoices",
                               params={"status": "paid"}).json()
        assert any(i["id"] == inv["id"] for i in invs3)


# ---------- Fuel ----------
class TestFuel:
    def test_fuel_purchase_and_consumption(self, base_url, api_client):
        gens = api_client.get(f"{base_url}/api/generators").json()
        g = gens[0]
        before = float(g["fuel_liters"])

        r = api_client.post(f"{base_url}/api/fuel", json={
            "generator_id": g["id"], "type": "purchase",
            "liters": 50, "price_per_liter": 1000,
        })
        assert r.status_code == 200

        g2 = next(x for x in api_client.get(f"{base_url}/api/generators").json()
                  if x["id"] == g["id"])
        assert float(g2["fuel_liters"]) == before + 50

        r = api_client.post(f"{base_url}/api/fuel", json={
            "generator_id": g["id"], "type": "consumption", "liters": 20,
        })
        assert r.status_code == 200
        g3 = next(x for x in api_client.get(f"{base_url}/api/generators").json()
                  if x["id"] == g["id"])
        assert float(g3["fuel_liters"]) == before + 50 - 20


# ---------- Faults ----------
class TestFaults:
    def test_fault_crud_and_resolved_at(self, base_url, api_client):
        r = api_client.post(f"{base_url}/api/faults", json={
            "title": "TEST_عطل تجريبي", "severity": "medium", "status": "open"
        })
        assert r.status_code == 200
        fid = r.json()["id"]
        assert r.json()["resolved_at"] is None

        u = api_client.put(f"{base_url}/api/faults/{fid}", json={
            "title": "TEST_عطل تجريبي", "severity": "medium", "status": "resolved"
        })
        assert u.status_code == 200
        assert u.json()["resolved_at"] is not None

        d = api_client.delete(f"{base_url}/api/faults/{fid}")
        assert d.status_code == 200


# ---------- Complaints ----------
class TestComplaints:
    def test_complaints(self, base_url, api_client):
        subs = api_client.get(f"{base_url}/api/subscribers").json()
        sub = subs[0]
        r = api_client.post(f"{base_url}/api/complaints", json={
            "subscriber_id": sub["id"],
            "subject": "TEST_شكوى",
            "body": "TEST_تفاصيل",
        })
        assert r.status_code == 200
        assert r.json()["subscriber_name"] == sub["full_name"]
        lst = api_client.get(f"{base_url}/api/complaints").json()
        assert any(c["subject"] == "TEST_شكوى" for c in lst)


# ---------- Excel Import / Export ----------
class TestExcel:
    def test_export_then_import(self, base_url, api_client, session_token):
        # export
        r = requests.get(
            f"{base_url}/api/subscribers/export/excel",
            headers={"Authorization": f"Bearer {session_token}"},
        )
        assert r.status_code == 200
        ctype = r.headers.get("content-type", "")
        assert "spreadsheetml" in ctype
        assert len(r.content) > 100
        # import same file back
        files = {"file": ("subs.xlsx", io.BytesIO(r.content),
                          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
        r2 = requests.post(
            f"{base_url}/api/subscribers/import/excel",
            files=files,
            headers={"Authorization": f"Bearer {session_token}"},
        )
        assert r2.status_code == 200
        d = r2.json()
        assert "created" in d
        assert d["created"] >= 0


# ---------- AI Streaming ----------
class TestAI:
    def test_ai_chat_streams(self, base_url, session_token):
        r = requests.post(
            f"{base_url}/api/ai/chat",
            json={"message": "اهلاً، اعطني تحية قصيرة فقط بكلمة واحدة"},
            headers={
                "Authorization": f"Bearer {session_token}",
                "Content-Type": "application/json",
            },
            stream=True, timeout=60,
        )
        assert r.status_code == 200
        ctype = r.headers.get("content-type", "")
        assert "text/event-stream" in ctype, f"bad content-type: {ctype}"
        saw_delta = False
        saw_done = False
        error_seen = None
        for raw in r.iter_lines(decode_unicode=True):
            if not raw:
                continue
            if not raw.startswith("data:"):
                continue
            payload = raw[5:].strip()
            try:
                evt = json.loads(payload)
            except Exception:
                continue
            if "error" in evt:
                error_seen = evt["error"]
            if "delta" in evt:
                saw_delta = True
            if evt.get("done"):
                saw_done = True
                break
        assert error_seen is None, f"AI returned error: {error_seen}"
        assert saw_delta, "no delta chunk received from streaming"
        assert saw_done, "did not receive done event"
