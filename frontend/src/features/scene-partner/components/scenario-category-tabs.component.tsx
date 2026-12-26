import React from 'react';
import { PillTabs } from '../../../shared/components/ui/pill-tabs/pill-tabs.component';
import type { ScenarioCategoryTabsProps } from '../types/scene-partner.types';
import { SCENARIO_CATEGORY_TABS } from '../constants/scene-partner.constants';

export const ScenarioCategoryTabs: React.FC<ScenarioCategoryTabsProps> = ({ activeCategory, onSelectCategory }) => {
    return (
        <PillTabs
            items={SCENARIO_CATEGORY_TABS}
            activeKey={activeCategory}
            onChange={onSelectCategory}
            layoutIdPrefix="scene-category"
            ariaLabel="Scenario categories"
            size="sm"
        />
    );
};
