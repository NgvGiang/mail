import React, { useState, useEffect, useRef } from 'react';
import { generateEmail } from './services/geminiService';
import { EmailOptions, EmailStyle, EmailLength, GeneratedResponse, ResponseFormat, Template } from './types';
import { LANGUAGES, RESPONSE_FORMATS, STYLE_EMOJIS } from './constants';
import { 
  GithubIcon, HelpCircleIcon, MicIcon, GlobeIcon, ChevronDownIcon, 
  Maximize2Icon, Wand2Icon, SmileIcon, SparklesIcon, PenToolIcon, 
  Loader2Icon, BoldIcon, ItalicIcon, LinkIcon, CopyIcon, CheckIcon,
  LayoutTemplateIcon, MailIcon, MessageSquareIcon, FileTextIcon,
  RotateCwIcon, ChevronLeftIcon, ChevronRightIcon
} from './components/Icons';
import { cn } from './lib/utils';

// Helper to render text with editable placeholders (e.g. [Name]) that updates state
const PlaceholderEditor = ({ 
  text, 
  onUpdate,
  inline = false,
  className
}: { 
  text: string; 
  onUpdate: (newText: string) => void;
  inline?: boolean;
  className?: string;
}) => {
  const parts = text.split(/(\[.*?\])/g);
  
  const handleChange = (index: number, value: string) => {
    const newParts = [...parts];
    newParts[index] = value;
    onUpdate(newParts.join(''));
  };

  return (
    <div className={cn(
      inline ? "flex items-center flex-wrap gap-1" : "whitespace-pre-wrap font-mono text-sm leading-relaxed",
      className
    )}>
      {parts.map((part, index) => {
        if (part.startsWith('[') && part.endsWith(']')) {
          return (
            <input 
              key={index}
              type="text"
              value={part}
              onChange={(e) => handleChange(index, e.target.value)}
              className={cn(
                "bg-indigo-500/20 text-indigo-200 border border-indigo-500/40 rounded px-1.5 focus:outline-none focus:border-indigo-400 focus:bg-indigo-500/30 transition-all text-center placeholder-indigo-400/50",
                inline ? "py-0.5 text-sm min-w-[60px]" : "py-0.5 mx-0.5 min-w-[80px]"
              )}
              style={{ width: `${Math.max(part.length, 6)}ch` }}
              onClick={(e) => (e.target as HTMLInputElement).select()}
            />
          );
        }
        return <span key={index} className="text-neutral-300 whitespace-pre-wrap">{part}</span>;
      })}
    </div>
  );
};

