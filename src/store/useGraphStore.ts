import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
    Node,
    Edge,
    OnNodesChange,
    OnEdgesChange,
    applyNodeChanges,
    applyEdgeChanges,
    Connection,
    MarkerType,
} from "@xyflow/react";
import dagre from "@dagrejs/dagre";

export type SkillType = "competency" | "technical" | "atomic" | "isolated";

export interface Roadmap {
    id: string;
    name: string;
    nodeIds: string[];
    createdAt: number;
}

export interface SkillNodeData {
    label: string;
    skillType: SkillType;
    [key: string]: unknown;
}

const NODE_WIDTH = 220;
const NODE_HEIGHT = 72;

/**
 * Reversed type calc: arrows go FROM atomic skills TOWARD competencies.
 * - Competency: sink node (>0 in-degree, 0 out-degree) — things point TO it
 * - Technical:  mid node (>0 in-degree, >0 out-degree)
 * - Atomic:     source node (0 in-degree, >0 out-degree) — it points to others
 * - Isolated:   no connections
 */
function getSkillType(nodeId: string, edges: Edge[]): SkillType {
    const inDegree = edges.filter((e) => e.target === nodeId).length;
    const outDegree = edges.filter((e) => e.source === nodeId).length;

    if (inDegree > 0 && outDegree === 0) return "competency";
    if (inDegree > 0 && outDegree > 0) return "technical";
    if (inDegree === 0 && outDegree > 0) return "atomic";
    return "isolated";
}

function applyDagreLayout(nodes: Node[], edges: Edge[]): Node[] {
    if (nodes.length === 0) return nodes;

    const g = new dagre.graphlib.Graph();
    g.setDefaultEdgeLabel(() => ({}));
    g.setGraph({ rankdir: "BT", nodesep: 60, ranksep: 80 });

    nodes.forEach((node) => {
        g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
    });

    edges.forEach((edge) => {
        g.setEdge(edge.source, edge.target);
    });

    dagre.layout(g);

    return nodes.map((node) => {
        const nodeWithPosition = g.node(node.id);
        return {
            ...node,
            position: {
                x: nodeWithPosition.x - NODE_WIDTH / 2,
                y: nodeWithPosition.y - NODE_HEIGHT / 2,
            },
        };
    });
}

function recalculateNodeTypes(nodes: Node[], edges: Edge[]): Node[] {
    return nodes.map((node) => {
        const skillType = getSkillType(node.id, edges);
        return {
            ...node,
            data: { ...node.data, skillType },
        };
    });
}

function makeEdge(source: string, target: string): Edge {
    return {
        id: `e-${source}-${target}`,
        source,
        target,
        markerEnd: { type: MarkerType.ArrowClosed, color: "#666" },
        style: { stroke: "#666", strokeWidth: 1.5 },
        animated: false,
    };
}

let nodeIdCounter = 1;

// Restore counter from persisted nodes so IDs never collide
function syncNodeIdCounter(nodes: Node[]) {
    for (const node of nodes) {
        const match = node.id.match(/^node-(\d+)$/);
        if (match) {
            const num = parseInt(match[1], 10);
            if (num >= nodeIdCounter) nodeIdCounter = num + 1;
        }
    }
}

interface GraphState {
    nodes: Node[];
    edges: Edge[];
    rawText: string | null;
    darkMode: boolean;
    sidebarCollapsed: boolean;
    selectedNodeId: string | null;
    selectedEdgeId: string | null;

    // Roadmap State
    roadmaps: Roadmap[];
    activeRoadmapId: string | null;
    isCreatingRoadmap: boolean;
    editingRoadmapId: string | null; // If set, we are editing an existing roadmap
    draftRoadmapName: string;
    draftRoadmapNodeIds: string[];

    // Core Actions
    onNodesChange: OnNodesChange;
    onEdgesChange: OnEdgesChange;
    onConnect: (connection: Connection) => void;
    addNode: (label: string) => void;
    deleteNode: (nodeId: string) => void;
    deleteEdge: (edgeId: string) => void;
    updateNodeLabel: (nodeId: string, label: string) => void;
    selectNode: (nodeId: string | null) => void;
    selectEdge: (edgeId: string | null) => void;
    getSelectedNode: () => Node | undefined;
    getSelectedEdge: () => Edge | undefined;
    applyTextDefinition: (text: string) => void;
    getTextDefinition: () => string;
    toggleDarkMode: () => void;
    toggleSidebar: () => void;

