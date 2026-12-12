import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormField';
import { ImageUpload } from '../../components/ui/ImageUpload';
import { useAuth } from '../../context/AuthContext';
import { useApiMutation } from '../../hooks/useApiMutation';
import { useForm } from '../../hooks/useForm';
import { AVAILABILITY_OPTIONS, ROLE_HOME } from '../../lib/constants';
import { authService } from '../../services/auth.service';
import { gymService } from '../../services/gym.service';

const CONFIG = {
  customer: {
    title: 'Create your member account',
    subtitle: 'Then pick a membership plan to unlock every partner gym.',
    submit: authService.registerCustomer,
    initial: {},
  },
  trainer: {
    title: 'Apply as a trainer',
    subtitle: 'Your profile goes live once an admin approves it.',
    submit: authService.registerTrainer,
    initial: { specialization: '', experienceYears: '', hourlyRate: '', availability: 'both', gym: '', bio: '', image: null },
  },
  seller: {
    title: 'Open your FitHub store',
    subtitle: 'You can add products once an admin approves your store.',
    submit: authService.registerSeller,
    initial: { businessName: '', businessPhone: '', businessAddress: '' },
  },
};

function TrainerFields({ form }) {
  const gyms = useQuery({ queryKey: ['gyms', {}], queryFn: () => gymService.list() });
  return (
    <fieldset className="space-y-4 border-t border-line pt-6">
      <legend className="pb-2 text-sm font-semibold text-fg">Coaching profile</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Specialization" required placeholder="e.g. Strength & Conditioning" {...form.register('specialization')} />
        <Select
          label="Home gym"
          placeholder="Independent / none"
          options={(gyms.data ?? []).map((g) => ({ value: g._id, label: `${g.name} · ${g.city}` }))}
          {...form.register('gym')}
        />
        <Input label="Years of experience" type="number" min="0" max="50" required {...form.register('experienceYears')} />
        <Input label="Hourly rate (PKR)" type="number" min="500" required {...form.register('hourlyRate')} />
        <Select label="Session types" options={AVAILABILITY_OPTIONS} {...form.register('availability')} className="sm:col-span-2" />
      </div>
      <Textarea
        label="Bio"
        required
        rows={4}
        hint="At least 30 characters: certifications, experience, training style."
        {...form.register('bio')}
      />
      <ImageUpload label="Profile photo" hint="A clear, friendly headshot gets more bookings." onChange={(file) => form.setValue('image', file)} error={form.errors.image} />
    </fieldset>
  );
}

function SellerFields({ form }) {
  return (
    <fieldset className="space-y-4 border-t border-line pt-6">
      <legend className="pb-2 text-sm font-semibold text-fg">Business details</legend>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Business name" required {...form.register('businessName')} />
        <Input label="Business phone" type="tel" required {...form.register('businessPhone')} />
      </div>
      <Textarea label="Business address" required rows={2} {...form.register('businessAddress')} />
    </fieldset>
  );
}

export default function RegisterFormPage() {
  const { role } = useParams();
  const config = CONFIG[role];
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const form = useForm({ name: '', email: '', phone: '', password: '', ...config?.initial });

  const register = useApiMutation(config?.submit ?? (() => Promise.reject()), {
    form,
    onSuccess: (session) => {
      setSession(session);
      toast.success(
        role === 'customer' ? 'Welcome to FitHub!' : 'Application received! An admin will review it shortly.',
      );
      navigate(role === 'customer' ? '/membership' : ROLE_HOME[role], { replace: true });
    },
  });

  if (!config) return <Navigate to="/register" replace />;

  return (
    <AuthLayout title={config.title} subtitle={config.subtitle} wide={role !== 'customer'}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          register.mutate(form.values);
        }}
        className="space-y-6"
        noValidate
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Full name" autoComplete="name" required {...form.register('name')} className={role === 'customer' ? 'sm:col-span-2' : ''} />
          <Input label="Phone" type="tel" autoComplete="tel" required placeholder="+92 300 1234567" {...form.register('phone')} className={role === 'customer' ? 'sm:col-span-2' : ''} />
          <Input label="Email" type="email" autoComplete="email" required {...form.register('email')} className="sm:col-span-2" />
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            hint="At least 6 characters"
            {...form.register('password')}
            className="sm:col-span-2"
          />
        </div>

        {role === 'trainer' && <TrainerFields form={form} />}
        {role === 'seller' && <SellerFields form={form} />}

        <Button type="submit" size="lg" variant="dark" className="w-full" loading={register.isPending}>
          {role === 'customer' ? 'Create account' : 'Submit application'}
        </Button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link to="/register" className="inline-flex items-center gap-1.5 text-fg-soft hover:text-fg">
          <ArrowLeft className="size-4" aria-hidden="true" /> Other account types
        </Link>
        <span className="text-fg-soft">
          Have an account?{' '}
          <Link to="/login" className="font-semibold text-fg underline-offset-4 hover:underline">
            Log in
          </Link>
        </span>
      </div>
    </AuthLayout>
  );
}
