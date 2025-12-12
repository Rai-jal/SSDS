/**
 * Standardized Card Component
 * Consistent card styling across all dashboards
 */

"use client";

import { ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface StandardCardProps {
  title: string;
  description?: string;
  children: ReactNode;
  actions?: ReactNode;
  badge?: {
    label: string;
    count: number;
    variant?: "default" | "secondary" | "destructive" | "outline";
    className?: string;
  };
  className?: string;
}

export function StandardCard({
  title,
  description,
  children,
  actions,
  badge,
  className = "",
}: StandardCardProps) {
  return (
    <Card className={`bg-white border-0 shadow-lg ${className}`}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              {title}
            </CardTitle>
            {description && (
              <CardDescription className="text-gray-800 font-medium">
                {description}
              </CardDescription>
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
      <CardContent>{children}</CardContent>
    </Card>
  );
}
