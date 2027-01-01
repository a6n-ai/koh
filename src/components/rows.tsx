import { Table } from "@astryxdesign/core/Table";
import type { ReactNode } from "react";

export function Rows({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  const data = rows.map((cells, id) => ({ id, cells }));
  return <Table data={data} idKey="id" density="compact" columns={head.map((header, i) => ({ key: String(i), header, renderCell: (row: (typeof data)[number]) => row.cells[i] }))} />;
}
