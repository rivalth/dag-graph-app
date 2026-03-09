"use client";

import React, { useEffect } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import GraphCanvas from "@/components/GraphCanvas";
import Sidebar from "@/components/Sidebar";
import TextEditor from "@/components/TextEditor";
import { useGraphStore } from "@/store/useGraphStore";

function AppContent() {
  const darkMode = useGraphStore((s) => s.darkMode);

  // Apply dark class to <html> element
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  return (
    <main className="flex h-screen w-screen overflow-hidden bg-gray-50 dark:bg-neutral-950">
      <Sidebar />
      <GraphCanvas />
      <TextEditor />
    </main>
  );
}

export default function Home() {
  return (
    <ReactFlowProvider>
      <AppContent />
    </ReactFlowProvider>
  );
}
