import { Alert, Card, Empty } from "antd";
import {
  ShoppingCartOutlined,
  FireOutlined,
  DeleteOutlined,
  CalendarOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { InventoryWasteReasonEnum } from "@/shared/constants/enum";
import type { ReportOverview as Summary } from "../report.model";
import { formatReportDecimal } from "../reportSummary.util";
import { ReportMetric } from "./ReportMetric";
import { ReportQuantityTable } from "./ReportQuantityTable";

const wasteReasonLabels: Record<InventoryWasteReasonEnum, string> = {
  [InventoryWasteReasonEnum.EXPIRED]: "Hết hạn",
  [InventoryWasteReasonEnum.SPOILED]: "Hư hỏng",
  [InventoryWasteReasonEnum.SPILLED]: "Đổ vỡ",
  [InventoryWasteReasonEnum.OTHER]: "Khác",
};

export function ReportOverview({ data }: { data: Summary }) {
  const { consumption, waste, purchase, mealPlan } = data;
  const chartData = data.daily.map((day) => ({
    date: day.date,
    consumption: day.consumptionEvents,
    waste: day.wasteEvents,
    purchase: day.purchaseEvents,
  }));
  const categoryChartData = data.categories.map((category) => ({
    ...category,
    categoryLabel: category.categoryName || "Chưa phân loại",
  }));
  const missingPrice = purchase.missingValueEvents + purchase.zeroValueEvents;

  return (
    <div className="space-y-5">
      <section aria-labelledby="report-period-title" className="space-y-3">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <ReportMetric
            label="Giá trị nhập kho"
            value={`${formatReportDecimal(purchase.recordedValue)} ₫`}
            detail={`${purchase.events} giao dịch nhập`}
            icon={<ShoppingCartOutlined />}
            tone="blue"
          />
          <ReportMetric
            label="Lượt tiêu thụ"
            value={consumption.events}
            detail="Số giao dịch, không phải số bữa"
            icon={<FireOutlined />}
            tone="green"
          />
          <ReportMetric
            label="Lượt lãng phí"
            value={waste.events}
            detail="Số giao dịch ghi nhận"
            icon={<DeleteOutlined />}
            tone="orange"
          />
          <ReportMetric
            label="Bữa đã lên kế hoạch"
            value={mealPlan.plannedMeals}
            detail={`${mealPlan.plannedItems} món đã lên kế hoạch`}
            icon={<CalendarOutlined />}
            tone="purple"
          />
        </div>
        {missingPrice > 0 && (
          <Alert
            type="warning"
            showIcon
            message="Giá trị nhập kho có thể chưa đầy đủ"
            description={`${purchase.missingValueEvents} giao dịch thiếu giá và ${purchase.zeroValueEvents} giao dịch có giá bằng 0.`}
          />
        )}
      </section>

      <Card title="Biến động theo ngày" className="rounded-2xl">
        <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
          Số giao dịch nhập, tiêu thụ và lãng phí; chỉ hiển thị những ngày có biến động.
        </p>
        {chartData.length ? (
          <div className="h-[280px] w-full" role="img" aria-label="Biểu đồ số giao dịch theo ngày">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 8, left: -28, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={(date: string) => dayjs(date).format("DD/MM")}
                  minTickGap={16}
                  tickLine={false}
                  axisLine={false}
                  fontSize={12}
                />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip labelFormatter={(date) => dayjs(String(date)).format("DD/MM/YYYY")} />
                <Legend iconType="circle" />
                <Bar dataKey="purchase" name="Nhập kho" fill="#0284c7" radius={[6, 6, 0, 0]} maxBarSize={18} isAnimationActive={false} />
                <Bar
                  dataKey="consumption"
                  name="Tiêu thụ"
                  fill="#059669"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={18}
                  isAnimationActive={false}
                />
                <Bar dataKey="waste" name="Lãng phí" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={18} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Không có biến động trong khoảng ngày này"
          />
        )}
      </Card>

      <Card title="Giao dịch theo danh mục" className="rounded-2xl">
        {categoryChartData.length ? (
          <div className="w-full overflow-x-auto">
            <div
              className="h-[280px]"
              style={{ minWidth: Math.max(280, categoryChartData.length * 100) }}
              role="img"
              aria-label="Biểu đồ số giao dịch theo danh mục"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryChartData}
                  margin={{ top: 10, right: 8, left: -28, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="categoryLabel" interval={0} tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                  <Tooltip />
                  <Legend iconType="circle" />
                  <Bar
                    dataKey="purchaseEvents"
                    name="Nhập kho"
                    fill="#0284c7"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={18}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="consumptionEvents"
                    name="Tiêu thụ"
                    fill="#059669"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={18}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="wasteEvents"
                    name="Lãng phí"
                    fill="#f59e0b"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={18}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Không có giao dịch theo danh mục"
          />
        )}
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Chi tiết tiêu thụ theo nguyên liệu" className="rounded-2xl">
          <ReportQuantityTable items={consumption.convertedQuantities} />
          {consumption.unconvertedQuantities.length > 0 && (
            <div className="mt-4 space-y-3">
              <Alert
                type="warning"
                showIcon
                message="Một số lượng chưa thể quy đổi"
                description="Các mục dưới đây giữ đơn vị gốc do thiếu quy đổi hợp lệ hoặc nguyên liệu không còn khả dụng. Tổng ở trên có thể chưa đầy đủ."
              />
              <ReportQuantityTable items={consumption.unconvertedQuantities} />
            </div>
          )}
        </Card>
        <Card title="Chi tiết lãng phí" className="rounded-2xl">
          <div className="mb-3 flex flex-wrap gap-2">
            {waste.reasons.map((item) => (
              <span
                key={item.reason}
                className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300"
              >
                {wasteReasonLabels[item.reason]}: {item.events} lượt
              </span>
            ))}
          </div>
          <ReportQuantityTable items={waste.quantities} />
        </Card>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Số lượng lãng phí được nhóm theo từng nguyên liệu và đơn vị gốc. Giá trị nhập kho là giá đã
        ghi nhận, không khẳng định số tiền đã thanh toán.
      </p>
    </div>
  );
}
