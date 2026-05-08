import { useState, useEffect, useRef, useCallback } from 'react';

const STORAGE_KEY = 'iss_chat_messages';
const MAX_MESSAGES = 30;

// ─── Context builder ───────────────────────────────────────────────────────────
function buildContext(issData, newsArticles) {
  let ctx = '=== DASHBOARD CONTEXT ===\n';
  if (issData?.position) {
    ctx += `ISS Position: Lat ${issData.position.lat.toFixed(4)}°, Lon ${issData.position.lon.toFixed(4)}°\n`;
    ctx += `ISS Speed: ~${Math.round(issData.position.speed).toLocaleString()} km/h\n`;
    ctx += `Positions tracked: ${issData.positions?.length ?? 0}\n`;
  }
  if (issData?.astronauts) {
    ctx += `People in space: ${issData.astronauts.number}\n`;
    const names = (issData.astronauts.people || []).map(p => p.name).join(', ');
    if (names) ctx += `Astronauts: ${names}\n`;
  }
  ctx += '\n=== LATEST NEWS ===\n';
  (newsArticles || []).slice(0, 5).forEach((a, i) => {
    ctx += `${i + 1}. "${a.title}" — ${a.source?.name || 'Unknown'} (${a.publishedAt?.slice(0, 10) || ''})\n`;
    if (a.description) ctx += `   Summary: ${a.description.slice(0, 100)}\n`;
  });
  return ctx;
}

// ─── HuggingFace API call (Zephyr-7B — free, no gating, CORS OK) ──────────────
async function callHuggingFace(userQuestion, context) {
  const token = import.meta.env.VITE_AI_TOKEN;
  if (!token) throw new Error('MISSING_TOKEN');

  // Zephyr prompt format (ChatML style)
  const prompt = `<|system|>
You are an AI assistant for an ISS & News Dashboard. Answer ONLY using the data provided below. If the question cannot be answered from the data, say so politely. Be concise.

${context}</s>
<|user|>
${userQuestion}</s>
<|assistant|>`;

  const res = await fetch(
    'https://api-inference.huggingface.co/models/HuggingFaceH4/zephyr-7b-beta',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens: 200,
          temperature: 0.4,
          return_full_text: false,
          stop: ['</s>', '<|user|>'],
        },
        options: { wait_for_model: true, use_cache: false },
      }),
    }
  );

  if (res.status === 503) {
    const j = await res.json().catch(() => ({}));
    throw new Error(`MODEL_LOADING:${j.estimated_time || 20}`);
  }
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new Error(j.error || `HF_${res.status}`);
  }

  const data = await res.json();
  const raw = Array.isArray(data) ? data[0]?.generated_text : data?.generated_text;
  return raw?.trim() || '';
}

