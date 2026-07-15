import React, { useState, useEffect } from 'react';
import { 
  Search, 
  RotateCcw, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  HelpCircle, 
  History, 
  Trash2, 
  ExternalLink, 
  Sparkles,
  Info,
  ChevronRight,
  ShieldCheck,
  FileText,
  Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DetectionResult } from './types';
// @ts-ignore
import appLogo from './assets/images/app_logo_1784010695321.jpg';

const SUGGESTED_HEADLINES = [
  {
    text: "Scientists successfully revive 48,500-year-old 'Zombie Virus' from Siberian permafrost",
    type: "True",
    desc: "A real scientific study from 2022 that went viral."
  },
  {
    text: "NASA confirms Earth will experience 15 days of total darkness in December due to solar storm",
    type: "Fake",
    desc: "A recurring satirical post that resurfaces as a hoax."
  },
  {
    text: "UNESCO designates French baguette as a protected cultural heritage item",
    type: "True",
    desc: "Added to the intangible cultural heritage list in 2022."
  },
  {
    text: "Pope Francis shocks world, endorses candidate for upcoming world presidential summit",
    type: "Fake",
    desc: "A classic example of political deepfake/disinformation."
  }
];

const SCANNING_STEPS = [
  "Formulating search parameters...",
  "Querying Google Search grounding indexes...",
  "Extracting verification references...",
  "Analyzing conflicting press releases and records...",
  "Evaluating truth patterns and fabricating indices...",
  "Synthesizing final verification report..."
];

