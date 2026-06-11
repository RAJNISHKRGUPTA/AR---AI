import React, { useState } from 'react';
import { 
  MemoryItem 
} from '../types';
import { 
  Brain, 
  Trash2, 
  Plus, 
  Check, 
  Star,
  Sparkles
} from 'lucide-react';

interface MemorySystemProps {
  memories: MemoryItem[];
  onAddMemory: (key: string, value: string) => void;
  onDeleteMemory: (id: string) => void;
}

export default function MemorySystem({
  memories,
  onAddMemory,
  onDeleteMemory
}: MemorySystemProps) {
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim() || !newValue.trim()) {
      setErrorMsg('Both Fact Label & Description are required.');
      return;
    }
    onAddMemory(newKey.trim(), newValue.trim());
    setNewKey('');
    setNewValue('');
    setErrorMsg('');
  };

  const presetFacts = [
    { key: "Preferred Language", value: "Hindi/English mixed" },
    { key: "Signature/Style", value: "Concise with code comments" },
    { key: "Primary Role", value: "Full Stack Engineer" },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl" id="memory-system-container">
      {/* Header */}
      <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-emerald-400" />
          <span className="font-display font-medium text-xs text-white tracking-wide uppercase">AI Personal Memory System</span>
        </div>
        <div className="flex items-center gap-1.5 bg-emerald-950 border border-emerald-800 px-2 py-0.5 rounded text-3xs font-mono text-emerald-400">
          <Sparkles className="w-2.5 h-2.5" />
          ACTIVE
        </div>
      </div>

      <div className="p-4 space-y-4">
        <p className="text-2xs text-slate-400 leading-relaxed font-sans">
          Save persistent preferences or personal contexts here. The model auto-injects these items to customize responses.
        </p>

        {/* List of active memory chips */}
        <div className="space-y-1.5" id="memories-list">
          {memories.length === 0 ? (
            <div className="py-6 px-4 bg-slate-950/20 rounded-xl text-center border border-dashed border-slate-800">
              <span className="text-2xs text-slate-500 block italic mb-2">No facts saved yet</span>
              <div className="flex flex-wrap gap-1 justify-center">
                {presetFacts.map((f, i) => (
                  <button
                    key={i}
                    onClick={() => onAddMemory(f.key, f.value)}
                    className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-3xs text-slate-300 rounded font-mono flex items-center gap-1 transition-all"
                  >
                    + Add "{f.key}"
                  </button>
                ))}
              </div>
            </div>
          ) : (
            memories.map((m) => (
              <div 
                key={m.id} 
                className="flex items-center justify-between gap-3 p-2 bg-slate-950/60 border border-slate-850 rounded-xl"
                id={`memory-item-${m.id}`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <Star className="w-2.5 h-2.5 text-amber-500 fill-amber-500" />
                    <span className="text-3xs font-mono font-bold tracking-wider text-cyan-400 uppercase">{m.key}</span>
                  </div>
                  <span className="text-xs text-slate-200 block truncate max-w-56 font-sans">{m.value}</span>
                </div>
                <button
                  id={`btn-delete-memory-${m.id}`}
                  onClick={() => onDeleteMemory(m.id)}
                  className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Add Memory Form */}
        <form onSubmit={handleSubmit} className="pt-2 border-t border-slate-800 space-y-2.5">
          {errorMsg && <p className="text-3xs text-red-400">{errorMsg}</p>}
          
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-4xs font-mono text-slate-500 uppercase tracking-widest mb-1">FACT CATEGORY</label>
              <input
                type="text"
                placeholder="e.g. Profession"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-2xs font-sans text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-4xs font-mono text-slate-500 uppercase tracking-widest mb-1">DETAILS</label>
              <input
                type="text"
                placeholder="e.g. Developer in Delhi"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-2xs font-sans text-white focus:outline-none"
              />
            </div>
          </div>
          
          <button
            type="submit"
            id="btn-add-memory"
            className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-2xs tracking-wide flex items-center justify-center gap-1 transition-colors"
          >
            <Plus className="w-3 h-3" />
            SAVE FACT TO AI MEMORY
          </button>
        </form>
      </div>
    </div>
  );
}
