
import type { Metadata } from "next";
import StoreProvider from "@/app/providers/store-provider";
import AppThemeProvider from "@/app/providers/theme-provider";
import { WatchPartyProvider } from "@/app/providers/watch-party-provider";
import "./globals.scss";

export const metadata: Metadata = {
  title: "PlayTogether Streaming",
  description: "PlayTogether Collaborative Sync Streaming",
  manifest: "/manifest.json",
  icons: {
    icon: "/app-logo.png",
  },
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
              {children}
            </WatchPartyProvider>
          </AppThemeProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
