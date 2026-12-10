import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Button,
} from "@mui/material";
import type { ReactNode } from "react";
import { Empty } from "./Feedback";
export interface Column<T> {
  key: string;
  title: string;
  render: (row: T) => ReactNode;
}
export function DataTable<T>({
  rows,
  columns,
  total,
  page,
  onPage,
  rowKey,
  onOpen,
}: {
  rows: T[];
  columns: Column<T>[];
  total: number;
  page: number;
  onPage: (page: number) => void;
  rowKey: (row: T) => string | number;
  onOpen?: (row: T) => void;
}) {
  return (
    <Paper variant="outlined">
      <TableContainer
        tabIndex={0}
        role="region"
        aria-label="Scrollable records"
      >
        <Table aria-label="Records" sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow>
              {columns.map((c) => (
                <TableCell key={c.key}>{c.title}</TableCell>
              ))}
              {onOpen && <TableCell>Details</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={rowKey(row)} hover>
                {columns.map((c) => (
                  <TableCell key={c.key}>{c.render(row)}</TableCell>
                ))}
                {onOpen && (
                  <TableCell>
                    <Button
                      size="small"
                      onClick={() => onOpen(row)}
                      aria-label={`View record ${rowKey(row)}`}
                    >
                      View
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {rows.length === 0 && <Empty>No records match your filters.</Empty>}
      <TablePagination
        component="div"
        count={total}
        rowsPerPage={20}
        rowsPerPageOptions={[20]}
        page={page}
        onPageChange={(_, next) => onPage(next)}
      />
    </Paper>
  );
}
