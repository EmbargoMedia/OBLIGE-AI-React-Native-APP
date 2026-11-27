import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ArticleScreen } from '@/features/community/components/ArticleScreen';
export function ArticleRoute() {
  const params = useLocalSearchParams<{ id?: string; slug?: string; banner?: string }>();
  const contentKey = `${params.id ?? ''}:${params.slug ?? ''}:${params.banner ?? ''}`;
  return <ArticleScreen key={contentKey}/>;
}
export default ArticleRoute;
