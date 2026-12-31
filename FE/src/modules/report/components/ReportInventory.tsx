import { Card, Progress } from "antd";
import {
  ClockCircleOutlined,
  InboxOutlined,
  QuestionCircleOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import type { ReportInventory as Inventory } from "../report.model";
import { ReportMetric } from "./ReportMetric";

export function ReportInventory({ data }: { data: Inventory }) {
  const { fridge, movements, period } = data;
  const availableRatio =
    fridge.totalBatches > 0 ? Math.round((fridge.availableBatches / fridge.totalBatches) * 100) : 0;

  return (
    <section aria-labelledby="report-fridge-title" className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <ReportMetric
          label="Tổng lô còn hàng"
          value={fridge.totalBatches}
          detail={`Có ${fridge.availableBatches} lô khả dụng`}
          icon={<InboxOutlined />}
          tone="blue"
        />
        <ReportMetric
          label="Sắp hết hạn"
          value={fridge.expiringSoonBatches}
          detail={`Từ hôm nay đến hết ngày thứ ${fridge.expiryDays} tới`}
          icon={<ClockCircleOutlined />}
          tone="orange"
        />
        <ReportMetric
          label="Quá hạn theo ngày"
          value={fridge.overdueBatches}
          detail="Có thể trùng nhóm trạng thái"
          icon={<WarningOutlined />}
          tone="red"
        />
        <ReportMetric
          label="Không có hạn dùng"
          value={fridge.withoutExpiryBatches}
          detail="Chưa gán ngày hết hạn"
          icon={<QuestionCircleOutlined />}
          tone="slate"
        />
      </div>

      <Card
        title="Phân bổ theo trạng thái lô hàng"
        className="rounded-2xl border-slate-200/80 shadow-sm dark:border-slate-800"
      >
        <div className="space-y-3">
          {fridge.totalBatches > 0 && (
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-emerald-800 dark:text-emerald-300">
                  {availableRatio}%
                </span>
                <span className="text-sm text-slate-500 dark:text-slate-400">lô còn khả dụng</span>
              </div>
              <Progress percent={availableRatio} strokeColor="#059669" showInfo={false} />
            </div>
          )}
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              Khả dụng: {fridge.availableBatches}
            </span>
            <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
              Đã hết hạn: {fridge.expiredStatusBatches}
            </span>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              Sắp hết hạn: {fridge.expiringSoonBatches}
            </span>
          </div>
          <p className="mb-0 text-xs text-slate-500 dark:text-slate-400">
            Lưu ý: các chỉ số theo hạn dùng (sắp hết hạn, quá hạn) có thể trùng với các nhóm trạng
            thái.
          </p>
        </div>
      </Card>
    </section>
  );
}
