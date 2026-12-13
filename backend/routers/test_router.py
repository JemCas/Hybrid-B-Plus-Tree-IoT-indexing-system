import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database.connection import get_db
from ..database.models import TestRunHistory
from ..services.test_runner_service import TestRunnerService

router = APIRouter(prefix="/api/tests", tags=["Test Execution"])

@router.get("")
def get_or_run_tests(record: bool = False, db: Session = Depends(get_db)):
    tests = TestRunnerService.run_all_tests()
    passed = sum(1 for t in tests if t["status"] == "PASS")
    failed = len(tests) - passed

    if record:
        hist = TestRunHistory(
            test_suite_name="Hybrid B+ Tree Core Integrity Suite",
            total_tests=len(tests),
            passed_tests=passed,
            failed_tests=failed,
            details_json=json.dumps(tests)
        )
        db.add(hist)
        db.commit()

    return {
        "suite_name": "Hybrid B+ Tree Core Verification Suite",
        "total": len(tests),
        "passed": passed,
        "failed": failed,
        "pass_rate_pct": round((passed / len(tests)) * 100, 1),
        "tests": tests
    }

@router.post("/run")
def run_and_record_tests(db: Session = Depends(get_db)):
    return get_or_run_tests(record=True, db=db)
