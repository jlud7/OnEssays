import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, FileText, Zap, Layers, Plus, Minus, Copy, Check, Folder, FolderOpen, Save, Trash2, Edit2, X, Menu, ChevronRight, ChevronDown, Download, Upload, Dices, BookOpen, LogOut, User, PlusCircle, MoreVertical, Archive, Lightbulb, Bold, Italic, Underline, Quote, Type, Volume2, VolumeX, Pause, Play, MessageCircle, Send, Sparkles, Clock, BarChart3 } from 'lucide-react';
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
  const [showTargetWordCount, setShowTargetWordCount] = useState(false);
  const [editingTarget, setEditingTarget] = useState(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  // AI Suggestions State
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);
  const [activeSuggestionType, setActiveSuggestionType] = useState('smartEdit');
  const [appliedSuggestions, setAppliedSuggestions] = useState(new Set());
  const [loadingProgress, setLoadingProgress] = useState(0);

  // New state for comprehensive suggestions and filtering
  const [comprehensiveSuggestions, setComprehensiveSuggestions] = useState(null);
  const [suggestionFilter, setSuggestionFilter] = useState('all'); // 'all', 'cut', 'em-dash', 'paragraph', 'style'

  // Highlighting State
  const [highlightedText, setHighlightedText] = useState(null);
  const [originalEditorHTML, setOriginalEditorHTML] = useState('');

  // Selection Assistant State
  const [selectedText, setSelectedText] = useState('');
  const [selectionPosition, setSelectionPosition] = useState(null);
  const [selectionSuggestions, setSelectionSuggestions] = useState(null);
  const [selectionLoading, setSelectionLoading] = useState(false);
  const [selectionPrompt, setSelectionPrompt] = useState('');
  const [showSelectionPrompt, setShowSelectionPrompt] = useState(false);

  // Text-to-Speech State
  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsAudioUrl, setTtsAudioUrl] = useState(null);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [ttsError, setTtsError] = useState(null);
  const [selectedVoice, setSelectedVoice] = useState('English_CaptivatingStoryteller');
  const [showTtsPlayer, setShowTtsPlayer] = useState(false);
  const audioRef = useRef(null);

  // Available TTS voices
  const ttsVoices = [
    { id: 'English_CaptivatingStoryteller', name: 'Storyteller', description: 'Warm, engaging narrator' },
    { id: 'English_Trustworth_Man', name: 'Trustworthy', description: 'Confident male voice' },
    { id: 'English_CalmWoman', name: 'Calm', description: 'Soothing female voice' },
    { id: 'English_Deep-VoicedGentleman', name: 'Deep Gentleman', description: 'Rich, deep male voice' },
    { id: 'English_WiseScholar', name: 'Scholar', description: 'Thoughtful, intellectual' },
    { id: 'English_ConfidentWoman', name: 'Confident', description: 'Strong, assured female' },
  ];

  // Conversational AI Chat State
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Editor ref for WYSIWYG formatting
  const editorRef = useRef(null);
  const selectionToolbarRef = useRef(null);

  // Font selection state
  const [selectedFont, setSelectedFont] = useState('Spectral');

  // Available fonts - Premium literary typography
  const fonts = [
    { name: 'Spectral', family: "'Spectral', Georgia, serif", description: 'Optimized for long-form reading' },
    { name: 'Cormorant', family: "'Cormorant Garamond', Garamond, serif", description: 'Elegant, high-contrast display' },
    { name: 'Alegreya', family: "'Alegreya', Georgia, serif", description: 'Award-winning, excellent rhythm' },
    { name: 'Source Serif', family: "'Source Serif 4', Georgia, serif", description: 'Variable, exceptional readability' },
    { name: 'Literata', family: "'Literata', Georgia, serif", description: 'Designed for Google Books' },
    { name: 'Playfair', family: "'Playfair Display', Georgia, serif", description: 'Dramatic headlines & body' },
    { name: 'Fraunces', family: "'Fraunces', Georgia, serif", description: 'Wonky, expressive soft serif' },
  ];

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

  // Track unsaved changes and clear cached suggestions
  useEffect(() => {
    if (essay.trim() || essayTitle.trim() || essayVolume.trim() || essayNumber.trim() || essaySubtitle.trim()) {
      setUnsavedChanges(true);
      // Clear cached comprehensive suggestions when essay changes
      // This ensures suggestions stay fresh and relevant
      setComprehensiveSuggestions(null);
    }
  }, [essay, essayTitle, essayVolume, essayNumber, essaySubtitle, targetWordCount]);

  // Helper function to strip HTML tags for accurate word count
  const getTextContent = (html) => {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    return temp.textContent || temp.innerText || '';
  };

  // Auto-save every 30 seconds if there are unsaved changes
  useEffect(() => {
    if (!unsavedChanges || !essayTitle.trim() || !currentEssay) return;

    const autoSaveInterval = setInterval(() => {
      handleSaveEssay(currentEssay.folder);
    }, 30000); // 30 seconds

    return () => clearInterval(autoSaveInterval);
  }, [unsavedChanges, essayTitle, currentEssay]);

  // Click-away detection for selection toolbar
  useEffect(() => {
    const handleClickAway = (e) => {
      if (!selectionToolbarRef.current || !selectionPosition) return;

      // Don't close if clicking inside the toolbar
      if (selectionToolbarRef.current.contains(e.target)) return;

      // Don't close if clicking inside the editor (might be making a new selection)
      if (editorRef.current?.contains(e.target)) return;

      // Close the toolbar
      setSelectedText('');
      setSelectionPosition(null);
      setSelectionSuggestions(null);
      setShowSelectionPrompt(false);
      setSelectionPrompt('');
      window.getSelection().removeAllRanges();
    };

    if (selectionPosition) {
      document.addEventListener('mousedown', handleClickAway);
      return () => document.removeEventListener('mousedown', handleClickAway);
    }
  }, [selectionPosition]);

  // Save essay function
  const handleSaveEssay = async (folder = 'drafts') => {
    if (!essayTitle.trim()) {
      alert('Please add a title before saving');
      return;
    }

    setSaving(true);
    try {
      // Get word count from editor content (strip HTML tags for accurate count)
      const wordCount = essay.trim() ? getTextContent(essay).trim().split(/\s+/).filter(w => w.length > 0).length : 0;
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
    setShowTargetWordCount(!!essayData.target_word_count);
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
    setShowTargetWordCount(false);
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

    // For sub-buttons, if we already have comprehensive suggestions, just filter them
    if (suggestionType !== 'smartEdit' && comprehensiveSuggestions && comprehensiveSuggestions.suggestions) {
      // Toggle functionality: if clicking the same button, show all suggestions
      if (activeSuggestionType === suggestionType) {
        setActiveSuggestionType('smartEdit');
        setSuggestionFilter('all');
        setAiSuggestions({ suggestions: comprehensiveSuggestions.suggestions, statistics: comprehensiveSuggestions.statistics });
        return;
      }

      setActiveSuggestionType(suggestionType);
      setShowAIPanel(true); // Ensure panel stays open
      setSuggestionFilter(suggestionType === 'wordCutting' ? 'cut' :
                         suggestionType === 'additions' ? 'addition' :
                         suggestionType === 'paragraphs' ? 'paragraph' :
                         suggestionType === 'styleGuide' ? 'style' : 'all');

      // Filter the comprehensive suggestions based on type
      const filtered = comprehensiveSuggestions.suggestions.filter(s => {
        if (suggestionType === 'wordCutting') return s.type === 'cut';
        if (suggestionType === 'additions') {
          // Additions include both:
          // 1. Explicit "expansion" type suggestions
          // 2. Style suggestions where the fixed text is longer than original
          return s.type === 'expansion' ||
                 (s.type === 'style' && s.original && s.fixed && s.fixed.length > s.original.length);
        }
        if (suggestionType === 'paragraphs') return s.type === 'paragraph';
        if (suggestionType === 'styleGuide') return s.type === 'style';
        return true;
      });

      console.log('Filtering suggestions:', {
        suggestionType,
        totalSuggestions: comprehensiveSuggestions.suggestions.length,
        filteredCount: filtered.length,
        sampleTypes: comprehensiveSuggestions.suggestions.slice(0, 5).map(s => s.type)
      });

      setAiSuggestions({ suggestions: filtered, statistics: comprehensiveSuggestions.statistics });
      return;
    }

    // For Smart Edit or when we don't have cached suggestions, make API call
    setAiLoading(true);
    setAiError(null);
    setActiveSuggestionType(suggestionType);
    setShowAIPanel(true);
    setAppliedSuggestions(new Set());
    setLoadingProgress(0);
    setSuggestionFilter('all');

    // Simulate progress for better UX
    const progressInterval = setInterval(() => {
      setLoadingProgress(prev => {
        if (prev >= 90) return prev;
        return prev + Math.random() * 10;
      });
    }, 500);

    try {
      // Always call smartEdit for comprehensive analysis
      const apiSuggestionType = suggestionType === 'smartEdit' ? 'smartEdit' : suggestionType;

      const response = await fetch('/api/ai-suggestions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          essay: essay,
          suggestionType: apiSuggestionType,
          targetWordCount: targetWordCount
        })
      });

      if (!response.ok) {
        let errorMessage = 'Failed to get suggestions';
        try {
          const error = await response.json();
          errorMessage = error.error || errorMessage;
        } catch (e) {
          // If response isn't JSON, try to get text
          errorMessage = await response.text() || `HTTP ${response.status} error`;
        }
        console.error('API Error:', errorMessage, 'Status:', response.status);
        throw new Error(errorMessage);
      }

      let data;
      try {
        const responseText = await response.text();
        console.log('Raw API Response:', responseText.substring(0, 500)); // Log first 500 chars
        data = JSON.parse(responseText);
        console.log('Parsed data structure:', {
          hasSuggestions: !!data.suggestions,
          suggestionsIsArray: Array.isArray(data.suggestions),
          hasRaw: !!data.raw,
          dataKeys: Object.keys(data)
        });
      } catch (parseError) {
        console.error('Failed to parse API response:', parseError);
        throw new Error('Invalid response format from API');
      }

      setLoadingProgress(100);

      // Add delay for smooth transition
      setTimeout(() => {
        // Store comprehensive suggestions if this is a smartEdit call
        if (suggestionType === 'smartEdit') {
          setComprehensiveSuggestions(data);
        }

        console.log('Setting aiSuggestions to:', data);
        setAiSuggestions(data);
        setAiLoading(false);
        setLoadingProgress(0);
      }, 800);
    } catch (error) {
      console.error('AI error:', error);
      setAiError(error.message);
      setAiLoading(false);
      setLoadingProgress(0);
    } finally {
      clearInterval(progressInterval);
    }
  };

  // Apply a suggestion with animation
  const applySuggestion = (original, fixed, suggestionId, action = null) => {
    removeHighlighting();

    let updatedEssay = essay;

    // Handle paragraph suggestions with specific actions
    if (action) {
      const paragraphStart = original.replace('...', '').trim();

      switch (action) {
        case 'split':
          // Split paragraph at indicated location
          // For now, we'll add a double line break in the middle of the paragraph
          const splitIndex = Math.floor(paragraphStart.length / 2);
          const beforeSplit = paragraphStart.substring(0, splitIndex);
          const afterSplit = paragraphStart.substring(splitIndex);
          updatedEssay = essay.replace(paragraphStart, beforeSplit + '\n\n' + afterSplit);
          break;

        case 'combine':
          // Find and combine with next paragraph
          const paragraphPattern = new RegExp(paragraphStart.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\n\\n\\s*', 'g');
          updatedEssay = essay.replace(paragraphPattern, paragraphStart + ' ');
          break;

        case 'isolate':
          // Add extra line breaks around the paragraph for emphasis
          updatedEssay = essay.replace(paragraphStart, '\n\n' + paragraphStart + '\n\n');
          break;

        case 'expand':
          // For now, just mark as applied without changes (user needs to manually expand)
          break;

        default:
          break;
      }
    } else {
      // Regular replacements and deletions
      if (fixed === null || fixed === '') {
        // For deletions
        updatedEssay = essay.replace(original, '');
      } else {
        // For replacements
        updatedEssay = essay.replace(original, fixed);
      }
    }

    // Update state
    setEssay(updatedEssay);
    setUnsavedChanges(true);

    // Directly update the editor content to ensure it reflects the changes
    if (editorRef.current) {
      editorRef.current.innerHTML = updatedEssay;
    }

    // Track applied suggestions for visual feedback
    setAppliedSuggestions(prev => new Set([...prev, suggestionId]));
  };

  // Batch apply all suggestions
  const applyAllSuggestions = () => {
    if (!aiSuggestions?.suggestions) return;

    let updatedEssay = essay;
    const newAppliedSuggestions = new Set(appliedSuggestions);

    aiSuggestions.suggestions.forEach((suggestion, index) => {
      const suggestionId = `${activeSuggestionType}-${index}`;
      if (!appliedSuggestions.has(suggestionId)) {
        // Skip paragraph suggestions in batch apply (they need manual review)
        if (suggestion.type === 'paragraph' || suggestion.action) {
          // Don't apply paragraph suggestions in batch
          return;
        }

        if (suggestion.fixed === null || suggestion.fixed === '') {
          updatedEssay = updatedEssay.replace(suggestion.original || suggestion.text, '');
        } else if (suggestion.fixed) {
          updatedEssay = updatedEssay.replace(suggestion.original || suggestion.text, suggestion.fixed);
        }
        newAppliedSuggestions.add(suggestionId);
      }
    });

    setEssay(updatedEssay);
    setUnsavedChanges(true);
    setAppliedSuggestions(newAppliedSuggestions);

    // Directly update the editor content to ensure it reflects the changes
    if (editorRef.current) {
      editorRef.current.innerHTML = updatedEssay;
    }

    removeHighlighting();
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

  // Word count calculation (uses getTextContent helper defined above)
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

  // Save selection state
  const savedSelection = React.useRef(null);

  // Save current selection
  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      savedSelection.current = selection.getRangeAt(0);
    }
  };

  // Restore saved selection
  const restoreSelection = () => {
    const selection = window.getSelection();
    if (savedSelection.current) {
      selection.removeAllRanges();
      selection.addRange(savedSelection.current);
    }
  };

  // WYSIWYG formatting functions
  const handleBold = () => {
    restoreSelection();
    document.execCommand('bold', false, null);
    editorRef.current?.focus();
    saveSelection();
  };

  const handleItalic = () => {
    restoreSelection();
    document.execCommand('italic', false, null);
    editorRef.current?.focus();
    saveSelection();
  };

  const handleUnderline = () => {
    restoreSelection();
    document.execCommand('underline', false, null);
    editorRef.current?.focus();
    saveSelection();
  };

  const handleQuote = () => {
    restoreSelection();
    document.execCommand('indent', false, null);
    editorRef.current?.focus();
    saveSelection();
  };

  // Handle content changes in contenteditable
  const handleEditorInput = () => {
    if (editorRef.current) {
      const content = editorRef.current.innerHTML;
      setEssay(content);
      setUnsavedChanges(true);
    }
  };

  // Handle paste to strip formatting
  const handlePaste = (e) => {
    e.preventDefault();

    // Get plain text from clipboard
    const text = e.clipboardData.getData('text/plain');

    // Insert text at cursor position
    const selection = window.getSelection();
    if (!selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    range.deleteContents();

    // Create a text node with the plain text
    const textNode = document.createTextNode(text);
    range.insertNode(textNode);

    // Move cursor to end of inserted text
    range.setStartAfter(textNode);
    range.setEndAfter(textNode);
    selection.removeAllRanges();
    selection.addRange(range);

    // Trigger input event to save changes
    handleEditorInput();
  };

  // Handle enter key for proper paragraph spacing
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();

      const selection = window.getSelection();
      if (!selection.rangeCount) return;

      const range = selection.getRangeAt(0);

      // Create two line breaks for paragraph spacing
      const br1 = document.createElement('br');
      const br2 = document.createElement('br');

      range.deleteContents();
      range.insertNode(br2);
      range.insertNode(br1);

      // Move cursor after the breaks
      range.setStartAfter(br2);
      range.setEndAfter(br2);
      selection.removeAllRanges();
      selection.addRange(range);

      // Trigger input event to save changes
      handleEditorInput();
    }
  };

  // Handle text selection in editor
  const handleTextSelection = () => {
    const selection = window.getSelection();
    const text = selection.toString().trim();

    if (text && text.length > 0 && editorRef.current?.contains(selection.anchorNode)) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      setSelectedText(text);
      setSelectionPosition({
        top: rect.top + window.scrollY,
        left: rect.left + window.scrollX + rect.width / 2
      });

      // Reset suggestions when new text is selected
      setSelectionSuggestions(null);
      setShowSelectionPrompt(false);
    } else if (!text) {
      // Only clear if there's truly no selection
      // This prevents clearing when clicking inside the toolbar
      const clickedToolbar = selectionToolbarRef.current?.contains(document.activeElement);
      if (!clickedToolbar) {
        setSelectedText('');
        setSelectionPosition(null);
        setSelectionSuggestions(null);
        setShowSelectionPrompt(false);
        setSelectionPrompt('');
      }
    }
  };

  // Get AI suggestions for selected text
  const getSelectionSuggestions = async (text) => {
    setSelectionLoading(true);
    try {
      const response = await fetch('/api/selection-assist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          selectedText: text,
          context: essay,
          suggestionType: 'alternatives'
        })
      });

      if (response.ok) {
        const data = await response.json();
        // Backend now returns an array of strings directly
        setSelectionSuggestions(data.alternatives || []);
      }
    } catch (error) {
      console.error('Selection suggestion error:', error);
    } finally {
      setSelectionLoading(false);
    }
  };

  // Apply selected suggestion
  const applySelectionSuggestion = (suggestion) => {
    if (editorRef.current && selectedText) {
      const updatedEssay = essay.replace(selectedText, suggestion);
      setEssay(updatedEssay);
      setUnsavedChanges(true);

      if (editorRef.current) {
        editorRef.current.innerHTML = updatedEssay;
      }

      // Close the popup immediately
      setSelectedText('');
      setSelectionPosition(null);
      setSelectionSuggestions(null);
      setShowSelectionPrompt(false);
      setSelectionPrompt('');
      window.getSelection().removeAllRanges();
    }
  };

  // Handle selection prompt submission
  const handleSelectionPromptSubmit = async () => {
    if (!selectionPrompt.trim() || !selectedText) return;

    setSelectionLoading(true);
    try {
      const response = await fetch('/api/selection-assist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          selectedText: selectedText,
          context: essay,
          suggestionType: 'question',
          prompt: selectionPrompt
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.response) {
          // Show the AI response in the selection toolbar
          setSelectionSuggestions([{
            text: data.response,
            type: 'response'
          }]);
        }
      }
    } catch (error) {
      console.error('Selection prompt error:', error);
    } finally {
      setSelectionLoading(false);
      setSelectionPrompt('');
    }
  };

  // Text-to-Speech Functions
  const handleReadAloud = async (text) => {
    if (!text) return;
    
    setTtsLoading(true);
    setTtsError(null);
    setShowTtsPlayer(true);
    
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: text,
          voice: selectedVoice
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate speech');
      }

      const data = await response.json();
      
      if (data.audioUrl) {
        setTtsAudioUrl(data.audioUrl);
        // Auto-play when ready
        if (audioRef.current) {
          audioRef.current.src = data.audioUrl;
          audioRef.current.play();
          setTtsPlaying(true);
        }
      } else {
        throw new Error('No audio URL received');
      }
    } catch (error) {
      console.error('TTS error:', error);
      setTtsError(error.message);
    } finally {
      setTtsLoading(false);
    }
  };

  const toggleTtsPlayback = () => {
    if (audioRef.current) {
      if (ttsPlaying) {
        audioRef.current.pause();
        setTtsPlaying(false);
      } else {
        audioRef.current.play();
        setTtsPlaying(true);
      }
    }
  };

  const closeTtsPlayer = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setShowTtsPlayer(false);
    setTtsAudioUrl(null);
    setTtsPlaying(false);
    setTtsError(null);
  };

  // Read entire essay aloud
  const handleReadEssayAloud = () => {
    const textContent = getTextContent(essay);
    if (textContent.trim()) {
      handleReadAloud(textContent);
    }
  };

  // Conversational AI Chat Functions
  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;
    
    const userMessage = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setChatLoading(true);
    
    try {
      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userMessage,
          essay: essay,
          essayTitle: essayTitle,
          chatHistory: chatMessages.slice(-10) // Last 10 messages for context
        })
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      const data = await response.json();
      
      setChatMessages(prev => [...prev, { 
        role: 'assistant', 
        content: data.response,
        suggestions: data.suggestions || []
      }]);
    } catch (error) {
      console.error('Chat error:', error);
      setChatMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Sorry, I encountered an error. Please try again.',
        isError: true
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  const applyChatSuggestion = (suggestion) => {
    if (suggestion.original && suggestion.replacement !== undefined) {
      const updatedEssay = essay.replace(suggestion.original, suggestion.replacement);
      setEssay(updatedEssay);
      setUnsavedChanges(true);
      if (editorRef.current) {
        editorRef.current.innerHTML = updatedEssay;
      }
    }
  };

  // Scroll chat to bottom when new messages arrive
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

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
      <div className="min-h-screen bg-parchment-100 dark:bg-ink-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-amber-200 border-t-amber-600 mx-auto mb-4"></div>
          <p className="text-ink-600 dark:text-parchment-400" style={{ fontFamily: 'var(--font-ui)' }}>Loading...</p>
        </div>
      </div>
    ) : (
      <AuthComponent onAuthSuccess={setUser} />
    );
  }

  return (
    <div className="min-h-screen bg-parchment-100 dark:bg-ink-900 flex transition-colors font-ui" style={{ fontFamily: 'var(--font-ui)' }}>
      {/* Sidebar */}
      {/* Backdrop for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-ink-900/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className={`${sidebarOpen ? 'w-[85vw] sm:w-80' : 'w-0'} fixed md:relative inset-y-0 left-0 z-50 transition-all duration-300 bg-parchment-50/95 dark:bg-ink-800/95 backdrop-blur-sm border-r border-parchment-300 dark:border-ink-700 flex flex-col overflow-hidden`}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-parchment-300 dark:border-ink-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-ink-800 dark:text-parchment-100" style={{ fontFamily: 'var(--font-ui)' }}>Your Essays</h2>
            <div className="flex items-center gap-2">
              <DarkModeToggle />
              <button
                onClick={() => setSidebarOpen(false)}
                className="text-ink-500 dark:text-parchment-400 hover:text-ink-700 dark:hover:text-parchment-200 transition-colors p-1 hover:bg-parchment-200 dark:hover:bg-ink-700 rounded"
                title="Close sidebar"
              >
                <X size={20} />
              </button>
            </div>
          </div>
          <button
            onClick={handleNewEssay}
            className="w-full bg-gradient-to-r from-amber-500 to-amber-600 text-white px-4 py-2.5 rounded-lg font-semibold hover:from-amber-600 hover:to-amber-700 transition-all shadow-literary hover:shadow-literary-lg flex items-center justify-center gap-2"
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
                          <div className="flex items-center gap-1">
                            <p className="text-[10px] text-gray-400 dark:text-gray-500">
                              {essayItem.word_count} words
                            </p>
                            <Check size={12} className="text-green-500" />
                          </div>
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
                          <div className="flex items-center gap-1">
                            <p className="text-[10px] text-gray-400 dark:text-gray-500">
                              {essayItem.word_count} words
                            </p>
                            <Check size={12} className="text-green-500" />
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveEssay(essayItem.id, 'ideas');
                            }}
                            className="p-1 text-gray-400 dark:text-gray-500 hover:text-yellow-600 transition-colors"
                            title="Move to Ideas"
                          >
                            <Lightbulb size={12} />
                          </button>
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
                          <div className="flex items-center gap-1">
                            <p className="text-[10px] text-gray-400 dark:text-gray-500">
                              {essayItem.word_count} words
                            </p>
                            <Check size={12} className="text-green-500" />
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveEssay(essayItem.id, 'ideas');
                            }}
                            className="p-1 text-gray-400 dark:text-gray-500 hover:text-yellow-600 transition-colors"
                            title="Move to Ideas"
                          >
                            <Lightbulb size={12} />
                          </button>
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
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="bg-parchment-50/90 dark:bg-ink-800/90 backdrop-blur-sm border-b border-parchment-300 dark:border-ink-700 p-2.5 sm:p-3 md:p-4 flex flex-col md:flex-row items-start md:items-center justify-between shadow-literary gap-2">
          <div className="flex items-center gap-2 md:gap-3 w-full md:w-auto">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-ink-600 dark:text-parchment-400 hover:text-amber-600 transition-colors"
              >
                <Menu size={24} />
              </button>
            )}
            <BookOpen className="text-amber-600" size={22} />
            <h1 className="text-base sm:text-lg md:text-2xl font-bold text-ink-800 dark:text-parchment-100" style={{ fontFamily: "'Playfair Display', serif" }}>
              Hemingway's Desk
            </h1>
          </div>

          <div className="flex items-center gap-2 md:gap-4 w-full md:w-auto justify-between md:justify-end">
            <div className="text-xs md:text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
              {!showTargetWordCount ? (
                <>
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {currentWordCount} {currentWordCount === 1 ? 'word' : 'words'}
                  </span>
                  <button
                    onClick={() => {
                      setShowTargetWordCount(true);
                      setEditingTarget(true);
                    }}
                    className="text-xs text-indigo-600 hover:text-indigo-700 font-medium hidden md:inline"
                  >
                    Add Target
                  </button>
                </>
              ) : editingTarget ? (
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {currentWordCount} /
                  </span>
                  <input
                    type="number"
                    list="wordCountTargets"
                    value={targetWordCount}
                    onChange={(e) => setTargetWordCount(parseInt(e.target.value) || 500)}
                    onBlur={() => setEditingTarget(false)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setEditingTarget(false);
                      }
                    }}
                    className="w-20 px-2 py-1 border border-indigo-300 rounded focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-xs bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    autoFocus
                  />
                  <datalist id="wordCountTargets">
                    {Array.from({ length: 20 }, (_, i) => (i + 1) * 50).map(num => (
                      <option key={num} value={num}>{num}</option>
                    ))}
                  </datalist>
                  <span className="font-medium text-gray-700 dark:text-gray-300">words</span>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {currentWordCount}
                  </span>
                  <button
                    onClick={() => setEditingTarget(true)}
                    className="font-medium text-gray-700 dark:text-gray-300 hover:text-indigo-600"
                  >
                    / {targetWordCount}
                  </button>
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {currentWordCount === 1 && targetWordCount === 1 ? 'word' : 'words'}
                  </span>
                </div>
              )}
              {unsavedChanges && (
                <span className="text-amber-600 font-medium hidden md:inline">• Unsaved</span>
              )}
            </div>
            <button
              onClick={() => setShowAIPanel(!showAIPanel)}
              className="bg-gradient-to-r from-amber-500 to-amber-600 text-white px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-semibold hover:from-amber-600 hover:to-amber-700 transition-all shadow-literary hover:shadow-literary-lg flex items-center gap-1 md:gap-2"
            >
              <Sparkles size={14} className="md:hidden" />
              <Sparkles size={18} className="hidden md:block" />
              <span className="hidden sm:inline">AI Partner</span>
              <span className="sm:hidden">AI</span>
            </button>
            <button
              onClick={() => handleSaveEssay(currentEssay?.folder || 'drafts')}
              disabled={saving}
              className="bg-teal-600 text-white px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-semibold hover:bg-teal-700 disabled:bg-ink-400 transition-all shadow-literary hover:shadow-literary-lg flex items-center gap-1 md:gap-2"
            >
              <Save size={14} className="md:hidden" />
              <Save size={18} className="hidden md:block" />
              <span className="hidden sm:inline">{saving ? 'Saving...' : 'Save'}</span>
            </button>
            <button
              onClick={handleSignOut}
              className="bg-ink-600 dark:bg-ink-500 text-parchment-100 px-2 md:px-3 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-semibold hover:bg-ink-700 dark:hover:bg-ink-400 transition-all shadow-literary flex items-center gap-1"
              title="Sign Out"
            >
              <LogOut size={14} className="md:hidden" />
              <LogOut size={18} className="hidden md:block" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Essay Metadata */}
          <div className="bg-parchment-50/60 dark:bg-ink-800/60 backdrop-blur-sm border-b border-parchment-300 dark:border-ink-700 p-2 md:p-4">
            <div className="grid grid-cols-12 gap-2 md:gap-3">
              <div className="col-span-2 md:col-span-1">
                <input
                  type="text"
                  list="volumeOptions"
                  placeholder="Vol"
                  value={essayVolume}
                  onChange={(e) => setEssayVolume(e.target.value)}
                  className="w-full px-2 md:px-3 py-1.5 md:py-2 border border-parchment-300 dark:border-ink-600 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-xs md:text-sm bg-parchment-50 dark:bg-ink-700 text-ink-800 dark:text-parchment-100"
                />
                <datalist id="volumeOptions">
                  {Array.from({ length: 25 }, (_, i) => i + 1).map(num => (
                    <option key={num} value={num}>{toRoman(num)}</option>
                  ))}
                </datalist>
              </div>
              <div className="col-span-2 md:col-span-1">
                <input
                  type="text"
                  list="numberOptions"
                  placeholder="Num"
                  value={essayNumber}
                  onChange={(e) => setEssayNumber(e.target.value)}
                  className="w-full px-2 md:px-3 py-1.5 md:py-2 border border-parchment-300 dark:border-ink-600 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-xs md:text-sm bg-parchment-50 dark:bg-ink-700 text-ink-800 dark:text-parchment-100"
                />
                <datalist id="numberOptions">
                  {Array.from({ length: 100 }, (_, i) => i + 1).map(num => (
                    <option key={num} value={num}>{num}</option>
                  ))}
                </datalist>
              </div>
              <div className="col-span-8 md:col-span-6">
                <input
                  type="text"
                  placeholder="Title"
                  value={essayTitle}
                  onChange={(e) => setEssayTitle(e.target.value)}
                  className="w-full px-2 md:px-3 py-1.5 md:py-2 border border-parchment-300 dark:border-ink-600 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-xs md:text-sm font-medium bg-parchment-50 dark:bg-ink-700 text-ink-800 dark:text-parchment-100"
                />
              </div>
              <div className="col-span-12 md:col-span-4">
                <input
                  type="text"
                  placeholder="Subtitle (optional)"
                  value={essaySubtitle}
                  onChange={(e) => setEssaySubtitle(e.target.value)}
                  className="w-full px-2 md:px-3 py-1.5 md:py-2 border border-parchment-300 dark:border-ink-600 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-xs md:text-sm bg-parchment-50 dark:bg-ink-700 text-ink-800 dark:text-parchment-100"
                />
              </div>
            </div>
          </div>

          {/* Main Editor & AI Panel Container */}
          <div className="flex-1 flex min-h-0 overflow-hidden">
            {/* Editor */}
            <div className="flex-1 p-2 sm:p-4 md:p-6 flex flex-col min-h-0 overflow-hidden">
              {/* Formatting Toolbar */}
              <div className="mb-2 sm:mb-3 flex flex-wrap items-center gap-1 md:gap-2 p-1.5 sm:p-2 bg-parchment-50/60 dark:bg-ink-800/60 rounded-lg border border-parchment-300 dark:border-ink-600">
                {/* Font Selector */}
                <div className="flex items-center gap-1.5 mr-1 md:mr-2 pr-2 md:pr-3 border-r border-parchment-400 dark:border-ink-600">
                  <Type size={16} className="text-ink-500 dark:text-parchment-400 md:hidden" />
                  <Type size={18} className="text-ink-500 dark:text-parchment-400 hidden md:block" />
                  <select
                    value={selectedFont}
                    onChange={(e) => setSelectedFont(e.target.value)}
                    className="text-xs md:text-sm py-1 px-1.5 md:px-2 bg-parchment-50 dark:bg-ink-700 border border-parchment-300 dark:border-ink-600 rounded text-ink-700 dark:text-parchment-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none cursor-pointer"
                    title="Select font"
                  >
                    {fonts.map(font => (
                      <option key={font.name} value={font.name} style={{ fontFamily: font.family }}>
                        {font.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Text Formatting Buttons */}
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleBold}
                  className="p-1.5 md:p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-700 dark:text-gray-300"
                  title="Bold (select text first)"
                >
                  <Bold size={16} className="md:hidden" />
                  <Bold size={18} className="hidden md:block" />
                </button>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleItalic}
                  className="p-1.5 md:p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-700 dark:text-gray-300"
                  title="Italic (select text first)"
                >
                  <Italic size={16} className="md:hidden" />
                  <Italic size={18} className="hidden md:block" />
                </button>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleUnderline}
                  className="p-1.5 md:p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors text-gray-700 dark:text-gray-300"
                  title="Underline (select text first)"
                >
                  <Underline size={16} className="md:hidden" />
                  <Underline size={18} className="hidden md:block" />
                </button>
                <button
                  onMouseDown={(e) => e.preventDefault()}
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
                onPaste={handlePaste}
                onKeyDown={handleKeyDown}
                onMouseUp={() => {
                  handleTextSelection();
                  saveSelection();
                }}
                onKeyUp={() => {
                  handleTextSelection();
                  saveSelection();
                }}
                placeholder="Begin writing..."
                className="flex-1 w-full p-4 sm:p-6 md:p-8 border border-parchment-300 dark:border-ink-600 rounded-xl md:rounded-2xl focus:ring-2 focus:ring-amber-500 focus:border-amber-500 resize-none text-ink-800 dark:text-parchment-100 leading-relaxed text-[16px] sm:text-lg md:text-xl bg-parchment-50/90 dark:bg-ink-800/90 backdrop-blur-sm shadow-literary outline-none overflow-y-auto editor-paper"
                style={{
                  fontFamily: fonts.find(f => f.name === selectedFont)?.family || "'Spectral', Georgia, serif",
                  lineHeight: '1.85',
                  letterSpacing: '0.01em'
                }}
                suppressContentEditableWarning={true}
              />

              {/* Selection Assistant Toolbar */}
              {selectionPosition && selectedText && (
                <div
                  ref={selectionToolbarRef}
                  className="fixed z-50 animate-in fade-in duration-150"
                  style={{
                    top: `${selectionPosition.top - 8}px`,
                    left: `${selectionPosition.left}px`,
                    transform: 'translate(-50%, -100%)'
                  }}
                >
                  <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md text-gray-800 dark:text-gray-100 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                    {/* Loading state */}
                    {selectionLoading ? (
                      <div className="p-2.5 flex items-center gap-2">
                        <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-indigo-400 border-t-transparent"></div>
                        <span className="text-xs text-gray-600 dark:text-gray-400">
                          {showSelectionPrompt ? 'Thinking...' : 'Finding alternatives...'}
                        </span>
                      </div>
                    ) : selectionSuggestions && selectionSuggestions.length > 0 ? (
                      /* Show alternatives or AI response */
                      <div className="p-2.5 max-w-[85vw] sm:max-w-xs">
                        {selectionSuggestions[0].type === 'response' ? (
                          /* AI response from Ask AI */
                          <div className="space-y-2">
                            <div className="bg-gray-50 dark:bg-gray-700/50 rounded p-2.5 text-xs leading-relaxed max-h-32 overflow-y-auto">
                              {selectionSuggestions[0].text}
                            </div>
                            <button
                              onClick={() => {
                                setSelectionSuggestions(null);
                                setShowSelectionPrompt(false);
                              }}
                              className="w-full text-xs text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 px-2 py-1 transition-colors"
                            >
                              Ask another question
                            </button>
                          </div>
                        ) : (
                          /* Alternatives list */
                          <div className="space-y-1">
                            {selectionSuggestions.map((suggestion, idx) => (
                              <button
                                key={idx}
                                onClick={() => applySelectionSuggestion(suggestion)}
                                className="w-full text-left px-2.5 py-1.5 bg-gray-50 dark:bg-gray-700/50 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded text-sm transition-colors border border-transparent hover:border-indigo-200 dark:hover:border-indigo-800"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : showSelectionPrompt ? (
                      /* Ask AI input mode */
                      <div className="p-2.5 w-[85vw] max-w-sm sm:w-72">
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={selectionPrompt}
                            onChange={(e) => setSelectionPrompt(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleSelectionPromptSubmit();
                              }
                            }}
                            placeholder="Ask AI about this selection..."
                            className="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded text-xs placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-400 border border-gray-200 dark:border-gray-600"
                            autoFocus
                          />
                          <button
                            onClick={handleSelectionPromptSubmit}
                            disabled={!selectionPrompt.trim()}
                            className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-medium px-2.5 py-1.5 rounded text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                          >
                            <Zap size={11} />
                            Ask AI
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Initial state - show buttons */
                      <div className="p-2 flex gap-2">
                        <button
                          onClick={() => getSelectionSuggestions(selectedText)}
                          className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded text-xs font-medium transition-colors"
                        >
                          Alternatives
                        </button>
                        <button
                          onClick={() => setShowSelectionPrompt(true)}
                          className="px-3 py-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded text-xs font-medium transition-colors flex items-center gap-1"
                        >
                          <Zap size={11} />
                          Ask AI
                        </button>
                        <button
                          onClick={() => handleReadAloud(selectedText)}
                          disabled={ttsLoading}
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded text-xs font-medium transition-colors flex items-center gap-1 disabled:opacity-50"
                          title="Read aloud"
                        >
                          <Volume2 size={11} />
                          {ttsLoading ? '...' : 'Read'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* AI Assistant Panel - Conversational Chat + Smart Edit */}
            {showAIPanel && (
              <div className="fixed md:relative inset-0 md:inset-auto md:w-[450px] z-50 md:z-40 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 md:bg-white/95 md:dark:bg-gray-800/95 backdrop-blur-sm flex flex-col h-full panel-enter">
                {/* Panel Header with Tabs */}
                <div className="flex-shrink-0 border-b border-gray-200 dark:border-gray-700">
                  {/* Header */}
                  <div className="p-4 pb-2 flex items-center justify-between">
                    <h3 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2" style={{ fontFamily: "'DM Sans', sans-serif" }}>
                      <Sparkles className="text-amber-500" size={20} />
                      AI Writing Partner
                    </h3>
                    <button
                      onClick={() => setShowAIPanel(false)}
                      className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors rounded-lg p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {/* Tab Switcher */}
                  <div className="px-4 pb-3 flex gap-2">
                    <button
                      onClick={() => setActiveSuggestionType('chat')}
                      className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                        activeSuggestionType === 'chat'
                          ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 shadow-sm'
                          : 'bg-gray-100 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      <MessageCircle size={16} />
                      Chat
                    </button>
                    <button
                      onClick={() => setActiveSuggestionType('smartEdit')}
                      className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                        activeSuggestionType === 'smartEdit' || activeSuggestionType === 'wordCutting' || activeSuggestionType === 'additions' || activeSuggestionType === 'paragraphs' || activeSuggestionType === 'styleGuide'
                          ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 shadow-sm'
                          : 'bg-gray-100 dark:bg-gray-700/50 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                      }`}
                    >
                      <Zap size={16} />
                      Smart Edit
                    </button>
                  </div>

                  {/* Smart Edit Controls - Only shown when Smart Edit tab is active */}
                  {(activeSuggestionType === 'smartEdit' || activeSuggestionType === 'wordCutting' || activeSuggestionType === 'additions' || activeSuggestionType === 'paragraphs' || activeSuggestionType === 'styleGuide') && (
                    <div className="px-4 pb-4 space-y-3 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-indigo-900/20 dark:to-purple-900/20">
                      <button
                        onClick={() => handleGetAISuggestions('smartEdit')}
                        disabled={aiLoading}
                        className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2 group"
                      >
                        <Zap size={18} className="group-hover:rotate-12 transition-transform" />
                        Run Complete Analysis
                      </button>
                      <div className="flex gap-2 flex-wrap">
                        <button
                          onClick={() => handleGetAISuggestions('wordCutting')}
                          disabled={aiLoading || !comprehensiveSuggestions?.suggestions}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            activeSuggestionType === 'wordCutting'
                              ? 'bg-red-600 text-white'
                              : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600 disabled:opacity-50'
                          }`}
                        >
                          Cuts
                        </button>
                        <button
                          onClick={() => handleGetAISuggestions('additions')}
                          disabled={aiLoading || !comprehensiveSuggestions?.suggestions}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            activeSuggestionType === 'additions'
                              ? 'bg-green-600 text-white'
                              : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600 disabled:opacity-50'
                          }`}
                        >
                          Additions
                        </button>
                        <button
                          onClick={() => handleGetAISuggestions('paragraphs')}
                          disabled={aiLoading || !comprehensiveSuggestions?.suggestions}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            activeSuggestionType === 'paragraphs'
                              ? 'bg-amber-600 text-white'
                              : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600 disabled:opacity-50'
                          }`}
                        >
                          Structure
                        </button>
                        <button
                          onClick={() => handleGetAISuggestions('styleGuide')}
                          disabled={aiLoading || !comprehensiveSuggestions?.suggestions}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            activeSuggestionType === 'styleGuide'
                              ? 'bg-purple-600 text-white'
                              : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600 disabled:opacity-50'
                          }`}
                        >
                          Style
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Chat Interface - Only shown when Chat tab is active */}
                {activeSuggestionType === 'chat' && (
                  <div className="flex-1 flex flex-col overflow-hidden">
                    {/* Chat Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 suggestion-scroll">
                      {chatMessages.length === 0 ? (
                        <div className="text-center py-8">
                          <MessageCircle className="mx-auto text-gray-300 dark:text-gray-600 mb-4" size={48} />
                          <p className="text-gray-600 dark:text-gray-400 font-medium mb-2">Chat with your AI writing partner</p>
                          <p className="text-sm text-gray-500 dark:text-gray-500 mb-4">Ask questions, get feedback, or request specific edits</p>
                          <div className="flex flex-wrap gap-2 justify-center">
                            {[
                              'How can I improve my opening?',
                              'Make this more concise',
                              'Check for passive voice',
                              'Suggest a better title'
                            ].map((prompt, idx) => (
                              <button
                                key={idx}
                                onClick={() => {
                                  setChatInput(prompt);
                                }}
                                className="text-xs px-3 py-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full hover:bg-amber-100 dark:hover:bg-amber-900/30 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
                              >
                                {prompt}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        chatMessages.map((msg, idx) => (
                          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                              msg.role === 'user'
                                ? 'bg-amber-500 text-white rounded-br-md'
                                : msg.isError
                                  ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 rounded-bl-md'
                                  : 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-100 rounded-bl-md'
                            }`}>
                              <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                              
                              {/* Inline Suggestion Cards */}
                              {msg.suggestions && msg.suggestions.length > 0 && (
                                <div className="mt-3 space-y-2 pt-3 border-t border-gray-200 dark:border-gray-600">
                                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">Suggested edits:</p>
                                  {msg.suggestions.map((suggestion, sIdx) => (
                                    <div key={sIdx} className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-600 shadow-sm">
                                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Original:</div>
                                      <div className="text-sm text-gray-700 dark:text-gray-300 mb-2 line-through opacity-60">{suggestion.original}</div>
                                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Replacement:</div>
                                      <div className="text-sm text-green-700 dark:text-green-400 mb-2 font-medium">{suggestion.replacement}</div>
                                      {suggestion.reason && (
                                        <div className="text-xs text-gray-500 dark:text-gray-400 italic mb-2">{suggestion.reason}</div>
                                      )}
                                      <button
                                        onClick={() => applyChatSuggestion(suggestion)}
                                        className="w-full py-1.5 px-3 bg-green-500 hover:bg-green-600 text-white text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-1"
                                      >
                                        <Check size={12} />
                                        Apply Edit
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                      {chatLoading && (
                        <div className="flex justify-start">
                          <div className="bg-gray-100 dark:bg-gray-700 rounded-2xl rounded-bl-md px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex gap-1">
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {/* Chat Input */}
                    <div className="flex-shrink-0 p-4 border-t border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleChatSubmit();
                            }
                          }}
                          placeholder="Ask about your essay..."
                          className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-gray-700 border-0 rounded-xl text-sm text-gray-800 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                        <button
                          onClick={handleChatSubmit}
                          disabled={!chatInput.trim() || chatLoading}
                          className="p-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Send size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Suggestions Content - Only shown in Smart Edit mode */}
                {activeSuggestionType !== 'chat' && (
                <div className="flex-1 overflow-y-auto p-4 space-y-3 suggestion-scroll" style={{ maxHeight: 'calc(100vh - 300px)' }}>
                  {aiLoading && (
                    <div className="flex flex-col items-center justify-center py-12">
                      <div className="relative">
                        <div className="animate-spin rounded-full h-12 w-12 border-4 border-indigo-200 border-t-indigo-600 mb-4"></div>
                        {loadingProgress > 0 && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-xs font-bold text-indigo-600">{Math.round(loadingProgress)}%</span>
                          </div>
                        )}
                      </div>
                      <p className="text-gray-600 dark:text-gray-400 text-sm font-medium">Analyzing your essay...</p>
                      <div className="w-48 bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-3">
                        <div
                          className="bg-gradient-to-r from-indigo-600 to-purple-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${loadingProgress}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        {loadingProgress < 30 ? 'Reading essay...' :
                         loadingProgress < 60 ? 'Identifying improvements...' :
                         loadingProgress < 90 ? 'Generating suggestions...' :
                         'Almost done...'}
                      </p>
                    </div>
                  )}

                  {aiError && (
                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="text-red-500 dark:text-red-400 flex-shrink-0 mt-0.5" size={18} />
                        <div>
                          <p className="text-red-800 dark:text-red-300 font-semibold text-sm">Error</p>
                          <p className="text-red-700 dark:text-red-400 text-sm">{aiError}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {!aiLoading && !aiError && aiSuggestions && (
                    <div className="space-y-3">
                      {/* Smart Edit - Unified Suggestions */}
                      {activeSuggestionType === 'smartEdit' && aiSuggestions.suggestions && (
                        <>
                          <div className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-3 mb-4">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-semibold text-sm text-purple-800 dark:text-purple-300">
                                Complete Analysis Results
                              </h4>
                              {aiSuggestions.statistics && (
                                <span className="text-xs bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-400 px-2 py-1 rounded-full">
                                  {aiSuggestions.statistics.totalIssuesFound} issues found
                                </span>
                              )}
                            </div>
                            {aiSuggestions.statistics && (
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className="flex items-center gap-1">
                                  <span className="text-red-600">●</span>
                                  <span className="text-gray-600 dark:text-gray-400">Critical: {aiSuggestions.statistics.criticalIssues || 0}</span>
                                </div>
                                {aiSuggestions.statistics.estimatedWordsSaved > 0 && (
                                  <div className="flex items-center gap-1">
                                    <span className="text-red-600">●</span>
                                    <span className="text-gray-600 dark:text-gray-400">Words to cut: {aiSuggestions.statistics.estimatedWordsSaved || 0}</span>
                                  </div>
                                )}
                                {aiSuggestions.statistics.estimatedWordsAdded > 0 && (
                                  <div className="flex items-center gap-1">
                                    <span className="text-green-600">●</span>
                                    <span className="text-gray-600 dark:text-gray-400">Words to add: {aiSuggestions.statistics.estimatedWordsAdded || 0}</span>
                                  </div>
                                )}
                                {aiSuggestions.statistics.netWordChange && (
                                  <div className="flex items-center gap-1">
                                    <span className="text-indigo-600">●</span>
                                    <span className="text-gray-600 dark:text-gray-400">Net change: {aiSuggestions.statistics.netWordChange > 0 ? '+' : ''}{aiSuggestions.statistics.netWordChange || 0}</span>
                                  </div>
                                )}
                              </div>
                            )}
                            <button
                              onClick={applyAllSuggestions}
                              className="w-full mt-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-3 py-2 rounded-lg text-xs font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all"
                              disabled={(() => {
                                const applicableSuggestions = aiSuggestions.suggestions.filter(s => s.type !== 'paragraph');
                                const appliedCount = applicableSuggestions.filter((s, i) =>
                                  appliedSuggestions.has(`smartEdit-${aiSuggestions.suggestions.indexOf(s)}`)
                                ).length;
                                return appliedCount === applicableSuggestions.length;
                              })()}
                            >
                              {(() => {
                                const applicableSuggestions = aiSuggestions.suggestions.filter(s => s.type !== 'paragraph');
                                const appliedCount = applicableSuggestions.filter((s, i) =>
                                  appliedSuggestions.has(`smartEdit-${aiSuggestions.suggestions.indexOf(s)}`)
                                ).length;
                                const remainingCount = applicableSuggestions.length - appliedCount;

                                if (appliedCount === applicableSuggestions.length) {
                                  return 'All Applied ✓';
                                }
                                return `Apply All ${remainingCount} Edits (excl. paragraphs)`;
                              })()}
                            </button>
                          </div>
                          {aiSuggestions.suggestions.map((suggestion, index) => {
                            const suggestionId = `smartEdit-${index}`;
                            const isApplied = appliedSuggestions.has(suggestionId);
                            const bgColor = suggestion.type === 'cut' ? 'bg-red-50 dark:bg-red-900/20' :
                                           suggestion.type === 'em-dash' ? 'bg-blue-50 dark:bg-blue-900/20' :
                                           suggestion.type === 'paragraph' ? 'bg-amber-50 dark:bg-amber-900/20' :
                                           suggestion.type === 'expansion' ? 'bg-green-50 dark:bg-green-900/20' :
                                           'bg-purple-50 dark:bg-purple-900/20';
                            const borderColor = suggestion.type === 'cut' ? 'border-red-200 dark:border-red-800' :
                                              suggestion.type === 'em-dash' ? 'border-blue-200 dark:border-blue-800' :
                                              suggestion.type === 'paragraph' ? 'border-amber-200 dark:border-amber-800' :
                                              suggestion.type === 'expansion' ? 'border-green-200 dark:border-green-800' :
                                              'border-purple-200 dark:border-purple-800';
                            const textColor = suggestion.type === 'cut' ? 'text-red-700 dark:text-red-400' :
                                            suggestion.type === 'em-dash' ? 'text-blue-700 dark:text-blue-400' :
                                            suggestion.type === 'paragraph' ? 'text-amber-700 dark:text-amber-400' :
                                            suggestion.type === 'expansion' ? 'text-green-700 dark:text-green-400' :
                                            'text-purple-700 dark:text-purple-400';

                            return (
                              <div
                                key={index}
                                className={`${bgColor} border ${borderColor} rounded-lg p-3 transition-all hover:shadow-md cursor-pointer ${
                                  isApplied ? 'opacity-50' : 'hover:scale-[1.02]'
                                }`}
                                onMouseEnter={() => !isApplied && handleSuggestionHover(suggestion.original || suggestion.text || suggestion.paragraph, true, suggestion.type === 'paragraph')}
                                onMouseLeave={() => handleSuggestionHover(suggestion.original || suggestion.text || suggestion.paragraph, false, suggestion.type === 'paragraph')}
                              >
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className={`text-xs font-semibold uppercase ${textColor}`}>
                                        {suggestion.type}
                                      </span>
                                      {suggestion.severity && (
                                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                                          suggestion.severity === 'CRITICAL' ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400' :
                                          suggestion.severity === 'HIGH' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400' :
                                          suggestion.severity === 'MEDIUM' ? 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-400' :
                                          'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400'
                                        }`}>
                                          {suggestion.severity}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-sm text-gray-800 dark:text-gray-100 font-medium">
                                      {suggestion.original || suggestion.text || (suggestion.paragraph && suggestion.paragraph + '...')}
                                    </p>
                                    {suggestion.fixed && suggestion.fixed !== '' && (
                                      <>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 mb-1">→ Better:</p>
                                        <p className="text-sm text-green-700 dark:text-green-400 font-medium">{suggestion.fixed}</p>
                                      </>
                                    )}
                                  </div>
                                  {!isApplied && (
                                    <button
                                      onClick={() => applySuggestion(
                                        suggestion.original || suggestion.text || suggestion.paragraph,
                                        suggestion.fixed,
                                        suggestionId,
                                        suggestion.action
                                      )}
                                      className={`px-3 py-1 ${
                                        suggestion.type === 'cut' ? 'bg-red-600 hover:bg-red-700' :
                                        suggestion.type === 'em-dash' ? 'bg-blue-600 hover:bg-blue-700' :
                                        suggestion.type === 'paragraph' ? 'bg-amber-600 hover:bg-amber-700' :
                                        suggestion.type === 'expansion' ? 'bg-green-600 hover:bg-green-700' :
                                        'bg-purple-600 hover:bg-purple-700'
                                      } text-white rounded text-xs font-semibold transition-colors`}
                                    >
                                      {suggestion.type === 'paragraph' ?
                                        (suggestion.action === 'split' ? 'Split' :
                                         suggestion.action === 'combine' ? 'Combine' :
                                         suggestion.action === 'isolate' ? 'Isolate' :
                                         suggestion.action === 'expand' ? 'Review' : 'Apply')
                                        : suggestion.type === 'expansion' ? 'Expand' : 'Apply'}
                                    </button>
                                  )}
                                  {isApplied && (
                                    <span className="px-3 py-1 bg-green-600 text-white rounded text-xs font-semibold">
                                      Applied ✓
                                    </span>
                                  )}
                                </div>
                                <p className={`text-xs ${textColor}`}>
                                  {suggestion.reason}
                                  {suggestion.wordsSaved && (
                                    <span className="ml-2 font-semibold">
                                      (-{suggestion.wordsSaved} words)
                                    </span>
                                  )}
                                  {suggestion.wordsAdded && (
                                    <span className="ml-2 font-semibold">
                                      (+{suggestion.wordsAdded} words)
                                    </span>
                                  )}
                                  {suggestion.location && (
                                    <span className="block mt-1 italic">
                                      {suggestion.location}
                                    </span>
                                  )}
                                </p>
                              </div>
                            );
                          })}
                        </>
                      )}

                      {/* Word Cutting Suggestions */}
                      {activeSuggestionType === 'wordCutting' && aiSuggestions.suggestions && (
                        <>
                          <p className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-500 mb-4">
                            Click to remove suggested text from your essay:
                          </p>
                          {aiSuggestions.suggestions.map((suggestion, index) => (
                            <div
                              key={index}
                              className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 transition-all hover:border-red-400 dark:hover:border-red-600 hover:shadow-md cursor-pointer"
                              onMouseEnter={() => handleSuggestionHover(suggestion.text, true)}
                              onMouseLeave={() => handleSuggestionHover(suggestion.text, false)}
                            >
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <p className="text-sm text-gray-800 dark:text-gray-100 font-medium flex-1">
                                  "{suggestion.text}"
                                </p>
                                <button
                                  onClick={() => applySuggestion(suggestion.text, '', `wordCutting-${index}`)}
                                  className="px-2 py-1 bg-red-600 text-white rounded text-xs font-semibold hover:bg-red-700 transition-colors"
                                >
                                  Remove
                                </button>
                              </div>
                              <p className="text-xs text-red-700 dark:text-red-400">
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

                      {/* Additions Suggestions */}
                      {activeSuggestionType === 'additions' && aiSuggestions.suggestions && (
                        <>
                          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                            Suggestions to expand or enhance your writing:
                          </p>
                          {aiSuggestions.suggestions.map((suggestion, index) => {
                            const suggestionId = `additions-${index}`;
                            const isApplied = appliedSuggestions.has(suggestionId);

                            return (
                              <div
                                key={index}
                                className={`bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 transition-all hover:border-green-400 dark:hover:border-green-600 hover:shadow-md cursor-pointer ${
                                  isApplied ? 'opacity-50' : ''
                                }`}
                                onMouseEnter={() => !isApplied && handleSuggestionHover(suggestion.original, true)}
                                onMouseLeave={() => handleSuggestionHover(suggestion.original, false)}
                              >
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <div className="flex-1">
                                    {suggestion.severity && (
                                      <span className={`text-xs font-bold px-2 py-0.5 rounded mb-2 inline-block ${
                                        suggestion.severity === 'HIGH' ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400' :
                                        suggestion.severity === 'MEDIUM' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400' :
                                        'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400'
                                      }`}>
                                        {suggestion.severity}
                                      </span>
                                    )}
                                    <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1">Current:</p>
                                    <p className="text-sm text-gray-800 dark:text-gray-100 mb-2">{suggestion.original}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1">→ Enhanced:</p>
                                    <p className="text-sm text-green-700 dark:text-green-400 font-medium">{suggestion.fixed}</p>
                                  </div>
                                  {!isApplied && (
                                    <button
                                      onClick={() => applySuggestion(suggestion.original, suggestion.fixed, suggestionId)}
                                      className="px-3 py-1 bg-green-600 text-white rounded text-xs font-semibold hover:bg-green-700 transition-colors"
                                    >
                                      Apply
                                    </button>
                                  )}
                                  {isApplied && (
                                    <span className="px-3 py-1 bg-gray-600 text-white rounded text-xs font-semibold">
                                      Applied ✓
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-green-700 dark:text-green-400 mt-2">
                                  {suggestion.reason || suggestion.issue}
                                </p>
                              </div>
                            );
                          })}
                        </>
                      )}

                      {/* Paragraph Suggestions */}
                      {activeSuggestionType === 'paragraphs' && aiSuggestions.suggestions && (
                        <>
                          <p className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-500 mb-4">
                            Paragraph structure suggestions:
                          </p>
                          {aiSuggestions.suggestions.map((suggestion, index) => {
                            const suggestionId = `paragraphs-${index}`;
                            const isApplied = appliedSuggestions.has(suggestionId);

                            return (
                              <div
                                key={index}
                                className={`bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3 transition-all hover:border-amber-400 dark:hover:border-amber-600 hover:shadow-md cursor-pointer ${
                                  isApplied ? 'opacity-50' : ''
                                }`}
                                onMouseEnter={() => !isApplied && handleSuggestionHover(suggestion.paragraph, true, true)}
                                onMouseLeave={() => handleSuggestionHover(suggestion.paragraph, false, true)}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1">
                                    <p className="text-sm text-gray-800 dark:text-gray-100 font-medium mb-1">
                                      {suggestion.paragraph}...
                                    </p>
                                    <p className="text-xs text-amber-700 dark:text-amber-400 mb-2">
                                      <span className="font-semibold uppercase">{suggestion.action}:</span> {suggestion.reason}
                                    </p>
                                    {suggestion.location && (
                                      <p className="text-xs text-amber-600 dark:text-amber-500 italic">
                                        Location: {suggestion.location}
                                      </p>
                                    )}
                                  </div>
                                  {!isApplied && (
                                    <button
                                      onClick={() => applySuggestion(suggestion.paragraph, null, suggestionId, suggestion.action)}
                                      className="px-3 py-1 bg-amber-600 text-white rounded text-xs font-semibold hover:bg-amber-700 transition-colors"
                                    >
                                      {suggestion.action === 'split' ? 'Split' :
                                       suggestion.action === 'combine' ? 'Combine' :
                                       suggestion.action === 'isolate' ? 'Isolate' :
                                       suggestion.action === 'expand' ? 'Review' : 'Apply'}
                                    </button>
                                  )}
                                  {isApplied && (
                                    <span className="px-3 py-1 bg-green-600 text-white rounded text-xs font-semibold">
                                      Applied ✓
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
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
                              className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-3 transition-all hover:border-purple-400 dark:hover:border-purple-600 hover:shadow-md cursor-pointer"
                              onMouseEnter={() => handleSuggestionHover(suggestion.original, true)}
                              onMouseLeave={() => handleSuggestionHover(suggestion.original, false)}
                            >
                              <div className="flex items-start justify-between mb-2">
                                <p className="text-xs text-purple-600 dark:text-purple-400 font-semibold uppercase">{suggestion.rule}</p>
                                {suggestion.severity && (
                                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                                    suggestion.severity === 'HIGH' ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400' :
                                    suggestion.severity === 'MEDIUM' ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400' :
                                    'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400'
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
                                <p className="text-sm text-green-800 dark:text-green-400 font-medium">{suggestion.fixed}</p>
                              </div>
                              <button
                                onClick={() => applySuggestion(suggestion.original, suggestion.fixed, `styleGuide-${index}`)}
                                className="w-full px-3 py-1 bg-purple-600 text-white rounded text-xs font-semibold hover:bg-purple-700 transition-colors"
                              >
                                Apply Suggestion
                              </button>
                              {suggestion.issue && (
                                <p className="text-xs text-purple-700 dark:text-purple-400 mt-2">
                                  Issue: {suggestion.issue}
                                </p>
                              )}
                            </div>
                          ))}
                        </>
                      )}

                      {/* Handle error cases or empty suggestions */}
                      {aiSuggestions && (!aiSuggestions.suggestions || aiSuggestions.suggestions.length === 0) && (
                        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                          <p className="text-yellow-800 dark:text-yellow-300 font-semibold text-sm mb-2">
                            No suggestions found
                          </p>
                          <p className="text-yellow-700 dark:text-yellow-400 text-sm">
                            {aiSuggestions.error || 'The AI analysis completed but found no issues to fix. Your writing may already be quite clean!'}
                          </p>
                          {aiSuggestions.parseError && (
                            <p className="text-xs text-yellow-600 dark:text-yellow-500 mt-2">
                              Note: There was an issue parsing the AI response. Please try again.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {!aiLoading && !aiError && !aiSuggestions && (
                    <div className="text-center py-12">
                      <Zap className="mx-auto text-gray-300 mb-4" size={48} />
                      <p className="text-gray-500 dark:text-gray-400 text-sm">
                        Click "Run Complete Analysis" to get AI suggestions
                      </p>
                    </div>
                  )}
                </div>
                )}
              </div>
            )}
          </div>

          {/* Reading Stats & User Info Footer */}
          <div className="flex-shrink-0 bg-parchment-100/80 dark:bg-ink-800/80 backdrop-blur-sm border-t border-parchment-300 dark:border-ink-700 p-2 md:p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Reading Stats */}
              <div className="flex flex-wrap items-center gap-3 md:gap-6 text-xs text-ink-500 dark:text-parchment-400" style={{ fontFamily: 'var(--font-ui)' }}>
                {/* Reading Time */}
                <div className="flex items-center gap-1.5">
                  <Clock size={14} className="text-amber-500" />
                  <span>
                    {Math.max(1, Math.ceil(getTextContent(essay).trim().split(/\s+/).filter(w => w).length / 200))} min read
                  </span>
                </div>
                {/* Word Count */}
                <div className="flex items-center gap-1.5">
                  <BarChart3 size={14} className="text-teal-500" />
                  <span>
                    {getTextContent(essay).trim().split(/\s+/).filter(w => w).length} words
                  </span>
                  {showTargetWordCount && targetWordCount > 0 && (
                    <span className={`ml-1 ${
                      getTextContent(essay).trim().split(/\s+/).filter(w => w).length > targetWordCount 
                        ? 'text-red-500' 
                        : 'text-green-500'
                    }`}>
                      / {targetWordCount}
                    </span>
                  )}
                </div>
                {/* Character Count */}
                <div className="hidden md:flex items-center gap-1.5">
                  <span>{getTextContent(essay).length} chars</span>
                </div>
                {/* Sentence Count */}
                <div className="hidden md:flex items-center gap-1.5">
                  <span>
                    {(getTextContent(essay).match(/[.!?]+/g) || []).length} sentences
                  </span>
                </div>
                {/* Flesch Reading Ease (simplified) */}
                <div className="hidden lg:flex items-center gap-1.5">
                  <span title="Flesch Reading Ease Score (higher = easier to read)">
                    {(() => {
                      const text = getTextContent(essay);
                      const words = text.trim().split(/\s+/).filter(w => w).length || 1;
                      const sentences = (text.match(/[.!?]+/g) || []).length || 1;
                      const syllables = text.toLowerCase().replace(/[^a-z]/g, '').length / 3; // rough estimate
                      const score = Math.round(206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words));
                      const clampedScore = Math.max(0, Math.min(100, score)) || 0;
                      return `Readability: ${clampedScore}`;
                    })()}
                  </span>
                </div>
              </div>
              
              {/* User Info */}
              <div className="flex items-center gap-2">
                <User size={14} className="text-amber-500" />
                <span className="text-xs text-ink-500 dark:text-parchment-400" style={{ fontFamily: 'var(--font-ui)' }}>
                  {user.email}
                </span>
                {/* Read Aloud Button */}
                <button
                  onClick={handleReadEssayAloud}
                  disabled={ttsLoading || !essay.trim()}
                  className="ml-2 p-1.5 text-ink-400 hover:text-amber-500 dark:text-parchment-500 dark:hover:text-amber-400 transition-colors disabled:opacity-50"
                  title="Read essay aloud"
                >
                  <Volume2 size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dark Mode Toggle */}
      <DarkModeToggle />

      {/* Hidden Audio Element */}
      <audio
        ref={audioRef}
        onEnded={() => setTtsPlaying(false)}
        onError={() => {
          setTtsError('Failed to play audio');
          setTtsPlaying(false);
        }}
      />

      {/* Floating TTS Audio Player */}
      {showTtsPlayer && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-4 min-w-[320px] max-w-md">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className={`p-2 rounded-full ${ttsPlaying ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-gray-100 dark:bg-gray-700'}`}>
                  <Volume2 size={18} className={ttsPlaying ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500 dark:text-gray-400'} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-100">
                    {ttsLoading ? 'Generating speech...' : ttsPlaying ? 'Now playing' : 'Ready to play'}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {ttsVoices.find(v => v.id === selectedVoice)?.name || 'Storyteller'}
                  </p>
                </div>
              </div>
              <button
                onClick={closeTtsPlayer}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
              >
                <X size={16} className="text-gray-500 dark:text-gray-400" />
              </button>
            </div>

            {ttsError ? (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 mb-3">
                <p className="text-sm text-red-700 dark:text-red-400">{ttsError}</p>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {ttsLoading ? (
                  <div className="flex-1 flex items-center justify-center py-2">
                    <div className="animate-spin rounded-full h-8 w-8 border-3 border-amber-400 border-t-transparent"></div>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={toggleTtsPlayback}
                      disabled={!ttsAudioUrl}
                      className="p-3 bg-amber-500 hover:bg-amber-600 text-white rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {ttsPlaying ? <Pause size={20} /> : <Play size={20} />}
                    </button>
                    <div className="flex-1">
                      <select
                        value={selectedVoice}
                        onChange={(e) => setSelectedVoice(e.target.value)}
                        className="w-full text-sm py-2 px-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none cursor-pointer"
                      >
                        {ttsVoices.map(voice => (
                          <option key={voice.id} value={voice.id}>
                            {voice.name} - {voice.description}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default HemingwaysDesk;
