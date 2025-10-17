import React, { useState, useEffect } from 'react';
import { AlertCircle, FileText, Zap, Layers, Plus, Minus, Copy, Check, Folder, FolderOpen, Save, Trash2, Edit2, X, Menu, ChevronRight, ChevronDown, Download, Upload, Dices, BookOpen, LogOut, User, PlusCircle, MoreVertical, Archive, Lightbulb, Bold, Italic, Underline } from 'lucide-react';
import { auth, essays as essaysAPI } from './supabase';
import AuthComponent from './AuthComponent';
import DarkModeToggle from './DarkModeToggle';

function HemingwaysDesk() {
  // Authentication State
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Essay Management State
  const [essays, setEssays] = useState({
    drafts: [],
    completed: [],
    ideas: []
  });
  const [foldersCollapsed, setFoldersCollapsed] = useState({
    drafts: false,
    completed: false,
    ideas: false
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

  // AI Suggestions State
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [activeSuggestionType, setActiveSuggestionType] = useState('wordCutting');

  // Textarea ref for markdown formatting
  const textareaRef = React.useRef(null);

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
            setEssays({ drafts: [], completed: [], ideas: [] });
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
        completed: data?.filter(essay => essay.folder === 'completed') || [],
        ideas: data?.filter(essay => essay.folder === 'ideas') || []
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

  // Get AI Suggestions
  const handleGetAISuggestions = async (suggestionType) => {
    if (!essay.trim()) {
      alert('Please write some content first');
      return;
    }

    setAiLoading(true);
    setAiError(null);
    setActiveSuggestionType(suggestionType);
    setShowAIPanel(true);

    try {
      const response = await fetch('/api/ai-suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          essay: essay,
          suggestionType: suggestionType,
          targetWordCount: targetWordCount
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to get suggestions');
      }

      const data = await response.json();
      setAiSuggestions(data.suggestions);
    } catch (error) {
      console.error('AI error:', error);
      setAiError(error.message);
    } finally {
      setAiLoading(false);
    }
  };

  // Authentication functions
  const handleSignOut = async () => {
    try {
      await auth.signOut();
      setUser(null);
      setEssays({ drafts: [], completed: [], ideas: [] });
      setCurrentEssay(null);
    } catch (error) {
      console.error('Sign out error:', error);
      setAuthError('Failed to sign out');
    }
  };

  // Word count calculation
  const currentWordCount = essay.trim() ? essay.trim().split(/\s+/).length : 0;

  // Helper function to format date/time
  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const year = date.getFullYear();
    let hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12 || 12;
    return `${month}/${day}/${year} @ ${hours}:${minutes}${ampm}`;
  };

  // Helper function to convert number to Roman numeral
  const toRoman = (num) => {
    if (!num || isNaN(num)) return '';
    const romanMap = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
      [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
    ];
    let result = '';
    let n = parseInt(num);
    for (let [value, letter] of romanMap) {
      while (n >= value) {
        result += letter;
        n -= value;
      }
    }
    return result;
  };

  // Toggle folder collapse
  const toggleFolder = (folderName) => {
    setFoldersCollapsed(prev => ({
      ...prev,
      [folderName]: !prev[folderName]
    }));
  };

  // Markdown formatting functions
  const applyFormatting = (prefix, suffix = prefix) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = essay.substring(start, end);

    if (selectedText) {
      const formattedText = prefix + selectedText + suffix;
      const newText = essay.substring(0, start) + formattedText + essay.substring(end);
      setEssay(newText);
      setUnsavedChanges(true);

      // Restore cursor position after formatting
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + prefix.length, end + prefix.length);
      }, 0);
    }
  };

  const handleBold = () => applyFormatting('**');
  const handleItalic = () => applyFormatting('*');
  const handleUnderline = () => applyFormatting('<u>', '</u>');

  // Show authentication screen if not logged in
  if (!user) {
    return loading ? (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-200 border-t-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400 dark:text-gray-500">Loading...</p>
        </div>
      </div>
    ) : (
      <AuthComponent onAuthSuccess={setUser} />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-slate-900 dark:to-indigo-950 flex transition-colors">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 bg-white/90 dark:bg-gray-800/90 dark:bg-gray-800/90 backdrop-blur-sm border-r border-gray-200 dark:border-gray-700 dark:border-gray-700 flex flex-col overflow-hidden`}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">Your Essays</h2>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-gray-500 dark:text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:text-gray-300 transition-colors"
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
          <div className="border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={() => toggleFolder('drafts')}
              className="w-full p-4 flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            >
              {foldersCollapsed.drafts ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
              <FolderOpen size={18} className="text-amber-600" />
              <h3 className="font-semibold text-gray-700 dark:text-gray-300">Drafts</h3>
              <span className="text-xs text-gray-500 dark:text-gray-400">({essays.drafts.length})</span>
            </button>
            {!foldersCollapsed.drafts && (
              <div className="px-4 pb-4 space-y-2">
                {essays.drafts.length === 0 ? (
                  <p className="text-sm text-gray-400 dark:text-gray-500 italic">No drafts yet</p>
                ) : (
                  essays.drafts.map((essayItem) => (
                    <div
                      key={essayItem.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        currentEssay?.id === essayItem.id
                          ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-300'
                          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0" onClick={() => handleLoadEssay(essayItem)}>
                          <h4 className="font-medium text-gray-800 dark:text-gray-100 text-xs truncate">
                            {essayItem.volume && toRoman(essayItem.volume) + ' - '}
                            {essayItem.number && essayItem.number + ' - '}
                            {essayItem.title}
                            {essayItem.subtitle && ' - ' + essayItem.subtitle}
                          </h4>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1">
                            {essayItem.updated_at && formatDateTime(essayItem.updated_at)}
                          </p>
                          <p className="text-[10px] text-gray-400 dark:text-gray-500">
                            {essayItem.word_count} words
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveEssay(essayItem.id, 'completed');
                            }}
                            className="p-1 text-gray-400 dark:text-gray-500 hover:text-green-600 transition-colors"
                            title="Move to Completed"
                          >
                            <Archive size={12} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteEssay(essayItem.id);
                            }}
                            className="p-1 text-gray-400 dark:text-gray-500 hover:text-red-600 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Ideas Section */}
          <div className="border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={() => toggleFolder('ideas')}
              className="w-full p-4 flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            >
              {foldersCollapsed.ideas ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
              <Lightbulb size={18} className="text-yellow-500" />
              <h3 className="font-semibold text-gray-700 dark:text-gray-300">Ideas</h3>
              <span className="text-xs text-gray-500 dark:text-gray-400">({essays.ideas.length})</span>
            </button>
            {!foldersCollapsed.ideas && (
              <div className="px-4 pb-4 space-y-2">
                {essays.ideas.length === 0 ? (
                  <p className="text-sm text-gray-400 dark:text-gray-500 italic">No ideas yet</p>
                ) : (
                  essays.ideas.map((essayItem) => (
                    <div
                      key={essayItem.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        currentEssay?.id === essayItem.id
                          ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-300'
                          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0" onClick={() => handleLoadEssay(essayItem)}>
                          <h4 className="font-medium text-gray-800 dark:text-gray-100 text-xs truncate">
                            {essayItem.volume && toRoman(essayItem.volume) + ' - '}
                            {essayItem.number && essayItem.number + ' - '}
                            {essayItem.title}
                            {essayItem.subtitle && ' - ' + essayItem.subtitle}
                          </h4>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1">
                            {essayItem.updated_at && formatDateTime(essayItem.updated_at)}
                          </p>
                          <p className="text-[10px] text-gray-400 dark:text-gray-500">
                            {essayItem.word_count} words
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveEssay(essayItem.id, 'drafts');
                            }}
                            className="p-1 text-gray-400 dark:text-gray-500 hover:text-amber-600 transition-colors"
                            title="Move to Drafts"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteEssay(essayItem.id);
                            }}
                            className="p-1 text-gray-400 dark:text-gray-500 hover:text-red-600 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Completed Section */}
          <div>
            <button
              onClick={() => toggleFolder('completed')}
              className="w-full p-4 flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            >
              {foldersCollapsed.completed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
              <Folder size={18} className="text-green-600" />
              <h3 className="font-semibold text-gray-700 dark:text-gray-300">Completed</h3>
              <span className="text-xs text-gray-500 dark:text-gray-400">({essays.completed.length})</span>
            </button>
            {!foldersCollapsed.completed && (
              <div className="px-4 pb-4 space-y-2">
                {essays.completed.length === 0 ? (
                  <p className="text-sm text-gray-400 dark:text-gray-500 italic">No completed essays yet</p>
                ) : (
                  essays.completed.map((essayItem) => (
                    <div
                      key={essayItem.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-all ${
                        currentEssay?.id === essayItem.id
                          ? 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-300'
                          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-indigo-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0" onClick={() => handleLoadEssay(essayItem)}>
                          <h4 className="font-medium text-gray-800 dark:text-gray-100 text-xs truncate">
                            {essayItem.volume && toRoman(essayItem.volume) + ' - '}
                            {essayItem.number && essayItem.number + ' - '}
                            {essayItem.title}
                            {essayItem.subtitle && ' - ' + essayItem.subtitle}
                          </h4>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1">
                            {essayItem.updated_at && formatDateTime(essayItem.updated_at)}
                          </p>
                          <p className="text-[10px] text-gray-400 dark:text-gray-500">
                            {essayItem.word_count} words
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveEssay(essayItem.id, 'drafts');
                            }}
                            className="p-1 text-gray-400 dark:text-gray-500 hover:text-amber-600 transition-colors"
                            title="Move to Drafts"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteEssay(essayItem.id);
                            }}
                            className="p-1 text-gray-400 dark:text-gray-500 hover:text-red-600 transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-gray-600 dark:text-gray-400 dark:text-gray-500 hover:text-indigo-600 transition-colors"
              >
                <Menu size={24} />
              </button>
            )}
            <FileText className="text-indigo-600" size={28} />
            <h1 className="text-2xl font-serif font-bold text-gray-800 dark:text-gray-100">
              Hemingway's Desk
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-500 flex items-center gap-4">
              <span className="font-medium text-gray-700 dark:text-gray-300">
                {currentWordCount} {currentWordCount === 1 ? 'word' : 'words'}
              </span>
              {unsavedChanges && (
                <span className="text-amber-600 font-medium">• Unsaved</span>
              )}
            </div>
            <button
              onClick={() => setShowAIPanel(!showAIPanel)}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-md hover:shadow-lg flex items-center gap-2"
            >
              <Zap size={18} />
              AI Assistant
            </button>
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
          <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 p-4">
            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-2">
                <input
                  type="text"
                  placeholder="Volume"
                  value={essayVolume}
                  onChange={(e) => setEssayVolume(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div className="col-span-2">
                <input
                  type="text"
                  placeholder="Number"
                  value={essayNumber}
                  onChange={(e) => setEssayNumber(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div className="col-span-4">
                <input
                  type="text"
                  placeholder="Essay Title"
                  value={essayTitle}
                  onChange={(e) => setEssayTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm font-medium bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div className="col-span-4">
                <input
                  type="text"
                  placeholder="Subtitle (optional)"
                  value={essaySubtitle}
                  onChange={(e) => setEssaySubtitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* Main Editor & AI Panel Container */}
          <div className="flex-1 flex">
            {/* Editor */}
            <div className="flex-1 p-6 flex flex-col">
              {/* Markdown Toolbar */}
              <div className="mb-3 flex items-center gap-2 p-2 bg-white/60 dark:bg-gray-800/60 rounded-lg border border-gray-200 dark:border-gray-600">
                <button
                  onClick={handleBold}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-700 dark:text-gray-300"
                  title="Bold (select text first)"
                >
                  <Bold size={18} />
                </button>
                <button
                  onClick={handleItalic}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-700 dark:text-gray-300"
                  title="Italic (select text first)"
                >
                  <Italic size={18} />
                </button>
                <button
                  onClick={handleUnderline}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-700 dark:text-gray-300"
                  title="Underline (select text first)"
                >
                  <Underline size={18} />
                </button>
                <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">
                  Select text and click to format
                </span>
              </div>

              {/* Textarea */}
              <textarea
                ref={textareaRef}
                value={essay}
                onChange={(e) => setEssay(e.target.value)}
                placeholder="Begin writing your essay here. Focus on clear, direct prose in the Hemingway tradition..."
                className="flex-1 w-full p-6 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none text-gray-800 dark:text-gray-100 leading-relaxed text-lg bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm shadow-inner"
                style={{ fontFamily: "'Crimson Text', Georgia, serif" }}
              />
            </div>

            {/* AI Suggestions Panel */}
            {showAIPanel && (
              <div className="w-96 border-l border-gray-200 dark:border-gray-700 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm flex flex-col">
                {/* Panel Header */}
                <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-indigo-50 dark:bg-indigo-900/30">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                      <Zap className="text-indigo-600" size={20} />
                      AI Suggestions
                    </h3>
                    <button
                      onClick={() => setShowAIPanel(false)}
                      className="text-gray-500 dark:text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:text-gray-300"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* Suggestion Type Tabs */}
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={() => handleGetAISuggestions('wordCutting')}
                      disabled={aiLoading}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        activeSuggestionType === 'wordCutting'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-indigo-100'
                      }`}
                    >
                      Cut Words
                    </button>
                    <button
                      onClick={() => handleGetAISuggestions('emDashes')}
                      disabled={aiLoading}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        activeSuggestionType === 'emDashes'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-indigo-100'
                      }`}
                    >
                      Em-Dashes
                    </button>
                    <button
                      onClick={() => handleGetAISuggestions('paragraphs')}
                      disabled={aiLoading}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        activeSuggestionType === 'paragraphs'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-indigo-100'
                      }`}
                    >
                      Paragraphs
                    </button>
                    <button
                      onClick={() => handleGetAISuggestions('styleGuide')}
                      disabled={aiLoading}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        activeSuggestionType === 'styleGuide'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-indigo-100'
                      }`}
                    >
                      Style
                    </button>
                  </div>
                </div>

                {/* Suggestions Content */}
                <div className="flex-1 overflow-y-auto p-4">
                  {aiLoading && (
                    <div className="flex flex-col items-center justify-center py-12">
                      <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-200 border-t-indigo-600 mb-4"></div>
                      <p className="text-gray-600 dark:text-gray-400 dark:text-gray-500 text-sm">Analyzing your essay...</p>
                    </div>
                  )}

                  {aiError && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={18} />
                        <div>
                          <p className="text-red-800 font-semibold text-sm">Error</p>
                          <p className="text-red-700 text-sm">{aiError}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {!aiLoading && !aiError && aiSuggestions && (
                    <div className="space-y-3">
                      {/* Word Cutting Suggestions */}
                      {activeSuggestionType === 'wordCutting' && aiSuggestions.suggestions && (
                        <>
                          <p className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-500 mb-4">
                            Click to remove suggested text from your essay:
                          </p>
                          {aiSuggestions.suggestions.map((suggestion, index) => (
                            <div key={index} className="bg-red-50 border border-red-200 rounded-lg p-3">
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <p className="text-sm text-gray-800 dark:text-gray-100 font-medium flex-1">
                                  "{suggestion.text}"
                                </p>
                                <button
                                  onClick={() => {
                                    setEssay(essay.replace(suggestion.text, ''));
                                    setUnsavedChanges(true);
                                  }}
                                  className="px-2 py-1 bg-red-600 text-white rounded text-xs font-semibold hover:bg-red-700"
                                >
                                  Remove
                                </button>
                              </div>
                              <p className="text-xs text-red-700">{suggestion.reason}</p>
                            </div>
                          ))}
                        </>
                      )}

                      {/* Em-Dash Suggestions */}
                      {activeSuggestionType === 'emDashes' && aiSuggestions.suggestions && (
                        <>
                          <p className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-500 mb-4">
                            Hemingway never used em-dashes. Here's how to fix them:
                          </p>
                          {aiSuggestions.suggestions.map((suggestion, index) => (
                            <div key={index} className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                              <div className="mb-2">
                                <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 font-semibold mb-1">Original:</p>
                                <p className="text-sm text-gray-800 dark:text-gray-100">{suggestion.original}</p>
                              </div>
                              <div className="mb-2">
                                <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 font-semibold mb-1">Fixed:</p>
                                <p className="text-sm text-green-800 font-medium">{suggestion.fixed}</p>
                              </div>
                              <button
                                onClick={() => {
                                  setEssay(essay.replace(suggestion.original, suggestion.fixed));
                                  setUnsavedChanges(true);
                                }}
                                className="w-full px-3 py-1 bg-blue-600 text-white rounded text-xs font-semibold hover:bg-blue-700"
                              >
                                Apply Fix
                              </button>
                              <p className="text-xs text-blue-700 mt-2">{suggestion.method}</p>
                            </div>
                          ))}
                        </>
                      )}

                      {/* Paragraph Suggestions */}
                      {activeSuggestionType === 'paragraphs' && aiSuggestions.suggestions && (
                        <>
                          <p className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-500 mb-4">
                            Paragraph structure suggestions:
                          </p>
                          {aiSuggestions.suggestions.map((suggestion, index) => (
                            <div key={index} className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                              <p className="text-sm text-gray-800 dark:text-gray-100 font-medium mb-1">
                                {suggestion.paragraph}...
                              </p>
                              <p className="text-xs text-amber-700 mb-2">
                                <span className="font-semibold">{suggestion.action}:</span> {suggestion.reason}
                              </p>
                            </div>
                          ))}
                        </>
                      )}

                      {/* Style Guide Suggestions */}
                      {activeSuggestionType === 'styleGuide' && aiSuggestions.suggestions && (
                        <>
                          <p className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-500 mb-4">
                            Style improvements for Hemingway-esque writing:
                          </p>
                          {aiSuggestions.suggestions.map((suggestion, index) => (
                            <div key={index} className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                              <p className="text-xs text-purple-600 font-semibold mb-2">{suggestion.rule}</p>
                              <div className="mb-2">
                                <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 font-semibold mb-1">Original:</p>
                                <p className="text-sm text-gray-800 dark:text-gray-100">{suggestion.original}</p>
                              </div>
                              <div className="mb-2">
                                <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 font-semibold mb-1">Better:</p>
                                <p className="text-sm text-green-800 font-medium">{suggestion.fixed}</p>
                              </div>
                              <button
                                onClick={() => {
                                  setEssay(essay.replace(suggestion.original, suggestion.fixed));
                                  setUnsavedChanges(true);
                                }}
                                className="w-full px-3 py-1 bg-purple-600 text-white rounded text-xs font-semibold hover:bg-purple-700"
                              >
                                Apply Suggestion
                              </button>
                            </div>
                          ))}
                        </>
                      )}

                      {/* Raw content fallback */}
                      {aiSuggestions.raw && (
                        <div className="bg-gray-50 border border-gray-200 dark:border-gray-700 rounded-lg p-3">
                          <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{aiSuggestions.raw}</pre>
                        </div>
                      )}
                    </div>
                  )}

                  {!aiLoading && !aiError && !aiSuggestions && (
                    <div className="text-center py-12">
                      <Zap className="mx-auto text-gray-300 mb-4" size={48} />
                      <p className="text-gray-500 dark:text-gray-400 dark:text-gray-500 text-sm">
                        Click a button above to get AI suggestions
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Info */}
          <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm border-t border-gray-200 dark:border-gray-700 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User size={18} className="text-indigo-600" />
                <span className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-500">
                  Signed in as: <span className="font-medium">{user.email}</span>
                </span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500">
                Multi-user essay platform powered by Supabase
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Dark Mode Toggle */}
      <DarkModeToggle />
    </div>
  );
}

export default HemingwaysDesk;
