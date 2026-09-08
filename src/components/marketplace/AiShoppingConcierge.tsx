import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  ShoppingBag,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';
import { marketApi } from '../../services/marketplaceApi';
import { Product } from '../../types/marketplace';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  recommendedProducts?: Product[];
}

export const AiShoppingConcierge: React.FC = () => {
  const { isAiConciergeOpen, setIsAiConciergeOpen, navigateToProduct, addToCart } = useMarketplace();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'ai',
      text: 'Hello! I am your Nexora AI Shopping Concierge. I can recommend gear based on your budget, compare technical specs, or find specific accessories. What are you looking for today?',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  if (!isAiConciergeOpen) return null;

  const handleSendMessage = async (customPrompt?: string) => {
    const textToSend = (customPrompt || inputValue).trim();
    if (!textToSend || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: textToSend,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setLoading(true);

    try {
      const history = messages.map((m) => ({
        role: m.sender === 'ai' ? 'assistant' : 'user',
        content: m.text,
      }));

      const res = await marketApi.askAiAssistant(textToSend, history);

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: res.reply,
        recommendedProducts: res.recommendedProducts,
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: 'I apologize, but I encountered a momentary connection issue. Let me recommend our top-rated flagship catalog items in the meantime!',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const starterPrompts = [
    'Best wireless noise-cancelling headphones for travel',
    'Under $300 gaming peripherals and keyboard setup',
    'Which 4K monitor is best for productivity and color grading?',
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* Backdrop */}
      <div
        onClick={() => setIsAiConciergeOpen(false)}
        className="absolute inset-0 bg-neutral-950/80 backdrop-blur-sm transition-opacity"
      />

      <div className="relative w-full max-w-lg bg-neutral-900 border-l border-neutral-800 text-neutral-100 flex flex-col shadow-2xl z-10">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-white flex items-center gap-2">
                Gemini AI Shopping Concierge
              </h3>
              <p className="text-[11px] text-neutral-400">Live natural language advisory & specs comparison</p>
            </div>
          </div>
          <button
            onClick={() => setIsAiConciergeOpen(false)}
            className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'ai' && (
                <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed space-y-3 ${
                  msg.sender === 'user'
                    ? 'bg-blue-600 text-white rounded-tr-none'
                    : 'bg-neutral-950 border border-neutral-800 text-neutral-200 rounded-tl-none shadow-sm'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>

                {/* Recommended Product Cards inside AI response */}
                {msg.recommendedProducts && msg.recommendedProducts.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-neutral-800">
                    <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider block">
                      Recommended Matches:
                    </span>
                    <div className="space-y-2">
                      {msg.recommendedProducts.map((prod) => (
                        <div
                          key={prod.id}
                          className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-between gap-3 text-xs"
                        >
                          <div
                            onClick={() => {
                              setIsAiConciergeOpen(false);
                              navigateToProduct(prod.slug);
                            }}
                            className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
                          >
                            <img
                              src={prod.images?.[0] || 'https://images.unsplash.com/photo-1526738549149-8e07eca6c147?auto=format&fit=crop&w=200&q=80'}
                              alt=""
                              className="w-10 h-10 object-cover rounded-lg bg-neutral-950 flex-shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-white group-hover:text-blue-400 truncate max-w-[150px]">
                                {prod.title}
                              </p>
                              <p className="text-[10px] text-neutral-400">${prod.salePrice.toFixed(2)}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <button
                              onClick={() => {
                                addToCart(prod.id);
                              }}
                              className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white"
                              title="Add to cart"
                            >
                              <ShoppingBag className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                setIsAiConciergeOpen(false);
                                navigateToProduct(prod.slug);
                              }}
                              className="p-1.5 rounded-lg bg-neutral-800 text-neutral-300 hover:text-white"
                              title="View details"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {msg.sender === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-neutral-800 text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 items-center text-xs text-neutral-400">
              <div className="w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <span>Gemini is analyzing catalog inventory and ratings...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        {messages.length < 3 && (
          <div className="p-3 bg-neutral-950/60 border-t border-neutral-850 flex flex-wrap gap-1.5">
            {starterPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => handleSendMessage(prompt)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-750 text-neutral-300 hover:text-white transition-colors"
              >
                &ldquo;{prompt}&rdquo;
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <div className="p-4 border-t border-neutral-800 bg-neutral-900">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask anything (e.g. recommend a mechanical keyboard under $150)..."
              className="flex-1 px-4 py-3 bg-neutral-950 border border-neutral-800 rounded-xl text-xs text-white placeholder-neutral-500 outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || loading}
              className="p-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl disabled:opacity-40 transition-colors shadow-md"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
