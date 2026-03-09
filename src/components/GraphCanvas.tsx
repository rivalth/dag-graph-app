"use client";

import React, { useCallback, useMemo } from "react";
import {
    ReactFlow,
    Background,
    Controls,
    BackgroundVariant,
    NodeTypes,
    SelectionMode,
    Node,
    Edge,
    MarkerType,
    useReactFlow,
    Viewport,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import dagre from "@dagrejs/dagre";
import { useGraphStore } from "@/store/useGraphStore";
import SkillNode from "./SkillNode";
import SearchBar from "./SearchBar";

export default function GraphCanvas() {
    const nodes = useGraphStore((s) => s.nodes);
    const edges = useGraphStore((s) => s.edges);
    const onNodesChange = useGraphStore((s) => s.onNodesChange);
    const onEdgesChange = useGraphStore((s) => s.onEdgesChange);
    const onConnect = useGraphStore((s) => s.onConnect);
    const selectNode = useGraphStore((s) => s.selectNode);
    const selectEdge = useGraphStore((s) => s.selectEdge);
    const selectedNodeId = useGraphStore((s) => s.selectedNodeId);
    const selectedEdgeId = useGraphStore((s) => s.selectedEdgeId);
    const darkMode = useGraphStore((s) => s.darkMode);

    // Roadmap state
    const roadmaps = useGraphStore((s) => s.roadmaps);
    const activeRoadmapId = useGraphStore((s) => s.activeRoadmapId);
    const isCreatingRoadmap = useGraphStore((s) => s.isCreatingRoadmap);
    const draftRoadmapNodeIds = useGraphStore((s) => s.draftRoadmapNodeIds);
    const toggleNodeInDraftRoadmap = useGraphStore((s) => s.toggleNodeInDraftRoadmap);

    const { setCenter } = useReactFlow();

    const nodeTypes: NodeTypes = useMemo(
        () => ({
            skillNode: SkillNode,
        }),
        []
    );

    // Compute which nodes and edges are connected to the selected node
    const { connectedNodeIds, connectedEdgeIds } = useMemo(() => {
        if (!selectedNodeId) return { connectedNodeIds: new Set<string>(), connectedEdgeIds: new Set<string>() };

        const connNodes = new Set<string>([selectedNodeId]);
        const connEdges = new Set<string>();

        for (const edge of edges) {
            if (edge.source === selectedNodeId || edge.target === selectedNodeId) {
                connEdges.add(edge.id);
                connNodes.add(edge.source);
                connNodes.add(edge.target);
            }
        }

        return { connectedNodeIds: connNodes, connectedEdgeIds: connEdges };
    }, [selectedNodeId, edges]);

    // Inject highlight state into node data (supports roadmap creation and standard paths)
    // Runs Dagre layout locally if viewing a roadmap so it's perfectly packed and structured 
    const highlightedNodes = useMemo(() => {
        // 1. If actively viewing a roadmap, ONLY return nodes in that roadmap + Re-layout!
        if (activeRoadmapId) {
            const activeRoadmap = roadmaps.find(r => r.id === activeRoadmapId);
            if (activeRoadmap) {
                const nodeSet = new Set(activeRoadmap.nodeIds);
                const roadmapNodes = nodes.filter(n => nodeSet.has(n.id));
                const roadmapEdges = edges.filter(e => nodeSet.has(e.source) && nodeSet.has(e.target));

                // Apply dynamic local layout for this specific roadmap
                const g = new dagre.graphlib.Graph();
                g.setDefaultEdgeLabel(() => ({}));
                g.setGraph({ rankdir: "BT", nodesep: 60, ranksep: 80 });

                roadmapNodes.forEach((node) => {
                    g.setNode(node.id, { width: 220, height: 72 }); // NODE_WIDTH and NODE_HEIGHT
                });

                roadmapEdges.forEach((edge) => {
                    g.setEdge(edge.source, edge.target);
                });

                dagre.layout(g);

                return roadmapNodes.map((node) => {
                    const nodeWithPosition = g.node(node.id);
                    return {
                        ...node,
                        position: {
                            x: nodeWithPosition.x - 220 / 2,
                            y: nodeWithPosition.y - 72 / 2,
                        },
                        data: {
                            ...node.data,
                            highlighted: false,
                            dimmed: false,
                        },
                    };
                });
            }
        }

        let baseNodes = nodes;

        // 2. If creating a roadmap, highlight selected, dim unselected
        if (isCreatingRoadmap) {
            const draftSet = new Set(draftRoadmapNodeIds);
            return baseNodes.map((node) => ({
                ...node,
                data: {
                    ...node.data,
                    highlighted: draftSet.has(node.id),
                    dimmed: draftSet.size > 0 && !draftSet.has(node.id),
                },
            }));
        }

        // 3. Normal selection mode
        if (!selectedNodeId) return baseNodes;

        return baseNodes.map((node) => ({
            ...node,
            data: {
                ...node.data,
                highlighted: connectedNodeIds.has(node.id),
                dimmed: !connectedNodeIds.has(node.id),
            },
        }));
    }, [nodes, edges, selectedNodeId, connectedNodeIds, isCreatingRoadmap, draftRoadmapNodeIds, activeRoadmapId, roadmaps]);

    // Style edges based on highlight
    const styledEdges = useMemo(() => {
        // If in a roadmap, only show edges between visible nodes
        let baseEdges = edges;
        if (activeRoadmapId) {
            const activeRoadmap = roadmaps.find(r => r.id === activeRoadmapId);
            if (activeRoadmap) {
                const nodeSet = new Set(activeRoadmap.nodeIds);
                baseEdges = edges.filter(e => nodeSet.has(e.source) && nodeSet.has(e.target));
            }
        }

        return baseEdges.map((e) => {
            const isSelectedEdge = e.id === selectedEdgeId;
            const isConnected = connectedEdgeIds.has(e.id);
            const hasSelection = !!selectedNodeId && !isCreatingRoadmap;

            let stroke: string;
            let strokeWidth: number;
            let opacity: number;
            let animated = false;

            if (isSelectedEdge) {
                stroke = darkMode ? "#fff" : "#000";
                strokeWidth = 3;
                opacity = 1;
            } else if (hasSelection && isConnected) {
                stroke = darkMode ? "#a0a0a0" : "#444";
                strokeWidth = 2.5;
                opacity = 1;
                animated = true;
            } else if (hasSelection && !isConnected) {
                stroke = darkMode ? "#333" : "#ccc";
                strokeWidth = 1;
                opacity = 0.3;
            } else {
                stroke = darkMode ? "#555" : "#888";
                strokeWidth = 1.5;
                opacity = 1;
            }

            return {
                ...e,
                animated,
                style: {
                    stroke,
                    strokeWidth,
                    opacity,
                    transition: "all 0.3s ease",
                },
                markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: stroke,
                },
            };
        });
    }, [edges, selectedNodeId, selectedEdgeId, connectedEdgeIds, darkMode, isCreatingRoadmap, activeRoadmapId, roadmaps]);

    const onNodeClick = useCallback(
        (_: React.MouseEvent, node: Node) => {
            if (isCreatingRoadmap) {
                toggleNodeInDraftRoadmap(node.id);
                return; // Do not zoom or open sidebar details
            }

            selectNode(node.id);
            const x = node.position.x + (node.measured?.width || 150) / 2;
            const y = node.position.y + (node.measured?.height || 50) / 2;
            setCenter(x, y, { duration: 800, zoom: 1 });
        },
        [selectNode, setCenter, isCreatingRoadmap, toggleNodeInDraftRoadmap]
    );

    const onEdgeClick = useCallback(
        (_: React.MouseEvent, edge: Edge) => {
            selectEdge(edge.id);
        },
        [selectEdge]
    );

    const onPaneClick = useCallback(() => {
        if (isCreatingRoadmap) return; // Do not clear selection while building draft
        selectNode(null);
        selectEdge(null);
    }, [selectNode, selectEdge, isCreatingRoadmap]);

    // O(1) DOM updates for LoD and Draft State bypassing React re-renders
    const onMoveStart = useCallback(() => {
        document.getElementById("rf-wrapper")?.classList.add("is-panning");
    }, []);

    const onMoveEnd = useCallback(() => {
        document.getElementById("rf-wrapper")?.classList.remove("is-panning");
    }, []);

    const onMove = useCallback((_: MouseEvent | TouchEvent | null, viewport: Viewport) => {
        const wrapper = document.getElementById("rf-wrapper");
        if (!wrapper) return;

        // LoD: Hide text content if zoomed out past 0.6
        if (viewport.zoom < 0.6) {
            wrapper.classList.add("is-zoomed-out");
        } else {
            wrapper.classList.remove("is-zoomed-out");
        }
    }, []);

    // Pre-compute navigation targets for all nodes to ensure instant response on keypress
    const navigationMap = useMemo(() => {
        const map: Record<string, { up: string | null; down: string | null; left: string | null; right: string | null }> = {};

        nodes.forEach((node) => {
            const currentX = node.position.x;
            const currentY = node.position.y;

            let up: string | null = null;
            let down: string | null = null;
            let left: string | null = null;
            let right: string | null = null;

            // Up/Down (Logical DAG traversal)
            const downEdges = edges.filter((e) => e.target === node.id);
            const upEdges = edges.filter((e) => e.source === node.id);

            if (downEdges.length > 0) {
                const candidates = nodes.filter((n) => downEdges.some((e) => e.source === n.id));
                if (candidates.length > 0) {
                    candidates.sort((a, b) => Math.abs(a.position.x - currentX) - Math.abs(b.position.x - currentX));
                    down = candidates[0].id;
                }
            }

            if (upEdges.length > 0) {
                const candidates = nodes.filter((n) => upEdges.some((e) => e.target === n.id));
                if (candidates.length > 0) {
                    candidates.sort((a, b) => Math.abs(a.position.x - currentX) - Math.abs(b.position.x - currentX));
                    up = candidates[0].id;
                }
            }

            // Left/Right (Spatial sibling traversal)
            const Y_TOLERANCE = 150;
            const siblings = nodes.filter((n) => n.id !== node.id && Math.abs(n.position.y - currentY) <= Y_TOLERANCE);

            const leftSiblings = siblings.filter((n) => n.position.x < currentX);
            if (leftSiblings.length > 0) {
                leftSiblings.sort((a, b) => Math.abs(a.position.x - currentX) - Math.abs(b.position.x - currentX));
                left = leftSiblings[0].id;
            }

            const rightSiblings = siblings.filter((n) => n.position.x > currentX);
            if (rightSiblings.length > 0) {
                rightSiblings.sort((a, b) => Math.abs(a.position.x - currentX) - Math.abs(b.position.x - currentX));
                right = rightSiblings[0].id;
            }

            map[node.id] = { up, down, left, right };
        });

        return map;
    }, [nodes, edges]);

    // Handle Alt + Arrow keys to traverse graph connections
    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.altKey && ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) {
                if (!selectedNodeId) return;

                e.preventDefault();

                const targets = navigationMap[selectedNodeId];
                if (!targets) return;

                let nextNodeId: string | null = null;

                if (e.key === "ArrowDown") nextNodeId = targets.down;
                else if (e.key === "ArrowUp") nextNodeId = targets.up;
                else if (e.key === "ArrowLeft") nextNodeId = targets.left;
                else if (e.key === "ArrowRight") nextNodeId = targets.right;

                if (nextNodeId) {
                    selectNode(nextNodeId);
                    // Fast duration since calculation lag is gone
                    const node = nodes.find(n => n.id === nextNodeId);
                    if (node) {
                        const x = node.position.x + (node.measured?.width || 150) / 2;
                        const y = node.position.y + (node.measured?.height || 50) / 2;
                        setCenter(x, y, { duration: 400, zoom: 1 });
                    }
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedNodeId, navigationMap, selectNode, setCenter, nodes]);

    return (
        <div id="rf-wrapper" className="flex-1 h-full relative">
            <ReactFlow
                nodes={highlightedNodes}
                edges={styledEdges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onNodeClick={onNodeClick}
                onEdgeClick={onEdgeClick}
                onPaneClick={onPaneClick}
                onMoveStart={onMoveStart}
                onMoveEnd={onMoveEnd}
                onMove={onMove}
                nodeTypes={nodeTypes}
                selectionMode={SelectionMode.Partial}
                fitView
                fitViewOptions={{ padding: 0.3 }}
                minZoom={0.1}
                onlyRenderVisibleElements={true}
                defaultEdgeOptions={{
                    type: "step", // Vastly cheaper to render than bezier
                    style: { stroke: darkMode ? "#555" : "#888", strokeWidth: 1.5 },
                    animated: false,
                }}
                proOptions={{ hideAttribution: true }}
                className={darkMode ? "bg-neutral-950" : "bg-gray-50"}
                deleteKeyCode={null}
            >
                <Background
                    variant={BackgroundVariant.Dots}
                    gap={24}
                    size={1}
                    color={darkMode ? "#2a2a2a" : "#d1d5db"}
                />
                <Controls
                    position="bottom-right"
                    className={darkMode
                        ? "!bg-neutral-900 !border-neutral-700 !shadow-lg !rounded-lg overflow-hidden [&>button]:!border-neutral-700 [&>button]:!bg-neutral-900 [&>button:hover]:!bg-neutral-800"
                        : "!bg-white !border-gray-200 !shadow-lg !rounded-lg overflow-hidden [&>button]:!border-gray-200 [&>button]:!bg-white [&>button:hover]:!bg-gray-50"
                    }
                />

                <SearchBar />
            </ReactFlow>

            {/* Empty state */}
            {nodes.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-center">
                        <div className="text-gray-300 dark:text-neutral-700 text-6xl mb-4 font-mono">⬡</div>
                        <p className="text-gray-400 dark:text-neutral-600 font-mono text-sm tracking-wide">
                            Yeni bir beceri ekleyerek başlayın
                        </p>
                        <p className="text-gray-300 dark:text-neutral-700 font-mono text-xs mt-2 tracking-wider">
                            Kenar çubuğunu kullanarak düğüm ekleyin
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
