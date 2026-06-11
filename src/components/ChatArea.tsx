import React, { useState, useRef } from 'react';
import { 
  Send, 
  Sparkles, 
  Paperclip, 
  Search, 
  Trash2, 
  Volume2, 
  Loader2, 
  HelpCircle, 
  FileText, 
  Globe, 
  ArrowUpRight, 
  Download,
  AlertTriangle
} from 'lucide-react';
import { ChatThread, Message, UserProfile } from '../types';

interface ChatAreaProps {
  thread: ChatThread | null;
  user: UserProfile | null;
  onSendMessage: (text: string, attachment?: any, useGroundedSearch?: boolean) => void;
  isGenerating: boolean;
  onSpeakText: (text: string) => void;
  isSpeaking: boolean;
  modelsList: Array<{ id: string; name: string; provider: 'gemini' | 'openrouter' }>;
  selectedModel: string;
  onSelectModel: (modelId: string, provider: 'gemini' | 'openrouter') => void;
}

export default function ChatArea({
  thread,
  user,
  onSendMessage,
  isGenerating,
  onSpeakText,
  isSpeaking,
  modelsList,
  selectedModel,
  onSelectModel
}: ChatAreaProps) {
  const [inputText, setInputText] = useState('');
  const [useGroundedWeb, setUseGroundedWeb] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [attachment, setAttachment] = useState<{
    name: string;
    type: string;
    dataUrl: string;
    size: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollBy({ top: 1000, behavior: 'smooth' });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() && !attachment) return;

    onSendMessage(inputText, attachment || undefined, useGroundedWeb);
    setInputText('');
    setAttachment(null);
    setUseGroundedWeb(false);
  };

  // Drag-and-Drop + Manual file upload handlers
  const processUploadedFile = (file: File) => {
    if (!file) return;

    const sizeFormatted = (file.size / 1024).toFixed(1) + " KB";
    const reader = new FileReader();

    if (file.type.startsWith('image/')) {
      reader.onload = () => {
        setAttachment({
          name: file.name,
          type: file.type,
          dataUrl: reader.result as string,
          size: sizeFormatted
        });
      };
      reader.readAsDataURL(file);
    } else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      // Create pdf simulated text attachment helper to aid context analysis
      reader.onload = () => {
        setAttachment({
          name: file.name,
          type: 'application/pdf',
          dataUrl: reader.result as string, // base64 pdf dataUrl
          size: sizeFormatted
        });
      };
      reader.readAsDataURL(file);
    } else {
      // Plain text or coding scripts
      reader.onload = () => {
        setAttachment({
          name: file.name,
          type: 'text/plain',
          dataUrl: reader.result as string,
          size: sizeFormatted
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processUploadedFile(e.target.files[0]);
    }
  };

  return (
    <div 
      className={`flex-1 flex flex-col h-full bg-slate-950 text-slate-100 transition-all ${
        dragActive ? 'border-2 border-dashed border-cyan-500 bg-cyan-900/5' : ''
      }`}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      id="chat-area-container"
    >
      
      {/* Dynamic Model selector & Top Bar */}
      <div className="px-6 py-4 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="bg-slate-800/60 h-8 px-2.5 rounded-xl border border-slate-700/60 flex items-center gap-2">
            <span className="text-2xs font-mono text-slate-500 uppercase font-bold">MODEL SELECTION</span>
            <select
              id="select-ai-model"
              value={selectedModel}
              onChange={(e) => {
                const item = modelsList.find(m => m.id === e.target.value);
                if (item) {
                  onSelectModel(item.id, item.provider);
                }
              }}
              className="text-xs font-semibold bg-transparent text-white focus:outline-none focus:ring-0 cursor-pointer p-0 pr-6 border-0"
            >
              {modelsList.map((m) => (
                <option key={m.id} value={m.id} className="bg-slate-900 text-slate-200">
                  {m.name} ({m.provider.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          <div className="hidden sm:flex items-center gap-1 bg-indigo-950/30 border border-indigo-900/40 px-2 py-1 rounded-lg text-4xs font-mono text-indigo-400">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span>SERVER ROUTING STATUS: OK</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            id="checkbox-grounded-web"
            onClick={() => setUseGroundedWeb(!useGroundedWeb)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-3xs font-mono transition-all border ${
              useGroundedWeb 
                ? 'bg-cyan-950 border-cyan-500/80 text-cyan-400 font-bold' 
                : 'bg-slate-800/60 border-slate-700/60 text-slate-400 hover:text-slate-200'
            }`}
            title="Ground queries with Google Search real-time indexing"
          >
            <Globe className={`w-3.5 h-3.5 ${useGroundedWeb ? 'animate-spin' : ''}`} />
            {useGroundedWeb ? 'SEARCH GROUNDING ON' : 'SEARCH GROUNDING OFF'}
          </button>
        </div>
      </div>

      {/* Messages layout */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6" id="messages-scroller">
        {!thread ? (
          /* Empty onboarding stage */
          <div className="h-full flex flex-col items-center justify-center max-w-lg mx-auto text-center space-y-6 animate-fade-in py-12">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-fuchsia-600 flex items-center justify-center shadow-2xl shadow-indigo-500/20">
              <Sparkles className="w-8 h-8 text-white animate-pulse" />
            </div>
            
            <div className="space-y-2">
              <h2 className="font-display font-bold text-2xl text-white tracking-tight leading-tight">
                Advanced Responsive Orchestrator
              </h2>
              <p className="text-sm text-slate-400 font-sans leading-relaxed">
                Connect multiple high-performing LLM brains across OpenRouter and Gemini. Ask about code architecture, generate documents, analyze images/PDFs, or interact using real-time vocalizations.
              </p>
            </div>

            {/* Simulated prompts catalog */}
            <div className="grid grid-cols-2 gap-3 w-full text-left pt-4">
              <button
                onClick={() => setInputText("How do I verify a signed JWT token in Express middleware? Please write code and add notes in Hindi.")}
                className="p-3 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl text-xs transition-all space-y-1 block text-slate-300"
              >
                <span className="font-bold text-slate-100 block">📚 Hindi Developer Helper</span>
                <span className="text-3xs text-slate-500 block truncate">How do I verify signed JWT tokens...</span>
              </button>
              <button
                onClick={() => setInputText("Translate 'Hello, hope you are doing amazing, let us write the future with code' to Hindi.")}
                className="p-3 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl text-xs transition-all space-y-1 block text-slate-300"
              >
                <span className="font-bold text-indigo-400 block">🌍 Live translation</span>
                <span className="text-3xs text-slate-500 block truncate">Translate a prompt to Hindi...</span>
              </button>
              <button
                onClick={() => setInputText("Please search Google real-time and list the latest features loaded in the newest iOS version.")}
                className="p-3 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl text-xs transition-all space-y-1 block text-slate-300"
              >
                <span className="font-bold text-cyan-400 block">🌐 Grounded Web Search</span>
                <span className="text-3xs text-slate-500 block truncate">Latest features loaded inside...</span>
              </button>
              <button
                onClick={() => setInputText("Compile a sample Express.js file router setup boilerplate incorporating robust validation.")}
                className="p-3 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl text-xs transition-all space-y-1 block text-slate-300"
              >
                <span className="font-bold text-fuchsia-400 block">🛠️ Code Generation</span>
                <span className="text-3xs text-slate-500 block truncate">Sample boilerplate router setup...</span>
              </button>
            </div>
          </div>
        ) : thread.messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-16 text-slate-500">
            <span className="text-xs font-mono">Chat thread "{thread.title}" initiated.</span>
            <span className="text-2xs font-sans">Send your first prompt below to activate response routing logic.</span>
          </div>
        ) : (
          /* Active chat thread messages */
          thread.messages.map((message) => {
            const isUser = message.role === 'user';
            return (
              <div
                key={message.id}
                className={`flex gap-4 ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}
                id={`message-bubble-${message.id}`}
              >
                {!isUser && (
                  <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/20 flex items-center justify-center text-xs flex-shrink-0 text-white font-bold">
                    AI
                  </div>
                )}

                <div className="space-y-1.5 max-w-[80%]">
                  {/* Speaker name and timestamp */}
                  <div className="flex items-center gap-2 px-1 text-3xs font-mono text-slate-500">
                    <span className="font-bold text-slate-400">
                      {isUser ? (user?.name || "Anonymous User") : "AR-AI ASSISTANT"}
                    </span>
                    <span>•</span>
                    <span>{message.timestamp}</span>
                  </div>

                  {/* Bubble content */}
                  <div className={`p-4 rounded-2xl text-sm leading-relaxed border ${
                    isUser
                      ? 'bg-indigo-600/10 border-indigo-500/30 text-white rounded-tr-none'
                      : 'bg-slate-900 border-slate-800 text-slate-100 rounded-tl-none font-sans'
                  }`}>
                    {/* Embedded attachments widget */}
                    {message.attachment && (
                      <div className="mb-3.5 p-2.5 rounded-xl bg-slate-950 border border-slate-850 flex items-center gap-2 text-2xs text-slate-300">
                        <div className="bg-cyan-950/60 p-1.5 rounded-lg border border-cyan-800">
                          <FileText className="w-4 h-4 text-cyan-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-mono text-slate-200 truncate">{message.attachment.name}</div>
                          <div className="text-3xs text-slate-500 uppercase">{message.attachment.type}</div>
                        </div>
                        {message.attachment.dataUrl.startsWith('data:image/') && (
                          <img 
                            src={message.attachment.dataUrl} 
                            alt="Visual input payload" 
                            className="w-11 h-11 rounded object-cover border border-slate-800" 
                          />
                        )}
                      </div>
                    )}

                    {/* Text content formatting */}
                    <div className="whitespace-pre-wrap font-sans prose prose-invert max-w-none">
                      {message.content}
                    </div>

                    {/* Special utility toolbar for Model response (Speak back + ground details) */}
                    {!isUser && (
                      <div className="mt-3 pt-3 border-t border-slate-850/60 flex items-center justify-between gap-4">
                        <button
                          onClick={() => onSpeakText(message.content)}
                          disabled={isSpeaking}
                          className="flex items-center gap-1.5 text-3xs font-mono text-indigo-400 hover:text-indigo-300 transition-colors bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-850"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          {isSpeaking ? "SPEAKING IN STREAM" : "VOICE READBACK"}
                        </button>

                        <span className="text-4xs font-mono text-slate-600 uppercase tracking-wider">
                          PROVIDER: {thread.provider.toUpperCase()} ({thread.model})
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {isUser && (
                  <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xs flex-shrink-0 text-slate-300 font-bold font-mono">
                    U
                  </div>
                )}
              </div>
            );
          })
        )}

        {isGenerating && (
          <div className="flex gap-4 justify-start animate-fade-in" id="generating-indicator">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/25 border border-indigo-500/20 flex items-center justify-center flex-shrink-0 text-white">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
            <div className="space-y-1.5 max-w-[80%]">
              <span className="px-1 text-3xs font-mono text-indigo-400 uppercase tracking-widest block animate-pulse">
                Thinking / Analyzing Context...
              </span>
              <div className="p-4 bg-slate-900 border border-slate-800 text-slate-400 rounded-2xl rounded-tl-none font-sans italic text-xs">
                AR-AI is retrieving memory structures and routing prompts...
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Stage Bar */}
      <div className="p-4 bg-slate-900 border-t border-slate-800">
        
        {/* Render Active Attachment Previews */}
        {attachment && (
          <div className="mb-2.5 p-2 bg-slate-950 border border-slate-850 rounded-xl flex items-center justify-between gap-4 max-w-md animate-fade-in">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-1.5 rounded bg-cyan-950 border border-cyan-800">
                <FileText className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="truncate text-2xs">
                <span className="font-mono text-slate-200 block truncate">{attachment.name}</span>
                <span className="text-slate-500 font-mono text-3xs">{attachment.size} • {attachment.type}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {attachment.type.startsWith('image/') && (
                <img src={attachment.dataUrl} className="w-8 h-8 rounded object-cover border border-slate-800" alt="Pre" />
              )}
              <button
                id="btn-remove-attachment"
                onClick={() => setAttachment(null)}
                className="text-xs text-slate-500 hover:text-red-400 p-1 rounded hover:bg-slate-900 font-bold"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Input box form */}
        <form onSubmit={handleSend} className="space-y-1.5">
          <div className="flex items-center gap-2 p-1.5 bg-slate-950 border border-slate-800 rounded-xl focus-within:border-indigo-500 transition-colors">
            
            {/* Real clip files triggers */}
            <button
              type="button"
              id="btn-trigger-attachment"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-slate-400 hover:text-indigo-400 hover:bg-slate-900 rounded-lg transition-colors flex-shrink-0"
              title="Attach visual frames, text documents, or parsing PDFs"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept="image/*,application/pdf,text/plain"
              className="hidden"
            />

            <input
              id="chat-input-text-area"
              type="text"
              placeholder={useGroundedWeb ? "Ask me anything - search grounding active..." : "Type dynamic prompt here..."}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 bg-transparent border-none text-xs text-slate-200 focus:outline-none placeholder-slate-500 py-1"
            />

            <button
              type="submit"
              id="btn-send-message"
              disabled={isGenerating || (!inputText.trim() && !attachment)}
              className="p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex justify-between px-1 text-4xs font-mono text-slate-500">
            <span>DRAG & DROP SECURE FILE UPLOADER SUPPORTED NATIVELY</span>
            <span>SHADOW SECURE SESSION ACTIVE</span>
          </div>
        </form>
      </div>

    </div>
  );
}
