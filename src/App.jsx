import React, { useState, useEffect } from 'react';
import { AlertCircle, FileText, Zap, Layers, Plus, Minus, Copy, Check, Folder, FolderOpen, Save, Trash2, Edit2, X, Menu, ChevronRight, Download, Upload, Dices, BookOpen, LogOut, User } from 'lucide-react';
import { auth, essays as essaysAPI } from './supabase';
import AuthComponent from './AuthComponent';

function HemingwaysDesk() {
  // Authentication State
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Curated collection of writing quotes
  const writerQuotes = [
    { quote: "The first draft of anything is shit.", author: "Ernest Hemingway" },
    { quote: "There is nothing to writing. All you do is sit down at a typewriter and bleed.", author: "Ernest Hemingway" },
    { quote: "Write drunk, edit sober.", author: "Ernest Hemingway" },
    { quote: "You can't wait for inspiration. You have to go after it with a club.", author: "Jack London" },
    { quote: "Start writing, no matter what. The water does not flow until the faucet is turned on.", author: "Louis L'Amour" }
  ];

  // Essay Management State
  const [essays, setEssays] = useState({
    drafts: [],
    completed: []
  });
  const [currentEssay, setCurrentEssay] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentQuote, setCurrentQuote] = useState(0);

  // Editing State
  const [essay, setEssay] = useState('');
  const [essayVolume, setEssayVolume] = useState('');
  const [essayNumber, setEssayNumber] = useState('');
  const [essayTitle, setEssayTitle] = useState('');
  const [essaySubtitle, setEssaySubtitle] = useState('');
  const [targetWordCount, setTargetWordCount] = useState(500);
  const [suggestions, setSuggestions] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('cuts');
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);

  // Modal State
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveToFolder, setSaveToFolder] = useState('drafts');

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
      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 p-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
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
