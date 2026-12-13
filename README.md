# IoT Data Indexing Using Hybrid B+ Trees
### An Interactive Web-Based Indexing and Visualization System

**Postgraduate Data Structures and Algorithms Project**  
* **Student:** Joyce Mathews  
* **Register Number:** 26MCY0021  
* **Programme:** M.Tech Cybersecurity  
* **Course:** Data Structures and Algorithms  
* **Institution:** Vellore Institute of Technology (VIT)  

---

## 1. Project Overview & Problem Statement

High-velocity Internet of Things (IoT) streams—such as smart factory thermal telemetry, smart meter grid events, and cybersecurity SIEM network logs—generate continuous timestamped data streams. 

Conventional B+ Trees incur substantial write overhead when indexing real-time sensor streams: each unbuffered key arrival triggers immediate downward descent from the root, frequent cache line invalidations, and localized leaf node splits.

### The Hybrid B+ Tree Solution
The **Hybrid B+ Tree** architecture places an in-memory 4-slot contiguous array buffer (`BUFFER_SIZE = 4`) directly in front of an Order-4 B+ Tree (`ORDER = 4`, `MAX_KEYS = 3`).
1. Incoming integer keys accumulate in RAM at $O(1)$ cost.
2. When the 4th key arrives, the buffer is sorted in $O(B \log B)$ using C standard `qsort()`.
3. The sorted batch is merged into the B+ Tree sequentially. Sorting guarantees right-leaning monotonic progression, substantially mitigating non-sequential disk and leaf overhead.
4. Leaves retain all data records and are chained via horizontal `next` pointers.
5. In leaf splits, separators **COPY UP** to the parent; in internal node splits, routing separators **MOVE UP**.

---

## 2. Technology Stack & Architecture

```
[IoT Sensor Streams] 
         │
         ▼
[4-Key RAM Buffer (O(1))] ──(Full: 4/4)──► [qsort() O(B log B)]
                                                    │
                                                    ▼
                                      [Order-4 B+ Tree (C DLL)]
                                      ├── Leaves: Chained (next)
                                      └── Splits: Copy-up / Move-up
                                                    │
                                  ┌─────────────────┴─────────────────┐
                                  ▼                                   ▼
                       [Point Search O(log n)]            [Range Query O(log n + k)]
```

* **Indexing Engine (`c_engine/`):** Pure C implementation compiled as a high-performance native shared library (`hybrid_bplus_tree.dll`) and companion standalone CLI demo (`cli_demo.exe`).
* **Python ctypes Bridge (`backend/services/c_tree_service.py`):** Direct zero-copy FFI invoking C pointers, structures (`Node`, `HybridBPlusTree`, `SearchResult`, `RangeResult`), and lifecycle allocators.
* **Backend (`backend/`):** Python FastAPI REST APIs with SQLite for experiment history and dataset management.
* **Frontend (`frontend/`):** Modern React (Vite) interface styled with Tailwind CSS, Lucide icons, Recharts benchmarking graphs, and a custom interactive SVG B+ Tree topological canvas.

---

## 3. Project Directory Structure

```
dsa_web/
├── c_engine/
│   ├── hybrid_bplus_tree.h      # Complete C header definitions & prototypes
│   ├── hybrid_bplus_tree.c      # Core Hybrid B+ Tree algorithm & JSON serializer
│   ├── cli_demo.c               # Standalone interactive terminal demonstration
│   ├── hybrid_bplus_tree.dll    # Compiled Windows 64-bit shared library
│   ├── cli_demo.exe             # Compiled standalone CLI executable
│   └── Makefile                 # GCC build automation
│
├── backend/
│   ├── main.py                  # FastAPI application entry point & static server
│   ├── requirements.txt         # Python package dependencies
│   ├── database/
│   │   ├── connection.py        # SQLite engine & session factory
│   │   └── models.py            # ExperimentRun, SavedDataset, TestHistory
│   ├── services/
│   │   ├── c_tree_service.py    # ctypes bridge & multi-user session tree manager
│   │   ├── benchmark_service.py # Real empirical benchmarking suite
│   │   ├── dataset_service.py   # Synthetic IoT generator & CSV parser
│   │   └── test_runner_service.py # 15 automated test assertion runners
│   └── routers/
│       ├── tree_router.py       # /api/insert, /api/search, /api/range, /api/tree
│       ├── dataset_router.py    # /api/dataset/generate, upload, save
│       ├── benchmark_router.py  # /api/benchmark
│       └── test_router.py       # /api/tests
│
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── package.json
│   ├── dist/                    # Production built web bundle
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── services/api.js      # REST API client
│       ├── components/          # Navbar, Sidebar, BufferVisualizer, BPlusTreeGraph
│       └── pages/               # 10 Academic Research Pages
│
├── tests/
│   ├── test_c_binding.py        # Native ctypes C DLL binding test
│   └── test_backend_direct.py   # Full backend pipeline & 15 assertions test
├── datasets/                    # Sample CSV files (telemetry, lecture stream)
├── README.md
└── .gitignore
```

