"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useReactFlow, Panel } from "@xyflow/react";
import { useGraphStore } from "@/store/useGraphStore";

export default function SearchBar() {
    const [query, setQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);

    const nodes = useGraphStore((s) => s.nodes);
    const edges = useGraphStore((s) => s.edges);
    const selectNode = useGraphStore((s) => s.selectNode);
    const darkMode = useGraphStore((s) => s.darkMode);

    const { setCenter } = useReactFlow();
    const inputRef = useRef<HTMLInputElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // Filter nodes based on query
    const searchResults = useMemo(() => {
        if (!query.trim()) return [];

        const lowerQuery = query.toLowerCase();

        // Exact or partial matches
        const matchedNodes = nodes.filter((n) =>
            (n.data.label as string).toLowerCase().includes(lowerQuery)
        );

        // Get connected nodes to provide context
        const connectedNodeIds = new Set<string>();

        matchedNodes.forEach((matchNode) => {
            edges.forEach((edge) => {
                if (edge.source === matchNode.id) connectedNodeIds.add(edge.target);
                if (edge.target === matchNode.id) connectedNodeIds.add(edge.source);
            });
        });

        const results = matchedNodes.map(n => ({ ...n, isDirectMatch: true }));

        // Add connected nodes that aren't already matched
        nodes.forEach(n => {
            if (connectedNodeIds.has(n.id) && !matchedNodes.some(m => m.id === n.id)) {
                results.push({ ...n, isDirectMatch: false });
            }
        });

        // Sort: direct matches first
        return results.sort((a, b) => {
            if (a.isDirectMatch && !b.isDirectMatch) return -1;
            if (!a.isDirectMatch && b.isDirectMatch) return 1;
            return (a.data.label as string).localeCompare(b.data.label as string);
        }).slice(0, 10); // Max 10 results
    }, [query, nodes, edges]);

    // Reset selection when results change
    useEffect(() => {
        setSelectedIndex(0);
    }, [searchResults.length]);

    // Scroll active item into view
    useEffect(() => {
        if (isOpen && dropdownRef.current) {
            const activeEl = dropdownRef.current.querySelector(".search-item-active");
            if (activeEl) {
                activeEl.scrollIntoView({ block: "nearest" });
            }
        }
    }, [selectedIndex, isOpen]);

    const handleSelect = (nodeId: string) => {
        selectNode(nodeId);
        setIsOpen(false);
        setQuery("");
        inputRef.current?.blur();

        // Zoom and center on the node
        const node = nodes.find(n => n.id === nodeId);
        if (node) {
            // Adjust X/Y to the approximate center of the node
            const x = node.position.x + (node.measured?.width || 150) / 2;
            const y = node.position.y + (node.measured?.height || 50) / 2;
            setCenter(x, y, { duration: 800, zoom: 1 });
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (!isOpen) {
            if (e.key === "Enter" && query.trim() && searchResults.length > 0) {
                setIsOpen(true);
            }
            return;
        }

        if (e.key === "ArrowDown") {
            e.preventDefault();
            setSelectedIndex((prev) =>
                prev < searchResults.length - 1 ? prev + 1 : prev
            );
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
        } else if (e.key === "Enter") {
            e.preventDefault();
            if (searchResults[selectedIndex]) {
                handleSelect(searchResults[selectedIndex].id);
            }
        } else if (e.key === "Escape") {
            setIsOpen(false);
            inputRef.current?.blur();
        }
    };

    return (
        <Panel position="top-right" className="m-6 w-80 relative flex z-50">
            <div className="w-full relative shadow-lg rounded-xl flex flex-col items-center">
                {/* Input */}
                <div className="relative w-full">
                    <svg
                        className="absolute left-3.5 top-3 w-5 h-5 text-gray-400 dark:text-neutral-500"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setIsOpen(true);
                        }}
                        onKeyDown={handleKeyDown}
                        onFocus={() => {
                            if (query.trim()) setIsOpen(true);
                        }}
                        onBlur={() => setTimeout(() => setIsOpen(false), 200)}
                        placeholder="Düğüm ara..."
                        className="w-full pl-11 pr-4 py-3 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 rounded-xl font-mono text-sm text-gray-800 dark:text-neutral-200 placeholder-gray-400 dark:placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-neutral-600 transition-all shadow-sm"
                    />
                    {/* Keyboard shortcut hint */}
                    <div className="absolute right-3.5 top-3.5 pointer-events-none">
                        <span className="px-1.5 py-0.5 rounded border border-gray-200 dark:border-neutral-700 font-sans text-[10px] text-gray-400 dark:text-neutral-500 font-bold tracking-widest hidden sm:inline-block">
                            ↵
                        </span>
                    </div>
                </div>

                {/* Dropdown */}
                {isOpen && searchResults.length > 0 && (
                    <div
                        ref={dropdownRef}
                        className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-700 rounded-xl shadow-xl overflow-hidden max-h-[300px] overflow-y-auto"
                    >
                        {searchResults.map((node, i) => {
                            const isActive = i === selectedIndex;
                            return (
                                <div
                                    key={node.id}
                                    onMouseEnter={() => setSelectedIndex(i)}
                                    onClick={() => handleSelect(node.id)}
                                    className={`
                    flex items-center justify-between px-4 py-3 cursor-pointer transition-colors border-b border-gray-50 dark:border-neutral-800 last:border-0
                    ${isActive ? "bg-gray-50 dark:bg-neutral-800 search-item-active" : "hover:bg-gray-50/50 dark:hover:bg-neutral-800/50"}
                  `}
                                >
                                    <div className="flex flex-col">
                                        <span className={`font-mono text-sm ${isActive ? "text-gray-900 dark:text-gray-100 font-semibold" : "text-gray-700 dark:text-neutral-300"}`}>
                                            {node.data.label as string}
                                        </span>
                                        {!node.isDirectMatch && (
                                            <span className="font-mono text-[10px] text-gray-400 dark:text-neutral-500 mt-0.5">
                                                Bağlantılı Düğüm
                                            </span>
                                        )}
                                    </div>
                                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase tracking-widest ${node.data.skillType === "competency" ? "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900" :
                                        node.data.skillType === "technical" ? "bg-gray-600 text-white dark:bg-neutral-500 dark:text-neutral-900" :
                                            node.data.skillType === "atomic" ? "bg-gray-300 text-gray-800 dark:bg-neutral-700 dark:text-neutral-200" :
                                                "bg-gray-100 text-gray-500 dark:bg-neutral-800 dark:text-neutral-400 border border-gray-200 dark:border-neutral-700"
                                        }`}>
                                        {node.data.skillType === "competency" ? "Yetkinlik" :
                                            node.data.skillType === "technical" ? "Teknik" :
                                                node.data.skillType === "atomic" ? "Atomik" : "İzole"}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </Panel>
    );
}
