'use client';

import Image, { type ImageProps } from 'next/image';
import { useState } from 'react';

const fallback = '/images/og-banner.jpg';

type Props = Pick<ImageProps, 'alt' | 'className' | 'loading'> & {
  src: string;
  sizes: string;
};

export default function ContentImage({ src, alt, sizes, ...props }: Props) {
  const [failed, setFailed] = useState<string | null>(null);
  const supported = /^\/(?!\/)/.test(src) || src.startsWith('https://cdn.sanity.io/images/');
  const source = supported && src !== failed ? src : fallback;

  return (
    <Image
      {...props}
      fill
      sizes={sizes}
      src={source}
      alt={alt}
      onError={source === fallback ? undefined : () => setFailed(source)}
    />
  );
}
