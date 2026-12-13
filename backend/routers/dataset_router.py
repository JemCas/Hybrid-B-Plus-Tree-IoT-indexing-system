import json
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel, Field
from typing import List, Optional
from sqlalchemy.orm import Session
from ..database.connection import get_db
from ..database.models import SavedDataset
from ..services.dataset_service import DatasetService

router = APIRouter(prefix="/api/dataset", tags=["Dataset Management"])

class GenerateDatasetRequest(BaseModel):
    generator_type: str = Field("iot_timestamp", description="iot_timestamp | sequential | random")
    count: int = Field(12, ge=1, le=10000)
    start_val: Optional[int] = 1710000000
    interval_or_step: Optional[int] = 15
    min_val: Optional[int] = 1
    max_val: Optional[int] = 10000

class SaveDatasetRequest(BaseModel):
    name: str = Field(..., max_length=128)
    description: Optional[str] = None
    data_type: str = "synthetic_iot"
    keys: List[int]

@router.post("/generate")
def generate_dataset(req: GenerateDatasetRequest):
    if req.generator_type == "iot_timestamp":
        keys = DatasetService.generate_iot_timestamps(
            count=req.count,
            start_timestamp=req.start_val or 1710000000,
            interval_seconds=req.interval_or_step or 15
        )
    elif req.generator_type == "sequential":
        keys = DatasetService.generate_sequential(
            count=req.count,
            start=req.start_val or 1,
            step=req.interval_or_step or 1
        )
    elif req.generator_type == "random":
        keys = DatasetService.generate_random(
            count=req.count,
            min_val=req.min_val or 1,
            max_val=req.max_val or (req.count * 10)
        )
    else:
        raise HTTPException(status_code=400, detail="Unknown generator type.")

    return {
        "generator_type": req.generator_type,
        "count": len(keys),
        "keys": keys
    }

@router.get("/presets")
def get_preset_datasets():
    return DatasetService.get_sample_preset_datasets()

@router.post("/upload")
async def upload_dataset_csv(file: UploadFile = File(...)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="File must be a .csv file.")
    content = await file.read()
    text = content.decode("utf-8", errors="ignore")
    keys = DatasetService.parse_csv_keys(text)
    if not keys:
        raise HTTPException(status_code=400, detail="No valid integer keys found in CSV.")
    return {
        "filename": file.filename,
        "key_count": len(keys),
        "keys": keys[:1000] # return first 1000 preview
    }

@router.post("/save")
def save_dataset(req: SaveDatasetRequest, db: Session = Depends(get_db)):
    record = SavedDataset(
        name=req.name,
        description=req.description,
        data_type=req.data_type,
        key_count=len(req.keys),
        keys_json=json.dumps(req.keys)
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return {
        "success": True,
        "id": record.id,
        "name": record.name,
        "key_count": record.key_count,
        "created_at": record.created_at.isoformat()
    }

@router.get("/list")
def list_saved_datasets(db: Session = Depends(get_db)):
    datasets = db.query(SavedDataset).order_by(SavedDataset.created_at.desc()).all()
    results = []
    for d in datasets:
        results.append({
            "id": d.id,
            "name": d.name,
            "description": d.description,
            "data_type": d.data_type,
            "key_count": d.key_count,
            "keys": json.loads(d.keys_json),
            "created_at": d.created_at.isoformat()
        })
    return results
