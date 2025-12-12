/**
 * Standardized Stat Card Component
 * Consistent stat card styling across all dashboards
 */

"use client";

import { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number | string | ReactNode;
  description?: string;
  icon?: ReactNode;
  isLoading?: boolean;
  className?: string;
  variant?: "default" | "gradient";
  gradientColors?: {
    from: string;
    to: string;
    icon: string;
  };
}

export function StatCard({
  title,
  value,
  description,
  icon,
  isLoading = false,
  className = "",
  variant = "default",
  gradientColors,
}: StatCardProps) {
  const cardClassName =
    variant === "gradient" && gradientColors
      ? `bg-gradient-to-br ${gradientColors.from} ${gradientColors.to} text-white border-0 shadow-lg hover:shadow-xl transition-all duration-200 ${className}`
      : `bg-white border-0 shadow-lg hover:shadow-xl transition-all duration-200 ${className}`;

  const textColor = variant === "gradient" ? "text-white" : "text-gray-900";
  const descriptionColor =
    variant === "gradient" ? "text-white/80" : "text-gray-700";
  const iconColor =
    variant === "gradient"
      ? gradientColors?.icon || "text-white"
      : "text-green-600";

  return (
    <Card className={cardClassName}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className={`text-sm font-semibold ${textColor}`}>
          {title}
        </CardTitle>
        {icon && <div className={iconColor}>{icon}</div>}
      </CardHeader>
      <CardContent>
        <div className={`text-3xl font-bold ${textColor}`}>
          {isLoading ? <Loader2 className="h-6 w-6 animate-spin" /> : value}
        </div>
        {description && (
          <p className={`text-xs mt-1 ${descriptionColor}`}>{description}</p>
        )}
      </CardContent>
    </Card>
  );
}
