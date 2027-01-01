
import React, { useState, useCallback, useEffect, useRef } from 'react';
// @ts-ignore
import html2canvas from 'html2canvas';
import { TradingAnalysis, FinalTradingDecision, TradeHistoryItem, RecommendedContract } from './types';
import { analyzeChart, generateSpeech, ApiKeyError } from './services/geminiService';
import { ChartBarIcon, PuzzleIcon, LinkIcon, TrendingUpIcon, TargetIcon, LightbulbIcon, ArrowLeftIcon, CopyIcon, ShareIcon, FullscreenIcon, RefreshIcon, CameraIcon, PhotographIcon, BoltIcon, TicketIcon, InformationCircleIcon, FireIcon } from './components/Icons';
import DisclaimerModal from './components/DisclaimerModal';
import TradeHistory from './components/TradeHistory';
import TTSControls from './components/TTSControls';
import { decode, decodeAudioData } from './utils/audio';

const MAX_IMAGES = 6;
const MAX_HISTORY_ITEMS = 20;

const DISCLAIMER_TEXT = "All trade ideas are shared for educational purposes only and do not constitute financial or investment advice.\nTrading in financial markets involves significant risk, and you may lose part or all of your capital.\nPast performance is not a guarantee of future results.\nAlways perform your own research and analysis before taking any trade.\nThe app or AI provides insights, not assured profit outcomes.\nUsers are solely responsible for their trading decisions and actions.\nAll trades are taken at the user’s own risk and discretion.\nThe developers are not liable for any financial losses.";

