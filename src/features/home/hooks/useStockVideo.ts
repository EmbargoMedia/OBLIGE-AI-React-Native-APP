import { useCallback, useEffect, useState } from 'react';
import { useVideoPlayer } from 'expo-video';

export function useStockVideo(uri: string) {
  const player = useVideoPlayer(uri, (instance) => {
    instance.loop = true;
    instance.muted = true;
    instance.play();
  });
  const [status, setStatus] = useState(player.status);
  const [error, setError] = useState('');
  useEffect(() => {
    setStatus(player.status);
    const subscription = player.addListener('statusChange', (event) => {
      setStatus(event.status);
      setError(event.status === 'error' ? '영상을 불러오지 못했습니다. 네트워크 연결을 확인한 뒤 다시 열어주세요.' : '');
    });
    return () => subscription.remove();
  }, [player]);
  const pause = useCallback(() => player.pause(), [player]);
  return { player, status, error, pause };
}
