import React, { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../../stores/useAppStore';
import { api } from '../../services/api';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Plus, 
  Trash2, 
  Copy, 
  Check, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp, 
  BookOpen, 
  RefreshCw, 
  Quote, 
  MessageSquare,
  AlertCircle
} from 'lucide-react';

export const ResearchAssistantPage: React.FC = () => {
  const { 
    conversations, 
    activeConversationId, 
    setActiveConversationId, 
    createNewConversation, 
    sendAssistantMessage, 
    clearActiveConversation 
  } = useAppStore();

  const [inputMessage, setInputMessage] = useState('');
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [expandedPassageId, setExpandedPassageId] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>('auto');
  const [aiStatus, setAiStatus] = useState<{
    connected: boolean;
    provider: string;
    model: string;
    availableProviders: Array<{
      id: string;
      label: string;
      model: string;
      configured: boolean;
      requires_key: boolean;
    }>;
  }>({
    connected: false,
    provider: 'pollinations_free',
    model: 'openai-fast',
    availableProviders: [
      { id: 'google_gemini', label: 'Google Gemini (Free Tier)', model: 'gemini-flash-lite-latest', configured: false, requires_key: true },
      { id: 'groq_free', label: 'Groq Llama 3.3 (Free Tier)', model: 'llama-3.3-70b-versatile', configured: false, requires_key: true },
      { id: 'openrouter_free', label: 'OpenRouter (:free Models)', model: 'meta-llama/llama-3.3-70b-instruct:free', configured: false, requires_key: true },
      { id: 'pollinations_free', label: 'Pollinations OpenAI-Free (Zero-Key)', model: 'openai-fast', configured: true, requires_key: false },
    ],
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeConv = conversations.find(c => c.id === activeConversationId) || conversations[0];

  useEffect(() => {
    api
      .getAssistantStatus()
      .then((st) => {
        setAiStatus((prev) => ({
          connected: Boolean(st.free_tier_connected ?? st.gemini_connected),
          provider: st.provider || prev.provider,
          model: st.model || prev.model,
          availableProviders:
            Array.isArray(st.available_providers) && st.available_providers.length > 0
              ? st.available_providers
              : prev.availableProviders,
        }));
      })
      .catch(() => {
        // fallback indicator stays passive
      });
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages, isTyping]);

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || inputMessage;
    if (!text.trim()) return;

    setInputMessage('');
    setIsTyping(true);

    try {
      await sendAssistantMessage(
        text.trim(),
        selectedProvider === 'auto' ? undefined : selectedProvider
      );
    } finally {
      setIsTyping(false);
    }
  };

  const handleCopy = (content: string, msgId: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMsgId(msgId);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  const suggestedQuestions = [
    'Explain recent developments in machine learning for drug repurposing.',
    'Summarize differential privacy in university health data warehousing.',
    'What research is happening in the School of Biosciences?',
    'Compare topological persistence with UMAP for biological manifold learning.',
  ];

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col md:flex-row gap-4 animate-fade-in">
      
      {/* Left Sidebar: Conversations List */}
      <div className="w-full md:w-64 bg-white dark:bg-chanakya-dark-surface rounded-2xl border border-chanakya-border dark:border-chanakya-dark-border p-3 flex flex-col justify-between shrink-0 shadow-xs">
        <div className="space-y-3">
          <button
            onClick={() => createNewConversation()}
            className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy transition-all flex items-center justify-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Research Inquiry (AI-01)</span>
          </button>

          <div className="text-[11px] font-bold uppercase tracking-wider text-chanakya-slate px-2">
            Inquiry History
          </div>

          <div className="space-y-1 max-h-[50vh] md:max-h-[60vh] overflow-y-auto">
            {conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setActiveConversationId(conv.id)}
                className={`w-full text-left p-2.5 rounded-xl text-xs transition-colors flex items-center justify-between ${
                  conv.id === activeConv.id
                    ? 'bg-blue-50 text-chanakya-navy dark:bg-slate-800 dark:text-white font-bold border border-blue-200 dark:border-slate-700'
                    : 'text-chanakya-slate hover:bg-chanakya-soft-grey dark:hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  <span className="truncate">{conv.title}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Grounded AI Engine Status */}
        <div className="pt-3 border-t border-chanakya-border/60 dark:border-slate-800 text-[10px] text-chanakya-slate space-y-1.5">
          <p className="font-semibold text-chanakya-text dark:text-slate-300 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-chanakya-gold shrink-0" />
            <span className="truncate">
              {aiStatus.connected ? `${aiStatus.model} (Free Tier)` : 'Retrieval-Augmented Assistant'}
            </span>
          </p>
          <p className="leading-tight">
            {aiStatus.provider === 'google_gemini'
              ? 'Live Google Gemini free-tier synthesis with cited abstracts from the university corpus.'
              : aiStatus.provider === 'groq_free'
                ? 'Live Groq Llama 3.3 free-tier synthesis grounded in cited university abstracts.'
                : aiStatus.provider === 'openrouter_free'
                  ? 'Live OpenRouter :free model synthesis grounded in cited university abstracts.'
                  : aiStatus.connected
                    ? 'Connected to zero-key Pollinations Free AI model with fallback RAG grounding.'
                    : 'Synthesizes answers grounded with verified passages from the Chanakya University corpus.'}
          </p>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="flex-1 bg-white dark:bg-chanakya-dark-surface rounded-2xl border border-chanakya-border dark:border-chanakya-dark-border flex flex-col justify-between overflow-hidden shadow-card">
        
        {/* Chat Header */}
        <div className="p-4 border-b border-chanakya-border dark:border-chanakya-dark-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-chanakya-navy to-chanakya-blue text-white flex items-center justify-center shadow-xs">
              <Bot className="w-5 h-5 text-chanakya-gold" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-sm sm:text-base text-chanakya-navy dark:text-white">
                {activeConv.title}
              </h2>
              <p className="text-[11px] text-chanakya-slate">
                Grounded with arXiv, OpenAlex & Chanakya Repository
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            <select
              aria-label="Free-Tier AI Model"
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700 text-chanakya-navy dark:text-white focus:outline-none"
            >
              <option value="auto">Auto Free-Tier ({aiStatus.model})</option>
              {aiStatus.availableProviders.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} {p.configured ? '✓' : '(Key Required)'}
                </option>
              ))}
            </select>

            <button
              onClick={clearActiveConversation}
              className="p-1.5 rounded-lg text-chanakya-slate hover:text-rose-600 hover:bg-chanakya-soft-grey text-xs flex items-center gap-1"
              title="Clear current inquiry"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        </div>

        {/* Messages List Area */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-6">
          {activeConv.messages
            .filter((msg) => !(msg.isPending && isTyping))
            .map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-2`}
            >
              <div className="flex items-center gap-2 text-[10px] text-chanakya-slate px-1">
                <span className="font-semibold uppercase tracking-wider">
                  {msg.sender === 'user' ? 'You (Scholar)' : 'Chanakya AI Research Engine'}
                </span>
                <span>·</span>
                <span>{msg.timestamp}</span>
              </div>

              {/* Message Bubble */}
              <div
                className={`max-w-2xl rounded-2xl p-4 sm:p-5 text-xs sm:text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-chanakya-navy text-white rounded-br-xs shadow-md'
                    : 'bg-chanakya-soft-grey/70 dark:bg-slate-800/80 text-chanakya-text dark:text-slate-100 rounded-bl-xs border border-chanakya-border/60 dark:border-slate-700 shadow-xs'
                }`}
              >
                <div className="whitespace-pre-line prose dark:prose-invert max-w-none text-xs sm:text-sm">
                  {msg.content}
                </div>

                {/* Citations Box (F8 Requirement) */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-chanakya-border dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-chanakya-navy dark:text-chanakya-gold">
                      <Quote className="w-3.5 h-3.5" />
                      <span>Retrieved Scholarly Sources & Passages</span>
                    </div>

                    <div className="space-y-2">
                      {msg.citations.map((cit) => (
                        <div
                          key={cit.id}
                          className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-chanakya-border dark:border-slate-800 text-xs space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-serif font-bold text-chanakya-navy dark:text-white">
                              [{cit.number}] {cit.title}
                            </span>
                            {cit.url && (
                              <a
                                href={cit.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-chanakya-blue dark:text-chanakya-gold shrink-0 hover:underline"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>

                          <p className="text-[11px] text-chanakya-slate">
                            {cit.authors} ({cit.year}) · <em>{cit.source}</em>
                          </p>

                          {/* Expandable Retrieved Passage (AI-05) */}
                          <div className="pt-1">
                            <button
                              onClick={() => setExpandedPassageId(expandedPassageId === cit.id ? null : cit.id)}
                              className="text-[11px] font-semibold text-chanakya-blue dark:text-chanakya-gold flex items-center gap-1 hover:underline"
                            >
                              {expandedPassageId === cit.id ? (
                                <>Hide retrieved passage <ChevronUp className="w-3 h-3" /></>
                              ) : (
                                <>View retrieved passage snippet <ChevronDown className="w-3 h-3" /></>
                              )}
                            </button>

                            {expandedPassageId === cit.id && (
                              <div className="mt-2 p-2.5 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 text-[11px] text-amber-900 dark:text-amber-200 italic leading-relaxed animate-fade-in">
                                "{cit.retrievedPassage}"
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Message Action Footer */}
              {msg.sender === 'assistant' && (
                <div className="flex items-center gap-2 pl-2">
                  <button
                    onClick={() => handleCopy(msg.content, msg.id)}
                    className="p-1 rounded text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white text-[11px] flex items-center gap-1"
                    title="Copy Answer (AI-03)"
                  >
                    {copiedMsgId === msg.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedMsgId === msg.id ? 'Copied' : 'Copy answer'}</span>
                  </button>

                  <button
                    onClick={() => handleSend('Regenerate answer with more empirical methodology details.')}
                    className="p-1 rounded text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white text-[11px] flex items-center gap-1"
                    title="Demonstrate alternate answer (AI-06)"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Regenerate (AI-06)</span>
                  </button>
                </div>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex items-center gap-2 text-xs text-chanakya-slate italic">
              <span className="w-2 h-2 rounded-full bg-chanakya-gold animate-bounce" />
              <span>Retrieving relevant passages and synthesizing citations...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Prompts Pill Row */}
        {activeConv.messages.length <= 2 && (
          <div className="px-4 py-2 border-t border-chanakya-border/50 dark:border-slate-800 flex flex-wrap gap-2">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                className="text-[11px] px-3 py-1.5 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 text-chanakya-slate hover:text-chanakya-navy dark:hover:text-white border border-chanakya-border/60 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <div className="p-3 sm:p-4 border-t border-chanakya-border dark:border-chanakya-dark-border bg-chanakya-soft-grey/30 dark:bg-slate-900/40">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask research questions, inquire about methodologies, or cross-reference authors..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              className="flex-1 text-xs sm:text-sm px-4 py-3 rounded-xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-chanakya-dark-border text-chanakya-text dark:text-white focus:outline-none focus:border-chanakya-blue dark:focus:border-chanakya-gold shadow-inner"
            />
            <button
              type="submit"
              disabled={!inputMessage.trim()}
              className="px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy disabled:opacity-50 transition-all flex items-center gap-1.5 shadow-md"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send (AI-02)</span>
            </button>
          </form>
        </div>

      </div>

    </div>
  );
};
