from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Float
from .connection import Base

class SavedDataset(Base):
    __tablename__ = "saved_datasets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    description = Column(Text, nullable=True)
    data_type = Column(String(64), nullable=False, default="synthetic_iot")
    key_count = Column(Integer, nullable=False)
    keys_json = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class ExperimentRun(Base):
    __tablename__ = "experiment_runs"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(128), nullable=False)
    dataset_name = Column(String(128), nullable=False)
    workload_type = Column(String(64), nullable=False)
    key_count = Column(Integer, nullable=False)
    direct_bplus_metrics_json = Column(Text, nullable=False)
    hybrid_bplus_metrics_json = Column(Text, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class TestRunHistory(Base):
    __tablename__ = "test_run_history"

    id = Column(Integer, primary_key=True, index=True)
    test_suite_name = Column(String(128), nullable=False)
    total_tests = Column(Integer, nullable=False)
    passed_tests = Column(Integer, nullable=False)
    failed_tests = Column(Integer, nullable=False)
    details_json = Column(Text, nullable=False)
    executed_at = Column(DateTime, default=datetime.utcnow)
