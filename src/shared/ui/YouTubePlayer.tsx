import React, { memo } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { theme } from '@/shared/theme/theme';
import { useYouTubeEmbed, type YouTubePlayerProps } from '@/shared/hooks/useYouTubeEmbed';
import { YouTubePlayerChrome } from '@/shared/ui/YouTubePlayerChrome';

export const YouTubePlayer = memo(function YouTubePlayer(props: YouTubePlayerProps) {
  const player = useYouTubeEmbed(props);
  return <YouTubePlayerChrome expanded={props.expanded} status={player.status} error={player.error} blocked={player.blocked} onRetry={player.retry} onExternal={() => void player.openExternal()}>
    <WebView key={player.html} source={{ html: player.html, baseUrl: player.baseUrl }} originWhitelist={['*']} style={styles.frame}
      javaScriptEnabled domStorageEnabled allowsInlineMediaPlayback allowsFullscreenVideo mediaPlaybackRequiresUserAction={false}
      scrollEnabled={false} setSupportMultipleWindows={false} mixedContentMode="never"
      onMessage={event => player.onEvent(event.nativeEvent.data)} onError={player.fail} onHttpError={player.fail}
      accessibilityLabel={`YouTube 영상: ${props.title}`}/>
  </YouTubePlayerChrome>;
});
const styles = StyleSheet.create({ frame: { flex: 1, width: '100%', height: '100%', backgroundColor: theme.colors.background } });
