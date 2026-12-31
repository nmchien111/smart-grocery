// Khớp theo từ nguyên vẹn để phân biệt dấu (ví dụ "cá" và "cà").
const FOOD_ICONS: Array<[string[], string]> = [
  [["trứng"], "lucide:egg"],
  [["sữa", "phô mai"], "lucide:milk"],
  [["thịt", "xúc xích"], "lucide:beef"],
  [["cá", "tôm", "mực", "cua"], "lucide:fish"],
  [["gạo", "bột", "mì", "bún", "bánh"], "lucide:wheat"],
  [["cà rốt", "cà chua", "khoai"], "lucide:carrot"],
  [["rau", "hành", "cải", "xà lách"], "lucide:leaf"],
  [["táo", "cam", "chuối", "xoài", "dưa", "nho"], "lucide:apple"],
];

export const getFoodIcon = (name: string) => {
  const words = ` ${name.normalize("NFC").toLocaleLowerCase("vi-VN")} `;
  const match = FOOD_ICONS.find(([keys]) => keys.some((key) => words.includes(` ${key} `)));
  return match?.[1] ?? "lucide:utensils";
};
