import type { ConfigContext, ExpoConfig } from "expo/config";

// Values that must not live in the repository come from EAS environment variables at build time:
//   GOOGLE_MAPS_ANDROID_KEY  – Google Maps key, restricted to the inwork Android app (Maps SDK for Android only)
//   GOOGLE_SERVICES_JSON     – Firebase config file (for push notifications on Android), uploaded as a file variable
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  android: {
    ...config.android,
    ...(process.env.GOOGLE_SERVICES_JSON ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON } : {}),
    config: {
      ...(config.android?.config || {}),
      ...(process.env.GOOGLE_MAPS_ANDROID_KEY ? { googleMaps: { apiKey: process.env.GOOGLE_MAPS_ANDROID_KEY } } : {}),
    },
  },
});
