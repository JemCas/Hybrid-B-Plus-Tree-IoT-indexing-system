import csv
import io
import time
import random
from typing import List, Dict, Any

class DatasetService:
    @staticmethod
    def generate_iot_timestamps(count: int, start_timestamp: int = 1700000000, interval_seconds: int = 15, jitter: int = 5) -> List[int]:
        """Generates realistic chronological IoT sensor reading timestamps as unique integers."""
        timestamps = []
        curr = start_timestamp
        for _ in range(count):
            delta = interval_seconds + random.randint(-jitter, jitter)
            curr += max(1, delta)
            timestamps.append(curr)
        return timestamps

    @staticmethod
    def generate_sequential(count: int, start: int = 1, step: int = 1) -> List[int]:
        return [start + i * step for i in range(count)]

    @staticmethod
    def generate_random(count: int, min_val: int = 1, max_val: int = 100000) -> List[int]:
        if max_val - min_val + 1 < count:
            max_val = min_val + count * 5
        return random.sample(range(min_val, max_val + 1), count)

    @staticmethod
    def parse_csv_keys(csv_text: str) -> List[int]:
        """Extracts integer keys from uploaded CSV text. Supports single column or header 'key'/'timestamp'."""
        keys = []
        f = io.StringIO(csv_text)
        reader = csv.reader(f)
        for row in reader:
            if not row:
                continue
            for item in row:
                item_clean = item.strip()
                if item_clean.isdigit() or (item_clean.startswith('-') and item_clean[1:].isdigit()):
                    keys.append(int(item_clean))
                    break
        return keys

    @staticmethod
    def get_sample_preset_datasets() -> List[Dict[str, Any]]:
        return [
            {
                "id": "iot_temperature_stream",
                "name": "IoT Smart Factory Temperature Stream",
                "description": "Sequential epoch timestamps representing 15-second temperature telemetry samples.",
                "type": "iot_timestamp",
                "keys": [1710000015, 1710000030, 1710000045, 1710000060, 1710000075, 1710000090, 1710000105, 1710000120, 1710000135, 1710000150, 1710000165, 1710000180]
            },
            {
                "id": "lecture_sample_dataset",
                "name": "Lecture Standard Tree Stream",
                "description": "The exact 12-key sequence from the DSA course specification: 10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60.",
                "type": "standard_sample",
                "keys": [10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60]
            },
            {
                "id": "smart_meter_bursts",
                "name": "Smart Grid Power Meter Burst Data",
                "description": "Burst transmission sequence with clustered periodic readings and gaps.",
                "type": "burst",
                "keys": [100, 101, 102, 103, 500, 501, 502, 503, 950, 951, 952, 953, 1400, 1401, 1402, 1403]
            }
        ]
