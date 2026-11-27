import * as Application from 'expo-application';
import { theme } from '@/shared/theme/theme';

export type YouTubeEmbedEvent = { channel: string; type: 'ready' | 'playing' | 'blocked' | 'error' | 'time'; value?: number };
export interface YouTubeEmbedOptions { videoId: string; autoplay: boolean; startSeconds?: number; }

export function getYouTubeBaseUrl(): string {
  const appId = Application.applicationId;
  if (appId && /^[A-Za-z0-9.-]+$/.test(appId)) return `https://${appId.toLowerCase()}/`;
  return `${(process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://lhmzttszeykjhrsghzzj.supabase.co').replace(/\/$/, '')}/`;
}

export function getYouTubeError(code?: number): string {
  if (code === 100) return '삭제되었거나 비공개인 영상입니다.';
  if (code === 101 || code === 150) return '이 영상은 제작자가 앱 안에서의 재생을 허용하지 않았습니다.';
  if (code === 153) return 'YouTube가 앱의 재생 출처를 확인하지 못했습니다. 설치된 앱에서 다시 확인해 주세요.';
  return 'YouTube 영상을 재생하지 못했습니다. 연결 상태와 영상 공개 설정을 확인해 주세요.';
}

export function buildYouTubeDocument(options: YouTubeEmbedOptions, channel: string, native: boolean): string {
  if (!/^[A-Za-z0-9_-]{11}$/.test(options.videoId)) throw new Error('YouTube 영상 ID를 확인해 주세요.');
  const config = JSON.stringify({ videoId: options.videoId, autoplay: options.autoplay, start: Math.max(0, Math.floor(options.startSeconds ?? 0)), channel, native, baseUrl: getYouTubeBaseUrl() });
  // Official YouTube IFrame API; no stream extraction, rehosting or controls overlay.
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><style>html,body,#player{margin:0;width:100%;height:100%;overflow:hidden;background:${theme.colors.background}}</style></head><body><div id="player"></div><script>
  var config=${config}; var player; var timer;
  function emit(type,value){var message={channel:config.channel,type:type,value:value};if(window.ReactNativeWebView){window.ReactNativeWebView.postMessage(JSON.stringify(message));}else{window.parent.postMessage(message,'*');}}
  var origin=config.baseUrl.slice(0,-1);
  if(!config.native){try{origin=new URL(document.referrer).origin;}catch(e){}}
  window.onYouTubeIframeAPIReady=function(){player=new YT.Player('player',{host:'https://www.youtube.com',videoId:config.videoId,width:'100%',height:'100%',playerVars:{autoplay:config.autoplay?1:0,controls:1,playsinline:1,fs:1,rel:0,start:config.start,origin:origin},events:{onReady:function(event){emit('ready');if(config.autoplay){event.target.playVideo();}},onAutoplayBlocked:function(){emit('blocked');},onError:function(event){emit('error',event.data);},onStateChange:function(event){if(event.data===1){emit('playing');}}}});timer=setInterval(function(){if(player&&player.getCurrentTime){emit('time',player.getCurrentTime());}},1000);};
  var script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=function(){emit('error',0);};document.head.appendChild(script);
  window.addEventListener('pagehide',function(){clearInterval(timer);if(player&&player.destroy){player.destroy();}});
  </script></body></html>`;
}
