import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import AgentTools from './components/AgentTools';
import MemorySystem from './components/MemorySystem';
import VoiceAssistant from './components/VoiceAssistant';
import SettingsModal from './components/SettingsModal';
import { ChatThread, Message, UserProfile, MemoryItem } from './types';
import { 
  Sparkles, 
  Settings, 
  Menu, 
  Database,
  Brain, 
  Mic, 
  Cpu, 
  Flame,
  LayoutGrid
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { collection, doc, setDoc, onSnapshot, deleteDoc, getDocs, writeBatch } from 'firebase/firestore';

const MODELS_LIST = [
  { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash', provider: 'gemini' as const },
  { id: 'openai/gpt-4o-mini', name: 'GPT 4o Mini', provider: 'openrouter' as const },
  { id: 'deepseek/deepseek-chat', name: 'DeepSeek V3', provider: 'openrouter' as const },
  { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'openrouter' as const },
  { id: 'meta-llama/llama-3.1-405b-instruct', name: 'Llama 3.1 405B', provider: 'openrouter' as const }
];

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const speechSessionIdRef = useRef<number>(0);

  // --- Persistent Storage State ---
  const [threads, setThreads] = useState<ChatThread[]>(() => {
    const cached = localStorage.getItem('ar_ai_threads_v1');
    return cached ? JSON.parse(cached) : [];
  });

  const [activeThreadId, setActiveThreadId] = useState<string | null>(() => {
    const cached = localStorage.getItem('ar_ai_active_thread_v1');
    return cached || null;
  });

  const [user, setUser] = useState<UserProfile | null>(() => {
    const cached = localStorage.getItem('ar_ai_user_v1');
    if (cached) return JSON.parse(cached);
    
    // Default fallback Guest Profile
    return {
      id: 'guest_user',
      name: 'Guest User',
      email: 'guest@ar-ai.local',
      avatar: '🌟',
      preferences: {
        systemInstruction: "You are AR-AI. Respond as briefly as possible with minimal words.",
        temperature: 0.7,
        useVoiceSynthesis: true,
        voiceName: "High-Velocity Client Preset"
      }
    };
  });

  const [memories, setMemories] = useState<MemoryItem[]>(() => {
    const cached = localStorage.getItem('ar_ai_memories_v1');
    return cached ? JSON.parse(cached) : [
      { id: '1', key: 'Language preference', value: 'Hindi mixed with English words', createdAt: new Date().toISOString() },
      { id: '2', key: 'Coding standard', value: 'Clean, explicit comments and TypeScript standard schema', createdAt: new Date().toISOString() }
    ];
  });

  const [openRouterKey, setOpenRouterKey] = useState<string>(() => {
    return localStorage.getItem('ar_ai_openrouter_key') || '';
  });

  // --- UI/Visual States ---
  const [activeModel, setActiveModel] = useState('gemini-3.5-flash');
  const [activeProvider, setActiveProvider] = useState<'gemini' | 'openrouter'>('gemini');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [currentAudio, setCurrentAudio] = useState<HTMLAudioElement | null>(null);

  // Sync auth state & real-time Firestore triggers
  useEffect(() => {
    let unsubUser: (() => void) | null = null;
    let unsubThreads: (() => void) | null = null;
    let unsubMemories: (() => void) | null = null;

    const cleanupFirestoreListeners = () => {
      if (unsubUser) {
        unsubUser();
        unsubUser = null;
      }
      if (unsubThreads) {
        unsubThreads();
        unsubThreads = null;
      }
      if (unsubMemories) {
        unsubMemories();
        unsubMemories = null;
      }
    };

    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      // Clean up past listeners before setting up new ones or when user logs out
      cleanupFirestoreListeners();

      setFirebaseUser(fbUser);
      if (fbUser) {
        // User logged in. Retrieve profile, threads and memories from database.
        const userRef = doc(db, 'users', fbUser.uid);
        
        // Listen to user preferences settings document
        unsubUser = onSnapshot(userRef, async (snapshot) => {
          if (snapshot.exists()) {
            setUser(snapshot.data() as UserProfile);
          } else {
            // Register parent User profile first to respect database schema gates safely
            const defaultProfile: UserProfile = {
              id: fbUser.uid,
              name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Unknown User',
              email: fbUser.email || '',
              avatar: '🌟',
              preferences: {
                systemInstruction: "You are AR-AI. Respond as briefly as possible with minimal words.",
                temperature: 0.7,
                useVoiceSynthesis: true,
                voiceName: "High-Velocity Client Preset"
              }
            };
            try {
              await setDoc(userRef, defaultProfile);
              setUser(defaultProfile);
            } catch (err) {
              handleFirestoreError(err, OperationType.CREATE, `users/${fbUser.uid}`);
            }
          }
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
        });

        // Listen to threads subcollection
        const threadsRef = collection(db, 'users', fbUser.uid, 'threads');
        unsubThreads = onSnapshot(threadsRef, (snapshot) => {
          const list: ChatThread[] = [];
          snapshot.forEach((doc) => {
            list.push(doc.data() as ChatThread);
          });
          list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setThreads(list);
          
          if (list.length > 0) {
            setActiveThreadId(prev => {
              if (prev && list.some(item => item.id === prev)) return prev;
              return list[0].id;
            });
          } else {
            setActiveThreadId(null);
          }
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}/threads`);
        });

        // Listen to memories subcollection
        const memoriesRef = collection(db, 'users', fbUser.uid, 'memories');
        unsubMemories = onSnapshot(memoriesRef, (snapshot) => {
          const list: MemoryItem[] = [];
          snapshot.forEach((doc) => {
            list.push(doc.data() as MemoryItem);
          });
          setMemories(list);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}/memories`);
        });
      } else {
        // Guest mode support - retrieve from local caches
        setUser(prev => {
          const cached = localStorage.getItem('ar_ai_user_v1');
          if (cached) return JSON.parse(cached);
          return {
            id: 'guest_user',
            name: 'Guest User',
            email: 'guest@ar-ai.local',
            avatar: '🌟',
            preferences: {
              systemInstruction: "You are AR-AI. Respond as briefly as possible with minimal words.",
              temperature: 0.7,
              useVoiceSynthesis: true,
              voiceName: "High-Velocity Client Preset"
            }
          };
        });

        const cachedThreads = localStorage.getItem('ar_ai_threads_v1');
        if (cachedThreads) {
          setThreads(JSON.parse(cachedThreads));
          const cachedActive = localStorage.getItem('ar_ai_active_thread_v1');
          setActiveThreadId(cachedActive || null);
        } else {
          setThreads([]);
          setActiveThreadId(null);
        }

        const cachedMemories = localStorage.getItem('ar_ai_memories_v1');
        if (cachedMemories) {
          setMemories(JSON.parse(cachedMemories));
        } else {
          setMemories([
            { id: '1', key: 'Language preference', value: 'Hindi mixed with English words', createdAt: new Date().toISOString() },
            { id: '2', key: 'Coding standard', value: 'Clean, explicit comments and TypeScript standard schema', createdAt: new Date().toISOString() }
          ]);
        }
      }
    });

    return () => {
      unsubscribe();
      cleanupFirestoreListeners();
    };
  }, []);

  // Sync cache with local storage only during guest session to prevent overwriting cloud states
  useEffect(() => {
    if (!firebaseUser) {
      localStorage.setItem('ar_ai_threads_v1', JSON.stringify(threads));
    }
  }, [threads, firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) {
      if (activeThreadId) {
        localStorage.setItem('ar_ai_active_thread_v1', activeThreadId);
      } else {
        localStorage.removeItem('ar_ai_active_thread_v1');
      }
    }
  }, [activeThreadId, firebaseUser]);

  useEffect(() => {
    if (!firebaseUser && user) {
      localStorage.setItem('ar_ai_user_v1', JSON.stringify(user));
    }
  }, [user, firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) {
      localStorage.setItem('ar_ai_memories_v1', JSON.stringify(memories));
    }
  }, [memories, firebaseUser]);

  useEffect(() => {
    localStorage.setItem('ar_ai_openrouter_key', openRouterKey);
  }, [openRouterKey]);

  // Handle active thread selection
  const activeThread = threads.find(t => t.id === activeThreadId) || null;

  // Save or Update a single Thread in Firestore
  const saveThread = async (thread: ChatThread) => {
    if (firebaseUser) {
      const threadRef = doc(db, 'users', firebaseUser.uid, 'threads', thread.id);
      try {
        // Prevent setDoc crashes due to nested undefined values (e.g., attachment, audioUrl)
        const sanitizedThread = JSON.parse(JSON.stringify(thread));
        await setDoc(threadRef, sanitizedThread);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/threads/${thread.id}`);
      }
    }
  };

  // Delete a single Thread from Firestore
  const deleteThread = async (threadId: string) => {
    if (firebaseUser) {
      const threadRef = doc(db, 'users', firebaseUser.uid, 'threads', threadId);
      try {
        await deleteDoc(threadRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${firebaseUser.uid}/threads/${threadId}`);
      }
    }
  };

  // Save User preferences in Firestore
  const saveUserPreferences = async (updatedPreferences: any) => {
    if (firebaseUser && user) {
      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const sanitizedUser = JSON.parse(JSON.stringify({ ...user, preferences: updatedPreferences }));
        await setDoc(userRef, sanitizedUser);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
  };

  // Track & generate thread titles based on first message
  const handleSendMessage = async (text: string, attachment?: any, useGroundedSearch?: boolean) => {
    let currentThreadId = activeThreadId;
    let targetThread = activeThread;

    // Create a new thread on-the-fly if none selected or exists
    if (!currentThreadId || !targetThread) {
      const generatedId = Math.random().toString();
      const firstTitle = text.slice(0, 24) + (text.length > 24 ? "..." : "");
      
      const newThread: ChatThread = {
        id: generatedId,
        title: firstTitle,
        messages: [],
        createdAt: new Date().toISOString(),
        model: activeModel,
        provider: activeProvider
      };

      setThreads(prev => [newThread, ...prev]);
      setActiveThreadId(generatedId);
      currentThreadId = generatedId;
      targetThread = newThread;
      await saveThread(newThread);
    }

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMessage: Message = {
      id: Math.random().toString(),
      role: 'user',
      content: text,
      timestamp,
      attachment
    };

    // Append User Message to Thread state
    const updatedMessages = [...(targetThread?.messages || []), userMessage];
    const updatedThread: ChatThread = {
      ...targetThread!,
      messages: updatedMessages,
      title: targetThread!.title === 'Untitled Chat' ? text.slice(0, 24) : targetThread!.title
    };

    setThreads(prev => prev.map(t => t.id === currentThreadId ? updatedThread : t));
    await saveThread(updatedThread);

    setIsGenerating(true);

    try {
      // Build dynamic system instructions factoring in the registered memories
      const memoryContext = memories.map(m => `User Context -> ${m.key}: ${m.value}`).join('\n');
      const baseSystem = user?.preferences.systemInstruction || "You are AR-AI, a helpful assistant.";
      const fullSystemInstruction = `${baseSystem}\n\n[USER PERSONAL FACT REGISTER MEMORY (ALWAYS RESPECT)]\n${memoryContext}`;

      let endpoint = '/api/chat';
      let payload: any = {
        provider: activeProvider,
        model: activeModel,
        messages: updatedMessages,
        systemInstruction: fullSystemInstruction,
        temperature: user?.preferences.temperature ?? 0.7,
        attachment,
        openRouterKey
      };

      // If user specifically requested grounded search
      if (useGroundedSearch) {
        endpoint = '/api/websearch';
        payload = { query: text };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (response.ok) {
        const assistantText = useGroundedSearch 
          ? `${data.answer}\n\n🌐 Grounded Web References:\n` + (data.metadata || []).map((m: any) => `* [${m.title}](${m.url})`).join('\n')
          : data.reply;

        const assistantMessage: Message = {
          id: Math.random().toString(),
          role: 'assistant',
          content: assistantText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        const finalThread: ChatThread = {
          ...updatedThread,
          messages: [...updatedMessages, assistantMessage]
        };

        setThreads(prev => prev.map(t => t.id === currentThreadId ? finalThread : t));
        await saveThread(finalThread);

        // Auto trigger text to speech vocalizer if enabled
        if (user?.preferences.useVoiceSynthesis && !useGroundedSearch) {
          handleTextToSpeech(data.reply);
        }

      } else {
        const errMessage: Message = {
          id: Math.random().toString(),
          role: 'assistant',
          content: `⚠️ Orchestrator Error: ${data.error || "Failed to process message routing logic."}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        const finalThread: ChatThread = {
          ...updatedThread,
          messages: [...updatedMessages, errMessage]
        };
        setThreads(prev => prev.map(t => t.id === currentThreadId ? finalThread : t));
        await saveThread(finalThread);
      }
    } catch (e: any) {
      const errMessage: Message = {
        id: Math.random().toString(),
        role: 'assistant',
        content: `⚠️ Network Failure: ${e.message}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      const finalThread: ChatThread = {
        ...updatedThread,
        messages: [...updatedMessages, errMessage]
      };
      setThreads(prev => prev.map(t => t.id === currentThreadId ? finalThread : t));
      await saveThread(finalThread);
    } finally {
      setIsGenerating(false);
    }
  };

  // Speaks output text utilizing backend voice synthesizer or browser synthesis fallback
  const handleTextToSpeech = async (text: string) => {
    // Helper to clean and minimize text formatting, code blocks, or links before speech synthesis
    const cleanTextForTTS = (rawText: string) => {
      if (!rawText) return "";
      
      // 1. Remove markdown code blocks (e.g. ```typescript ... ```)
      let clean = rawText.replace(/```[\s\S]*?```/g, '');
      
      // 2. Remove inline code backticks (e.g. `const x = 5`)
      clean = clean.replace(/`([^`]+)`/g, '$1');
      
      // 3. Remove markdown image labels and link URLs (e.g. [title](url))
      clean = clean.replace(/!\[([^\]]*)\]\([^)]+\)/g, '');
      clean = clean.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
      
      // 4. Remove markup syntax stars, hashes, dashes
      clean = clean.replace(/[*#_\-~|>]/g, ' ');
      
      // 5. Remove long HTTP/S URLs
      clean = clean.replace(/https?:\/\/[^\s]+/g, '');
      
      // 6. Clean up multiple spaces, trim
      clean = clean.replace(/\s+/g, ' ').trim();
      
      return clean;
    };

    const splitIntoChunks = (rawText: string, maxLen = 160): string[] => {
      if (!rawText) return [];
      const sentences = rawText.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [rawText];
      const chunks: string[] = [];
      let currentChunk = "";

      for (const sentence of sentences) {
        const trimmed = sentence.trim();
        if (!trimmed) continue;

        if (currentChunk.length + trimmed.length + 1 > maxLen) {
          if (currentChunk) {
            chunks.push(currentChunk.trim());
          }
          if (trimmed.length > maxLen) {
            const words = trimmed.split(/\s+/);
            let subChunk = "";
            for (const word of words) {
              if (subChunk.length + word.length + 1 > maxLen) {
                chunks.push(subChunk.trim());
                subChunk = word;
              } else {
                subChunk = subChunk ? subChunk + " " + word : word;
              }
            }
            currentChunk = subChunk;
          } else {
            currentChunk = trimmed;
          }
        } else {
          currentChunk = currentChunk ? currentChunk + " " + trimmed : trimmed;
        }
      }

      if (currentChunk) {
        chunks.push(currentChunk.trim());
      }

      return chunks.filter(c => c.length > 0);
    };

    const speakChunksSequentially = (chunks: string[], config: any, selectedVoice: SpeechSynthesisVoice | null, sessionId: number) => {
      let index = 0;

      const speakNext = () => {
        if (sessionId !== speechSessionIdRef.current) {
          setIsSpeaking(false);
          return;
        }

        if (index >= chunks.length) {
          setIsSpeaking(false);
          return;
        }

        const chunkText = chunks[index];
        const utterance = new SpeechSynthesisUtterance(chunkText);
        
        utterance.rate = config.rate;
        utterance.pitch = config.pitch;
        if (config.lang) {
          utterance.lang = config.lang;
        }
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }

        utterance.onend = () => {
          index++;
          speakNext();
        };

        utterance.onerror = (e) => {
          console.warn("Chunk utterance speech error:", e);
          index++;
          speakNext();
        };

        // Keep a global reference to prevent garbage collection on long texts
        (window as any)._activeUtterance = utterance;

        window.speechSynthesis.speak(utterance);
      };

      speakNext();
    };

    const cleanPrompt = cleanTextForTTS(text);
    if (!cleanPrompt) {
      setIsSpeaking(false);
      return;
    }

    // Stop currently active audios
    if (currentAudio) {
      try {
        currentAudio.pause();
      } catch (e) {
        console.warn("Could not pause current audio:", e);
      }
      setCurrentAudio(null);
    }

    // Cancel active native speechSynthesis
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        console.warn("Could not cancel speech synthesis:", e);
      }
    }

    setIsSpeaking(true);

    const currentSessionId = ++speechSessionIdRef.current;
    const voicePref = user?.preferences.voiceName || 'Speedy Tech-Bot';
    const isLocalFallbackActive = sessionStorage.getItem('fast_audio_fallback_active') === 'true';

    const localVoicesList = [
      "Standard Synth",
      "Speedy Tech-Bot",
      "High-Velocity Client Preset",
      "Cosmic Deep Baritone",
      "British Elegant Lady",
      "Whispering Zen Coach",
      "Alpha Voice Commander",
      "Sparkling High-Pitch Sprite",
      "Urban Hip Beat",
      "Smooth Narrator",
      "Echoing Space Virtual"
    ];

    const isLocalVoice = localVoicesList.includes(voicePref);

    const LOCAL_VOICES_CONFIG: Record<string, { rate: number; pitch: number; lang?: string; genderPattern?: string; namePattern?: string }> = {
      "Standard Synth": { rate: 1.0, pitch: 1.0 },
      "Speedy Tech-Bot": { rate: 1.45, pitch: 1.15, namePattern: "google" },
      "High-Velocity Client Preset": { rate: 1.0, pitch: 1.35, namePattern: "google" },
      "Cosmic Deep Baritone": { rate: 0.85, pitch: 0.65, genderPattern: "male" },
      "British Elegant Lady": { rate: 0.95, pitch: 1.1, lang: "en-GB", genderPattern: "female" },
      "Whispering Zen Coach": { rate: 0.75, pitch: 0.95, namePattern: "google" },
      "Alpha Voice Commander": { rate: 1.25, pitch: 0.8, genderPattern: "male" },
      "Sparkling High-Pitch Sprite": { rate: 1.3, pitch: 1.5, genderPattern: "female" },
      "Urban Hip Beat": { rate: 1.12, pitch: 1.05 },
      "Smooth Narrator": { rate: 1.0, pitch: 1.0, lang: "en-US" },
      "Echoing Space Virtual": { rate: 1.05, pitch: 1.35, namePattern: "microsoft" }
    };

    // Fast Path: Browser built-in synthesizer (direct selection of local voice or active fallback)
    if (isLocalVoice || voicePref === 'Browser Synth' || isLocalFallbackActive) {
      try {
        const activeProfileName = isLocalVoice ? voicePref : "Standard Synth";
        const profile = LOCAL_VOICES_CONFIG[activeProfileName] || LOCAL_VOICES_CONFIG["Standard Synth"];

        const voices = window.speechSynthesis.getVoices();
        let selectedVoice: SpeechSynthesisVoice | null = null;

        if (profile.lang) {
          selectedVoice = voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(profile.lang!.toLowerCase())) || null;
        }
        
        if (!selectedVoice && profile.genderPattern) {
          const lowerPat = profile.genderPattern.toLowerCase();
          selectedVoice = voices.find(v => v.name.toLowerCase().includes(lowerPat) && v.lang.startsWith('en')) || null;
        }

        if (!selectedVoice && profile.namePattern) {
          const lowerPat = profile.namePattern.toLowerCase();
          selectedVoice = voices.find(v => v.name.toLowerCase().includes(lowerPat) && v.lang.startsWith('en')) || null;
        }

        if (!selectedVoice) {
          selectedVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) ||
                          voices.find(v => v.lang.startsWith('en')) ||
                          voices[0];
        }

        const chunks = splitIntoChunks(cleanPrompt);
        speakChunksSequentially(chunks, profile, selectedVoice, currentSessionId);
        return;
      } catch (err) {
        console.error("Local web speech synthesis failed:", err);
        setIsSpeaking(false);
        return;
      }
    }

    // Standard Path: Server Synthesized Audio via Gemini voice models
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanPrompt,
          voice: voicePref
        })
      });
      
      const data = await response.json();
      
      if (currentSessionId !== speechSessionIdRef.current) {
        // Stale session, ignore response
        return;
      }

      if (data.fallback) {
        console.log("Server requested client-side synthesis fallback:", data.error || data.reason);
        sessionStorage.setItem('fast_audio_fallback_active', 'true');
        fallbackToBrowserSpeech(cleanPrompt, voicePref, currentSessionId);
        return;
      }

      if (data.audio) {
        const mimeType = data.mimeType || "audio/wav";
        const audioBytes = `data:${mimeType};base64,${data.audio}`;
        const audio = new Audio(audioBytes);
        audio.onended = () => {
          setIsSpeaking(false);
          setCurrentAudio(null);
        };
        audio.onerror = (e) => {
          console.error("Audio playback error:", e);
          sessionStorage.setItem('fast_audio_fallback_active', 'true');
          fallbackToBrowserSpeech(cleanPrompt, voicePref, currentSessionId);
        };
        audio.play().catch((err) => {
          console.error("Failed to start audio playback:", err);
          sessionStorage.setItem('fast_audio_fallback_active', 'true');
          fallbackToBrowserSpeech(cleanPrompt, voicePref, currentSessionId);
        });
        setCurrentAudio(audio);
      } else {
        console.warn("No audio bytes received from backend, falling back to browser speech synth...");
        sessionStorage.setItem('fast_audio_fallback_active', 'true');
        fallbackToBrowserSpeech(cleanPrompt, voicePref, currentSessionId);
      }
    } catch (err) {
      console.warn("Gemini TTS network call failed - falling back to browser speech synth...", err);
      sessionStorage.setItem('fast_audio_fallback_active', 'true');
      fallbackToBrowserSpeech(cleanPrompt, voicePref, currentSessionId);
    }
  };

  // Safe client-side fallback utility
  const fallbackToBrowserSpeech = (cleanText: string, specificVoice?: string, sessionId?: number) => {
    if (!window.speechSynthesis) {
      setIsSpeaking(false);
      return;
    }
    try {
      const activeSessionId = sessionId !== undefined ? sessionId : ++speechSessionIdRef.current;

      const LOCAL_VOICES_CONFIG: Record<string, { rate: number; pitch: number; lang?: string; genderPattern?: string; namePattern?: string }> = {
        "Standard Synth": { rate: 1.0, pitch: 1.0 },
        "Speedy Tech-Bot": { rate: 1.45, pitch: 1.15, namePattern: "google" },
        "High-Velocity Client Preset": { rate: 1.0, pitch: 1.35, namePattern: "google" },
        "Cosmic Deep Baritone": { rate: 0.85, pitch: 0.65, genderPattern: "male" },
        "British Elegant Lady": { rate: 0.95, pitch: 1.1, lang: "en-GB", genderPattern: "female" },
        "Whispering Zen Coach": { rate: 0.75, pitch: 0.95, namePattern: "google" },
        "Alpha Voice Commander": { rate: 1.25, pitch: 0.8, genderPattern: "male" },
        "Sparkling High-Pitch Sprite": { rate: 1.3, pitch: 1.5, genderPattern: "female" },
        "Urban Hip Beat": { rate: 1.12, pitch: 1.05 },
        "Smooth Narrator": { rate: 1.0, pitch: 1.0, lang: "en-US" },
        "Echoing Space Virtual": { rate: 1.05, pitch: 1.35, namePattern: "microsoft" }
      };

      const selectedName = specificVoice || "Standard Synth";
      const config = LOCAL_VOICES_CONFIG[selectedName] || LOCAL_VOICES_CONFIG["Standard Synth"];

      const voices = window.speechSynthesis.getVoices();
      let pickedVoice: SpeechSynthesisVoice | null = null;

      if (config.lang) {
        pickedVoice = voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(config.lang!.toLowerCase())) || null;
      }
      
      if (!pickedVoice && config.genderPattern) {
        const lowerPat = config.genderPattern.toLowerCase();
        pickedVoice = voices.find(v => v.name.toLowerCase().includes(lowerPat) && v.lang.startsWith('en')) || null;
      }

      if (!pickedVoice && config.namePattern) {
        const lowerPat = config.namePattern.toLowerCase();
        pickedVoice = voices.find(v => v.name.toLowerCase().includes(lowerPat) && v.lang.startsWith('en')) || null;
      }

      if (!pickedVoice) {
        pickedVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Google')) ||
                      voices.find(v => v.lang.startsWith('en')) ||
                      voices[0];
      }

      // Re-use helper function to split text and play sequentially
      const splitIntoChunks = (rawText: string, maxLen = 160): string[] => {
        if (!rawText) return [];
        const sentences = rawText.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [rawText];
        const chunks: string[] = [];
        let currentChunk = "";

        for (const sentence of sentences) {
          const trimmed = sentence.trim();
          if (!trimmed) continue;

          if (currentChunk.length + trimmed.length + 1 > maxLen) {
            if (currentChunk) {
              chunks.push(currentChunk.trim());
            }
            if (trimmed.length > maxLen) {
              const words = trimmed.split(/\s+/);
              let subChunk = "";
              for (const word of words) {
                if (subChunk.length + word.length + 1 > maxLen) {
                  chunks.push(subChunk.trim());
                  subChunk = word;
                } else {
                  subChunk = subChunk ? subChunk + " " + word : word;
                }
              }
              currentChunk = subChunk;
            } else {
              currentChunk = trimmed;
            }
          } else {
            currentChunk = currentChunk ? currentChunk + " " + trimmed : trimmed;
          }
        }

        if (currentChunk) {
          chunks.push(currentChunk.trim());
        }

        return chunks.filter(c => c.length > 0);
      };

      const speakChunksSequentially = (chunks: string[], chunkConfig: any, chosenVoice: SpeechSynthesisVoice | null, targetSessionId: number) => {
        let index = 0;

        const speakNext = () => {
          if (targetSessionId !== speechSessionIdRef.current) {
            setIsSpeaking(false);
            return;
          }

          if (index >= chunks.length) {
            setIsSpeaking(false);
            return;
          }

          const chunkText = chunks[index];
          const utterance = new SpeechSynthesisUtterance(chunkText);
          
          utterance.rate = chunkConfig.rate;
          utterance.pitch = chunkConfig.pitch;
          if (chunkConfig.lang) {
            utterance.lang = chunkConfig.lang;
          }
          if (chosenVoice) {
            utterance.voice = chosenVoice;
          }

          utterance.onend = () => {
            index++;
            speakNext();
          };

          utterance.onerror = (e) => {
            console.warn("Chunk utterance speech error:", e);
            index++;
            speakNext();
          };

          (window as any)._activeUtterance = utterance;

          window.speechSynthesis.speak(utterance);
        };

        speakNext();
      };

      window.speechSynthesis.cancel();
      const chunks = splitIntoChunks(cleanText);
      speakChunksSequentially(chunks, config, pickedVoice, activeSessionId);
    } catch (err) {
      console.error("Browser speech fallback failed:", err);
      setIsSpeaking(false);
    }
  };

  // Manage thread actions
  const handleNewThread = async () => {
    const newId = Math.random().toString();
    const newThread: ChatThread = {
      id: newId,
      title: 'Untitled Chat',
      messages: [],
      createdAt: new Date().toISOString(),
      model: activeModel,
      provider: activeProvider
    };
    setThreads(prev => [newThread, ...prev]);
    setActiveThreadId(newId);
    await saveThread(newThread);
  };

  const handleDeleteThread = async (id: string) => {
    setThreads(prev => prev.filter(t => t.id !== id));
    if (activeThreadId === id) {
      setActiveThreadId(null);
    }
    await deleteThread(id);
  };

  const handleClearAll = async () => {
    setThreads([]);
    setActiveThreadId(null);
    if (firebaseUser) {
      try {
        const threadsRef = collection(db, 'users', firebaseUser.uid, 'threads');
        const snapshot = await getDocs(threadsRef);
        const batch = writeBatch(db);
        snapshot.forEach((doc) => {
          batch.delete(doc.ref);
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${firebaseUser.uid}/threads`);
      }
    }
  };

  // Manage memory actions
  const handleAddMemory = async (key: string, value: string) => {
    const newItem: MemoryItem = {
      id: Math.random().toString(),
      key,
      value,
      createdAt: new Date().toISOString()
    };
    setMemories(prev => [newItem, ...prev]);

    if (firebaseUser) {
      const memoryRef = doc(db, 'users', firebaseUser.uid, 'memories', newItem.id);
      try {
        await setDoc(memoryRef, newItem);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}/memories/${newItem.id}`);
      }
    }
  };

  const handleDeleteMemory = async (id: string) => {
    setMemories(prev => prev.filter(m => m.id !== id));

    if (firebaseUser) {
      const memoryRef = doc(db, 'users', firebaseUser.uid, 'memories', id);
      try {
        await deleteDoc(memoryRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `users/${firebaseUser.uid}/memories/${id}`);
      }
    }
  };

  // Manage configuration actions
  const handleUpdateSystemInstruction = async (systInst: string) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = {
        ...prev,
        preferences: {
          ...prev.preferences,
          systemInstruction: systInst
        }
      };
      saveUserPreferences(updated.preferences);
      return updated;
    });
  };

  const handleUpdateTemperature = async (temp: number) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = {
        ...prev,
        preferences: {
          ...prev.preferences,
          temperature: temp
        }
      };
      saveUserPreferences(updated.preferences);
      return updated;
    });
  };

  const handleUpdateVoiceSynthesis = async (speechOn: boolean, voiceName: string) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = {
        ...prev,
        preferences: {
          ...prev.preferences,
          useVoiceSynthesis: speechOn,
          voiceName
        }
      };
      saveUserPreferences(updated.preferences);
      return updated;
    });
  };

  // Appends computed/inserted text triggers directly to output/composer input state
  const handleInsertText = (text: string) => {
    const inputEl = document.getElementById('chat-input-text-area') as HTMLInputElement;
    if (inputEl) {
      inputEl.value = text;
      // Trigger synthethic change state event
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      if (nativeInputValueSetter) {
        nativeInputValueSetter.call(inputEl, text);
        const event = new Event('input', { bubbles: true });
        inputEl.dispatchEvent(event);
      }
      inputEl.focus();
    }
  };

  return (
    <div id="application-container" className="h-screen w-screen flex flex-col bg-slate-950 font-sans text-slate-100 overflow-hidden select-none">
      
      {/* Universal Top Nav */}
      <header className="px-6 py-3.5 bg-slate-900 border-b border-slate-800/80 flex items-center justify-between z-15 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-400 via-indigo-600 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-indigo-600/10">
            <Cpu className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-extrabold text-sm tracking-tight text-white uppercase">AR-AI OS</span>
              <span className="text-3xs font-mono bg-indigo-950 text-cyan-400 border border-indigo-800 px-1.5 py-0.5 rounded-md font-semibold tracking-widest uppercase">
                V1.2
              </span>
            </div>
            <p className="text-4xs font-mono text-slate-400 tracking-wider">SECURE SHADOW MODEL ORCHESTRATOR</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-1.5 bg-slate-950 border border-slate-850 px-3 py-1.5 rounded-xl text-3xs font-mono text-slate-400">
            <Database className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>SESSION SYNC STATUS: ENCRYPTED LOCAL</span>
          </div>

          <button
            id="btn-app-settings"
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 bg-slate-850 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white border border-slate-800 hover:border-slate-700 transition-all flex items-center gap-1 text-2xs"
            title="Open Configurations"
          >
            <Settings className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline font-mono text-slate-300">Settings</span>
          </button>
        </div>
      </header>

      {/* Main Panel Content Workspace */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Drawer sidebar */}
        <Sidebar
          threads={threads}
          activeThreadId={activeThreadId}
          user={user}
          onSelectThread={setActiveThreadId}
          onNewThread={handleNewThread}
          onDeleteThread={handleDeleteThread}
          onUpdateUser={setUser}
          openSettings={() => setIsSettingsOpen(true)}
          onClearAll={handleClearAll}
        />

        {/* Core Interactive Chat */}
        <div className="flex-1 flex flex-col h-full bg-slate-950 border-r border-slate-900/60 shadow-inner overflow-hidden">
          <ChatArea
            thread={activeThread}
            user={user}
            onSendMessage={handleSendMessage}
            isGenerating={isGenerating}
            onSpeakText={handleTextToSpeech}
            isSpeaking={isSpeaking}
            modelsList={MODELS_LIST}
            selectedModel={activeModel}
            onSelectModel={(modelId, provider) => {
              setActiveModel(modelId);
              setActiveProvider(provider);
              if (activeThreadId) {
                setThreads(prev => prev.map(t => t.id === activeThreadId ? { ...t, model: modelId, provider } : t));
              }
            }}
          />
        </div>

        {/* Right Smart widgets drawer */}
        <div className="hidden lg:flex w-88 bg-slate-900 border-l border-slate-800 flex-col h-full overflow-y-auto p-4 space-y-4 shrink-0 transition-all">
          <div className="flex items-center gap-2 pb-1 border-b border-slate-800">
            <LayoutGrid className="w-4.5 h-4.5 text-cyan-400" />
            <h3 className="font-display font-bold text-xs text-slate-200 tracking-wider uppercase">Orchestration Tools</h3>
          </div>

          {/* Voice triggers module */}
          <VoiceAssistant
            onSpeechInput={(text) => handleSendMessage(text)}
            isGeneratingResponse={isGenerating}
            useVoiceSynthesis={user?.preferences.useVoiceSynthesis ?? false}
            voiceName={user?.preferences.voiceName ?? "Kore"}
          />

          {/* Persistent Facts register */}
          <MemorySystem
            memories={memories}
            onAddMemory={handleAddMemory}
            onDeleteMemory={handleDeleteMemory}
          />

          {/* Embedded mathematical and translator compilation codes */}
          <AgentTools onInsertText={handleInsertText} />

        </div>

      </div>

      {/* Embedded configurations dialog */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        user={user}
        onUpdateSystemInstruction={handleUpdateSystemInstruction}
        onUpdateTemperature={handleUpdateTemperature}
        onUpdateVoiceSynthesis={handleUpdateVoiceSynthesis}
        openRouterKey={openRouterKey}
        onUpdateOpenRouterKey={setOpenRouterKey}
      />

    </div>
  );
}
