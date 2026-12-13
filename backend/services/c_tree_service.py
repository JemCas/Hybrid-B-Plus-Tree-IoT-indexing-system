import os
import ctypes
import json
import threading
import time
from typing import Dict, List, Optional, Any

# Define ctypes structures matching hybrid_bplus_tree.h

class TreeStats(ctypes.Structure):
    _fields_ = [
        ("leaf_splits", ctypes.c_ulonglong),
        ("internal_splits", ctypes.c_ulonglong),
        ("buffer_flushes", ctypes.c_ulonglong),
        ("total_insert_ops", ctypes.c_ulonglong),
        ("total_search_ops", ctypes.c_ulonglong),
        ("total_range_ops", ctypes.c_ulonglong),
    ]

class SearchResult(ctypes.Structure):
    _fields_ = [
        ("found", ctypes.c_int),
        ("in_buffer", ctypes.c_int),
        ("visited_count", ctypes.c_int),
        ("visited_node_ids", ctypes.c_int * 64),
        ("visited_keys_inspected", ctypes.c_int),
        ("comparisons", ctypes.c_int),
        ("target_leaf_id", ctypes.c_int),
    ]

class StepEvent(ctypes.Structure):
    _fields_ = [
        ("event_type", ctypes.c_int),
        ("description", ctypes.c_char * 256),
        ("key", ctypes.c_int),
        ("node_id", ctypes.c_int),
    ]

class EventLog(ctypes.Structure):
    _fields_ = [
        ("count", ctypes.c_int),
        ("events", StepEvent * 64),
    ]

class RangeResult(ctypes.Structure):
    _fields_ = [
        ("count", ctypes.c_int),
        ("keys", ctypes.c_int * 2048),
        ("visited_leaves_count", ctypes.c_int),
        ("visited_leaf_ids", ctypes.c_int * 256),
    ]

class CTreeEngine:
    _instance = None
    _lib = None

    def __init__(self):
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        dll_path = os.path.join(base_dir, "c_engine", "hybrid_bplus_tree.dll")
        if not os.path.exists(dll_path):
            raise FileNotFoundError(f"C DLL not found at: {dll_path}. Run gcc build first.")

        self._lib = ctypes.CDLL(dll_path)
        self._setup_signatures()

    def _setup_signatures(self):
        lib = self._lib
        lib.create_tree.restype = ctypes.c_void_p
        lib.create_tree.argtypes = []

        lib.destroy_tree.restype = None
        lib.destroy_tree.argtypes = [ctypes.c_void_p]

        lib.hybrid_insert.restype = ctypes.c_int
        lib.hybrid_insert.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.POINTER(EventLog)]

        lib.direct_tree_insert.restype = None
        lib.direct_tree_insert.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.POINTER(EventLog)]

        lib.flush_buffer.restype = None
        lib.flush_buffer.argtypes = [ctypes.c_void_p, ctypes.POINTER(EventLog)]

        lib.hybrid_search.restype = ctypes.c_int
        lib.hybrid_search.argtypes = [ctypes.c_void_p, ctypes.c_int]

        lib.plain_tree_search.restype = ctypes.c_int
        lib.plain_tree_search.argtypes = [ctypes.c_void_p, ctypes.c_int]

        lib.detailed_search.restype = SearchResult
        lib.detailed_search.argtypes = [ctypes.c_void_p, ctypes.c_int]

        lib.hybrid_range_query_collect.restype = None
        lib.hybrid_range_query_collect.argtypes = [
            ctypes.c_void_p,
            ctypes.c_int,
            ctypes.c_int,
            ctypes.POINTER(RangeResult),
        ]

        lib.export_tree_json.restype = ctypes.c_void_p
        lib.export_tree_json.argtypes = [ctypes.c_void_p]

        lib.free_json_string.restype = None
        lib.free_json_string.argtypes = [ctypes.c_void_p]

        lib.get_tree_height.restype = ctypes.c_int
        lib.get_tree_height.argtypes = [ctypes.c_void_p]

        lib.count_total_keys.restype = ctypes.c_int
        lib.count_total_keys.argtypes = [ctypes.c_void_p]

    @property
    def lib(self):
        return self._lib


# Global engine singleton
_engine: Optional[CTreeEngine] = None

def get_engine() -> CTreeEngine:
    global _engine
    if _engine is None:
        _engine = CTreeEngine()
    return _engine


