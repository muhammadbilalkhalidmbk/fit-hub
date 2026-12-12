import { clsx } from 'clsx';
import { ImageIcon } from 'lucide-react';
import { useState } from 'react';

const PLACEHOLDER_TONES = {
  dark: 'bg-gradient-to-br from-ink-800 to-ink-950 text-brand-400',
  light: 'bg-gradient-to-br from-surface-2 to-surface-3 text-muted',
};

/** An image that falls back to a branded placeholder when missing or broken. */
export function Media({ src, alt, icon: Icon = ImageIcon, tone = 'dark', className, iconClassName = 'size-10' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div role="img" aria-label={alt} className={clsx('flex items-center justify-center', PLACEHOLDER_TONES[tone], className)}>
        <Icon className={iconClassName} strokeWidth={1.5} aria-hidden="true" />
      </div>
    );
  }

  return <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} className={clsx('object-cover', className)} />;
}

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

/** Round profile picture, or the person's initials. */
export function Avatar({ src, name, size = 'md', className }) {
  const [failed, setFailed] = useState(false);
  const sizes = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-16 text-lg', xl: 'size-24 text-2xl' };

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className={clsx('shrink-0 rounded-full object-cover', sizes[size], className)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-ink-900 font-semibold text-brand-400',
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
