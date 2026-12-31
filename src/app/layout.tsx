import type { Metadata } from 'next';
import { Bricolage_Grotesque, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-bricolage',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains',
});

export const metadata: Metadata = {
  title: 'Klipraksa — Studio Pemotong Video Pendek AI',
  description:
    'Klipraksa adalah studio pemotong video pendek berbasis AI untuk mendeteksi momen terbaik YouTube, mengatur zona aman & watermark, serta menyusun caption media sosial.',
  openGraph: {
    title: 'Klipraksa — Studio Pemotong Video Pendek AI',
    description:
      'Klipraksa adalah studio pemotong video pendek berbasis AI untuk mendeteksi momen terbaik YouTube, mengatur zona aman & watermark, serta menyusun caption media sosial.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${bricolage.variable} ${jakarta.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased selection:bg-rose-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
