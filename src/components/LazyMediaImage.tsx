import React, {useEffect, useRef, useState} from 'react';
import {Moon} from 'lucide-react';
import {getMediaDataUrl} from '../lib/firestoreService';

interface LazyMediaImageProps {
  mediaId: string;
  alt: string;
  className?: string;
  eager?: boolean;
}

export const LazyMediaImage: React.FC<LazyMediaImageProps> = ({
  mediaId,
  alt,
  className = '',
  eager = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(eager);
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (eager) {
      setInView(true);
      return;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      {rootMargin: '220px'},
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [eager]);

  useEffect(() => {
    let active = true;
    if (!mediaId) {
      setSrc(null);
      setFailed(false);
      return;
    }
    if (!inView) return;
    setSrc(null);
    setFailed(false);
    getMediaDataUrl(mediaId).then((url) => {
      if (!active) return;
      if (url) {
        setSrc(url);
      } else {
        setFailed(true);
      }
    });
    return () => {
      active = false;
    };
  }, [inView, mediaId]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-gradient-to-br from-[#C1DBE8]/55 via-[#FFFDF7] to-[#FFF1B8]/55 dark:from-[#2F2322] dark:via-[#261B1A] dark:to-[#1E2A32] ${className}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-opacity duration-300"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#43302E]/45 dark:text-[#C1DBE8]/50">
          <Moon className="w-7 h-7 mb-1.5" strokeWidth={1.5} />
          <span className="text-xs truncate max-w-full">{alt}</span>
        </div>
      )}
    </div>
  );
};
