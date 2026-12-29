import { Loader2, Send, Users, X } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { getSocket } from '../lib/socket.ts';
import { useAuthStore } from '../store/useAppStore.ts';
import type { ChatMessage, PresenceUser } from '../types.ts';

interface EventGroupChatProps {
  eventId: string;
  eventTitle: string;
  onClose?: () => void;
  embedded?: boolean;
}

export function EventGroupChat({ eventId, eventTitle, onClose, embedded = false }: EventGroupChatProps) {
  const user = useAuthStore((s) => s.user);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [presence, setPresence] = useState<PresenceUser[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [connecting, setConnecting] = useState(true);
  const [chatError, setChatError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const socket = getSocket();
    setConnecting(true);
    setChatError(null);

    const onConnect = () => {
      socket.emit('chat:join', { eventId });
    };

    const onHistory = (payload: { eventId: string; messages: ChatMessage[] }) => {
      if (payload.eventId !== eventId) return;
      setMessages(payload.messages);
      setConnecting(false);
    };

    const onMessage = (msg: ChatMessage) => {
      if (msg.eventId !== eventId) return;
      // Idempotent insert guarding against duplicate IDs on reconnect
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    };

    const onPresence = (payload: { eventId: string; users: PresenceUser[] }) => {
      if (payload.eventId !== eventId) return;
      setPresence(payload.users);
    };

    const onTyping = (payload: { eventId: string; userId: string; name: string; isTyping: boolean }) => {
      if (payload.eventId !== eventId || payload.userId === user?.id) return;
      setTypingUsers((prev) => {
        if (payload.isTyping) return prev.includes(payload.name) ? prev : [...prev, payload.name];
        return prev.filter((n) => n !== payload.name);
      });
    };

    const onError = (payload: { eventId?: string; error: string }) => {
      if (payload.eventId && payload.eventId !== eventId) return;
      setChatError(payload.error);
      setConnecting(false);
    };

    socket.on('connect', onConnect);
    socket.on('chat:history', onHistory);
    socket.on('chat:message', onMessage);
    socket.on('chat:presence', onPresence);
    socket.on('chat:typing', onTyping);
    socket.on('chat:error', onError);

    if (socket.connected) {
      socket.emit('chat:join', { eventId });
    }

    return () => {
      socket.emit('chat:leave', { eventId });
      socket.off('connect', onConnect);
      socket.off('chat:history', onHistory);
      socket.off('chat:message', onMessage);
      socket.off('chat:presence', onPresence);
      socket.off('chat:typing', onTyping);
      socket.off('chat:error', onError);
    };
  }, [eventId, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    const socket = getSocket();
    socket.emit('chat:message', { eventId, text });
    socket.emit('chat:typing', { eventId, isTyping: false });
    setInput('');
  };

  const handleInputChange = (val: string) => {
    setInput(val);
    const socket = getSocket();
    socket.emit('chat:typing', { eventId, isTyping: val.trim().length > 0 });
    if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      socket.emit('chat:typing', { eventId, isTyping: false });
    }, 1800);
  };

  const content = (
    <div
      className={`flex flex-col bg-white dark:bg-[#0F0F12] ${
        embedded
          ? 'h-[560px] rounded-2xl border border-neutral-200 dark:border-neutral-800'
          : 'h-[82vh] w-full max-w-2xl rounded-2xl border border-neutral-200 shadow-2xl dark:border-neutral-800'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-5 py-3.5 dark:border-neutral-800">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-[#0A0A0B] dark:text-[#FAFAFA]">
            {eventTitle}
          </h3>
          <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
            <Users className="h-3.5 w-3.5 text-[#ED4400]" />
            <span className="tabular-nums">{presence.length} online in group chat</span>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-white cursor-pointer"
            aria-label="Close group chat"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Message List */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5">
        {connecting ? (
          <div className="flex h-full items-center justify-center gap-2 text-sm text-neutral-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#ED4400]" />
            Joining event room...
          </div>
        ) : chatError ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <p className="text-sm font-semibold text-[#0A0A0B] dark:text-[#FAFAFA]">
              Group chat locked
            </p>
            <p className="mt-1.5 max-w-sm text-xs text-neutral-500 dark:text-neutral-400">
              {chatError}
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
              No messages yet
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Start the conversation with other checked-in attendees.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.senderId === user?.id;
            return (
              <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                <div className="mb-1 flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                  <span className="font-medium text-neutral-700 dark:text-neutral-300">
                    {isMine ? 'You' : m.senderName}
                  </span>
                  {m.isAdmin && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#ED4400]">Organizer</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed break-words ${
                    isMine
                      ? 'bg-[#ED4400] text-white'
                      : 'bg-neutral-100 text-[#0A0A0B] dark:bg-neutral-800/80 dark:text-[#FAFAFA]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Typing Indicator */}
      {typingUsers.length > 0 && (
        <div className="px-5 pb-1.5 text-xs text-neutral-500 dark:text-neutral-400">
          {typingUsers.join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-neutral-200 px-4 py-3 dark:border-neutral-800"
      >
        <input
          type="text"
          value={input}
          disabled={Boolean(chatError) || connecting}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="Message everyone checked in..."
          maxLength={2000}
          className="flex-1 rounded-lg border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-[#0A0A0B] placeholder:text-neutral-400 focus:border-[#ED4400] focus:outline-none disabled:opacity-50 dark:border-neutral-800 dark:bg-[#09090B] dark:text-[#FAFAFA]"
        />
        <button
          type="submit"
          disabled={Boolean(chatError) || connecting || !input.trim()}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#ED4400] text-white transition-colors hover:bg-[#D63D00] disabled:opacity-40 cursor-pointer"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );

  if (embedded) return content;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      {content}
    </div>
  );
}
