import os
import sys
import time
import subprocess
import urllib.request
import json

base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, base_dir)

screenshot_dir = os.path.join(base_dir, "report_screenshots")
os.makedirs(screenshot_dir, exist_ok=True)

chrome_path = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
if not os.path.exists(chrome_path):
    chrome_path = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

print(f"Using browser at: {chrome_path}")

# Start uvicorn
server_proc = subprocess.Popen(
    [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "8000"],
    cwd=base_dir,
    stdout=subprocess.PIPE,
    stderr=subprocess.PIPE
)

time.sleep(3.5)

try:
    # Seed the tree with the standard lecture dataset [10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60]
    # so the visualizer, dashboard, search, and range query have rich live data
    req = urllib.request.Request(
        "http://127.0.0.1:8000/api/insert/bulk",
        data=json.dumps({"keys": [10, 20, 5, 40, 15, 25, 8, 50, 30, 45, 12, 60]}).encode('utf-8'),
        headers={"Content-Type": "application/json", "X-Session-ID": "default"}
    )
    with urllib.request.urlopen(req) as resp:
        print("Seeded tree with lecture stream:", resp.status)

    pages = [
        ("01_dashboard", "http://127.0.0.1:8000/#dashboard", 1200),
        ("02_insert", "http://127.0.0.1:8000/#insert", 1100),
        ("03_visualization", "http://127.0.0.1:8000/#visualization", 1100),
        ("04_search", "http://127.0.0.1:8000/#search", 1100),
        ("05_range_query", "http://127.0.0.1:8000/#range", 1100),
        ("06_algorithm_complexity", "http://127.0.0.1:8000/#algorithm", 1200),
        ("07_performance_analysis", "http://127.0.0.1:8000/#performance", 1200),
    ]

    for name, url, height in pages:
        out_png = os.path.join(screenshot_dir, f"{name}.png")
        cmd = [
            chrome_path,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            f"--window-size=1280,{height}",
            f"--screenshot={out_png}",
            "--virtual-time-budget=2500",
            url
        ]
        print(f"Capturing {name} from {url}...")
        subprocess.run(cmd, check=True)
        if os.path.exists(out_png):
            print(f"  Successfully saved {out_png} ({os.path.getsize(out_png)} bytes)")
        else:
            print(f"  Warning: {out_png} was not created.")

finally:
    server_proc.terminate()
    server_proc.wait()
    print("Server stopped.")
