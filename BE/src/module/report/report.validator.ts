import { z } from "zod";

const ReportDateSchema = z.iso.date().refine(
  (value) => Number(value.slice(0, 4)) >= 1000 && Number(value.slice(0, 4)) <= 9998,
  "Ngày nằm ngoài phạm vi hỗ trợ",
);

export const ReportQuerySchema = z.object({
  fromDate: ReportDateSchema.optional(),
  toDate: ReportDateSchema.optional(),
}).superRefine(({ fromDate, toDate }, ctx) => {
  if ((fromDate && !toDate) || (!fromDate && toDate)) {
    ctx.addIssue({ code: "custom", path: [fromDate ? "toDate" : "fromDate"], message: "Cần chọn cả ngày bắt đầu và kết thúc" });
  } else if (fromDate && toDate && fromDate > toDate) {
    ctx.addIssue({ code: "custom", path: ["toDate"], message: "Ngày kết thúc phải từ ngày bắt đầu trở đi" });
  }
});

export type ReportQuery = z.infer<typeof ReportQuerySchema>;
