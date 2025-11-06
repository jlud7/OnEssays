import React, { useState, useEffect } from 'react';
import { AlertCircle, FileText, Zap, Layers, Plus, Minus, Copy, Check, Folder, FolderOpen, Save, Trash2, Edit2, X, Menu, ChevronRight, ChevronDown, Download, Upload, Dices, BookOpen, LogOut, User, PlusCircle, MoreVertical, Archive, Lightbulb, Bold, Italic, Underline, Quote, Type, Clock } from 'lucide-react';
import { auth, essays as essaysAPI } from './supabase';
import AuthComponent from './AuthComponent';
import DarkModeToggle from './DarkModeToggle';
import ToastContainer from './components/ToastContainer';
import VersionHistory from './components/VersionHistory';
import { useToast } from './hooks/useToast';

function HemingwaysDesk() {
  // Toast notifications
  const toast = useToast();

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

  // Editor ref for WYSIWYG formatting
  const editorRef = React.useRef(null);
  const selectionToolbarRef = React.useRef(null);

  // Font selection state
  const [selectedFont, setSelectedFont] = useState('Garamond');

  // Version history state
  const [showVersionHistory, setShowVersionHistory] = useState(false);

  // Export/Import menu state
  const [showExportMenu, setShowExportMenu] = useState(false);
  const importFileInputRef = React.useRef(null);

  // Available fonts
  const fonts = [
    { name: 'Garamond', family: 'EB Garamond, Garamond, serif' },
    { name: 'Baskerville', family: 'Libre Baskerville, Baskerville, serif' },
    { name: 'Crimson', family: 'Crimson Text, Georgia, serif' },
    { name: 'Lora', family: 'Lora, Georgia, serif' },
    { name: 'Merriweather', family: 'Merriweather, Georgia, serif' },
    { name: 'Georgia', family: 'Georgia, serif' },
    { name: 'Times New Roman', family: 'Times New Roman, Times, serif' },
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

  // Close export menu on click outside
  useEffect(() => {
    const handleClickAway = (e) => {
      if (showExportMenu && !e.target.closest('.relative')) {
        setShowExportMenu(false);
      }
    };

    if (showExportMenu) {
      document.addEventListener('mousedown', handleClickAway);
      return () => document.removeEventListener('mousedown', handleClickAway);
    }
  }, [showExportMenu]);

  // Save essay function
  const handleSaveEssay = async (folder = 'drafts') => {
    if (!essayTitle.trim()) {
      toast.warning('Please add a title before saving');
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
        toast.error('Failed to save essay: ' + result.error.message);
      } else {
        setCurrentEssay(result.data[0]);
        setUnsavedChanges(false);
        await loadUserEssays();
        toast.success('Essay saved successfully');
      }
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Failed to save essay');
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

  // Restore a version
  const handleRestoreVersion = async (content) => {
    setEssay(content);
    if (editorRef.current) {
      editorRef.current.innerHTML = content;
    }
    setUnsavedChanges(true);
    setShowVersionHistory(false);
    toast.success('Version restored. Save to keep changes.');
  };

  // Delete essay
  const handleDeleteEssay = async (essayId) => {
    const confirmed = confirm('Are you sure you want to delete this essay? This cannot be undone.');
    if (!confirmed) return;

    try {
      const { error } = await essaysAPI.delete(essayId);
      if (error) {
        toast.error('Failed to delete essay: ' + error.message);
      } else {
        if (currentEssay?.id === essayId) {
          handleNewEssay();
        }
        await loadUserEssays();
        toast.success('Essay deleted successfully');
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete essay');
    }
  };

  // Move essay between folders
  const handleMoveEssay = async (essayId, newFolder) => {
    try {
      const { error } = await essaysAPI.update(essayId, { folder: newFolder });
      if (error) {
        toast.error('Failed to move essay: ' + error.message);
      } else {
        if (currentEssay?.id === essayId) {
          setCurrentEssay({ ...currentEssay, folder: newFolder });
        }
        await loadUserEssays();
        toast.success('Essay moved successfully');
      }
    } catch (error) {
      console.error('Move error:', error);
      toast.error('Failed to move essay');
    }
  };

  // Export current essay as JSON
  const handleExportEssay = (format = 'json') => {
    if (!currentEssay) {
      toast.warning('No essay to export');
      return;
    }

    let content, filename, mimeType;

    if (format === 'json') {
      content = JSON.stringify(currentEssay, null, 2);
      filename = `${currentEssay.title.replace(/[^a-z0-9]/gi, '_')}.json`;
      mimeType = 'application/json';
    } else if (format === 'markdown') {
      const textContent = getTextContent(currentEssay.content);
      content = `# ${currentEssay.title}\n\n`;
      if (currentEssay.subtitle) content += `## ${currentEssay.subtitle}\n\n`;
      if (currentEssay.volume) content += `**Volume:** ${currentEssay.volume}\n\n`;
      if (currentEssay.number) content += `**Number:** ${currentEssay.number}\n\n`;
      content += textContent;
      filename = `${currentEssay.title.replace(/[^a-z0-9]/gi, '_')}.md`;
      mimeType = 'text/markdown';
    } else {
      // Plain text
      content = getTextContent(currentEssay.content);
      filename = `${currentEssay.title.replace(/[^a-z0-9]/gi, '_')}.txt`;
      mimeType = 'text/plain';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success(`Essay exported as ${format.toUpperCase()}`);
  };

  // Export all essays
  const handleExportAllEssays = () => {
    const allEssays = [...essays.ideas, ...essays.drafts, ...essays.completed];
    if (allEssays.length === 0) {
      toast.warning('No essays to export');
      return;
    }

    const content = JSON.stringify(allEssays, null, 2);
    const filename = `hemingways-desk-backup-${new Date().toISOString().split('T')[0]}.json`;
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success(`Exported ${allEssays.length} essay${allEssays.length !== 1 ? 's' : ''}`);
  };

  // Import essays from file
  const handleImportEssays = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const imported = JSON.parse(e.target.result);
        const essaysToImport = Array.isArray(imported) ? imported : [imported];

        let successCount = 0;
        let errorCount = 0;

        for (const essayData of essaysToImport) {
          try {
            // Remove id and timestamps to create new essays
            const { id, created_at, updated_at, ...essayWithoutId } = essayData;
            const result = await essaysAPI.create({
              ...essayWithoutId,
              user_id: user.id
            });

            if (result.error) {
              errorCount++;
            } else {
              successCount++;
            }
          } catch (error) {
            errorCount++;
          }
        }

        await loadUserEssays();

        if (successCount > 0) {
          toast.success(`Imported ${successCount} essay${successCount !== 1 ? 's' : ''}`);
        }
        if (errorCount > 0) {
          toast.error(`Failed to import ${errorCount} essay${errorCount !== 1 ? 's' : ''}`);
        }
      } catch (error) {
        console.error('Import error:', error);
        toast.error('Failed to parse file. Please ensure it\'s a valid JSON file.');
      }
    };

    reader.readAsText(file);
    event.target.value = ''; // Reset file input
  };

  // Get AI Suggestions
  const handleGetAISuggestions = async (suggestionType) => {
    if (!essay.trim()) {
      toast.warning('Please write some content first');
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
  const applySuggestion = (original, fixed, suggestionId, action = null, location = null) => {
    removeHighlighting();

    let updatedEssay = essay;

    // Handle paragraph suggestions with specific actions
    if (action) {
      const paragraphStart = original.replace('...', '').trim();
      const textContent = getTextContent(essay);

      switch (action) {
        case 'split':
          // Find the full paragraph in the essay
          const fullParagraphMatch = textContent.match(new RegExp(
            paragraphStart.substring(0, 50).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*?(?=\\n\\n|$)'
          ));

          if (fullParagraphMatch) {
            const fullParagraph = fullParagraphMatch[0];
            let splitPoint;

            // Try to parse location hint from AI
            if (location) {
              // Look for sentence ending patterns mentioned in location
              const sentenceMatch = location.match(/ending with[:\s]+["']?([^"']+)["']?/i);
              if (sentenceMatch) {
                const targetSentence = sentenceMatch[1].trim();
                const sentenceIndex = fullParagraph.indexOf(targetSentence);
                if (sentenceIndex !== -1) {
                  splitPoint = sentenceIndex + targetSentence.length;
                }
              }
            }

            // Fallback: split after first complete sentence past midpoint
            if (!splitPoint) {
              const midPoint = Math.floor(fullParagraph.length / 2);
              const afterMid = fullParagraph.substring(midPoint);
              const sentenceEnd = afterMid.match(/[.!?]\s+/);
              if (sentenceEnd) {
                splitPoint = midPoint + sentenceEnd.index + sentenceEnd[0].length;
              } else {
                splitPoint = Math.floor(fullParagraph.length / 2);
              }
            }

            const beforeSplit = fullParagraph.substring(0, splitPoint).trim();
            const afterSplit = fullParagraph.substring(splitPoint).trim();
            updatedEssay = essay.replace(fullParagraph, beforeSplit + '\n\n' + afterSplit);
          }
          break;

        case 'combine':
          // Find and combine with next paragraph
          // Look for the paragraph followed by double line breaks
          const combinePattern = new RegExp(
            paragraphStart.substring(0, 50).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*?\\n\\n+',
            'g'
          );
          updatedEssay = essay.replace(combinePattern, (match) => {
            return match.replace(/\n\n+/g, ' ');
          });
          break;

        case 'isolate':
          // Add extra line breaks around the paragraph for emphasis
          // Find the full paragraph first
          const isolateMatch = textContent.match(new RegExp(
            paragraphStart.substring(0, 50).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[\\s\\S]*?(?=\\n\\n|$)'
          ));

          if (isolateMatch) {
            const fullIsolateParagraph = isolateMatch[0];
            // Ensure it has breathing room
            updatedEssay = essay.replace(
              fullIsolateParagraph,
              '\n\n' + fullIsolateParagraph.trim() + '\n\n'
            );
          }
          break;

        case 'expand':
          // Mark as applied, user should manually expand based on suggestion
          toast.info('Please review and manually expand this section');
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
      {/* Backdrop for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className={`${sidebarOpen ? 'w-[85vw] sm:w-80' : 'w-0'} fixed md:relative inset-y-0 left-0 z-50 transition-all duration-300 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm border-r border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden`}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">Your Essays</h2>
            <div className="flex items-center gap-2">
              <DarkModeToggle />
              <button
                onClick={() => setSidebarOpen(false)}
                className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                title="Close sidebar"
              >
                <X size={20} />
              </button>
            </div>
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
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700 p-2.5 sm:p-3 md:p-4 flex flex-col md:flex-row items-start md:items-center justify-between shadow-sm gap-2">
          <div className="flex items-center gap-2 md:gap-3 w-full md:w-auto">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-gray-600 dark:text-gray-400 hover:text-indigo-600 transition-colors"
              >
                <Menu size={24} />
              </button>
            )}
            <FileText className="text-indigo-600" size={20} />
            <h1 className="text-base sm:text-lg md:text-2xl font-serif font-bold text-gray-800 dark:text-gray-100">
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
              className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-md hover:shadow-lg flex items-center gap-1 md:gap-2"
            >
              <Zap size={14} className="md:hidden" />
              <Zap size={18} className="hidden md:block" />
              <span className="hidden sm:inline">AI Assistant</span>
              <span className="sm:hidden">AI</span>
            </button>
            <button
              onClick={() => handleSaveEssay(currentEssay?.folder || 'drafts')}
              disabled={saving}
              className="bg-indigo-600 text-white px-2 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-semibold hover:bg-indigo-700 disabled:bg-gray-400 transition-all shadow-md hover:shadow-lg flex items-center gap-1 md:gap-2"
            >
              <Save size={14} className="md:hidden" />
              <Save size={18} className="hidden md:block" />
              <span className="hidden sm:inline">{saving ? 'Saving...' : 'Save'}</span>
            </button>
            {currentEssay && (
              <button
                onClick={() => setShowVersionHistory(true)}
                className="bg-gray-600 text-white px-2 md:px-3 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-semibold hover:bg-gray-700 transition-all shadow-md hover:shadow-lg flex items-center gap-1"
                title="Version History"
              >
                <Clock size={14} className="md:hidden" />
                <Clock size={18} className="hidden md:block" />
                <span className="hidden md:inline">History</span>
              </button>
            )}
            <div className="relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="bg-green-600 text-white px-2 md:px-3 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-semibold hover:bg-green-700 transition-all shadow-md hover:shadow-lg flex items-center gap-1"
                title="Export/Import"
              >
                <Download size={14} className="md:hidden" />
                <Download size={18} className="hidden md:block" />
                <span className="hidden md:inline">Export</span>
              </button>
              {showExportMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50">
                  {currentEssay && (
                    <>
                      <button
                        onClick={() => {
                          handleExportEssay('json');
                          setShowExportMenu(false);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                      >
                        <Download size={14} />
                        Export as JSON
                      </button>
                      <button
                        onClick={() => {
                          handleExportEssay('markdown');
                          setShowExportMenu(false);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                      >
                        <Download size={14} />
                        Export as Markdown
                      </button>
                      <button
                        onClick={() => {
                          handleExportEssay('text');
                          setShowExportMenu(false);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 border-b border-gray-200 dark:border-gray-700"
                      >
                        <Download size={14} />
                        Export as Text
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => {
                      handleExportAllEssays();
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                  >
                    <Download size={14} />
                    Export All Essays
                  </button>
                  <button
                    onClick={() => {
                      importFileInputRef.current?.click();
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 rounded-b-lg"
                  >
                    <Upload size={14} />
                    Import Essays
                  </button>
                </div>
              )}
            </div>
            <input
              ref={importFileInputRef}
              type="file"
              accept=".json"
              onChange={handleImportEssays}
              className="hidden"
            />
            <button
              onClick={handleSignOut}
              className="bg-red-500 text-white px-2 md:px-3 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-semibold hover:bg-red-600 transition-all shadow-md hover:shadow-lg flex items-center gap-1"
              title="Sign Out"
            >
              <LogOut size={14} className="md:hidden" />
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
              <div className="col-span-2 md:col-span-1">
                <input
                  type="text"
                  list="volumeOptions"
                  placeholder="Vol"
                  value={essayVolume}
                  onChange={(e) => setEssayVolume(e.target.value)}
                  className="w-full px-2 md:px-3 py-1.5 md:py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-xs md:text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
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
                  className="w-full px-2 md:px-3 py-1.5 md:py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-xs md:text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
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
            <div className="flex-1 p-2 sm:p-4 md:p-6 flex flex-col">
              {/* Formatting Toolbar */}
              <div className="mb-2 sm:mb-3 flex flex-wrap items-center gap-1 md:gap-2 p-1.5 sm:p-2 bg-white/60 dark:bg-gray-800/60 rounded-lg border border-gray-200 dark:border-gray-600">
                {/* Font Selector */}
                <div className="flex items-center gap-1.5 mr-1 md:mr-2 pr-2 md:pr-3 border-r border-gray-300 dark:border-gray-600">
                  <Type size={16} className="text-gray-500 dark:text-gray-400 md:hidden" />
                  <Type size={18} className="text-gray-500 dark:text-gray-400 hidden md:block" />
                  <select
                    value={selectedFont}
                    onChange={(e) => setSelectedFont(e.target.value)}
                    className="text-xs md:text-sm py-1 px-1.5 md:px-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none cursor-pointer"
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
                className="flex-1 w-full p-3 sm:p-4 md:p-6 border border-gray-300 dark:border-gray-600 rounded-lg md:rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none text-gray-800 dark:text-gray-100 leading-relaxed text-[15px] sm:text-base md:text-lg bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm shadow-inner outline-none overflow-y-auto"
                style={{
                  fontFamily: fonts.find(f => f.name === selectedFont)?.family || "'EB Garamond', Garamond, serif",
                  lineHeight: '1.75'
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
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* AI Suggestions Panel - Fixed scrolling and improved UI */}
            {showAIPanel && (
              <div className="fixed md:relative inset-0 md:inset-auto md:w-[450px] z-50 md:z-40 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 md:bg-white/95 md:dark:bg-gray-800/95 backdrop-blur-sm flex flex-col h-full panel-enter">
                {/* Panel Header - Fixed at top */}
                <div className="flex-shrink-0 p-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/30 dark:to-purple-900/30">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                      <Zap className="text-indigo-600 animate-pulse" size={20} />
                      AI Assistant
                    </h3>
                    <button
                      onClick={() => setShowAIPanel(false)}
                      className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors rounded-lg p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* Unified Smart Edit Button */}
                  <div className="mb-3">
                    <button
                      onClick={() => handleGetAISuggestions('smartEdit')}
                      disabled={aiLoading}
                      className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2 group"
                    >
                      <Zap size={18} className="group-hover:rotate-12 transition-transform" />
                      Smart Edit - Complete Analysis
                    </button>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 text-center">
                      Comprehensive editing: words, punctuation, structure & style
                    </p>
                  </div>

                  {/* Individual Analysis Options */}
                  <div className="space-y-2">
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => handleGetAISuggestions('wordCutting')}
                        disabled={aiLoading || !comprehensiveSuggestions?.suggestions}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-105 ${
                          activeSuggestionType === 'wordCutting'
                            ? 'bg-red-600 text-white shadow-md'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-red-50 dark:hover:bg-red-900/20 border border-gray-200 dark:border-gray-700 disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                      >
                        Cuts {comprehensiveSuggestions?.suggestions && '•'}
                      </button>
                      <button
                        onClick={() => handleGetAISuggestions('additions')}
                        disabled={aiLoading || !comprehensiveSuggestions?.suggestions}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-105 ${
                          activeSuggestionType === 'additions'
                            ? 'bg-green-600 text-white shadow-md'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-green-50 dark:hover:bg-green-900/20 border border-gray-200 dark:border-gray-700 disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                      >
                        Additions {comprehensiveSuggestions?.suggestions && '•'}
                      </button>
                      <button
                        onClick={() => handleGetAISuggestions('paragraphs')}
                        disabled={aiLoading || !comprehensiveSuggestions?.suggestions}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-105 ${
                          activeSuggestionType === 'paragraphs'
                            ? 'bg-amber-600 text-white shadow-md'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-amber-50 dark:hover:bg-amber-900/20 border border-gray-200 dark:border-gray-700 disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                      >
                        Structure {comprehensiveSuggestions?.suggestions && '•'}
                      </button>
                      <button
                        onClick={() => handleGetAISuggestions('styleGuide')}
                        disabled={aiLoading || !comprehensiveSuggestions?.suggestions}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:scale-105 ${
                          activeSuggestionType === 'styleGuide'
                            ? 'bg-purple-600 text-white shadow-md'
                            : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 border border-gray-200 dark:border-gray-700 disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                      >
                        Style {comprehensiveSuggestions?.suggestions && '•'}
                      </button>
                    </div>
                    {comprehensiveSuggestions?.suggestions ? (
                      <p className="text-[10px] text-green-600 dark:text-green-400 text-center">
                        ✓ Smart Edit results loaded - click buttons to filter
                      </p>
                    ) : (
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 text-center">
                        Run Smart Edit first to enable filters
                      </p>
                    )}
                  </div>
                </div>

                {/* Suggestions Content - Scrollable independently */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 suggestion-scroll" style={{ maxHeight: 'calc(100vh - 250px)' }}>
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
                                        suggestion.action,
                                        suggestion.location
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
                                      onClick={() => applySuggestion(suggestion.paragraph, null, suggestionId, suggestion.action, suggestion.location)}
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
            <div className="flex items-center gap-2">
              <User size={16} className="text-indigo-600 md:hidden" />
              <User size={18} className="text-indigo-600 hidden md:block" />
              <span className="text-xs md:text-sm text-gray-600 dark:text-gray-400">
                Signed in as: <span className="font-medium">{user.email}</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Dark Mode Toggle */}
      <DarkModeToggle />

      {/* Toast Notifications */}
      <ToastContainer toasts={toast.toasts} removeToast={toast.removeToast} />

      {/* Version History Modal */}
      {showVersionHistory && currentEssay && (
        <VersionHistory
          essayId={currentEssay.id}
          currentContent={essay}
          onRestore={handleRestoreVersion}
          onClose={() => setShowVersionHistory(false)}
        />
      )}
    </div>
  );
}

export default HemingwaysDesk;