const fileToDataUrl = (file: File): Promise<{ base64: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const [header, base64] = result.split(',');
      const mimeType = header.match(/:(.*?);/)?.[1];
      if (!mimeType || !base64) reject(new Error("Could not parse file data URL."));
      else resolve({ base64, mimeType });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const formatAnalysisForSpeech = (analysis: TradingAnalysis): string => {
  const { finalTradingDecision, reasoning, marketSummary, gammaBlastAnalysis, priceActionPatterns } = analysis;
  let text = `
    Skyalgo Neural Analysis V 1.4 Pro complete.
    The identified market bias is ${finalTradingDecision.marketBias}.
  `;

  if (priceActionPatterns.detectedPatterns.length > 0) {
    const p = priceActionPatterns.detectedPatterns[0];
    text += ` Detected ${p.name} pattern, which is fundamentally ${p.significance}.`;
  }

  text += ` Institutional entry zone is ${finalTradingDecision.entryZone}, with a protected stop loss at ${finalTradingDecision.stopLoss}.`;

  if (finalTradingDecision.recommendedContract) {
    const rc = finalTradingDecision.recommendedContract;
    text += ` The optimal premium setup is the ${rc.strikePrice} ${rc.optionType} at ${rc.entryPrice}. Win probability is rated at ${rc.winProbability}.`;
  }

  text += ` Core rationale: ${reasoning.summary}. Confidence level: ${finalTradingDecision.confidence}.`;
  
  return text.replace(/\s+/g, ' ').trim();
};


const App: React.FC = () => {
  const [imageSlots, setImageSlots] = useState<(File | null)[]>(Array(MAX_IMAGES).fill(null));
  const [previewSlots, setPreviewSlots] = useState<(string | null)[]>(Array(MAX_IMAGES).fill(null));
  const [niftyPrice, setNiftyPrice] = useState<string>('');
  const [analysis, setAnalysis] = useState<TradingAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isApiKeyReady, setIsApiKeyReady] = useState<boolean>(false);
  const [keyCheckCompleted, setKeyCheckCompleted] = useState<boolean>(false);
  const [showSplash, setShowSplash] = useState(true);
  const [isFading, setIsFading] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [disclaimerAgreed, setDisclaimerAgreed] = useState(false);
  const [tradeHistory, setTradeHistory] = useState<TradeHistoryItem[]>([]);

  // Refs
  const analysisDashboardRef = useRef<HTMLDivElement>(null);

  // TTS State
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [isTtsPlaying, setIsTtsPlaying] = useState(false);
  const [isTtsLoading, setIsTtsLoading] = useState(false);
  const [audioBuffers, setAudioBuffers] = useState<Record<string, AudioBuffer>>({});
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const stopTts = useCallback(() => {
    if (audioSourceRef.current) {
      audioSourceRef.current.onended = null; 
      audioSourceRef.current.stop();
      audioSourceRef.current = null;
    }
    setIsTtsPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      stopTts();
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
          audioContextRef.current.close();
      }
    };
  }, [stopTts]);


  const handleLanguageChange = (lang: string) => {
    stopTts();
    setSelectedLanguage(lang);
  };

  const handlePlayPauseTts = useCallback(async () => {
    if (isTtsPlaying) { stopTts(); return; }
    if (!analysis) return;
    if (audioBuffers[selectedLanguage]) { playTts(audioBuffers[selectedLanguage]); return; }

    setIsTtsLoading(true);
    setError(null);
    try {
        const textToSpeak = formatAnalysisForSpeech(analysis);
        const base64Audio = await generateSpeech(textToSpeak, selectedLanguage);
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const audioData = decode(base64Audio);
        const buffer = await decodeAudioData(audioData, audioContextRef.current, 24000, 1);
        setAudioBuffers(prev => ({...prev, [selectedLanguage]: buffer}));
        playTts(buffer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "TTS Engine Error");
      stopTts();
    } finally {
        setIsTtsLoading(false);
    }
  }, [analysis, selectedLanguage, audioBuffers, isTtsPlaying, stopTts]);
  
  const playTts = (buffer: AudioBuffer) => {
      if (!audioContextRef.current) return;
      if (audioContextRef.current.state === 'suspended') audioContextRef.current.resume();
      stopTts();
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      source.onended = () => { setIsTtsPlaying(false); audioSourceRef.current = null; };
      source.start(0);
      audioSourceRef.current = source;
      setIsTtsPlaying(true);
  };

  useEffect(() => {
    const stored = localStorage.getItem('tradeHistory');
    if (stored) setTradeHistory(JSON.parse(stored));
  }, []);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setIsFading(true), 4500);
    const hideTimer = setTimeout(() => setShowSplash(false), 5000);
    return () => { clearTimeout(fadeTimer); clearTimeout(hideTimer); };
  }, []);

  useEffect(() => {
    if (showSplash) return;
    const hasAgreed = localStorage.getItem('disclaimerAgreed') === 'true';
    setShowDisclaimer(!hasAgreed);
    setDisclaimerAgreed(hasAgreed);
  }, [showSplash]);

  useEffect(() => {
    if (showSplash || !disclaimerAgreed) return; 
    const checkKey = async () => {
      setKeyCheckCompleted(false);
      try {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setIsApiKeyReady(hasKey);
      } finally {
        setKeyCheckCompleted(true);
      }
    };
    checkKey();
  }, [showSplash, disclaimerAgreed]);

  const handleDisclaimerAgree = (dontShowAgain: boolean) => {
      if (dontShowAgain) localStorage.setItem('disclaimerAgreed', 'true');
      setShowDisclaimer(false);
      setDisclaimerAgreed(true);
  };

  const handleSelectKey = async () => {
    console.log("Select API Key button clicked.");
    if (!window.aistudio || !window.aistudio.openSelectKey) {
      console.error("window.aistudio.openSelectKey is not defined");
      setError("API Key selection is not available.");
      return;
    }
    try {
      await window.aistudio.openSelectKey();
      setIsApiKeyReady(true);
      setError(null);
    } catch (e) {
      console.error("API Key selection error:", e);
      setError("API Key verification failed.");
    }
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = event.target.files?.[0];
    if (file) {
      const newImageSlots = [...imageSlots];
      const newPreviewSlots = [...previewSlots];
      if (newPreviewSlots[index]) URL.revokeObjectURL(newPreviewSlots[index]!);
      newImageSlots[index] = file;
      newPreviewSlots[index] = URL.createObjectURL(file);
      setImageSlots(newImageSlots);
      setPreviewSlots(newPreviewSlots);
      setAnalysis(null);
    }
    event.target.value = '';
  };

  const handleRemoveImage = (index: number) => {
    const newImageSlots = [...imageSlots];
    const newPreviewSlots = [...previewSlots];
    if (newPreviewSlots[index]) URL.revokeObjectURL(newPreviewSlots[index]!);
    newImageSlots[index] = null;
    newPreviewSlots[index] = null;
    setImageSlots(newImageSlots);
    setPreviewSlots(newPreviewSlots);
  };

  const handleCaptureScreen = async () => {
    const emptyIndex = imageSlots.findIndex(slot => slot === null);
    if (emptyIndex === -1) {
      setError("Maximum slots full. Please remove an image.");
      return;
    }

    try {
      setIsCapturing(true);
      setError(null);
      
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false
      });
      
      const video = document.createElement('video');
      video.srcObject = stream;
      
      await new Promise((resolve) => {
        video.onloadedmetadata = () => resolve(true);
      });
      
      await video.play();
      await new Promise(r => setTimeout(r, 150));

      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);

      stream.getTracks().forEach(track => track.stop());

      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `screenshot-${Date.now()}.png`, { type: 'image/png' });
          const newImageSlots = [...imageSlots];
          const newPreviewSlots = [...previewSlots];
          newImageSlots[emptyIndex] = file;
          newPreviewSlots[emptyIndex] = URL.createObjectURL(file);
          setImageSlots(newImageSlots);
          setPreviewSlots(newPreviewSlots);
          setAnalysis(null);
        }
      }, 'image/png');

    } catch (err: any) {
      console.error("Capture error:", err);
      if (err.name === 'NotAllowedError') {
        setError("Permission denied. Ensure screen sharing is allowed.");
      } else {
        setError(`Capture error: ${err.message || "Unknown error"}.`);
      }
    } finally {
      setIsCapturing(false);
    }
  };

  const handleDownloadAnalysis = async () => {
    if (!analysisDashboardRef.current) return;
    
    try {
      setIsExporting(true);
      const canvas = await html2canvas(analysisDashboardRef.current, {
        backgroundColor: '#0D1117',
        scale: 2,
        logging: false,
        useCORS: true,
      });
      
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `Skyalgo-Analysis-${new Date().toISOString().split('T')[0]}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Export error:", err);
      setError("Failed to generate report image.");
    } finally {
      setIsExporting(false);
    }
  };
  
  const handleAnalyzeClick = useCallback(async () => {
    const validFiles = imageSlots.filter((file): file is File => file !== null);
    if (validFiles.length === 0) {
      setError("Load your chart to initiate V 1.4 PRO analysis.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setAnalysis(null);
    stopTts();
    setAudioBuffers({});
    try {
      const imageDatas = await Promise.all(validFiles.map(file => fileToDataUrl(file)));
      const result = await analyzeChart(imageDatas, niftyPrice);
      
      // Strict V 1.4 PRO Filtering
      if (result.finalTradingDecision.recommendedContract) {
        const score = result.finalTradingDecision.recommendedContract.scoringMetrics?.totalScore || 0;
        if (score < 85) {
            result.finalTradingDecision.recommendedContract = undefined;
        }
      }

      setAnalysis(result);
      const newHistoryItem: TradeHistoryItem = { ...result.finalTradingDecision, id: Date.now(), timestamp: new Date().toISOString() };
      setTradeHistory(prev => {
          const updated = [newHistoryItem, ...prev].slice(0, MAX_HISTORY_ITEMS);
          localStorage.setItem('tradeHistory', JSON.stringify(updated));
          return updated;
      });
    } catch (err) {
      if (err instanceof ApiKeyError) {
        setError("Session error. Please refresh your API key.");
        setIsApiKeyReady(false);
      } else {
        setError(err instanceof Error ? err.message : "Neural logic processing failure.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [imageSlots, niftyPrice, stopTts]);

  const handleReset = () => {
    previewSlots.forEach(p => p && URL.revokeObjectURL(p));
    setImageSlots(Array(MAX_IMAGES).fill(null));
    setPreviewSlots(Array(MAX_IMAGES).fill(null));
    setNiftyPrice('');
    setAnalysis(null);
    setError(null);
    setIsLoading(false);
    stopTts();
    setAudioBuffers({});
  };

  const biasColorClasses = {
    Bullish: "text-blue-400 border-blue-400/50 shadow-[0_0_15px_rgba(96,165,250,0.5)]",
    Bearish: "text-red-400 border-red-400/50 shadow-[0_0_15px_rgba(248,113,113,0.5)]",
    Neutral: "text-yellow-400 border-yellow-400/50 shadow-[0_0_15px_rgba(250,204,21,0.5)]",
  };

  const MetricPill: React.FC<{ label: string; value: number }> = ({ label, value }) => (
    <div className="flex flex-col items-center p-2 bg-gray-950/40 rounded border border-gray-800">
        <span className="text-[9px] text-gray-500 uppercase font-black">{label}</span>
        <span className={`text-xs font-bold ${value >= 85 ? 'text-green-400' : value >= 70 ? 'text-yellow-400' : 'text-red-400'}`}>
            {value}%
        </span>
    </div>
  );

  const PremiumSignalPanel: React.FC<{ contract: RecommendedContract }> = ({ contract }) => {
    const isHighRR = contract.riskRewardRatio && parseFloat(contract.riskRewardRatio.split(':')[1]) >= 3.5;

    return (
      <div className="bg-gradient-to-br from-[#1C2128] to-[#161B22] p-6 rounded-lg border-2 border-yellow-500/40 shadow-[0_0_20px_rgba(234,179,8,0.15)] relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-2 flex space-x-2">
          {isHighRR && (
            <span className="bg-emerald-600 text-white text-[9px] font-black px-2 py-1 rounded uppercase animate-pulse">High R:R Ratio</span>
          )}
          <span className="bg-yellow-500 text-black text-[10px] font-bold px-3 py-1 rounded uppercase tracking-widest">A+ Triple-Conf. Enabled</span>
        </div>
        
        <div className="flex items-center mb-6">
          <div className="bg-yellow-500/10 p-3 rounded-full mr-4 border border-yellow-500/30">
            <BoltIcon className="w-8 h-8 text-yellow-400" />
          </div>
          <div>
            <h3 className="text-xl font-black text-gray-100 uppercase tracking-tight">Best Option Premium (High Prob)</h3>
            <p className="text-yellow-500/60 text-[10px] font-bold uppercase tracking-widest mt-0.5">SMC Pro V 1.4 Logic</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-gray-950/40 p-3 rounded-lg border border-gray-800">
            <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">Risk/Reward</p>
            <p className={`text-sm font-black ${isHighRR ? 'text-green-400' : 'text-yellow-400'}`}>{contract.riskRewardRatio}</p>
          </div>
          <div className="bg-gray-950/40 p-3 rounded-lg border border-gray-800">
            <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">Hunt Prob.</p>
            <p className={`text-sm font-black ${contract.huntProbability === 'High' ? 'text-red-400' : 'text-green-400'}`}>{contract.huntProbability === 'Low' ? 'SECURE' : 'CAUTION'}</p>
          </div>
          <div className="bg-gray-950/40 p-3 rounded-lg border border-gray-800">
            <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">ML Score</p>
            <p className="text-sm font-black text-green-400">{contract.winProbability}</p>
          </div>
        </div>

        {contract.scoringMetrics && (
          <div className="grid grid-cols-4 gap-2 mb-6">
              <MetricPill label="Alignment" value={contract.scoringMetrics.directionalAlignment} />
              <MetricPill label="OrderFlow" value={contract.scoringMetrics.volumeOiConfirmation} />
              <MetricPill label="Liquidity" value={contract.scoringMetrics.liquidityScore} />
              <MetricPill label="Historical" value={contract.scoringMetrics.historicalSuccessRate} />
          </div>
        )}
        
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-gray-950/40 p-3 rounded-lg border-2 border-yellow-500/20 relative">
            <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">STRIKE TYPE</p>
            <p className="text-lg font-black text-yellow-400">{contract.strikePrice} {contract.optionType}</p>
            <div className="mt-1 flex items-center">
              <span className="text-[9px] text-yellow-500/80 font-black uppercase tracking-tighter bg-yellow-500/10 px-1.5 py-0.5 rounded border border-yellow-500/20 truncate">
                {contract.smcKey}
              </span>
            </div>
          </div>
          <div className="bg-gray-950/40 p-3 rounded-lg border border-gray-800 ring-2 ring-blue-500/30">
            <p className="text-[10px] text-gray-500 font-bold uppercase mb-1 flex items-center group/tooltip relative">
              Optimal Entry
              <InformationCircleIcon className="w-3 h-3 ml-1" />
              <span className="absolute bottom-full left-0 mb-2 w-48 p-2 bg-gray-900 text-white text-[10px] rounded shadow-lg opacity-0 group-hover/tooltip:opacity-100 transition-opacity z-50 pointer-events-none">V 1.4 Logic: Waiting for liquidity grab retest. Protects against premature entries.</span>
            </p>
            <p className="text-lg font-black text-white">₹{contract.entryPrice}</p>
          </div>
          <div className="bg-gray-950/40 p-3 rounded-lg border border-gray-800">
            <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">Stop Loss</p>
            <p className="text-lg font-black text-red-400">₹{contract.stopLoss}</p>
          </div>
          <div className="bg-gray-950/40 p-3 rounded-lg border border-gray-800">
            <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">Target</p>
            <p className="text-lg font-black text-blue-400">₹{contract.targetPrice}</p>
          </div>
        </div>
        
        <div className="mt-4 p-4 bg-yellow-500/5 rounded-lg border border-yellow-500/10 italic text-sm text-gray-400 leading-relaxed">
          <span className="text-yellow-500 font-bold not-italic mr-2">Neural Rationale:</span>
          {contract.confidenceReason}
        </div>
      </div>
    );
  };

  const AnalysisItemCard: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
    <div className="bg-[#161B22] p-5 rounded-lg border border-gray-800/50 shadow-sm">
      <div className="flex items-center mb-3">
        {icon}
        <h3 className="text-md font-bold text-gray-200 ml-3 uppercase tracking-tighter">{title}</h3>
      </div>
      <div className="space-y-2 text-gray-400 text-sm leading-relaxed">{children}</div>
    </div>
  );

  if (showSplash) {
      return (
          <div className={`fixed inset-0 z-50 bg-black flex flex-col items-center justify-center transition-opacity duration-500 ${isFading ? 'opacity-0' : 'opacity-100'}`}>
              <h1 className="text-6xl sm:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 tracking-wider animate-pulse">
                  Skyalgo.Ai
              </h1>
              <p className="mt-4 text-gray-400 text-lg uppercase tracking-widest font-black">V 1.4 PRO SMC Engine</p>
          </div>
      );
  }

  return (
    <div className="bg-[#0D1117] text-gray-300 min-h-screen flex flex-col font-sans">
       <DisclaimerModal isOpen={showDisclaimer} disclaimerText={DISCLAIMER_TEXT} onAgree={handleDisclaimerAgree} />
       <header className="flex items-center justify-between p-3 border-b border-gray-800 bg-[#161B22]/80 backdrop-blur-md sticky top-0 z-40">
          <div className="flex items-center">
            <button className="p-2 rounded-full hover:bg-gray-800 transition-colors"><ArrowLeftIcon className="w-5 h-5 text-gray-400" /></button>
            <h1 className="ml-2 text-sm font-bold text-gray-200 uppercase tracking-widest flex items-center">
               <BoltIcon className="w-4 h-4 mr-1 text-yellow-500" />
               Skyalgo Analyst V 1.4 PRO
            </h1>
          </div>
          <div className="flex items-center space-x-2">
              <button className="p-2 rounded-full hover:bg-gray-800"><CopyIcon className="w-5 h-5 text-gray-400" /></button>
              <button className="p-2 rounded-full hover:bg-gray-800"><ShareIcon className="w-5 h-5 text-gray-400" /></button>
          </div>
      </header>

      <main className="flex-grow p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto space-y-8">
            <header className="text-center mb-10">
                <h1 className="text-5xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 tracking-tighter">Skyalgo.Ai</h1>
                <p className="text-gray-500 mt-2 font-medium">AI with ML & Liquidity Sweep Detection (Triple-Confirmation)</p>
            </header>

            {!isApiKeyReady && keyCheckCompleted ? (
               <div className="flex justify-center">
                  <div className="bg-[#1C2128] p-8 rounded-lg border border-gray-800 w-full max-w-lg text-center">
                    <h2 className="text-xl font-bold mb-4">Neural Engine Restricted</h2>
                    <p className="text-gray-500 mb-6">A valid API Key is required to initialize high-probability institutional logic.</p>
                    <button onClick={handleSelectKey} className="w-full bg-blue-600 hover:bg-blue-700 py-3 rounded-lg font-bold transition-colors">Select API Key</button>
                  </div>
               </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                  <div className="space-y-6">
                    <div className="bg-[#161B22] p-6 rounded-lg border border-gray-800">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold flex items-center"><CameraIcon className="w-5 h-5 mr-2 text-blue-500"/> Chart Inputs</h2>
                        <button 
                          onClick={handleCaptureScreen} 
                          disabled={isCapturing}
                          className="text-xs flex items-center bg-gray-800 hover:bg-gray-700 text-blue-400 border border-blue-400/30 px-3 py-1.5 rounded-md transition-colors disabled:opacity-50"
                        >
                          {isCapturing ? "Scanning..." : <><FullscreenIcon className="w-4 h-4 mr-1.5" /> Capture Current</>}
                        </button>
                      </div>
                      <div className="mb-4">
                        <label className="text-xs font-bold text-gray-500 uppercase">Spot Price (Manual Override)</label>
                        <input type="number" value={niftyPrice} onChange={(e) => setNiftyPrice(e.target.value)} placeholder="If empty, AI extracts from image" className="w-full bg-gray-900 border border-gray-800 rounded-md p-3 mt-1 outline-none focus:ring-1 focus:ring-blue-500/50" />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        {previewSlots.map((preview, index) => (
                          <div key={index} className="aspect-square relative border border-gray-800 rounded-lg overflow-hidden group bg-gray-900">
                            {preview ? (
                              <>
                                <img src={preview} className="w-full h-full object-cover" />
                                <button onClick={() => handleRemoveImage(index)} className="absolute top-1 right-1 bg-red-500/80 hover:bg-red-500 p-1 rounded-full text-white scale-75 transition-transform">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                              </>
                            ) : (
                              <label className="flex items-center justify-center w-full h-full cursor-pointer hover:bg-gray-800 transition-colors">
                                <PhotographIcon className="w-6 h-6 text-gray-600 group-hover:text-gray-400" />
                                <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageChange(e, index)} />
                              </label>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    {error && (
                      <div className="bg-red-900/20 border border-red-900/50 text-red-400 p-4 rounded-lg text-sm font-medium animate-pulse">
                        {error}
                      </div>
                    )}
                    <div className="flex space-x-3">
                      <button onClick={handleAnalyzeClick} disabled={isLoading} className="flex-grow bg-blue-600 hover:bg-blue-700 py-4 rounded-lg font-bold text-lg disabled:bg-gray-800 disabled:text-gray-600 transition-all flex items-center justify-center shadow-lg shadow-blue-600/20">
                        {isLoading ? (
                          <div className="flex items-center"><RefreshIcon className="w-5 h-5 mr-3 animate-spin" /> Deep Structural Scanning...</div>
                        ) : "Execute V 1.4 PRO Analysis"}
                      </button>
                      <button onClick={handleReset} className="bg-gray-800 px-6 rounded-lg hover:bg-gray-700 transition-colors"><RefreshIcon className="w-5 h-5" /></button>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {analysis ? (
                      <div ref={analysisDashboardRef} className="space-y-6 p-1 rounded-xl">
                        {analysis.finalTradingDecision.recommendedContract ? (
                          <PremiumSignalPanel contract={analysis.finalTradingDecision.recommendedContract} />
                        ) : (
                            <div className="bg-red-950/20 border-2 border-red-900/40 p-6 rounded-lg text-center">
                                <LightbulbIcon className="w-10 h-10 text-red-500 mx-auto mb-3" />
                                <h3 className="text-red-400 font-bold uppercase tracking-widest text-sm">Strict Filter Triggered</h3>
                                <p className="text-gray-500 text-xs mt-2 italic">Institutional logic rejected current setup as sub-85% probability. Market currently in high-risk structural noise.</p>
                            </div>
                        )}
                        
                        <div className="flex items-center space-x-3">
                          <div className="flex-grow">
                             <TTSControls selectedLanguage={selectedLanguage} onLanguageChange={handleLanguageChange} isPlaying={isTtsPlaying} isLoading={isTtsLoading} onPlayPause={handlePlayPauseTts} disabled={isLoading} />
                          </div>
                          <button 
                            onClick={handleDownloadAnalysis}
                            disabled={isExporting}
                            className="h-full bg-gray-800 hover:bg-gray-700 border border-gray-700 px-4 py-3 rounded-lg text-xs font-bold flex flex-col items-center justify-center transition-colors disabled:opacity-50 min-w-[100px]"
                          >
                             {isExporting ? <RefreshIcon className="w-5 h-5 animate-spin" /> : <PhotographIcon className="w-5 h-5 mb-1" />}
                             <span>{isExporting ? 'Exporting...' : 'Save Report'}</span>
                          </button>
                        </div>
                        
                        <div className={`p-6 rounded-lg border-l-4 bg-[#161B22] ${biasColorClasses[analysis.finalTradingDecision.marketBias]}`}>
                           <h3 className="text-xl font-black text-gray-100 uppercase tracking-tight flex items-center">
                             <TargetIcon className="w-6 h-6 mr-3" /> Structural Bias: {analysis.finalTradingDecision.marketBias}
                           </h3>
                           <div className="grid grid-cols-2 gap-4 mt-4 text-sm font-medium">
                              <div className="bg-gray-900/50 p-3 rounded border border-gray-800">
                                <span className="text-[10px] text-gray-500 uppercase block mb-1">Entry Zone (Spot)</span>
                                {analysis.finalTradingDecision.entryZone}
                              </div>
                              <div className="bg-gray-900/50 p-3 rounded border border-gray-800 text-red-400">
                                <span className="text-[10px] text-gray-500 uppercase block mb-1">Protected SL (Spot)</span>
                                {analysis.finalTradingDecision.stopLoss}
                              </div>
                           </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <AnalysisItemCard title="Price Action Patterns" icon={<LightbulbIcon className="w-5 h-5 text-yellow-400" />}>
                            {analysis.priceActionPatterns.detectedPatterns.length > 0 ? (
                              <div className="space-y-3">
                                {analysis.priceActionPatterns.detectedPatterns.map((pattern, idx) => (
                                  <div key={idx} className="p-2 bg-gray-900/50 rounded border border-gray-800">
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="font-bold text-gray-100 text-xs">{pattern.name}</span>
                                      <span className={`text-[10px] font-black uppercase px-1.5 rounded ${
                                        pattern.significance === 'Bullish' ? 'text-blue-400 bg-blue-900/20' : 
                                        pattern.significance === 'Bearish' ? 'text-red-400 bg-red-900/20' : 'text-yellow-400 bg-yellow-900/20'
                                      }`}>
                                        {pattern.significance}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-gray-400 leading-tight">{pattern.explanation}</p>
                                  </div>
                                ))}
                                <p className="text-[10px] italic text-gray-500 mt-2 border-t border-gray-800 pt-2">{analysis.priceActionPatterns.structuralContext}</p>
                              </div>
                            ) : (
                              <p className="text-xs text-gray-500 italic">No specific macro price patterns identified in the immediate timeframe.</p>
                            )}
                          </AnalysisItemCard>
                          <AnalysisItemCard title="Liquidity Dynamics" icon={<PuzzleIcon className="w-5 h-5 text-blue-400" />}>
                            {analysis.openInterestAnalysis.majorStrikeLevels}
                          </AnalysisItemCard>
                          <AnalysisItemCard title="Order Flow Momentum" icon={<TrendingUpIcon className="w-5 h-5 text-emerald-400" />}>
                            {analysis.technicalIndicatorAnalysis.emaVwapTrend}
                          </AnalysisItemCard>
                          <AnalysisItemCard title="Gamma Blast Projection" icon={<FireIcon className="w-5 h-5 text-purple-500" />}>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-bold text-purple-400 uppercase">Zone: {analysis.gammaBlastAnalysis.gammaBlastZone}</span>
                                <span className="px-2 py-0.5 bg-purple-900/40 text-purple-300 text-[10px] font-bold rounded border border-purple-500/30">
                                    {analysis.gammaBlastAnalysis.gammaBlastPercentage} Prob.
                                </span>
                            </div>
                            <p className="text-[11px] italic leading-relaxed text-gray-400">{analysis.gammaBlastAnalysis.reasoning}</p>
                          </AnalysisItemCard>
                        </div>
                      </div>
                    ) : (
                      <div className="h-64 border-2 border-dashed border-gray-800 rounded-xl flex flex-col items-center justify-center text-gray-600 bg-gray-900/20 backdrop-blur-sm">
                        {isLoading ? (
                           <div className="text-center">
                             <div className="w-12 h-12 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                             <p className="text-blue-500 font-bold animate-pulse tracking-widest uppercase text-sm">Neural Engine Syncing...</p>
                             <p className="text-gray-600 text-[10px] mt-2 italic">Scanning for Patterns, Liquidity Grabs & MSS (Triple-Conf. Logic)</p>
                           </div>
                        ) : (
                          <>
                            <ChartBarIcon className="w-12 h-12 mb-3 opacity-20" />
                            <p className="font-medium text-center px-6 text-sm">Processor Idle. Capture your chart to initiate V 1.4 PRO high-probability scoring.</p>
                          </>
                        )}
                      </div>
                    )}
                  </div>
              </div>
            )}
            <TradeHistory history={tradeHistory} onClearHistory={() => setTradeHistory([])} />
        </div>
      </main>
      <footer className="text-center py-8 border-t border-gray-900 bg-[#0D1117] text-gray-600 text-[10px] tracking-widest uppercase">
        <p className="font-black">Skyalgo.Ai Neural Engine V 1.4 PRO &copy; 2025</p>
      </footer>
    </div>
  );
};

export default App;
