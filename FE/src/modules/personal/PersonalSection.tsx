import React from "react";
import { Alert, Button, Skeleton } from "antd";

interface SectionProps {
  icon: React.ReactNode;
  title: string;
  linkText: string;
  onLink: () => void;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  emptyText: string;
  children: React.ReactNode[];
}

export const PersonalSection: React.FC<SectionProps> = ({
  icon,
  title,
  linkText,
  onLink,
  loading,
  error,
  onRetry,
  emptyText,
  children,
}) => (
  <section className="space-y-2">
    <div className="flex items-center justify-between gap-2">
      <h2 className="m-0 flex items-center gap-2 text-base font-semibold">
        <span className="flex text-emerald-700 dark:text-emerald-300">{icon}</span>
        {title}
      </h2>
      <Button type="link" size="small" className="px-0 font-semibold !text-emerald-700" onClick={onLink}>
        {linkText}
      </Button>
    </div>
    {loading ? (
      <Skeleton active paragraph={{ rows: 1 }} />
    ) : error ? (
      <Alert
        type="error"
        showIcon
        message="Không thể tải dữ liệu"
        action={
          <Button size="small" onClick={onRetry}>
            Thử lại
          </Button>
        }
      />
    ) : children.length ? (
      children
    ) : (
      <div className="rounded-2xl border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500 dark:border-slate-800">
        {emptyText}
      </div>
    )}
  </section>
);
