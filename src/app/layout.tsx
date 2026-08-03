
import type { Metadata } from "next";
import StoreProvider from "@/app/providers/store-provider";
import AppThemeProvider from "@/app/providers/theme-provider";
import { WatchPartyProvider } from "@/app/providers/watch-party-provider";
import { SplashScreen } from "@/app/providers/splash-screen";
import "./globals.scss";

export const metadata: Metadata = {
  title: "PlayTogether Streaming",
  description: "PlayTogether Collaborative Sync Streaming",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "32x32" },
      { url: "/icon-192.png", sizes: "192x192" },
      { url: "/icon-512.png", sizes: "512x512" }
    ],
    apple: [
      { url: "/apple-touch-icon.png" }
    ]
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PlayTogether",
    startupImage: [
      { url: "/splashes/apple-splash-1290-2796.png", media: "(device-width: 1290px) and (device-height: 2796px) and (-webkit-device-pixel-ratio: 3)" },
      { url: "/splashes/apple-splash-1179-2556.png", media: "(device-width: 1179px) and (device-height: 2556px) and (-webkit-device-pixel-ratio: 3)" },
      { url: "/splashes/apple-splash-1284-2778.png", media: "(device-width: 1284px) and (device-height: 2778px) and (-webkit-device-pixel-ratio: 3)" },
      { url: "/splashes/apple-splash-1170-2532.png", media: "(device-width: 1170px) and (device-height: 2532px) and (-webkit-device-pixel-ratio: 3)" },
      { url: "/splashes/apple-splash-1125-2436.png", media: "(device-width: 1125px) and (device-height: 2436px) and (-webkit-device-pixel-ratio: 3)" },
      { url: "/splashes/apple-splash-1242-2688.png", media: "(device-width: 1242px) and (device-height: 2688px) and (-webkit-device-pixel-ratio: 3)" },
      { url: "/splashes/apple-splash-828-1792.png", media: "(device-width: 828px) and (device-height: 1792px) and (-webkit-device-pixel-ratio: 2)" },
      { url: "/splashes/apple-splash-1242-2208.png", media: "(device-width: 1242px) and (device-height: 2208px) and (-webkit-device-pixel-ratio: 3)" },
      { url: "/splashes/apple-splash-750-1334.png", media: "(device-width: 750px) and (device-height: 1334px) and (-webkit-device-pixel-ratio: 2)" },
      { url: "/splashes/apple-splash-2048-2732.png", media: "(device-width: 2048px) and (device-height: 2732px) and (-webkit-device-pixel-ratio: 2)" },
      { url: "/splashes/apple-splash-1668-2388.png", media: "(device-width: 1668px) and (device-height: 2388px) and (-webkit-device-pixel-ratio: 2)" },
      { url: "/splashes/apple-splash-1668-2224.png", media: "(device-width: 1668px) and (device-height: 2224px) and (-webkit-device-pixel-ratio: 2)" },
      { url: "/splashes/apple-splash-1620-2160.png", media: "(device-width: 1620px) and (device-height: 2160px) and (-webkit-device-pixel-ratio: 2)" },
      { url: "/splashes/apple-splash-1536-2048.png", media: "(device-width: 1536px) and (device-height: 2048px) and (-webkit-device-pixel-ratio: 2)" },
    ]
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning={true}>
        <StoreProvider>
          <AppThemeProvider>
            <WatchPartyProvider>
              <SplashScreen />
              {children}
            </WatchPartyProvider>
          </AppThemeProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
