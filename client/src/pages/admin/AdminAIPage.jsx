import { useQuery } from '@tanstack/react-query';
import { Activity, RefreshCw } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorState, PageLoader } from '../../components/ui/Feedback';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table, TBody, Td, Th } from '../../components/ui/Table';
import { formatDateTime } from '../../lib/format';
import { aiService } from '../../services/ai.service';

function ProviderStatus({ provider }) {
  if (!provider.enabled) return <Badge>Not configured</Badge>;
  if (provider.circuit === 'open') return <Badge tone="danger">Paused (circuit open)</Badge>;
  if (provider.consecutiveFailures > 0) return <Badge tone="warning">Degraded</Badge>;
  return <Badge tone="success">Healthy</Badge>;
}

/** AI provider health and usage monitoring (admin only). */
export default function AdminAIPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['ai', 'admin', 'health'],
    queryFn: aiService.health,
    refetchInterval: 30_000,
  });

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const usage = Object.fromEntries(data.last24h.byProvider.map((row) => [row._id, row]));

  return (
    <>
      <PageHeader
        title="AI monitoring"
        description="Provider health since the last server start, and usage over the last 24 hours."
        actions={
          <Button variant="secondary" icon={RefreshCw} loading={isFetching} onClick={() => refetch()}>
            Refresh
          </Button>
        }
      />

      <Card title="Providers" description="Requests fall back in this order: Gemini → Groq → OpenRouter (free models only)." padded={false}>
        <Table>
          <thead>
            <tr>
              <Th>Provider</Th>
              <Th>Status</Th>
              <Th>Models</Th>
              <Th align="right">Requests (24h)</Th>
              <Th align="right">Success rate</Th>
              <Th align="right">Avg latency</Th>
              <Th>Last error</Th>
            </tr>
          </thead>
          <TBody>
            {data.providers.map((provider) => {
              const row = usage[provider.name];
              return (
                <tr key={provider.name}>
                  <Td className="font-semibold text-fg capitalize">{provider.name}</Td>
                  <Td>
                    <ProviderStatus provider={provider} />
                  </Td>
                  <Td className="max-w-64 text-xs">
                    <p className="truncate" title={provider.textModels.join(', ')}>Text: {provider.textModels.join(', ') || '—'}</p>
                    <p className="truncate" title={provider.visionModels.join(', ')}>Vision: {provider.visionModels.join(', ') || '—'}</p>
                    {provider.keys && (
                      <p className="mt-1 font-medium text-fg-soft">
                        API keys: {provider.keys.filter((k) => k.available).length} of {provider.keys.length} available
                        {provider.keys.some((k) => !k.available) && (
                          <span className="block font-normal text-amber-300">
                            Resting: {provider.keys.filter((k) => !k.available).map((k) => `${k.key} until ${formatDateTime(k.restingUntil)}`).join(', ')}
                          </span>
                        )}
                      </p>
                    )}
                  </Td>
                  <Td align="right">{row?.requests ?? 0}</Td>
                  <Td align="right">{row ? `${Math.round((row.successes / row.requests) * 100)}%` : '—'}</Td>
                  <Td align="right">{row ? `${(row.avgLatencyMs / 1000).toFixed(1)} s` : '—'}</Td>
                  <Td className="max-w-72 text-xs">
                    {provider.lastError ? (
                      <>
                        <p className="truncate text-red-400" title={provider.lastError}>{provider.lastError}</p>
                        <p className="text-muted">{formatDateTime(provider.lastErrorAt)}</p>
                      </>
                    ) : (
                      '—'
                    )}
                  </Td>
                </tr>
              );
            })}
          </TBody>
        </Table>
      </Card>

      <Card title="Successful requests by feature (24h)" className="mt-6">
        {data.last24h.byTask.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted">
            <Activity className="size-4" aria-hidden="true" /> No AI usage in the last 24 hours.
          </p>
        ) : (
          <ul className="stagger grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.last24h.byTask.map((task) => (
              <li key={task._id} className="rounded-xl bg-surface-2 p-3">
                <p className="text-xs text-muted capitalize">{task._id.replace(/_/g, ' ')}</p>
                <p className="text-xl font-semibold text-fg">{task.requests}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