// API Key Modal Component
const ApiKeyModal = ({ 
  isOpen, 
  onSave 
}: { 
  isOpen: boolean; 
  onSave: (key: string) => void 
}) => {
  const [inputKey, setInputKey] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl max-w-md w-full p-6 shadow-2xl relative">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
            <SparklesIcon className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">Setup your API Key</h2>
            <p className="text-sm text-neutral-400 mt-2">
              To use MailSmith AI, you need a free Google Gemini API Key.
            </p>
          </div>
          
          <div className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-4 text-left space-y-3">
             <div className="text-xs font-medium text-neutral-500 uppercase">Step 1</div>
             <a 
               href="https://aistudio.google.com/app/apikey" 
               target="_blank" 
               rel="noopener noreferrer"
               className="flex items-center justify-between w-full p-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 rounded-md transition-colors group"
             >
                <span className="text-sm text-indigo-300 font-medium">Get API Key from Google AI Studio</span>
                <LinkIcon className="w-4 h-4 text-neutral-500 group-hover:text-indigo-300" />
             </a>

             <div className="text-xs font-medium text-neutral-500 uppercase mt-2">Step 2</div>
             <input
               type="text"
               value={inputKey}
               onChange={(e) => setInputKey(e.target.value)}
               placeholder="Paste your API Key here (starts with AIza...)"
               className="w-full bg-neutral-900 border border-neutral-800 rounded-md p-3 text-sm text-white focus:outline-none focus:border-indigo-500 placeholder-neutral-600"
             />
          </div>

          <button
            onClick={() => {
              if (inputKey.trim()) onSave(inputKey.trim());
            }}
            disabled={!inputKey.trim()}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-neutral-800 disabled:text-neutral-500 text-white font-medium py-3 rounded-lg transition-colors shadow-lg shadow-indigo-900/20"
          >
            Save & Continue
          </button>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  // Input State
  const [prompt, setPrompt] = useState<string>('');
  const [language, setLanguage] = useState<string>('English (US)');
  const [lengthValue, setLengthValue] = useState<number>(2); 
  const [selectedStyles, setSelectedStyles] = useState<string[]>(['Auto Detect']);
  const [useEmoji, setUseEmoji] = useState<boolean>(false);
  const [format, setFormat] = useState<ResponseFormat>('Email');

  // Result State (History)
  const [history, setHistory] = useState<GeneratedResponse[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const [recipientEmail, setRecipientEmail] = useState<string>('');
  
  // Template State
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showTemplates, setShowTemplates] = useState<boolean>(false);
  
  // View Mode: 'edit' = Raw Textarea, 'preview' = Placeholder Inputs
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('preview'); 

  // UI State
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  
  // API Key State
  const [apiKey, setApiKey] = useState<string>('');
  const [showApiKeyModal, setShowApiKeyModal] = useState<boolean>(false);

  // Refs
  const editorRef = useRef<HTMLTextAreaElement>(null);

  // Initialize API Key
  useEffect(() => {
    const storedKey = localStorage.getItem('gemini_api_key');
    const envKey = process.env.API_KEY; // Fallback to env if available in certain envs
    
    if (storedKey) {
      setApiKey(storedKey);
    } else if (envKey) {
      setApiKey(envKey);
    } else {
      setShowApiKeyModal(true);
    }
  }, []);

  const handleSaveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('gemini_api_key', key);
    setShowApiKeyModal(false);
  };

  // Derived Values
  const currentData = history[historyIndex] || null;

  const getLengthLabel = (val: number): EmailLength => {
    if (val === 1) return 'Short';
    if (val === 3) return 'Long';
    return 'Medium';
  };
  
  const getDisplayLengthLabel = (val: number) => {
    if (val === 1) return 'Concise';
    if (val === 3) return 'Detailed';
    return 'Medium';
  };

  // Handlers
  const handleStyleClick = (style: string) => {
    if (style === 'Auto Detect') {
      setSelectedStyles(['Auto Detect']);
    } else {
      let newStyles = selectedStyles.includes('Auto Detect') 
        ? [] 
        : [...selectedStyles];
      
      if (newStyles.includes(style)) {
        newStyles = newStyles.filter(s => s !== style);
      } else {
        newStyles.push(style);
      }

      if (newStyles.length === 0) {
        setSelectedStyles(['Auto Detect']);
      } else {
        setSelectedStyles(newStyles);
      }
    }
  };

  const executeGeneration = async (isRewrite: boolean = false) => {
    // Check API Key first
    if (!apiKey) {
      setShowApiKeyModal(true);
      return;
    }

    if (!prompt.trim()) return;

    setIsLoading(true);

    const stylesToSubmit = selectedStyles.includes('Auto Detect') 
      ? ['Auto Detect'] as EmailStyle[]
      : selectedStyles as EmailStyle[];

    const options: EmailOptions = {
      language,
      length: getLengthLabel(lengthValue),
      styles: stylesToSubmit,
      useEmoji,
      format
    };

    try {
      const result = await generateEmail(prompt, options, apiKey);
      
      if (isRewrite) {
        setHistory(prev => [...prev, result]);
        setHistoryIndex(prev => prev + 1);
      } else {
        setHistory([result]);
        setHistoryIndex(0);
      }
      
      // Default to preview mode (fill placeholders) on new content if placeholders exist
      if (format === 'Markdown' || format === 'Email') {
        setViewMode('preview');
      }
    } catch (err: any) {
      console.error(err);
      if (err.message && (err.message.includes("API Key") || err.message.includes("401") || err.message.includes("403"))) {
         alert("Invalid API Key. Please check your key.");
         localStorage.removeItem('gemini_api_key');
         setApiKey('');
         setShowApiKeyModal(true);
      } else {
         alert("Failed to generate. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerate = () => executeGeneration(false);
  const handleRewrite = () => executeGeneration(true);

  const updateCurrentBody = (newBody: string) => {
    const updatedHistory = [...history];
    if (updatedHistory[historyIndex]) {
      updatedHistory[historyIndex] = {
        ...updatedHistory[historyIndex],
        body: newBody
      };
      setHistory(updatedHistory);
    }
  };

  const updateCurrentSubject = (newSubject: string) => {
    const updatedHistory = [...history];
    if (updatedHistory[historyIndex]) {
      updatedHistory[historyIndex] = {
        ...updatedHistory[historyIndex],
        subject: newSubject
      };
      setHistory(updatedHistory);
    }
  };

  const copyToClipboard = () => {
    if (!currentData) return;
    let text = "";
    if (format === 'Email') {
        text = `Subject: ${currentData.subject}\n\n${currentData.body}`;
    } else {
        text = currentData.body;
    }
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMailto = () => {
    if (!currentData || format !== 'Email') return;
    const subject = encodeURIComponent(currentData.subject);
    const body = encodeURIComponent(currentData.body);
    const recipient = encodeURIComponent(recipientEmail);
    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
  };

  const applyFormat = (type: 'bold' | 'italic') => {
    if (!editorRef.current || !currentData) return;

    const textarea = editorRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    
    if (start === end) return; // No selection

    const selectedText = text.substring(start, end);
    let formattedText = "";
    let wrap = "";

    if (type === 'bold') wrap = "**";
    if (type === 'italic') wrap = "_";

    formattedText = `${wrap}${selectedText}${wrap}`;

    const newBody = text.substring(0, start) + formattedText + text.substring(end);
    
    updateCurrentBody(newBody);

    // Restore selection and focus
    setTimeout(() => {
        if(editorRef.current) {
            editorRef.current.focus();
            editorRef.current.setSelectionRange(start, start + formattedText.length);
        }
    }, 0);
  };

  // Template Management
  const saveTemplate = () => {
    if (!currentData) return;
    const name = window.prompt("Enter a name for this template:");
    if (!name) return;

    const newTemplate: Template = {
      id: Date.now().toString(),
      name,
      subject: currentData.subject,
      body: currentData.body,
      format,
      createdAt: Date.now()
    };

    setTemplates(prev => [newTemplate, ...prev]);
    alert("Template saved!");
  };

  const loadTemplate = (template: Template) => {
    setHistory(prev => [...prev, { subject: template.subject, body: template.body }]);
    setHistoryIndex(prev => prev + 1);
    setFormat(template.format);
    setShowTemplates(false);
    setViewMode('preview');
  };

  const deleteTemplate = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Delete this template?")) {
      setTemplates(prev => prev.filter(t => t.id !== id));
    }
  };

  const goToPrev = () => { if (historyIndex > 0) setHistoryIndex(historyIndex - 1); };
  const goToNext = () => { if (historyIndex < history.length - 1) setHistoryIndex(historyIndex + 1); };

  return (
    <div className="bg-neutral-950 text-neutral-300 font-sans antialiased min-h-screen flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200">
      
      {/* API Key Modal */}
      <ApiKeyModal isOpen={showApiKeyModal} onSave={handleSaveApiKey} />

      {/* Header */}
      <nav className="border-b border-neutral-900 bg-neutral-950/80 backdrop-blur-md sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
              <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded bg-gradient-to-tr from-neutral-800 to-neutral-700 flex items-center justify-center border border-neutral-700/50">
                      <span className="text-white font-medium tracking-tighter text-sm">AI</span>
                  </div>
                  <span className="text-white font-medium tracking-tight text-sm">MAILGEN</span>
              </div>
              <div className="flex items-center gap-4">
                  <button className="text-neutral-500 hover:text-neutral-300 transition-colors">
                      <GithubIcon className="w-5 h-5" />
                  </button>
                  <button className="text-neutral-500 hover:text-neutral-300 transition-colors">
                      <HelpCircleIcon className="w-5 h-5" />
                  </button>
                  <div className="w-8 h-8 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-xs font-medium text-neutral-400">
                      JD
                  </div>
              </div>
          </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow flex items-center justify-center p-4 md:p-8">
          <div className="max-w-7xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
              
              {/* Left Column: Controls */}
              <div className="lg:col-span-5 space-y-8">
                  <div>
                      <h1 className="text-3xl md:text-4xl font-medium text-white tracking-tight mb-2">Compose smarter.</h1>
                      <p className="text-neutral-500 text-base leading-relaxed">Describe your intent and let the engine craft the perfect message with tone, length, and stylistic precision.</p>
                  </div>

                  <div className="space-y-6">
                      {/* Prompt Input */}
                      <div className="space-y-2">
                          <label className="text-xs font-medium text-neutral-400 uppercase tracking-wider">Core Intent</label>
                          <div className="relative group">
                              <textarea 
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                className="w-full bg-neutral-900/50 border border-neutral-800 rounded-lg p-4 text-sm text-neutral-200 placeholder-neutral-600 focus:outline-none focus:border-neutral-600 focus:ring-1 focus:ring-neutral-600 transition-all resize-none h-32 shadow-sm" 
                                placeholder="e.g. Ask Sarah for a meeting next Tuesday regarding the Q3 marketing budget..."
                              />
                              <div className="absolute bottom-3 right-3">
                                  <button className="text-neutral-500 hover:text-indigo-400 transition-colors">
                                      <MicIcon className="w-4 h-4" />
                                  </button>
                              </div>
                          </div>
                      </div>

                      {/* Response Format */}
                      <div className="space-y-3">
                        <label className="text-xs font-medium text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                             <LayoutTemplateIcon className="w-3 h-3" /> Output Format
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                           {RESPONSE_FORMATS.map((fmt) => (
                             <button
                               key={fmt.id}
                               type="button"
                               onClick={() => setFormat(fmt.id)}
                               className={cn(
                                 "flex flex-col items-center justify-center gap-2 p-3 rounded-lg border text-sm font-medium transition-all",
                                 format === fmt.id 
                                  ? "bg-indigo-600/10 border-indigo-600/50 text-indigo-300"
                                  : "bg-neutral-900 border-neutral-800 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200"
                               )}
                             >
                               {fmt.icon === 'Mail' && <MailIcon className="w-5 h-5" />}
                               {fmt.icon === 'MessageSquare' && <MessageSquareIcon className="w-5 h-5" />}
                               {fmt.icon === 'FileText' && <FileTextIcon className="w-5 h-5" />}
                               <span>{fmt.label}</span>
                             </button>
                           ))}
                        </div>
                      </div>

                      {/* Settings Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {/* Language */}
                          <div className="space-y-2">
                              <label className="text-xs font-medium text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                                  <GlobeIcon className="w-3 h-3" /> Language
                              </label>
                              <div className="relative">
                                  <select 
                                    value={language}
                                    onChange={(e) => setLanguage(e.target.value)}
                                    className="w-full appearance-none bg-neutral-900 border border-neutral-800 rounded-md px-3 py-2.5 text-sm text-neutral-300 focus:outline-none focus:border-neutral-600 cursor-pointer hover:bg-neutral-800/50 transition-colors"
                                  >
                                      {LANGUAGES.map(lang => (
                                        <option key={lang} value={lang}>{lang}</option>
                                      ))}
                                  </select>
                                  <ChevronDownIcon className="w-4 h-4 text-neutral-600 absolute right-3 top-3 pointer-events-none" />
                              </div>
                          </div>

                          {/* Length */}
                          <div className="space-y-2">
                              <div className="flex justify-between">
                                  <label className="text-xs font-medium text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                                      <Maximize2Icon className="w-3 h-3" /> Length
                                  </label>
                                  <span className="text-xs text-neutral-500">{getDisplayLengthLabel(lengthValue)}</span>
                              </div>
                              <div className="flex items-center h-[42px]">
                                  <input 
                                    type="range" 
                                    min="1" 
                                    max="3" 
                                    step="1" 
                                    value={lengthValue}
                                    onChange={(e) => setLengthValue(parseInt(e.target.value))}
                                    className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer" 
                                  />
                              </div>
                          </div>
                      </div>

                      {/* Styles (Multi-select) */}
                      <div className="space-y-3">
                          <label className="text-xs font-medium text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                              <Wand2Icon className="w-3 h-3" /> Tone & Style
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {Object.keys(STYLE_EMOJIS).map((style) => {
                              const isActive = selectedStyles.includes(style);
                              return (
                                <button
                                  key={style}
                                  type="button"
                                  onClick={() => handleStyleClick(style)}
                                  className={cn(
                                    "px-3 py-1.5 rounded-full text-xs font-medium transition-all border flex items-center gap-1.5",
                                    isActive 
                                      ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-300" 
                                      : "border-neutral-800 bg-neutral-900 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200"
                                  )}
                                >
                                  <span>{STYLE_EMOJIS[style as EmailStyle]}</span>
                                  <span>{style}</span>
                                </button>
                              );
                            })}
                          </div>
                      </div>

                      {/* Emojis */}
                      <div className="space-y-3 pt-2">
                          <label className="text-xs font-medium text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                              <SmileIcon className="w-3 h-3" /> Use Emojis
                          </label>
                          <div className="flex gap-4">
                              <label className="flex items-center gap-2 cursor-pointer group">
                                  <div className={cn(
                                    "relative flex items-center justify-center w-5 h-5 rounded-full border bg-neutral-900 transition-colors",
                                    useEmoji ? "border-indigo-500" : "border-neutral-700 group-hover:border-neutral-500"
                                  )}>
                                      <div className={cn("w-2.5 h-2.5 bg-indigo-400 rounded-full transition-opacity", useEmoji ? "opacity-100" : "opacity-0")}></div>
                                  </div>
                                  <input 
                                    type="radio" 
                                    name="emoji" 
                                    className="hidden" 
                                    checked={useEmoji} 
                                    onChange={() => setUseEmoji(true)} 
                                  />
                                  <span className={cn("text-sm transition-colors", useEmoji ? "text-white" : "text-neutral-300 group-hover:text-white")}>Include</span>
                              </label>

                              <label className="flex items-center gap-2 cursor-pointer group">
                                  <div className={cn(
                                    "relative flex items-center justify-center w-5 h-5 rounded-full border bg-neutral-900 transition-colors",
                                    !useEmoji ? "border-indigo-500" : "border-neutral-700 group-hover:border-neutral-500"
                                  )}>
                                      <div className={cn("w-2.5 h-2.5 bg-indigo-400 rounded-full transition-opacity", !useEmoji ? "opacity-100" : "opacity-0")}></div>
                                  </div>
                                  <input 
                                    type="radio" 
                                    name="emoji" 
                                    className="hidden" 
                                    checked={!useEmoji} 
                                    onChange={() => setUseEmoji(false)} 
                                  />
                                  <span className={cn("text-sm transition-colors", !useEmoji ? "text-white" : "text-neutral-300 group-hover:text-white")}>Strict Text</span>
                              </label>
                          </div>
                      </div>

                      {/* Action */}
                      <div className="pt-4">
                          <button 
                            onClick={handleGenerate}
                            disabled={isLoading}
                            className={cn(
                              "w-full bg-white hover:bg-neutral-200 text-black font-medium text-sm py-3 px-4 rounded-lg shadow-[0_0_20px_-5px_rgba(255,255,255,0.3)] transition-all transform active:scale-[0.98] flex items-center justify-center gap-2",
                              isLoading && "opacity-75 cursor-not-allowed"
                            )}
                          >
                            {isLoading ? (
                              <>
                                <Loader2Icon className="w-4 h-4 animate-spin" />
                                <span>Generating...</span>
                              </>
                            ) : (
                              <>
                                <SparklesIcon className="w-4 h-4" />
                                <span>Write message</span>
                              </>
                            )}
                          </button>
                      </div>
                  </div>
              </div>

              {/* Right Column: Preview */}
              <div className="lg:col-span-7 flex flex-col h-full min-h-[500px]">
                  <div className="flex-grow relative group h-full">
                      {/* Background decoration */}
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-xl blur opacity-30 group-hover:opacity-50 transition duration-1000"></div>
                      
                      {/* PREVIEW CONTAINER */}
                      <div className="relative h-full bg-neutral-900 rounded-xl border border-neutral-800 shadow-2xl flex flex-col overflow-hidden">
                          
                          {/* 1. Header Logic Based on Format */}
                          <div className="h-10 bg-neutral-900 border-b border-neutral-800 flex items-center px-4 justify-between shrink-0">
                              <div className="flex gap-1.5">
                                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/20 border border-red-500/50"></div>
                                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/20 border border-yellow-500/50"></div>
                                  <div className="w-2.5 h-2.5 rounded-full bg-green-500/20 border border-green-500/50"></div>
                              </div>
                              <div className="text-xs text-neutral-500 font-medium flex items-center gap-2">
                                {format === 'Email' ? 'New Message' : format === 'Chat' ? 'Chat Preview' : 'Markdown Editor'}
                                {history.length > 1 && (
                                  <span className="bg-neutral-800 px-1.5 py-0.5 rounded text-[10px] text-neutral-400">
                                    v{historyIndex + 1}/{history.length}
                                  </span>
                                )}
                              </div>
                              
                              {/* Template / Edit Toggle Menu */}
                              <div className="relative flex items-center gap-3">
                                {(format === 'Markdown' || format === 'Email') && (
                                    <div className="flex items-center gap-2">
                                      {viewMode === 'preview' ? (
                                        <button onClick={() => setViewMode('edit')} className="text-[10px] uppercase font-bold text-indigo-400 hover:text-indigo-300">Edit Text</button>
                                      ) : (
                                        <button onClick={() => setViewMode('preview')} className="text-[10px] uppercase font-bold text-green-400 hover:text-green-300">Fill Placeholders</button>
                                      )}
                                      <div className="w-px h-3 bg-neutral-800 mx-1"></div>
                                    </div>
                                )}
                                
                                <button 
                                  onClick={() => setShowTemplates(!showTemplates)}
                                  className="text-xs text-neutral-500 hover:text-white transition-colors"
                                >
                                  {showTemplates ? 'Close' : 'Templates'}
                                </button>
                                
                                {showTemplates && (
                                  <div className="absolute right-0 top-6 w-48 bg-neutral-900 border border-neutral-800 rounded-lg shadow-xl z-50 overflow-hidden animate-fade-in">
                                    <div className="p-2 border-b border-neutral-800 text-[10px] font-bold text-neutral-500 uppercase tracking-wider">Saved Templates</div>
                                    <div className="max-h-40 overflow-y-auto">
                                      {templates.length === 0 ? (
                                        <div className="p-3 text-xs text-neutral-600 text-center">No templates yet</div>
                                      ) : (
                                        templates.map(t => (
                                          <div key={t.id} onClick={() => loadTemplate(t)} className="px-3 py-2 hover:bg-neutral-800 cursor-pointer flex justify-between group">
                                            <span className="text-xs text-neutral-300 truncate">{t.name}</span>
                                            <button onClick={(e) => deleteTemplate(t.id, e)} className="text-neutral-600 hover:text-red-500 opacity-0 group-hover:opacity-100">×</button>
                                          </div>
                                        ))
                                      )}
                                    </div>
                                    {currentData && (
                                       <button onClick={saveTemplate} className="w-full text-center py-2 text-xs text-indigo-400 hover:text-indigo-300 border-t border-neutral-800 hover:bg-neutral-800">
                                          + Save Current
                                       </button>
                                    )}
                                  </div>
                                )}
                              </div>
                          </div>

                          {/* 2. Sub-Header (Only for Email) */}
                          {format === 'Email' && (
                            <div className="bg-neutral-900/50 backdrop-blur p-4 border-b border-neutral-800/50 space-y-3 shrink-0">
                                <div className="flex items-center gap-3 text-sm">
                                    <span className="text-neutral-500 w-12">To:</span>
                                    <input 
                                      type="text" 
                                      value={recipientEmail}
                                      onChange={(e) => setRecipientEmail(e.target.value)}
                                      className="bg-transparent border-none text-neutral-300 focus:outline-none w-full"
                                      placeholder="recipient@example.com"
                                    />
                                </div>
                                <div className="flex items-center gap-3 text-sm">
                                    <span className="text-neutral-500 w-12">Subject:</span>
                                    {currentData ? (
                                      viewMode === 'edit' ? (
                                        <input 
                                          type="text" 
                                          value={currentData.subject}
                                          onChange={(e) => updateCurrentSubject(e.target.value)}
                                          className="bg-transparent border-none text-neutral-200 font-medium focus:outline-none w-full"
                                        />
                                      ) : (
                                        <div className="flex-grow">
                                            <PlaceholderEditor 
                                                text={currentData.subject} 
                                                onUpdate={updateCurrentSubject} 
                                                inline 
                                                className="font-medium text-neutral-200"
                                            />
                                        </div>
                                      )
                                    ) : (
                                      <span className="text-neutral-600 italic">Subject will appear here...</span>
                                    )}
                                </div>
                            </div>
                          )}

                          {/* 3. Content Body */}
                          <div className={cn(
                             "flex-grow relative overflow-y-auto flex flex-col",
                             format === 'Chat' ? "bg-neutral-950 p-4" : "bg-neutral-950"
                          )}>
                              
                              {/* Empty State */}
                              {!isLoading && !currentData && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
                                    <div className="w-12 h-12 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center mb-4 shadow-inner">
                                        <PenToolIcon className="w-5 h-5 text-neutral-600" />
                                    </div>
                                    <p className="text-sm text-neutral-400 font-medium">Ready to write</p>
                                    <p className="text-xs text-neutral-600 mt-1 max-w-[200px]">Adjust the settings on the left and hit Generate.</p>
                                </div>
                              )}

                              {/* Loading State */}
                              {isLoading && (
                                <div className="space-y-4 w-full max-w-lg mx-auto mt-8 p-6">
                                    <div className="h-4 w-3/4 rounded shimmer"></div>
                                    <div className="h-4 w-full rounded shimmer"></div>
                                    <div className="h-4 w-full rounded shimmer"></div>
                                    <div className="h-4 w-5/6 rounded shimmer"></div>
                                    <br />
                                    <div className="h-4 w-1/2 rounded shimmer"></div>
                                </div>
                              )}

                              {/* Result State */}
                              {currentData && !isLoading && (
                                <>
                                  {format === 'Email' && (
                                    viewMode === 'edit' ? (
                                        <textarea
                                          ref={editorRef}
                                          value={currentData.body}
                                          onChange={(e) => updateCurrentBody(e.target.value)}
                                          className="w-full h-full bg-transparent border-none focus:ring-0 text-sm leading-7 text-neutral-300 resize-none p-6 outline-none"
                                          spellCheck={false}
                                        />
                                    ) : (
                                        <div className="p-6">
                                            <PlaceholderEditor 
                                                text={currentData.body} 
                                                onUpdate={updateCurrentBody} 
                                            />
                                        </div>
                                    )
                                  )}

                                  {format === 'Chat' && (
                                    <div className="flex flex-col gap-4 animate-fade-in max-w-sm mx-auto mt-4 w-full">
                                       <div className="flex justify-center mb-4">
                                          <div className="text-xs text-neutral-600 bg-neutral-900 px-3 py-1 rounded-full">Today, 9:41 AM</div>
                                       </div>

                                       {/* Sent (Generated) */}
                                       <div className="flex gap-2 ml-auto max-w-[90%] justify-end group relative">
                                          <div className="bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm shadow-sm whitespace-pre-wrap">
                                            <textarea 
                                              value={currentData.body}
                                              onChange={(e) => updateCurrentBody(e.target.value)}
                                              className="bg-transparent border-none focus:outline-none w-full h-full resize-none text-white overflow-hidden"
                                              style={{ height: 'auto', minHeight: '20px' }}
                                            />
                                          </div>
                                       </div>
                                    </div>
                                  )}

                                  {format === 'Markdown' && (
                                    <div className="animate-fade-in h-full flex flex-col">
                                      {currentData.subject && (
                                        <div className="p-4 pb-2 border-b border-neutral-800">
                                          {viewMode === 'edit' ? (
                                            <input 
                                                value={currentData.subject} 
                                                onChange={(e) => updateCurrentSubject(e.target.value)}
                                                className="text-lg font-semibold text-white bg-transparent w-full focus:outline-none" 
                                            />
                                          ) : (
                                            <PlaceholderEditor 
                                                text={currentData.subject} 
                                                onUpdate={updateCurrentSubject}
                                                className="text-lg font-semibold text-white"
                                            />
                                          )}
                                        </div>
                                      )}
                                      
                                      {viewMode === 'edit' ? (
                                        <textarea
                                          ref={editorRef}
                                          value={currentData.body}
                                          onChange={(e) => updateCurrentBody(e.target.value)}
                                          className="w-full flex-grow bg-transparent border-none focus:ring-0 text-sm leading-7 text-neutral-300 resize-none p-4 font-mono outline-none"
                                          spellCheck={false}
                                        />
                                      ) : (
                                        <div className="p-4">
                                            <PlaceholderEditor 
                                              text={currentData.body} 
                                              onUpdate={updateCurrentBody}
                                            />
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </>
                              )}
                              
                          </div>

                          {/* 4. Toolbar */}
                          <div className="p-3 bg-neutral-900 border-t border-neutral-800 flex justify-between items-center shrink-0">
                              
                              {/* Left Controls (Formatting) */}
                              <div className="flex gap-2 items-center">
                                  {/* Only enable bold/italic for raw editing modes */}
                                  <button 
                                    onClick={() => applyFormat('bold')} 
                                    disabled={viewMode === 'preview'}
                                    className="p-1.5 text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800 rounded transition-colors disabled:opacity-30"
                                  >
                                    <BoldIcon className="w-4 h-4" />
                                  </button>
                                  <button 
                                    onClick={() => applyFormat('italic')}
                                    disabled={viewMode === 'preview'}
                                    className="p-1.5 text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800 rounded transition-colors disabled:opacity-30"
                                  >
                                    <ItalicIcon className="w-4 h-4" />
                                  </button>
                                  <div className="w-px h-4 bg-neutral-800 my-auto mx-1"></div>
                                  <button className="p-1.5 text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800 rounded transition-colors"><LinkIcon className="w-4 h-4" /></button>
                              </div>
                              
                              {/* Middle Controls (History) */}
                              {history.length > 0 && (
                                <div className="flex items-center bg-neutral-800/50 rounded-lg p-0.5">
                                  <button 
                                    onClick={goToPrev}
                                    disabled={historyIndex === 0}
                                    className="p-1 text-neutral-400 hover:text-white disabled:opacity-30 disabled:hover:text-neutral-400 transition-colors"
                                  >
                                    <ChevronLeftIcon className="w-4 h-4" />
                                  </button>
                                  <span className="text-[10px] font-mono w-12 text-center text-neutral-500 select-none">
                                    {historyIndex + 1} / {history.length}
                                  </span>
                                  <button 
                                    onClick={goToNext}
                                    disabled={historyIndex === history.length - 1}
                                    className="p-1 text-neutral-400 hover:text-white disabled:opacity-30 disabled:hover:text-neutral-400 transition-colors"
                                  >
                                    <ChevronRightIcon className="w-4 h-4" />
                                  </button>
                                </div>
                              )}

                              {/* Right Controls (Action) */}
                              <div className="flex gap-2">
                                  {currentData && (
                                    <button 
                                      className="p-1.5 text-neutral-500 hover:text-indigo-400 hover:bg-neutral-800 rounded transition-colors" 
                                      title="Rewrite with AI" 
                                      onClick={handleRewrite}
                                      disabled={isLoading}
                                    >
                                      <RotateCwIcon className={cn("w-4 h-4", isLoading && "animate-spin")} />
                                    </button>
                                  )}

                                  <button 
                                    className="p-1.5 text-neutral-500 hover:text-neutral-300 hover:bg-neutral-800 rounded transition-colors relative" 
                                    title="Copy" 
                                    onClick={copyToClipboard}
                                    disabled={!currentData}
                                  >
                                    {copied ? <CheckIcon className="w-4 h-4 text-green-500" /> : <CopyIcon className="w-4 h-4" />}
                                  </button>
                                  <button 
                                    onClick={handleMailto}
                                    disabled={format !== 'Email' || !currentData}
                                    className={cn(
                                      "px-3 py-1.5 text-xs font-medium rounded shadow-lg transition-colors",
                                      format === 'Email' && currentData
                                        ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-900/20" 
                                        : "bg-neutral-800 text-neutral-500 cursor-not-allowed"
                                    )}
                                  >
                                      Send
                                  </button>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      </main>
    </div>
  );
};

export default App;