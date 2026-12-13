import json
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from sqlalchemy.orm import Session
from ..database.connection import get_db
from ..database.models import ExperimentRun
from ..services.benchmark_service import BenchmarkService

router = APIRouter(prefix="/api/benchmark", tags=["Benchmarking"])

class BenchmarkRequest(BaseModel):
    key_count: int = Field(1000, description="100 | 1000 | 10000 | 50000")
    workload_type: str = Field("randomized", description="sequential | randomized | burst | search_heavy | range_heavy")
    trials: int = Field(1, ge=1, le=5)
    save_run: bool = Field(True, description="Whether to record this run in experiment history SQLite DB")
    experiment_name: Optional[str] = "Benchmark Experiment"
    notes: Optional[str] = None

@router.post("")
def run_benchmark(req: BenchmarkRequest, db: Session = Depends(get_db)):
    if req.key_count not in (100, 1000, 10000, 50000) and req.key_count > 50000:
        raise HTTPException(status_code=400, detail="Allowed benchmark counts: 100, 1000, 10000, 50000")

    result = BenchmarkService.run_benchmark(
        key_count=req.key_count,
        workload_type=req.workload_type,
        trials=req.trials
    )

    if req.save_run:
        run_record = ExperimentRun(
            name=req.experiment_name or f"Benchmark {req.key_count} keys ({req.workload_type})",
            dataset_name=f"{req.workload_type.title()} Workload",
            workload_type=req.workload_type,
            key_count=req.key_count,
            direct_bplus_metrics_json=json.dumps(result["conventional_bplus"]),
            hybrid_bplus_metrics_json=json.dumps(result["hybrid_bplus"]),
            notes=req.notes
        )
        db.add(run_record)
        db.commit()
        db.refresh(run_record)
        result["saved_run_id"] = run_record.id

    return result

@router.get("/history")
def get_benchmark_history(db: Session = Depends(get_db)):
    runs = db.query(ExperimentRun).order_by(ExperimentRun.created_at.desc()).limit(20).all()
    results = []
    for r in runs:
        results.append({
            "id": r.id,
            "name": r.name,
            "dataset_name": r.dataset_name,
            "workload_type": r.workload_type,
            "key_count": r.key_count,
            "conventional_bplus": json.loads(r.direct_bplus_metrics_json),
            "hybrid_bplus": json.loads(r.hybrid_bplus_metrics_json),
            "notes": r.notes,
            "created_at": r.created_at.isoformat()
        })
    return results
