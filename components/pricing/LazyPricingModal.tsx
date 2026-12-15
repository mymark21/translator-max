'use client';

import dynamic from 'next/dynamic';
import { useSubscription } from '../../contexts/SubscriptionContext';

const PricingModal = dynamic(() => import('./PricingModal'), { ssr: false });

export default function LazyPricingModal() {
  const { pricingModalOpen } = useSubscription();
  if (!pricingModalOpen) return null;
  return <PricingModal />;
}
