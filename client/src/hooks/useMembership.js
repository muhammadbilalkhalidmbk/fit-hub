import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { subscriptionService } from '../services/subscription.service';

/** The logged-in customer's membership state (`current` is null when none is active). */
export function useMembership() {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: ['subscriptions', 'mine'],
    queryFn: subscriptionService.mine,
    enabled: user?.role === 'customer',
  });

  return {
    ...query,
    current: query.data?.current ?? null,
    subscriptions: query.data?.subscriptions ?? [],
    pending: query.data?.subscriptions.find((s) => s.status === 'pending') ?? null,
  };
}