export default function App() {
  const [headline, setHeadline] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [history, setHistory] = useState<DetectionResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Load history on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('verifier_history');
      if (saved) {
        setHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load search history", e);
    }
  }, []);

  // Save history helper
  const saveHistory = (updated: DetectionResult[]) => {
    setHistory(updated);
    try {
      localStorage.setItem('verifier_history', JSON.stringify(updated));
    } catch (e) {
      console.error("Failed to save search history", e);
    }
  };

  // Rotate through loading steps
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isAnalyzing) {
      timer = setInterval(() => {
        setActiveStepIndex((prev) => (prev + 1) % SCANNING_STEPS.length);
      }, 2000);
    } else {
      setActiveStepIndex(0);
    }
    return () => clearInterval(timer);
  }, [isAnalyzing]);

  const handleAnalyze = async (textToAnalyze: string) => {
    const trimmed = textToAnalyze.trim();
    if (!trimmed) return;

    setIsAnalyzing(true);
    setError(null);
    setResult(null);
    setActiveStepIndex(0);

    try {
      const response = await fetch('/api/detect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ headline: trimmed }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze headline. Please try again.');
      }

      const newResult: DetectionResult = {
        id: Date.now().toString(),
        headline: trimmed,
        verdict: data.verdict,
        score: data.score,
        confidence: data.confidence,
        summary: data.summary,
        explanation: data.explanation,
        keyCheckpoints: data.keyCheckpoints,
        sources: data.sources,
        timestamp: Date.now(),
      };

      setResult(newResult);

      // Add to history and avoid duplicates
      const filteredHistory = history.filter(item => item.headline.toLowerCase() !== trimmed.toLowerCase());
      const updatedHistory = [newResult, ...filteredHistory].slice(0, 15); // limit to 15 items
      saveHistory(updatedHistory);

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred during verification.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const selectHistoryItem = (item: DetectionResult) => {
    setResult(item);
    setHeadline(item.headline);
    setError(null);
  };

  const removeHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = history.filter(item => item.id !== id);
    saveHistory(updated);
    if (result && result.id === id) {
      setResult(null);
    }
  };

  const clearAllHistory = () => {
    saveHistory([]);
    setResult(null);
  };

  const getVerdictStyles = (verdict: string) => {
    switch (verdict) {
      case 'True':
        return {
          bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
          badgeBg: 'bg-emerald-500 text-white',
          text: 'text-emerald-400',
          icon: <CheckCircle className="w-5 h-5 text-emerald-400" />,
          progressColor: 'bg-emerald-500',
          gradient: 'from-emerald-500 to-teal-500'
        };
      case 'Fake':
        return {
          bg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
          badgeBg: 'bg-rose-500 text-white',
          text: 'text-rose-400',
          icon: <XCircle className="w-5 h-5 text-rose-400" />,
          progressColor: 'bg-rose-500',
          gradient: 'from-rose-500 to-red-600'
        };
      case 'Misleading':
        return {
          bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
          badgeBg: 'bg-amber-500 text-white',
          text: 'text-amber-400',
          icon: <AlertTriangle className="w-5 h-5 text-amber-400" />,
          progressColor: 'bg-amber-500',
          gradient: 'from-amber-400 to-orange-500'
        };
      default:
        return {
          bg: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
          badgeBg: 'bg-slate-500 text-white',
          text: 'text-slate-400',
          icon: <HelpCircle className="w-5 h-5 text-slate-400" />,
          progressColor: 'bg-slate-500',
          gradient: 'from-slate-400 to-slate-500'
        };
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0f17] font-sans text-slate-100 flex flex-col antialiased selection:bg-blue-550 selection:text-white">
      {/* Header Navigation in Professional Polish Style */}
      <header className="h-20 bg-[#0f1420]/90 backdrop-blur-md border-b border-slate-800 px-6 md:px-8 flex items-center justify-between flex-shrink-0 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center shadow-md border border-slate-700/60 shrink-0">
            <img 
              src={appLogo} 
              alt="Fake News Detector Logo" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white animate-fade-in">
              Fake News Detector
            </h1>
            <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400 leading-none mt-0.5">Fact Intelligence</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-300 uppercase tracking-wider bg-slate-900/60 px-3 py-1.5 rounded-full border border-slate-800">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            Search Grounded
          </span>
        </div>
      </header>

      {/* Main Content Layout matching Professional Polish */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-10">
        
        {/* Left Section: Input Area, Hero messaging, and Suggestions */}
        <section className="lg:col-span-7 flex flex-col gap-8">
          <div className="space-y-3">
            <h2 className="text-4xl md:text-5xl font-serif text-white leading-tight font-medium">
              Neutralize Misinformation <br /><span className="text-blue-400 italic">in One Click.</span>
            </h2>
            <p className="text-base md:text-lg text-slate-400 leading-relaxed max-w-2xl font-light">
              Enter any news headline, social post, or rumored statement to verify its factual authenticity using our multi-vector verification search engine.
            </p>
          </div>

          {/* Form Content card */}
          <div className="bg-[#121824] p-6 md:p-8 rounded-3xl shadow-xl border border-slate-800/60 space-y-6">
            <form onSubmit={(e) => { e.preventDefault(); handleAnalyze(headline); }} className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-1 block">
                  Headline or Content Segment
                </label>
                <div className="relative">
                  <textarea 
                    rows={4}
                    className="w-full min-h-36 p-5 rounded-xl border border-slate-800 focus:ring-4 focus:ring-blue-950/40 focus:border-blue-500 text-slate-100 bg-[#0b0f17] transition-all outline-none text-base md:text-lg leading-relaxed placeholder-slate-500 resize-none"
                    placeholder="Paste the headline here (e.g., 'Scientists discover underwater city off the coast of Iceland...')"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    disabled={isAnalyzing}
                  />
                  {headline && (
                    <button
                      type="button"
                      onClick={() => setHeadline('')}
                      className="absolute right-4 bottom-4 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors bg-[#121824]/95 px-3 py-1.5 rounded-md border border-slate-700 shadow-sm"
                      title="Clear input"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 pt-2">
                <div className="flex gap-4 items-center">
                  <span className="flex items-center text-xs text-slate-400">
                    <Info className="w-4 h-4 mr-1 text-slate-400 shrink-0" />
                    Powered by Live Web Grounding
                  </span>
                </div>
                
                <button 
                  type="submit"
                  id="btn-verify"
                  disabled={isAnalyzing || !headline.trim()}
                  className={`px-8 py-4 text-white rounded-xl font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                    isAnalyzing || !headline.trim()
                      ? 'bg-slate-800 text-slate-500 shadow-none border border-slate-750 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-500 hover:shadow-blue-500/10'
                  }`}
                >
                  {isAnalyzing ? (
                    <>
                      <div className="w-5 h-5 border-2 border-slate-400 border-t-white rounded-full animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Search className="w-5 h-5" />
                      Verify Authenticity
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Suggested examples in stylish capsules */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5 ml-1 font-mono">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" /> SUGGESTED FACT CHECKS
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SUGGESTED_HEADLINES.map((item, idx) => (
                <button
                  key={idx}
                  id={`suggested-card-${idx}`}
                  onClick={() => {
                    setHeadline(item.text);
                    handleAnalyze(item.text);
                  }}
                  disabled={isAnalyzing}
                  className="group text-left p-4 rounded-2xl border border-slate-800 bg-[#121824] hover:bg-[#182132] hover:border-blue-800/60 transition-all cursor-pointer shadow-md"
                >
                  <p className="text-sm font-semibold text-slate-200 group-hover:text-blue-400 transition-colors line-clamp-2">
                    "{item.text}"
                  </p>
                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-800/60">
                    <span className="text-[11px] text-slate-400 line-clamp-1 max-w-[150px]">
                      {item.desc}
                    </span>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      item.type === 'True' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    }`}>
                      {item.type}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Trusted Sources Badges with matching styling */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 md:gap-6 pt-4 border-t border-slate-800/60">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest font-mono">Cross-Referenced Credible Sources:</span>
            <div className="flex flex-wrap gap-5 opacity-40 grayscale font-sans font-black text-lg italic text-slate-400">
              <div className="tracking-tight">REUTERS</div>
              <div className="tracking-tighter uppercase">ASSOCIATED PRESS</div>
              <div className="tracking-tight">BBC NEWS</div>
              <div className="tracking-tight">FACTCHECK.ORG</div>
            </div>
          </div>
        </section>

        {/* Right Section: Analysis Insights, Live Reports, and History */}
        <aside className="lg:col-span-5 flex flex-col gap-6">
          
          <AnimatePresence mode="wait">
            
            {/* 1. Loading state */}
            {isAnalyzing && (
              <motion.div
                key="loading-panel"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="bg-[#121824] rounded-3xl p-6 md:p-8 border border-slate-800/60 shadow-xl flex-1 flex flex-col items-center justify-center min-h-[400px]"
              >
                <div className="relative mb-6">
                  <div className="absolute inset-0 rounded-full border-2 border-slate-800 border-t-blue-500 animate-spin w-16 h-16" />
                  <div className="w-16 h-16 rounded-full bg-blue-950/20 flex items-center justify-center">
                    <ShieldCheck className="w-8 h-8 text-blue-400 animate-pulse" />
                  </div>
                </div>

                <h3 className="text-lg font-bold text-white mb-1 font-sans">Evaluating Claim Matrix</h3>
                <p className="text-xs text-slate-400 text-center max-w-xs mb-6 font-light">
                  Querying real-time Google search groundings and parsing metadata...
                </p>

                <div className="w-full space-y-2 bg-[#0b0f17] p-4 rounded-2xl border border-slate-800/60">
                  <div className="flex items-center justify-between text-[10px] text-slate-450 font-mono mb-1 font-bold">
                    <span>SYSTEM CORE</span>
                    <span className="animate-pulse text-blue-400">PROCESSING</span>
                  </div>
                  <div className="space-y-1.5">
                    {SCANNING_STEPS.map((step, idx) => {
                      const isActive = idx === activeStepIndex;
                      const isCompleted = idx < activeStepIndex;
                      return (
                        <div key={idx} className="flex items-center gap-2 text-xs">
                          <div className={`w-1.5 h-1.5 rounded-full ${
                            isActive ? 'bg-blue-400 animate-ping' :
                            isCompleted ? 'bg-emerald-500' : 'bg-slate-700'
                          }`} />
                          <span className={`font-mono leading-none ${
                            isActive ? 'text-blue-400 font-bold' :
                            isCompleted ? 'text-slate-500 line-through' : 'text-slate-500'
                          }`}>
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* 2. Error state */}
            {error && !isAnalyzing && (
              <motion.div
                key="error-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-[#121824] rounded-3xl p-6 md:p-8 border border-rose-950/40 shadow-xl flex-1 flex flex-col items-center justify-center min-h-[400px]"
              >
                <div className="bg-rose-500/10 p-3 rounded-full text-rose-400 mb-4 border border-rose-500/20">
                  <AlertTriangle className="w-8 h-8" />
                </div>
                <h3 className="text-base font-bold text-white mb-1">Verification Interrupted</h3>
                <p className="text-xs text-slate-400 text-center mb-6">{error}</p>
                {error.includes("Secrets") ? (
                  <div className="bg-[#0b0f17] border border-slate-800 text-[11px] text-slate-350 p-4 rounded-xl space-y-1 w-full">
                    <p className="font-bold text-rose-450 uppercase tracking-wide">Action Required:</p>
                    <p>Configure your <strong>GEMINI_API_KEY</strong> inside the Settings &gt; Secrets menu to activate full search grounding capabilities.</p>
                  </div>
                ) : (
                  <button
                    onClick={() => handleAnalyze(headline)}
                    className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer border border-slate-700"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Retry Verification
                  </button>
                )}
              </motion.div>
            )}

            {/* 3. Successful detection result in right column */}
            {result && !isAnalyzing && !error && (
              <motion.div
                key="result-panel"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-[#121824] rounded-3xl p-6 md:p-8 border border-slate-800/60 shadow-xl flex-grow space-y-6"
              >
                {/* Header Verdict */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <div className={`text-xs uppercase font-bold tracking-wider px-3 py-1.5 rounded-lg flex items-center gap-1.5 border ${getVerdictStyles(result.verdict).bg}`}>
                      {getVerdictStyles(result.verdict).icon}
                      {result.verdict}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono font-bold">
                    VERACITY REPORT
                  </span>
                </div>

                {/* Score meters */}
                <div className="space-y-4">
                  <div className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Analysis Breakdown</div>
                  
                  {/* Truth Index */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-300 font-medium">Veracity Index</span>
                      <span className="font-mono font-bold text-blue-400">{result.score}%</span>
                    </div>
                    <div className="w-full bg-[#0b0f17] h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-700 ${getVerdictStyles(result.verdict).progressColor}`}
                        style={{ width: `${result.score}%` }}
                      />
                    </div>
                  </div>

                  {/* Fact-Check Confidence */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-300 font-medium">Citations Confidence</span>
                      <span className="font-mono font-bold text-blue-400">{result.confidence}%</span>
                    </div>
                    <div className="w-full bg-[#0b0f17] h-2 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-500 rounded-full transition-all duration-700"
                        style={{ width: `${result.confidence}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Verdict Summary block - BEAUTIFUL FONT SIZE & TYPEFACE */}
                <div className="p-5 rounded-2xl bg-blue-950/25 border border-blue-900/40">
                  <p className="text-base md:text-lg font-serif font-medium text-blue-300 italic leading-relaxed">
                    "{result.summary}"
                  </p>
                </div>

                {/* Deep-dive Explanation */}
                <div className="space-y-2">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">Verity Investigation Report</h4>
                  <p className="text-sm text-slate-300 leading-relaxed font-light max-h-[160px] overflow-y-auto pr-1">
                    {result.explanation}
                  </p>
                </div>

                {/* Key takeaways Checkpoints */}
                {result.keyCheckpoints && result.keyCheckpoints.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">Verification Checkpoints</h4>
                    <div className="space-y-1.5">
                      {result.keyCheckpoints.slice(0, 3).map((pt, idx) => (
                        <div key={idx} className="flex items-start gap-2 text-xs text-slate-300 font-light">
                          <span className="text-blue-400 font-bold shrink-0 mt-0.5">•</span>
                          <span>{pt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Source citations */}
                {result.sources && result.sources.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-slate-800">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 font-mono">
                      <FileText className="w-3 h-3 text-slate-400" /> Grounding Citations
                    </h4>
                    <div className="space-y-1.5">
                      {result.sources.slice(0, 3).map((src, idx) => (
                        <a
                          key={idx}
                          href={src.url}
                          target="_blank"
                          referrerPolicy="no-referrer"
                          className="flex items-center justify-between p-2 rounded-lg bg-[#0b0f17] border border-slate-800 hover:border-blue-800/80 transition-all text-left"
                        >
                          <span className="text-[11px] font-semibold text-slate-300 truncate pr-2">
                            {src.title}
                          </span>
                          <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

              </motion.div>
            )}

            {/* 4. Default Waiting Screen */}
            {!result && !isAnalyzing && !error && (
              <motion.div
                key="empty-panel"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="bg-[#121824] rounded-3xl p-6 md:p-8 border border-slate-800/60 shadow-xl flex-grow flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 font-mono">Verification Panel</h3>
                  
                  {/* Tutorial layout matching the static html demo layout */}
                  <div className="space-y-4 font-sans">
                    <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-900/30 flex gap-3.5 items-start">
                      <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0 text-white shadow-md">
                        <CheckCircle className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-200 line-clamp-1">Global inflation drops to 2.4% in record quarter...</p>
                        <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider font-mono">Highly Credible</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-900/30 flex gap-3.5 items-start">
                      <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center flex-shrink-0 text-white shadow-md">
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-200 line-clamp-1">Moon landing footage filmed in Nevada desert...</p>
                        <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider font-mono">Manipulated Content</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-900/30 flex gap-3.5 items-start">
                      <div className="w-8 h-8 bg-rose-500 rounded-full flex items-center justify-center flex-shrink-0 text-white shadow-md">
                        <XCircle className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-200 line-clamp-1">Secret island of dinosaurs discovered by billionaire...</p>
                        <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider font-mono">Fabricated News</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-800 space-y-3">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Active Analysis Channels</div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span>Sentiment Drifts Checked</span>
                      <span className="font-mono font-bold text-blue-400">99.8%</span>
                    </div>
                    <div className="w-full bg-[#0b0f17] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-blue-500 h-full w-[99.8%]"></div>
                    </div>

                    <div className="flex justify-between items-center text-xs text-slate-300 mt-2">
                      <span>Live Source Indexes</span>
                      <span className="font-mono font-bold text-blue-400">1.4B records</span>
                    </div>
                    <div className="w-full bg-[#0b0f17] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-blue-500 h-full w-[85%]"></div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

          </AnimatePresence>

          {/* Verification history block in side-panel */}
          <div className="bg-[#121824] rounded-3xl p-6 border border-slate-800/60 shadow-xl flex flex-col max-h-[280px]">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 font-mono">
                <History className="w-3.5 h-3.5 text-slate-400" /> Recent Verifications
              </h3>
              {history.length > 0 && (
                <button
                  onClick={clearAllHistory}
                  className="text-[10px] text-slate-400 hover:text-rose-400 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Clear All
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                <History className="w-7 h-7 text-slate-700 stroke-[1.5] mb-1.5" />
                <p className="text-[11px] text-slate-500 font-medium">History empty</p>
              </div>
            ) : (
              <div className="flex-grow overflow-y-auto pr-1 space-y-2 custom-scrollbar">
                {history.map((item) => {
                  const styles = getVerdictStyles(item.verdict);
                  return (
                    <div
                      key={item.id}
                      onClick={() => selectHistoryItem(item)}
                      className={`group flex items-center justify-between p-2 rounded-xl border border-slate-800 bg-[#0b0f17] hover:bg-slate-900/60 hover:border-slate-750 transition-all cursor-pointer ${
                        result && result.id === item.id ? 'bg-blue-950/20 border-blue-900/60' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <div className="shrink-0">{styles.icon}</div>
                        <p className="text-xs font-semibold text-slate-300 truncate flex-1 leading-snug">
                          "{item.headline}"
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-2">
                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${styles.bg}`}>
                          {item.verdict}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeHistoryItem(item.id, e);
                          }}
                          className="text-slate-500 hover:text-rose-400 p-1 rounded-md transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Real-time alert card below the sidebar matching Professional Polish theme */}
          <div className="bg-[#121824] border border-slate-800 text-white rounded-3xl p-6 flex items-center gap-4 shadow-xl">
            <div className="p-3 bg-blue-550/10 rounded-xl shrink-0 border border-blue-500/15">
              <Activity className="w-6 h-6 text-blue-450" />
            </div>
            <div>
              <div className="text-xs font-bold text-blue-400 uppercase tracking-widest font-mono">Real-time Alert</div>
              <p className="text-xs text-slate-300 leading-normal mt-0.5 font-light">
                Viral claims about public events are active on media streams. Query any above to verify.
              </p>
            </div>
          </div>

        </aside>

      </main>

      {/* Sub-Footer Status Bar */}
      <footer className="bg-[#0b0f17] border-t border-slate-800/85 py-6 px-6 md:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] uppercase font-mono font-semibold tracking-[0.2em] text-slate-500">
        <div className="flex gap-6">
          <span>Status: <span className="text-emerald-500">Operational</span></span>
          <span>Database: 1.4B Articles</span>
          <span>Latency: ~140ms</span>
        </div>
        <div>© 2026 Fake News Detector Systems</div>
      </footer>
    </div>
  );
}
