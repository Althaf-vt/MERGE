import React from 'react';
import { PillTabs } from '../../../shared/components/ui/pill-tabs/pill-tabs.component';
import type { PendingDirectionFilter } from '../../../shared/types/connections.types';
import type { PendingSubfilterProps } from '../types/connections.types';

export const PendingSubfilter: React.FC<PendingSubfilterProps> = ({
    currentFilter,
    onFilterChange,
    counts,
    disabled = false,
}) => {
    const items = [
        { key: 'ALL' as const, label: 'All Pending', count: counts?.all },
        { key: 'RECEIVED' as const, label: 'Received', count: counts?.received },
        { key: 'SENT' as const, label: 'Sent', count: counts?.sent },
    ];

    return (
        <div style={{ marginTop: '1rem', marginBottom: '0.25rem' }}>
            <PillTabs<PendingDirectionFilter>
                items={items}
                activeKey={currentFilter}
                onChange={onFilterChange}
                layoutIdPrefix="pending-subfilter"
                ariaLabel="Filter pending requests by direction"
                size="sm"
                roleMode="group"
                disabled={disabled}
            />
        </div>
    );
};
