import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "../contexts/auth-context"; // Add this import
import { Toaster } from "@/components/ui/toaster";
import { ChunkErrorHandler } from "@/components/chunk-error-handler";
import { ThemeProvider } from "@/components/theme-provider";

export const metadata: Metadata = {
  title: {
    default: "A+ Creation - Dissertation Supervision Platform",
    template: "%s | A+ Creation",
  },
  description: "A comprehensive platform for managing dissertation supervision, tracking student progress, and facilitating collaboration between students, supervisors, and university administrators.",
  keywords: [
    "dissertation",
    "thesis",
    "supervision",
    "academic",
    "university",
    "student",
    "supervisor",
    "research",
    "Sierra Leone",
  ],
  authors: [{ name: "A+ Creation" }],
  creator: "A+ Creation",
  publisher: "A+ Creation",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  openGraph: {
    type: "website",
    locale: "en_US",
    url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    siteName: "A+ Creation",
    title: "A+ Creation - Dissertation Supervision Platform",
    description: "A comprehensive platform for managing dissertation supervision, tracking student progress, and facilitating collaboration between students, supervisors, and university administrators.",
    images: [
      {
        url: "/og-image.png", // You should add this image to your public folder
        width: 1200,
        height: 630,
        alt: "A+ Creation - Dissertation Supervision Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "A+ Creation - Dissertation Supervision Platform",
    description: "A comprehensive platform for managing dissertation supervision and tracking student progress.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/favicon.ico",
  },
  manifest: "/manifest.json", // Optional: Add a web app manifest
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <ChunkErrorHandler />
          <AuthProvider>
            {children}
            <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
