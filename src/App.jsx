import React, { useState, useEffect } from 'react';
import { AlertCircle, FileText, Zap, Layers, Plus, Minus, Copy, Check, Folder, FolderOpen, Save, Trash2, Edit2, X, Menu, ChevronRight, Download, Upload, Dices, BookOpen, LogOut, User, PlusCircle, MoreVertical, Archive } from 'lucide-react';
import { auth, essays as essaysAPI } from './supabase';
import AuthComponent from './AuthComponent';

function HemingwaysDesk() {
  // Authentication State
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Essay Management State
  const [essays, setEssays] = useState({
    drafts: [],
    completed: []
  });
  const [currentEssay, setCurrentEssay] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Editing State
  const [essay, setEssay] = useState('');
  const [essayVolume, setEssayVolume] = useState('');
  const [essayNumber, setEssayNumber] = useState('');
  const [essayTitle, setEssayTitle] = useState('');
  const [essaySubtitle, setEssaySubtitle] = useState('');
  const [targetWordCount, setTargetWordCount] = useState(500);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  // Initialize authentication and load user data
  useEffect(() => {
    let authSubscription;

    const initializeAuth = async () => {
      try {
        const { data: { user } } = await auth.getUser();
        
        if (user) {
          setUser(user);
          await loadUserEssays();
        }
        
        authSubscription = auth.onAuthStateChange(async (event, session) => {
          if (session?.user) {
            setUser(session.user);
            await loadUserEssays();
          } else {
            setUser(null);
            setEssays({ drafts: [], completed: [] });
          }
        });
        
      } catch (error) {
        console.error('Auth initialization error:', error);
        setAuthError('Failed to initialize authentication');
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    return () => {
      if (authSubscription && typeof authSubscription.unsubscribe === 'function') {
        authSubscription.unsubscribe();
      }
    };
  }, []);

  // Load user's essays from Supabase
  const loadUserEssays = async () => {
    try {
      const { data, error } = await essaysAPI.getAll();
      
      if (error) {
        console.error('Error loading essays:', error);
        setAuthError('Failed to load essays');
        return;
      }

      const groupedEssays = {
        drafts: data?.filter(essay => essay.folder === 'drafts') || [],
        completed: data?.filter(essay => essay.folder === 'completed') || []
      };
      
      setEssays(groupedEssays);
    } catch (error) {
      console.error('Error loading essays:', error);
      setAuthError('Failed to load essays');
    }
  };

  // Track unsaved changes
  useEffect(() => {
    if (essay.trim() || essayTitle.trim() || essayVolume.trim() || essayNumber.trim() || essaySubtitle.trim()) {
      setUnsavedChanges(true);
    }
  }, [essay, essayTitle, essayVolume, essayNumber, essaySubtitle, targetWordCount]);

  // Auto-save every 30 seconds if there are unsaved changes
  useEffect(() => {
    if (!unsavedChanges || !essayTitle.trim() || !currentEssay) return;

    const autoSaveInterval = setInterval(() => {
      handleSaveEssay(currentEssay.folder);
    }, 30000); // 30 seconds

    return () => clearInterval(autoSaveInterval);
  }, [unsavedChanges, essayTitle, currentEssay]);

  // Save essay function
  const handleSaveEssay = async (folder = 'drafts') => {
    if (!essayTitle.trim()) {
      alert('Please add a title before saving');
      return;
    }

    setSaving(true);
    try {
      const wordCount = essay.trim() ? essay.trim().split(/\s+/).length : 0;
      const essayData = {
        title: essayTitle,
        subtitle: essaySubtitle || null,
        volume: essayVolume || null,
        number: essayNumber || null,
        content: essay,
        target_word_count: targetWordCount,
        word_count: wordCount,
        folder: folder,
        user_id: user.id
      };

      let result;
      if (currentEssay) {
        // Update existing essay
        result = await essaysAPI.update(currentEssay.id, essayData);
      } else {
        // Create new essay
        result = await essaysAPI.create(essayData);
      }

      if (result.error) {
        alert('Failed to save essay: ' + result.error.message);
      } else {
        setCurrentEssay(result.data[0]);
        setUnsavedChanges(false);
        await loadUserEssays();
      }
    } catch (error) {
      console.error('Save error:', error);
      alert('Failed to save essay');
    } finally {
      setSaving(false);
    }
  };

  // Load essay into editor
  const handleLoadEssay = (essayData) => {
    setCurrentEssay(essayData);
    setEssay(essayData.content || '');
    setEssayTitle(essayData.title || '');
    setEssaySubtitle(essayData.subtitle || '');
    setEssayVolume(essayData.volume || '');
    setEssayNumber(essayData.number || '');
    setTargetWordCount(essayData.target_word_count || 500);
    setUnsavedChanges(false);
  };

  // Create new essay
  const handleNewEssay = () => {
    if (unsavedChanges) {
      const confirmed = confirm('You have unsaved changes. Create new essay anyway?');
      if (!confirmed) return;
    }

    setCurrentEssay(null);
    setEssay('');
    setEssayTitle('');
    setEssaySubtitle('');
    setEssayVolume('');
    setEssayNumber('');
    setTargetWordCount(500);
    setUnsavedChanges(false);
  };

  // Delete essay
  const handleDeleteEssay = async (essayId) => {
    const confirmed = confirm('Are you sure you want to delete this essay? This cannot be undone.');
    if (!confirmed) return;

    try {
      const { error } = await essaysAPI.delete(essayId);
      if (error) {
        alert('Failed to delete essay: ' + error.message);
      } else {
        if (currentEssay?.id === essayId) {
          handleNewEssay();
        }
        await loadUserEssays();
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Failed to delete essay');
    }
  };

  // Move essay between folders
  const handleMoveEssay = async (essayId, newFolder) => {
    try {
      const { error } = await essaysAPI.update(essayId, { folder: newFolder });
      if (error) {
        alert('Failed to move essay: ' + error.message);
      } else {
        if (currentEssay?.id === essayId) {
          setCurrentEssay({ ...currentEssay, folder: newFolder });
        }
        await loadUserEssays();
      }
    } catch (error) {
      console.error('Move error:', error);
      alert('Failed to move essay');
    }
  };

  // Authentication functions
  const handleSignOut = async () => {
    try {
      await auth.signOut();
      setUser(null);
      setEssays({ drafts: [], completed: [] });
      setCurrentEssay(null);
    } catch (error) {
      console.error('Sign out error:', error);
      setAuthError('Failed to sign out');
    }
  };

  // Word count calculation
  const currentWordCount = essay.trim() ? essay.trim().split(/\s+/).length : 0;

  // Show authentication screen if not logged in
  if (!user) {
    return loading ? (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-200 border-t-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    ) : (
      <AuthComponent onAuthSuccess={setUser} />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-white/90 backdrop-blur-sm border-r border-gray-200 flex flex-col overflow-hidden`}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-800">Your Essays</h2>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-gray-500 hover:text-gray-700 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
          <button
            onClick={handleNewEssay}
            className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
          >
            <PlusCircle size={18} />
            New Essay
          </button>
        </div>

        {/* Essay Lists */}
        <div className="flex-1 overflow-y-auto">
          {/* Drafts Section */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center gap-2 mb-3">
              <FolderOpen size={18} className="text-amber-600" />
              <h3 className="font-semibold text-gray-700">Drafts</h3>
              <span className="text-xs text-gray-500">({essays.drafts.length})</span>
            </div>
            <div className="space-y-2">
              {essays.drafts.length === 0 ? (
                <p className="text-sm text-gray-400 italic">No drafts yet</p>
              ) : (
                essays.drafts.map((essayItem) => (
                  <div
                    key={essayItem.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      currentEssay?.id === essayItem.id
                        ? 'bg-indigo-50 border-indigo-300'
                        : 'bg-white border-gray-200 hover:border-indigo-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0" onClick={() => handleLoadEssay(essayItem)}>
                        <h4 className="font-medium text-gray-800 truncate text-sm">
                          {essayItem.title}
                        </h4>
                        {essayItem.subtitle && (
                          <p className="text-xs text-gray-500 truncate">{essayItem.subtitle}</p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          {essayItem.word_count} words
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveEssay(essayItem.id, 'completed');
                          }}
                          className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                          title="Move to Completed"
                        >
                          <Archive size={14} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteEssay(essayItem.id);
                          }}
                          className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Completed Section */}
          <div className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Folder size={18} className="text-green-600" />
              <h3 className="font-semibold text-gray-700">Completed</h3>
              <span className="text-xs text-gray-500">({essays.completed.length})</span>
            </div>
            <div className="space-y-2">
              {essays.completed.length === 0 ? (
                <p className="text-sm text-gray-400 italic">No completed essays yet</p>
              ) : (
                essays.completed.map((essayItem) => (
                  <div
                    key={essayItem.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      currentEssay?.id === essayItem.id
                        ? 'bg-indigo-50 border-indigo-300'
                        : 'bg-white border-gray-200 hover:border-indigo-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0" onClick={() => handleLoadEssay(essayItem)}>
                        <h4 className="font-medium text-gray-800 truncate text-sm">
                          {essayItem.title}
                        </h4>
                        {essayItem.subtitle && (
                          <p className="text-xs text-gray-500 truncate">{essayItem.subtitle}</p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          {essayItem.word_count} words
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveEssay(essayItem.id, 'drafts');
                          }}
                          className="p-1 text-gray-400 hover:text-amber-600 transition-colors"
                          title="Move to Drafts"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteEssay(essayItem.id);
                          }}
                          className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 p-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-gray-600 hover:text-indigo-600 transition-colors"
              >
                <Menu size={24} />
              </button>
            )}
            <FileText className="text-indigo-600" size={28} />
            <h1 className="text-2xl font-serif font-bold text-gray-800">
              Hemingway's Desk
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600 flex items-center gap-4">
              <span className={`font-medium ${currentWordCount > targetWordCount ? 'text-red-600' : 'text-gray-700'}`}>
                {currentWordCount} / {targetWordCount} words
              </span>
              {unsavedChanges && (
                <span className="text-amber-600 font-medium">• Unsaved</span>
              )}
            </div>
            <button
              onClick={() => handleSaveEssay(currentEssay?.folder || 'drafts')}
              disabled={saving}
              className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-400 transition-all shadow-md hover:shadow-lg flex items-center gap-2"
            >
              <Save size={18} />
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              onClick={handleSignOut}
              className="bg-red-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transition-all shadow-md hover:shadow-lg flex items-center gap-2"
            >
              <LogOut size={18} />
              Sign Out
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 flex flex-col">
          {/* Essay Metadata */}
          <div className="bg-white/60 backdrop-blur-sm border-b border-gray-200 p-4">
            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-2">
                <input
                  type="text"
                  placeholder="Volume"
                  value={essayVolume}
                  onChange={(e) => setEssayVolume(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                />
              </div>
              <div className="col-span-2">
                <input
                  type="text"
                  placeholder="Number"
                  value={essayNumber}
                  onChange={(e) => setEssayNumber(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                />
              </div>
              <div className="col-span-4">
                <input
                  type="text"
                  placeholder="Essay Title"
                  value={essayTitle}
                  onChange={(e) => setEssayTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm font-medium"
                />
              </div>
              <div className="col-span-4">
                <input
                  type="text"
                  placeholder="Subtitle (optional)"
                  value={essaySubtitle}
                  onChange={(e) => setEssaySubtitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Main Editor */}
          <div className="flex-1 p-6">
            <textarea
              value={essay}
              onChange={(e) => setEssay(e.target.value)}
              placeholder="Begin writing your essay here. Focus on clear, direct prose in the Hemingway tradition..."
              className="w-full h-full p-6 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none text-gray-800 leading-relaxed text-lg bg-white/80 backdrop-blur-sm shadow-inner"
              style={{ fontFamily: "'Crimson Text', Georgia, serif" }}
            />
          </div>

          {/* User Info */}
          <div className="bg-white/60 backdrop-blur-sm border-t border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User size={18} className="text-indigo-600" />
                <span className="text-sm text-gray-600">
                  Signed in as: <span className="font-medium">{user.email}</span>
                </span>
              </div>
              <p className="text-sm text-gray-500">
                Multi-user essay platform powered by Supabase
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HemingwaysDesk;
