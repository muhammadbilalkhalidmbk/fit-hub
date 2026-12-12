import { useQuery } from '@tanstack/react-query';
import { Clock, ShieldCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Alert } from '../components/ui/Feedback';
import { Input, Select, Textarea } from '../components/ui/FormField';
import { ImageUpload } from '../components/ui/ImageUpload';
import { PageHeader } from '../components/ui/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useApiMutation } from '../hooks/useApiMutation';
import { useForm } from '../hooks/useForm';
import { AVAILABILITY_OPTIONS } from '../lib/constants';
import { authService } from '../services/auth.service';
import { gymService } from '../services/gym.service';
import { sellerService } from '../services/seller.service';
import { trainerService } from '../services/trainer.service';

function ApprovalNotice({ approved, kind }) {
  return approved ? (
    <Alert tone="success" icon={ShieldCheck} title={`Your ${kind} is approved`}>
      {kind === 'trainer profile' ? 'Members can find and book you.' : 'Your products are visible in the shop.'}
    </Alert>
  ) : (
    <Alert tone="warning" icon={Clock} title={`Your ${kind} is awaiting approval`}>
      An admin will review it shortly. You can keep editing your details in the meantime.
    </Alert>
  );
}

function TrainerProfileCard({ profile }) {
  const { updateSession } = useAuth();
  const gyms = useQuery({ queryKey: ['gyms', {}], queryFn: () => gymService.list() });
  const form = useForm({
    specialization: profile.specialization,
    experienceYears: profile.experienceYears,
    hourlyRate: profile.hourlyRate,
    availability: profile.availability,
    gym: profile.gym?._id ?? '',
    bio: profile.bio,
    image: null,
  });
  const save = useApiMutation(trainerService.updateMine, {
    form,
    invalidate: [['trainers']],
    successMessage: 'Coaching profile saved',
    onSuccess: (updated) => updateSession({ profile: updated }),
  });

  return (
    <Card title="Coaching profile" description="This is what members see on your public profile.">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate(form.values);
        }}
        className="grid gap-6 md:grid-cols-[160px_1fr]"
      >
        <ImageUpload label="Photo" shape="circle" currentUrl={profile.image} onChange={(file) => form.setValue('image', file)} />
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Specialization" required {...form.register('specialization')} />
            <Select
              label="Home gym"
              placeholder="Independent / none"
              options={(gyms.data ?? []).map((g) => ({ value: g._id, label: `${g.name} · ${g.city}` }))}
              {...form.register('gym')}
            />
            <Input label="Years of experience" type="number" min="0" required {...form.register('experienceYears')} />
            <Input label="Hourly rate (PKR)" type="number" min="500" required {...form.register('hourlyRate')} />
            <Select label="Session types" options={AVAILABILITY_OPTIONS} {...form.register('availability')} className="sm:col-span-2" />
          </div>
          <Textarea label="Bio" required rows={5} {...form.register('bio')} />
          <div className="flex justify-end">
            <Button type="submit" variant="dark" loading={save.isPending}>
              Save profile
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}

function SellerBusinessCard({ profile }) {
  const { updateSession } = useAuth();
  const form = useForm({
    businessName: profile.businessName,
    businessPhone: profile.businessPhone,
    businessAddress: profile.businessAddress,
  });
  const save = useApiMutation(sellerService.updateMine, {
    form,
    successMessage: 'Business details saved',
    onSuccess: (updated) => updateSession({ profile: updated }),
  });

  return (
    <Card title="Business details" description="Shown to customers on your products.">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate(form.values);
        }}
        className="space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Business name" required {...form.register('businessName')} />
          <Input label="Business phone" type="tel" required {...form.register('businessPhone')} />
        </div>
        <Textarea label="Business address" required rows={2} {...form.register('businessAddress')} />
        <div className="flex justify-end">
          <Button type="submit" variant="dark" loading={save.isPending}>
            Save details
          </Button>
        </div>
      </form>
    </Card>
  );
}

function AccountCard() {
  const { user, updateSession } = useAuth();
  const form = useForm({ name: user.name, email: user.email, phone: user.phone });
  const save = useApiMutation(authService.updateMe, {
    form,
    successMessage: 'Account details saved',
    onSuccess: (updated) => updateSession({ user: updated }),
  });

  return (
    <Card title="Account details">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate(form.values);
        }}
        className="space-y-4"
      >
        <Input label="Full name" required autoComplete="name" {...form.register('name')} />
        <Input label="Email" type="email" required autoComplete="email" {...form.register('email')} />
        <Input label="Phone" type="tel" required autoComplete="tel" {...form.register('phone')} />
        <div className="flex justify-end">
          <Button type="submit" variant="dark" loading={save.isPending}>
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

function PasswordCard() {
  const form = useForm({ currentPassword: '', newPassword: '' });
  const save = useApiMutation(authService.changePassword, {
    form,
    successMessage: 'Password updated',
    onSuccess: () => form.reset(),
  });

  return (
    <Card title="Change password">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate(form.values);
        }}
        className="space-y-4"
      >
        <Input label="Current password" type="password" required autoComplete="current-password" {...form.register('currentPassword')} />
        <Input label="New password" type="password" required autoComplete="new-password" hint="At least 6 characters" {...form.register('newPassword')} />
        <div className="flex justify-end">
          <Button type="submit" variant="dark" loading={save.isPending}>
            Update password
          </Button>
        </div>
      </form>
    </Card>
  );
}

/** Profile settings for every role; trainers and sellers also edit their public details. */
export default function ProfilePage() {
  const { user, profile } = useAuth();

  return (
    <>
      <PageHeader title="Profile settings" description="Manage your account and how others see you." />
      <div className="stagger space-y-6">
        {user.role === 'trainer' && profile && (
          <>
            <ApprovalNotice approved={profile.isApproved} kind="trainer profile" />
            <TrainerProfileCard profile={profile} />
          </>
        )}
        {user.role === 'seller' && profile && (
          <>
            <ApprovalNotice approved={profile.isApproved} kind="store" />
            <SellerBusinessCard profile={profile} />
          </>
        )}
        <div className="grid gap-6 lg:grid-cols-2">
          <AccountCard />
          <PasswordCard />
        </div>
      </div>
    </>
  );
}
