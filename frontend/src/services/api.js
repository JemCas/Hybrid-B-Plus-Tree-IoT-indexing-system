const BASE_URL = '/api';

// Generate or retrieve persistent browser session ID
function getSessionId() {
  let sid = localStorage.getItem('hybrid_bplus_session_id');
  if (!sid) {
    sid = 'session_' + Math.random().toString(36).substring(2, 9);
    localStorage.setItem('hybrid_bplus_session_id', sid);
  }
  return sid;
}

const defaultHeaders = () => ({
  'Content-Type': 'application/json',
  'X-Session-ID': getSessionId(),
});

export const api = {
  getSessionId,

  // Tree & Buffer operations
  resetTree: async () => {
    const res = await fetch(`${BASE_URL}/tree/reset`, {
      method: 'POST',
      headers: defaultHeaders(),
    });
    return res.json();
  },

  insertKey: async (key) => {
    const res = await fetch(`${BASE_URL}/insert`, {
      method: 'POST',
      headers: defaultHeaders(),
      body: JSON.stringify({ key: parseInt(key, 10) }),
    });
    return res.json();
  },

  insertBulk: async (keys) => {
    const res = await fetch(`${BASE_URL}/insert/bulk`, {
      method: 'POST',
      headers: defaultHeaders(),
      body: JSON.stringify({ keys }),
    });
    return res.json();
  },

  searchKey: async (key) => {
    const res = await fetch(`${BASE_URL}/search`, {
      method: 'POST',
      headers: defaultHeaders(),
      body: JSON.stringify({ key: parseInt(key, 10) }),
    });
    return res.json();
  },

  rangeQuery: async (low, high) => {
    const res = await fetch(`${BASE_URL}/range`, {
      method: 'POST',
      headers: defaultHeaders(),
      body: JSON.stringify({ low: parseInt(low, 10), high: parseInt(high, 10) }),
    });
    return res.json();
  },

  flushBuffer: async () => {
    const res = await fetch(`${BASE_URL}/buffer/flush`, {
      method: 'POST',
      headers: defaultHeaders(),
    });
    return res.json();
  },

  getTree: async () => {
    const res = await fetch(`${BASE_URL}/tree`, {
      headers: defaultHeaders(),
    });
    return res.json();
  },

  getBuffer: async () => {
    const res = await fetch(`${BASE_URL}/buffer`, {
      headers: defaultHeaders(),
    });
    return res.json();
  },

  getStats: async () => {
    const res = await fetch(`${BASE_URL}/stats`, {
      headers: defaultHeaders(),
    });
    return res.json();
  },

  // Dataset Management
  generateDataset: async (params) => {
    const res = await fetch(`${BASE_URL}/dataset/generate`, {
      method: 'POST',
      headers: defaultHeaders(),
      body: JSON.stringify(params),
    });
    return res.json();
  },

  getPresetDatasets: async () => {
    const res = await fetch(`${BASE_URL}/dataset/presets`, {
      headers: defaultHeaders(),
    });
    return res.json();
  },

  uploadCsv: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${BASE_URL}/dataset/upload`, {
      method: 'POST',
      headers: {
        'X-Session-ID': getSessionId(),
      },
      body: formData,
    });
    return res.json();
  },

  saveDataset: async (datasetData) => {
    const res = await fetch(`${BASE_URL}/dataset/save`, {
      method: 'POST',
      headers: defaultHeaders(),
      body: JSON.stringify(datasetData),
    });
    return res.json();
  },

  getSavedDatasets: async () => {
    const res = await fetch(`${BASE_URL}/dataset/list`, {
      headers: defaultHeaders(),
    });
    return res.json();
  },

  // Benchmarking
  runBenchmark: async (params) => {
    const res = await fetch(`${BASE_URL}/benchmark`, {
      method: 'POST',
      headers: defaultHeaders(),
      body: JSON.stringify(params),
    });
    return res.json();
  },

  getBenchmarkHistory: async () => {
    const res = await fetch(`${BASE_URL}/benchmark/history`, {
      headers: defaultHeaders(),
    });
    return res.json();
  },

  // Testing
  getTests: async () => {
    const res = await fetch(`${BASE_URL}/tests`, {
      headers: defaultHeaders(),
    });
    return res.json();
  },

  runTests: async () => {
    const res = await fetch(`${BASE_URL}/tests/run`, {
      method: 'POST',
      headers: defaultHeaders(),
    });
    return res.json();
  },
};
