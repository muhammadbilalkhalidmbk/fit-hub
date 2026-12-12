import { clsx } from 'clsx';
import { Bot, SendHorizontal } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../lib/api';
import { aiService } from '../../services/ai.service';
import { Avatar } from '../ui/Media';
import { FormattedText } from './FormattedText';

function Message({ message, userName }) {
  const isUser = message.role === 'user';
  return (
    <div className={clsx('flex animate-fade-up gap-3', isUser && 'flex-row-reverse')}>
      {isUser ? (
        <Avatar name={userName} size="sm" />
      ) : (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-400/10 text-brand-400">
          <Bot className="size-4" aria-hidden="true" />
        </span>
      )}
      <div
        className={clsx(
          'max-w-[85%] rounded-2xl px-4 py-3',
          isUser ? 'rounded-tr-sm bg-brand-400 text-sm text-ink-950' : 'rounded-tl-sm border border-line bg-surface',
        )}
      >
        {isUser ? <p className="whitespace-pre-wrap">{message.content}</p> : <FormattedText text={message.content} />}
      </div>
    </div>
  );
}

/**
 * Chat with the AI coach. Members' conversations are saved; non-members get one-off answers.
 * The parent remounts the panel (with a new `key`) to switch conversations.
 */
export function ChatPanel({ conversationId, initialMessages = [], onConversationChange, suggestions = [], className }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState(initialMessages);
  const [activeId, setActiveId] = useState(conversationId ?? null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  // Block body on purpose: newer browsers return a Promise from scrollIntoView, which must not be returned to React.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, sending]);

  const send = async (text) => {
    const message = text.trim();
    if (!message || sending) return;
    setInput('');
    setMessages((current) => [...current, { role: 'user', content: message }]);
    setSending(true);
    try {
      const result = await aiService.chat(message, activeId ?? undefined);
      setMessages((current) => [...current, { role: 'assistant', content: result.reply }]);
      if (result.conversationId && result.conversationId !== activeId) {
        setActiveId(result.conversationId);
        onConversationChange?.(result.conversationId);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
      setMessages((current) => current.slice(0, -1));
      setInput(message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={clsx('flex min-h-0 flex-col', className)}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5" aria-live="polite">
        {messages.length === 0 && (
          <div className="py-8 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-400/10 text-brand-400">
              <Bot className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-3 font-semibold text-fg">Ask your FitHub coach</p>
            <p className="mt-1 text-sm text-muted">Training, nutrition, recovery — anything fitness.</p>
            {suggestions.length > 0 && (
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    className="rounded-full border border-line bg-surface px-3.5 py-2 text-sm text-fg-soft transition-colors hover:border-brand-400 hover:text-fg"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {messages.map((message, index) => (
          <Message key={index} message={message} userName={user?.name ?? 'You'} />
        ))}
        {sending && (
          <div className="flex gap-3">
            <span className="flex size-8 items-center justify-center rounded-full bg-brand-400/10 text-brand-400">
              <Bot className="size-4" aria-hidden="true" />
            </span>
            <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm border border-line bg-surface px-4 py-3" aria-label="Coach is typing">
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-2 animate-bounce rounded-full bg-ink-400" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
        className="flex items-end gap-2 border-t border-line bg-surface p-3"
      >
        <label htmlFor="coach-message" className="sr-only">
          Message the coach
        </label>
        <textarea
          id="coach-message"
          rows={1}
          value={input}
          maxLength={2000}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              send(input);
            }
          }}
          placeholder="Ask about workouts, meals, recovery…"
          className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-line-strong px-3.5 py-2.5 text-base focus:border-brand-600 focus:ring-2 focus:ring-brand-300/60 focus:outline-none sm:text-sm"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          aria-label="Send message"
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-400 text-ink-950 transition-colors hover:bg-brand-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <SendHorizontal className="size-5" aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
