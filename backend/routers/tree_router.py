from fastapi import APIRouter, Header, HTTPException, Query
from pydantic import BaseModel, Field
from typing import List, Optional
from ..services.c_tree_service import SessionManager

router = APIRouter(prefix="/api", tags=["Hybrid B+ Tree Operations"])

class InsertRequest(BaseModel):
    key: int = Field(..., description="Integer key to insert")

class BulkInsertRequest(BaseModel):
    keys: List[int] = Field(..., description="List of integer keys to insert")

class SearchRequest(BaseModel):
    key: int = Field(..., description="Key to search")

class RangeRequest(BaseModel):
    low: int = Field(..., description="Lower bound")
    high: int = Field(..., description="Upper bound")

def resolve_session(session_id: Optional[str] = Header(None, alias="X-Session-ID")):
    return session_id or "default"

@router.post("/tree/reset")
def reset_tree(session_id: str = Header("default", alias="X-Session-ID")):
    session = SessionManager.reset_session(session_id)
    return {"success": True, "message": "Hybrid B+ Tree reset successfully.", "session_id": session_id}

@router.post("/insert")
def insert_key(req: InsertRequest, session_id: str = Header("default", alias="X-Session-ID")):
    session = SessionManager.get_session(session_id)
    res = session.insert(req.key)
    return res

@router.post("/insert/bulk")
def insert_bulk_keys(req: BulkInsertRequest, session_id: str = Header("default", alias="X-Session-ID")):
    if len(req.keys) > 50000:
        raise HTTPException(status_code=400, detail="Maximum 50,000 keys allowed per bulk request.")
    session = SessionManager.get_session(session_id)
    res = session.insert_bulk(req.keys)
    return res

@router.post("/search")
def search_key(req: SearchRequest, session_id: str = Header("default", alias="X-Session-ID")):
    session = SessionManager.get_session(session_id)
    res = session.search(req.key)
    return res

@router.post("/range")
def range_query(req: RangeRequest, session_id: str = Header("default", alias="X-Session-ID")):
    if req.low > req.high:
        raise HTTPException(status_code=400, detail="Lower bound cannot exceed upper bound.")
    session = SessionManager.get_session(session_id)
    res = session.range_query(req.low, req.high)
    return res

@router.post("/buffer/flush")
def flush_buffer(session_id: str = Header("default", alias="X-Session-ID")):
    session = SessionManager.get_session(session_id)
    res = session.flush()
    return res

@router.get("/tree")
def get_tree(session_id: str = Header("default", alias="X-Session-ID")):
    session = SessionManager.get_session(session_id)
    return session.get_tree_state()

@router.get("/buffer")
def get_buffer(session_id: str = Header("default", alias="X-Session-ID")):
    session = SessionManager.get_session(session_id)
    state = session.get_tree_state()
    return {
        "buffer_capacity": state.get("buffer_capacity", 4),
        "buffer_count": state.get("buffer_count", 0),
        "buffer": state.get("buffer", [])
    }

@router.get("/stats")
def get_stats(session_id: str = Header("default", alias="X-Session-ID")):
    session = SessionManager.get_session(session_id)
    state = session.get_tree_state()
    return {
        "root_id": state.get("root_id", 0),
        "height": state.get("height", 0),
        "leaf_count": state.get("leaf_count", 0),
        "internal_count": state.get("internal_count", 0),
        "total_keys": state.get("total_keys", 0),
        "buffer_capacity": state.get("buffer_capacity", 4),
        "buffer_count": state.get("buffer_count", 0),
        "stats": state.get("stats", {})
    }
