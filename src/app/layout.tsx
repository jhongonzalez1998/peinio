import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppStoreProvider } from "@/context/AppStoreContext";
import { ThemeProvider } from "@/context/ThemeContext";

export const metadata: Metadata = {
  title: "Peinio | Plataforma SaaS para Barberías, Peluquerías y Salones",
  description:
    "Agenda inteligente, permisos por usuario, tarjetas de fidelización y reservas online sin registro para barberías, peluquerías y centros de estética.",
  applicationName: "Peinio",
  appleWebApp: { capable: true, title: "Peinio", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#065BFA",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('peinio_theme_v1');
    if (saved === 'light') {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.style.colorScheme = 'light';
    } else {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.style.colorScheme = 'dark';
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col transition-colors duration-200">
        <ThemeProvider>
          <AppStoreProvider>{children}</AppStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
