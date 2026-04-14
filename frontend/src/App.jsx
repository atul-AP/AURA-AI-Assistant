import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import Particles from "react-tsparticles";
import { loadSlim } from "@tsparticles/slim";
import { motion, AnimatePresence } from "framer-motion";

const API_BASE = 'http://127.0.0.1:8000';
const WS_BASE  = 'ws://127.0.0.1:8000';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function newSessionId() { return crypto.randomUUID(); }

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso), now = new Date(), diff = (now - d) / 1000;
  if (diff < 60)    return 'just now';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const IconHistory = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
    <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
  </svg>
);
const IconClose = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const IconTrash = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
    <polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" /><path d="M10 11v6M14 11v6M9 6V4h6v2" />
  </svg>
);
const IconPlus = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);
const IconSearch = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);
const IconMic = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
    <path d="M12 14a3 3 0 003-3V6a3 3 0 00-6 0v5a3 3 0 003 3zm5-3a5.002 5.002 0 01-9.9 1H5a7 7 0 0014 0h-2zM8 21h8v-2H8v2z" />
  </svg>
);
const IconSend = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px]">
    <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);
const IconSun = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8 text-amber-400">
    <circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.93 4.93l1.41 1.41"/><path d="M17.66 17.66l1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M4.93 19.07l1.41-1.41"/><path d="M17.66 6.34l1.41-1.41"/>
  </svg>
);
const IconTerminal = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
    <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
  </svg>
);
const IconGlobe = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
    <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
  </svg>
);


// ─── Theme Configurations ──────────────────────────────────────────────────────
const THEMES = {
  default: {
    bg: 'from-slate-950 via-[#07101f] to-[#020617]',
    primaryText: 'text-cyan-400',
    primaryBorder: 'border-cyan-500/20',
    primaryBgLight: 'bg-cyan-500/10',
    btnGradient: 'from-cyan-500 to-blue-600',
    btnShadowHover: 'hover:shadow-[0_4px_32px_rgba(56,189,248,0.55)]',
    particleColor: '#38bdf8'
  },
  hacking: {
    bg: 'from-[#02130c] via-[#011c12] to-[#000a06]',
    primaryText: 'text-emerald-400',
    primaryBorder: 'border-emerald-500/20',
    primaryBgLight: 'bg-emerald-500/10',
    btnGradient: 'from-emerald-500 to-teal-600',
    btnShadowHover: 'hover:shadow-[0_4px_32px_rgba(16,185,129,0.55)]',
    particleColor: '#10b981'
  },
  alert: {
    bg: 'from-[#1c080f] via-[#17040a] to-[#0a0003]',
    primaryText: 'text-rose-400',
    primaryBorder: 'border-rose-500/20',
    primaryBgLight: 'bg-rose-500/10',
    btnGradient: 'from-rose-500 to-pink-600',
    btnShadowHover: 'hover:shadow-[0_4px_32px_rgba(244,63,94,0.55)]',
    particleColor: '#f43f5e'
  }
};

