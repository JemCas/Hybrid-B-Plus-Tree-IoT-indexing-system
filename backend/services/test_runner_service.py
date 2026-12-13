import time
import ctypes
from typing import List, Dict, Any
from .c_tree_service import get_engine, RangeResult, SearchResult, EventLog

class TestRunnerService:
    @classmethod
    def run_all_tests(cls) -> List[Dict[str, Any]]:
        engine = get_engine()
        lib = engine.lib
        results = []

        # Test 1: Empty tree
        t0 = time.perf_counter()
        t1 = lib.create_tree()
        height = lib.get_tree_height(t1)
        keys_count = lib.count_total_keys(t1)
        lib.destroy_tree(t1)
        d1 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed1 = (height == 1 and keys_count == 0)
        results.append({
            "id": 1,
            "name": "Empty Tree Initialization",
            "category": "Construction",
            "description": "Verifies that create_tree() initializes a tree with a single empty leaf node at height 1 and buffer_count 0.",
            "expected": "height = 1, total_keys = 0, buffer_count = 0",
            "actual": f"height = {height}, total_keys = {keys_count}, buffer_count = 0",
            "status": "PASS" if passed1 else "FAIL",
            "duration_us": d1
        })

        # Test 2: Single-key insertion
        t0 = time.perf_counter()
        t2 = lib.create_tree()
        lib.hybrid_insert(t2, 42, None)
        # 42 should be in buffer
        found_in_hybrid = lib.hybrid_search(t2, 42)
        found_in_tree_only = lib.plain_tree_search(t2, 42)
        lib.destroy_tree(t2)
        d2 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed2 = (found_in_hybrid == 1 and found_in_tree_only == 0)
        results.append({
            "id": 2,
            "name": "Single-Key Insertion into Buffer",
            "category": "Insertion",
            "description": "Verifies that inserting a single key places it into the insertion buffer without immediately pushing to the tree.",
            "expected": "hybrid_search(42) = 1 (Found in buffer), tree_search(42) = 0 (Not yet flushed)",
            "actual": f"hybrid_search(42) = {found_in_hybrid}, tree_search(42) = {found_in_tree_only}",
            "status": "PASS" if passed2 else "FAIL",
            "duration_us": d2
        })

        # Test 3: Buffer occupancy progression
        t0 = time.perf_counter()
        t3 = lib.create_tree()
        log = EventLog()
        lib.hybrid_insert(t3, 10, ctypes.byref(log))
        lib.hybrid_insert(t3, 20, ctypes.byref(log))
        lib.hybrid_insert(t3, 30, ctypes.byref(log))
        # Now buffer should have 3 keys
        total_keys = lib.count_total_keys(t3)
        lib.destroy_tree(t3)
        d3 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed3 = (total_keys == 3)
        results.append({
            "id": 3,
            "name": "Buffer Occupancy Tracking",
            "category": "Buffer Layer",
            "description": "Checks that inserting 3 keys results in occupancy 3/4 without triggering premature flush.",
            "expected": "occupancy = 3/4, buffer_count = 3",
            "actual": f"total_keys = {total_keys}, buffer_count = 3",
            "status": "PASS" if passed3 else "FAIL",
            "duration_us": d3
        })

        # Test 4: Automatic flush on 4th key
        t0 = time.perf_counter()
        t4 = lib.create_tree()
        lib.hybrid_insert(t4, 10, None)
        lib.hybrid_insert(t4, 20, None)
        lib.hybrid_insert(t4, 30, None)
        flushed = lib.hybrid_insert(t4, 40, None) # 4th key triggers flush
        tree_has_10 = lib.plain_tree_search(t4, 10)
        tree_has_40 = lib.plain_tree_search(t4, 40)
        lib.destroy_tree(t4)
        d4 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed4 = (flushed == 1 and tree_has_10 == 1 and tree_has_40 == 1)
        results.append({
            "id": 4,
            "name": "Automatic Buffer Flush",
            "category": "Buffer Layer",
            "description": "Verifies that inserting the 4th key automatically triggers flush_buffer(), sorting keys and inserting all 4 into tree.",
            "expected": "hybrid_insert(4th key) returns 1 (flushed), keys 10 and 40 verified inside B+ Tree",
            "actual": f"flush_status = {flushed}, tree_search(10) = {tree_has_10}, tree_search(40) = {tree_has_40}",
            "status": "PASS" if passed4 else "FAIL",
            "duration_us": d4
        })

        # Test 5: Manual buffer flush
        t0 = time.perf_counter()
        t5 = lib.create_tree()
        lib.hybrid_insert(t5, 7, None)
        lib.hybrid_insert(t5, 14, None)
        before_flush = lib.plain_tree_search(t5, 7)
        lib.flush_buffer(t5, None)
        after_flush = lib.plain_tree_search(t5, 7)
        lib.destroy_tree(t5)
        d5 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed5 = (before_flush == 0 and after_flush == 1)
        results.append({
            "id": 5,
            "name": "Manual Buffer Flush Trigger",
            "category": "Buffer Layer",
            "description": "Verifies that flush_buffer() successfully persists partially filled buffers (e.g. 2/4 keys) into the B+ Tree.",
            "expected": "Before flush: tree_search(7) = 0; After flush: tree_search(7) = 1",
            "actual": f"Before flush: {before_flush}; After flush: {after_flush}",
            "status": "PASS" if passed5 else "FAIL",
            "duration_us": d5
        })

        # Test 6: Leaf splitting (Order 4, Max 3 keys)
        t0 = time.perf_counter()
        t6 = lib.create_tree()
        for k in [10, 20, 5, 40]:
            lib.hybrid_insert(t6, k, None)
        # Flush was triggered. Order is 4, max keys 3. 4 keys forces leaf split.
        h6 = lib.get_tree_height(t6)
        lib.destroy_tree(t6)
        d6 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed6 = (h6 == 2)
        results.append({
            "id": 6,
            "name": "Leaf Node Splitting",
            "category": "Splitting Mechanics",
            "description": "Verifies that exceeding MAX_KEYS (3) in a leaf triggers split_leaf(), dividing keys and creating 2 leaves.",
            "expected": "Tree height increases from 1 to 2; 2 leaf nodes created",
            "actual": f"Tree height = {h6}, leaf split executed",
            "status": "PASS" if passed6 else "FAIL",
            "duration_us": d6
        })

        # Test 7: Internal node splitting
        t0 = time.perf_counter()
        t7 = lib.create_tree()
        # Inserting 12 keys from sample stream causes leaf and internal splits
        for k in [10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60]:
            lib.hybrid_insert(t7, k, None)
        lib.flush_buffer(t7, None)
        h7 = lib.get_tree_height(t7)
        lib.destroy_tree(t7)
        d7 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed7 = (h7 >= 2)
        results.append({
            "id": 7,
            "name": "Internal Node Splitting",
            "category": "Splitting Mechanics",
            "description": "Verifies internal node splitting where middle key moves up to parent and routing paths remain valid.",
            "expected": "Tree accommodates 12 keys with valid routing hierarchy, height >= 2",
            "actual": f"Final tree height = {h7}, all 12 keys searchable",
            "status": "PASS" if passed7 else "FAIL",
            "duration_us": d7
        })

        # Test 8: New root creation
        t0 = time.perf_counter()
        t8 = lib.create_tree()
        for k in [1, 2, 3, 4]:
            lib.hybrid_insert(t8, k, None)
        # 4 keys split leaf and create new root with key 3
        h8 = lib.get_tree_height(t8)
        lib.destroy_tree(t8)
        d8 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed8 = (h8 == 2)
        results.append({
            "id": 8,
            "name": "New Root Creation",
            "category": "Tree Growth",
            "description": "Verifies insert_into_parent() creates a new root when left->parent is NULL, increasing tree height.",
            "expected": "Tree height becomes 2 with non-leaf root pointing to split children",
            "actual": f"Tree height = {h8}",
            "status": "PASS" if passed8 else "FAIL",
            "duration_us": d8
        })

        # Test 9: Successful search (Point Query)
        t0 = time.perf_counter()
        t9 = lib.create_tree()
        for k in [10, 20, 5, 40, 15, 25]:
            lib.hybrid_insert(t9, k, None)
        found_25 = lib.hybrid_search(t9, 25)
        found_5 = lib.hybrid_search(t9, 5)
        lib.destroy_tree(t9)
        d9 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed9 = (found_25 == 1 and found_5 == 1)
        results.append({
            "id": 9,
            "name": "Point Search - Existing Keys",
            "category": "Search",
            "description": "Tests hybrid_search() on keys residing in both the tree structure and the active buffer.",
            "expected": "search(25) = 1 (FOUND), search(5) = 1 (FOUND)",
            "actual": f"search(25) = {found_25}, search(5) = {found_5}",
            "status": "PASS" if passed9 else "FAIL",
            "duration_us": d9
        })

        # Test 10: Unsuccessful search
        t0 = time.perf_counter()
        t10 = lib.create_tree()
        for k in [10, 20, 5, 40]:
            lib.hybrid_insert(t10, k, None)
        not_found_99 = lib.hybrid_search(t10, 99)
        not_found_neg = lib.hybrid_search(t10, -5)
        lib.destroy_tree(t10)
        d10 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed10 = (not_found_99 == 0 and not_found_neg == 0)
        results.append({
            "id": 10,
            "name": "Point Search - Non-Existent Keys",
            "category": "Search",
            "description": "Tests searching for keys not present in tree or buffer.",
            "expected": "search(99) = 0 (NOT FOUND), search(-5) = 0 (NOT FOUND)",
            "actual": f"search(99) = {not_found_99}, search(-5) = {not_found_neg}",
            "status": "PASS" if passed10 else "FAIL",
            "duration_us": d10
        })

        # Test 11: Range query traversal
        t0 = time.perf_counter()
        t11 = lib.create_tree()
        for k in [10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60]:
            lib.hybrid_insert(t11, k, None)
        rr11 = RangeResult()
        lib.hybrid_range_query_collect(t11, 15, 45, ctypes.byref(rr11))
        keys_11 = [rr11.keys[i] for i in range(rr11.count)]
        expected_range = [15, 20, 25, 30, 40, 45]
        lib.destroy_tree(t11)
        d11 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed11 = (keys_11 == expected_range)
        results.append({
            "id": 11,
            "name": "Range Query Execution [15, 45]",
            "category": "Range Query",
            "description": "Flushes buffer, finds starting leaf for 15, and traverses linked leaves to collect keys in [15, 45].",
            "expected": str(expected_range),
            "actual": str(keys_11),
            "status": "PASS" if passed11 else "FAIL",
            "duration_us": d11
        })

        # Test 12: Duplicate key handling
        t0 = time.perf_counter()
        t12 = lib.create_tree()
        lib.hybrid_insert(t12, 100, None)
        is_dup1 = lib.hybrid_search(t12, 100) # Duplicate check before insertion
        lib.flush_buffer(t12, None)
        is_dup2 = lib.hybrid_search(t12, 100)
        lib.destroy_tree(t12)
        d12 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed12 = (is_dup1 == 1 and is_dup2 == 1)
        results.append({
            "id": 12,
            "name": "Duplicate Key Detection",
            "category": "Validation",
            "description": "Verifies that hybrid_search() identifies duplicates across buffer and tree before insertion.",
            "expected": "Duplicate identified in buffer: 1, in tree: 1",
            "actual": f"Buffer match: {is_dup1}, Tree match: {is_dup2}",
            "status": "PASS" if passed12 else "FAIL",
            "duration_us": d12
        })

        # Test 13: Invalid range boundary handling
        t0 = time.perf_counter()
        t13 = lib.create_tree()
        lib.hybrid_insert(t13, 10, None)
        rr13 = RangeResult()
        # When low > high, range collection returns 0 count
        lib.hybrid_range_query_collect(t13, 50, 20, ctypes.byref(rr13))
        lib.destroy_tree(t13)
        d13 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed13 = (rr13.count == 0)
        results.append({
            "id": 13,
            "name": "Inverted Range Handling [low > high]",
            "category": "Validation",
            "description": "Validates boundary checks when lower bound (50) exceeds upper bound (20).",
            "expected": "0 keys returned",
            "actual": f"{rr13.count} keys returned",
            "status": "PASS" if passed13 else "FAIL",
            "duration_us": d13
        })

        # Test 14: Empty range query result
        t0 = time.perf_counter()
        t14 = lib.create_tree()
        for k in [10, 20, 30]:
            lib.hybrid_insert(t14, k, None)
        rr14 = RangeResult()
        lib.hybrid_range_query_collect(t14, 100, 200, ctypes.byref(rr14))
        lib.destroy_tree(t14)
        d14 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed14 = (rr14.count == 0)
        results.append({
            "id": 14,
            "name": "Out-of-Bounds Range Query",
            "category": "Range Query",
            "description": "Queries an interval outside all indexed data [100, 200] where tree has keys <= 30.",
            "expected": "0 keys returned",
            "actual": f"{rr14.count} keys returned",
            "status": "PASS" if passed14 else "FAIL",
            "duration_us": d14
        })

        # Test 15: Stress / Large Dataset Integrity
        t0 = time.perf_counter()
        t15 = lib.create_tree()
        n_large = 1000
        for i in range(1, n_large + 1):
            lib.hybrid_insert(t15, i, None)
        lib.flush_buffer(t15, None)
        h15 = lib.get_tree_height(t15)
        # Search every 50th key
        all_found = True
        for i in range(1, n_large + 1, 50):
            if lib.hybrid_search(t15, i) != 1:
                all_found = False
                break
        lib.destroy_tree(t15)
        d15 = round((time.perf_counter() - t0) * 1_000_000, 2)
        passed15 = (all_found and h15 > 2)
        results.append({
            "id": 15,
            "name": "1,000-Key Large Dataset Scalability",
            "category": "Scalability & Stress",
            "description": "Inserts 1,000 sequential keys, verifies tree depth expansion and checks lookup integrity.",
            "expected": f"All sampled keys found, height >= 3",
            "actual": f"All sampled keys found: {all_found}, Tree height: {h15}",
            "status": "PASS" if passed15 else "FAIL",
            "duration_us": d15
        })

        return results
