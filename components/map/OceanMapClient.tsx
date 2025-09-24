'use client';

import dynamic from 'next/dynamic';
import React from 'react';

// Lazy-load the real client map. This ensures it only runs in the browser.
const DynamicOceanMap = dynamic(() => import('./OceanMap'), {
  ssr: false,
  loading: () => (
    <div className="h-72 md:h-96 w-full grid place-items-center rounded-xl border border-white/10 bg-white/5 text-white/70">
      Loading interactive map…
    </div>
  ),
});

// If you have a props type in OceanMap, you can re-export it and use it here.
// For now we accept any to avoid type coupling.
export type OceanMapClientProps = any;

export default function OceanMapClient(props: OceanMapClientProps) {
  // IMPORTANT: Only pass plain serializable props (no classes/functions).
  return <DynamicOceanMap {...props} />;
}