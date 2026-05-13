import type { ReactNode } from "react";
import { TopBar } from "./TopBar";
import { BottomNav } from "./BottomNav";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col max-w-md mx-auto">
      <TopBar />
      <main className="flex-1 pb-24 px-4 pt-3">{children}</main>
      <BottomNav />
    </div>
  );
}
