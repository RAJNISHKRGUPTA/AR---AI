import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Settings, 
  Key, 
  Gauge, 
  FileText, 
  Check, 
  Volume2, 
  HelpCircle,
  Sparkles
} from 'lucide-react';
import { UserProfile } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile | null;
  onUpdateSystemInstruction: (instructions: string) => void;
  onUpdateTemperature: (temp: number) => void;
  onUpdateVoiceSynthesis: (speechOn: boolean, voiceName: string) => void;
  openRouterKey: string;
  onUpdateOpenRouterKey: (key: string) => void;
}

export default function SettingsModal({
  isOpen,
  onClose,
  user,
  onUpdateSystemInstruction,
  onUpdateTemperature,
  onUpdateVoiceSynthesis,
  openRouterKey,
  onUpdateOpenRouterKey
}: SettingsModalProps) {
  
  const [systInst, setSystInst] = useState(
    user?.preferences.systemInstruction || 
    "You are AR-AI (Advanced Responsive Artificial Intelligence Assistant), a helpful and powerful assistant."
  );
  const [temp, setTemp] = useState(user?.preferences.temperature ?? 0.7);
  const [voiceOn, setVoiceOn] = useState(user?.preferences.useVoiceSynthesis ?? false);
  const [voiceName, setVoiceName] = useState(user?.preferences.voiceName ?? "Speedy Tech-Bot");
  const [orKey, setOrKey] = useState(openRouterKey);
  const [statusMessage, setStatusMessage] = useState('');

  const cloudVoices = ["Kore", "Zephyr", "Puck", "Fenrir", "Aoede", "Charon"];
  const localVoices = [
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

  const handleSave = () => {
    onUpdateSystemInstruction(systInst);
    onUpdateTemperature(temp);
    onUpdateVoiceSynthesis(voiceOn, voiceName);
    onUpdateOpenRouterKey(orKey);
    
    setStatusMessage('Configuration Saved Successfully!');
    setTimeout(() => {
      setStatusMessage('');
      onClose();
    }, 1200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in" id="settings-modal-overlay">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-200"
      >
        {/* Title Bar */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-400" />
            <h3 className="font-display font-bold text-base text-white">AR-AI Settings & Orchestration</h3>
          </div>
          <button
            id="btn-close-settings"
            onClick={onClose}
            className="p-1 px-2 text-slate-400 hover:text-white rounded bg-slate-800 hover:bg-slate-700 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Fields */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {statusMessage && (
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 p-2.5 rounded-xl">
              <Check className="w-4 h-4" />
              {statusMessage}
            </div>
          )}

          {/* OpenRouter API integration security key */}
          <div className="p-4 bg-slate-950/40 border border-slate-800/80 rounded-xl space-y-2.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 font-mono uppercase tracking-wider">
                <Key className="w-4 h-4 text-cyan-400" />
                OpenRouter Key Setup
              </label>
              <span className="text-3xs font-mono text-cyan-400 bg-cyan-950 px-1.5 py-0.5 rounded border border-cyan-800">
                AES-256 EMULATION
              </span>
            </div>
            <p className="text-3xs text-slate-400 leading-normal">
              Enter your secret <strong className="text-slate-300">OpenRouter API Key</strong>. Keys are stored locally on your device in your browser's secure cache and processed through proxy routes safely.
            </p>
            <input
              id="input-openrouter-key"
              type="password"
              placeholder="sk-or-v1-..."
              value={orKey}
              onChange={(e) => setOrKey(e.target.value)}
              className="w-full text-xs font-mono bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-cyan-300 focus:outline-none focus:border-cyan-500 transition-colors"
            />
          </div>

          {/* Persona System prompt customization */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 font-mono uppercase tracking-wider">
              <FileText className="w-4 h-4 text-indigo-400" />
              SYSTEM INSTRUCTION & ROLE
            </label>
            <p className="text-3xs text-slate-400 leading-normal">
              Define the default rules, tone, and directives of the assistant. You can prompt it to act as any custom agent or persona.
            </p>
            <textarea
              id="input-system-instruction"
              rows={3}
              value={systInst}
              onChange={(e) => setSystInst(e.target.value)}
              className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
              placeholder="e.g. Always respond in Hindi mixed with English keywords. Act as a strict math instructor."
            />
          </div>

          {/* Hyperparameters: Temperature slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 font-mono uppercase tracking-wider">
                <Gauge className="w-4 h-4 text-fuchsia-400" />
                TEMPERATURE (CREATIVITY)
              </label>
              <span className="text-xs font-mono bg-slate-950 text-fuchsia-400 px-2 py-0.5 rounded border border-slate-800">
                {temp.toFixed(1)}
              </span>
            </div>
            <p className="text-3xs text-slate-400 leading-normal">
              Low values (0.1 - 0.4) are factual and analytical. Higher values (0.8 - 1.2) are imaginative, talkative, and highly creative.
            </p>
            <input
              id="slider-temperature"
              type="range"
              min="0.1"
              max="1.5"
              step="0.1"
              value={temp}
              onChange={(e) => setTemp(parseFloat(e.target.value))}
              className="w-full accent-fuchsia-500 bg-slate-800 rounded-lg appearance-none h-1.5 cursor-pointer"
            />
          </div>

          {/* Speech Text To Speech config */}
          <div className="p-4 bg-indigo-950/20 border border-indigo-900/30 rounded-xl space-y-3.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5 uppercase font-mono tracking-wider">
                <Volume2 className="w-4 h-4 text-indigo-400" />
                Gemini Vocalizer Synth
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={voiceOn}
                  onChange={(e) => setVoiceOn(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
              </label>
            </div>
            
            <p className="text-3xs text-slate-400 leading-normal">
              When turned on, the system queries the <code className="text-cyan-400 font-mono">gemini-3.1-flash-tts-preview</code> model to speak model outputs with premium synthesized audio.
            </p>

            {voiceOn && (
              <div className="space-y-4 animate-fade-in text-left">
                {/* 10 Multiple Fast Local Voices */}
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center bg-slate-950/40 p-1.5 rounded-lg border border-slate-800">
                    <label className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider block">⚡ SPEEDY LOCAL SYNTH VOICES (NO LIMITS)</label>
                    <span className="text-[9px] font-mono text-emerald-400 bg-emerald-950/40 px-1.5 rounded">10 VOICES</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {localVoices.map((voice) => (
                      <button
                        key={voice}
                        onClick={() => {
                          setVoiceName(voice);
                          sessionStorage.removeItem('fast_audio_fallback_active');
                        }}
                        className={`py-2 px-2.5 rounded-lg text-3xs text-left font-mono border transition-all flex items-center justify-between ${
                          voiceName === voice
                            ? 'bg-cyan-600 border-cyan-500 text-white font-bold shadow-xs'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400'
                        }`}
                      >
                        <span className="truncate">{voice}</span>
                        {voiceName === voice && <span className="text-[9px]">✓</span>}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cloud-Generated Premium Options */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800/60">
                  <label className="text-[10px] font-mono text-indigo-400 uppercase tracking-wider block">☁️ Cloud Voices (Quota-Subject)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {cloudVoices.map((voice) => (
                      <button
                        key={voice}
                        onClick={() => {
                          setVoiceName(voice);
                          sessionStorage.removeItem('fast_audio_fallback_active');
                        }}
                        className={`py-1.5 px-2 rounded-lg text-4xs font-mono border transition-all ${
                          voiceName === voice
                            ? 'bg-indigo-600 border-indigo-500 text-white font-bold'
                            : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-400'
                        }`}
                      >
                        {voice}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Actions footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end gap-2.5">
          <button
            id="btn-settings-cancel"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-semibold font-mono"
          >
            CANCEL
          </button>
          <button
            id="btn-settings-save"
            onClick={handleSave}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 hover:shadow-lg hover:shadow-indigo-600/15 text-white rounded-xl text-xs font-semibold font-mono flex items-center gap-1"
          >
            <Sparkles className="w-3.5 h-3.5" />
            COMPILE SETTINGS
          </button>
        </div>
      </motion.div>
    </div>
  );
}
