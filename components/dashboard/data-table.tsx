/**
 * Standardized Data Table Component
 * Consistent table styling and behavior across all dashboards
 */

"use client";

import { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Search, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  title: string;
  description?: string;
  data: T[];
  columns: Column<T>[];
  searchable?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  actions?: ReactNode;
  badge?: {
    label: string;
    count: number;
    variant?: "default" | "secondary" | "destructive" | "outline";
    className?: string;
  };
  className?: string;
}

export function DataTable<T extends { id: string }>({
  title,
  description,
  data,
  columns,
  searchable = true,
  searchPlaceholder = "Search...",
  searchValue = "",
  onSearchChange,
  isLoading = false,
  emptyMessage = "No data found",
  emptyIcon,
  actions,
  badge,
  className = "",
}: DataTableProps<T>) {
  return (
    <Card className={`bg-white border-0 shadow-lg ${className}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl font-bold">{title}</CardTitle>
            {description && (
              <CardDescription>{description}</CardDescription>
            )}
          </div>
          <div className="flex items-center gap-2">
            {badge && (
              <Badge
                variant={badge.variant || "secondary"}
                className={badge.className}
              >
                {badge.count} {badge.label}
              </Badge>
            )}
            {actions}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {searchable && (
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder={searchPlaceholder}
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              className="pl-10"
            />
          </div>
        )}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-green-600" />
          </div>
        ) : data.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            {emptyIcon || <Loader2 className="h-12 w-12 mx-auto mb-2 text-gray-300" />}
            <p>{emptyMessage}</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                {columns.map((column) => (
                  <TableHead key={column.key} className={column.className}>
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((item) => (
                <TableRow
                  key={item.id}
                  className="hover:bg-gray-50 transition-colors"
                >
                  {columns.map((column) => (
                    <TableCell key={column.key} className={column.className}>
                      {column.render
                        ? column.render(item)
                        : (item as any)[column.key]}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

