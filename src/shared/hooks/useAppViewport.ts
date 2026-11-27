import { useEffect, useState } from 'react';
import { Dimensions } from 'react-native';
export function useAppViewport() {
  const [dimensions, setDimensions] = useState({ width: 375, height: 667, fontScale: 1 });
  useEffect(() => {
    const update = () => { const next = Dimensions.get('window'); setDimensions({ width: Math.max(1, next.width || 375), height: Math.max(1, next.height || 667), fontScale: Math.max(1, next.fontScale || 1) }); };
    update(); const subscription = Dimensions.addEventListener('change', update);
    return () => subscription.remove();
  }, []);
  return dimensions;
}
