import { Crown, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useMembership } from '../../hooks/useMembership';
import { formatDate } from '../../lib/format';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Feedback';

/** Tells members whether their membership covers this page's features. */
export function MembershipBanner({ activeText, inactiveText }) {
  const { user } = useAuth();
  const { current, isLoading } = useMembership();

  if (user && user.role !== 'customer') return null;
  if (isLoading) return null;

  if (current) {
    return (
      <Alert tone="success" icon={ShieldCheck} title={`${current.planSnapshot.name} membership active`}>
        {activeText} Valid until {formatDate(current.endDate)}.
      </Alert>
    );
  }

  return (
    <Alert
      tone="info"
      icon={Crown}
      title="Unlock everything with a membership"
      action={
        <Button to="/membership" size="sm" variant="dark">
          View plans
        </Button>
      }
    >
      {inactiveText}
    </Alert>
  );
}