class TreeSession:
    """Manages an isolated Hybrid B+ Tree in C memory for a specific session"""
    def __init__(self, session_id: str):
        self.session_id = session_id
        self.engine = get_engine()
        self.tree_ptr = self.engine.lib.create_tree()
        self.lock = threading.Lock()
        self.last_accessed = time.time()
        self.history: List[dict] = []

    def reset(self):
        with self.lock:
            if self.tree_ptr:
                self.engine.lib.destroy_tree(self.tree_ptr)
            self.tree_ptr = self.engine.lib.create_tree()
            self.last_accessed = time.time()
            self.history.clear()

    def insert(self, key: int) -> dict:
        with self.lock:
            self.last_accessed = time.time()
            # 1. Check duplicate first matching CLI behavior
            exists = self.engine.lib.hybrid_search(self.tree_ptr, key)
            if exists:
                return {
                    "success": False,
                    "message": f"Key {key} already exists in tree or buffer; duplicate ignored.",
                    "duplicate": True,
                    "key": key,
                    "flushed": False,
                    "events": []
                }

            log = EventLog()
            log.count = 0
            flushed = self.engine.lib.hybrid_insert(self.tree_ptr, key, ctypes.byref(log))

            events_list = []
            for i in range(log.count):
                ev = log.events[i]
                events_list.append({
                    "event_type": ev.event_type,
                    "description": ev.description.decode('utf-8', errors='ignore'),
                    "key": ev.key,
                    "node_id": ev.node_id
                })

            action_desc = "Buffer filled & flushed into B+ Tree" if flushed else "Key appended to buffer"
            self.history.append({
                "op": "insert",
                "key": key,
                "flushed": bool(flushed),
                "timestamp": time.time()
            })

            return {
                "success": True,
                "message": f"Key {key} accepted. {action_desc}.",
                "duplicate": False,
                "key": key,
                "flushed": bool(flushed),
                "events": events_list
            }

    def insert_bulk(self, keys: List[int]) -> dict:
        with self.lock:
            self.last_accessed = time.time()
            results = []
            accepted = 0
            duplicates = 0
            all_events = []

            for k in keys:
                exists = self.engine.lib.hybrid_search(self.tree_ptr, k)
                if exists:
                    duplicates += 1
                    results.append({"key": k, "status": "duplicate"})
                    continue

                log = EventLog()
                log.count = 0
                flushed = self.engine.lib.hybrid_insert(self.tree_ptr, k, ctypes.byref(log))
                accepted += 1
                for i in range(log.count):
                    ev = log.events[i]
                    all_events.append({
                        "event_type": ev.event_type,
                        "description": ev.description.decode('utf-8', errors='ignore'),
                        "key": ev.key,
                        "node_id": ev.node_id
                    })
                results.append({"key": k, "status": "inserted", "flushed": bool(flushed)})

            return {
                "total_requested": len(keys),
                "accepted": accepted,
                "duplicates": duplicates,
                "results": results,
                "events": all_events
            }

    def flush(self) -> dict:
        with self.lock:
            self.last_accessed = time.time()
            log = EventLog()
            log.count = 0
            self.engine.lib.flush_buffer(self.tree_ptr, ctypes.byref(log))

            events_list = []
            for i in range(log.count):
                ev = log.events[i]
                events_list.append({
                    "event_type": ev.event_type,
                    "description": ev.description.decode('utf-8', errors='ignore'),
                    "key": ev.key,
                    "node_id": ev.node_id
                })

            return {
                "success": True,
                "message": "Pending buffer keys successfully flushed and merged into B+ Tree.",
                "events": events_list
            }

    def search(self, key: int) -> dict:
        with self.lock:
            self.last_accessed = time.time()
            t0 = time.perf_counter()
            res: SearchResult = self.engine.lib.detailed_search(self.tree_ptr, key)
            latency_us = (time.perf_counter() - t0) * 1_000_000

            visited_ids = [res.visited_node_ids[i] for i in range(res.visited_count)]

            return {
                "key": key,
                "found": bool(res.found),
                "in_buffer": bool(res.in_buffer),
                "visited_count": res.visited_count,
                "visited_node_ids": visited_ids,
                "visited_keys_inspected": res.visited_keys_inspected,
                "comparisons": res.comparisons,
                "target_leaf_id": res.target_leaf_id if res.target_leaf_id > 0 else None,
                "latency_us": round(latency_us, 2),
                "complexity_formula": "O(B + log n) => O(log n) for fixed B=4"
            }

    def range_query(self, low: int, high: int) -> dict:
        with self.lock:
            self.last_accessed = time.time()
            t0 = time.perf_counter()
            rr = RangeResult()
            self.engine.lib.hybrid_range_query_collect(self.tree_ptr, low, high, ctypes.byref(rr))
            latency_us = (time.perf_counter() - t0) * 1_000_000

            keys_found = [rr.keys[i] for i in range(rr.count)]
            visited_leaves = [rr.visited_leaf_ids[i] for i in range(rr.visited_leaves_count)]

            return {
                "low": low,
                "high": high,
                "count": rr.count,
                "keys": keys_found,
                "visited_leaves_count": rr.visited_leaves_count,
                "visited_leaf_ids": visited_leaves,
                "latency_us": round(latency_us, 2),
                "complexity_formula": "O(B log B + B log n + log n + k) => O(log n + k)"
            }

    def get_tree_state(self) -> dict:
        with self.lock:
            self.last_accessed = time.time()
            ptr = self.engine.lib.export_tree_json(self.tree_ptr)
            if not ptr:
                return {}
            try:
                raw_bytes = ctypes.string_at(ptr)
                data = json.loads(raw_bytes.decode('utf-8'))
                return data
            finally:
                self.engine.lib.free_json_string(ptr)

    def close(self):
        with self.lock:
            if self.tree_ptr:
                self.engine.lib.destroy_tree(self.tree_ptr)
                self.tree_ptr = None


class SessionManager:
    _sessions: Dict[str, TreeSession] = {}
    _lock = threading.Lock()

    @classmethod
    def get_session(cls, session_id: str = "default") -> TreeSession:
        with cls._lock:
            if session_id not in cls._sessions:
                cls._sessions[session_id] = TreeSession(session_id)
            return cls._sessions[session_id]

    @classmethod
    def reset_session(cls, session_id: str = "default") -> TreeSession:
        with cls._lock:
            if session_id in cls._sessions:
                cls._sessions[session_id].reset()
            else:
                cls._sessions[session_id] = TreeSession(session_id)
            return cls._sessions[session_id]

    @classmethod
    def cleanup_old_sessions(cls, max_idle_seconds: int = 3600):
        now = time.time()
        with cls._lock:
            expired = [sid for sid, s in cls._sessions.items() if sid != "default" and (now - s.last_accessed) > max_idle_seconds]
            for sid in expired:
                cls._sessions[sid].close()
                del cls._sessions[sid]
