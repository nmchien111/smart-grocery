import { Card, Empty, Progress, Tag } from "antd";
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  DeleteOutlined,
  FireOutlined,
  RiseOutlined,
  ShoppingCartOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import type { ReportSpending as Spending } from "../report.model";
import { formatReportDecimal } from "../reportSummary.util";
import { ReportMetric } from "./ReportMetric";

type Value = Spending["purchase"];

function valueText(value: Value): string {
  return `${formatReportDecimal(value.recordedValue)} ₫`;
}

function growthBadge(percent: string | null): React.ReactNode {
  if (percent === null) {
    return (
      <Tag className="rounded-full px-2 py-0 text-xs" color="default">
        N/A
      </Tag>
    );
  }
  const rounded = formatReportDecimal(percent);
  if (/^-?0+(?:\.0+)?$/.test(percent)) {
    return (
      <Tag className="rounded-full px-2 py-0 text-xs" color="default">
        0%
      </Tag>
    );
  }
  if (!percent.startsWith("-")) {
    return (
      <Tag icon={<ArrowUpOutlined />} color="error" className="rounded-full px-2 py-0 text-xs">
        +{rounded}%
      </Tag>
    );
  }
  return (
    <Tag icon={<ArrowDownOutlined />} color="success" className="rounded-full px-2 py-0 text-xs">
      {rounded}%
    </Tag>
  );
}

const CATEGORY_VALUES = [
  { key: "purchase", label: "Nhập kho", dot: "bg-sky-600" },
  { key: "consumption", label: "Tiêu thụ", dot: "bg-emerald-600" },
  { key: "waste", label: "Lãng phí", dot: "bg-amber-500" },
] as const;

export function ReportSpending({ data }: { data: Spending }) {
  const values = [data.purchase, data.consumption, data.waste];
  const missing = values.reduce((total, item) => total + item.missingValueEvents, 0);
  const zero = values.reduce((total, item) => total + item.zeroValueEvents, 0);

  const totalPurchase = Number(data.purchase.recordedValue) || 0;
  const totalWaste = Number(data.waste.recordedValue) || 0;
  const wasteRatio = totalPurchase > 0 ? Math.min(100, (totalWaste / totalPurchase) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <ReportMetric
          label="Nhập kho"
          value={valueText(data.purchase)}
          detail={`${data.purchase.events} giao dịch`}
          icon={<ShoppingCartOutlined />}
          tone="blue"
        />
        <ReportMetric
          label="Tiêu thụ"
          value={valueText(data.consumption)}
          detail={`${data.consumption.events} giao dịch`}
          icon={<FireOutlined />}
          tone="green"
        />
        <ReportMetric
          label="Lãng phí"
          value={valueText(data.waste)}
          detail={`${data.waste.events} giao dịch`}
          icon={<DeleteOutlined />}
          tone="orange"
        />
        <ReportMetric
          label="Thay đổi giá trị nhập"
          value={
            data.purchaseGrowthPercent === null
              ? "Không xác định"
              : `${formatReportDecimal(data.purchaseGrowthPercent)}%`
          }
          detail="So với kỳ trước cùng độ dài"
          icon={<RiseOutlined />}
          tone="purple"
          badge={growthBadge(data.purchaseGrowthPercent)}
        />
      </div>

      {totalPurchase > 0 && (
        <Card className="rounded-2xl border-slate-200/80 shadow-sm dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
            <span>Mức độ hao hụt so với giá trị nhập kho</span>
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              {formatReportDecimal(wasteRatio.toFixed(2))}%
            </span>
          </div>
          <Progress
            percent={Number(wasteRatio.toFixed(1))}
            strokeColor={wasteRatio > 15 ? "#ef4444" : wasteRatio > 5 ? "#f59e0b" : "#10b981"}
            showInfo={false}
            size="small"
            className="mt-2"
          />
        </Card>
      )}

      <Card
        title="Giá trị theo danh mục"
        className="rounded-2xl border-slate-200/80 shadow-sm dark:border-slate-800"
      >
        {data.categories.length ? (
          <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            {data.categories.map((category) => (
              <div
                key={category.categoryId ?? "uncategorized"}
                className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950"
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {category.categoryName || "Chưa phân loại"}
                </div>
                <dl className="m-0 mt-2 space-y-1 text-xs">
                  {CATEGORY_VALUES.map(({ key, label, dot }) => (
                    <div key={key} className="flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                        <span className={`h-2 w-2 rounded-full ${dot}`} />
                        {label}
                      </dt>
                      <dd className="m-0 font-semibold text-slate-800 dark:text-slate-200">
                        {valueText(category[key])}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Không có giao dịch trong khoảng ngày này"
          />
        )}
      </Card>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Giá trị tiêu thụ và lãng phí là giá trị kho đã ghi nhận; giá trị nhập kho không khẳng định
        số tiền đã thanh toán.
      </p>
    </div>
  );
}
