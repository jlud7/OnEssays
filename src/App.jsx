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
    { quote: "Start writing, no matter what. The water does not flow until the faucet is turned on.", author: "Louis L'Amour" },
    { quote: "If there's a book that you want to read, but it hasn't been written yet, then you must write it.", author: "Toni Morrison" },
    { quote: "We write to taste life twice, in the moment and in retrospect.", author: "Anaïs Nin" },
    { quote: "Either write something worth reading or do something worth writing.", author: "Benjamin Franklin" },
    { quote: "The scariest moment is always just before you start.", author: "Stephen King" },
    { quote: "You don't start out writing good stuff. You start out writing crap and thinking it's good stuff, and then gradually you get better at it.", author: "Octavia Butler" },
    { quote: "Writing is an exploration. You start from nothing and learn as you go.", author: "E.L. Doctorow" },
    { quote: "No tears in the writer, no tears in the reader. No surprise in the writer, no surprise in the reader.", author: "Robert Frost" },
    { quote: "The first draft is just you telling yourself the story.", author: "Terry Pratchett" },
    { quote: "Write what disturbs you, what you fear, what you have not been willing to speak about.", author: "Natalie Goldberg" },
    { quote: "A writer is someone for whom writing is more difficult than it is for other people.", author: "Thomas Mann" },
    { quote: "Writing is rewriting. A writer must learn to deepen characters, trim writing, intensify scenes.", author: "Pearl S. Buck" },
    { quote: "The difference between the right word and the almost right word is the difference between lightning and a lightning bug.", author: "Mark Twain" },
    { quote: "Words are sacred. They deserve respect. If you get the right ones, in the right order, you can nudge the world a little.", author: "Tom Stoppard" },
    { quote: "I write to give myself strength. I write to be the characters that I am not. I write to explore all the things I'm afraid of.", author: "Joss Whedon" },
    { quote: "If you want to be a writer, you must do two things above all others: read a lot and write a lot.", author: "Stephen King" },
    { quote: "Easy reading is damn hard writing.", author: "Nathaniel Hawthorne" },
    { quote: "Writing is the only thing that when I do it, I don't feel I should be doing something else.", author: "Gloria Steinem" },
    { quote: "The role of a writer is not to say what we can all say, but what we are unable to say.", author: "Anaïs Nin" },
    { quote: "A writer is a world trapped in a person.", author: "Victor Hugo" },
    { quote: "Description begins in the writer's imagination but should finish in the reader's.", author: "Stephen King" },
    { quote: "Writing is the painting of the voice.", author: "Voltaire" },
    { quote: "You must stay drunk on writing so reality cannot destroy you.", author: "Ray Bradbury" },
    { quote: "Write hard and clear about what hurts.", author: "Ernest Hemingway" },
    { quote: "The purpose of a writer is to keep civilization from destroying itself.", author: "Albert Camus" },
    { quote: "I can shake off everything as I write; my sorrows disappear, my courage is reborn.", author: "Anne Frank" },
    { quote: "Writing is a struggle against silence.", author: "Carlos Fuentes" },
    { quote: "Lock up your libraries if you like; but there is no gate, no lock, no bolt that you can set upon the freedom of my mind.", author: "Virginia Woolf" },
    { quote: "Writing is an act of faith, not a trick of grammar.", author: "E.B. White" },
    { quote: "Every secret of a writer's soul, every experience of their life, is written into their work.", author: "Virginia Woolf" },
    { quote: "The best time for planning a book is while you're doing the dishes.", author: "Agatha Christie" },
    { quote: "I write because I don't know what I think until I read what I say.", author: "Flannery O'Connor" },
    { quote: "Fill your paper with the breathings of your heart.", author: "William Wordsworth" },
    { quote: "Writing is a socially acceptable form of schizophrenia.", author: "E.L. Doctorow" },
    { quote: "The beautiful part of writing is that you don't have to get it right the first time, unlike, say, a brain surgeon.", author: "Robert Cormier" },
    { quote: "I write to discover what I know.", author: "Flannery O'Connor" },
    { quote: "Being a good writer is 3% talent, 97% not being distracted by the internet.", author: "Anonymous" },
    { quote: "Substitute 'damn' every time you're inclined to write 'very'; your editor will delete it and the writing will be just as it should be.", author: "Mark Twain" },
    { quote: "Don't tell me the moon is shining; show me the glint of light on broken glass.", author: "Anton Chekhov" },
    { quote: "The best way to become a better writer is to become a better person.", author: "William Zinsser" },
    { quote: "I try to leave out the parts that people skip.", author: "Elmore Leonard" },
    { quote: "Good writing is supposed to evoke sensation in the reader—not the fact that it is raining, but the feeling of being rained upon.", author: "E.L. Doctorow" },
    { quote: "Writing is thinking. To write well is to think clearly. That's why it's so hard.", author: "David McCullough" },
    { quote: "The road to hell is paved with adverbs.", author: "Stephen King" },
    { quote: "Write what you know. That should leave you with a lot of free time.", author: "Howard Nemerov" },
    { quote: "A word after a word after a word is power.", author: "Margaret Atwood" },
    { quote: "Stories are light. Light is precious in a world so dark. Begin at the beginning. Tell a story. Make some light.", author: "Kate DiCamillo" },
    { quote: "Writing is not life, but I think that sometimes it can be a way back to life.", author: "Stephen King" },
    { quote: "One day I will find the right words, and they will be simple.", author: "Jack Kerouac" },
    { quote: "Writers are not just people who sit down and write. They hazard themselves.", author: "Maya Angelou" },
    { quote: "There is no greater agony than bearing an untold story inside you.", author: "Maya Angelou" },
    { quote: "The writer's job is not to judge but to understand.", author: "Ernest Hemingway" },
    { quote: "Write your story as it needs to be written. Write it honestly, and tell it as best you can.", author: "Neil Gaiman" },
    { quote: "The greatest part of a writer's time is spent in reading, in order to write; a man will turn over half a library to make one book.", author: "Samuel Johnson" },
    { quote: "Writing is its own reward.", author: "Henry Miller" },
    { quote: "A blank piece of paper is God's way of telling us how hard it is to be God.", author: "Sidney Sheldon" },
    { quote: "If you don't have time to read, you don't have the time (or the tools) to write. Simple as that.", author: "Stephen King" },
    { quote: "Write only if you cannot live without writing. Write only what you alone can write.", author: "Elie Wiesel" },
    { quote: "You can always edit a bad page. You can't edit a blank page.", author: "Jodi Picoult" },
    { quote: "The writer must believe that what they are doing is the most important thing in the world.", author: "John Steinbeck" },
    { quote: "A professional writer is an amateur who didn't quit.", author: "Richard Bach" },
    { quote: "There are three rules for writing a novel. Unfortunately, no one knows what they are.", author: "W. Somerset Maugham" },
    { quote: "I love deadlines. I love the whooshing noise they make as they go by.", author: "Douglas Adams" },
    { quote: "Any word you have to hunt for in a thesaurus is the wrong word.", author: "Stephen King" },
    { quote: "If it sounds like writing, I rewrite it.", author: "Elmore Leonard" },
    { quote: "In writing, you must kill all your darlings.", author: "William Faulkner" },
    { quote: "The most valuable of all talents is that of never using two words when one will do.", author: "Thomas Jefferson" },
    { quote: "A writer who waits for ideal conditions under which to work will die without putting a word on paper.", author: "E.B. White" },
    { quote: "Writing is a lot easier if you have something to say.", author: "Sholem Asch" },
    { quote: "Read, read, read. Read everything—trash, classics, good and bad, and see how they do it.", author: "William Faulkner" },
    { quote: "Don't wait for the muse. She has a lousy work ethic. Writers just write.", author: "Barbara Kingsolver" },
    { quote: "Writing is like driving at night in the fog. You can only see as far as your headlights, but you can make the whole trip that way.", author: "E.L. Doctorow" },
    { quote: "The pages are still blank, but there is a miraculous feeling of the words being there, written in invisible ink and clamoring to become visible.", author: "Vladimir Nabokov" },
    { quote: "Writing a novel is like driving a car at night. You can see only as far as your headlights, but you can make the whole trip that way.", author: "E.L. Doctorow" },
    { quote: "To produce a mighty book, you must choose a mighty theme.", author: "Herman Melville" },
    { quote: "If you want to change the world, pick up your pen and write.", author: "Martin Luther" },
    { quote: "The art of writing is the art of discovering what you believe.", author: "Gustave Flaubert" },
    { quote: "Writing is a form of therapy; sometimes I wonder how all those who do not write compose or paint can manage to escape the madness.", author: "Graham Greene" },
    { quote: "Write what should not be forgotten.", author: "Isabel Allende" },
    { quote: "Tears are words that need to be written.", author: "Paulo Coelho" },
    { quote: "Words have no power to impress the mind without the exquisite horror of their reality.", author: "Edgar Allan Poe" },
    { quote: "Writing is easy. All you have to do is cross out the wrong words.", author: "Mark Twain" },
    { quote: "The only kind of writing is rewriting.", author: "Ernest Hemingway" },
    { quote: "If you tell the truth, you don't have to remember anything.", author: "Mark Twain" },
    { quote: "The writer's job is to get the main character up a tree, and then once they are up there, throw rocks at them.", author: "Vladimir Nabokov" },
    { quote: "Writing is the struggle to understand.", author: "Gabriel García Márquez" },
    { quote: "We are all apprentices in a craft where no one ever becomes a master.", author: "Ernest Hemingway" },
    { quote: "The worst enemy to creativity is self-doubt.", author: "Sylvia Plath" },
    { quote: "You fail only if you stop writing.", author: "Ray Bradbury" },
    { quote: "Get it down. Take chances. It may be bad, but it's the only way you can do anything really good.", author: "William Faulkner" },
    { quote: "Writing is a way of talking without being interrupted.", author: "Jules Renard" },
    { quote: "There is nothing to writing. All you do is sit down and bleed.", author: "Ernest Hemingway" },
    { quote: "Writing is like sex. First you do it for love, then you do it for your friends, and then you do it for money.", author: "Virginia Woolf" },
    { quote: "The pen is the tongue of the mind.", author: "Miguel de Cervantes" },
    { quote: "Better to write for yourself and have no public, than to write for the public and have no self.", author: "Cyril Connolly" },
    { quote: "A writer is someone who has taught their mind to misbehave.", author: "Oscar Wilde" },
    { quote: "Don't bend; don't water it down; don't try to make it logical; don't edit your own soul according to the fashion.", author: "Franz Kafka" },
    { quote: "Writing comes more easily if you have something to say.", author: "Sholem Asch" }
  ];

  // Essay Management State
  const [essays, setEssays] = useState({
    drafts: [],
    completed: []
  });
  const [currentEssay, setCurrentEssay] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentQuote, setCurrentQuote] = useState(0); // Default to Hemingway
