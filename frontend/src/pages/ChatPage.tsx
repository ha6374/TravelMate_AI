import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Mic,
  MicOff,
  Volume2,
  Send,
  Globe2,
  Bot,
  User as UserIcon,
  RefreshCw,
  Plus,
  AlertCircle
} from 'lucide-react';
import { api } from '../services/api';
import { speechService } from '../services/speech';
import { ChatMessage, Conversation } from '../types';
import { useUIStore } from '../store/uiStore';
import { useAuthStore } from '../store/authStore';

export const ChatPage: React.FC = () => {
  const { currentLocation, addToast } = useUIStore();
  const { user, isAuthenticated } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingConv, setIsLoadingConv] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [conversationId, setConversationId] = useState<number | null>(null);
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
    'How can I find vegetarian restaurants nearby?',
    'How can I compare travel routes?',
    'What should I consider when packing for a trip?',
    'What should I do in a travel emergency?',
    'Tips for solo backpackers in Varanasi',
  ];

  const userIdentity = user?.id ?? null;

  useEffect(() => {
    setConversations([]);
    setMessages([]);
    setConversationId(null);
    setChatError(null);

    if (!isAuthenticated) {
      return;
    }

    let cancelled = false;

    const initConversation = async () => {
      setIsLoadingConv(true);
      setChatError(null);
      try {
        const list = await api.getConversations();
        if (cancelled) return;

        if (Array.isArray(list) && list.length > 0) {
          setConversations(list);
          const latest = list[0];
          setConversationId(latest.id);
          setMessages(latest.messages || []);
          if (latest.language) {
            setSelectedLanguage(latest.language);
          }
        } else {
          const created = await api.createConversation('Travel Exploration', selectedLanguage);
          if (cancelled) return;
          setConversations([created]);
          setConversationId(created.id);
          setMessages(created.messages || []);
        }
      } catch (err: any) {
        if (cancelled) return;
        const status = err?.response?.status;
        const detail = err?.response?.data?.detail;
        if (status === 401 || status === 403) {
          setChatError('Authentication required to load your chat conversations.');
        } else {
          setChatError(detail || 'Unable to load your chat conversation. Please retry.');
        }
      } finally {
        if (!cancelled) {
          setIsLoadingConv(false);
        }
      }
    };

    initConversation();

    return () => {
      cancelled = true;
    };
  }, [userIdentity, isAuthenticated]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSelectConversation = (convId: number) => {
    const target = conversations.find((c) => c.id === convId);
    if (!target) return;
    setChatError(null);
    setConversationId(target.id);
    setMessages(target.messages || []);
    if (target.language) {
      setSelectedLanguage(target.language);
    }
  };

  const handleNewConversation = async () => {
    if (isLoadingConv || isSending) return;
    setIsLoadingConv(true);
    setChatError(null);
    try {
      const created = await api.createConversation(
        `Travel Chat ${conversations.length + 1}`,
        selectedLanguage
      );
      setConversations((prev) => [created, ...prev]);
      setConversationId(created.id);
      setMessages(created.messages || []);
    } catch (err: any) {
      const msg = err?.response?.data?.detail || 'Could not create a new conversation.';
      setChatError(msg);
      addToast({
        type: 'error',
        title: 'Conversation Error',
        message: msg,
      });
    } finally {
      setIsLoadingConv(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim() || isSending || isLoadingConv) return;

    setChatError(null);
    let activeConvId = conversationId;

    if (activeConvId === null) {
      try {
        const created = await api.createConversation('Travel Exploration', selectedLanguage);
        setConversations((prev) => [created, ...prev]);
        activeConvId = created.id;
        setConversationId(created.id);
      } catch (err: any) {
        const msg = err?.response?.data?.detail || 'Could not initialize a chat conversation.';
        setChatError(msg);
        addToast({
          type: 'error',
          title: 'Chat Unavailable',
          message: msg,
        });
        return;
      }
    }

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
        activeConvId,
        text,
        selectedLanguage,
        coords
      );

      const assistantMsg: ChatMessage = {
        id: res.id,
        conversation_id: res.conversation_id ?? activeConvId,
        role: 'assistant',
        content: res.content,
        language: res.language || selectedLanguage,
        metadata_json: res.metadata_json,
        created_at: res.created_at || new Date().toLocaleTimeString(),
      };

      setMessages((prev) => {
        const updated = [...prev, assistantMsg];
        setConversations((convs) =>
          convs.map((c) => (c.id === activeConvId ? { ...c, messages: updated } : c))
        );
        return updated;
      });

      if (isListening) {
        handleSpeakText(res.content);
      }
    } catch (err: any) {
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail;
      let errMessage = 'Failed to get a response from TravelMate AI. Please try again.';
      if (status === 404) {
        errMessage = 'Conversation not found or unavailable. Please start a new chat.';
        setConversationId(null);
      } else if (status === 403 || status === 401) {
        errMessage = 'Session unauthorized. Please sign in again to continue chatting.';
      } else if (detail) {
        errMessage = detail;
      }

      setChatError(errMessage);
      addToast({
        type: 'error',
        title: 'Message Delivery Failed',
        message: errMessage,
      });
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
        () => {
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-brand-blue dark:text-blue-300 text-xs font-bold">
            <Bot className="w-3.5 h-3.5" />
            <span>AI Travel Chatbot & Voice Assistant</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-text dark:text-dark-text">
            AI Travel Assistant & Voice Companion
          </h1>
          <p className="text-xs sm:text-sm text-brand-muted dark:text-dark-muted">
            Multilingual AI conversations and browser-based speech assistance.
          </p>
        </div>

        {/* Conversation & Language Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {conversations.length > 1 && (
            <select
              aria-label="Select Conversation"
              value={conversationId ?? ''}
              onChange={(e) => handleSelectConversation(Number(e.target.value))}
              className="px-3 py-2 min-h-[40px] text-xs font-semibold tm-input cursor-pointer max-w-full sm:max-w-[180px]"
            >
              {conversations.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleNewConversation}
            disabled={isLoadingConv || isSending}
            className="px-3.5 py-2 min-h-[40px] rounded-xl border border-brand-border dark:border-dark-border bg-brand-surface dark:bg-dark-card text-brand-text dark:text-dark-text hover:border-brand-blue text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-brand-blue dark:text-blue-400" />
            <span>New Chat</span>
          </button>

          <div className="flex items-center gap-1.5">
            <Globe2 className="w-4 h-4 text-brand-muted dark:text-dark-muted shrink-0" />
            <select
              aria-label="Chat language"
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="px-3 py-2 min-h-[40px] text-xs font-bold tm-input cursor-pointer"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {chatError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{chatError}</span>
          </div>
          <button
            type="button"
            onClick={handleNewConversation}
            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs shrink-0 cursor-pointer"
          >
            Start Fresh Chat
          </button>
        </div>
      )}

      {/* Main Chat Box Container */}
      <div className="rounded-2xl bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border shadow-xs overflow-hidden flex flex-col h-[calc(100vh-14rem)] min-h-[420px] max-h-[660px]">
        {/* Messages Stream */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
          {isLoadingConv && messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-brand-muted dark:text-dark-muted gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-brand-blue" />
              <span>Loading your conversation...</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="p-5 rounded-xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-xs sm:text-sm text-brand-muted dark:text-dark-muted space-y-2">
              <div className="flex items-center gap-2 font-bold text-brand-text dark:text-dark-text">
                <MessageSquare className="w-4 h-4 text-brand-blue dark:text-blue-400" />
                <span>Start your personal travel conversation</span>
              </div>
              <p>
                Ask travel questions, get planning guidance, or learn about safety precautions.
              </p>
            </div>
          ) : null}

          {messages.map((m, idx) => {
            const isUser = m.role === 'user';
            return (
              <div
                key={m.id ? `msg-${m.id}` : `local-${idx}`}
                className={`flex gap-2.5 sm:gap-3 max-w-[92%] sm:max-w-[82%] ${
                  isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                <div
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isUser
                      ? 'bg-brand-blue text-white'
                      : 'bg-brand-navy dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-white dark:text-brand-teal'
                  }`}
                >
                  {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <div
                    className={`p-3.5 sm:p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      isUser
                        ? 'bg-brand-blue text-white rounded-tr-xs'
                        : 'bg-brand-bg dark:bg-dark-subtle text-brand-text dark:text-dark-text rounded-tl-xs border border-brand-border dark:border-dark-border'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>

                    {!isUser && m.metadata_json && (
                      <div className="mt-3 space-y-2">
                        {Array.isArray(m.metadata_json.places) && m.metadata_json.places.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                              Researched places
                            </p>
                            {m.metadata_json.places.slice(0, 6).map((place, placeIdx) => (
                              <div key={`${place.name}-${placeIdx}`} className="rounded-lg border border-brand-border dark:border-dark-border bg-brand-surface dark:bg-dark-card p-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-xs">{place.name}</span>
                                  {place.verified && (
                                    <span className="text-[9px] rounded-full px-1.5 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                                      OSM record
                                    </span>
                                  )}
                                </div>
                                {place.address && <p className="text-[10px] mt-1 opacity-70">{place.address}</p>}
                                <div className="flex flex-wrap gap-3 mt-1.5 text-[10px]">
                                  {place.source_url && (
                                    <a href={place.source_url} target="_blank" rel="noopener noreferrer" className="text-brand-blue dark:text-blue-400 underline">
                                      View map record
                                    </a>
                                  )}
                                  {place.website && (
                                    <a href={place.website} target="_blank" rel="noopener noreferrer" className="text-brand-blue dark:text-blue-400 underline">
                                      Website
                                    </a>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {Array.isArray(m.metadata_json.sources) && m.metadata_json.sources.length > 0 && (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
                            <span className="text-[10px] font-semibold opacity-70">Sources:</span>
                            {m.metadata_json.sources.map((source, sourceIdx) => (
                              <a key={`${source.url}-${sourceIdx}`} href={source.url} target="_blank" rel="noopener noreferrer" className="text-[10px] text-brand-blue dark:text-blue-400 underline">
                                {source.title || source.provider || 'Source'}
                              </a>
                            ))}
                          </div>
                        )}

                        {Array.isArray(m.metadata_json.limitations) && m.metadata_json.limitations.length > 0 && (
                          <p className="text-[10px] opacity-70 pt-1">
                            Note: {m.metadata_json.limitations.join(' ')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className={`flex items-center gap-2 text-[11px] text-brand-muted dark:text-dark-muted ${isUser ? 'justify-end' : 'justify-start'}`}>
                    <span>{m.created_at}</span>
                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => handleSpeakText(m.content)}
                        aria-label="Listen to response aloud"
                        className="p-1 hover:text-brand-blue dark:hover:text-blue-400 rounded transition-colors cursor-pointer"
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
              <div className="w-8 h-8 rounded-xl bg-brand-navy text-brand-teal flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="p-3 rounded-2xl bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-muted dark:text-dark-muted text-xs flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand-blue" />
                <span>TravelMate AI is preparing a response...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggestion Pills */}
        <div className="px-4 py-2.5 border-t border-brand-border dark:border-dark-border bg-brand-bg dark:bg-dark-subtle overflow-x-auto flex gap-2 no-scrollbar">
          {quickPills.map((pill, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(pill)}
              disabled={isSending || isLoadingConv}
              className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-brand-surface dark:bg-dark-card border border-brand-border dark:border-dark-border text-brand-text dark:text-dark-text hover:border-brand-blue shrink-0 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {pill}
            </button>
          ))}
        </div>

        {/* Chat Input Bar */}
        <div className="p-3 sm:p-4 border-t border-brand-border dark:border-dark-border bg-brand-surface dark:bg-dark-card">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleMic}
              aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
              className={`p-3 min-w-[44px] min-h-[44px] rounded-xl transition-colors flex items-center justify-center cursor-pointer ${
                isListening
                  ? 'bg-red-600 text-white'
                  : 'bg-brand-bg dark:bg-dark-subtle border border-brand-border dark:border-dark-border text-brand-muted dark:text-dark-muted hover:text-brand-blue'
              }`}
              title={isListening ? 'Listening (Tap to Stop)' : 'Voice Input (STT)'}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isListening ? 'Listening to your voice...' : 'Ask TravelMate AI anything about your journey...'}
              className="flex-1 min-w-0 px-3.5 py-2.5 min-h-[44px] text-xs sm:text-sm tm-input"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isSending || isLoadingConv}
              aria-label="Send message"
              className="p-3 min-w-[44px] min-h-[44px] rounded-xl bg-brand-blue hover:bg-blue-700 disabled:opacity-50 text-white transition-colors flex items-center justify-center cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
