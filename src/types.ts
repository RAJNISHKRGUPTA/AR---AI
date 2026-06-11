export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  attachment?: {
    name: string;
    type: string; // 'image/*' or 'application/pdf' or others
    dataUrl: string; // base64 representation
    size?: number;
  };
  audioUrl?: string; // Generated speech
  isThinking?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  messages: Message[];
  createdAt: string;
  model: string;
  provider: 'gemini' | 'openrouter';
}

export interface UserProfile {
  id: string;
  name: string;
  avatar: string; // URL or emoji icon
  email: string;
  token?: string; // Emulated JWT
  preferences: {
    systemInstruction: string;
    temperature: number;
    useVoiceSynthesis: boolean;
    voiceName: string; // Zephyr, Kore, Puck, etc.
  };
}

export interface MemoryItem {
  id: string;
  key: string;
  value: string;
  createdAt: string;
}

export interface AgentToolState {
  calculator: { expression: string; result: string };
  weather: { location: string; data: string | null; loading: boolean };
  translator: { text: string; source: string; target: string; result: string };
  codeGen: { prompt: string; language: string; code: string };
}