// ─── Simulated Audio Visualizer (Replaces AuraOrb) ───────────────────────────
function VoiceVisualizer({ status, theme }) {
  const isProcessing = status === 'Processing...' || status === 'Running Task';
  const isRecording  = status === 'Microphone Live...';
  const isError      = status.includes('Error') || status.includes('Disconnected');
  const active       = isProcessing || isRecording;

  const coreGlow = isRecording
    ? 'shadow-[0_0_22px_rgba(244,63,94,0.7)] border-rose-500/50'
    : isError
    ? 'shadow-[0_0_18px_rgba(239,68,68,0.6)] border-red-500/50'
    : active
    ? `shadow-[0_0_22px_${theme.particleColor}80] ${theme.primaryBorder}`
    : 'shadow-[0_0_10px_rgba(255,255,255,0.1)] border-white/10';

  const barColor = isRecording ? 'bg-rose-400' : isError ? 'bg-red-400' : theme.primaryBgLight.replace('10', '90'); // rough hack to make solid

  return (
    <div className={`relative flex items-center justify-center w-11 h-11 rounded-full bg-black/40 border transition-all duration-500 ${coreGlow}`}>
      <div className="flex items-center gap-[2px] h-4">
        {[0, 1, 2, 3, 4].map(i => {
           let heights;
           if (active) {
               // If recording, tall random waves. If processing, medium calm waves.
               heights = isRecording 
                 ? ["20%", "95%", "40%", "100%", "30%"] 
                 : ["40%", "70%", "30%", "80%", "50%"];
               // Shuffle order based on index to look random
               heights = [...heights.slice(i), ...heights.slice(0, i)];
           } else {
               heights = ["15%", "15%", "15%"];
           }
           
           return (
            <motion.div
              key={i}
              animate={{ height: active ? heights : "15%" }}
              transition={{ repeat: Infinity, repeatType: "mirror", duration: isRecording ? 0.4 : 0.8, ease: "easeInOut", delay: i * 0.1 }}
              className={`w-[3px] rounded-full ${isRecording ? 'bg-rose-400' : active ? 'bg-white/80' : 'bg-white/30'}`}
              style={{ minHeight: "4px" }}
            />
          )
        })}
      </div>
    </div>
  );
}

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status, theme }) {
  const isActive    = status === 'Processing...' || status === 'Running Task';
  const isRecording = status === 'Microphone Live...';
  const isError     = status.includes('Error') || status.includes('Disconnected');

  const wrap = isRecording
    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
    : isError
    ? 'bg-red-500/10 border-red-500/30 text-red-400'
    : isActive
    ? `${theme.primaryBgLight} ${theme.primaryBorder} ${theme.primaryText}`
    : 'bg-white/[0.05] border-white/[0.09] text-slate-500';

  const dot = isRecording ? 'bg-rose-400 animate-pulse'
    : isError ? 'bg-red-400'
    : isActive ? 'bg-white animate-pulse'
    : 'bg-slate-600';

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors duration-300 ${wrap}`}>
      <div className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      <span>{status}</span>
    </div>
  );
}

// ─── Rich Chat Widgets ────────────────────────────────────────────────────────
const WeatherWidget = ({ content }) => {
  return (
    <div className="flex flex-col gap-2 p-3 bg-gradient-to-br from-amber-500/10 to-orange-600/5 
      border border-amber-500/20 rounded-xl mt-2 max-w-sm">
      <div className="flex items-center gap-3">
        <IconSun />
        <div className="text-sm font-medium text-amber-100">{content}</div>
      </div>
    </div>
  )
}

const TerminalWidget = ({ content }) => {
  return (
    <div className="flex flex-col rounded-xl overflow-hidden mt-2 border border-[#30363d] max-w-lg">
      <div className="bg-[#161b22] px-3 py-1.5 flex items-center gap-2 border-b border-[#30363d]">
        <IconTerminal />
        <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">System Execution</span>
      </div>
      <div className="bg-[#0d1117] p-3 text-emerald-400 font-mono text-xs overflow-x-auto whitespace-pre">
        {content}
      </div>
    </div>
  )
}

const WebWidget = ({ content }) => {
  return (
    <div className="p-4 bg-white/5 border border-white/10 rounded-xl mt-2 flex flex-col gap-2 backdrop-blur-md">
      <div className="flex items-center gap-2 text-cyan-300">
        <IconGlobe />
        <span className="text-xs font-bold uppercase tracking-wider">Web Search Analysis</span>
      </div>
      <div className="text-sm text-slate-200 leading-relaxed pl-1">
        {content}
      </div>
    </div>
  )
}

// ─── Message Bubble ───────────────────────────────────────────────────────────
function ChatBubble({ msg }) {
  const isUser = msg.role === 'user';
  
  // Custom parsing based on engine
  let renderedContent = <div className="whitespace-pre-wrap break-words">{msg.content}</div>;
  if (!isUser && msg.done) {
     if (msg.engine?.includes("weather")) {
        renderedContent = <WeatherWidget content={msg.content} />
     } else if (msg.engine?.includes("system") || msg.engine?.includes("filesystem")) {
        renderedContent = <TerminalWidget content={msg.content} />
     } else if (msg.engine?.includes("web") || msg.engine?.includes("search")) {
        renderedContent = <WebWidget content={msg.content} />
     }
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className={`flex w-full items-end gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
    >
      {/* Avatar */}
      <div className={`flex-shrink-0 w-7 h-7 rounded-xl flex items-center justify-center shadow-lg
        ${isUser
          ? 'bg-gradient-to-br from-indigo-400 to-blue-600'
          : 'bg-gradient-to-br from-sky-400 to-indigo-600 shadow-[0_0_12px_rgba(56,189,248,0.35)]'
        }`}>
        <div className="w-2 h-2 rounded-full bg-white/80" />
      </div>

      {/* Bubble */}
      <div className={`max-w-[74%] px-4 py-3 text-sm leading-relaxed
        ${isUser
          ? 'bg-gradient-to-br from-indigo-500 to-blue-700 text-white rounded-2xl rounded-br-md shadow-[0_6px_24px_rgba(99,102,241,0.35)]'
          : 'bg-white/[0.055] border border-white/[0.1] text-slate-200 rounded-2xl rounded-bl-md backdrop-blur-sm shadow-[0_4px_20px_rgba(0,0,0,0.3)]'
        }`}>

        {/* Engine tag */}
        {msg.engine && (
          <div className="inline-flex items-center gap-1 text-[9px] font-bold tracking-widest uppercase
            text-purple-400 bg-purple-500/10 border border-purple-500/20 px-2 py-0.5 rounded-full mb-2">
            <div className="w-1 h-1 rounded-full bg-purple-400" />
            {msg.engine}
          </div>
        )}

        {/* Content */}
        {renderedContent}
        
        {/* Streaming cursor */}
        {!isUser && !msg.done && msg.content !== '' && (
          <span className="inline-block w-0.5 h-[1em] bg-cyan-400 ml-0.5 align-middle animate-pulse" />
        )}
        {/* Thinking dots */}
        {!isUser && !msg.done && msg.content === '' && (
          <span className="inline-flex gap-1.5 items-center px-1 py-0.5 mt-1">
            {[0, 0.18, 0.36].map((d, i) => (
              <span key={i} className="w-1.5 h-1.5 rounded-full bg-cyan-400/70 animate-bounce"
                style={{ animationDelay: `${d}s` }} />
            ))}
          </span>
        )}

        {/* Task Planner Board */}
        {msg.tasks && msg.tasks.length > 0 && (
          <div className="mt-3 p-3 rounded-xl bg-black/25 border border-white/[0.07]">
            <div className="text-[9px] uppercase tracking-[2px] text-slate-500 font-semibold mb-2.5">
              Execution Plan
            </div>
            {msg.tasks.map((t, idx) => (
              <div key={idx} className="flex items-center gap-2 py-1 text-xs">
                <span className="text-amber-400 text-base leading-none">⚡</span>
                <span className="text-slate-300 font-medium">{t.task}</span>
                <span className="text-slate-600 text-[11px] truncate">
                  {t.app || t.query || t.topic || t.url || t.target || t.action || ''}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

// ─── History Sidebar ──────────────────────────────────────────────────────────
function HistorySidebar({
  open, onClose, sessions, searchQuery, setSearchQuery,
  onSessionClick, onDeleteSession, onDeleteAll, activeSessionId, theme
}) {
  const [deleteAllConfirm, setDeleteAllConfirm] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId]   = useState(null);

  const handleDeleteAll = () => {
    if (deleteAllConfirm) { onDeleteAll(); setDeleteAllConfirm(false); }
    else { setDeleteAllConfirm(true); setTimeout(() => setDeleteAllConfirm(false), 3000); }
  };

  const handleDeleteOne = (e, sid) => {
    e.stopPropagation();
    if (deleteConfirmId === sid) { onDeleteSession(sid); setDeleteConfirmId(null); }
    else { setDeleteConfirmId(sid); setTimeout(() => setDeleteConfirmId(null), 2500); }
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 transition-all duration-300 ${open ? 'bg-black/55 backdrop-blur-[3px] pointer-events-auto' : 'bg-transparent pointer-events-none'}`}
        onClick={onClose}
      />
      <aside className={`fixed top-0 left-0 h-full w-[290px] z-50 flex flex-col bg-[#060b18]/95 backdrop-blur-3xl border-r border-white/[0.07] shadow-[10px_0_60px_rgba(0,0,0,0.75)] transition-transform duration-300 ease-out ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* ── Sidebar Header ── */}
        <div className="flex items-center justify-between px-5 pt-6 pb-4 border-b border-white/[0.06] flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-xl ${theme.primaryBgLight} ${theme.primaryBorder} border flex items-center justify-center ${theme.primaryText}`}>
              <IconHistory />
            </div>
            <h2 className="text-sm font-semibold text-slate-200 tracking-wide">Chat History</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleDeleteAll}
              className={`flex items-center justify-center rounded-xl text-xs font-bold transition-all duration-200 ${deleteAllConfirm ? 'h-8 px-2.5 bg-red-500/20 border border-red-500/40 text-red-400 confirm-pulse' : 'w-8 h-8 bg-white/[0.04] border border-white/[0.07] text-slate-600 hover:bg-red-500/15 hover:border-red-500/30 hover:text-red-400'}`}
              title={deleteAllConfirm ? 'Click again to confirm' : 'Delete all chats'}
            >
              {deleteAllConfirm ? 'Sure?' : <IconTrash />}
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-xl bg-white/[0.04] border border-white/[0.07] text-slate-500 hover:bg-white/[0.09] hover:text-slate-200 transition-all duration-200"
            >
              <IconClose />
            </button>
          </div>
        </div>

        {/* ── Search ── */}
        <div className="px-4 py-3 flex-shrink-0">
          <div className="relative">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none"><IconSearch /></div>
            <input
              type="text"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={`w-full pl-9 pr-8 py-2.5 text-[13px] rounded-xl bg-white/[0.04] border border-white/[0.08] text-slate-300 placeholder:text-slate-700 outline-none focus:bg-white/[0.07] ${theme.primaryBorder} transition-all duration-200`}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-600 hover:text-slate-300 text-lg leading-none transition-colors duration-150"
              >×</button>
            )}
          </div>
        </div>

        {/* ── Session List ── */}
        <div className="flex-1 overflow-y-auto px-3 pb-4 scrollbar-custom space-y-0.5">
          {sessions.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-slate-700"><IconHistory /></div>
              <p className="text-slate-700 text-xs leading-relaxed">{searchQuery ? `No results for\n"${searchQuery}"` : 'No chats yet.\nStart a conversation!'}</p>
            </div>
          )}

          {sessions.map(s => (
            <div
              key={s.session_id}
              onClick={() => onSessionClick(s.session_id)}
              className={`group flex items-center gap-2 px-3 py-3 rounded-xl cursor-pointer border transition-all duration-200 ${s.session_id === activeSessionId ? `${theme.primaryBgLight} ${theme.primaryBorder}` : 'border-transparent hover:bg-white/[0.05] hover:border-white/[0.07]'}`}
            >
              <div className="flex-1 min-w-0">
                <p className={`text-[13px] font-medium truncate mb-0.5 ${s.session_id === activeSessionId ? theme.primaryText : 'text-slate-300'}`}>{s.title || 'Untitled Chat'}</p>
                <p className="text-[11px] text-slate-600 truncate">{s.preview || '...'}</p>
                <p className="text-[10px] text-slate-700 mt-1 font-medium">{formatDate(s.updated_at)}</p>
              </div>
              <button
                onClick={e => handleDeleteOne(e, s.session_id)}
                className={`flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-lg border transition-all duration-200 ${deleteConfirmId === s.session_id ? 'opacity-100 text-red-400 bg-red-500/20 border-red-500/35 confirm-pulse' : 'opacity-0 group-hover:opacity-100 text-slate-700 border-transparent hover:text-red-400 hover:bg-red-500/15 hover:border-red-500/25'}`}
                title={deleteConfirmId === s.session_id ? 'Click again to confirm' : 'Delete this chat'}
              >
                <IconTrash />
              </button>
            </div>
          ))}
        </div>
      </aside>
    </>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [messages, setMessages] = useState([
    { role: 'aura', content: "Hello! Main hoon AURA. Batao kya help chahiye?", engine: null, tasks: [], done: true }
  ]);
  const [inputVal, setInputVal]       = useState('');
  const [status, setStatus]           = useState('Connecting...');
  const [isRecording, setIsRecording] = useState(false);

  const [sidebarOpen, setSidebarOpen]   = useState(false);
  const [sessions, setSessions]         = useState([]);
  const [searchQuery, setSearchQuery]   = useState('');
  const [searchTimer, setSearchTimer]   = useState(null);
  const [activeSessionId, setActiveSessionId] = useState(() => newSessionId());

  // Determine active theme based on latest AURA message engine
  const activeMsgTheme = useMemo(() => {
     const lastAuraMsg = [...messages].reverse().find(m => m.role === 'aura');
     if (!lastAuraMsg) return THEMES.default;
     const eng = lastAuraMsg.engine || '';
     if (eng.includes('system') || eng.includes('filesystem') || eng.includes('calculator')) return THEMES.hacking;
     if (eng.includes('error')) return THEMES.alert;
     return THEMES.default;
  }, [messages]);

  const [currentTheme, setCurrentTheme] = useState(THEMES.default);
  useEffect(() => {
      // smooth transition of theme state
      setCurrentTheme(activeMsgTheme);
  }, [activeMsgTheme]);

  const chatRef      = useRef(null);
  const wsRef        = useRef(null);
  const reconnectRef = useRef(null);
  const sessionIdRef = useRef(activeSessionId);

  useEffect(() => { sessionIdRef.current = activeSessionId; }, [activeSessionId]);

  // Particles config
  const particlesInit = useCallback(async (engine) => {
    await loadSlim(engine);
  }, []);

  const particlesConfig = useMemo(() => ({
    fullScreen: { enable: false, zIndex: 0 },
    fpsLimit: 60,
    particles: {
      color: { value: currentTheme.particleColor },
      links: { color: currentTheme.particleColor, distance: 150, enable: true, opacity: 0.2, width: 1 },
      move: { enable: true, random: false, speed: 0.8, straight: false },
      number: { density: { enable: true, area: 800 }, value: 60 },
      opacity: { value: 0.3 },
      shape: { type: "circle" },
      size: { value: { min: 1, max: 3 } },
    },
    interactivity: {
      events: { onHover: { enable: true, mode: "grab" }, resize: true },
      modes: { grab: { distance: 140, links: { opacity: 0.8 } } }
    },
    detectRetina: true,
  }), [currentTheme]);

  // Auto-scroll
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, status]);

  // ── Fetch sessions ──
  const fetchSessions = useCallback(async (q = '') => {
    try {
      const url = q ? `${API_BASE}/api/history?q=${encodeURIComponent(q)}` : `${API_BASE}/api/history`;
      const res = await fetch(url);
      const data = await res.json();
      setSessions(data.sessions || []);
    } catch (err) { console.error('Failed to fetch history:', err); }
  }, []);

  useEffect(() => {
    if (searchTimer) clearTimeout(searchTimer);
    const t = setTimeout(() => fetchSessions(searchQuery), 300);
    setSearchTimer(t);
    return () => clearTimeout(t);
  }, [searchQuery, fetchSessions]);

  useEffect(() => { if (sidebarOpen) fetchSessions(searchQuery); }, [sidebarOpen]);

  // ── Voice Action (Callable via WS) ──
  const triggerListen = useCallback(async () => {
    if (isRecording) { setIsRecording(false); setStatus('Standby'); return; }
    setIsRecording(true);
    setStatus('Microphone Live...');
    try {
      const res  = await fetch(`${API_BASE}/api/listen`);
      const data = await res.json();
      setIsRecording(false);
      if (data.text && data.text.trim().length > 0) sendCommand(data.text);
      else setStatus('Standby');
    } catch (err) {
      console.error(err); setIsRecording(false); setStatus('Voice Error');
    }
  }, [isRecording]);

  // ── WebSocket ──
  const connectWebSocket = useCallback((sid) => {
    if (reconnectRef.current) { clearTimeout(reconnectRef.current); reconnectRef.current = null; }

    const ws = new WebSocket(`${WS_BASE}/ws/chat?session_id=${sid}`);

    ws.onopen = () => { console.log('WS connected | session:', sid); setStatus('Standby'); };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'session_id') {
          if (data.session_id !== sessionIdRef.current) {
            sessionIdRef.current = data.session_id;
            setActiveSessionId(data.session_id);
          }
        } else if (data.type === 'status') {
          setStatus(data.status);
        } else if (data.type === 'wake_word_triggered') {
          // Received broadcast from backend Vosk thread
          triggerListen();
        } else if (data.type === 'message_start') {
          setMessages(prev => [...prev, { role: 'aura', content: '', engine: null, tasks: [], done: false }]);
        } else if (data.type === 'message_end') {
          setMessages(prev => {
            const arr = [...prev];
            const li = arr.length - 1;
            if (li >= 0 && arr[li].role === 'aura') arr[li] = { ...arr[li], done: true };
            return arr;
          });
          fetchSessions(searchQuery);
        } else if (data.type === 'metadata') {
          setMessages(prev => {
            const arr = [...prev];
            const last = arr[arr.length - 1];
            if (last && last.role === 'aura') arr[arr.length - 1] = { ...last, tasks: data.tasks || [] };
            return arr;
          });
        } else if (data.type === 'chunk') {
          setMessages(prev => {
            const arr = [...prev];
            const li = arr.length - 1;
            if (li >= 0 && arr[li].role === 'aura') {
              arr[li] = { ...arr[li], content: arr[li].content + data.content, engine: data.engine || arr[li].engine };
            }
            return arr;
          });
        }
      } catch (err) { console.error('WS parse error', err); }
    };

    ws.onerror = () => setStatus('Connection Error');
    ws.onclose = () => {
      setStatus('Disconnected. Reconnecting...');
      reconnectRef.current = setTimeout(() => connectWebSocket(sessionIdRef.current), 3000);
    };
    wsRef.current = ws;
  }, [fetchSessions, searchQuery, triggerListen]);

  useEffect(() => {
    connectWebSocket(activeSessionId);
    return () => {
      if (wsRef.current) wsRef.current.close();
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
    };
  }, []);

  // ── Send command ──
  const sendCommand = useCallback((command) => {
    if (!command.trim()) return;
    setMessages(prev => [...prev, { role: 'user', content: command, done: true }]);
    setInputVal('');
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(command);
    } else {
      setMessages(prev => [...prev, { role: 'aura', content: 'Connection lost. Trying to reconnect...', done: true }]);
      connectWebSocket(sessionIdRef.current);
    }
  }, [connectWebSocket]);

  const handleKeyPress = (e) => { if (e.key === 'Enter') sendCommand(inputVal); };

  // ── New chat ──
  const startNewChat = useCallback(() => {
    const sid = newSessionId();
    setActiveSessionId(sid);
    sessionIdRef.current = sid;
    setMessages([{ role: 'aura', content: "Hello! Main hoon AURA. Batao kya help chahiye?", engine: null, tasks: [], done: true }]);
    if (wsRef.current) wsRef.current.close();
    connectWebSocket(sid);
    setSidebarOpen(false);
  }, [connectWebSocket]);

  // ── Open past session ──
  const openSession = useCallback(async (sid) => {
    try {
      const res = await fetch(`${API_BASE}/api/history/${sid}`);
      if (!res.ok) return;
      const session = await res.json();
      const restored = (session.messages || []).map(m => ({
        role: m.role === 'user' ? 'user' : 'aura', content: m.content, engine: null, tasks: [], done: true,
      }));
      setActiveSessionId(sid);
      sessionIdRef.current = sid;
      setMessages(restored.length > 0 ? restored : [
        { role: 'aura', content: 'Session loaded. Continue from here!', engine: null, tasks: [], done: true }
      ]);
      setSidebarOpen(false);
      if (wsRef.current) wsRef.current.close();
      connectWebSocket(sid);
    } catch (err) { console.error('Failed to open session:', err); }
  }, [connectWebSocket]);

  // ── Delete session ──
  const deleteSession = useCallback(async (sid) => {
    try {
      await fetch(`${API_BASE}/api/history/${sid}`, { method: 'DELETE' });
      setSessions(prev => prev.filter(s => s.session_id !== sid));
      if (sid === activeSessionId) startNewChat();
    } catch (err) { console.error('Failed to delete session:', err); }
  }, [activeSessionId, startNewChat]);

  const deleteAllSessions = useCallback(async () => {
    try {
      await fetch(`${API_BASE}/api/history`, { method: 'DELETE' });
      setSessions([]);
      startNewChat();
    } catch (err) { console.error('Failed to delete all sessions:', err); }
  }, [startNewChat]);


  const isProcessing = status === 'Processing...' || status === 'Running Task';

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className={`w-screen h-screen bg-gradient-to-br ${currentTheme.bg} flex items-center justify-center relative overflow-hidden transition-colors duration-1000`}>

      {/* ── Background Particles ── */}
      <div className="absolute inset-0 pointer-events-auto">
         <Particles id="tsparticles" init={particlesInit} options={particlesConfig} className="w-full h-full opacity-60" />
      </div>

      {/* ── Ambient glows ── */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
        <div className={`absolute -top-1/3 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] ${currentTheme.primaryBgLight} rounded-full blur-3xl transition-colors duration-1000`} />
      </div>

      {/* ── History Sidebar ── */}
      <HistorySidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        sessions={sessions}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onSessionClick={openSession}
        onDeleteSession={deleteSession}
        onDeleteAll={deleteAllSessions}
        activeSessionId={activeSessionId}
        theme={currentTheme}
      />

      {/* ── Main Glass Panel ── */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="relative z-10 w-full max-w-4xl h-[92vh] mx-4 flex flex-col bg-white/[0.025] backdrop-blur-3xl border border-white/[0.07] rounded-[26px] shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_40px_120px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        {/* ── Header ── */}
        <header className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.06] bg-black/40 flex-shrink-0 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(v => !v)}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/[0.05] border border-white/[0.09] text-slate-500 hover:bg-white/10 hover:text-white transition-all duration-200"
              title="Chat History"
            >
              <IconHistory />
            </button>
            <div className="flex items-center gap-3">
              <VoiceVisualizer status={status} theme={currentTheme} />
              <div>
                <h1 className="text-base font-bold tracking-[4px] text-slate-100 uppercase leading-tight">AURA</h1>
                <p className="text-[9px] text-slate-400 tracking-[2.5px] uppercase">AI Assistant</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={startNewChat}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${currentTheme.primaryBgLight} border ${currentTheme.primaryBorder} ${currentTheme.primaryText} hover:brightness-125 active:scale-95 transition-all duration-200`}
            >
              <IconPlus /><span>New Chat</span>
            </button>
            <StatusBadge status={status} theme={currentTheme} />
          </div>
        </header>

        {/* ── Scan line accent ── */}
        <div className={`h-px bg-gradient-to-r from-transparent via-${currentTheme.primaryText.split('-')[1]}-500/30 to-transparent flex-shrink-0 transition-colors duration-1000`} />

        {/* ── Chat Window ── */}
        <div ref={chatRef} className="flex-1 overflow-y-auto px-5 py-6 space-y-5 scrollbar-custom scroll-smooth">
          <AnimatePresence>
             {messages.map((msg, i) => <ChatBubble key={i} msg={msg} />)}
          </AnimatePresence>
          {isProcessing && (
            <div className="flex items-center justify-center gap-2 py-1 animate-fade-in-up">
              <div className="h-px flex-1 bg-gradient-to-r from-transparent to-white/10" />
              <span className={`text-[10px] ${currentTheme.primaryText} opacity-60 tracking-widest uppercase font-medium px-2`}>Processing</span>
              <div className="h-px flex-1 bg-gradient-to-l from-transparent to-white/10" />
            </div>
          )}
        </div>

        {/* ── Input Bar ── */}
        <div className="flex items-center gap-2.5 px-5 py-4 bg-black/40 border-t border-white/[0.05] flex-shrink-0 backdrop-blur-md">
          <button
            onClick={triggerListen}
            className={`flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-2xl border transition-all duration-200 ${isRecording ? 'bg-rose-500/15 border-rose-500/45 text-rose-400 shadow-[0_0_22px_rgba(244,63,94,0.35)] animate-pulse' : 'bg-white/[0.05] border-white/[0.09] text-slate-500 hover:bg-rose-500/10 hover:border-rose-400/30 hover:text-rose-400'}`}
            title="Toggle Voice Engine"
          >
            <IconMic />
          </button>
          <input
            type="text"
            className="flex-1 px-4 py-[11px] rounded-2xl text-sm bg-white/[0.04] border border-white/[0.09] text-slate-100 placeholder:text-slate-600 outline-none focus:bg-white/[0.07] focus:border-white/20 transition-all duration-200"
            placeholder="Type a command or ask AURA..."
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            onKeyDown={handleKeyPress}
            autoFocus
          />
          <button
            onClick={() => sendCommand(inputVal)}
            className={`flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-2xl bg-gradient-to-br ${currentTheme.btnGradient} text-white shadow-lg ${currentTheme.btnShadowHover} hover:scale-105 active:scale-95 transition-all duration-200`}
            title="Send Command"
          >
            <IconSend />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
