import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Sparkles,
  Send,
  Bot,
  User,
  ShieldCheck,
  AlertCircle,
  TrendingUp,
  Cpu,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AiMarketCopilot: React.FC = () => {
  const { selectedStock, stockSummary } = useApp();
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; provider?: string }>>([
    {
      role: 'assistant',
      content: `Hello, I am your institutional Market Intelligence Copilot. I analyze Indian equities (NSE/BSE), F&O derivatives, option chain skew, and programmatic technical indicators using real-time connected data.
      
Ask me anything about market structure, technical indicators, options payoff, or risk factors.`,
      provider: 'Groq (Llama 3.3 70B) & Gemini 2.5',
    },
  ]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const handleSend = async (userText?: string) => {
    const text = userText || input;
    if (!text.trim() || loading) return;

    const newMessages = [...messages, { role: 'user' as const, content: text }];
    setMessages(newMessages);
    if (!userText) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          context: {
            symbol: selectedStock,
            price: stockSummary?.currentPrice,
            changePercent: stockSummary?.changePercent,
          },
          conversationHistory: newMessages.slice(-6),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setMessages([
          ...newMessages,
          {
            role: 'assistant',
            content: data.reply,
            provider: data.provider,
          },
        ]);
      } else {
        setMessages([
          ...newMessages,
          {
            role: 'assistant',
            content: 'Unable to connect to AI engine. Please verify network or API keys.',
          },
        ]);
      }
    } catch (err) {
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content: 'Error processing market analysis request.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl flex flex-col h-[650px] shadow-2xl backdrop-blur-md overflow-hidden" id="ai-market-copilot">
      {/* Header */}
      <div className="p-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-950/60">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
              ARTHA AI Copilot
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Llama 3.3 / Gemini 2.5
              </span>
            </h2>
            <p className="text-[11px] text-neutral-400">
              Active Context: <strong className="text-white font-mono">{selectedStock}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMessages([messages[0]])}
            className="p-1.5 rounded text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
            title="Reset conversation"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Message Stream */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((m, idx) => {
          const isUser = m.role === 'user';
          return (
            <div key={idx} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && (
                <div className="w-7 h-7 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 flex-shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}
              <div
                className={`max-w-[82%] p-3.5 rounded-xl text-xs leading-relaxed ${
                  isUser
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-neutral-950 text-neutral-200 border border-neutral-800/80 rounded-bl-none shadow-md'
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.provider && (
                  <div className="mt-2.5 pt-2 border-t border-neutral-800/60 flex items-center justify-between text-[10px] text-neutral-500 font-mono">
                    <span>Engine: {m.provider}</span>
                    <span className="flex items-center gap-1 text-amber-500/80">
                      <ShieldCheck className="w-3 h-3" /> Grounded
                    </span>
                  </div>
                )}
              </div>
              {isUser && (
                <div className="w-7 h-7 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-300 flex-shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {loading && (
          <div className="flex gap-3 items-center text-neutral-400 text-xs">
            <div className="w-7 h-7 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 animate-pulse">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <span>Evaluating technical momentum and option skew...</span>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="px-4 py-2 bg-neutral-950/40 border-t border-neutral-800 flex gap-2 overflow-x-auto">
        {[
          `Analyze ${selectedStock} technicals`,
          `What are the key support levels?`,
          `Explain option chain skew & PCR`,
          `Risk factors for swing trading`,
        ].map((prompt, i) => (
          <button
            key={i}
            onClick={() => handleSend(prompt)}
            className="px-2.5 py-1 rounded bg-neutral-800/80 hover:bg-neutral-700 border border-neutral-700 text-neutral-300 text-[11px] whitespace-nowrap transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-neutral-800 bg-neutral-950/80">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            id="ai-market-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask ARTHA AI about technicals, Greeks, or market structure..."
            className="flex-1 bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            id="ai-send-btn"
            disabled={!input.trim() || loading}
            className="p-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors shadow-md shadow-blue-600/20"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
        <div className="text-[10px] text-neutral-500 text-center mt-1.5">
          Informational intelligence only. Not SEBI registered investment advice or guaranteed return forecasts.
        </div>
      </div>
    </div>
  );
};
