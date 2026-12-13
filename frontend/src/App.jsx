import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import DashboardPage from './pages/DashboardPage';
import InsertPage from './pages/InsertPage';
import VisualizationPage from './pages/VisualizationPage';
import SearchPage from './pages/SearchPage';
import RangePage from './pages/RangePage';
import AlgorithmPage from './pages/AlgorithmPage';
import PerformancePage from './pages/PerformancePage';
import { api } from './services/api';
import { AlertCircle } from 'lucide-react';

export default function App() {
  const getInitialTab = () => {
    const hash = window.location.hash.replace('#', '').trim();
    const valid = ['dashboard', 'insert', 'visualization', 'search', 'range', 'algorithm', 'performance'];
    return valid.includes(hash) ? hash : 'dashboard';
  };
  const [activeTab, setActiveTabState] = useState(getInitialTab);
  const [treeState, setTreeState] = useState(null);
  const [loading, setLoading] = useState(false);
  const [backendError, setBackendError] = useState(null);

  const setActiveTab = (tab) => {
    window.location.hash = tab;
    setActiveTabState(tab);
  };

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '').trim();
      const valid = ['dashboard', 'insert', 'visualization', 'search', 'range', 'algorithm', 'performance'];
      if (valid.includes(hash)) setActiveTabState(hash);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const fetchTreeState = useCallback(async () => {
    try {
      const data = await api.getTree();
      setTreeState(data);
      setBackendError(null);
    } catch (err) {
      console.warn("Backend connectivity issue:", err);
      setBackendError("Cannot reach FastAPI backend at /api. Please ensure backend server is running on port 8000.");
    }
  }, []);

  useEffect(() => {
    fetchTreeState();
  }, [fetchTreeState]);

  const handleReset = async () => {
    setLoading(true);
    try {
      await api.resetTree();
      await fetchTreeState();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFlush = async () => {
    setLoading(true);
    try {
      await api.flushBuffer();
      await fetchTreeState();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-darkest text-cyber-text flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      {/* Top Navbar */}
      <Navbar
        treeStats={treeState}
        onReset={handleReset}
        onFlush={handleFlush}
        loading={loading}
      />

      {/* Backend connection warning if API is offline */}
      {backendError && (
        <div className="bg-amber-950/90 border-b border-amber-800 px-6 py-2 text-xs font-mono text-amber-300 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-amber-400" />
            <span>{backendError}</span>
          </div>
          <button
            onClick={fetchTreeState}
            className="underline hover:text-white"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* Main Body with Sidebar + Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
        />

        {/* Dynamic Page Content Area */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full">
          {activeTab === 'dashboard' && (
            <DashboardPage
              treeState={treeState}
              onFlush={handleFlush}
              onSelectTab={setActiveTab}
              loading={loading}
            />
          )}

          {activeTab === 'insert' && (
            <InsertPage
              treeState={treeState}
              onRefresh={fetchTreeState}
              onFlush={handleFlush}
              loading={loading}
            />
          )}

          {activeTab === 'visualization' && (
            <VisualizationPage
              treeState={treeState}
              onRefresh={fetchTreeState}
              onReset={handleReset}
              loading={loading}
            />
          )}

          {activeTab === 'search' && (
            <SearchPage
              treeState={treeState}
              onRefresh={fetchTreeState}
            />
          )}

          {activeTab === 'range' && (
            <RangePage
              treeState={treeState}
              onRefresh={fetchTreeState}
            />
          )}

          {activeTab === 'algorithm' && (
            <AlgorithmPage />
          )}

          {activeTab === 'performance' && (
            <PerformancePage />
          )}
        </main>
      </div>
    </div>
  );
}
