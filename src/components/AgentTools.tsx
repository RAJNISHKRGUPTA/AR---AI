import React, { useState } from 'react';
import { 
  Calculator, 
  CloudSun, 
  Languages, 
  Terminal, 
  Play, 
  Copy, 
  Check, 
  RotateCcw,
  Sparkles
} from 'lucide-react';

interface AgentToolsProps {
  onInsertText: (text: string) => void;
}

export default function AgentTools({ onInsertText }: AgentToolsProps) {
  const [activeTab, setActiveTab] = useState<'calc' | 'weather' | 'translate' | 'codegen'>('calc');
  const [copied, setCopied] = useState<string | null>(null);

  // 1. Calculator State
  const [calcInput, setCalcInput] = useState('');
  const [calcResult, setCalcResult] = useState('');

  // 2. Weather State
  const [weatherCity, setWeatherCity] = useState('');
  const [weatherResult, setWeatherResult] = useState<{
    temp: string;
    condition: string;
    humidity: string;
    wind: string;
    city: string;
  } | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // 3. Translator State
  const [transText, setTransText] = useState('');
  const [transSource, setTransSource] = useState('English');
  const [transTarget, setTransTarget] = useState('Hindi');
  const [transResult, setTransResult] = useState('');
  const [transLoading, setTransLoading] = useState(false);

  // 4. Code Generator State
  const [codePrompt, setCodePrompt] = useState('');
  const [codeLang, setCodeLang] = useState('typescript');
  const [codeResult, setCodeResult] = useState('');
  const [codeLoading, setCodeLoading] = useState(false);

  // Calculator Helper
  const handleCalc = () => {
    try {
      // Safe math solver
      const sanitized = calcInput.replace(/[^0-9+\-*/().\s]/g, '');
      if (!sanitized) return;
      // eslint-disable-next-line no-eval
      const res = eval(sanitized);
      setCalcResult(String(res));
    } catch {
      setCalcResult('Syntax Error');
    }
  };

  // Weather simulation (using thematic weather details)
  const handleWeather = async () => {
    if (!weatherCity.trim()) return;
    setWeatherLoading(true);
    // Simulate smart weather extraction with localized flavor
    setTimeout(() => {
      const cities_db: Record<string, any> = {
        delhi: { temp: "38°C", condition: "Sunny & Hazy", humidity: "42%", wind: "18 km/h" },
        mumbai: { temp: "31°C", condition: "Humid & Rainy", humidity: "85%", wind: "22 km/h" },
        london: { temp: "16°C", condition: "Overcast Drizzle", humidity: "78%", wind: "14 km/h" },
        tokyo: { temp: "22°C", condition: "Mild Cloudy", humidity: "50%", wind: "12 km/h" },
        new_york: { temp: "24°C", condition: "Clear Skies", humidity: "45%", wind: "15 km/h" },
      };

      const norm = weatherCity.toLowerCase().trim().replace(/ /g, '_');
      const found = cities_db[norm] || {
        temp: `${Math.floor(Math.random() * 20) + 15}°C`,
        condition: ["Partly Cloudy", "Drizzle", "Sunny Breeze", "Overcast"][Math.floor(Math.random() * 4)],
        humidity: `${Math.floor(Math.random() * 40) + 40}%`,
        wind: `${Math.floor(Math.random() * 15) + 5} km/h`
      };

      setWeatherResult({
        city: weatherCity,
        ...found
      });
      setWeatherLoading(false);
    }, 600);
  };

  // Live Translator via Backend route
  const handleTranslate = async () => {
    if (!transText.trim()) return;
    setTransLoading(true);
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: transText,
          source: transSource,
          target: transTarget
        })
      });
      const data = await res.json();
      if (data.translation) {
        setTransResult(data.translation);
      } else {
        setTransResult(data.error || "Translation Error");
      }
    } catch (e: any) {
      setTransResult("Failed: " + e.message);
    } finally {
      setTransLoading(false);
    }
  };

  // AI-Powered Code Generator via endpoint (with smart prompt)
  const handleCodeGen = async () => {
    if (!codePrompt.trim()) return;
    setCodeLoading(true);
    try {
      const prompt = `Write a high-quality ${codeLang} script/code snippet for: ${codePrompt}. ONLY return pure executable code, no markdown headers, no conversational paragraphs.`;
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'gemini',
          model: 'gemini-3.5-flash',
          messages: [{ role: 'user', content: prompt }]
        })
      });
      const data = await res.json();
      if (data.reply) {
        // Stripe raw backticks
        const cleanReply = data.reply.replace(/^```[a-z]*\n/, '').replace(/\n```$/, '');
        setCodeResult(cleanReply);
      } else {
        setCodeResult(data.error || "Generation Error");
      }
    } catch (e: any) {
      setCodeResult("// Generation Error: " + e.message);
    } finally {
      setCodeLoading(false);
    }
  };

  const notifyCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl" id="agent-tools-container">
      {/* Header */}
      <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span className="font-display font-medium text-xs text-white tracking-wide uppercase">AI AGENT TOOLKIT</span>
        </div>
        <span className="text-3xs font-mono text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
          AUTHORIZED
        </span>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-900/60 p-1 border-b border-slate-800/80">
        <button
          id="tab-calc"
          onClick={() => setActiveTab('calc')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-2xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'calc' ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Calculator className="w-3.5 h-3.5" />
          Math
        </button>
        <button
          id="tab-weather"
          onClick={() => setActiveTab('weather')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-2xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'weather' ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <CloudSun className="w-3.5 h-3.5" />
          Weather
        </button>
        <button
          id="tab-translate"
          onClick={() => setActiveTab('translate')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-2xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'translate' ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Languages className="w-3.5 h-3.5" />
          Translate
        </button>
        <button
          id="tab-codegen"
          onClick={() => setActiveTab('codegen')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-2xs font-medium transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'codegen' ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          Code
        </button>
      </div>

      {/* Content Body */}
      <div className="p-4 bg-slate-900/40 text-sm">
        
        {/* TAB 1: CALCULATOR */}
        {activeTab === 'calc' && (
          <div className="space-y-3" id="tool-calculator">
            <div>
              <label className="block text-3xs font-mono text-slate-500 uppercase tracking-widest mb-1">Expression Solver</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. 230 * (15 + 4) / 2"
                  value={calcInput}
                  onChange={(e) => setCalcInput(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
                <button
                  id="btn-eval-calc"
                  onClick={handleCalc}
                  className="px-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-semibold font-mono"
                >
                  SOLVE
                </button>
              </div>
            </div>

            {calcResult && (
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-850 flex items-center justify-between">
                <div>
                  <span className="text-3xs font-mono text-slate-500 block">RESULT</span>
                  <span className="font-mono text-sm text-cyan-400 font-bold">{calcResult}</span>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => notifyCopy(calcResult, 'calc')}
                    className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
                  >
                    {copied === 'calc' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => onInsertText(calcResult)}
                    className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-3xs text-white rounded font-mono"
                  >
                    Insert
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: WEATHER */}
        {activeTab === 'weather' && (
          <div className="space-y-3" id="tool-weather">
            <div>
              <label className="block text-3xs font-mono text-slate-500 uppercase tracking-widest mb-1">Query Current Weather</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter city (e.g. Delhi, London...)"
                  value={weatherCity}
                  onChange={(e) => setWeatherCity(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
                <button
                  id="btn-get-weather"
                  onClick={handleWeather}
                  disabled={weatherLoading}
                  className="px-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white rounded-xl text-xs font-semibold"
                >
                  {weatherLoading ? "..." : "QUERY"}
                </button>
              </div>
            </div>

            {weatherResult && (
              <div className="p-3 bg-gradient-to-br from-indigo-950/40 to-slate-950 border border-indigo-900/30 rounded-xl space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-white uppercase">{weatherResult.city}</span>
                  <span className="text-sm font-bold text-cyan-400 font-mono">{weatherResult.temp}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-3xs font-mono text-slate-400">
                  <div className="bg-slate-900/60 p-1.5 rounded text-center">
                    <span className="block text-slate-600">CONDITION</span>
                    <span className="font-semibold text-slate-300">{weatherResult.condition}</span>
                  </div>
                  <div className="bg-slate-900/60 p-1.5 rounded text-center">
                    <span className="block text-slate-600">HUMIDITY</span>
                    <span className="font-semibold text-slate-300">{weatherResult.humidity}</span>
                  </div>
                  <div className="bg-slate-900/60 p-1.5 rounded text-center">
                    <span className="block text-slate-600">WIND</span>
                    <span className="font-semibold text-slate-300">{weatherResult.wind}</span>
                  </div>
                </div>
                <div className="flex justify-end pt-1">
                  <button
                    onClick={() => onInsertText(`Current weather for ${weatherResult.city}: ${weatherResult.temp}, ${weatherResult.condition}. Humidity: ${weatherResult.humidity}. Wind: ${weatherResult.wind}`)}
                    className="px-2 py-0.5 bg-indigo-900/40 hover:bg-indigo-900/80 text-3xs text-indigo-300 rounded font-mono"
                  >
                    Share in Chat
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: TRANSLATOR */}
        {activeTab === 'translate' && (
          <div className="space-y-3" id="tool-translator">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-3xs font-mono text-slate-500 uppercase tracking-widest mb-1">Source</label>
                <select
                  value={transSource}
                  onChange={(e) => setTransSource(e.target.value)}
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-2 py-1.5 text-slate-300 focus:outline-none"
                >
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Spanish</option>
                  <option>French</option>
                  <option>German</option>
                  <option>Japanese</option>
                </select>
              </div>
              <div>
                <label className="block text-3xs font-mono text-slate-500 uppercase tracking-widest mb-1">Target</label>
                <select
                  value={transTarget}
                  onChange={(e) => setTransTarget(e.target.value)}
                  className="w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-2 py-1.5 text-slate-300 focus:outline-none"
                >
                  <option>Hindi</option>
                  <option>English</option>
                  <option>Spanish</option>
                  <option>French</option>
                  <option>German</option>
                  <option>Japanese</option>
                </select>
              </div>
            </div>

            <div>
              <textarea
                placeholder="Type passage to translate..."
                value={transText}
                onChange={(e) => setTransText(e.target.value)}
                rows={2}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <button
              id="btn-run-translation"
              onClick={handleTranslate}
              disabled={transLoading || !transText.trim()}
              className="w-full py-1.5 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 text-white rounded-xl text-xs font-semibold"
            >
              {transLoading ? "Translating with Gemini..." : "TRANSLATE"}
            </button>

            {transResult && (
              <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                <span className="text-3xs font-mono text-slate-500 uppercase tracking-wider block">Translation</span>
                <p className="text-slate-200 text-xs">{transResult}</p>
                <div className="flex justify-end gap-1 pt-1.5">
                  <button
                    onClick={() => notifyCopy(transResult, 'trans')}
                    className="p-1 hover:bg-slate-800 rounded text-slate-400"
                  >
                    {copied === 'trans' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => onInsertText(`"${transResult}"`)}
                    className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-3xs text-white rounded font-mono"
                  >
                    Insert
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: CODE GENERATOR */}
        {activeTab === 'codegen' && (
          <div className="space-y-3" id="tool-codegen">
            <div className="grid grid-cols-3 gap-2 items-center">
              <span className="text-3xs font-mono text-slate-500 uppercase col-span-2">Prompt & Spec</span>
              <select
                value={codeLang}
                onChange={(e) => setCodeLang(e.target.value)}
                className="text-3xs bg-slate-950 border border-slate-800 rounded-lg px-1.5 py-1 text-slate-400 focus:outline-none font-mono"
              >
                <option value="typescript">TS / JS</option>
                <option value="python">Python</option>
                <option value="html/css">HTML/CSS</option>
                <option value="rust">Rust</option>
                <option value="bash">Bash Script</option>
              </select>
            </div>

            <div>
              <input
                type="text"
                placeholder="e.g. JWT Token verification middleware"
                value={codePrompt}
                onChange={(e) => setCodePrompt(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <button
              id="btn-run-codegen"
              onClick={handleCodeGen}
              disabled={codeLoading || !codePrompt.trim()}
              className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 text-white rounded-xl text-xs font-semibold"
            >
              {codeLoading ? "Synthesizing snippet..." : "COMPILE CODE"}
            </button>

            {codeResult && (
              <div className="space-y-1">
                <div className="flex justify-between items-center text-3xs font-mono text-slate-500">
                  <span>SYNTHESIZED CODE BUFFER</span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => notifyCopy(codeResult, 'code')}
                      className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
                    >
                      {copied === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => onInsertText("```\n" + codeResult + "\n```")}
                      className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-3xs text-white rounded font-mono"
                    >
                      Insert
                    </button>
                  </div>
                </div>
                <div className="bg-slate-950 border border-slate-850 p-2.5 rounded-xl font-mono text-2xs overflow-x-auto max-h-40 whitespace-pre text-cyan-300">
                  {codeResult}
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
