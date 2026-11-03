import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Sparkles,
  Compass,
  MapPin,
  ShieldAlert,
  Globe2,
  Bot,
  User as UserIcon,
  RefreshCw
} from 'lucide-react';
import { api } from '../services/api';
import { speechService } from '../services/speech';
import { ChatMessage } from '../types';
import { useUIStore } from '../store/uiStore';

export const ChatPage: React.FC = () => {
  const { currentLocation, addToast } = useUIStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [conversationId, setConversationId] = useState<number>(1);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'हिन्दी (Hindi)' },
    { code: 'es', name: 'Español' },
    { code: 'fr', name: 'Français' },
    { code: 'de', name: 'Deutsch' },
    { code: 'ta', name: 'தமிழ் (Tamil)' },
  ];

  const quickPills = [
    'Find pure vegetarian restaurants near me',
    'What is the best route between Delhi and Jaipur?',
    'Current weather and smart packing tips for Goa',
    'Emergency helplines and nearby hospital directory',
    'Tips for solo backpackers in Varanasi',
  ];

  useEffect(() => {
    // Initial welcome message
    setMessages([
      {
        id: 1,
        role: 'assistant',
        content: `Namaste and welcome! I am TravelMate AI — your personal real-time travel companion. Ask me anything about day-by-day itineraries, verified pure vegetarian restaurants, live routes and train/bus fares, or local safety guidelines. You can also tap the mic button to speak naturally.`,
        language: 'en',
        created_at: new Date().toLocaleTimeString(),
      },
    ]);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim() || isSending) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: text,
      language: selectedLanguage,
      created_at: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsSending(true);

    try {
      const coords = currentLocation
        ? { lat: currentLocation.latitude, lng: currentLocation.longitude }
        : undefined;

      const res = await api.sendMessage(
        conversationId,
        text,
        selectedLanguage,
        coords
      );

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: res.content,
        language: res.language || selectedLanguage,
        metadata_json: res.metadata_json,
        created_at: new Date().toLocaleTimeString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Automatically speak short responses if voice mode was active
      if (isListening) {
        handleSpeakText(res.content);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'I apologize, but I encountered a momentary network error. Please try again or check your settings.',
          created_at: new Date().toLocaleTimeString(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const toggleMic = () => {
    if (isListening) {
      speechService.stopListening();
      setIsListening(false);
    } else {
      setIsListening(true);
      speechService.startListening(
        (transcript, isFinal) => {
          setInputText(transcript);
          if (isFinal) {
            setIsListening(false);
            handleSendMessage(transcript);
          }
        },
        (err) => {
          setIsListening(false);
          addToast({
            type: 'warning',
            title: 'Mic Notice',
            message: 'Speech recognition requires microphone permissions or browser support.',
          });
        },
        selectedLanguage === 'hi' ? 'hi-IN' : 'en-US'
      );
    }
  };

  const handleSpeakText = (text: string) => {
    if (isSpeaking) {
      speechService.stopSpeaking();
      setIsSpeaking(false);
    } else {
      setIsSpeaking(true);
      speechService.speak(
        text,
        selectedLanguage === 'hi' ? 'hi-IN' : 'en-US',
        () => setIsSpeaking(false)
      );
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 text-xs font-bold mb-2">
            <Bot className="w-3.5 h-3.5" />
            <span>Module 3 — AI Travel Chatbot & Voice Assistant</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
            AI Travel Assistant & Voice Companion
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Multilingual dialogue, speech synthesis, real-time tool orchestration, and cultural advice.
          </p>
        </div>

        {/* Language Switcher */}
        <div className="flex items-center gap-2">
          <Globe2 className="w-4 h-4 text-slate-500" />
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 text-xs font-bold text-navy-900 dark:text-white outline-none cursor-pointer"
          >
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Chat Box Container */}
      <div className="rounded-3xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col h-[640px]">
        {/* Messages Stream */}
        <div className="flex-1 p-6 overflow-y-auto space-y-5">
          {messages.map((m, idx) => {
            const isUser = m.role === 'user';
            return (
              <div
                key={idx}
                className={`flex gap-3 max-w-[85%] ${
                  isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                {/* Avatar */}
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                    isUser
                      ? 'bg-blue-600 text-white'
                      : 'bg-purple-600 dark:bg-purple-500 text-white'
                  }`}
                >
                  {isUser ? <UserIcon className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                </div>

                <div className="space-y-2">
                  <div
                    className={`p-4 rounded-3xl text-xs sm:text-sm leading-relaxed shadow-sm ${
                      isUser
                        ? 'bg-blue-600 text-white rounded-tr-none'
                        : 'bg-slate-100 dark:bg-navy-950 text-navy-900 dark:text-slate-100 rounded-tl-none border border-slate-200/60 dark:border-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>

                    {/* Structured POI Recommendations (if tool returned data) */}
                    {m.metadata_json?.places_suggestions && (
                      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 block">
                          Verified Dining Recommendations:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {m.metadata_json.places_suggestions.map((p: any, pIdx: number) => (
                            <div
                              key={pIdx}
                              className="p-2.5 rounded-xl bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 space-y-1"
                            >
                              <div className="flex items-center justify-between font-bold text-navy-900 dark:text-white">
                                <span className="truncate">{p.name}</span>
                                <span className="text-amber-500">★ {p.rating}</span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {p.highlight}
                              </p>
                              <span className="text-[10px] text-teal-600 font-semibold block">
                                Distance: {p.distance}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Message timestamp and text-to-speech button */}
                  <div className={`flex items-center gap-2 text-[10px] text-slate-400 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <span>{m.created_at}</span>
                    {!isUser && (
                      <button
                        onClick={() => handleSpeakText(m.content)}
                        className="p-1 hover:text-purple-600 dark:hover:text-purple-400 rounded transition-colors"
                        title="Listen to response aloud"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {isSending && (
            <div className="flex gap-3 max-w-[85%] mr-auto items-center">
              <div className="w-9 h-9 rounded-2xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 animate-pulse" />
              </div>
              <div className="p-3.5 rounded-3xl bg-slate-100 dark:bg-navy-950 text-slate-500 text-xs flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-600" />
                <span>TravelMate AI is formulating verified recommendations...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Pills */}
        <div className="px-6 py-2 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-navy-950/40 overflow-x-auto flex gap-2 no-scrollbar">
          {quickPills.map((pill, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(pill)}
              className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-purple-500 shrink-0 transition-colors"
            >
              {pill}
            </button>
          ))}
        </div>

        {/* Chat Input Bar */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-900">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            {/* Mic Button (STT) */}
            <button
              type="button"
              onClick={toggleMic}
              className={`p-3 rounded-2xl transition-all shadow-sm ${
                isListening
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-purple-600'
              }`}
              title={isListening ? 'Listening (Tap to Stop)' : 'Voice Input (STT)'}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isListening ? 'Listening to your voice...' : 'Ask TravelMate AI anything about your journey...'}
              className="flex-1 px-4 py-3 text-xs sm:text-sm rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-navy-900 dark:text-white outline-none focus:ring-2 focus:ring-purple-500 transition-all"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isSending}
              className="p-3 rounded-2xl bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white shadow-md shadow-purple-600/25 active:scale-95 transition-all"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
