import React from 'react';
import { PillTabs } from '../../../shared/components/ui/pill-tabs/pill-tabs.component';
import { CONNECTIONS_TABS_CONFIG } from '../constants/connections.constants';
import type { ConnectionsTab } from '../../../shared/types/connections.types';
import type { ConnectionsTabsHeaderProps } from '../types/connections.types';

export const ConnectionsTabsHeader: React.FC<ConnectionsTabsHeaderProps> = ({ activeTab, onSelectTab, counts }) => {
    const getTabCount = (tabKey: ConnectionsTab): number | undefined => {
        if (!counts) return undefined;
        switch (tabKey) {
            case 'ACTIVE':
                return counts.active;
            case 'PENDING':
                return counts.pending;
            case 'SHORTLISTED':
                return counts.shortlisted;
            case 'REVIEW_LATER':
                return counts.reviewLater;
            default:
                return undefined;
        }
    };

    const items = CONNECTIONS_TABS_CONFIG.map((tab) => ({
        key: tab.key,
        label: tab.label,
        count: getTabCount(tab.key),
        id: `tab-${tab.key.toLowerCase()}`,
        controls: `tabpanel-${tab.key.toLowerCase()}`,
    }));

    return (
        <nav aria-label="Connection tabs" style={{ marginBottom: '0.5rem' }}>
            <PillTabs<ConnectionsTab>
                items={items}
                activeKey={activeTab}
                onChange={onSelectTab}
                layoutIdPrefix="connections-tab"
                ariaLabel="Connection tabs"
                size="md"
            />
        </nav>
    );
};