---

## 4. Compilation & Execution Instructions (Windows)

### Prerequisites
* GCC (MinGW-w64) `13.1.0+`
* Python `3.10+`
* Node.js `v18+` and npm `10+`

### Step 1: Compile the C Engine Library & CLI Demo
Open PowerShell in `d:\VIT\dsa\dsa_web`:
```powershell
# Compile shared DLL and CLI demo executable
gcc -Wall -Wextra -O2 -shared -o c_engine/hybrid_bplus_tree.dll c_engine/hybrid_bplus_tree.c
gcc -Wall -Wextra -O2 -o c_engine/cli_demo.exe c_engine/cli_demo.c c_engine/hybrid_bplus_tree.c
```

To run the original terminal-based interactive demo:
```powershell
.\c_engine\cli_demo.exe
```

### Step 2: Start the FastAPI Backend Server
Install Python dependencies and launch Uvicorn:
```powershell
python -m pip install -r backend/requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```
API Documentation (Swagger UI) is available at: `http://127.0.0.1:8000/docs`

### Step 3: Run the React Frontend
In a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open your browser at `http://localhost:3000` (or `http://127.0.0.1:8000` which serves the pre-built `dist/` bundle directly).

---

## 5. Verification & Automated Testing

Execute the comprehensive 15-test assertion suite against the C engine:
```powershell
python tests/test_backend_direct.py
```
**Test Coverage (15/15 PASS):**
1. Empty tree initialization (`height = 1`, `buffer_count = 0`)
2. Single-key insertion into RAM buffer
3. Buffer occupancy tracking (`3/4` capacity)
4. Automatic flush triggered upon 4th key insertion
5. Manual flush trigger
6. Leaf splitting (`COPY UP`, leaves retain all data)
7. Internal node splitting (`MOVE UP`, routing separators)
8. Root creation when height increments
9. Point search on existing keys (`FOUND`)
10. Point search on non-existent keys (`NOT FOUND`)
11. Range query traversal (`[15, 45]` returning `15, 20, 25, 30, 40, 45`)
12. Duplicate key rejection across buffer and tree
13. Inverted range query boundary handling (`low > high`)
14. Out-of-bounds range query returning 0 keys
15. 1,000-key scalability and depth expansion test

---

## 6. Viva Voce Defense Guide

* **Why buffer capacity 4?**  
  In an Order-4 tree, each node holds at most 3 keys. A buffer size of 4 guarantees that at least one full node's worth of keys is ready for sorting and insertion upon flush, triggering predictable right-leaning node allocations.
* **Why COPY UP vs MOVE UP?**  
  B+ Trees require all actual data to reside permanently in the leaf level for contiguous sequential scans. Therefore, leaf splits must COPY the divider to the parent while keeping it in the leaf. Internal nodes only direct branching, so their medians MOVE up without duplication.
* **Asymptotic Complexities:**
  * Buffer Append: $O(1)$
  * Buffer Flush: $O(B \log B + B \log n)$
  * Hybrid Point Search: $O(B + \log n) = O(\log n)$ (for constant $B = 4$)
  * Range Query: $O(\log n + k)$ (where $k$ is number of retrieved keys)
