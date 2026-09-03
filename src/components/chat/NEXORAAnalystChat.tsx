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
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  sources?: { title: string; url: string }[];
}

export const NEXORAAnalystChat: React.FC = () => {
  const { selectedStock, selectedSymbol } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: `Hello! I am **NEXORA Analyst**, your quantitative financial intelligence assistant. 

I'm loaded with the active market profile for **${selectedStock ? selectedStock.name : 'NVIDIA Corp.'} (${selectedSymbol})**, including machine learning time-series projections, technical indicators, and backtesting metrics. 

How can I assist your market research today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState('');
  const [useSearchGrounding, setUseSearchGrounding] = useState(false);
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
      const res = await api.chatWithAnalyst(text, selectedSymbol, useSearchGrounding);
      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'assistant',
        text: res.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources: res.sources,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'assistant',
          text: 'I encountered an error analyzing this market query. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white">NEXORA AI Research Analyst</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                ONLINE
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Active Context: <span className="text-blue-400 font-mono font-bold">{selectedSymbol}</span> ($
              {selectedStock?.price.toFixed(2)})
            </p>
          </div>
        </div>

        {/* Search Grounding Toggle */}
        <button
          onClick={() => setUseSearchGrounding(!useSearchGrounding)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
            useSearchGrounding
              ? 'bg-blue-600/20 border-blue-500 text-blue-300'
              : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-white'
          }`}
          title="Toggle Google Search Grounding for live web information"
        >
          <Globe2 className="w-3.5 h-3.5 text-blue-400" />
          <span>Web Search Grounding</span>
          <span
            className={`w-2 h-2 rounded-full ${useSearchGrounding ? 'bg-blue-400' : 'bg-neutral-600'}`}
          ></span>
        </button>
      </div>

      {/* Chat Container */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-xl flex flex-col h-[560px]">
        {/* Messages List */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {messages.map((m) => {
            const isUser = m.sender === 'user';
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
                      : 'bg-neutral-800 text-cyan-400 border border-neutral-700'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-2xl p-4 text-xs leading-relaxed space-y-2 ${
                    isUser
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'bg-neutral-950 text-neutral-200 border border-neutral-800 shadow-inner'
                  }`}
                >
                  <div className="whitespace-pre-line prose prose-invert max-w-none text-xs">
                    {m.text}
                  </div>

                  {/* Sources if present */}
                  {m.sources && m.sources.length > 0 && (
                    <div className="pt-2 border-t border-neutral-800/80 mt-2 space-y-1">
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
                            className="inline-flex items-center gap-1 text-[11px] text-blue-400 hover:underline bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800 truncate max-w-[220px]"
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
              <div className="w-8 h-8 rounded-xl bg-neutral-800 text-cyan-400 border border-neutral-700 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-neutral-950 border border-neutral-800 p-3.5 rounded-2xl flex items-center gap-2 text-neutral-400 text-xs font-mono">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400" />
                <span>NEXORA Analyst formulating quantitative assessment...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Quick Prompt Chips */}
        <div className="py-2 overflow-x-auto scrollbar-none flex items-center gap-2 border-t border-neutral-800/80 text-xs">
          <span className="text-neutral-400 text-[11px] font-semibold whitespace-nowrap">Suggested:</span>
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(qp)}
              disabled={isLoading}
              className="px-2.5 py-1 rounded-lg bg-neutral-950 hover:bg-neutral-800 text-neutral-300 text-[11px] border border-neutral-800 whitespace-nowrap transition-colors flex items-center gap-1"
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
          className="mt-2 flex items-center gap-2 bg-neutral-950 p-2 rounded-xl border border-neutral-800"
        >
          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder={`Ask anything about ${selectedSymbol}, ML models, technical setups, or risk...`}
            className="flex-1 bg-transparent text-white placeholder-neutral-500 text-xs sm:text-sm px-2 focus:outline-none"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={!inputPrompt.trim() || isLoading}
            className="p-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