    // Roadmap Actions
    startCreatingRoadmap: () => void;
    startEditingRoadmap: (roadmapId: string) => void;
    setDraftRoadmapName: (name: string) => void;
    toggleNodeInDraftRoadmap: (nodeId: string) => void;
    saveDraftRoadmap: () => void;
    cancelDraftRoadmap: () => void;
    deleteRoadmap: (roadmapId: string) => void;
    setActiveRoadmap: (roadmapId: string | null) => void;
}

export const useGraphStore = create<GraphState>()(
    persist(
        (set, get) => ({
            nodes: [],
            edges: [],
            rawText: null,
            darkMode: true,
            sidebarCollapsed: false,
            selectedNodeId: null,
            selectedEdgeId: null,

            roadmaps: [],
            activeRoadmapId: null,
            isCreatingRoadmap: false,
            editingRoadmapId: null,
            draftRoadmapName: "",
            draftRoadmapNodeIds: [],

            onNodesChange: (changes) => {
                set((state) => {
                    const updatedNodes = applyNodeChanges(changes, state.nodes);
                    return { nodes: updatedNodes };
                });
            },

            onEdgesChange: (changes) => {
                set((state) => {
                    const updatedEdges = applyEdgeChanges(changes, state.edges);
                    const updatedNodes = recalculateNodeTypes(state.nodes, updatedEdges);
                    return { edges: updatedEdges, nodes: updatedNodes };
                });
            },

            onConnect: (connection) => {
                if (connection.source === connection.target) return;

                set((state) => {
                    const exists = state.edges.some(
                        (e) =>
                            e.source === connection.source && e.target === connection.target
                    );
                    if (exists) return state;
                    // Clear rawText since graph changed visually

                    const newEdge = makeEdge(connection.source!, connection.target!);
                    const updatedEdges = [...state.edges, newEdge];
                    let updatedNodes = recalculateNodeTypes(state.nodes, updatedEdges);
                    updatedNodes = applyDagreLayout(updatedNodes, updatedEdges);

                    return { edges: updatedEdges, nodes: updatedNodes, rawText: null };
                });
            },

            addNode: (label: string) => {
                const id = `node-${nodeIdCounter++}`;
                set((state) => {
                    const newNode: Node = {
                        id,
                        type: "skillNode",
                        position: { x: 0, y: 0 },
                        data: { label, skillType: "isolated" as SkillType },
                    };
                    const updatedNodes = [...state.nodes, newNode];
                    const layoutedNodes = applyDagreLayout(updatedNodes, state.edges);
                    return { nodes: layoutedNodes, rawText: null };
                });
            },

            deleteNode: (nodeId: string) => {
                set((state) => {
                    const updatedEdges = state.edges.filter(
                        (e) => e.source !== nodeId && e.target !== nodeId
                    );
                    let updatedNodes = state.nodes.filter((n) => n.id !== nodeId);
                    updatedNodes = recalculateNodeTypes(updatedNodes, updatedEdges);
                    updatedNodes = applyDagreLayout(updatedNodes, updatedEdges);
                    return {
                        nodes: updatedNodes,
                        edges: updatedEdges,
                        rawText: null,
                        selectedNodeId:
                            state.selectedNodeId === nodeId ? null : state.selectedNodeId,
                    };
                });
            },

            deleteEdge: (edgeId: string) => {
                set((state) => {
                    const updatedEdges = state.edges.filter((e) => e.id !== edgeId);
                    let updatedNodes = recalculateNodeTypes(state.nodes, updatedEdges);
                    updatedNodes = applyDagreLayout(updatedNodes, updatedEdges);
                    return {
                        nodes: updatedNodes,
                        edges: updatedEdges,
                        rawText: null,
                        selectedEdgeId:
                            state.selectedEdgeId === edgeId ? null : state.selectedEdgeId,
                    };
                });
            },

            updateNodeLabel: (nodeId: string, label: string) => {
                set((state) => ({
                    nodes: state.nodes.map((n) =>
                        n.id === nodeId ? { ...n, data: { ...n.data, label } } : n
                    ),
                    rawText: null,
                }));
            },

            selectNode: (nodeId: string | null) => {
                set({ selectedNodeId: nodeId, selectedEdgeId: null });
            },

            selectEdge: (edgeId: string | null) => {
                set({ selectedEdgeId: edgeId, selectedNodeId: null });
            },

            getSelectedNode: () => {
                const state = get();
                return state.nodes.find((n) => n.id === state.selectedNodeId);
            },

            getSelectedEdge: () => {
                const state = get();
                return state.edges.find((e) => e.id === state.selectedEdgeId);
            },

            applyTextDefinition: (text: string) => {
                const lines = text.split("\n");
                const nodeLabels = new Set<string>();
                const edgePairs: [string, string][] = [];

                for (const rawLine of lines) {
                    const line = rawLine.trim();
                    if (!line || line.startsWith("#") || line.startsWith("//")) continue;

                    if (line.includes("->")) {
                        const parts = line.split("->").map((s) => s.trim());
                        if (parts.length === 2 && parts[0] && parts[1]) {
                            nodeLabels.add(parts[0]);
                            nodeLabels.add(parts[1]);
                            edgePairs.push([parts[0], parts[1]]);
                        }
                    } else {
                        nodeLabels.add(line);
                    }
                }

                const state = get();
                const labelToId = new Map<string, string>();

                for (const node of state.nodes) {
                    const label = node.data.label as string;
                    if (nodeLabels.has(label)) {
                        labelToId.set(label, node.id);
                    }
                }

                const newNodes: Node[] = [...state.nodes];
                for (const label of nodeLabels) {
                    if (!labelToId.has(label)) {
                        const id = `node-${nodeIdCounter++}`;
                        labelToId.set(label, id);
                        newNodes.push({
                            id,
                            type: "skillNode",
                            position: { x: 0, y: 0 },
                            data: { label, skillType: "isolated" as SkillType },
                        });
                    }
                }

                const usedIds = new Set(labelToId.values());
                const filteredNodes = newNodes.filter((n) => usedIds.has(n.id));

                const newEdges: Edge[] = [];
                const edgeSet = new Set<string>();
                for (const [srcLabel, tgtLabel] of edgePairs) {
                    const srcId = labelToId.get(srcLabel)!;
                    const tgtId = labelToId.get(tgtLabel)!;
                    const key = `${srcId}-${tgtId}`;
                    if (!edgeSet.has(key) && srcId !== tgtId) {
                        edgeSet.add(key);
                        newEdges.push(makeEdge(srcId, tgtId));
                    }
                }

                let updatedNodes = recalculateNodeTypes(filteredNodes, newEdges);
                updatedNodes = applyDagreLayout(updatedNodes, newEdges);

                set({
                    nodes: updatedNodes,
                    edges: newEdges,
                    rawText: text,
                    selectedNodeId: null,
                    selectedEdgeId: null,
                });
            },

            getTextDefinition: () => {
                const state = get();

                // Return stored raw text (with comments) if available
                if (state.rawText !== null) return state.rawText;

                // Otherwise generate from graph data
                const lines: string[] = [];
                const nodesWithEdges = new Set<string>();

                for (const edge of state.edges) {
                    const src = state.nodes.find((n) => n.id === edge.source);
                    const tgt = state.nodes.find((n) => n.id === edge.target);
                    if (src && tgt) {
                        lines.push(`${src.data.label} -> ${tgt.data.label}`);
                        nodesWithEdges.add(src.id);
                        nodesWithEdges.add(tgt.id);
                    }
                }

                for (const node of state.nodes) {
                    if (!nodesWithEdges.has(node.id)) {
                        lines.push(node.data.label as string);
                    }
                }

                return lines.join("\n");
            },

            toggleDarkMode: () => {
                set((state) => ({ darkMode: !state.darkMode }));
            },

            toggleSidebar: () => {
                set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
            },

            // Roadmap Actions
            startCreatingRoadmap: () => {
                set({
                    isCreatingRoadmap: true,
                    editingRoadmapId: null,
                    draftRoadmapName: "",
                    draftRoadmapNodeIds: [],
                    activeRoadmapId: null,
                    selectedNodeId: null,
                    selectedEdgeId: null,
                });
            },

            startEditingRoadmap: (roadmapId: string) => {
                const state = get();
                const roadmapToEdit = state.roadmaps.find(r => r.id === roadmapId);
                if (!roadmapToEdit) return;

                set({
                    isCreatingRoadmap: true,
                    editingRoadmapId: roadmapId,
                    draftRoadmapName: roadmapToEdit.name,
                    draftRoadmapNodeIds: [...roadmapToEdit.nodeIds],
                    activeRoadmapId: null,
                    selectedNodeId: null,
                    selectedEdgeId: null,
                });
            },

            setDraftRoadmapName: (name: string) => {
                set({ draftRoadmapName: name });
            },

            toggleNodeInDraftRoadmap: (nodeId: string) => {
                set((state) => {
                    const exists = state.draftRoadmapNodeIds.includes(nodeId);
                    if (exists) {
                        return {
                            draftRoadmapNodeIds: state.draftRoadmapNodeIds.filter((id) => id !== nodeId),
                        };
                    } else {
                        return {
                            draftRoadmapNodeIds: [...state.draftRoadmapNodeIds, nodeId],
                        };
                    }
                });
            },

            saveDraftRoadmap: () => {
                set((state) => {
                    if (!state.draftRoadmapName.trim() || state.draftRoadmapNodeIds.length === 0) {
                        return state;
                    }

                    if (state.editingRoadmapId) {
                        // Update existing roadmap
                        const updatedRoadmaps = state.roadmaps.map(rm =>
                            rm.id === state.editingRoadmapId
                                ? { ...rm, name: state.draftRoadmapName.trim(), nodeIds: [...state.draftRoadmapNodeIds] }
                                : rm
                        );
                        return {
                            roadmaps: updatedRoadmaps,
                            isCreatingRoadmap: false,
                            editingRoadmapId: null,
                            draftRoadmapName: "",
                            draftRoadmapNodeIds: [],
                            activeRoadmapId: state.editingRoadmapId, // Auto focus the edited roadmap
                        };
                    } else {
                        // Create new roadmap
                        const newRoadmap: Roadmap = {
                            id: `roadmap-${Date.now()}`,
                            name: state.draftRoadmapName.trim(),
                            nodeIds: state.draftRoadmapNodeIds,
                            createdAt: Date.now(),
                        };

                        return {
                            roadmaps: [...state.roadmaps, newRoadmap],
                            isCreatingRoadmap: false,
                            editingRoadmapId: null,
                            draftRoadmapName: "",
                            draftRoadmapNodeIds: [],
                            activeRoadmapId: newRoadmap.id, // Auto focus the newly created roadmap
                        };
                    }
                });
            },

            cancelDraftRoadmap: () => {
                set({
                    isCreatingRoadmap: false,
                    editingRoadmapId: null,
                    draftRoadmapName: "",
                    draftRoadmapNodeIds: [],
                });
            },

            deleteRoadmap: (roadmapId: string) => {
                set((state) => ({
                    roadmaps: state.roadmaps.filter((r) => r.id !== roadmapId),
                    activeRoadmapId: state.activeRoadmapId === roadmapId ? null : state.activeRoadmapId,
                }));
            },

            setActiveRoadmap: (roadmapId: string | null) => {
                set({ activeRoadmapId: roadmapId, selectedNodeId: null, selectedEdgeId: null });
            },
        }),
        {
            name: "skillgraph-storage",
            partialize: (state) => ({
                nodes: state.nodes,
                edges: state.edges,
                rawText: state.rawText,
                darkMode: state.darkMode,
                sidebarCollapsed: state.sidebarCollapsed,
                roadmaps: state.roadmaps, // Persist created roadmaps
                activeRoadmapId: state.activeRoadmapId,
            }),
            onRehydrateStorage: () => {
                return (state) => {
                    if (state) {
                        syncNodeIdCounter(state.nodes);
                    }
                };
            },
        }
    )
);
