import type { ReactNode } from 'react';
import { Header } from '../components/Header';
import { HelpWidgets } from '../features/care/HelpWidgets';
import { useRealtime } from '../hooks/useRealtime';
import { Footer } from '../components/Footer';

export function PublicLayout({ children }: { children: ReactNode }) {
  useRealtime();
  return (
    <div className="min-h-screen flex flex-col bg-page text-[#0B3C49]">
      <Header />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <Footer />
      <HelpWidgets />
    </div>
  );
}
