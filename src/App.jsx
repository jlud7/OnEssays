import React, { useState, useEffect } from 'react';
import { AlertCircle, FileText, Zap, Layers, Plus, Minus, Copy, Check, Folder, FolderOpen, Save, Trash2, Edit2, X, Menu, ChevronRight, ChevronDown, Download, Upload, Dices, BookOpen, LogOut, User, PlusCircle, MoreVertical, Archive, Lightbulb, Bold, Italic, Underline, Quote } from 'lucide-react';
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

  // Highlighting State
  const [highlightedText, setHighlightedText] = useState(null);
  const [originalEditorHTML, setOriginalEditorHTML] = useState('');

  // Editor ref for WYSIWYG formatting
  const editorRef = React.useRef(null);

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

    // Update editor content
    if (editorRef.current) {
      editorRef.current.innerHTML = essayData.content || '';
    }
  };

  // Sync essay content to editor when it changes externally
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== essay) {
      // Only update if content actually changed and not from user input
      const currentContent = editorRef.current.innerHTML;
      if (currentContent !== essay && !unsavedChanges) {
        editorRef.current.innerHTML = essay;
      }
    }
  }, [essay]);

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

  // Word count calculation (strip HTML tags for accurate count)
  const getTextContent = (html) => {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return temp.textContent || temp.innerText || '';
  };
  const currentWordCount = essay.trim() ? getTextContent(essay).trim().split(/\s+/).filter(w => w.length > 0).length : 0;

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

  // WYSIWYG formatting functions
  const handleBold = () => {
    document.execCommand('bold', false, null);
    editorRef.current?.focus();
  };

  const handleItalic = () => {
    document.execCommand('italic', false, null);
    editorRef.current?.focus();
  };

  const handleUnderline = () => {
    document.execCommand('underline', false, null);
    editorRef.current?.focus();
  };

  const handleQuote = () => {
    document.execCommand('indent', false, null);
    editorRef.current?.focus();
  };

  // Handle content changes in contenteditable
  const handleEditorInput = () => {
    if (editorRef.current) {
      const content = editorRef.current.innerHTML;
      setEssay(content);
      setUnsavedChanges(true);
    }
  };

  // Highlight text in the editor
  const highlightTextInEditor = (textToHighlight, isParagraph = false) => {
    if (!editorRef.current || !textToHighlight) return;

    // Save current HTML before highlighting
    const currentHTML = editorRef.current.innerHTML;
    setOriginalEditorHTML(currentHTML);

    // Special handling for paragraph highlighting
    if (isParagraph) {
      const paragraphStart = textToHighlight.replace('...', '').trim();
      const textContent = editorRef.current.textContent;
      const paragraphIndex = textContent.indexOf(paragraphStart);

      if (paragraphIndex !== -1) {
        // Find the paragraph boundaries
        let startIndex = paragraphIndex;
        let endIndex = textContent.indexOf('\n\n', paragraphIndex);
        if (endIndex === -1) endIndex = textContent.length;

        // Find the previous paragraph break
        for (let i = paragraphIndex - 1; i >= 0; i--) {
          if (textContent[i] === '\n' && textContent[i-1] === '\n') {
            startIndex = i + 1;
            break;
          } else if (i === 0) {
            startIndex = 0;
          }
        }

        const fullParagraph = textContent.substring(startIndex, endIndex).trim();
        return highlightTextInEditor(fullParagraph, false);
      }
      return false;
    }

    // Create a text node walker to find text
    const walker = document.createTreeWalker(
      editorRef.current,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );

    const textNodes = [];
    let node;
    while (node = walker.nextNode()) {
      textNodes.push(node);
    }

    // Find and highlight matching text
    let highlighted = false;
    for (const textNode of textNodes) {
      const nodeText = textNode.nodeValue;
      const index = nodeText.indexOf(textToHighlight);

      if (index !== -1) {
        // Create highlighted span with animation
        const span = document.createElement('span');
        span.className = 'text-highlight editor-highlight';
        span.style.animation = 'highlightPulse 0.6s ease-out';

        // Split the text node
        const beforeText = nodeText.substring(0, index);
        const highlightedText = nodeText.substring(index, index + textToHighlight.length);
        const afterText = nodeText.substring(index + textToHighlight.length);

        const parentNode = textNode.parentNode;

        // Create new text nodes
        if (beforeText) {
          parentNode.insertBefore(document.createTextNode(beforeText), textNode);
        }

        span.appendChild(document.createTextNode(highlightedText));
        parentNode.insertBefore(span, textNode);

        if (afterText) {
          parentNode.insertBefore(document.createTextNode(afterText), textNode);
        }

        parentNode.removeChild(textNode);

        // Scroll the highlighted text into view
        span.scrollIntoView({ behavior: 'smooth', block: 'center' });

        highlighted = true;
        break; // Only highlight first occurrence
      }
    }

    return highlighted;
  };

  // Remove highlighting from the editor
  const removeHighlighting = () => {
    if (!editorRef.current) return;

    // Find all highlighted spans
    const highlightedSpans = editorRef.current.querySelectorAll('span.text-highlight, span.editor-highlight');

    highlightedSpans.forEach(span => {
      // Add fade-out animation before removing
      span.style.animation = 'highlightFade 0.3s ease-out reverse';

      setTimeout(() => {
        if (span.parentNode) {
          // Replace span with its text content
          const textNode = document.createTextNode(span.textContent);
          span.parentNode.replaceChild(textNode, span);

          // Normalize the editor to merge adjacent text nodes
          editorRef.current.normalize();
        }
      }, 200);
    });

    setHighlightedText(null);
  };

  // Handle hover on suggestions
  const handleSuggestionHover = (text, isEntering, isParagraph = false) => {
    if (isEntering) {
      setHighlightedText(text);
      highlightTextInEditor(text, isParagraph);
    } else {
      removeHighlighting();
      setHighlightedText(null);
    }
  };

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
      <div className={`${sidebarOpen ? 'w-80' : 'w-0'} md:relative absolute md:relative inset-y-0 left-0 z-50 transition-all duration-300 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-r border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden`}>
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
        <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 p-2 md:p-4 flex flex-col md:flex-row items-start md:items-center justify-between shadow-sm gap-2">
          <div className="flex items-center gap-2 md:gap-3 w-full md:w-auto">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 transition-colors"
              >
                <Menu size={24} />
              </button>
            )}
            <FileText className="text-indigo-600" size={24} md:size={28} />
            <h1 className="text-lg md:text-2xl font-serif font-bold text-gray-800 dark:text-gray-100">
              Hemingway's Desk
            </h1>
          </div>

          <div className="flex items-center gap-2 md:gap-4 w-full md:w-auto justify-between md:justify-end">
            <div className="text-xs md:text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
              <span className="font-medium text-gray-700 dark:text-gray-300">
                {currentWordCount} {currentWordCount === 1 ? 'word' : 'words'}
              </span>
              {unsavedChanges && (
                <span className="text-amber-600 font-medium hidden md:inline">• Unsaved</span>
              )}
            </div>
            <button
              onClick={() => setShowAIPanel(!showAIPanel)}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-base font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-md hover:shadow-lg flex items-center gap-1 md:gap-2 hidden md:flex"
            >
              <Zap size={16} className="md:hidden" />
              <Zap size={18} className="hidden md:block" />
              <span className="hidden md:inline">AI Assistant</span>
              <span className="md:hidden">AI</span>
            </button>
            <button
              onClick={() => handleSaveEssay(currentEssay?.folder || 'drafts')}
              disabled={saving}
              className="bg-indigo-600 text-white px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-base font-semibold hover:bg-indigo-700 disabled:bg-gray-400 transition-all shadow-md hover:shadow-lg flex items-center gap-1 md:gap-2"
            >
              <Save size={16} className="md:hidden" />
              <Save size={18} className="hidden md:block" />
              <span className="hidden md:inline">{saving ? 'Saving...' : 'Save'}</span>
            </button>
            <button
              onClick={handleSignOut}
              className="bg-red-500 text-white px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-base font-semibold hover:bg-red-600 transition-all shadow-md hover:shadow-lg flex items-center gap-1 md:gap-2 hidden md:flex"
            >
              <LogOut size={16} className="md:hidden" />
              <LogOut size={18} className="hidden md:block" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 flex flex-col">
          {/* Essay Metadata */}
          <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 p-2 md:p-4">
            <div className="grid grid-cols-12 gap-2 md:gap-3">
              <div className="col-span-3 md:col-span-2">
                <input
                  type="text"
                  placeholder="Vol"
                  value={essayVolume}
                  onChange={(e) => setEssayVolume(e.target.value)}
                  className="w-full px-2 md:px-3 py-1.5 md:py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-xs md:text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div className="col-span-3 md:col-span-2">
                <input
                  type="text"
                  placeholder="Num"
                  value={essayNumber}
                  onChange={(e) => setEssayNumber(e.target.value)}
                  className="w-full px-2 md:px-3 py-1.5 md:py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-xs md:text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div className="col-span-6 md:col-span-4">
                <input
                  type="text"
                  placeholder="Title"
                  value={essayTitle}
                  onChange={(e) => setEssayTitle(e.target.value)}
                  className="w-full px-2 md:px-3 py-1.5 md:py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-xs md:text-sm font-medium bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div className="col-span-12 md:col-span-4">
                <input
                  type="text"
                  placeholder="Subtitle (optional)"
                  value={essaySubtitle}
                  onChange={(e) => setEssaySubtitle(e.target.value)}
                  className="w-full px-2 md:px-3 py-1.5 md:py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-xs md:text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
            </div>
          </div>

          {/* Main Editor & AI Panel Container */}
          <div className="flex-1 flex">
            {/* Editor */}
            <div className="flex-1 p-3 md:p-6 flex flex-col">
              {/* Formatting Toolbar */}
              <div className="mb-3 flex flex-wrap items-center gap-1 md:gap-2 p-2 bg-white/60 dark:bg-gray-800/60 rounded-lg border border-gray-200 dark:border-gray-600">
                <button
                  onClick={handleBold}
                  className="p-1.5 md:p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-700 dark:text-gray-300"
                  title="Bold (select text first)"
                >
                  <Bold size={16} className="md:hidden" />
                  <Bold size={18} className="hidden md:block" />
                </button>
                <button
                  onClick={handleItalic}
                  className="p-1.5 md:p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-700 dark:text-gray-300"
                  title="Italic (select text first)"
                >
                  <Italic size={16} className="md:hidden" />
                  <Italic size={18} className="hidden md:block" />
                </button>
                <button
                  onClick={handleUnderline}
                  className="p-1.5 md:p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-700 dark:text-gray-300"
                  title="Underline (select text first)"
                >
                  <Underline size={16} className="md:hidden" />
                  <Underline size={18} className="hidden md:block" />
                </button>
                <button
                  onClick={handleQuote}
                  className="p-1.5 md:p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-700 dark:text-gray-300"
                  title="Quote/Indent (select text first)"
                >
                  <Quote size={16} className="md:hidden" />
                  <Quote size={18} className="hidden md:block" />
                </button>
                <span className="text-[10px] md:text-xs text-gray-500 dark:text-gray-400 ml-1 md:ml-2 hidden sm:inline">
                  Select text and click to format
                </span>
              </div>

              {/* WYSIWYG Editor */}
              <div
                ref={editorRef}
                contentEditable
                onInput={handleEditorInput}
                placeholder="Begin writing..."
                className="flex-1 w-full p-4 md:p-6 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none text-gray-800 dark:text-gray-100 leading-relaxed text-base md:text-lg bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm shadow-inner outline-none overflow-y-auto"
                style={{ fontFamily: "'Crimson Text', Georgia, serif" }}
                suppressContentEditableWarning={true}
              />
            </div>

            {/* AI Suggestions Panel */}
            {showAIPanel && (
              <div className="absolute md:relative inset-0 md:inset-auto md:w-96 z-40 border-l border-gray-200 dark:border-gray-700 bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm flex flex-col">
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
                            <div
                              key={index}
                              className="bg-red-50 border border-red-200 rounded-lg p-3 transition-all hover:border-red-400 hover:shadow-md cursor-pointer"
                              onMouseEnter={() => handleSuggestionHover(suggestion.text, true)}
                              onMouseLeave={() => handleSuggestionHover(suggestion.text, false)}
                            >
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <p className="text-sm text-gray-800 dark:text-gray-100 font-medium flex-1">
                                  "{suggestion.text}"
                                </p>
                                <button
                                  onClick={() => {
                                    removeHighlighting(); // Clear highlighting first
                                    setEssay(essay.replace(suggestion.text, ''));
                                    setUnsavedChanges(true);
                                  }}
                                  className="px-2 py-1 bg-red-600 text-white rounded text-xs font-semibold hover:bg-red-700"
                                >
                                  Remove
                                </button>
                              </div>
                              <p className="text-xs text-red-700">
                                {suggestion.reason}
                                {suggestion.wordsSaved && (
                                  <span className="ml-2 font-semibold">
                                    (-{suggestion.wordsSaved} {suggestion.wordsSaved === 1 ? 'word' : 'words'})
                                  </span>
                                )}
                              </p>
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
                            <div
                              key={index}
                              className="bg-blue-50 border border-blue-200 rounded-lg p-3 transition-all hover:border-blue-400 hover:shadow-md cursor-pointer"
                              onMouseEnter={() => handleSuggestionHover(suggestion.original, true)}
                              onMouseLeave={() => handleSuggestionHover(suggestion.original, false)}
                            >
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
                                  removeHighlighting(); // Clear highlighting first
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
                            <div
                              key={index}
                              className="bg-amber-50 border border-amber-200 rounded-lg p-3 transition-all hover:border-amber-400 hover:shadow-md cursor-pointer"
                              onMouseEnter={() => handleSuggestionHover(suggestion.paragraph, true, true)}
                              onMouseLeave={() => handleSuggestionHover(suggestion.paragraph, false, true)}
                            >
                              <p className="text-sm text-gray-800 dark:text-gray-100 font-medium mb-1">
                                {suggestion.paragraph}...
                              </p>
                              <p className="text-xs text-amber-700 mb-2">
                                <span className="font-semibold uppercase">{suggestion.action}:</span> {suggestion.reason}
                              </p>
                              {suggestion.location && (
                                <p className="text-xs text-amber-600 italic">
                                  Location: {suggestion.location}
                                </p>
                              )}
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
                            <div
                              key={index}
                              className="bg-purple-50 border border-purple-200 rounded-lg p-3 transition-all hover:border-purple-400 hover:shadow-md cursor-pointer"
                              onMouseEnter={() => handleSuggestionHover(suggestion.original, true)}
                              onMouseLeave={() => handleSuggestionHover(suggestion.original, false)}
                            >
                              <div className="flex items-start justify-between mb-2">
                                <p className="text-xs text-purple-600 font-semibold uppercase">{suggestion.rule}</p>
                                {suggestion.severity && (
                                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                                    suggestion.severity === 'HIGH' ? 'bg-red-100 text-red-700' :
                                    suggestion.severity === 'MEDIUM' ? 'bg-amber-100 text-amber-700' :
                                    'bg-green-100 text-green-700'
                                  }`}>
                                    {suggestion.severity}
                                  </span>
                                )}
                              </div>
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
                                  removeHighlighting(); // Clear highlighting first
                                  setEssay(essay.replace(suggestion.original, suggestion.fixed));
                                  setUnsavedChanges(true);
                                }}
                                className="w-full px-3 py-1 bg-purple-600 text-white rounded text-xs font-semibold hover:bg-purple-700"
                              >
                                Apply Suggestion
                              </button>
                              {suggestion.issue && (
                                <p className="text-xs text-purple-700 mt-2">
                                  Issue: {suggestion.issue}
                                </p>
                              )}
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
          <div className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm border-t border-gray-200 dark:border-gray-700 p-2 md:p-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-1 md:gap-0">
              <div className="flex items-center gap-2">
                <User size={16} className="text-indigo-600 md:hidden" />
                <User size={18} className="text-indigo-600 hidden md:block" />
                <span className="text-xs md:text-sm text-gray-600 dark:text-gray-400 dark:text-gray-500">
                  Signed in as: <span className="font-medium">{user.email}</span>
                </span>
              </div>
              <p className="text-xs md:text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500 hidden md:block">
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
