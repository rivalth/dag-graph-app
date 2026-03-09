"use client";

import React, { useState, useEffect, useRef } from "react";
import { useGraphStore, SkillType } from "@/store/useGraphStore";

const typeLabels: Record<SkillType, string> = {
    competency: "Yetkinlik",
    technical: "Teknik Beceri",
    atomic: "Atomik Beceri",
    isolated: "İzole",
};

const typeDotColors: Record<SkillType, string> = {
    competency: "bg-gray-900 dark:bg-gray-100",
    technical: "bg-gray-500",
    atomic: "bg-gray-300 dark:bg-gray-600",
    isolated: "bg-white dark:bg-neutral-700 border border-gray-300 dark:border-neutral-500",
};

export default function Sidebar() {
    const [newNodeName, setNewNodeName] = useState("");
    const [editingLabel, setEditingLabel] = useState("");
    const addNode = useGraphStore((s) => s.addNode);
    const deleteNode = useGraphStore((s) => s.deleteNode);
    const deleteEdge = useGraphStore((s) => s.deleteEdge);
    const updateNodeLabel = useGraphStore((s) => s.updateNodeLabel);
    const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
    const selectedEdgeId = useGraphStore((s) => s.selectedEdgeId);
    const nodes = useGraphStore((s) => s.nodes);
    const edges = useGraphStore((s) => s.edges);
    const darkMode = useGraphStore((s) => s.darkMode);
    const toggleDarkMode = useGraphStore((s) => s.toggleDarkMode);
    const sidebarCollapsed = useGraphStore((s) => s.sidebarCollapsed);
    const toggleSidebar = useGraphStore((s) => s.toggleSidebar);

    // Roadmap state
    const roadmaps = useGraphStore((s) => s.roadmaps);
    const activeRoadmapId = useGraphStore((s) => s.activeRoadmapId);
    const isCreatingRoadmap = useGraphStore((s) => s.isCreatingRoadmap);
    const editingRoadmapId = useGraphStore((s) => s.editingRoadmapId);
    const draftRoadmapName = useGraphStore((s) => s.draftRoadmapName);
    const draftRoadmapNodeIds = useGraphStore((s) => s.draftRoadmapNodeIds);
    const startCreatingRoadmap = useGraphStore((s) => s.startCreatingRoadmap);
    const startEditingRoadmap = useGraphStore((s) => s.startEditingRoadmap);
    const setDraftRoadmapName = useGraphStore((s) => s.setDraftRoadmapName);
    const saveDraftRoadmap = useGraphStore((s) => s.saveDraftRoadmap);
    const cancelDraftRoadmap = useGraphStore((s) => s.cancelDraftRoadmap);
    const deleteRoadmap = useGraphStore((s) => s.deleteRoadmap);
    const setActiveRoadmap = useGraphStore((s) => s.setActiveRoadmap);

    const inputRef = useRef<HTMLInputElement>(null);

    const selectedNode = nodes.find((n) => n.id === selectedNodeId);
    const selectedEdge = edges.find((e) => e.id === selectedEdgeId);

    const edgeSourceNode = selectedEdge
        ? nodes.find((n) => n.id === selectedEdge.source)
        : null;
    const edgeTargetNode = selectedEdge
        ? nodes.find((n) => n.id === selectedEdge.target)
        : null;

    useEffect(() => {
        if (selectedNode) {
            setEditingLabel(selectedNode.data.label as string);
        }
    }, [selectedNode]);

    const handleAddNode = () => {
        const trimmed = newNodeName.trim();
        if (!trimmed) return;
        addNode(trimmed);
        setNewNodeName("");
        inputRef.current?.focus();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            handleAddNode();
        }
    };

    const handleLabelChange = (value: string) => {
        setEditingLabel(value);
        if (selectedNodeId) updateNodeLabel(selectedNodeId, value);
    };

    // Collapsed view — thin strip with icon buttons
    if (sidebarCollapsed) {
        return (
            <aside className="w-14 h-full bg-white dark:bg-neutral-900 border-r border-gray-200 dark:border-neutral-800 flex flex-col items-center py-4 gap-3 flex-shrink-0">
                {/* Expand button */}
                <button
                    onClick={toggleSidebar}
                    className="p-2.5 rounded-lg text-gray-400 dark:text-neutral-500 hover:bg-gray-100 dark:hover:bg-neutral-800 hover:text-gray-600 dark:hover:text-neutral-300 transition-all"
                    title="Kenar çubuğunu aç"
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="9 18 15 12 9 6" />
                    </svg>
                </button>

                <div className="w-6 h-px bg-gray-200 dark:bg-neutral-700" />

                {/* Dark mode toggle */}
                <button
                    onClick={toggleDarkMode}
                    className="p-2.5 rounded-lg text-gray-400 dark:text-neutral-500 hover:bg-gray-100 dark:hover:bg-neutral-800 hover:text-gray-600 dark:hover:text-neutral-300 transition-all"
                    title={darkMode ? "Açık moda geç" : "Koyu moda geç"}
                >
                    {darkMode ? (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                        </svg>
                    ) : (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                        </svg>
                    )}
                </button>

                {/* Stats at bottom */}
                <div className="mt-auto flex flex-col items-center gap-1">
                    <span className="font-mono text-[10px] text-gray-400 dark:text-neutral-500 font-semibold">
                        {nodes.length}
                    </span>
                    <span className="font-mono text-[8px] text-gray-300 dark:text-neutral-600 uppercase">
                        düğüm
                    </span>
                </div>
            </aside>
        );
    }

    // Expanded view
    return (
        <aside className="w-[320px] h-full bg-white dark:bg-neutral-900 border-r border-gray-200 dark:border-neutral-800 flex flex-col overflow-hidden flex-shrink-0">
            {/* Header */}
            <div className="px-6 py-6 border-b border-gray-100 dark:border-neutral-800 flex items-center justify-between">
                <div>
                    <h1 className="font-mono text-lg font-bold text-gray-900 dark:text-gray-100 tracking-tight">
                        SkillGraph
                    </h1>
                    <p className="font-mono text-[11px] text-gray-400 dark:text-neutral-500 mt-1 tracking-wide uppercase">
                        DAG Beceri Ağı Yöneticisi
                    </p>
                </div>
                <div className="flex items-center gap-1.5">
                    {/* Dark mode toggle */}
                    <button
                        onClick={toggleDarkMode}
                        className="p-2.5 rounded-lg border border-gray-200 dark:border-neutral-700 text-gray-400 dark:text-neutral-500 hover:bg-gray-50 dark:hover:bg-neutral-800 hover:text-gray-600 dark:hover:text-neutral-300 transition-all"
                        title={darkMode ? "Açık moda geç" : "Koyu moda geç"}
                    >
                        {darkMode ? (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                            </svg>
                        ) : (
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                            </svg>
                        )}
                    </button>
                    {/* Collapse button */}
                    <button
                        onClick={toggleSidebar}
                        className="p-2.5 rounded-lg border border-gray-200 dark:border-neutral-700 text-gray-400 dark:text-neutral-500 hover:bg-gray-50 dark:hover:bg-neutral-800 hover:text-gray-600 dark:hover:text-neutral-300 transition-all"
                        title="Kenar çubuğunu kapat"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="15 18 9 12 15 6" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Roadmap Creation Header */}
            {isCreatingRoadmap ? (
                <div className="px-6 py-5 border-b border-gray-100 dark:border-neutral-800 bg-blue-50/50 dark:bg-blue-900/10">
                    <label className="block font-mono text-[11px] text-blue-600 dark:text-blue-400 uppercase tracking-widest mb-3 font-semibold">
                        {editingRoadmapId ? "Yol Haritası Düzenleniyor" : "Yol Haritası Oluşturuluyor"}
                    </label>
                    <input
                        type="text"
                        value={draftRoadmapName}
                        onChange={(e) => setDraftRoadmapName(e.target.value)}
                        placeholder="Harita adı (örn: Frontend 2026)"
                        className="w-full px-4 py-3 bg-white dark:bg-neutral-900 border border-blue-200 dark:border-blue-800/50 rounded-lg font-mono text-sm text-gray-800 dark:text-neutral-200 placeholder-gray-400 dark:placeholder-neutral-500 mb-3 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    <div className="flex gap-2 mb-3">
                        <button
                            onClick={saveDraftRoadmap}
                            disabled={!draftRoadmapName.trim() || draftRoadmapNodeIds.length === 0}
                            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-mono text-xs font-semibold disabled:bg-gray-300 dark:disabled:bg-neutral-800 disabled:text-gray-500 transition-colors"
                        >
                            Kaydet
                        </button>
                        <button
                            onClick={cancelDraftRoadmap}
                            className="px-4 py-2 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 rounded-lg font-mono text-xs hover:bg-gray-50 dark:hover:bg-neutral-700 transition-colors"
                        >
                            İptal
                        </button>
                    </div>
                    <div className="font-mono text-[10px] text-blue-600/80 dark:text-blue-400/80">
                        {draftRoadmapNodeIds.length} düğüm seçildi. Canvas'tan tıklayarak ekleyin.
                    </div>
                </div>
            ) : (
                /* Add Node */
                <div className="px-6 py-5 border-b border-gray-100 dark:border-neutral-800">
                    <label className="block font-mono text-[11px] text-gray-500 dark:text-neutral-500 uppercase tracking-widest mb-3">
                        Yeni Düğüm Ekle
                    </label>
                    <div className="flex gap-2">
                        <input
                            ref={inputRef}
                            type="text"
                            value={newNodeName}
                            onChange={(e) => setNewNodeName(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Beceri adı..."
                            className="flex-1 px-4 py-3 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg font-mono text-sm text-gray-800 dark:text-neutral-200 placeholder-gray-300 dark:placeholder-neutral-600 focus:outline-none focus:border-gray-400 dark:focus:border-neutral-500 focus:bg-white dark:focus:bg-neutral-750 transition-all"
                        />
                        <button
                            onClick={handleAddNode}
                            disabled={!newNodeName.trim()}
                            className="px-4 py-3 bg-gray-900 dark:bg-white text-white dark:text-neutral-900 rounded-lg font-mono text-sm font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 disabled:bg-gray-200 dark:disabled:bg-neutral-700 disabled:text-gray-400 dark:disabled:text-neutral-500 disabled:cursor-not-allowed transition-all active:scale-95"
                        >
                            +
                        </button>
                    </div>
                </div>
            )}

            {/* Roadmaps List (Only shown when not creating) */}
            {!isCreatingRoadmap && (
                <div className="px-6 py-5 border-b border-gray-100 dark:border-neutral-800">
                    <div className="flex items-center justify-between mb-4">
                        <label className="font-mono text-[11px] text-gray-500 dark:text-neutral-500 uppercase tracking-widest">
                            Yol Haritaları
                        </label>
                        <button
                            onClick={startCreatingRoadmap}
                            className="text-xs font-mono text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                            title="Yeni Yol Haritası Oluştur"
                        >
                            + Yeni
                        </button>
                    </div>

                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                        {roadmaps.length === 0 ? (
                            <div className="text-[11px] font-mono text-gray-400 dark:text-neutral-600 italic">
                                Henüz yol haritası yok.
                            </div>
                        ) : (
                            roadmaps.map(rm => (
                                <div
                                    key={rm.id}
                                    className={`flex items-center justify-between px-3 py-2 rounded-lg border text-sm font-mono cursor-pointer transition-colors ${activeRoadmapId === rm.id
                                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                                        : "border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-gray-700 dark:text-neutral-300 hover:border-blue-300 dark:hover:border-blue-700"
                                        }`}
                                    onClick={() => setActiveRoadmap(activeRoadmapId === rm.id ? null : rm.id)}
                                >
                                    <div className="truncate flex-1">
                                        {rm.name}
                                        <div className="text-[9px] text-gray-400 mt-0.5">{rm.nodeIds.length} düğüm</div>
                                    </div>
                                    {activeRoadmapId === rm.id ? (
                                        <div className="flex items-center gap-1 ml-2">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); startEditingRoadmap(rm.id); }}
                                                className="px-2 py-1 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 rounded text-[10px] hover:bg-amber-200 dark:hover:bg-amber-900/60"
                                                title="Düzenle"
                                            >
                                                ✎
                                            </button>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setActiveRoadmap(null); }}
                                                className="px-2 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 rounded text-[10px] hover:bg-blue-200 dark:hover:bg-blue-900/60"
                                            >
                                                Kapat
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={(e) => { e.stopPropagation(); deleteRoadmap(rm.id); }}
                                            className="text-gray-400 hover:text-red-500 ml-2"
                                            title="Sil"
                                        >
                                            ✕
                                        </button>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* Detail panel */}
            {selectedNode ? (
                <div className="px-6 py-6 border-b border-gray-100 dark:border-neutral-800 flex-1 overflow-auto">
                    <label className="block font-mono text-[11px] text-gray-500 dark:text-neutral-500 uppercase tracking-widest mb-5">
                        Düğüm Detayları
                    </label>

                    <div className="mb-6">
                        <span className="block font-mono text-[10px] text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-2">
                            Etiket
                        </span>
                        <input
                            type="text"
                            value={editingLabel}
                            onChange={(e) => handleLabelChange(e.target.value)}
                            className="w-full px-4 py-3 bg-gray-50 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 rounded-lg font-mono text-sm text-gray-800 dark:text-neutral-200 focus:outline-none focus:border-gray-400 dark:focus:border-neutral-500 transition-all"
                        />
                    </div>

                    <div className="mb-6">
                        <span className="block font-mono text-[10px] text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-2">
                            Hesaplanan Tür
                        </span>
                        <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-100 dark:border-neutral-700">
                            <span
                                className={`w-2.5 h-2.5 rounded-full ${typeDotColors[(selectedNode.data.skillType as SkillType) || "isolated"]}`}
                            />
                            <span className="font-mono text-sm text-gray-700 dark:text-neutral-300 font-medium">
                                {typeLabels[(selectedNode.data.skillType as SkillType) || "isolated"]}
                            </span>
                        </div>
                    </div>

                    <div className="mb-6">
                        <span className="block font-mono text-[10px] text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-2">
                            Bağlantılar
                        </span>
                        <div className="space-y-2">
                            {edges
                                .filter(
                                    (e) =>
                                        e.source === selectedNodeId ||
                                        e.target === selectedNodeId
                                )
                                .map((e) => {
                                    const src = nodes.find((n) => n.id === e.source);
                                    const tgt = nodes.find((n) => n.id === e.target);
                                    const isOutgoing = e.source === selectedNodeId;
                                    return (
                                        <div
                                            key={e.id}
                                            className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-100 dark:border-neutral-700 text-xs font-mono text-gray-500 dark:text-neutral-400"
                                        >
                                            <span className={isOutgoing ? "text-gray-400 dark:text-neutral-500" : "text-gray-600 dark:text-neutral-300 font-medium"}>
                                                {src?.data.label as string}
                                            </span>
                                            <span className="text-gray-300 dark:text-neutral-600">→</span>
                                            <span className={!isOutgoing ? "text-gray-400 dark:text-neutral-500" : "text-gray-600 dark:text-neutral-300 font-medium"}>
                                                {tgt?.data.label as string}
                                            </span>
                                        </div>
                                    );
                                })}
                            {edges.filter(
                                (e) =>
                                    e.source === selectedNodeId || e.target === selectedNodeId
                            ).length === 0 && (
                                    <p className="text-[11px] font-mono text-gray-300 dark:text-neutral-600">
                                        Bağlantı yok
                                    </p>
                                )}
                        </div>
                    </div>

                    <div className="mb-7">
                        <span className="block font-mono text-[10px] text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-2">
                            Düğüm ID
                        </span>
                        <div className="px-4 py-2.5 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-100 dark:border-neutral-700">
                            <span className="font-mono text-xs text-gray-400 dark:text-neutral-500">
                                {selectedNode.id}
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={() => deleteNode(selectedNodeId!)}
                        className="w-full px-4 py-3 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-500 dark:text-neutral-400 rounded-lg font-mono text-sm hover:bg-red-50 dark:hover:bg-red-950 hover:border-red-200 dark:hover:border-red-800 hover:text-red-600 dark:hover:text-red-400 transition-all active:scale-[0.98]"
                    >
                        Düğümü Sil
                    </button>
                </div>
            ) : selectedEdge ? (
                <div className="px-6 py-6 border-b border-gray-100 dark:border-neutral-800 flex-1 overflow-auto">
                    <label className="block font-mono text-[11px] text-gray-500 dark:text-neutral-500 uppercase tracking-widest mb-5">
                        Bağlantı Detayları
                    </label>

                    <div className="mb-5">
                        <span className="block font-mono text-[10px] text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-2">
                            Kaynak
                        </span>
                        <div className="px-4 py-3 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-100 dark:border-neutral-700">
                            <span className="font-mono text-sm text-gray-700 dark:text-neutral-300 font-medium">
                                {edgeSourceNode?.data.label as string}
                            </span>
                        </div>
                    </div>

                    <div className="flex justify-center my-3 text-gray-300 dark:text-neutral-600 text-lg">↓</div>

                    <div className="mb-5">
                        <span className="block font-mono text-[10px] text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-2">
                            Hedef
                        </span>
                        <div className="px-4 py-3 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-100 dark:border-neutral-700">
                            <span className="font-mono text-sm text-gray-700 dark:text-neutral-300 font-medium">
                                {edgeTargetNode?.data.label as string}
                            </span>
                        </div>
                    </div>

                    <div className="mb-7">
                        <span className="block font-mono text-[10px] text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-2">
                            Bağlantı ID
                        </span>
                        <div className="px-4 py-2.5 bg-gray-50 dark:bg-neutral-800 rounded-lg border border-gray-100 dark:border-neutral-700">
                            <span className="font-mono text-xs text-gray-400 dark:text-neutral-500">
                                {selectedEdge.id}
                            </span>
                        </div>
                    </div>

                    <button
                        onClick={() => deleteEdge(selectedEdgeId!)}
                        className="w-full px-4 py-3 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 text-gray-500 dark:text-neutral-400 rounded-lg font-mono text-sm hover:bg-red-50 dark:hover:bg-red-950 hover:border-red-200 dark:hover:border-red-800 hover:text-red-600 dark:hover:text-red-400 transition-all active:scale-[0.98]"
                    >
                        Bağlantıyı Sil
                    </button>
                </div>
            ) : (
                <div className="px-6 py-10 flex-1 flex items-start">
                    <p className="font-mono text-xs text-gray-300 dark:text-neutral-600 tracking-wide leading-relaxed">
                        Detayları görüntülemek için bir düğüm veya bağlantı seçin
                    </p>
                </div>
            )}

            {/* Stats */}
            <div className="px-6 py-4 border-t border-gray-100 dark:border-neutral-800 bg-gray-50/50 dark:bg-neutral-900/50">
                <div className="flex items-center gap-5">
                    <div className="font-mono text-[11px] text-gray-400 dark:text-neutral-500">
                        <span className="text-gray-600 dark:text-neutral-300 font-semibold">{nodes.length}</span>{" "}
                        düğüm
                    </div>
                    <div className="font-mono text-[11px] text-gray-400 dark:text-neutral-500">
                        <span className="text-gray-600 dark:text-neutral-300 font-semibold">{edges.length}</span>{" "}
                        bağlantı
                    </div>
                </div>
            </div>

            {/* Legend */}
            <div className="px-6 py-5 border-t border-gray-100 dark:border-neutral-800">
                <span className="block font-mono text-[10px] text-gray-400 dark:text-neutral-500 uppercase tracking-widest mb-3">
                    Gösterim
                </span>
                <div className="space-y-2.5">
                    {(["competency", "technical", "atomic", "isolated"] as SkillType[]).map(
                        (type) => (
                            <div key={type} className="flex items-center gap-3">
                                <span
                                    className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${typeDotColors[type]}`}
                                />
                                <span className="font-mono text-[11px] text-gray-500 dark:text-neutral-400">
                                    {typeLabels[type]}
                                </span>
                            </div>
                        )
                    )}
                </div>
            </div>
        </aside>
    );
}
