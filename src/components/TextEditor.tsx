"use client";

import React, { useState, useEffect, useRef } from "react";
import { useGraphStore } from "@/store/useGraphStore";

export default function TextEditor() {
    const [isOpen, setIsOpen] = useState(false);
    const [text, setText] = useState("");
    const [hasChanges, setHasChanges] = useState(false);
    const getTextDefinition = useGraphStore((s) => s.getTextDefinition);
    const applyTextDefinition = useGraphStore((s) => s.applyTextDefinition);
    const nodes = useGraphStore((s) => s.nodes);
    const edges = useGraphStore((s) => s.edges);
    const sidebarCollapsed = useGraphStore((s) => s.sidebarCollapsed);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        if (isOpen && !hasChanges) {
            setText(getTextDefinition());
        }
    }, [isOpen, nodes, edges, getTextDefinition, hasChanges]);

    const handleOpen = () => {
        setText(getTextDefinition());
        setHasChanges(false);
        setIsOpen(true);
        setTimeout(() => textareaRef.current?.focus(), 100);
    };

    const handleClose = () => {
        setIsOpen(false);
        setHasChanges(false);
    };

    const handleTextChange = (value: string) => {
        setText(value);
        setHasChanges(true);
    };

    const handleApply = () => {
        applyTextDefinition(text);
        setHasChanges(false);
    };

    const handleReset = () => {
        setText(getTextDefinition());
        setHasChanges(false);
    };

    const lines = text.split("\n");

    if (!isOpen) {
        return (
            <button
                onClick={handleOpen}
                style={{ left: sidebarCollapsed ? 76 : 340 }}
                className="fixed bottom-6 z-50 px-4 py-3 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg shadow-lg font-mono text-xs text-gray-500 dark:text-neutral-400 hover:bg-gray-50 dark:hover:bg-neutral-700 hover:border-gray-300 dark:hover:border-neutral-600 hover:text-gray-700 dark:hover:text-neutral-200 transition-all active:scale-95 flex items-center gap-2.5"
            >
                <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <polyline points="16 18 22 12 16 6" />
                    <polyline points="8 6 2 12 8 18" />
                </svg>
                Metin Düzenleyici
            </button>
        );
    }

    return (
        <div
            style={{ left: sidebarCollapsed ? 56 : 320, height: 340 }}
            className="fixed bottom-0 right-0 z-50 bg-white dark:bg-neutral-900 border-t border-gray-200 dark:border-neutral-800 shadow-2xl shadow-gray-400/20 dark:shadow-black/40 flex flex-col transition-[left] duration-200">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-gray-100 dark:border-neutral-800 bg-gray-50/80 dark:bg-neutral-900/80">
                <div className="flex items-center gap-3">
                    <h3 className="font-mono text-xs font-semibold text-gray-700 dark:text-neutral-300 uppercase tracking-widest">
                        Metin Düzenleyici
                    </h3>
                    {hasChanges && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-mono bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-700">
                            Değişiklik var
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={handleReset}
                        disabled={!hasChanges}
                        className="px-3 py-2 font-mono text-[11px] text-gray-400 dark:text-neutral-500 hover:text-gray-600 dark:hover:text-neutral-300 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                    >
                        Sıfırla
                    </button>
                    <button
                        onClick={handleApply}
                        disabled={!hasChanges}
                        className="px-4 py-2 bg-gray-900 dark:bg-white text-white dark:text-neutral-900 rounded-md font-mono text-[11px] font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 disabled:bg-gray-200 dark:disabled:bg-neutral-700 disabled:text-gray-400 dark:disabled:text-neutral-500 disabled:cursor-not-allowed transition-all active:scale-95"
                    >
                        Uygula
                    </button>
                    <div className="w-px h-5 bg-gray-200 dark:bg-neutral-700 mx-1" />
                    <button
                        onClick={handleClose}
                        className="p-2 text-gray-400 dark:text-neutral-500 hover:text-gray-600 dark:hover:text-neutral-300 transition-colors rounded-md hover:bg-gray-100 dark:hover:bg-neutral-800"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Editor body */}
            <div className="flex flex-1 overflow-hidden">
                {/* Line numbers */}
                <div className="w-12 bg-gray-50 dark:bg-neutral-950 border-r border-gray-100 dark:border-neutral-800 py-4 overflow-hidden select-none flex-shrink-0">
                    {lines.map((_, i) => (
                        <div
                            key={i}
                            className="px-3 text-right font-mono text-[11px] text-gray-300 dark:text-neutral-600 leading-[22px]"
                        >
                            {i + 1}
                        </div>
                    ))}
                </div>

                {/* Textarea */}
                <div className="flex-1 relative">
                    <textarea
                        ref={textareaRef}
                        value={text}
                        onChange={(e) => handleTextChange(e.target.value)}
                        spellCheck={false}
                        className="w-full h-full p-4 font-mono text-sm text-gray-800 dark:text-neutral-200 bg-white dark:bg-neutral-900 resize-none focus:outline-none leading-[22px] placeholder-gray-300 dark:placeholder-neutral-600"
                        placeholder={`# Söz dizimi (Syntax)\n# Düğüm tanımlama:\nJavaScript\nReact\n\n# Bağlantı tanımlama:\nJavaScript -> React\nReact -> Frontend\n\n# Yorum satırları:\n# Bu bir yorumdur\n// Bu da bir yorumdur`}
                    />
                </div>

                {/* Syntax help */}
                <div className="w-56 bg-gray-50/50 dark:bg-neutral-950/50 border-l border-gray-100 dark:border-neutral-800 p-5 overflow-auto flex-shrink-0">
                    <h4 className="font-mono text-[10px] text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-4">
                        Söz Dizimi
                    </h4>
                    <div className="space-y-4">
                        <div>
                            <code className="font-mono text-[11px] text-gray-700 dark:text-neutral-300 bg-gray-100 dark:bg-neutral-800 px-2 py-1 rounded">
                                Düğüm Adı
                            </code>
                            <p className="font-mono text-[10px] text-gray-400 dark:text-neutral-500 mt-1.5">
                                İzole düğüm oluşturur
                            </p>
                        </div>
                        <div>
                            <code className="font-mono text-[11px] text-gray-700 dark:text-neutral-300 bg-gray-100 dark:bg-neutral-800 px-2 py-1 rounded">
                                A -&gt; B
                            </code>
                            <p className="font-mono text-[10px] text-gray-400 dark:text-neutral-500 mt-1.5">
                                A&apos;dan B&apos;ye bağlantı
                            </p>
                        </div>
                        <div>
                            <code className="font-mono text-[11px] text-gray-700 dark:text-neutral-300 bg-gray-100 dark:bg-neutral-800 px-2 py-1 rounded">
                                # yorum
                            </code>
                            <p className="font-mono text-[10px] text-gray-400 dark:text-neutral-500 mt-1.5">
                                Yorum satırı
                            </p>
                        </div>
                    </div>

                    <div className="mt-6 pt-5 border-t border-gray-100 dark:border-neutral-800">
                        <h4 className="font-mono text-[10px] text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-3">
                            Örnek
                        </h4>
                        <pre className="font-mono text-[10px] text-gray-500 dark:text-neutral-400 leading-relaxed whitespace-pre-wrap">
                            {`HTML -> Web Dev
CSS -> Web Dev
JS -> React
React -> Web Dev`}
                        </pre>
                    </div>
                </div>
            </div>
        </div>
    );
}
