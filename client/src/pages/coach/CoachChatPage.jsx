import { useQuery, useQueryClient } from '@tanstack/react-query';
import { clsx } from 'clsx';
import { MessageSquarePlus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ChatPanel } from '../../components/ai/ChatPanel';
import { AIDisclaimer } from '../../components/ai/MacroMeter';
import { MemberGate } from '../../components/ai/MemberGate';
import { Button, IconButton } from '../../components/ui/Button';
import { PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { useConfirm } from '../../context/ConfirmContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { formatDate } from '../../lib/format';
import { aiService } from '../../services/ai.service';

const SUGGESTIONS = ['What should I eat after my workout?', 'How do I break a weight-loss plateau?', 'Adjust my plan for a busy week'];

function SelectedChat({ id, onCreated }) {
  const conversation = useQuery({ queryKey: ['ai', 'conversation', id], queryFn: () => aiService.conversation(id), enabled: Boolean(id) });
  if (id && conversation.isLoading) return <PageLoader className="min-h-full" />;
  return (
    <ChatPanel
      key={id ?? 'new'}
      className="h-full"
      conversationId={id}
      initialMessages={conversation.data?.messages ?? []}
      onConversationChange={onCreated}
      suggestions={SUGGESTIONS}
    />
  );
}

function Chat() {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const [selected, setSelected] = useState(null);
  // Bumped only when the member picks a different chat, so a new chat's first reply isn't wiped.
  const [panelKey, setPanelKey] = useState(0);
  const conversations = useQuery({ queryKey: ['ai', 'conversations'], queryFn: aiService.conversations });

  const open = (id) => {
    setSelected(id);
    setPanelKey((k) => k + 1);
  };
  const remove = useApiMutation(aiService.deleteConversation, {
    invalidate: [['ai', 'conversations']],
    successMessage: 'Conversation deleted',
    onSuccess: (_data, id) => id === selected && open(null),
  });

  return (
    <div className="grid h-[calc(100dvh-13rem)] min-h-[30rem] overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-sm lg:grid-cols-[260px_1fr]">
      <aside className="hidden flex-col border-r border-line bg-surface lg:flex">
        <div className="border-b border-line p-3">
          <Button icon={MessageSquarePlus} className="w-full" onClick={() => open(null)}>
            New chat
          </Button>
        </div>
        <ul className="flex-1 space-y-1 overflow-y-auto p-2">
          {(conversations.data ?? []).map((c) => (
            <li key={c._id} className="group flex items-center gap-1">
              <button
                type="button"
                onClick={() => open(c._id)}
                className={clsx(
                  'min-w-0 flex-1 rounded-lg px-3 py-2 text-left transition-colors',
                  selected === c._id ? 'bg-surface-3 text-fg' : 'text-fg-soft hover:bg-surface-2',
                )}
              >
                <span className="block truncate text-sm font-medium">{c.title}</span>
                <span className="text-xs text-muted">{formatDate(c.updatedAt)}</span>
              </button>
              <IconButton
                icon={Trash2}
                size="sm"
                variant="danger-ghost"
                label={`Delete ${c.title}`}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100"
                onClick={async () => {
                  if (await confirm({ title: 'Delete this conversation?', confirmLabel: 'Delete', tone: 'danger' })) remove.mutate(c._id);
                }}
              />
            </li>
          ))}
          {conversations.data?.length === 0 && <li className="px-3 py-2 text-sm text-muted">No conversations yet.</li>}
        </ul>
      </aside>
      <div className="flex min-h-0 flex-col">
        <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-2.5 lg:hidden">
          <span className="text-sm font-medium text-fg-soft">Coach chat</span>
          <Button size="sm" variant="secondary" icon={MessageSquarePlus} onClick={() => open(null)}>
            New
          </Button>
        </div>
        <div className="min-h-0 flex-1" key={panelKey}>
          <SelectedChat
            id={selected}
            onCreated={() => queryClient.invalidateQueries({ queryKey: ['ai', 'conversations'] })}
          />
        </div>
      </div>
    </div>
  );
}

export default function CoachChatPage() {
  return (
    <>
      <PageHeader title="Coach chat" description="Personal answers based on your profile, plans and progress." />
      <MemberGate title="Your personal AI coach" description="Members chat with a coach that knows their goals, targets, allergies and progress.">
        <Chat />
        <div className="mt-3">
          <AIDisclaimer />
        </div>
      </MemberGate>
    </>
  );
}
