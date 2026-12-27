import { useEffect, useState } from 'react';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

export interface NetworkQuality {
  /** True when user enabled Data Saver or is on 2g/slow-2g. */
  constrained: boolean;
  /** True on pointer devices that support real hover interactions. */
  canHover: boolean;
}

function readConstrained(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  if (!conn) return false;
  if (conn.saveData) return true;
  return conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g';
}

function readCanHover(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

export function useNetworkQuality(): NetworkQuality {
  const [constrained, setConstrained] = useState<boolean>(readConstrained);
  const [canHover, setCanHover] = useState<boolean>(readCanHover);

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
    const onChange = () => setConstrained(readConstrained());
    conn?.addEventListener?.('change', onChange);

    const mq = window.matchMedia?.('(hover: hover) and (pointer: fine)');
    const onHoverChange = () => setCanHover(Boolean(mq?.matches));
    mq?.addEventListener?.('change', onHoverChange);

    return () => {
      conn?.removeEventListener?.('change', onChange);
      mq?.removeEventListener?.('change', onHoverChange);
    };
  }, []);

  return { constrained, canHover };
}
