import React, { useState, useEffect } from 'react';
import { 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Loader2, 
  Play, 
  Square,
  Volume1,
  Sparkles
} from 'lucide-react';

interface VoiceAssistantProps {
  onSpeechInput: (text: string) => void;
  isGeneratingResponse: boolean;
  useVoiceSynthesis: boolean;
  voiceName: string;
}

export default function VoiceAssistant({
  onSpeechInput,
  isGeneratingResponse,
  useVoiceSynthesis,
  voiceName
}: VoiceAssistantProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [recognition, setRecognition] = useState<any>(null);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    // Initialize Web Speech API
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
        setTranscription("Listening closely...");
      };

      rec.onresult = (event: any) => {
        const resultText = event.results[0][0].transcript;
        setTranscription(resultText);
        onSpeechInput(resultText);
      };

      rec.onerror = (e: any) => {
        console.error("Speech Recognition Error", e);
        setTranscription("Error: " + (e.error || "failed"));
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);
      setSupported(true);
    }
  }, [onSpeechInput]);

  const toggleListening = () => {
    if (!recognition) return;
    if (isListening) {
      recognition.stop();
    } else {
      setTranscription('');
      recognition.start();
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl" id="voice-assistant-container">
      {/* Header */}
      <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Mic className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-medium text-xs text-white tracking-wide uppercase">AI Speech Engine</span>
        </div>
        <div className="flex items-center gap-1.5 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded text-3xs font-mono text-cyan-400">
          WEB-SPEECH {supported ? "ACTIVE" : "UNSUPPORTED"}
        </div>
      </div>

      <div className="p-4 space-y-3.5">
        
        {/* Main Microphone trigger action */}
        <div className="flex flex-col items-center justify-center py-4 bg-slate-950/25 rounded-xl border border-slate-850 space-y-3">
          <button
            id="btn-voice-toggle"
            onClick={toggleListening}
            disabled={!supported}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
              isListening 
                ? 'bg-red-500 hover:bg-red-400 animate-pulse text-white shadow-lg shadow-red-500/20' 
                : 'bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white shadow-lg shadow-indigo-600/15 active:scale-95'
            }`}
            title={isListening ? "Stop Recording" : "Start Voice input"}
          >
            {isListening ? (
              <MicOff className="w-6 h-6" />
            ) : (
              <Mic className="w-6 h-6" />
            )}
          </button>
          
          <div className="text-center">
            <span className="text-2xs font-semibold text-slate-300 block uppercase font-mono tracking-wider">
              {isListening ? "TRANSCRIBING IN STREAM" : "INTERACTIVE VOICE ASSISTANT"}
            </span>
            <span className="text-3xs text-slate-500 font-sans">
              {supported ? "Click button to dictate message" : "Browser WebSpeech API not supported in frame"}
            </span>
          </div>
        </div>

        {/* Live Audio feedback or transcription */}
        {(transcription || isListening) && (
          <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl">
            <div className="flex justify-between items-center mb-1">
              <span className="text-4xs font-mono text-slate-500 uppercase tracking-widest">Captured Speech Output</span>
              {isListening && <Loader2 className="w-3 h-3 text-red-400 animate-spin" />}
            </div>
            <p className="text-xs text-slate-300 italic font-mono leading-relaxed truncate">"{transcription || 'Speak now...'}"</p>
          </div>
        )}

        {/* Vocalizer Synth status */}
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/50 border border-slate-850 text-2xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <Volume1 className="w-3.5 h-3.5 text-cyan-400" />
            <span>Vocal synthesizer status:</span>
          </div>
          <span className={`font-mono text-3xs px-2 py-0.5 rounded border ${
            useVoiceSynthesis 
              ? 'bg-indigo-950/40 border-indigo-800 text-indigo-400' 
              : 'bg-slate-900 border-slate-850 text-slate-500'
          }`}>
            {useVoiceSynthesis ? `${voiceName} active` : "Disabled"}
          </span>
        </div>

      </div>
    </div>
  );
}
