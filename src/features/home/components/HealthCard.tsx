import React, { memo } from 'react';
import { PhotoCard } from '@/features/home/components/PhotoCard';
import type { HomePhoto } from '@/features/home/services/homeService';

interface HealthCardProps {
  label: string;
  photo: HomePhoto;
  selected: boolean;
  onPress: () => void;
}

export const HealthCard = memo(function HealthCard(props: HealthCardProps) {
  return <PhotoCard {...props} />;
});
