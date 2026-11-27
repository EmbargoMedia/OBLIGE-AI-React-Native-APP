import React, { memo } from 'react';
import { View, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { useYouTubeEmbed, type YouTubePlayerProps } from '@/shared/hooks/useYouTubeEmbed';
import { YouTubePlayerChrome } from '@/shared/ui/YouTubePlayerChrome';

// A platform-only iframe keeps the native WebView out of the Expo Web bundle.
export const YouTubePlayer = memo(function YouTubePlayer(props: YouTubePlayerProps) {
  const player = useYouTubeEmbed(props);
  return <YouTubePlayerChrome expanded={props.expanded} status={player.status} error={player.error} blocked={player.blocked} onRetry={player.retry} onExternal={() => void player.openExternal()}>
    <View style={styles.frame}><iframe key={player.html} ref={player.frameRef} title={`YouTube 영상: ${props.title}`} srcDoc={player.html}
      allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
      onError={player.fail} style={{ width: '100%', height: '100%', border: 0, backgroundColor: theme.colors.background }}/></View>
  </YouTubePlayerChrome>;
});
const styles = StyleSheet.create({ frame: { flex: 1, width: '100%', height: '100%', backgroundColor: theme.colors.background } });
