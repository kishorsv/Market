import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import {
  Brain,
  Send,
  Sparkles,
  Globe2,
  User,
  Bot,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Zap,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Cpu,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  sources?: { title: string; url: string }[];
  provider?: 'gemini' | 'groq';
  model?: string;
  tokensPerSec?: number;
  completionTime?: number;
  isSimulated?: boolean;
}

export const NEXORAAnalystChat: React.FC = () => {
  const { selectedStock, selectedSymbol } = useApp();
  const [provider, setProvider] = useState<'gemini' | 'groq'>('groq');
  const [groqModel, setGroqModel] = useState<string>('llama-3.3-70b-versatile');
  const [useSearchGrounding, setUseSearchGrounding] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Hello! I am **NEXORA Analyst**, your quantitative financial intelligence assistant. 

I'm loaded with the active market profile for **${selectedStock ? selectedStock.name : 'NVIDIA Corp.'} (${selectedSymbol})**, including machine learning time-series projections, technical indicators, and backtesting metrics. 

⚡ **Groq LPU Acceleration Enabled:** Switch models between **Llama 3.3 70B**, **Llama 3.1 8B Instant**, or **Gemini 3.7 Flash** for sub-second quantitative inference.

How can I assist your market research today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      provider: 'groq',
      model: 'llama-3.3-70b-versatile',
      tokensPerSec: 1050,
      completionTime: 0.28,
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    `Why is ${selectedSymbol} forecast modeled as Bullish?`,
    `Explain the difference between XGBoost and LSTM for stock forecasting.`,
    `What are the major macroeconomic risk factors to monitor for ${selectedSymbol}?`,
    `How does the Sharpe Ratio evaluate backtested trading strategies?`,
    `Explain RSI 14-period momentum and overbought / oversold zones.`,
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (promptToSend?: string) => {
    const text = (promptToSend || inputPrompt).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setIsLoading(true);

    try {
      const chatHistory = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({
          role: (m.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
          content: m.text,
        }));

      const res = await api.chatWithAnalyst(text, selectedSymbol, useSearchGrounding, {
        provider,
        model: provider === 'groq' ? groqModel : undefined,
        history: chatHistory,
      });

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'assistant',
        text: res.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources: res.sources,
        provider: res.provider || provider,
        model: res.model || (provider === 'groq' ? groqModel : 'gemini-3.7-flash'),
        tokensPerSec: res.tokensPerSec,
        completionTime: res.completionTime,
        isSimulated: res.isSimulated,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'assistant',
          text: 'I encountered an error analyzing this market query with the selected AI engine. Please check your connection and try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayAudio = async (messageId: string, text: string) => {
    if (playingAudioId === messageId) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingAudioId(null);
      return;
    }

    try {
      setPlayingAudioId(messageId);
      // Attempt Groq TTS server endpoint first
      try {
        const blob = await api.synthesizeGroqSpeech(text);
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setPlayingAudioId(null);
        audio.onerror = () => {
          fallbackSpeech(text, messageId);
        };
        await audio.play();
      } catch (err) {
        // Fallback to browser SpeechSynthesis
        fallbackSpeech(text, messageId);
      }
    } catch {
      setPlayingAudioId(null);
    }
  };

  const fallbackSpeech = (text: string, messageId: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const clean = text.replace(/[#*`_~[\]()]/g, '').slice(0, 500);
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.rate = 1.05;
      utterance.onend = () => setPlayingAudioId(null);
      utterance.onerror = () => setPlayingAudioId(null);
      window.speechSynthesis.speak(utterance);
    } else {
      setPlayingAudioId(null);
    }
  };

  const toggleVoiceRecording = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: 'Speech recognition is not supported in this browser or iframe environment. Please type your message in the chat input.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsRecording(true);
      recognition.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript;
        if (transcript) {
          setInputPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      recognition.onerror = () => setIsRecording(false);
      recognition.onend = () => setIsRecording(false);
      recognition.start();
    } catch {
      setIsRecording(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header with Provider & Model Controls */}
      <div className="bg-[#11131b] border border-[#232738] rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-red-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/20">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-white">NEXORA AI Research Analyst</h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  ONLINE
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/30 flex items-center gap-1">
                  <Zap className="w-2.5 h-2.5" />
                  Groq LPU Enabled
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Active Context: <span className="text-blue-400 font-mono font-bold">{selectedSymbol}</span>
                {selectedStock?.price != null ? ` ($${Number(selectedStock.price).toFixed(2)})` : ''}
              </p>
            </div>
          </div>

          {/* Provider Selection Buttons */}
          <div className="flex items-center gap-2 bg-[#161a29] p-1 rounded-xl border border-[#262c3e]">
            <button
              onClick={() => setProvider('groq')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                provider === 'groq'
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/30'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Groq LPU</span>
              <span className="text-[9px] px-1 py-0.2 rounded bg-black/30 font-mono">Ultra-Fast</span>
            </button>
            <button
              onClick={() => setProvider('gemini')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                provider === 'gemini'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Brain className="w-3.5 h-3.5" />
              <span>Gemini 3.7</span>
            </button>
          </div>
        </div>

        {/* Sub-bar: Groq Model Selection & Search Grounding */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#232738] text-xs">
          {provider === 'groq' ? (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-neutral-400 text-[11px] font-medium flex items-center gap-1">
                <Cpu className="w-3 h-3 text-orange-400" />
                LPU Model:
              </span>
              {[
                { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B', badge: 'Flagship' },
                { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B', badge: '~1,200 T/s' },
                { id: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B', badge: 'MoE' },
                { id: 'gemma2-9b-it', label: 'Gemma 2 9B', badge: '8k' },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setGroqModel(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all flex items-center gap-1.5 ${
                    groqModel === m.id
                      ? 'bg-orange-500/20 text-orange-300 border-orange-500/50'
                      : 'bg-[#151824] text-neutral-400 hover:text-neutral-200 border-[#232738]'
                  }`}
                >
                  <span>{m.label}</span>
                  <span className="text-[9px] px-1 rounded bg-[#1e2335] text-neutral-300 font-sans">
                    {m.badge}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-[11px] text-neutral-400 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>Running Google DeepMind Gemini 3.7 Flash Engine with multimodel reasoning.</span>
            </div>
          )}

          {/* Search Grounding Toggle */}
          <button
            onClick={() => setUseSearchGrounding(!useSearchGrounding)}
            className={`flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-semibold border transition-all ${
              useSearchGrounding
                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                : 'bg-[#131622] border-[#232738] text-neutral-400 hover:text-white'
            }`}
            title="Toggle Live Web Grounding for real-time market search"
          >
            <Globe2 className="w-3 h-3 text-blue-400" />
            <span>Web Search Grounding</span>
            <span
              className={`w-2 h-2 rounded-full ${useSearchGrounding ? 'bg-blue-400' : 'bg-neutral-600'}`}
            ></span>
          </button>
        </div>
      </div>

      {/* Chat Container */}
      <div className="bg-[#11131b] border border-[#232738] rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col h-[580px]">
        {/* Messages List */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {messages.map((m) => {
            const isUser = m.sender === 'user';
            const isGroq = m.provider === 'groq';

            return (
              <div
                key={m.id}
                className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                    isUser
                      ? 'bg-blue-600 text-white'
                      : isGroq
                      ? 'bg-gradient-to-br from-orange-500 to-red-600 text-white shadow-md'
                      : 'bg-neutral-800 text-cyan-400 border border-neutral-700'
                  }`}
                >
                  {isUser ? (
                    <User className="w-4 h-4" />
                  ) : isGroq ? (
                    <Zap className="w-4 h-4" />
                  ) : (
                    <Bot className="w-4 h-4" />
                  )}
                </div>

                {/* Message Bubble */}
                <div
                  className={`max-w-[88%] sm:max-w-[80%] rounded-2xl p-4 text-xs leading-relaxed space-y-2 ${
                    isUser
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-[#151824] text-neutral-200 border border-[#232738] shadow-inner'
                  }`}
                >
                  {/* Top metadata pill for assistant messages */}
                  {!isUser && (
                    <div className="flex items-center justify-between gap-2 pb-1.5 mb-1 border-b border-[#232738] text-[10px]">
                      <div className="flex items-center gap-1.5 font-mono">
                        {isGroq ? (
                          <span className="px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-400 border border-orange-500/20 font-bold flex items-center gap-1">
                            <Zap className="w-2.5 h-2.5" />
                            GROQ LPU
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-bold">
                            GEMINI 3.7
                          </span>
                        )}
                        {m.model && <span className="text-neutral-400">{m.model}</span>}
                        {m.tokensPerSec && (
                          <span className="text-emerald-400 font-semibold">
                            ⚡ {m.tokensPerSec} T/s
                          </span>
                        )}
                        {m.completionTime && (
                          <span className="text-neutral-400">
                            {Math.round(m.completionTime * 1000)}ms
                          </span>
                        )}
                      </div>

                      {/* Audio playback button */}
                      <button
                        onClick={() => handlePlayAudio(m.id, m.text)}
                        className={`p-1 rounded hover:bg-neutral-800 transition-colors flex items-center gap-1 ${
                          playingAudioId === m.id ? 'text-orange-400' : 'text-neutral-400 hover:text-white'
                        }`}
                        title={playingAudioId === m.id ? 'Pause Voice' : 'Listen with Groq PlayAI Voice'}
                      >
                        {playingAudioId === m.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-orange-400" />
                            <span className="text-[10px] text-orange-400">Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span className="text-[10px]">Play Voice</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <div className="whitespace-pre-line prose prose-invert max-w-none text-xs">
                    {m.text}
                  </div>

                  {/* Sources if present */}
                  {m.sources && m.sources.length > 0 && (
                    <div className="pt-2 border-t border-[#232738] mt-2 space-y-1">
                      <span className="text-[10px] text-neutral-400 uppercase font-semibold block">
                        Verified Web Grounding Sources:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {m.sources.map((src, i) => (
                          <a
                            key={i}
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:underline bg-[#11131b] px-2 py-0.5 rounded border border-[#232738] truncate max-w-[220px]"
                          >
                            <ExternalLink className="w-2.5 h-2.5 flex-shrink-0" />
                            <span className="truncate">{src.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <div
                    className={`text-[10px] ${
                      isUser ? 'text-blue-200 text-right' : 'text-neutral-400 text-left'
                    }`}
                  >
                    {m.timestamp}
                  </div>
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  provider === 'groq'
                    ? 'bg-orange-500 text-white'
                    : 'bg-neutral-800 text-cyan-400 border border-neutral-700'
                }`}
              >
                {provider === 'groq' ? <Zap className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className="bg-[#151824] border border-[#232738] p-3.5 rounded-2xl flex items-center gap-2 text-neutral-400 text-xs font-mono">
                <RefreshCw
                  className={`w-3.5 h-3.5 animate-spin ${
                    provider === 'groq' ? 'text-orange-400' : 'text-blue-400'
                  }`}
                />
                <span>
                  {provider === 'groq'
                    ? `Groq LPU streaming ${groqModel} inference...`
                    : 'Gemini quantitative model formulating response...'}
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Quick Prompt Chips */}
        <div className="py-2 overflow-x-auto scrollbar-none flex items-center gap-2 border-t border-[#232738] text-xs">
          <span className="text-neutral-400 text-[11px] font-semibold whitespace-nowrap">Suggested:</span>
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(qp)}
              disabled={isLoading}
              className="px-2.5 py-1 rounded-lg bg-[#151824] hover:bg-[#1c2132] text-neutral-300 text-[11px] border border-[#232738] whitespace-nowrap transition-colors flex items-center gap-1"
            >
              <span>{qp}</span>
              <ChevronRight className="w-3 h-3 text-neutral-400" />
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="mt-2 flex items-center gap-2 bg-[#151824] p-2 rounded-xl border border-[#232738]"
        >
          {/* Microphone speech input button */}
          <button
            type="button"
            onClick={toggleVoiceRecording}
            className={`p-2 rounded-lg transition-colors ${
              isRecording
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
            title={isRecording ? 'Listening (click to stop)...' : 'Dictate question via voice'}
          >
            {isRecording ? <MicOff className="w-4 h-4 text-rose-400" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder={`Ask anything about ${selectedSymbol}, ML models, technical setups, or risk (${provider === 'groq' ? groqModel : 'Gemini 3.7'})...`}
            className="flex-1 bg-transparent text-white placeholder-neutral-500 text-xs sm:text-sm px-2 focus:outline-none"
            disabled={isLoading}
          />

          <button
            type="submit"
            disabled={!inputPrompt.trim() || isLoading}
            className={`p-2.5 rounded-lg text-white transition-colors disabled:opacity-40 ${
              provider === 'groq' ? 'bg-orange-500 hover:bg-orange-600' : 'bg-blue-600 hover:bg-blue-500'
            }`}
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};

