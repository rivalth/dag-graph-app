"use client";

import React, { memo } from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import type { SkillType } from "@/store/useGraphStore";

const typeConfig: Record<
    SkillType,
    {
        label: string;
        bg: string;
        border: string;
        borderStyle: string;
        badge: string;
        badgeText: string;
        shadow: string;
        textColor: string;
        glowColor: string;
    }
> = {
    competency: {
        label: "Yetkinlik",
        bg: "bg-gray-900 dark:bg-gray-100",
        border: "border-gray-700 dark:border-gray-300",
        borderStyle: "border-solid",
        badge: "bg-gray-700 dark:bg-gray-300",
        badgeText: "text-gray-200 dark:text-gray-800",
        shadow: "shadow-lg shadow-gray-900/30 dark:shadow-gray-100/10",
        textColor: "text-gray-100 dark:text-gray-900",
        glowColor: "shadow-gray-500/50 dark:shadow-gray-300/40",
    },
    technical: {
        label: "Teknik Beceri",
        bg: "bg-gray-600 dark:bg-neutral-500",
        border: "border-gray-500 dark:border-neutral-400",
        borderStyle: "border-solid",
        badge: "bg-gray-500 dark:bg-neutral-400",
        badgeText: "text-gray-100 dark:text-neutral-900",
        shadow: "shadow-md shadow-gray-600/20 dark:shadow-neutral-500/10",
        textColor: "text-gray-100 dark:text-neutral-100",
        glowColor: "shadow-gray-400/50 dark:shadow-neutral-400/40",
    },
    atomic: {
        label: "Atomik Beceri",
        bg: "bg-gray-300 dark:bg-neutral-700",
        border: "border-gray-400 dark:border-neutral-600",
        borderStyle: "border-dashed",
        badge: "bg-gray-400 dark:bg-neutral-600",
        badgeText: "text-gray-800 dark:text-neutral-200",
        shadow: "shadow-sm shadow-gray-300/20 dark:shadow-neutral-700/10",
        textColor: "text-gray-800 dark:text-neutral-200",
        glowColor: "shadow-gray-400/50 dark:shadow-neutral-500/40",
    },
    isolated: {
        label: "İzole",
        bg: "bg-white dark:bg-neutral-800",
        border: "border-gray-300 dark:border-neutral-600",
        borderStyle: "border-dotted",
        badge: "bg-gray-200 dark:bg-neutral-700",
        badgeText: "text-gray-600 dark:text-neutral-300",
        shadow: "shadow-sm shadow-gray-200/30 dark:shadow-neutral-800/10",
        textColor: "text-gray-800 dark:text-neutral-200",
        glowColor: "shadow-gray-300/50 dark:shadow-neutral-600/40",
    },
};

function SkillNode({ data, selected }: NodeProps) {
    const skillType = (data.skillType as SkillType) || "isolated";
    const config = typeConfig[skillType];
    const isHighlighted = data.highlighted as boolean | undefined;
    const isDimmed = data.dimmed as boolean | undefined;

    return (
        <div
            className={`
        relative px-5 py-4 rounded-lg border-2 min-w-[180px] max-w-[260px]
        transition-all duration-300 ease-out
        ${config.bg} ${config.border} ${config.borderStyle}
        ${isHighlighted ? `shadow-xl ${config.glowColor} scale-[1.03]` : config.shadow}
        ${isDimmed ? "opacity-25 scale-[0.97]" : ""}
        ${selected ? "ring-2 ring-gray-400 dark:ring-neutral-400 ring-offset-2 ring-offset-gray-50 dark:ring-offset-neutral-950 scale-[1.04]" : ""}
        ${!isDimmed ? "hover:scale-[1.01]" : ""} cursor-pointer
      `}
        >
            {/* Source handle (top) — edges exit upward in BT layout */}
            <Handle
                type="source"
                position={Position.Top}
                className="!w-2.5 !h-2.5 !bg-gray-400 dark:!bg-neutral-500 !border-2 !border-gray-300 dark:!border-neutral-600 !-top-1.5 hover:!bg-gray-600 dark:hover:!bg-neutral-300 transition-colors"
            />

            {/* Label */}
            <div
                className={`node-label
          font-mono text-sm font-semibold tracking-wide truncate
          ${config.textColor}
        `}
            >
                {data.label as string}
            </div>

            {/* Type badge */}
            <div
                className={`node-badge
          mt-2.5 inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest
          ${config.badge} ${config.badgeText}
        `}
            >
                {config.label}
            </div>

            {/* Target handle (bottom) — edges enter from below in BT layout */}
            <Handle
                type="target"
                position={Position.Bottom}
                className="!w-2.5 !h-2.5 !bg-gray-400 dark:!bg-neutral-500 !border-2 !border-gray-300 dark:!border-neutral-600 !-bottom-1.5 hover:!bg-gray-600 dark:hover:!bg-neutral-300 transition-colors"
            />
        </div>
    );
}

export default memo(SkillNode);
