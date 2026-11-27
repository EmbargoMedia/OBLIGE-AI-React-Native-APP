const { withAndroidManifest, withInfoPlist } = require('expo/config-plugins');

const IOS_QUERY_SCHEMES = [
  'x-apple-health',
  'kakaotalk',
  'kakaolink',
  'kakaoplus',
  'kakaokompassauth',
  'naversearchapp',
  'naversearchthirdlogin',
  'whatsapp',
  'whatsapp-smb',
  'weixin',
  'weixinULAPI',
  'wechat',
  'weixinURLParamsAPI',
];

const ANDROID_QUERY_SCHEMES = [
  'https',
  'kakaotalk',
  'kakaolink',
  'kakaoplus',
  'naversearchapp',
  'whatsapp',
  'weixin',
  'wechat',
];

const ANDROID_QUERY_PACKAGES = [
  'com.kakao.talk',
  'com.nhn.android.search',
  'com.whatsapp',
  'com.tencent.mm',
];

function validWeChatAppId(raw) {
  const value = typeof raw === 'string' ? raw.trim() : '';
  return /^wx[A-Za-z0-9]{8,32}$/.test(value) ? value : '';
}

module.exports = function withCommunicationSchemes(config) {
  config = withInfoPlist(config, modConfig => {
    const existing = Array.isArray(modConfig.modResults.LSApplicationQueriesSchemes)
      ? modConfig.modResults.LSApplicationQueriesSchemes
      : [];
    modConfig.modResults.LSApplicationQueriesSchemes = Array.from(
      new Set([...existing, ...IOS_QUERY_SCHEMES]),
    );

    const wechatAppId = validWeChatAppId(process.env.EXPO_PUBLIC_WECHAT_APP_ID);
    if (wechatAppId) {
      const urlTypes = Array.isArray(modConfig.modResults.CFBundleURLTypes)
        ? modConfig.modResults.CFBundleURLTypes
        : [];
      const alreadyRegistered = urlTypes.some(
        entry => Array.isArray(entry.CFBundleURLSchemes) && entry.CFBundleURLSchemes.includes(wechatAppId),
      );
      if (!alreadyRegistered) {
        urlTypes.push({
          CFBundleTypeRole: 'Editor',
          CFBundleURLName: 'weixin',
          CFBundleURLSchemes: [wechatAppId],
        });
      }
      modConfig.modResults.CFBundleURLTypes = urlTypes;
    }

    return modConfig;
  });

  config = withAndroidManifest(config, modConfig => {
    const manifest = modConfig.modResults.manifest;
    if (!Array.isArray(manifest.queries)) {
      manifest.queries = [{}];
    }
    const queryRoot = manifest.queries[0];

    const intents = Array.isArray(queryRoot.intent) ? queryRoot.intent : [];
    const existingSchemes = new Set(
      intents.flatMap(intent =>
        (Array.isArray(intent.data) ? intent.data : [])
          .map(data => data?.$?.['android:scheme'])
          .filter(Boolean),
      ),
    );

    for (const scheme of ANDROID_QUERY_SCHEMES) {
      if (!existingSchemes.has(scheme)) {
        intents.push({
          action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
          category: [{ $: { 'android:name': 'android.intent.category.BROWSABLE' } }],
          data: [{ $: { 'android:scheme': scheme } }],
        });
        existingSchemes.add(scheme);
      }
    }
    queryRoot.intent = intents;

    const packages = Array.isArray(queryRoot.package) ? queryRoot.package : [];
    const existingPkgs = new Set(
      packages.map(pkg => pkg?.$?.['android:name']).filter(Boolean),
    );
    for (const pkgName of ANDROID_QUERY_PACKAGES) {
      if (!existingPkgs.has(pkgName)) {
        packages.push({ $: { 'android:name': pkgName } });
        existingPkgs.add(pkgName);
      }
    }
    queryRoot.package = packages;

    return modConfig;
  });

  return config;
};
