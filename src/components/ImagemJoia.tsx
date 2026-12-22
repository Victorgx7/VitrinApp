import { useState } from 'react';
import { Gem } from 'lucide-react';

interface ImagemJoiaProps {
  src?: string;
  alt: string;
  className?: string;
  iconeClassName?: string;
}

export function ImagemJoia({
  src,
  alt,
  className = 'h-12 w-12',
  iconeClassName = 'h-5 w-5',
}: ImagemJoiaProps) {
  const [falhou, setFalhou] = useState(false);

  if (!src || falhou) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-onyx border border-hairline text-silver select-none overflow-hidden ${className}`}
      >
        <Gem className={iconeClassName} strokeWidth={1.25} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFalhou(true)}
      className={`object-cover bg-onyx ${className}`}
    />
  );
}
