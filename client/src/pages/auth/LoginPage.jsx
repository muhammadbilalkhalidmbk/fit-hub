import { Eye, EyeOff, LogIn } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormField';
import { useAuth } from '../../context/AuthContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { ROLE_HOME } from '../../lib/constants';
import { authService } from '../../services/auth.service';

/** Seeded demo accounts — only shown in development builds. */
const DEMO_ACCOUNTS = [
  { label: 'Member', email: 'customer@fithub.com', password: 'customer123' },
  { label: 'Trainer', email: 'ahmad@fithub.com', password: 'trainer123' },
  { label: 'Seller', email: 'seller@fitstore.com', password: 'seller123' },
  { label: 'Admin', email: 'admin@fithub.com', password: 'admin123' },
];

/** Only allow redirects to paths inside this app. */
function safeRedirect(value) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : null;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setSession } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm({ email: '', password: '' });

  const login = useApiMutation(authService.login, {
    form,
    onSuccess: (session) => {
      setSession(session);
      toast.success(`Welcome back, ${session.user.name.split(' ')[0]}!`);
      navigate(safeRedirect(searchParams.get('redirect')) ?? ROLE_HOME[session.user.role], { replace: true });
    },
  });

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to manage your membership, sessions and orders.">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          login.mutate(form.values);
        }}
        className="space-y-5"
      >
        <Input label="Email" type="email" autoComplete="email" required {...form.register('email')} />
        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            required
            inputClassName="pr-12"
            {...form.register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute top-7 right-1 flex size-10 items-center justify-center rounded-lg text-muted hover:text-fg"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>
        <Button type="submit" size="lg" variant="dark" className="w-full" icon={LogIn} loading={login.isPending}>
          Log in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-fg-soft">
        New to FitHub?{' '}
        <Link to="/register" className="font-semibold text-fg underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>

      {import.meta.env.DEV && (
        <div className="mt-10 rounded-xl border border-dashed border-line-strong p-4">
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Demo accounts (development only)</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <Button
                key={account.email}
                variant="secondary"
                size="sm"
                onClick={() => form.setValues({ email: account.email, password: account.password })}
              >
                {account.label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
