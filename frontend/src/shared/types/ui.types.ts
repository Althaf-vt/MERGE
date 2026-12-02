import type React from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';

export interface AuthLayoutProps {
    children: React.ReactNode;
}

export interface KycLayoutProps {
    children: React.ReactNode;
}

export interface DataTableColumn<T> {
    id?: string;
    header: React.ReactNode;
    render: (item: T, index: number) => React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
    headerStyle?: React.CSSProperties;
}

export interface DataTableProps<T> {
    columns: DataTableColumn<T>[];
    data: T[];
    keyExtractor: (item: T, index: number) => string;
    isLoading?: boolean;
    skeletonRowCount?: number;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyIcon?: React.ReactNode;
    emptyStateNode?: React.ReactNode;
    page?: number;
    limit?: number;
    total?: number;
    onPageChange?: (newPage: number) => void;
    wrapperClassName?: string;
    tableClassName?: string;
    onRowClick?: (item: T, index: number) => void;
}

export type ColorMode = 'elevation' | 'uniform' | 'alternating';

export interface TopographyProps {
    lowColor?: string;
    midColor?: string;
    highColor?: string;
    speed?: number;
    morphAmount?: number;
    morphSpeed?: number;
    bands?: number;
    thickness?: number;
    scale?: number;
    pixelSize?: number;
    glow?: number;
    colorMode?: ColorMode;
    contrast?: number;
    brightness?: number;
    fillBands?: boolean;
    opacity?: number;
    grain?: boolean;
    grainIntensity?: number;
    mouseInteraction?: boolean;
    mouseRadius?: number;
    mouseStrength?: number;
    lightMode?: boolean;
    className?: string;
}

export type WidgetSize = 'sm' | 'wide' | 'tall' | 'lg';

export interface WidgetItem {
    id: string;
    size: WidgetSize;
    label?: string;
}

export interface DraggableWidgetGridProps {
    items?: WidgetItem[];
    onChange?: (items: WidgetItem[]) => void;
    renderItem?: (item: WidgetItem, size: WidgetSize) => ReactNode;
    editable?: boolean;
    maxColumns?: number;
    cellSize?: number;
    gap?: number;
    radius?: number;
    className?: string;
}

export interface Placement {
    id: string;
    col: number;
    row: number;
    w: number;
    h: number;
}

export interface Box {
    col: number;
    row: number;
    w: number;
    h: number;
}

export interface Slot {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

export interface Candidate {
    order: WidgetItem[];
    slot: Slot;
}

export interface Press {
    timer: number;
    pointerId: number;
    x: number;
    y: number;
}

export type Phase = 'idle' | 'holding' | 'lifted';

export interface WidgetHandlers {
    start: (id: string) => void;
    drag: () => void;
    end: (id: string) => void;
    key: (e: ReactKeyboardEvent, id: string) => void;
    swallow: () => boolean;
    suppressClick: () => void;
}
