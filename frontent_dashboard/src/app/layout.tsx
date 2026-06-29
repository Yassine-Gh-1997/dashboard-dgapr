import { AuthProvider } from "@/context/AuthContext";
import { I18nProvider } from "@/context/I18nContext";
import Providers from "./providers"; // React Query provider
import "./globals.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body>
        <AuthProvider>
          <I18nProvider>
            <Providers>{children}</Providers>
          </I18nProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
