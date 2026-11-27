import React, { memo } from 'react';
import { HomeFooter } from '@/core/shell/components/HomeFooter';
import { useAppNavigation } from '@/core/shell/hooks/useAppNavigation';
interface ModalNavigationProps { onClose: () => void; }
export const ModalNavigation = memo(function ModalNavigation({ onClose }: ModalNavigationProps) {
  const navigation = useAppNavigation(onClose);
  return <HomeFooter active="community" onHome={navigation.home} onSound={navigation.sound} onCommunity={navigation.community} onAccount={navigation.account}/>;
});
