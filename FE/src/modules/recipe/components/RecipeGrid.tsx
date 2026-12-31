import React from "react";
import { Alert, Button, Empty, Pagination, Skeleton } from "antd";
import { Icon } from "@iconify/react";
import { buildFileUrl } from "@/shared/utils/url.util";
import { getTotalMinutes, type Recipe } from "../recipe.model";

interface RecipeGridProps {
  data: Recipe[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  onOpen: (recipe: Recipe) => void;
}

export const RecipeGrid: React.FC<RecipeGridProps> = ({
  data,
  loading,
  error,
  onRetry,
  page,
  pageSize,
  total,
  onPageChange,
  onOpen,
}) => {
  if (loading) return <Skeleton active paragraph={{ rows: 4 }} />;
  if (error) {
    return (
      <Alert
        type="error"
        showIcon
        message="Không thể tải công thức"
        action={<Button size="small" onClick={onRetry}>Thử lại</Button>}
      />
    );
  }
  if (!data.length) return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có công thức" />;

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {data.map((recipe) => (
          <button
            key={recipe.id}
            type="button"
            onClick={() => onOpen(recipe)}
            className="flex min-w-0 flex-col items-stretch overflow-hidden rounded-2xl border border-solid border-slate-200 bg-white p-0 text-left cursor-pointer dark:border-slate-800 dark:bg-slate-900"
          >
            <span className="relative flex aspect-square items-center justify-center bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50">
              {recipe.imageUrl ? (
                <img
                  src={buildFileUrl(recipe.imageUrl)}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <Icon icon="solar:chef-hat-linear" width={40} />
              )}
              {recipe.isPopular && (
                <span className="absolute left-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                  Phổ biến
                </span>
              )}
            </span>
            <span className="p-2.5">
              <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {recipe.name}
              </span>
              <span className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Icon icon="solar:clock-circle-linear" width={14} />
                {getTotalMinutes(recipe) ? `${getTotalMinutes(recipe)} phút` : "--"}
                <span aria-hidden="true">·</span>
                {recipe.servings} người
              </span>
            </span>
          </button>
        ))}
      </div>
      {total > pageSize && (
        <div className="flex justify-center">
          <Pagination simple current={page} pageSize={pageSize} total={total} onChange={onPageChange} />
        </div>
      )}
    </>
  );
};
