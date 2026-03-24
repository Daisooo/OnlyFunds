'use client';

import { ThemeProvider } from 'next-themes';
import { SyncProvider } from '@/contexts/SyncContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange={false}
    >
      <SyncProvider>
        {children}
      </SyncProvider>
    </ThemeProvider>
  );
}
