import { useContext } from 'react';
import { ArticleActivityContext } from '@/features/community/contexts/ArticleActivityContext';
export function useArticleActivity() {
  const context = useContext(ArticleActivityContext);
  if (!context) throw new Error('useArticleActivity must be used within ArticleActivityProvider');
  return context;
}
