import type React from 'react';

export type AdminModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface AdminModalProps {
    isOpen?: boolean;
    onClose: () => void;
    title?: React.ReactNode;
    subtitle?: React.ReactNode;
    headerContent?: React.ReactNode;
    showCloseButton?: boolean;
    size?: AdminModalSize;
    maxWidth?: string;
    className?: string;
    contentClassName?: string;
    children: React.ReactNode;
}

export interface AdminPageTransitionProps {
    children: React.ReactNode;
    className?: string;
}

export interface AdminPaginationProps {
    page: number;
    limit: number;
    total: number;
    onPageChange: (newPage: number) => void;
    isLoading?: boolean;
    className?: string;
}

export interface AdminTableColumn<T> {
    id?: string;
    header: React.ReactNode;
    render: (item: T, index: number) => React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
    headerStyle?: React.CSSProperties;
}

export interface AdminTableProps<T> {
    columns: AdminTableColumn<T>[];
    data: readonly T[];
    keyExtractor: (item: T, index: number) => string;
    ariaLabel?: string;
    isLoading?: boolean;
    isFetching?: boolean;
    loadingMessage?: string;
    emptyMessage?: string;
    wrapperClassName?: string;
    tableClassName?: string;
    onRowClick?: (item: T) => void;
}

export interface MetricTrend {
    value: string | number;
    direction?: 'up' | 'down' | 'neutral';
    isPositive?: boolean;
}