// ─── Comprehensive local fallback — always gives a useful answer ───────────────
function localAnswer(question, issData, newsArticles) {
  const q = question.toLowerCase().trim();

  // Greetings
  if (/^(hi|hey|hello|yo|sup|howdy|hii+|helo)[\s!?]*$/.test(q)) {
    return '👋 Hi there! I\'m your ISS Dashboard assistant. Ask me about:\n• 🛸 ISS location, speed, altitude\n• 👨‍🚀 Crew / astronauts in space\n• 📰 Latest news headlines';
  }

  // Help / capabilities
  if (q.includes('help') || q.includes('what can you') || q.includes('capabilities') || q.includes('what do you know')) {
    return '🤖 I can answer questions about:\n• **ISS** — current position, speed, trajectory\n• **Crew** — who is in space right now\n• **News** — latest headlines from the dashboard\n\nI only use live dashboard data — no outside knowledge.';
  }

  // ISS location / where
  if (q.includes('where') || q.includes('location') || q.includes('position') || q.includes('lat') || q.includes('lon') || q.includes('coordinates')) {
    if (issData?.position) {
      const { lat, lon } = issData.position;
      return `📍 The ISS is currently at:\nLatitude: ${lat.toFixed(4)}°\nLongitude: ${lon.toFixed(4)}°`;
    }
    return '📡 ISS position data is still loading — try again in a moment.';
  }

  // Speed
  if (q.includes('speed') || q.includes('fast') || q.includes('velocity') || q.includes('km/h') || q.includes('mph')) {
    if (issData?.position) {
      return `⚡ The ISS is travelling at approximately **${Math.round(issData.position.speed).toLocaleString()} km/h** (~${Math.round(issData.position.speed / 3600)} km/s).`;
    }
    return '📡 Speed data is still loading.';
  }

  // Crew / astronauts / people
  if (q.includes('crew') || q.includes('astronaut') || q.includes('people') || q.includes('who') || q.includes('person') || q.includes('cosmonaut')) {
    if (issData?.astronauts) {
      const names = (issData.astronauts.people || []).map(p => `• ${p.name} (${p.craft})`).join('\n');
      return `👨‍🚀 **${issData.astronauts.number} people** are currently in space:\n${names}`;
    }
    return '📡 Crew data is loading.';
  }

  // News / headlines
  if (q.includes('news') || q.includes('headline') || q.includes('article') || q.includes('latest') || q.includes('breaking') || q.includes('today')) {
    if (newsArticles?.length) {
      const list = newsArticles.slice(0, 5).map((a, i) =>
        `${i + 1}. **${a.source?.name || 'Unknown'}** — ${a.title}`
      ).join('\n');
      return `📰 Latest headlines from the dashboard:\n${list}`;
    }
    return '📡 News data is loading. Check the News section.';
  }

  // ISS general
  if (q.includes('iss') || q.includes('space station') || q.includes('station') || q.includes('orbit')) {
    if (issData?.position) {
      const { lat, lon, speed } = issData.position;
      return `🛸 **ISS Dashboard Summary:**\n📍 Position: ${lat.toFixed(3)}°, ${lon.toFixed(3)}°\n⚡ Speed: ${Math.round(speed).toLocaleString()} km/h\n👨‍🚀 Crew: ${issData.astronauts?.number ?? '?'} people\n📡 Tracked positions: ${issData.positions?.length ?? 0}`;
    }
  }

  // Dashboard / data request
  if (q.includes('dashboard') || q.includes('data') || q.includes('summary') || q.includes('show me') || q.includes('tell me')) {
    if (issData?.position) {
      const { lat, lon, speed } = issData.position;
      const top3 = (newsArticles || []).slice(0, 3).map((a, i) => `${i + 1}. ${a.title}`).join('\n');
      return `📊 **Current Dashboard Summary:**\n\n🛸 **ISS:** ${lat.toFixed(3)}°, ${lon.toFixed(3)}° at ${Math.round(speed).toLocaleString()} km/h\n👨‍🚀 **Crew:** ${issData.astronauts?.number ?? '?'} people in space\n\n📰 **Top News:**\n${top3}`;
    }
  }

  // Count of articles
  if (q.includes('how many') && (q.includes('article') || q.includes('news'))) {
    return `📰 The dashboard currently shows ${newsArticles?.length ?? 0} articles.`;
  }

  // Thank you
  if (q.includes('thank') || q.includes('thanks') || q.includes('thx')) {
    return '😊 You\'re welcome! Let me know if you have more questions about the ISS or news.';
  }

  return null; // No local match — let HF try
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useChatbot(issData, newsArticles) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [
        { role: 'bot', content: '🛸 Hi! I\'m your ISS Dashboard assistant.\nAsk me about ISS location, speed, crew, or the latest news!' }
      ];
    } catch { return []; }
  });
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_MESSAGES)));
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || typing) return;
    setInput('');
    const userMsg = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setTyping(true);

    // 1. Try local answer first (instant)
    const local = localAnswer(text, issData, newsArticles);

    // 2. If local has a good answer for simple questions, use it immediately
    //    For complex/unknown questions, try HF
    if (local && /^(hi|hey|hello|help|thank|who|where|speed|how fast|crew|astronaut|news|headline|summary|dashboard|iss)/i.test(text)) {
      setMessages(prev => [...prev, { role: 'bot', content: local }]);
      setTyping(false);
      return;
    }

    // 3. Try HuggingFace
    try {
      const context = buildContext(issData, newsArticles);
      const reply = await callHuggingFace(text, context);
      if (reply) {
        setMessages(prev => [...prev, { role: 'bot', content: reply }]);
      } else {
        throw new Error('empty');
      }
    } catch (e) {
      // 4. Fall back to local on any HF failure
      const fallbackMsg = local
        || (e.message.startsWith('MODEL_LOADING')
          ? '⏳ The AI model is warming up (~20s). Meanwhile: try "Where is the ISS?" or "Latest news?"'
          : e.message === 'MISSING_TOKEN'
          ? '⚠️ Set VITE_AI_TOKEN in your .env file for AI responses.'
          : '🤖 I can answer questions about ISS and news from the dashboard. Try: "Where is the ISS?", "Who is in space?", or "Latest news?"');
      setMessages(prev => [...prev, { role: 'bot', content: fallbackMsg }]);
    } finally {
      setTyping(false);
    }
  }, [input, typing, messages, issData, newsArticles]);

  const clearChat = useCallback(() => {
    const init = [{ role: 'bot', content: '🛸 Chat cleared! Ask me about ISS or the news.' }];
    setMessages(init);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
  }, []);

  return { open, setOpen, messages, input, setInput, send, typing, clearChat, messagesEndRef };
}
