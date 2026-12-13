import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.routers.tree_router import (
    reset_tree, insert_key, search_key, range_query, flush_buffer, get_tree, get_buffer, get_stats,
    InsertRequest, SearchRequest, RangeRequest
)
from backend.services.test_runner_service import TestRunnerService
from backend.services.benchmark_service import BenchmarkService
from backend.services.dataset_service import DatasetService

def test_full_pipeline():
    print("--- 1. Reset Tree ---")
    res = reset_tree("test_session")
    print("Reset response:", res)
    assert res["success"] is True

    print("\n--- 2. Insert Keys [10, 20, 5, 40] ---")
    for k in [10, 20, 5, 40]:
        res = insert_key(InsertRequest(key=k), session_id="test_session")
        print(f"Key {k} -> flushed: {res['flushed']}, msg: {res['message']}")
        for ev in res["events"]:
            print(f"    Event {ev['event_type']}: {ev['description']}")

    # After 40, buffer was automatically flushed
    buf = get_buffer("test_session")
    print("\nBuffer state:", buf)
    assert buf["buffer_count"] == 0

    print("\n--- 3. Duplicate Key Detection ---")
    dup_res = insert_key(InsertRequest(key=20), session_id="test_session")
    print("Duplicate insert response:", dup_res)
    assert dup_res["duplicate"] is True

    print("\n--- 4. Search Keys 20 and 99 ---")
    s20 = search_key(SearchRequest(key=20), session_id="test_session")
    print("Search 20:", s20)
    assert s20["found"] is True

    s99 = search_key(SearchRequest(key=99), session_id="test_session")
    print("Search 99:", s99)
    assert s99["found"] is False

    print("\n--- 5. Range Query [5, 40] ---")
    rq = range_query(RangeRequest(low=5, high=40), session_id="test_session")
    print("Range 5-40:", rq)
    assert rq["keys"] == [5, 10, 20, 40]

    print("\n--- 6. Get Tree Hierarchy JSON ---")
    tree_data = get_tree("test_session")
    print(f"Root ID: {tree_data['root_id']}, Height: {tree_data['height']}, Total keys: {tree_data['total_keys']}")
    for n in tree_data["nodes"]:
        print(f"  Node {n['id']} (Leaf: {n['is_leaf']}, Level: {n['level']}): keys={n['keys']}, parent={n['parent_id']}, next={n['next_id']}")
    assert tree_data["height"] == 2

    print("\n--- 7. Benchmark 100 Keys ---")
    bm = BenchmarkService.run_benchmark(key_count=100, workload_type="randomized", trials=1)
    print(f"Benchmark results (100 keys):")
    print(f"  Conventional B+ Tree total insert: {bm['conventional_bplus']['total_insert_time_ms']} ms")
    print(f"  Hybrid B+ Tree total insert: {bm['hybrid_bplus']['total_insert_time_ms']} ms")
    print(f"  Speedup factor: {bm['speedup_factor']}x")

    print("\n--- 8. Run 15 Automated Test Cases ---")
    test_results = TestRunnerService.run_all_tests()
    passed = sum(1 for t in test_results if t["status"] == "PASS")
    failed = len(test_results) - passed
    print(f"Total: {len(test_results)}, Passed: {passed}, Failed: {failed}")
    for t in test_results:
        print(f"  [{t['status']}] Test {t['id']}: {t['name']} ({t['duration_us']} us)")
    assert failed == 0

    print("\n--- 9. Dataset Generation ---")
    iot_keys = DatasetService.generate_iot_timestamps(10)
    print("Generated 10 IoT timestamps:", iot_keys)
    assert len(iot_keys) == 10

    print("\nALL BACKEND SERVICES AND C ENGINE INTEGRATION FULLY VERIFIED!")

if __name__ == "__main__":
    test_full_pipeline()