const writerQuotes = [
  { quote: "The first draft of anything is shit.", author: "Ernest Hemingway" },
    { quote: "There is nothing to writing. All you do is sit down at a typewriter and bleed.", author: "Ernest Hemingway" },
    { quote: "Write drunk, edit sober.", author: "Ernest Hemingway" },
    { quote: "You can't wait for inspiration. You have to go after it with a club.", author: "Jack London" },
    { quote: "Start writing, no matter what. The water does not flow until the faucet is turned on.", author: "Louis L'Amour" },
    { quote: "If there's a book that you want to read, but it hasn't been written yet, then you must write it.", author: "Toni Morrison" },
    { quote: "We write to taste life twice, in the moment and in retrospect.", author: "Anaïs Nin" },
    { quote: "Either write something worth reading or do something worth writing.", author: "Benjamin Franklin" },
    { quote: "The scariest moment is always just before you start.", author: "Stephen King" },
    { quote: "You don't start out writing good stuff. You start out writing crap and thinking it's good stuff, and then gradually you get better at it.", author: "Octavia Butler" },
    { quote: "Writing is an exploration. You start from nothing and learn as you go.", author: "E.L. Doctorow" },
    { quote: "No tears in the writer, no tears in the reader. No surprise in the writer, no surprise in the reader.", author: "Robert Frost" },
    { quote: "The first draft is just you telling yourself the story.", author: "Terry Pratchett" },
    { quote: "Write what disturbs you, what you fear, what you have not been willing to speak about.", author: "Natalie Goldberg" },
    { quote: "A writer is someone for whom writing is more difficult than it is for other people.", author: "Thomas Mann" },
    { quote: "Writing is rewriting. A writer must learn to deepen characters, trim writing, intensify scenes.", author: "Pearl S. Buck" },
    { quote: "The difference between the right word and the almost right word is the difference between lightning and a lightning bug.", author: "Mark Twain" },
    { quote: "Words are sacred. They deserve respect. If you get the right ones, in the right order, you can nudge the world a little.", author: "Tom Stoppard" },
    { quote: "I write to give myself strength. I write to be the characters that I am not. I write to explore all the things I'm afraid of.", author: "Joss Whedon" },
    { quote: "If you want to be a writer, you must do two things above all others: read a lot and write a lot.", author: "Stephen King" },
    { quote: "Easy reading is damn hard writing.", author: "Nathaniel Hawthorne" },
    { quote: "Writing is the only thing that when I do it, I don't feel I should be doing something else.", author: "Gloria Steinem" },
    { quote: "The role of a writer is not to say what we can all say, but what we are unable to say.", author: "Anaïs Nin" },
    { quote: "A writer is a world trapped in a person.", author: "Victor Hugo" },
    { quote: "Description begins in the writer's imagination but should finish in the reader's.", author: "Stephen King" },
    { quote: "Writing is the painting of the voice.", author: "Voltaire" },
    { quote: "You must stay drunk on writing so reality cannot destroy you.", author: "Ray Bradbury" },
    { quote: "Write hard and clear about what hurts.", author: "Ernest Hemingway" },
    { quote: "The purpose of a writer is to keep civilization from destroying itself.", author: "Albert Camus" },
    { quote: "I can shake off everything as I write; my sorrows disappear, my courage is reborn.", author: "Anne Frank" },
    { quote: "Writing is a struggle against silence.", author: "Carlos Fuentes" },
    { quote: "Lock up your libraries if you like; but there is no gate, no lock, no bolt that you can set upon the freedom of my mind.", author: "Virginia Woolf" },
    { quote: "Writing is an act of faith, not a trick of grammar.", author: "E.B. White" },
    { quote: "Every secret of a writer's soul, every experience of their life, is written into their work.", author: "Virginia Woolf" },
    { quote: "The best time for planning a book is while you're doing the dishes.", author: "Agatha Christie" },
    { quote: "I write because I don't know what I think until I read what I say.", author: "Flannery O'Connor" },
    { quote: "Fill your paper with the breathings of your heart.", author: "William Wordsworth" },
    { quote: "Writing is a socially acceptable form of schizophrenia.", author: "E.L. Doctorow" },
    { quote: "The beautiful part of writing is that you don't have to get it right the first time, unlike, say, a brain surgeon.", author: "Robert Cormier" },
    { quote: "I write to discover what I know.", author: "Flannery O'Connor" },
    { quote: "Being a good writer is 3% talent, 97% not being distracted by the internet.", author: "Anonymous" },
    { quote: "Substitute 'damn' every time you're inclined to write 'very'; your editor will delete it and the writing will be just as it should be.", author: "Mark Twain" },
    { quote: "Don't tell me the moon is shining; show me the glint of light on broken glass.", author: "Anton Chekhov" },
    { quote: "The best way to become a better writer is to become a better person.", author: "William Zinsser" },
    { quote: "I try to leave out the parts that people skip.", author: "Elmore Leonard" },
    { quote: "Good writing is supposed to evoke sensation in the reader—not the fact that it is raining, but the feeling of being rained upon.", author: "E.L. Doctorow" },
    { quote: "Writing is thinking. To write well is to think clearly. That's why it's so hard.", author: "David McCullough" },
    { quote: "The road to hell is paved with adverbs.", author: "Stephen King" },
    { quote: "Write what you know. That should leave you with a lot of free time.", author: "Howard Nemerov" },
    { quote: "A word after a word after a word is power.", author: "Margaret Atwood" },
    { quote: "Stories are light. Light is precious in a world so dark. Begin at the beginning. Tell a story. Make some light.", author: "Kate DiCamillo" },
    { quote: "Writing is not life, but I think that sometimes it can be a way back to life.", author: "Stephen King" },
    { quote: "One day I will find the right words, and they will be simple.", author: "Jack Kerouac" },
    { quote: "Writers are not just people who sit down and write. They hazard themselves.", author: "Maya Angelou" },
    { quote: "There is no greater agony than bearing an untold story inside you.", author: "Maya Angelou" },
    { quote: "The writer's job is not to judge but to understand.", author: "Ernest Hemingway" },
    { quote: "Write your story as it needs to be written. Write it honestly, and tell it as best you can.", author: "Neil Gaiman" },
    { quote: "The greatest part of a writer's time is spent in reading, in order to write; a man will turn over half a library to make one book.", author: "Samuel Johnson" },
    { quote: "Writing is its own reward.", author: "Henry Miller" },
    { quote: "A blank piece of paper is God's way of telling us how hard it is to be God.", author: "Sidney Sheldon" },
    { quote: "If you don't have time to read, you don't have the time (or the tools) to write. Simple as that.", author: "Stephen King" },
    { quote: "Write only if you cannot live without writing. Write only what you alone can write.", author: "Elie Wiesel" },
    { quote: "You can always edit a bad page. You can't edit a blank page.", author: "Jodi Picoult" },
    { quote: "The writer must believe that what they are doing is the most important thing in the world.", author: "John Steinbeck" },
    { quote: "A professional writer is an amateur who didn't quit.", author: "Richard Bach" },
    { quote: "There are three rules for writing a novel. Unfortunately, no one knows what they are.", author: "W. Somerset Maugham" },
    { quote: "I love deadlines. I love the whooshing noise they make as they go by.", author: "Douglas Adams" },
    { quote: "Any word you have to hunt for in a thesaurus is the wrong word.", author: "Stephen King" },
    { quote: "If it sounds like writing, I rewrite it.", author: "Elmore Leonard" },
    { quote: "In writing, you must kill all your darlings.", author: "William Faulkner" },
    { quote: "The most valuable of all talents is that of never using two words when one will do.", author: "Thomas Jefferson" },
    { quote: "A writer who waits for ideal conditions under which to work will die without putting a word on paper.", author: "E.B. White" },
    { quote: "Writing is a lot easier if you have something to say.", author: "Sholem Asch" },
    { quote: "Read, read, read. Read everything—trash, classics, good and bad, and see how they do it.", author: "William Faulkner" },
    { quote: "Don't wait for the muse. She has a lousy work ethic. Writers just write.", author: "Barbara Kingsolver" },
    { quote: "Writing is like driving at night in the fog. You can only see as far as your headlights, but you can make the whole trip that way.", author: "E.L. Doctorow" },
    { quote: "The pages are still blank, but there is a miraculous feeling of the words being there, written in invisible ink and clamoring to become visible.", author: "Vladimir Nabokov" },
    { quote: "Writing a novel is like driving a car at night. You can see only as far as your headlights, but you can make the whole trip that way.", author: "E.L. Doctorow" },
    { quote: "To produce a mighty book, you must choose a mighty theme.", author: "Herman Melville" },
    { quote: "If you want to change the world, pick up your pen and write.", author: "Martin Luther" },
    { quote: "The art of writing is the art of discovering what you believe.", author: "Gustave Flaubert" },
    { quote: "Writing is a form of therapy; sometimes I wonder how all those who do not write compose or paint can manage to escape the madness.", author: "Graham Greene" },
    { quote: "Write what should not be forgotten.", author: "Isabel Allende" },
    { quote: "Tears are words that need to be written.", author: "Paulo Coelho" },
    { quote: "Words have no power to impress the mind without the exquisite horror of their reality.", author: "Edgar Allan Poe" },
    { quote: "Writing is easy. All you have to do is cross out the wrong words.", author: "Mark Twain" },
    { quote: "The only kind of writing is rewriting.", author: "Ernest Hemingway" },
    { quote: "If you tell the truth, you don't have to remember anything.", author: "Mark Twain" },
    { quote: "The writer's job is to get the main character up a tree, and then once they are up there, throw rocks at them.", author: "Vladimir Nabokov" },
    { quote: "Writing is the struggle to understand.", author: "Gabriel García Márquez" },
    { quote: "We are all apprentices in a craft where no one ever becomes a master.", author: "Ernest Hemingway" },
    { quote: "The worst enemy to creativity is self-doubt.", author: "Sylvia Plath" },
    { quote: "You fail only if you stop writing.", author: "Ray Bradbury" },
    { quote: "Get it down. Take chances. It may be bad, but it's the only way you can do anything really good.", author: "William Faulkner" },
    { quote: "Writing is a way of talking without being interrupted.", author: "Jules Renard" },
    { quote: "There is nothing to writing. All you do is sit down and bleed.", author: "Ernest Hemingway" },
    { quote: "Writing is like sex. First you do it for love, then you do it for your friends, and then you do it for money.", author: "Virginia Woolf" },
    { quote: "The pen is the tongue of the mind.", author: "Miguel de Cervantes" },
    { quote: "Better to write for yourself and have no public, than to write for the public and have no self.", author: "Cyril Connolly" },
    { quote: "A writer is someone who has taught their mind to misbehave.", author: "Oscar Wilde" },
    { quote: "Don't bend; don't water it down; don't try to make it logical; don't edit your own soul according to the fashion.", author: "Franz Kafka" },
    { quote: "Writing comes more easily if you have something to say.", author: "Sholem Asch" }
  ];

  // Essay Management State
  const [essays, setEssays] = useState({
    drafts: [],
    completed: []
  });
  const [currentEssay, setCurrentEssay] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [currentQuote, setCurrentQuote] = useState(0); // Default to Hemingway
  
  // Editing State
  const [essay, setEssay] = useState('');
  const [essayVolume, setEssayVolume] = useState('');
  const [essayNumber, setEssayNumber] = useState('');
  const [essayTitle, setEssayTitle] = useState('');
  const [essaySubtitle, setEssaySubtitle] = useState('');
  const [targetWordCount, setTargetWordCount] = useState(500);
  const [suggestions, setSuggestions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('cuts');
  const [copied, setCopied] = useState(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);
  
  // Modal State
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveToFolder, setSaveToFolder] = useState('drafts');

  // Initialize authentication and load user data
  useEffect(() => {
    let authSubscription;

    const initializeAuth = async () => {
      try {
        // Check if user is already logged in
        const { data: { user } } = await auth.getUser();
        
        if (user) {
          setUser(user);
          await loadUserEssays();
        }
        
        // Listen for auth state changes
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

    // Cleanup subscription on unmount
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

      // Group essays by folder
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
    if (currentEssay) {
      const hasChanges = essay !== currentEssay.content || 
                        essayTitle !== currentEssay.title ||
                        essaySubtitle !== (currentEssay.subtitle || '') ||
                        essayVolume !== (currentEssay.volume || '') ||
                        essayNumber !== currentEssay.number;
      setUnsavedChanges(hasChanges);
    }
  }, [essay, essayTitle, essaySubtitle, essayVolume, essayNumber, currentEssay]);

  // Word counting and stats
  const countWords = (text) => {
    if (!text.trim()) return 0;
    return text.trim().split(/\s+/).length;
  };

  const countEmDashes = (text) => {
    return (text.match(/—/g) || []).length;
  };

  const countParagraphs = (text) => {
    if (!text.trim()) return 0;
    return text.split(/\n\n+/).filter(p => p.trim().length > 0).length;
  };

  const currentWordCount = countWords(essay);
  const wordsToRemove = Math.max(0, currentWordCount - targetWordCount);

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

  // Essay Management Functions
  const createNewEssay = () => {
    if (unsavedChanges) {
      if (!confirm('You have unsaved changes. Create new essay anyway?')) {
        return;
      }
    }
    setCurrentEssay(null);
    setEssay('');
    setEssayVolume('');
    setEssayNumber('');
    setEssayTitle('');
    setEssaySubtitle('');
    setTargetWordCount(500);
    setSuggestions(null);
    setUnsavedChanges(false);
  };

  const saveEssay = () => {
    if (!essay.trim()) {
      setError('Cannot save an empty essay');
      return;
    }
    setShowSaveModal(true);
  };

  const confirmSave = async () => {
    const essayData = {
      volume: essayVolume,
      number: essayNumber,
      title: essayTitle || 'Untitled Essay',
      subtitle: essaySubtitle,
      content: essay,
      target_word_count: targetWordCount,
      word_count: currentWordCount,
      folder: currentEssay?.folder || saveToFolder,
      updated_at: new Date().toISOString()
    };

    try {
      if (currentEssay) {
        // Update existing essay
        const { data, error } = await essaysAPI.update(currentEssay.id, essayData);
        if (error) throw error;
        
        const updatedEssay = data[0];
        setCurrentEssay(updatedEssay);
        
        // Update local state
        setEssays(prev => {
          const newEssays = { ...prev };
          const oldFolder = currentEssay.folder;
          const newFolder = updatedEssay.folder;
          
          if (oldFolder !== newFolder) {
            // Moving to different folder
            newEssays[oldFolder] = newEssays[oldFolder].filter(e => e.id !== currentEssay.id);
            newEssays[newFolder] = [...newEssays[newFolder], updatedEssay];
          } else {
            // Updating in same folder
            newEssays[newFolder] = newEssays[newFolder].map(e => 
              e.id === currentEssay.id ? updatedEssay : e
            );
          }
          
          return newEssays;
        });
      } else {
        // Create new essay
        const { data, error } = await essaysAPI.create(essayData);
        if (error) throw error;
        
        const newEssay = data[0];
        setCurrentEssay(newEssay);
        
        // Update local state
        setEssays(prev => ({
          ...prev,
          [newEssay.folder]: [...prev[newEssay.folder], newEssay]
        }));
      }
      
      setUnsavedChanges(false);
      setShowSaveModal(false);
    } catch (error) {
      console.error('Save error:', error);
      setError('Failed to save essay: ' + error.message);
    }
  };

  const loadEssay = (essayData) => {
    if (unsavedChanges) {
      if (!confirm('You have unsaved changes. Load this essay anyway?')) {
        return;
      }
    }
    setCurrentEssay(essayData);
    setEssay(essayData.content);
    setEssayVolume(essayData.volume || '');
    setEssayNumber(essayData.number || '');
    setEssayTitle(essayData.title);
    setEssaySubtitle(essayData.subtitle || '');
    setTargetWordCount(essayData.target_word_count || 500);
    setSuggestions(null);
    setUnsavedChanges(false);
  };

  const deleteEssay = async (folder, essayId) => {
    if (!confirm('Are you sure you want to delete this essay? This cannot be undone.')) {
      return;
    }
    
    try {
      const { error } = await essaysAPI.delete(essayId);
      if (error) throw error;
      
      // Update local state
      setEssays(prev => ({
        ...prev,
        [folder]: prev[folder].filter(e => e.id !== essayId)
      }));
      
      if (currentEssay?.id === essayId) {
        createNewEssay();
      }
    } catch (error) {
      console.error('Delete error:', error);
      setError('Failed to delete essay: ' + error.message);
    }
  };

  const moveEssay = async (essayId, fromFolder, toFolder) => {
    try {
      const { data, error } = await essaysAPI.update(essayId, { folder: toFolder });
      if (error) throw error;
      
      const updatedEssay = data[0];
      
      // Update local state
      setEssays(prev => ({
        ...prev,
        [fromFolder]: prev[fromFolder].filter(e => e.id !== essayId),
        [toFolder]: [...prev[toFolder], updatedEssay]
      }));
      
      if (currentEssay?.id === essayId) {
        setCurrentEssay(prev => ({ ...prev, folder: toFolder }));
      }
    } catch (error) {
      console.error('Move error:', error);
      setError('Failed to move essay: ' + error.message);
    }
  };

  const exportEssays = () => {
    // Convert to the format expected by the import function
    const exportData = {
      drafts: essays.drafts.map(essay => ({
        id: essay.id,
        volume: essay.volume,
        number: essay.number,
        title: essay.title,
        subtitle: essay.subtitle,
        content: essay.content,
        targetWordCount: essay.target_word_count,
        wordCount: essay.word_count,
        lastModified: essay.updated_at,
        folder: essay.folder
      })),
      completed: essays.completed.map(essay => ({
        id: essay.id,
        volume: essay.volume,
        number: essay.number,
        title: essay.title,
        subtitle: essay.subtitle,
        content: essay.content,
        targetWordCount: essay.target_word_count,
        wordCount: essay.word_count,
        lastModified: essay.updated_at,
        folder: essay.folder
      }))
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hemingways-desk-essays-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const importEssays = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const imported = JSON.parse(e.target.result);
        
        // Validate the structure
        if (imported.drafts && imported.completed && 
            Array.isArray(imported.drafts) && Array.isArray(imported.completed)) {
          
          const shouldMerge = essays.drafts.length > 0 || essays.completed.length > 0;
          let importData = imported;
          
          if (shouldMerge) {
            const merge = confirm('You have existing essays. Merge with imported essays (OK) or replace all essays (Cancel)?');
            if (!merge) {
              importData = imported;
            } else {
              importData = {
                drafts: [...essays.drafts, ...imported.drafts],
                completed: [...essays.completed, ...imported.completed]
              };
            }
          }
          
          // Save imported essays to Supabase
          const allImportedEssays = [...importData.drafts, ...importData.completed];
          
          for (const essay of allImportedEssays) {
            const essayData = {
              volume: essay.volume,
              number: essay.number,
              title: essay.title,
              subtitle: essay.subtitle,
              content: essay.content,
              target_word_count: essay.targetWordCount || essay.target_word_count,
              word_count: essay.wordCount || essay.word_count,
              folder: essay.folder
            };
            
            try {
              await essaysAPI.create(essayData);
            } catch (error) {
              console.error('Error importing essay:', error);
            }
          }
          
          // Reload essays from database
          await loadUserEssays();
          alert('Essays imported successfully!');
        } else {
          alert('Invalid file format. Please select a valid Hemingway\'s Desk export file.');
        }
      } catch (err) {
        console.error('Import error:', err);
        alert('Failed to import essays. The file may be corrupted.');
      }
    };
    reader.readAsText(file);
    
    // Reset the input so the same file can be imported again if needed
    event.target.value = '';
  };
  const createNewEssay = () => {
    if (unsavedChanges) {
      if (!confirm('You have unsaved changes. Create new essay anyway?')) {
        return;
      }
    }
    setCurrentEssay(null);
    setEssay('');
    setEssayVolume('');
    setEssayNumber('');
    setEssayTitle('');
    setEssaySubtitle('');
    setTargetWordCount(500);
    setSuggestions(null);
    setUnsavedChanges(false);
  };

  const saveEssay = () => {
    if (!essay.trim()) {
      setError('Cannot save an empty essay');
      return;
    }
    setShowSaveModal(true);
  };

  const confirmSave = () => {
    const essayData = {
      id: currentEssay?.id || Date.now().toString(),
      volume: essayVolume,
      number: essayNumber,
      title: essayTitle || 'Untitled Essay',
      subtitle: essaySubtitle,
      content: essay,
      targetWordCount,
      wordCount: currentWordCount,
      lastModified: new Date().toISOString(),
      folder: currentEssay?.folder || saveToFolder
    };

    setEssays(prev => {
      const newEssays = { ...prev };
      const folder = essayData.folder;
      
      if (currentEssay) {
        // Update existing essay
        const oldFolder = currentEssay.folder;
        if (oldFolder !== folder) {
          // Moving to different folder
          newEssays[oldFolder] = newEssays[oldFolder].filter(e => e.id !== currentEssay.id);
          newEssays[folder] = [...newEssays[folder], essayData];
        } else {
          // Updating in same folder
          newEssays[folder] = newEssays[folder].map(e => 
            e.id === currentEssay.id ? essayData : e
          );
        }
      } else {
        // New essay
        newEssays[folder] = [...newEssays[folder], essayData];
      }
      
      return newEssays;
    });

    setCurrentEssay(essayData);
    setUnsavedChanges(false);
    setShowSaveModal(false);
  };

  const loadEssay = (essayData) => {
    if (unsavedChanges) {
      if (!confirm('You have unsaved changes. Load this essay anyway?')) {
        return;
      }
    }
    setCurrentEssay(essayData);
    setEssay(essayData.content);
    setEssayVolume(essayData.volume || '');
    setEssayNumber(essayData.number || '');
    setEssayTitle(essayData.title);
    setEssaySubtitle(essayData.subtitle || '');
    setTargetWordCount(essayData.targetWordCount || 500);
    setSuggestions(null);
    setUnsavedChanges(false);
  };

  const deleteEssay = (folder, essayId) => {
    if (!confirm('Are you sure you want to delete this essay? This cannot be undone.')) {
      return;
    }
    
    setEssays(prev => ({
      ...prev,
      [folder]: prev[folder].filter(e => e.id !== essayId)
    }));
    
    if (currentEssay?.id === essayId) {
      createNewEssay();
    }
  };

  const moveEssay = (essayId, fromFolder, toFolder) => {
    setEssays(prev => {
      const essay = prev[fromFolder].find(e => e.id === essayId);
      if (!essay) return prev;
      
      return {
        ...prev,
        [fromFolder]: prev[fromFolder].filter(e => e.id !== essayId),
        [toFolder]: [...prev[toFolder], { ...essay, folder: toFolder }]
      };
    });
    
    if (currentEssay?.id === essayId) {
      setCurrentEssay(prev => ({ ...prev, folder: toFolder }));
    }
  };

  const exportEssays = () => {
    const dataStr = JSON.stringify(essays, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hemingways-desk-essays-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const importEssays = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const imported = JSON.parse(e.target.result);
        
        // Validate the structure
        if (imported.drafts && imported.completed && 
            Array.isArray(imported.drafts) && Array.isArray(imported.completed)) {
          
          // Merge with existing essays (in case user wants to keep both)
          const shouldMerge = essays.drafts.length > 0 || essays.completed.length > 0;
          
          if (shouldMerge) {
            const merge = confirm('You have existing essays. Merge with imported essays (OK) or replace all essays (Cancel)?');
            if (merge) {
              setEssays({
                drafts: [...essays.drafts, ...imported.drafts],
                completed: [...essays.completed, ...imported.completed]
              });
            } else {
              setEssays(imported);
            }
          } else {
            setEssays(imported);
          }
          
          alert('Essays imported successfully!');
        } else {
          alert('Invalid file format. Please select a valid Hemingway\'s Desk export file.');
        }
      } catch (err) {
        console.error('Import error:', err);
        alert('Failed to import essays. The file may be corrupted.');
      }
    };
    reader.readAsText(file);
    
    // Reset the input so the same file can be imported again if needed
    event.target.value = '';
  };

  const formatEssayName = (essay) => {
    const parts = [];
    if (essay.volume) parts.push(`Vol ${essay.volume}`);
    if (essay.number) parts.push(`#${essay.number}`);
    if (parts.length > 0) parts.push('-');
    parts.push(essay.title);
    if (essay.subtitle) parts.push(`: ${essay.subtitle}`);
    return parts.join(' ').replace(' - ', ' - '); // Clean up spacing
  };

  // AI Suggestions
  const getSuggestions = async () => {
    if (!essay.trim()) {
      setError('Please paste your essay first');
      return;
    }

    setLoading(true);
    setError(null);
    setSuggestions(null);

    const isOverTarget = currentWordCount > targetWordCount;
    const isUnderTarget = currentWordCount < targetWordCount;
    const wordsNeeded = Math.abs(currentWordCount - targetWordCount);

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 12000,
          messages: [
            {
              role: 'user',
              content: `You are an expert writing coach analyzing this essay against a specific author's style guide.

ESSAY STATS:
- Current word count: ${currentWordCount}
- Target word count: ${targetWordCount}
- ${isOverTarget ? `Need to CUT approximately ${wordsNeeded} words` : isUnderTarget ? `Need to ADD approximately ${wordsNeeded} words` : 'At target word count'}

JAMES LUDDY STYLE GUIDE:
- NEVER uses em-dashes (highly prefers commas, semicolons, or new sentences)
- Essay structure: (1) Opening hook with personal moment (2) Bridge to universal (3) Multi-perspective exploration (4) Philosophical deepening (5) Invitation to action
- Voice patterns: "I've come to realize", "I can't help but wonder", "Have you ever", "I invite you to consider"
- Must include: personal anecdote, acknowledgment of complexity, direct reader question, invitational ending
- Paragraph length: 3-7 sentences typically
- Sentence variety: Short declarative, medium complexity, longer flowing, short reflection
- Balance both/and thinking - never fully resolve tensions
- Include concrete details and specific numbers when possible
- Metaphors: nature, physical objects as concepts, journey/movement, light/shadow
- Avoid: academic jargon, excessive hedging, bullet points, "in conclusion", summaries
- Address reader as "you", share failures/uncertainties
- Titles format: [Concept]: [Explanatory Subtitle]

Please provide suggestions in these categories:

${isOverTarget ? `1. WORD CUTS: Suggest specific sentences or paragraphs to remove or significantly shorten. Focus on redundancy, less critical information, or verbose phrasing.` : ''}

2. EM-DASH FIXES: Find ALL instances of em-dashes (—) and suggest how to either remove the sentence or rework the phrasing to eliminate the em-dash (this is CRITICAL as the author NEVER uses em-dashes).

3. PARAGRAPH RESTRUCTURING: Analyze paragraph structure and suggest splits or combinations while maintaining introduction/conclusion flow.

${isUnderTarget ? `4. EXPANSION IDEAS: Suggest specific places where the essay could be expanded with additional evidence, deeper analysis, or relevant context.` : ''}

5. STYLE GUIDE ALIGNMENT: Analyze the essay against James Luddy's style guide and suggest specific improvements:
   - Check for required elements (personal anecdote, reader questions, invitational ending)
   - Identify voice pattern opportunities (replace generic phrases with signature phrases)
   - Suggest where to add concrete details or specific numbers
   - Flag structural issues (missing sections, weak transitions)
   - Note tone mismatches (too academic, too prescriptive, not vulnerable enough)
   - Identify opportunities for both/and complexity instead of either/or thinking

Format your response as JSON with this EXACT structure:
{
  ${isOverTarget ? `"cuts": [
    {
      "textToRemove": "exact quote",
      "reason": "why it can be removed",
      "wordsSaved": number,
      "replacementText": null
    }
  ],` : '"cuts": [],'}
  "emDashFixes": [
    {
      "textToRemove": "exact sentence with em-dash",
      "reason": "explanation",
      "wordsSaved": number if removing entirely,
      "replacementText": "rewritten version without em-dash (or null if removing)"
    }
  ],
  "paragraphRestructuring": [
    {
      "textToRemove": "paragraph(s) to restructure",
      "reason": "why restructure (split/combine)",
      "wordsSaved": number (negative if adding),
      "replacementText": "restructured paragraph(s)"
    }
  ]${isUnderTarget ? `,
  "expansions": [
    {
      "location": "quote of the sentence/paragraph to expand after",
      "reason": "what's missing or could be developed",
      "wordsAdded": estimated number,
      "suggestionText": "what to add"
    }
  ]` : ''},
  "styleGuide": [
    {
      "category": "Structure|Voice|Details|Complexity|Tone",
      "issue": "brief description of what's missing or wrong",
      "textToRemove": "exact quote if replacing text, or null",
      "replacementText": "suggested replacement text, or null if adding new content",
      "location": "where to add if textToRemove is null",
      "reason": "why this improves alignment with James Luddy's style"
    }
  ]
}

HERE'S THE ESSAY:

${essay}

CRITICAL: Respond ONLY with valid JSON. NO markdown, NO backticks, NO explanatory text outside the JSON structure.`
            }
          ]
        })
      });

      if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
      }

      const data = await response.json();
      let responseText = data.content[0].text;
      
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      
      const parsedSuggestions = JSON.parse(responseText);
      setSuggestions(parsedSuggestions);
      
      if (isOverTarget && parsedSuggestions.cuts?.length > 0) {
        setActiveTab('cuts');
      } else if (parsedSuggestions.emDashFixes?.length > 0) {
        setActiveTab('dashes');
      } else if (parsedSuggestions.styleGuide?.length > 0) {
        setActiveTab('style');
      } else if (parsedSuggestions.paragraphRestructuring?.length > 0) {
        setActiveTab('paragraphs');
      } else if (isUnderTarget && parsedSuggestions.expansions?.length > 0) {
        setActiveTab('expansions');
      }
      
    } catch (err) {
      console.error('Error:', err);
      setError('Failed to get suggestions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const applySuggestion = (category, index) => {
    const suggestionList = suggestions[category];
    const suggestion = suggestionList[index];
    
    let newEssay = essay;
    
    // Handle different suggestion types based on what fields are present
    if (suggestion.replacementText && suggestion.textToRemove) {
      // Replace existing text with new text
      newEssay = essay.replace(suggestion.textToRemove, suggestion.replacementText);
    } else if (suggestion.textToRemove && !suggestion.replacementText) {
      // Just remove the text
      newEssay = essay.replace(suggestion.textToRemove, '');
    } else if (suggestion.location && suggestion.replacementText && !suggestion.textToRemove) {
      // For style guide additions - insert after the location
      newEssay = essay.replace(
        suggestion.location,
        suggestion.location + ' ' + suggestion.replacementText
      );
    } else if (suggestion.location && suggestion.suggestionText) {
      // For expansions - insert after the location
      newEssay = essay.replace(
        suggestion.location,
        suggestion.location + ' ' + suggestion.suggestionText
      );
    }
    
    setEssay(newEssay);
    
    const updatedSuggestions = {
      ...suggestions,
      [category]: suggestionList.map((s, i) => 
        i === index ? { ...s, applied: true } : s
      )
    };
    setSuggestions(updatedSuggestions);
  };

  const getCategoryCount = (category) => {
    return suggestions?.[category]?.filter(s => !s.applied).length || 0;
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(essay);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const loadSampleEssay = () => {
    const sample = `The Impact of Social Media on Modern Communication

Social media has fundamentally transformed the way people communicate in the 21st century. Platforms like Facebook, Twitter, and Instagram—which collectively have billions of users worldwide—have created unprecedented opportunities for connection and information sharing. However, these same platforms have also introduced significant challenges to meaningful human interaction.

One of the most significant benefits of social media is its ability to connect people across vast distances. Family members can stay in touch regardless of geographic separation. Friends can maintain relationships even when life takes them to different cities or countries. Professional networks can be built and maintained with ease—something that would have been impossible just a few decades ago. The speed and convenience of these connections is truly remarkable and has changed the fabric of modern society in profound ways.

However, the rise of social media has come with considerable drawbacks that cannot be ignored. Many researchers argue that online interactions lack the depth and authenticity of face-to-face communication. The carefully curated nature of social media posts—where people share only the highlights of their lives—can create unrealistic expectations and feelings of inadequacy among users. Studies have shown that excessive social media use correlates with increased rates of anxiety, depression, and loneliness, particularly among young people who have grown up with these platforms as a central part of their social lives.

Furthermore, social media has contributed to the spread of misinformation at an alarming rate. False information can travel faster than facts, and the echo chamber effect—where users primarily see content that aligns with their existing beliefs—reinforces biases and polarizes communities. This has serious implications for democratic discourse and public health, as we've seen during recent election cycles and the global pandemic.

In conclusion, while social media offers powerful tools for connection and communication, society must grapple with its negative consequences. A balanced approach—one that embraces the benefits while actively working to mitigate the harms—is essential for ensuring that these platforms serve humanity's best interests rather than undermining them. As technology continues to evolve, so too must our understanding of how to use it responsibly and effectively.`;
    setEssay(sample);
    setEssayVolume('II');
    setEssayNumber('01');
    setEssayTitle('The Impact of Social Media');
    setEssaySubtitle('Modern Communication');
  };

  const rotateQuote = () => {
    let newIndex;
    do {
      newIndex = Math.floor(Math.random() * writerQuotes.length);
    } while (newIndex === currentQuote && writerQuotes.length > 1);
    setCurrentQuote(newIndex);
  };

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
      <div className={`bg-white shadow-2xl transition-all duration-300 ${sidebarOpen ? 'w-80' : 'w-0'} overflow-hidden border-r border-gray-200`}>
        <div className="h-full flex flex-col">
          {/* Sidebar Header */}
          <div className="p-6 border-b border-gray-200 bg-gradient-to-br from-gray-50 to-white">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-800">My Essays</h2>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-1.5 hover:bg-gray-200 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            
            {/* User Info */}
            <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-3 mb-4 border border-indigo-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User size={18} className="text-indigo-600" />
                  <div>
                    <p className="text-sm font-semibold text-gray-800 truncate">
                      {user.email}
                    </p>
                    <p className="text-xs text-gray-600">
                      {essays.drafts.length + essays.completed.length} essays
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleSignOut}
                  className="p-1.5 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                  title="Sign out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            </div>
            
            <button
              onClick={createNewEssay}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-2.5 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transition-all flex items-center justify-center gap-2 mb-3 shadow-md hover:shadow-lg"
            >
              <Plus size={18} />
              New Essay
            </button>
            
            {/* Export/Import Buttons */}
            <div className="flex gap-2">
              <button
                onClick={exportEssays}
                className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-xl text-sm font-medium hover:bg-gray-200 transition-all flex items-center justify-center gap-1.5 shadow-sm hover:shadow"
                title="Export all essays to file"
              >
                <Download size={16} />
                Export
              </button>
              <label className="flex-1">
                <input
                  type="file"
                  accept=".json"
                  onChange={importEssays}
                  className="hidden"
                />
                <div className="bg-gray-100 text-gray-700 py-2 rounded-xl text-sm font-medium hover:bg-gray-200 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm hover:shadow">
                  <Upload size={16} />
                  Import
                </div>
              </label>
            </div>
          </div>

          {/* Essay Folders */}
          <div className="flex-1 overflow-y-auto p-4">
            {/* Drafts Folder */}
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3 text-amber-700 px-2">
                <FolderOpen size={20} />
                <h3 className="font-bold text-sm uppercase tracking-wide">Drafts</h3>
                <span className="text-xs bg-amber-100 px-2 py-0.5 rounded-full font-semibold">
                  {essays.drafts.length}
                </span>
              </div>
              <div className="space-y-2">
                {essays.drafts.length === 0 ? (
                  <p className="text-sm text-gray-400 italic pl-4 py-2">No drafts yet</p>
                ) : (
                  essays.drafts.map(essayData => (
                    <div
                      key={essayData.id}
                      className={`group p-3 rounded-xl border-2 transition-all cursor-pointer ${
                        currentEssay?.id === essayData.id
                          ? 'border-indigo-300 bg-gradient-to-br from-indigo-50 to-purple-50 shadow-md'
                          : 'border-gray-200 hover:border-amber-300 hover:bg-amber-50/50 hover:shadow-sm'
                      }`}
                    >
                      <div onClick={() => loadEssay(essayData)}>
                        <h4 className="font-semibold text-sm text-gray-800 mb-1.5 line-clamp-1">
                          {formatEssayName(essayData)}
                        </h4>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span className="font-medium">{essayData.wordCount} words</span>
                          <span className="text-xs">{new Date(essayData.lastModified).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                        </div>
                      </div>
                      <div className="flex gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => moveEssay(essayData.id, 'drafts', 'completed')}
                          className="flex-1 text-xs bg-green-100 text-green-700 py-1.5 rounded-lg hover:bg-green-200 font-medium transition-colors flex items-center justify-center gap-1"
                          title="Move to Completed"
                        >
                          Complete
                          <ChevronRight size={14} />
                        </button>
                        <button
                          onClick={() => deleteEssay('drafts', essayData.id)}
                          className="text-xs bg-red-100 text-red-700 px-3 py-1.5 rounded-lg hover:bg-red-200 font-medium transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Completed Folder */}
            <div>
              <div className="flex items-center gap-2 mb-3 text-green-700 px-2">
                <Folder size={20} />
                <h3 className="font-bold text-sm uppercase tracking-wide">Completed</h3>
                <span className="text-xs bg-green-100 px-2 py-0.5 rounded-full font-semibold">
                  {essays.completed.length}
                </span>
              </div>
              <div className="space-y-2">
                {essays.completed.length === 0 ? (
                  <p className="text-sm text-gray-400 italic pl-4 py-2">No completed essays yet</p>
                ) : (
                  essays.completed.map(essayData => (
                    <div
                      key={essayData.id}
                      className={`group p-3 rounded-xl border-2 transition-all cursor-pointer ${
                        currentEssay?.id === essayData.id
                          ? 'border-indigo-300 bg-gradient-to-br from-indigo-50 to-purple-50 shadow-md'
                          : 'border-gray-200 hover:border-green-300 hover:bg-green-50/50 hover:shadow-sm'
                      }`}
                    >
                      <div onClick={() => loadEssay(essayData)}>
                        <h4 className="font-semibold text-sm text-gray-800 mb-1.5 line-clamp-1">
                          {formatEssayName(essayData)}
                        </h4>
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span className="font-medium">{essayData.wordCount} words</span>
                          <span className="text-xs">{new Date(essayData.lastModified).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                        </div>
                      </div>
                      <div className="flex gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => moveEssay(essayData.id, 'completed', 'drafts')}
                          className="flex-1 text-xs bg-amber-100 text-amber-700 py-1.5 rounded-lg hover:bg-amber-200 font-medium transition-colors flex items-center justify-center gap-1"
                          title="Move to Drafts"
                        >
                          <ChevronRight size={14} className="rotate-180" />
                          To Drafts
                        </button>
                        <button
                          onClick={() => deleteEssay('completed', essayData.id)}
                          className="text-xs bg-red-100 text-red-700 px-3 py-1.5 rounded-lg hover:bg-red-200 font-medium transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-6 lg:p-8">
          {/* Header */}
          <div className="text-center mb-8 relative">
            <div className="flex items-center justify-center gap-3 mb-3">
              {!sidebarOpen && (
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="absolute left-0 top-0 p-2 bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow hover:bg-gray-50"
                >
                  <Menu size={24} className="text-gray-700" />
                </button>
              )}
              <h1 className="text-5xl font-serif font-bold bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 bg-clip-text text-transparent flex items-center gap-3">
                <FileText className="text-indigo-600" size={42} />
                Hemingway's Desk
              </h1>
            </div>
            <div className="max-w-2xl mx-auto">
              <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-gray-200/50">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 text-center">
                    <p className="text-lg italic text-gray-700 font-serif leading-relaxed mb-2">
                      "{writerQuotes[currentQuote].quote}"
                    </p>
                    <p className="text-sm text-gray-600 font-medium">
                      — {writerQuotes[currentQuote].author}
                    </p>
                  </div>
                  <button
                    onClick={rotateQuote}
                    className="flex-shrink-0 p-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-lg transition-all hover:scale-110 active:scale-95"
                    title="Get another quote"
                  >
                    <Dices size={20} />
                  </button>
                </div>
              </div>
              <p className="text-gray-600 text-sm mt-3">Your AI-powered essay editing co-pilot</p>
            </div>
          </div>

          {/* Essay Title Section */}
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 mb-6 border border-gray-200/50">
            <div className="flex items-end gap-4">
              <div className="w-28">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Volume</label>
                <input
                  type="text"
                  value={essayVolume}
                  onChange={(e) => setEssayVolume(e.target.value)}
                  placeholder="II"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white/50"
                />
              </div>
              <div className="w-28">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Number</label>
                <input
                  type="text"
                  value={essayNumber}
                  onChange={(e) => setEssayNumber(e.target.value)}
                  placeholder="25"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white/50"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Title</label>
                <input
                  type="text"
                  value={essayTitle}
                  onChange={(e) => setEssayTitle(e.target.value)}
                  placeholder="The Impact of Social Media"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white/50"
                />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Subtitle</label>
                <input
                  type="text"
                  value={essaySubtitle}
                  onChange={(e) => setEssaySubtitle(e.target.value)}
                  placeholder="Modern Communication"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all bg-white/50"
                />
              </div>
              <div className="flex flex-col items-end gap-1">
                <button
                  onClick={saveEssay}
                  disabled={!essay.trim()}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-600 to-green-500 text-white rounded-lg hover:from-green-700 hover:to-green-600 disabled:from-gray-300 disabled:to-gray-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg whitespace-nowrap"
                >
                  <Save size={18} />
                  <span className="font-medium">Save</span>
                </button>
                {unsavedChanges && (
                  <span className="flex items-center text-amber-600 text-xs font-medium">
                    <span className="w-1.5 h-1.5 bg-amber-600 rounded-full mr-1.5 animate-pulse"></span>
                    Unsaved
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6 xl:gap-8">
            {/* Left side - Essay input */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-200/50">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
                  <Edit2 size={20} className="text-indigo-600" />
                  <span>Your Essay</span>
                </h2>
                <div className="flex items-center gap-3">
                  <button
                    onClick={copyToClipboard}
                    disabled={!essay.trim()}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow"
                  >
                    {copied ? (
                      <>
                        <Check size={14} />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy size={14} />
                        Copy
                      </>
                    )}
                  </button>
                  <div className="text-right">
                    <div className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent transition-all duration-300">
                      {currentWordCount}
                    </div>
                    <div className="text-xs text-gray-500 font-medium uppercase tracking-wide">words</div>
                  </div>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-3 text-center border border-indigo-200/50 shadow-sm">
                  <div className="text-xs text-indigo-700 font-semibold mb-1">Words</div>
                  <div className="text-xl font-bold text-indigo-800">{currentWordCount}</div>
                </div>
                <div className={`rounded-xl p-3 text-center border shadow-sm ${
                  countEmDashes(essay) > 0 
                    ? 'bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200/50' 
                    : 'bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200/50'
                }`}>
                  <div className={`text-xs font-semibold mb-1 ${
                    countEmDashes(essay) > 0 ? 'text-amber-700' : 'text-gray-600'
                  }`}>Em-Dashes</div>
                  <div className={`text-xl font-bold ${
                    countEmDashes(essay) > 0 ? 'text-amber-800' : 'text-gray-700'
                  }`}>{countEmDashes(essay)}</div>
                </div>
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-3 text-center border border-blue-200/50 shadow-sm">
                  <div className="text-xs text-blue-700 font-semibold mb-1">Paragraphs</div>
                  <div className="text-xl font-bold text-blue-800">{countParagraphs(essay)}</div>
                </div>
              </div>

              <div className="relative">
                <textarea
                  value={essay}
                  onChange={(e) => setEssay(e.target.value)}
                  placeholder="Paste your essay here..."
                  className="w-full h-96 p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none bg-white/50 backdrop-blur-sm transition-all shadow-sm"
                />
                
                {!essay.trim() && (
                  <button
                    onClick={loadSampleEssay}
                    className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-indigo-100 to-purple-100 hover:from-indigo-200 hover:to-purple-200 text-indigo-700 px-6 py-3 rounded-xl text-sm font-semibold transition-all shadow-lg hover:shadow-xl hover:scale-105 flex items-center gap-2"
                  >
                    <FileText size={18} />
                    Load Example Essay
                  </button>
                )}
              </div>

              <div className="mt-4 flex items-center gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Target Word Count
                  </label>
                  <input
                    type="number"
                    value={targetWordCount}
                    onChange={(e) => setTargetWordCount(parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white/50 transition-all shadow-sm"
                  />
                </div>
                
                <div className={`flex-1 border-2 rounded-xl p-3 text-center shadow-sm ${
                  wordsToRemove > 0 
                    ? 'bg-gradient-to-br from-red-50 to-pink-50 border-red-200'
                    : currentWordCount < targetWordCount
                    ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200'
                    : 'bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200'
                }`}>
                  {wordsToRemove > 0 ? (
                    <>
                      <div className="text-2xl font-bold text-red-700">-{wordsToRemove}</div>
                      <div className="text-xs text-red-600 font-medium">words to cut</div>
                    </>
                  ) : currentWordCount < targetWordCount ? (
                    <>
                      <div className="text-2xl font-bold text-green-700">+{targetWordCount - currentWordCount}</div>
                      <div className="text-xs text-green-600 font-medium">words to add</div>
                    </>
                  ) : (
                    <>
                      <div className="text-2xl font-bold text-blue-700">✓</div>
                      <div className="text-xs text-blue-600 font-medium">at target!</div>
                    </>
                  )}
                </div>
              </div>

              <button
                onClick={getSuggestions}
                disabled={loading || !essay.trim()}
                className="w-full mt-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3.5 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Analyzing...
                  </span>
                ) : (
                  'Get AI Suggestions'
                )}
              </button>

              {error && (
                <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                  <AlertCircle className="text-red-500 flex-shrink-0" size={20} />
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              )}
            </div>

            {/* Right side - Suggestions */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-200/50">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Zap size={20} className="text-indigo-600" />
                <span>AI Suggestions</span>
              </h2>

              {!suggestions && !loading && (
                <div className="h-full flex items-center justify-center text-gray-400 py-20">
                  <div className="text-center">
                    <div className="bg-gradient-to-br from-indigo-100 to-purple-100 p-6 rounded-2xl mb-4 inline-block">
                      <Edit2 size={48} className="text-indigo-600" />
                    </div>
                    <p className="text-gray-600 font-medium mb-1">Ready to refine your essay?</p>
                    <p className="text-sm text-gray-500">Paste your essay and click "Get AI Suggestions"</p>
                    <p className="text-xs text-gray-400 mt-2">Works for cutting, expanding, and refining</p>
                  </div>
                </div>
              )}

              {loading && (
                <div className="h-full flex items-center justify-center py-20">
                  <div className="text-center">
                    <div className="relative">
                      <div className="animate-spin rounded-full h-16 w-16 border-4 border-indigo-200 border-t-indigo-600 mx-auto mb-4"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Zap size={24} className="text-indigo-600 animate-pulse" />
                      </div>
                    </div>
                    <p className="text-gray-700 font-medium">Analyzing your essay...</p>
                    <p className="text-sm text-gray-500 mt-1">This may take a moment</p>
                  </div>
                </div>
              )}

              {suggestions && (
                <div>
                  {/* Tabs */}
                  <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
                    {currentWordCount > targetWordCount && suggestions.cuts?.length > 0 && (
                      <button
                        onClick={() => setActiveTab('cuts')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap shadow-sm ${
                          activeTab === 'cuts'
                            ? 'bg-gradient-to-r from-red-100 to-pink-100 text-red-700 border-2 border-red-300 shadow-md scale-105'
                            : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <Minus size={16} />
                        Cut ({getCategoryCount('cuts')})
                      </button>
                    )}
                    
                    {suggestions.emDashFixes?.length > 0 && (
                      <button
                        onClick={() => setActiveTab('dashes')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap shadow-sm ${
                          activeTab === 'dashes'
                            ? 'bg-gradient-to-r from-amber-100 to-yellow-100 text-amber-700 border-2 border-amber-300 shadow-md scale-105'
                            : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <Zap size={16} />
                        Em-Dashes ({getCategoryCount('emDashFixes')})
                      </button>
                    )}
                    
                    {suggestions.paragraphRestructuring?.length > 0 && (
                      <button
                        onClick={() => setActiveTab('paragraphs')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap shadow-sm ${
                          activeTab === 'paragraphs'
                            ? 'bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-700 border-2 border-blue-300 shadow-md scale-105'
                            : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <Layers size={16} />
                        Paragraphs ({getCategoryCount('paragraphRestructuring')})
                      </button>
                    )}
                    
                    {currentWordCount < targetWordCount && suggestions.expansions?.length > 0 && (
                      <button
                        onClick={() => setActiveTab('expansions')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap shadow-sm ${
                          activeTab === 'expansions'
                            ? 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 border-2 border-green-300 shadow-md scale-105'
                            : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <Plus size={16} />
                        Expand ({getCategoryCount('expansions')})
                      </button>
                    )}
                    
                    {suggestions.styleGuide?.length > 0 && (
                      <button
                        onClick={() => setActiveTab('style')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap shadow-sm ${
                          activeTab === 'style'
                            ? 'bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 border-2 border-purple-300 shadow-md scale-105'
                            : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <BookOpen size={16} />
                        Style Guide ({getCategoryCount('styleGuide')})
                      </button>
                    )}
                  </div>

                  {/* Suggestion Content */}
                  <div className="space-y-4 max-h-[600px] overflow-y-auto">
                    {/* Cuts Tab */}
                    {activeTab === 'cuts' && suggestions.cuts?.map((suggestion, index) => (
                      <div key={index} className={`border rounded-lg p-4 transition-all ${
                        suggestion.applied 
                          ? 'border-gray-300 bg-gray-50 opacity-60' 
                          : 'border-red-200 hover:border-red-300 bg-red-50'
                      }`}>
                        <div className="flex items-start justify-between mb-2">
                          <span className={`text-xs font-semibold px-2 py-1 rounded ${
                            suggestion.applied
                              ? 'bg-gray-200 text-gray-600'
                              : 'bg-red-200 text-red-800'
                          }`}>
                            {suggestion.applied ? '✓ Applied' : `-${suggestion.wordsSaved} words`}
                          </span>
                        </div>
                        
                        <div className={`border-l-4 p-3 mb-2 ${
                          suggestion.applied 
                            ? 'bg-gray-100 border-gray-400'
                            : 'bg-white border-red-400'
                        }`}>
                          <p className="text-sm text-gray-700 italic">
                            "{suggestion.textToRemove.substring(0, 150)}
                            {suggestion.textToRemove.length > 150 ? '...' : ''}"
                          </p>
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-3">
                          <span className="font-semibold">Why:</span> {suggestion.reason}
                        </p>

                        <button
                          onClick={() => applySuggestion('cuts', index)}
                          disabled={suggestion.applied}
                          className={`w-full py-2 rounded transition-colors text-sm font-medium ${
                            suggestion.applied
                              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              : 'bg-red-500 text-white hover:bg-red-600'
                          }`}
                        >
                          {suggestion.applied ? 'Already Removed' : 'Remove This'}
                        </button>
                      </div>
                    ))}

                    {/* Em-Dash Fixes Tab */}
                    {activeTab === 'dashes' && suggestions.emDashFixes?.map((suggestion, index) => (
                      <div key={index} className={`border rounded-lg p-4 transition-all ${
                        suggestion.applied 
                          ? 'border-gray-300 bg-gray-50 opacity-60' 
                          : 'border-amber-200 hover:border-amber-300 bg-amber-50'
                      }`}>
                        <div className="flex items-start justify-between mb-2">
                          <span className={`text-xs font-semibold px-2 py-1 rounded ${
                            suggestion.applied
                              ? 'bg-gray-200 text-gray-600'
                              : 'bg-amber-200 text-amber-800'
                          }`}>
                            {suggestion.applied ? '✓ Applied' : `Em-Dash Fix`}
                          </span>
                        </div>
                        
                        <div className={`border-l-4 p-3 mb-2 ${
                          suggestion.applied 
                            ? 'bg-gray-100 border-gray-400'
                            : 'bg-white border-amber-400'
                        }`}>
                          <p className="text-xs text-gray-500 mb-1">ORIGINAL:</p>
                          <p className="text-sm text-gray-700 mb-2">
                            "{suggestion.textToRemove}"
                          </p>
                          {suggestion.replacementText && (
                            <>
                              <p className="text-xs text-gray-500 mb-1">SUGGESTED:</p>
                              <p className="text-sm text-green-700 font-medium">
                                "{suggestion.replacementText}"
                              </p>
                            </>
                          )}
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-3">
                          <span className="font-semibold">Why:</span> {suggestion.reason}
                        </p>

                        <button
                          onClick={() => applySuggestion('emDashFixes', index)}
                          disabled={suggestion.applied}
                          className={`w-full py-2 rounded transition-colors text-sm font-medium ${
                            suggestion.applied
                              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              : suggestion.replacementText
                              ? 'bg-amber-500 text-white hover:bg-amber-600'
                              : 'bg-red-500 text-white hover:bg-red-600'
                          }`}
                        >
                          {suggestion.applied ? 'Already Applied' : suggestion.replacementText ? 'Apply Rewrite' : 'Remove This'}
                        </button>
                      </div>
                    ))}

                    {/* Paragraph Restructuring Tab */}
                    {activeTab === 'paragraphs' && suggestions.paragraphRestructuring?.map((suggestion, index) => (
                      <div key={index} className={`border rounded-lg p-4 transition-all ${
                        suggestion.applied 
                          ? 'border-gray-300 bg-gray-50 opacity-60' 
                          : 'border-blue-200 hover:border-blue-300 bg-blue-50'
                      }`}>
                        <div className="flex items-start justify-between mb-2">
                          <span className={`text-xs font-semibold px-2 py-1 rounded ${
                            suggestion.applied
                              ? 'bg-gray-200 text-gray-600'
                              : 'bg-blue-200 text-blue-800'
                          }`}>
                            {suggestion.applied ? '✓ Applied' : 'Restructure'}
                          </span>
                        </div>
                        
                        <div className={`border-l-4 p-3 mb-2 ${
                          suggestion.applied 
                            ? 'bg-gray-100 border-gray-400'
                            : 'bg-white border-blue-400'
                        }`}>
                          <p className="text-xs text-gray-500 mb-1">CURRENT:</p>
                          <p className="text-sm text-gray-700 mb-2">
                            "{suggestion.textToRemove.substring(0, 100)}..."
                          </p>
                          <p className="text-xs text-gray-500 mb-1">SUGGESTED:</p>
                          <p className="text-sm text-blue-700 font-medium">
                            "{suggestion.replacementText.substring(0, 100)}..."
                          </p>
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-3">
                          <span className="font-semibold">Why:</span> {suggestion.reason}
                        </p>

                        <button
                          onClick={() => applySuggestion('paragraphRestructuring', index)}
                          disabled={suggestion.applied}
                          className={`w-full py-2 rounded transition-colors text-sm font-medium ${
                            suggestion.applied
                              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              : 'bg-blue-500 text-white hover:bg-blue-600'
                          }`}
                        >
                          {suggestion.applied ? 'Already Applied' : 'Apply Restructure'}
                        </button>
                      </div>
                    ))}

                    {/* Expansions Tab */}
                    {activeTab === 'expansions' && suggestions.expansions?.map((suggestion, index) => (
                      <div key={index} className={`border rounded-lg p-4 transition-all ${
                        suggestion.applied 
                          ? 'border-gray-300 bg-gray-50 opacity-60' 
                          : 'border-green-200 hover:border-green-300 bg-green-50'
                      }`}>
                        <div className="flex items-start justify-between mb-2">
                          <span className={`text-xs font-semibold px-2 py-1 rounded ${
                            suggestion.applied
                              ? 'bg-gray-200 text-gray-600'
                              : 'bg-green-200 text-green-800'
                          }`}>
                            {suggestion.applied ? '✓ Applied' : `+${suggestion.wordsAdded} words`}
                          </span>
                        </div>
                        
                        <div className={`border-l-4 p-3 mb-2 ${
                          suggestion.applied 
                            ? 'bg-gray-100 border-gray-400'
                            : 'bg-white border-green-400'
                        }`}>
                          <p className="text-xs text-gray-500 mb-1">ADD AFTER:</p>
                          <p className="text-sm text-gray-700 mb-2 italic">
                            "...{suggestion.location.substring(Math.max(0, suggestion.location.length - 80))}..."
                          </p>
                          <p className="text-xs text-gray-500 mb-1">SUGGESTED ADDITION:</p>
                          <p className="text-sm text-green-700 font-medium">
                            {suggestion.suggestionText}
                          </p>
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-3">
                          <span className="font-semibold">Why:</span> {suggestion.reason}
                        </p>

                        <button
                          onClick={() => applySuggestion('expansions', index)}
                          disabled={suggestion.applied}
                          className={`w-full py-2 rounded transition-colors text-sm font-medium ${
                            suggestion.applied
                              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              : 'bg-green-500 text-white hover:bg-green-600'
                          }`}
                        >
                          {suggestion.applied ? 'Already Added' : 'Add This'}
                        </button>
                      </div>
                    ))}

                    {/* Style Guide Alignment */}
                    {activeTab === 'style' && suggestions.styleGuide?.map((suggestion, index) => (
                      <div key={index} className={`border rounded-xl p-4 transition-all ${
                        suggestion.applied 
                          ? 'border-gray-300 bg-gray-50 opacity-60' 
                          : 'border-purple-200 hover:border-purple-300 bg-gradient-to-br from-purple-50 to-pink-50'
                      }`}>
                        <div className="flex items-start justify-between mb-2">
                          <span className={`text-xs font-semibold px-2 py-1 rounded ${
                            suggestion.applied
                              ? 'bg-gray-200 text-gray-600'
                              : 'bg-purple-200 text-purple-800'
                          }`}>
                            {suggestion.applied ? '✓ Applied' : suggestion.category}
                          </span>
                        </div>
                        
                        <div className={`border-l-4 p-3 mb-2 ${
                          suggestion.applied 
                            ? 'bg-gray-100 border-gray-400'
                            : 'bg-white border-purple-400'
                        }`}>
                          <p className="text-xs text-gray-500 mb-1 font-semibold">ISSUE:</p>
                          <p className="text-sm text-gray-700 mb-2 font-medium">
                            {suggestion.issue}
                          </p>
                          {suggestion.textToRemove && (
                            <>
                              <p className="text-xs text-gray-500 mb-1 mt-3">CURRENT:</p>
                              <p className="text-sm text-gray-700 mb-2 italic">
                                "{suggestion.textToRemove.substring(0, 100)}..."
                              </p>
                            </>
                          )}
                          {suggestion.replacementText && (
                            <>
                              <p className="text-xs text-gray-500 mb-1">SUGGESTED:</p>
                              <p className="text-sm text-purple-700 font-medium">
                                "{suggestion.replacementText.substring(0, 150)}
                                {suggestion.replacementText.length > 150 ? '...' : ''}"
                              </p>
                            </>
                          )}
                          {suggestion.location && !suggestion.textToRemove && (
                            <>
                              <p className="text-xs text-gray-500 mb-1 mt-3">ADD NEAR:</p>
                              <p className="text-sm text-gray-600 italic mb-2">
                                "...{suggestion.location.substring(Math.max(0, suggestion.location.length - 80))}..."
                              </p>
                              {suggestion.replacementText && (
                                <>
                                  <p className="text-xs text-gray-500 mb-1">SUGGESTED ADDITION:</p>
                                  <p className="text-sm text-purple-700 font-medium">
                                    {suggestion.replacementText}
                                  </p>
                                </>
                              )}
                            </>
                          )}
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-3">
                          <span className="font-semibold">Why:</span> {suggestion.reason}
                        </p>

                        <button
                          onClick={() => applySuggestion('styleGuide', index)}
                          disabled={suggestion.applied}
                          className={`w-full py-2 rounded-xl transition-colors text-sm font-medium ${
                            suggestion.applied
                              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              : 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:from-purple-600 hover:to-pink-600'
                          }`}
                        >
                          {suggestion.applied ? 'Already Applied' : 'Apply Style Fix'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Features Info */}
          <div className="mt-6 bg-white/60 backdrop-blur-sm rounded-2xl shadow-lg p-6 border border-gray-200/50">
            <p className="text-sm text-gray-700 mb-3 text-center font-semibold">
              ✨ What this tool does
            </p>
            <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4 text-left text-sm text-gray-600 mb-4">
              <div className="flex items-start gap-3 p-3 bg-gradient-to-br from-red-50 to-pink-50 rounded-xl border border-red-100">
                <Minus size={18} className="text-red-500 flex-shrink-0 mt-0.5" />
                <span><span className="font-semibold text-gray-800">Smart Cuts:</span> Removes redundant content</span>
              </div>
              <div className="flex items-start gap-3 p-3 bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl border border-amber-100">
                <Zap size={18} className="text-amber-500 flex-shrink-0 mt-0.5" />
                <span><span className="font-semibold text-gray-800">Em-Dash Fixes:</span> Eliminates or rewrites</span>
              </div>
              <div className="flex items-start gap-3 p-3 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl border border-blue-100">
                <Layers size={18} className="text-blue-500 flex-shrink-0 mt-0.5" />
                <span><span className="font-semibold text-gray-800">Paragraph Flow:</span> Splits or combines</span>
              </div>
              <div className="flex items-start gap-3 p-3 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-100">
                <Plus size={18} className="text-green-500 flex-shrink-0 mt-0.5" />
                <span><span className="font-semibold text-gray-800">Expansions:</span> Suggests depth</span>
              </div>
              <div className="flex items-start gap-3 p-3 bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl border border-purple-100">
                <BookOpen size={18} className="text-purple-500 flex-shrink-0 mt-0.5" />
                <span><span className="font-semibold text-gray-800">Style Guide:</span> Aligns with your voice</span>
              </div>
            </div>
            <div className="border-t border-gray-200 pt-4">
              <p className="text-xs text-gray-600 text-center leading-relaxed">
                <span className="font-semibold text-gray-700">💾 Persistence:</span> Use <span className="font-medium bg-gray-100 px-2 py-0.5 rounded">Export</span> to save your essays as a file, then <span className="font-medium bg-gray-100 px-2 py-0.5 rounded">Import</span> to restore them later. Your work is never lost!
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Save Modal */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full border border-gray-200 animate-in zoom-in-95 duration-200">
            <h3 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <Save size={24} className="text-indigo-600" />
              Save Essay
            </h3>
            
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Save to:
              </label>
              <div className="space-y-3">
                <label className="flex items-center p-4 border-2 rounded-xl cursor-pointer hover:bg-gray-50 transition-all group">
                  <input
                    type="radio"
                    name="folder"
                    value="drafts"
                    checked={saveToFolder === 'drafts'}
                    onChange={(e) => setSaveToFolder(e.target.value)}
                    className="mr-3 w-4 h-4 text-amber-600 focus:ring-2 focus:ring-amber-500"
                  />
                  <FolderOpen size={22} className="text-amber-500 mr-3 group-hover:scale-110 transition-transform" />
                  <span className="font-semibold text-gray-800">Drafts</span>
                </label>
                <label className="flex items-center p-4 border-2 rounded-xl cursor-pointer hover:bg-gray-50 transition-all group">
                  <input
                    type="radio"
                    name="folder"
                    value="completed"
                    checked={saveToFolder === 'completed'}
                    onChange={(e) => setSaveToFolder(e.target.value)}
                    className="mr-3 w-4 h-4 text-green-600 focus:ring-2 focus:ring-green-500"
                  />
                  <Folder size={22} className="text-green-500 mr-3 group-hover:scale-110 transition-transform" />
                  <span className="font-semibold text-gray-800">Completed</span>
                </label>
              </div>
            </div>

            <div className="mb-6 p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border border-gray-200">
              <p className="text-sm text-gray-600 mb-2 font-medium">Essay will be saved as:</p>
              <p className="font-semibold text-gray-900 text-lg">
                {essayVolume && `Vol ${essayVolume} `}
                {essayNumber && `#${essayNumber}`}
                {(essayVolume || essayNumber) && ' - '}
                {essayTitle || 'Untitled Essay'}
                {essaySubtitle && `: ${essaySubtitle}`}
              </p>
              <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                <FileText size={12} />
                {currentWordCount} words
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowSaveModal(false)}
                className="flex-1 px-4 py-3 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-medium"
              >
                Cancel
              </button>
              <button
                onClick={confirmSave}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg hover:shadow-xl font-semibold"
              >
                Save Essay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default HemingwaysDesk;
