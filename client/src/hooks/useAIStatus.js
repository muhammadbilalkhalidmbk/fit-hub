import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { aiService } from '../services/ai.service';

/**
 * The AI access level as decided by the server: "guest", "basic" or "member".
 * The UI only uses this to show/hide things — the API enforces it.
 */
export function useAIStatus() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['ai', 'status', user?._id ?? 'guest'],
    queryFn: aiService.status,
    staleTime: 30_000,
  });
  return {
    ...query,
    tier: query.data?.tier ?? (user ? 'basic' : 'guest'),
    isMember: query.data?.tier === 'member',
  };
}
