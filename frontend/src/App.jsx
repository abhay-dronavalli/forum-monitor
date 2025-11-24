import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, RefreshCw, Bell, Clock, AlertTriangle } from 'lucide-react';

export default function ForumMonitorAgent() {
  const [posts, setPosts] = useState([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [lastCheck, setLastCheck] = useState(null);
  const [checkInterval, setCheckInterval] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadConfig();
    loadPosts();
    
    const interval = setInterval(() => {
      loadPosts();
      loadConfig();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const loadConfig = async () => {
    try {
      const res = await fetch('/api/config');
      const data = await res.json();
      setIsMonitoring(data.isMonitoring);
      setCheckInterval(data.checkInterval);
      if (data.lastCheck) {
        setLastCheck(new Date(data.lastCheck));
      }
    } catch (err) {
      console.error('Failed to load config:', err);
    }
  };

  const loadPosts = async () => {
    try {
      const res = await fetch('/api/posts');
      const data = await res.json();
      setPosts(data);
    } catch (err) {
      console.error('Failed to load posts:', err);
    }
  };

  const toggleMonitoring = async () => {
    try {
      const newState = !isMonitoring;
      await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isMonitoring: newState,
          checkInterval
        })
      });
      setIsMonitoring(newState);
      setError(null);
    } catch (err) {
      setError('Failed to toggle monitoring');
    }
  };

  const updateInterval = async (newInterval) => {
    try {
      setCheckInterval(newInterval);
      if (isMonitoring) {
        await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            isMonitoring: true,
            checkInterval: newInterval
          })
        });
      }
    } catch (err) {
      setError('Failed to update interval');
    }
  };

  const checkNow = async () => {
    setLoading(true);
    setError(null);
    try {
      await fetch('/api/check-now', { method: 'POST' });
      setTimeout(() => {
        loadPosts();
        loadConfig();
        setLoading(false);
      }, 2000);
    } catch (err) {
      setError('Failed to check forum');
      setLoading(false);
    }
  };

  const clearAllPosts = async () => {
    try {
      await fetch('/api/posts', { method: 'DELETE' });
      setPosts([]);
    } catch (err) {
      setError('Failed to clear posts');
    }
  };

  const getSeverityColor = (severity) => {
    const sev = severity ? severity.toLowerCase() : '';
    if (sev === 'high') return 'bg-red-100 text-red-800 border-red-300';
    if (sev === 'medium') return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    if (sev === 'low') return 'bg-blue-100 text-blue-800 border-blue-300';
    return 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getSeverityIcon = (severity) => {
    const sev = severity ? severity.toLowerCase() : '';
    if (sev === 'high') return <AlertTriangle className="w-5 h-5" />;
    if (sev === 'medium') return <AlertCircle className="w-5 h-5" />;
    return <Bell className="w-5 h-5" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-800 mb-2">
                Forum Monitor AI Agent
              </h1>
              <p className="text-slate-600">
                Monitoring: <span className="font-mono text-sm bg-slate-100 px-2 py-1 rounded">
                  tugbbs.com/forums
                </span>
              </p>
            </div>
            <button
              onClick={toggleMonitoring}
              className={`px-6 py-3 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                isMonitoring
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-green-500 hover:bg-green-600 text-white'
              }`}
            >
              {isMonitoring ? (
                <>
                  <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                  Stop Monitoring
                </>
              ) : (
                <>
                  <Bell className="w-5 h-5" />
                  Start Monitoring
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              <span className="text-slate-600">Check every:</span>
              <select
                value={checkInterval}
                onChange={(e) => updateInterval(Number(e.target.value))}
                className="border border-slate-300 rounded px-2 py-1 text-slate-700"
                disabled={isMonitoring}
              >
                <option value={1}>1 minute</option>
                <option value={5}>5 minutes</option>
                <option value={10}>10 minutes</option>
                <option value={30}>30 minutes</option>
              </select>
            </div>
            {lastCheck && (
              <div className="flex items-center gap-2 text-slate-600">
                <CheckCircle className="w-4 h-4 text-green-500" />
                Last checked: {lastCheck.toLocaleTimeString()}
              </div>
            )}
            {loading && (
              <div className="flex items-center gap-2 text-blue-600">
                <RefreshCw className="w-4 h-4 animate-spin" />
                Scanning forum...
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-red-800 font-semibold">Error</p>
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            </div>
          )}
        </div>

        {!isMonitoring && (
          <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
            <button
              onClick={checkNow}
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
              Check Forum Now
            </button>
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-slate-800">
              Technical Issues Detected ({posts.length})
            </h2>
            {posts.length > 0 && (
              <button
                onClick={clearAllPosts}
                className="text-sm text-slate-600 hover:text-slate-800 underline"
              >
                Clear all
              </button>
            )}
          </div>

          {posts.length === 0 ? (
            <div className="bg-white rounded-xl shadow-lg p-12 text-center">
              <Bell className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 text-lg">
                No technical issues detected yet
              </p>
              <p className="text-slate-400 text-sm mt-2">
                {isMonitoring ? 'Monitoring active...' : 'Start monitoring to detect issues'}
              </p>
            </div>
          ) : (
            posts.map((post) => (
              <div
                key={post._id}
                className={`bg-white rounded-xl shadow-lg p-6 transition-all ${
                  post.isNew ? 'ring-2 ring-blue-400' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-lg ${getSeverityColor(post.severity)}`}>
                    {getSeverityIcon(post.severity)}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-lg font-bold text-slate-800">
                        {post.title}
                      </h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getSeverityColor(post.severity)}`}>
                        {post.severity}
                      </span>
                    </div>
                    
                    <p className="text-slate-600 mb-3">
                      {post.summary}
                    </p>
                    
                    <div className="flex items-center gap-4 text-sm text-slate-500">
                      <span>👤 {post.author}</span>
                      <span>🕒 {new Date(post.timestamp).toLocaleString()}</span>
                    </div>
                    
                    {post.keywords && post.keywords.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        {post.keywords.map((keyword, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-xs"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}