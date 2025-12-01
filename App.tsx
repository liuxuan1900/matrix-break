import React, { useState, useEffect, useRef, useCallback } from 'react';
import CRTScreen from './components/CRTScreen';
import MarkdownRenderer from './components/MarkdownRenderer';
import TypewriterEffect from './components/TypewriterEffect';
import { createChatSession, sendMessageStream } from './services/geminiService';
import { ChatSession, Message } from './types';
import { Chat } from '@google/genai';

// SVG Icons as React Components for clean file structure
const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>
);

const PlusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
    <line x1="12" y1="5" x2="12" y2="19"></line>
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
);

const MenuIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
        <line x1="3" y1="12" x2="21" y2="12"></line>
        <line x1="3" y1="6" x2="21" y2="6"></line>
        <line x1="3" y1="18" x2="21" y2="18"></line>
    </svg>
);

const App: React.FC = () => {
  // State
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true); // Default open on desktop
  const [bootSequence, setBootSequence] = useState(true);

  // Refs
  const chatInstanceRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize
  useEffect(() => {
    // Fake boot sequence
    const timer = setTimeout(() => {
      setBootSequence(false);
      createNewSession();
    }, 2500);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessions, currentSessionId, isStreaming]);

  // Focus input on session change
  useEffect(() => {
    if (!bootSequence && !isStreaming) {
      inputRef.current?.focus();
    }
  }, [currentSessionId, bootSequence, isStreaming]);

  // Responsive sidebar
  useEffect(() => {
    const handleResize = () => {
        if (window.innerWidth < 768) {
            setIsSidebarOpen(false);
        } else {
            setIsSidebarOpen(true);
        }
    };
    window.addEventListener('resize', handleResize);
    handleResize(); // Initial check
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const createNewSession = useCallback(() => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: `SESSION-${Math.floor(Math.random() * 9000) + 1000}`,
      messages: [{
        id: 'init',
        role: 'model',
        content: 'SYSTEM READY. AWAITING INPUT...',
        timestamp: Date.now()
      }],
      createdAt: Date.now(),
    };
    
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    chatInstanceRef.current = createChatSession([], 'gemini-2.5-flash');
    if (window.innerWidth < 768) setIsSidebarOpen(false);
  }, []);

  const switchSession = (sessionId: string) => {
    setCurrentSessionId(sessionId);
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      // Re-initialize Gemini chat with history
      // Filter out the initial 'SYSTEM READY' message for the API context if desired, or keep it.
      // Usually better to pass actual conversation turns.
      const apiHistory = session.messages.filter(m => m.id !== 'init');
      chatInstanceRef.current = createChatSession(apiHistory, 'gemini-2.5-flash');
    }
    if (window.innerWidth < 768) setIsSidebarOpen(false);
  };

  const deleteSession = (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    setSessions(prev => {
        const newSessions = prev.filter(s => s.id !== sessionId);
        // If we deleted the current session, switch to another or create new
        if (sessionId === currentSessionId) {
            if (newSessions.length > 0) {
                switchSession(newSessions[0].id); // This call is safe but won't update state immediately inside the setter
                // We'll handle the actual ID switch in an effect or force it here via a timeout/logic,
                // simpler is to just let the effect sync or set it here:
                setCurrentSessionId(newSessions[0].id);
            } else {
               setTimeout(createNewSession, 0);
            }
        }
        return newSessions;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !currentSessionId || isStreaming) return;

    const userMsgText = input;
    setInput('');

    // Add User Message
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: userMsgText,
      timestamp: Date.now(),
    };

    setSessions(prev => prev.map(s => 
      s.id === currentSessionId 
        ? { ...s, messages: [...s.messages, userMsg] } 
        : s
    ));

    setIsStreaming(true);

    // Prepare placeholder for model response
    const modelMsgId = (Date.now() + 1).toString();
    const modelMsg: Message = {
      id: modelMsgId,
      role: 'model',
      content: '', // Start empty
      timestamp: Date.now(),
    };

    setSessions(prev => prev.map(s => 
      s.id === currentSessionId 
        ? { ...s, messages: [...s.messages, modelMsg] } 
        : s
    ));

    try {
      if (!chatInstanceRef.current) {
        chatInstanceRef.current = createChatSession();
      }

      await sendMessageStream(chatInstanceRef.current, userMsgText, (chunk) => {
        setSessions(prev => prev.map(s => {
          if (s.id === currentSessionId) {
            const msgs = [...s.messages];
            const lastMsgIndex = msgs.findIndex(m => m.id === modelMsgId);
            if (lastMsgIndex !== -1) {
              msgs[lastMsgIndex] = {
                ...msgs[lastMsgIndex],
                content: msgs[lastMsgIndex].content + chunk
              };
            }
            return { ...s, messages: msgs };
          }
          return s;
        }));
      });

      // Update title if it's the first real exchange (simple heuristic)
      setSessions(prev => {
          const s = prev.find(session => session.id === currentSessionId);
          if (s && s.messages.length <= 3) {
             // Generate a short title or just use first few words
             const newTitle = userMsgText.slice(0, 15).toUpperCase() + (userMsgText.length > 15 ? '...' : '');
             return prev.map(session => session.id === currentSessionId ? { ...session, title: newTitle } : session);
          }
          return prev;
      });

    } catch (error) {
      console.error(error);
      setSessions(prev => prev.map(s => {
        if (s.id === currentSessionId) {
          const msgs = [...s.messages];
          const lastMsgIndex = msgs.findIndex(m => m.id === modelMsgId);
          if (lastMsgIndex !== -1) {
             msgs[lastMsgIndex] = {
                 ...msgs[lastMsgIndex],
                 content: msgs[lastMsgIndex].content + "\n\n[SYSTEM ERROR: CONNECTION INTERRUPTED]"
             };
          }
          return { ...s, messages: msgs };
        }
        return s;
      }));
    } finally {
      setIsStreaming(false);
    }
  };

  const currentSession = sessions.find(s => s.id === currentSessionId);

  // Boot Screen
  if (bootSequence) {
    return (
      <CRTScreen>
        <div className="h-full w-full flex flex-col justify-start items-start p-8 text-xl leading-relaxed">
          <TypewriterEffect text="BIOS DATE 01/01/1985 14:22:56 VER 1.02" speed={20} />
          <br />
          <TypewriterEffect text="CPU: NEC V20, SPEED: 8 MHz" speed={10} />
          <br />
          <TypewriterEffect text="640K RAM SYSTEM... OK" speed={10} />
          <br />
          <br />
          <TypewriterEffect text="INITIALIZING AI CORE..." speed={50} />
          <br />
          <TypewriterEffect text="LOADING NEURAL LINK..." speed={50} />
          <br />
          <TypewriterEffect text="ESTABLISHING SATELLITE UPLINK..." speed={30} />
        </div>
      </CRTScreen>
    );
  }

  return (
    <CRTScreen>
      <div className="flex h-full w-full flex-col md:flex-row">
        
        {/* Mobile Header */}
        <div className="md:hidden h-12 border-b-2 border-[#33ff33] flex items-center justify-between px-4 shrink-0 bg-[#051005]">
             <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="hover:bg-[#33ff33] hover:text-black p-1 border border-transparent hover:border-[#33ff33]">
                <MenuIcon />
             </button>
             <span className="font-bold tracking-widest text-glow">RETRO-TERM</span>
             <button onClick={createNewSession} className="hover:bg-[#33ff33] hover:text-black p-1 border border-transparent hover:border-[#33ff33]">
                <PlusIcon />
             </button>
        </div>

        {/* Sidebar */}
        <div className={`${isSidebarOpen ? 'flex' : 'hidden'} md:flex flex-col w-full md:w-64 border-r-2 border-[#33ff33] bg-[#000]/50 absolute md:relative z-40 h-[calc(100%-3rem)] md:h-full top-12 md:top-0`}>
          <div className="p-4 border-b-2 border-[#33ff33] hidden md:flex items-center justify-between bg-[#33ff33]/10">
            <h1 className="text-xl font-bold tracking-widest text-glow">RETRO-TERM</h1>
          </div>
          
          <div className="p-4">
             <button 
                onClick={createNewSession}
                className="w-full border-2 border-[#33ff33] py-2 px-4 hover:bg-[#33ff33] hover:text-black transition-colors flex items-center justify-center gap-2 font-bold mb-4 uppercase text-sm shadow-[0_0_10px_rgba(51,255,51,0.2)]"
             >
                <PlusIcon /> New Session
             </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <h3 className="text-xs uppercase opacity-70 mb-2 border-b border-[#33ff33]/50 pb-1">Memory Banks</h3>
            {sessions.map(session => (
              <div 
                key={session.id}
                onClick={() => switchSession(session.id)}
                className={`group flex items-center justify-between p-2 mb-2 cursor-pointer border border-transparent hover:border-[#33ff33] transition-all ${currentSessionId === session.id ? 'bg-[#33ff33] text-black font-bold' : 'text-[#33ff33] hover:bg-[#33ff33]/10'}`}
              >
                <div className="truncate text-sm w-32 uppercase">
                   {session.title}
                </div>
                <button 
                  onClick={(e) => deleteSession(e, session.id)}
                  className={`opacity-0 group-hover:opacity-100 p-1 hover:bg-red-600 hover:text-white transition-opacity ${currentSessionId === session.id ? 'text-black hover:text-white' : ''}`}
                  title="Erase Memory"
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
          </div>
          
          <div className="p-2 text-[10px] text-center opacity-50 border-t border-[#33ff33]/30 uppercase">
             SYS.MEM: {sessions.length} / 64KB <br/>
             Gemini-2.5-Flash ONLINE
          </div>
        </div>

        {/* Main Terminal Area */}
        <div className="flex-1 flex flex-col h-[calc(100%-3rem)] md:h-full relative">
          
          {/* Chat History */}
          <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 scrollbar-retro">
            {currentSession ? (
              currentSession.messages.map((msg, idx) => (
                <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className="flex items-center gap-2 mb-1 opacity-70 text-xs uppercase tracking-wider">
                     {msg.role === 'user' ? (
                       <>
                         <span>USER</span>
                         <span>[{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}]</span>
                       </>
                     ) : (
                       <>
                         <span>AI-CORE</span>
                         <span>[{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}]</span>
                       </>
                     )}
                  </div>
                  <div className={`max-w-[90%] md:max-w-[80%] break-words ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                    {msg.role === 'user' ? (
                      <div className="text-[#33ff33] whitespace-pre-wrap font-bold bg-[#33ff33]/10 border-r-4 border-[#33ff33] pr-4 py-2 pl-2 inline-block">
                        {'> '}{msg.content}
                      </div>
                    ) : (
                      <MarkdownRenderer content={msg.content} isUser={false} />
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex items-center justify-center opacity-50 uppercase tracking-widest animate-pulse">
                Select a memory bank...
              </div>
            )}
            
            {/* Blinking block for active streaming */}
            {isStreaming && (
               <div className="animate-pulse text-[#33ff33] mt-2">▋ PROCESSING...</div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 border-t-2 border-[#33ff33] bg-[#000]">
            <form onSubmit={handleSubmit} className="flex gap-2 items-center">
              <span className="text-[#33ff33] font-bold text-xl select-none">{'>'}</span>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isStreaming ? "PROCESSING DATA..." : "ENTER COMMAND..."}
                disabled={isStreaming || !currentSessionId}
                className="flex-1 bg-transparent border-none outline-none text-[#33ff33] font-['VT323'] text-xl placeholder-[#33ff33]/30 uppercase"
                autoComplete="off"
                autoFocus
              />
              <button 
                type="submit" 
                disabled={isStreaming || !input.trim()}
                className="px-4 py-2 bg-[#33ff33] text-black font-bold uppercase hover:bg-[#28cc28] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </CRTScreen>
  );
};

export default App;