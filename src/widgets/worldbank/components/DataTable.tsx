import React, { useState, useMemo } from 'react';
import { WorldBankDataPoint } from '../../../services/worldBankApi';
import { DataTable as DsDataTable, Text } from '../../../ds';

interface Props {
  data: WorldBankDataPoint[];
}

type SortField = 'TIME_PERIOD' | 'OBS_VALUE' | 'REF_AREA';
type SortOrder = 'asc' | 'desc';

/**
 * DataTable — this widget's own table, distinct from ds/components/DataTable.tsx.
 * Its row shape (a flat array of {TIME_PERIOD, OBS_VALUE, REF_AREA}) and sort needs
 * (single active column, toggling asc/desc) match the shared ds DataTable's
 * columns/sortCol/sortDir/onSort API exactly, so this delegates to it directly
 * rather than hand-rolling react95 Table primitives — the shared component already
 * composes react95's Table/TableHead/TableHeadCell/TableBody/TableRow/TableDataCell
 * with the correct Win95 bevel, sort-arrow header, and mono numeric cell font.
 */
export const DataTable: React.FC<Props> = ({ data }) => {
  const [sortField, setSortField] = useState<SortField>('TIME_PERIOD');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const handleSort = (field: string) => {
    const nextField = field as SortField;
    if (sortField === nextField) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(nextField);
      setSortOrder('desc');
    }
  };

  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => {
      let valA: string | number = a[sortField] || '';
      let valB: string | number = b[sortField] || '';

      if (sortField === 'OBS_VALUE' || sortField === 'TIME_PERIOD') {
        valA = Number(valA);
        valB = Number(valB);
        if (isNaN(valA)) valA = 0;
        if (isNaN(valB)) valB = 0;
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortField, sortOrder]);

  if (sortedData.length === 0) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <Text color="muted">No data available for selected filters.</Text>
      </div>
    );
  }

  return (
    <DsDataTable
      data={sortedData}
      columns={[
        { key: 'TIME_PERIOD', label: 'Year', width: 100, sortable: true },
        {
          key: 'OBS_VALUE',
          label: 'Value',
          width: 140,
          align: 'right',
          sortable: true,
          render: (value: string) => Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 }),
        },
        { key: 'REF_AREA', label: 'Region', sortable: true },
      ]}
      sortCol={sortField}
      sortDir={sortOrder}
      onSort={handleSort}
      rowHeight="default"
      style={{ height: '100%' }}
    />
  );
};
