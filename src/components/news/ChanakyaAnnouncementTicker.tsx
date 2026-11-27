import React, { useState, useEffect } from 'react';
import { Megaphone, ExternalLink, Edit3, Plus, X, Trash2, Check } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';
import { TickerItem } from '../../types';
import { api } from '../../services/api';

const DEFAULT_TICKER_ITEMS: TickerItem[] = [
  {
    id: 'tick-1',
    text: 'Congratulations to Dr. Krishna Kurthkoti on securing ICMR SMALL Extramural Grant-2026.',
    link_url: 'https://chanakyauniversity.edu.in/faculty/dr-krishna-kurthkoti/',
    is_active: true,
    priority: 1
  },
  {
    id: 'tick-2',
    text: 'Winter Internship Program 2026 – Applications Now Open across all 6 Academic Schools.',
    link_url: 'https://chanakyauniversity.edu.in/admissions/',
    is_active: true,
    priority: 2
  },
  {
    id: 'tick-3',
    text: 'Admissions open for B.Tech, M.Tech, M.Sc. Biosciences, and Ph.D. Programs (2026-27).',
    link_url: 'https://chanakyauniversity.edu.in/admissions/',
    is_active: true,
    priority: 3
  },
  {
    id: 'tick-4',
    text: "Release of Institutional Quarterly Newsletter 'Ascent' (Vol 5 Issue 1) & 'Tattva Podcast' Series.",
    link_url: 'https://chanakyauniversity.edu.in/happenings-at-chanakya-university/',
    is_active: true,
    priority: 4
  },
  {
    id: 'tick-5',
    text: 'Chanakya University Signs Strategic MoU with Global Research Consortia for Computational Biophysics.',
    link_url: 'https://chanakyauniversity.edu.in/happenings-at-chanakya-university/',
    is_active: true,
    priority: 5
  }
];

export const ChanakyaAnnouncementTicker: React.FC = () => {
  const { currentUser } = useAppStore();
  const isAdmin = currentUser?.role === 'admin';

  const [tickerItems, setTickerItems] = useState<TickerItem[]>(DEFAULT_TICKER_ITEMS);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [newText, setNewText] = useState('');
  const [newLink, setNewLink] = useState('');
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    api.getTickerAnnouncements()
      .then((data) => {
        if (data && data.length > 0) {
          setTickerItems(data.filter(t => t.is_active));
        }
      })
      .catch(() => {
        // Fall back to default verified items
      });
  }, []);

  const handleAddTicker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;

    try {
      const created = await api.createTickerAnnouncement({
        text: newText.trim(),
        link_url: newLink.trim() || undefined,
        is_active: true,
        priority: tickerItems.length + 1
      });
      setTickerItems(prev => [...prev, created]);
      setNewText('');
      setNewLink('');
    } catch {
      const localItem: TickerItem = {
        id: `tick-${Date.now()}`,
        text: newText.trim(),
        link_url: newLink.trim() || undefined,
        is_active: true,
        priority: tickerItems.length + 1
      };
      setTickerItems(prev => [...prev, localItem]);
      setNewText('');
      setNewLink('');
    }
  };

  const handleDeleteTicker = async (id: string) => {
    try {
      await api.deleteTickerAnnouncement(id);
    } catch {}
    setTickerItems(prev => prev.filter(t => t.id !== id));
  };

  return (
    <div className="relative w-full overflow-hidden bg-linear-to-r from-amber-600 via-amber-700 to-orange-700 text-white shadow-md flex items-stretch border-y border-amber-500/40">
      
      {/* Left Chevron Label */}
      <div className="relative z-20 flex items-center gap-1.5 px-4 sm:px-6 py-2.5 bg-chanakya-navy text-white font-serif font-bold text-xs uppercase tracking-wider shrink-0 shadow-lg">
        <Megaphone className="w-3.5 h-3.5 text-chanakya-gold animate-bounce" />
        <span>Announcements</span>
        {/* Chevron Triangle Divider */}
        <div className="absolute -right-3 top-0 bottom-0 w-0 h-0 border-y-18 border-y-transparent border-l-12 border-l-chanakya-navy" />
      </div>

      {/* Scrolling Marquee Strip */}
      <div 
        className="relative z-10 flex-1 overflow-hidden flex items-center pl-6 pr-4 cursor-pointer"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div 
          className={`flex items-center gap-12 whitespace-nowrap text-xs font-medium tracking-wide transition-all ${
            isPaused ? '' : 'animate-marquee'
          }`}
          style={{
            animationDuration: `${Math.max(25, tickerItems.length * 8)}s`,
            animationTimingFunction: 'linear',
            animationIterationCount: 'infinite'
          }}
        >
          {tickerItems.concat(tickerItems).map((item, idx) => (
            <div key={`${item.id}-${idx}`} className="inline-flex items-center gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
              {item.link_url && item.link_url !== '#' ? (
                <a
                  href={item.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline hover:text-amber-100 flex items-center gap-1.5"
                >
                  <span>{item.text}</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              ) : (
                <span>{item.text}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Admin Quick Ticker Settings */}
      {isAdmin && (
        <div className="relative z-20 flex items-center pr-3 bg-amber-800/90 backdrop-blur-xs shrink-0">
          <button
            onClick={() => setIsEditorOpen(true)}
            title="Admin: Edit scrolling announcements ticker"
            className="p-1.5 rounded-lg bg-black/30 hover:bg-black/50 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
          >
            <Edit3 className="w-3 h-3 text-chanakya-gold" />
            <span className="hidden sm:inline">Edit Ticker</span>
          </button>
        </div>
      )}

      {/* Admin Ticker Editor Modal */}
      {isEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in text-chanakya-text dark:text-white">
          <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-chanakya-dark-surface border border-chanakya-border dark:border-slate-800 p-6 shadow-2xl space-y-4 animate-scale-up">
            <div className="flex items-center justify-between pb-2 border-b border-chanakya-border dark:border-slate-800">
              <h3 className="font-serif font-bold text-base text-chanakya-navy dark:text-white flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-amber-600" />
                Manage Main Page Announcements Ticker
              </h3>
              <button onClick={() => setIsEditorOpen(false)} className="p-1 rounded-lg text-chanakya-slate hover:bg-chanakya-soft-grey">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Existing Items */}
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {tickerItems.map((item) => (
                <div key={item.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-medium truncate text-chanakya-navy dark:text-white">{item.text}</p>
                    {item.link_url && <span className="text-[10px] text-chanakya-slate font-mono truncate block">{item.link_url}</span>}
                  </div>
                  <button
                    onClick={() => handleDeleteTicker(item.id)}
                    className="p-1 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0"
                    title="Delete headline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Add New Ticker Item Form */}
            <form onSubmit={handleAddTicker} className="space-y-3 pt-2 border-t border-chanakya-border dark:border-slate-800 text-xs">
              <div>
                <label className="block font-semibold mb-1 text-chanakya-navy dark:text-white">New Ticker Headline</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Winter Research Fellowships Announced across Biosciences & Engineering"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1 text-chanakya-navy dark:text-white">Optional Link URL</label>
                <input
                  type="url"
                  placeholder="https://chanakyauniversity.edu.in/..."
                  value={newLink}
                  onChange={(e) => setNewLink(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-chanakya-soft-grey dark:bg-slate-800 border border-chanakya-border dark:border-slate-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-chanakya-slate hover:bg-chanakya-soft-grey"
                >
                  Done
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-chanakya-navy text-white hover:bg-chanakya-navy-light dark:bg-chanakya-gold dark:text-chanakya-navy shadow-xs flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Headline</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};
