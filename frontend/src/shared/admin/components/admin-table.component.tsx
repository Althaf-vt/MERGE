import React from 'react';
import styles from './admin-table.module.css';
import type { AdminTableProps } from '../types/admin-ui.types';

export function AdminTable<T>({
    columns,
    data,
    keyExtractor,
    ariaLabel,
    isLoading = false,
    isFetching = false,
    loadingMessage = 'Loading records…',
    emptyMessage = 'No records found.',
    wrapperClassName = '',
    tableClassName = '',
    onRowClick,
}: AdminTableProps<T>): React.ReactElement {
    return (
        <div
            className={`${styles.tableWrapper} ${wrapperClassName}`.trim()}
            role="region"
            aria-label={ariaLabel ? `${ariaLabel} results` : 'Table results'}
            tabIndex={0}
        >
            <div role="status" className={styles.tableStatus}>
                {isLoading ? loadingMessage : isFetching ? 'Updating records…' : data.length === 0 ? emptyMessage : ''}
            </div>
            <table
                className={`${styles.table} ${tableClassName}`.trim()}
                aria-label={ariaLabel}
                aria-busy={isLoading || isFetching}
            >
                <thead>
                    <tr>
                        {columns.map((column, index) => (
                            <th
                                key={column.id || index}
                                className={column.className}
                                style={column.headerStyle}
                                scope="col"
                            >
                                {column.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {isLoading ? (
                        <tr>
                            <td colSpan={columns.length} className={styles.loadingCell}>
                                {loadingMessage}
                            </td>
                        </tr>
                    ) : data.length === 0 ? (
                        <tr>
                            <td colSpan={columns.length} className={styles.emptyCell}>
                                {emptyMessage}
                            </td>
                        </tr>
                    ) : (
                        data.map((item, index) => (
                            <tr
                                key={keyExtractor(item, index)}
                                className={`${styles.row} ${onRowClick ? styles.clickableRow : ''}`}
                                tabIndex={onRowClick ? 0 : undefined}
                                aria-keyshortcuts={onRowClick ? 'Enter Space' : undefined}
                                onClick={() => onRowClick?.(item)}
                                onKeyDown={
                                    onRowClick &&
                                    ((event) => {
                                        if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key))
                                            return;
                                        event.preventDefault();
                                        onRowClick(item);
                                    })
                                }
                            >
                                {columns.map((column, colIndex) => (
                                    <td key={column.id || colIndex} className={column.className} style={column.style}>
                                        {column.render(item, index)}
                                    </td>
                                ))}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
