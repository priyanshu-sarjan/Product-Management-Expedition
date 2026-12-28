import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Groww GoalAI — 3D Interactive Goal-Based Investing Prototype',
  description:
    'AI-first, deterministic goal-based investing platform for young first-time Indian earners aged 21–28. Interactive 3D dark-violet experience with Groww emerald accents.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#05030b] text-white antialiased selection:bg-violet-500/40 selection:text-white overflow-x-clip">
        {children}
      </body>
    </html>
  );
}
