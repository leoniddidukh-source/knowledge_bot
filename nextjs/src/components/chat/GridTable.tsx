"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import { Grid } from "gridjs-react";
import "gridjs/dist/theme/mermaid.css";
import { Download } from "lucide-react";

interface GridTableProps {
  headers: string[];
  rows: string[][];
}

function escapeCsvField(field: string): string {
  if (field.includes(",") || field.includes('"') || field.includes("\n")) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

export function GridTable({ headers, rows }: GridTableProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleDownload = useCallback(() => {
    const csvLines = [
      headers.map(escapeCsvField).join(","),
      ...rows.map((row) => row.map(escapeCsvField).join(",")),
    ];
    const csv = csvLines.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "table_data.csv";
    link.click();
    URL.revokeObjectURL(url);
  }, [headers, rows]);

  if (!mounted) {
    return null;
  }

  return (
    <div ref={containerRef} className="my-4">
      <div className="flex justify-end mb-2">
        <button
          onClick={handleDownload}
          className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          CSV
        </button>
      </div>
      <Grid
        data={rows}
        columns={headers}
        sort={true}
        search={true}
        pagination={{ limit: 10 }}
        resizable={true}
        className={{
          container: "gridjs-table-container",
          table: "gridjs-table-element",
        }}
        style={{
          table: { "white-space": "nowrap" },
        }}
      />
    </div>
  );
}
