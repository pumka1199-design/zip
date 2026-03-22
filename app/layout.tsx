import type {Metadata} from 'next';
import { Inter, JetBrains_Mono } from "next/font/google";
import './globals.css';
import { Sidebar } from "@/components/Sidebar";
import { MobileNav } from "@/components/MobileNav";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Sarial AI - Chat with AI Characters',
  description: 'Create and chat with unique AI characters. Explore a world of possibilities with Sarial AI.',
  keywords: ['AI chat', 'character chat', 'roleplay', 'AI companion'],
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="ru" className="dark" suppressHydrationWarning>
      {/* 1. Добавили h-[100dvh] и overflow-hidden на body */}
      <body className={`${inter.variable} ${jetbrainsMono.variable} antialiased flex h-screen overflow-hidden bg-mesh`} suppressHydrationWarning>
        <Sidebar />
        <MobileNav />
        {/* 2. Добавили flex flex-col и overflow-y-auto на main */}
        <main className="flex-1 relative flex flex-col">

          {children}
        </main>
      </body>
    </html>
  );
}