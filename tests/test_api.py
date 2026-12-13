import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient
from backend.main import app

def run_api_tests():
    client = TestClient(app)

    print("--- 1. Health check ---")
    r = client.get("/api/health")
    print(r.status_code, r.json())
    assert r.status_code == 200

    print("--- 2. Reset tree ---")
    r = client.post("/api/tree/reset")
    print(r.status_code, r.json())
    assert r.status_code == 200

    print("--- 3. Insert stream [10, 20, 5, 40] ---")
    for k in [10, 20, 5, 40]:
        r = client.post("/api/insert", json={"key": k})
        data = r.json()
        print(f"Key {k} -> flushed: {data['flushed']}, msg: {data['message']}")

    print("--- 4. Search 20 and 99 ---")
    r20 = client.post("/api/search", json={"key": 20})
    print("Search 20:", r20.json())
    assert r20.json()["found"] is True

    r99 = client.post("/api/search", json={"key": 99})
    print("Search 99:", r99.json())
    assert r99.json()["found"] is False

    print("--- 5. Range query [5, 30] ---")
    rr = client.post("/api/range", json={"low": 5, "high": 30})
    print("Range 5-30:", rr.json())
    assert 20 in rr.json()["keys"]

    print("--- 6. Get tree structure ---")
    rt = client.get("/api/tree")
    td = rt.json()
    print(f"Tree root: {td.get('root_id')}, height: {td.get('height')}, total_keys: {td.get('total_keys')}")
    assert td.get("total_keys") == 4

    print("--- 7. Benchmark run (100 keys) ---")
    rb = client.post("/api/benchmark", json={
        "key_count": 100,
        "workload_type": "sequential",
        "trials": 1,
        "save_run": True
    })
    print("Benchmark status:", rb.status_code)
    print("Speedup factor:", rb.json().get("speedup_factor"))

    print("--- 8. Run 15 Automated Test Cases ---")
    rtest = client.get("/api/tests")
    tdata = rtest.json()
    print(f"Tests suite: {tdata['suite_name']}")
    print(f"Total: {tdata['total']}, Passed: {tdata['passed']}, Failed: {tdata['failed']}, Pass Rate: {tdata['pass_rate_pct']}%")
    for t in tdata["tests"]:
        print(f"  [{t['status']}] Test {t['id']}: {t['name']} ({t['duration_us']} us)")
    assert tdata["failed"] == 0

    print("\nALL API TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    run_api_tests()
