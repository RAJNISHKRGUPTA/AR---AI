import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  Plus, 
  Trash2, 
  Settings, 
  LogIn, 
  User, 
  LogOut, 
  Key, 
  Cpu, 
  ChevronRight, 
  Heart,
  FileCode2,
  Database
} from 'lucide-react';
import { ChatThread, UserProfile } from '../types';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  signInWithPopup, 
  updateProfile 
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

interface SidebarProps {
  threads: ChatThread[];
  activeThreadId: string | null;
  user: UserProfile | null;
  onSelectThread: (id: string) => void;
  onNewThread: () => void;
  onDeleteThread: (id: string) => void;
  onUpdateUser: (user: UserProfile | null) => void;
  openSettings: () => void;
  onClearAll: () => void;
}

export default function Sidebar({
  threads,
  activeThreadId,
  user,
  onSelectThread,
  onNewThread,
  onDeleteThread,
  onUpdateUser,
  openSettings,
  onClearAll
}: SidebarProps) {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isIframe = typeof window !== 'undefined' && window.self !== window.top;

  const handleOpenInNewTab = () => {
    window.open(window.location.href, '_blank');
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    try {
      await signInWithPopup(auth, googleProvider);
      setShowAuthModal(false);
    } catch (err: any) {
      console.error("Google Sign-In error:", err);
      if (err.code === 'auth/popup-closed-by-user') {
        setErrorMsg('Sign-in cancelled: The login popup was closed before completion. If popups are failing on this frame or cookies are blocked, try the "Open in New Tab" link below.');
      } else if (err.code === 'auth/popup-blocked') {
        setErrorMsg('Popup blocked: Please allow popups for this site or click the "Open in New Tab to Sign In" option below.');
      } else if (err.code === 'auth/operation-not-allowed') {
        setErrorMsg('Google login is not enabled in Firebase Auth! Please enable Google under standard Sign-in providers inside the Firebase Console.');
      } else {
        setErrorMsg(err.message || 'Google Sign-In failed.');
      }
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || (authMode === 'signup' && !name)) {
      setErrorMsg('All fields are requested.');
      return;
    }

    setErrorMsg('');
    try {
      if (authMode === 'signup') {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        if (userCredential.user) {
          await updateProfile(userCredential.user, {
            displayName: name
          });
        }
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
      setShowAuthModal(false);
      setEmail('');
      setPassword('');
      setName('');
    } catch (err: any) {
      console.error(err);
      let friendlyMessage = err.message || 'Authentication failed.';
      if (err.code === 'auth/operation-not-allowed') {
        friendlyMessage = 'Email/password accounts are not enabled in your Firebase console. Please use Google Sign-In or enable Email/Password provider in the Firebase Auth console.';
      } else if (err.code === 'auth/email-already-in-use') {
        friendlyMessage = 'This email is already in use by another account.';
      } else if (err.code === 'auth/invalid-credential') {
        friendlyMessage = 'Invalid email or password.';
      } else if (err.code === 'auth/weak-password') {
        friendlyMessage = 'Password should be at least 6 characters.';
      }
      setErrorMsg(friendlyMessage);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      onUpdateUser(null);
    } catch (err: any) {
      console.error(err);
    }
  };

  return (
    <div id="sidebar-container" className="w-80 bg-slate-900 border-r border-slate-800 flex flex-col h-full text-slate-200">
      {/* Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-indigo-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/10">
            <Cpu className="w-5.5 h-5.5 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-tight tracking-tight text-white">AR-AI</h1>
            <p className="text-2xs font-mono text-cyan-400 font-semibold tracking-wider uppercase">ADVANCED ASSISTANT</p>
          </div>
        </div>
      </div>

      {/* New Chat Button */}
      <div className="p-4">
        <button
          id="btn-new-chat"
          onClick={onNewThread}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-98 transition-colors text-white font-medium text-sm shadow-md"
        >
          <Plus className="w-4 h-4 text-cyan-400" />
          New chat
        </button>
      </div>

      {/* Threads list */}
      <div className="flex-1 overflow-y-auto px-3 space-y-1.5" id="sidebar-threads-list">
        <div className="px-2 pb-1 text-2xs font-mono font-bold tracking-wider text-slate-500 uppercase">
          Conversations ({threads.length})
        </div>
        
        {threads.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500 font-sans italic">
            No active chats yet. Start a new one!
          </div>
        ) : (
          threads.map((thread) => {
            const isActive = thread.id === activeThreadId;
            return (
              <div
                key={thread.id}
                id={`thread-item-${thread.id}`}
                className={`group flex items-center justify-between rounded-xl p-3 cursor-pointer transition-all ${
                  isActive 
                    ? 'bg-gradient-to-r from-slate-800 to-slate-800/60 border border-slate-700/80 text-white' 
                    : 'hover:bg-slate-800/40 border border-transparent text-slate-300'
                }`}
                onClick={() => onSelectThread(thread.id)}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <MessageSquare className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                  <div className="truncate text-sm font-medium">
                    {thread.title || 'Untitled Chat'}
                  </div>
                </div>
                
                <button
                  id={`btn-delete-thread-${thread.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteThread(thread.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-700/60 rounded text-slate-400 hover:text-red-400 transition-all flex-shrink-0"
                  title="Delete Chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Account Profile & Configuration actions */}
      <div className="p-4 border-t border-slate-800 space-y-3 bg-slate-900/90">
        
        {/* Connection status mockup & database visual engine */}
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-850 border border-slate-800 text-3xs font-mono text-slate-400">
          <div className="flex items-center gap-1.5">
            <Database className={`w-3 h-3 ${user && user.id !== 'guest_user' ? 'text-emerald-400' : 'text-amber-400'} animate-pulse`} />
            <span>DB-PERSISTENCE: {user && user.id !== 'guest_user' ? 'FIRESTORE' : 'LOCAL'}</span>
          </div>
          <div className="flex items-center gap-1 text-slate-500">
            <span>{user && user.id !== 'guest_user' ? 'CLOUD SYNCED' : 'GUEST SESSION'}</span>
          </div>
        </div>

        {user && user.id !== 'guest_user' ? (
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0" id="user-profile-widget">
              <div className="w-9 h-9 rounded-full bg-indigo-600/30 border border-indigo-500/20 flex items-center justify-center text-lg shadow-inner">
                {user.avatar || '👤'}
              </div>
              <div className="truncate">
                <div className="text-xs font-semibold text-white truncate">{user.name}</div>
                <div className="text-3xs text-slate-400 truncate">{user.email}</div>
              </div>
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <button
                id="btn-sidebar-settings"
                onClick={openSettings}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
                title="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                id="btn-sidebar-logout"
                onClick={handleLogout}
                className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-red-400 transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700">
                <User className="w-4 h-4 text-slate-400" />
              </div>
              <span className="text-xs text-slate-400">Guest Session</span>
            </div>
            <button
              id="btn-auth-trigger"
              onClick={() => {
                setAuthMode('login');
                setShowAuthModal(true);
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:scale-95 transition-all text-white font-medium text-xs shadow-sm shadow-indigo-600/20"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
          </div>
        )}
      </div>

      {/* Authentication Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in" id="auth-modal">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 text-slate-200"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-display font-bold text-lg text-white">
                  {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
                </h3>
                <button
                  id="btn-close-auth-modal"
                  onClick={() => setShowAuthModal(false)}
                  className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded hover:bg-slate-800"
                >
                  ✕
                </button>
              </div>

              {errorMsg && (
                <div className="mb-4 text-xs font-medium text-red-400 bg-red-500/10 border border-red-500/30 p-2.5 rounded-lg">
                  {errorMsg}
                </div>
              )}

              {isIframe && (
                <div className="mb-4 text-2xs font-sans text-amber-400 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl space-y-2">
                  <div className="font-semibold flex items-center gap-1.5">
                    <span>⚠️ Preview environment detected</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Google Sign-In popups can be blocked or fail to sync because of third-party cookie policies inside preview frames.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenInNewTab}
                    className="w-full py-1.5 px-3 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-semibold rounded-lg text-2xs transition-colors border border-amber-500/20 active:scale-98"
                  >
                    Open in New Tab to Sign In
                  </button>
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authMode === 'signup' && (
                  <div>
                    <label className="block text-2xs font-mono text-slate-400 uppercase tracking-wider mb-1.5">Full Name</label>
                    <input
                      type="text"
                      className="w-full text-sm bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500 transition-colors"
                      placeholder="My Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-2xs font-mono text-slate-400 uppercase tracking-wider mb-1.5">Email Address</label>
                  <input
                    type="email"
                    className="w-full text-sm bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500 transition-colors"
                    placeholder="user@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-2xs font-mono text-slate-400 uppercase tracking-wider mb-1.5">Password</label>
                  <input
                    type="password"
                    className="w-full text-sm bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-cyan-500 transition-colors"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white font-medium text-sm transition-colors mt-2"
                >
                  {authMode === 'login' ? 'Sign In with Email' : 'Register Account'}
                </button>
              </form>

              <div className="flex items-center my-4">
                <div className="flex-1 border-t border-slate-800"></div>
                <span className="px-3 text-3xs text-slate-500 uppercase tracking-wider font-mono">or continue with</span>
                <div className="flex-1 border-t border-slate-800"></div>
              </div>

              <button
                type="button"
                id="btn-google-signin"
                onClick={handleGoogleSignIn}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-950 border border-slate-800 hover:bg-slate-850 rounded-xl text-white font-medium text-xs transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M12 5.04c1.61 0 3.05.55 4.19 1.63l3.14-3.14C17.43 1.8 14.93 1 12 1 7.37 1 3.4 3.63 1.34 7.47l3.69 2.86c.87-2.61 3.32-4.29 6.97-4.29z"/>
                  <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.51h6.43c-.28 1.47-1.11 2.71-2.36 3.55l3.65 2.83c2.13-1.97 3.77-4.86 3.77-8.53z"/>
                  <path fill="#FBBC05" d="M5.03 10.33c-.22-.67-.35-1.39-.35-2.12s.13-1.45.35-2.12L1.34 3.23C.48 4.95 0 6.88 0 8.91s.48 3.96 1.34 5.68l3.69-2.86z"/>
                  <path fill="#34A853" d="M12 23c3.24 0 5.95-1.07 7.93-2.92l-3.65-2.83c-1.01.68-2.31 1.09-4.28 1.09-3.65 0-6.1-1.68-6.97-4.29l-3.69 2.86C3.4 20.37 7.37 23 12 23z"/>
                </svg>
                Google Account
              </button>

              <div className="mt-4 text-center">
                <button
                  onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                  className="text-xs text-slate-400 hover:text-cyan-400 transition-colors"
                >
                  {authMode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
