import type { WidgetItem } from '../../../../shared/types/ui.types';

export type AdminTheme = 'dark' | 'light';

export type DashboardWidgetKind =
    | 'runs'
    | 'health'
    | 'cost'
    | 'failures'
    | 'traces'
    | 'evals'
    | 'tools'
    | 'models';

export interface DashboardWidget extends WidgetItem {
    kind: DashboardWidgetKind;
}
