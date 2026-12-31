import React from "react";
import { Icon } from "@iconify/react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { getExpiringLots } from "@/modules/fridgeItem/components/Card";
import { useFridgeItemStore } from "@/modules/fridgeItem/fridgeItem.store";
import { useMealPlanStore } from "@/modules/mealPlan/mealPlan.store";
import { getWeekStart } from "@/modules/mealPlan/mealPlan.util";
import { useShoppingListStore } from "@/modules/shoppingList/shoppingList.store";
import { ShoppingListStatusEnum } from "@/shared/constants/enum";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { checkPermission } from "@/shared/utils/permission.util";
import { useHouseholdMembers } from "../household.store";

interface FamilySpaceGridProps {
  householdId?: string;
  householdName?: string;
  userId: string;
  /** Số liệu chỉ lấy cho gia đình của chính người dùng, khớp với trang được mở khi bấm ô */
  showStats: boolean;
}

export const FamilySpaceGrid: React.FC<FamilySpaceGridProps> = ({
  householdId,
  householdName,
  userId,
  showStats,
}) => {
  const navigate = useNavigate();
  const { permissions } = useGlobalData();
  const { data: members } = useHouseholdMembers(householdId ?? "", userId);
  const isLocked = !showStats;
  const fridge = useFridgeItemStore({ householdId, page: 1, size: 100, isLocked });
  const shopping = useShoppingListStore({ householdId, page: 1, size: 20, isLocked });
  const mealPlan = useMealPlanStore({ weekStart: getWeekStart(), isLocked });

  const fridgeStats = () => {
    if (!showStats || !fridge.query.isSuccess) return "Thực phẩm & hạn sử dụng";
    const total = fridge.pagination?.totalRecords ?? fridge.data.length;
    const expiring = getExpiringLots(fridge.data).length;
    return expiring ? `${total} món · ${expiring} cần dùng sớm` : `${total} món`;
  };

  const shoppingStats = () => {
    if (!showStats || !shopping.query.isSuccess) return "Danh sách mua sắm";
    const open = shopping.data.filter(
      (list) => list.status !== ShoppingListStatusEnum.COMPLETED,
    ).length;
    return open ? `${open} danh sách đang mở` : "Không có việc đi chợ";
  };

  const mealStats = () => {
    if (!showStats || !mealPlan.query.isSuccess) return "Lịch ăn uống gia đình";
    const today = dayjs().format("YYYY-MM-DD");
    const count = (mealPlan.data[0]?.items ?? []).filter((item) => item.date === today).length;
    return count ? `${count} món hôm nay` : "Chưa lên món hôm nay";
  };

  const tiles = [
    {
      title: "Thành viên",
      description: members ? `${members.length} thành viên` : "Người trong gia đình",
      icon: "solar:users-group-rounded-linear",
      tone: {
        card: "bg-violet-50 dark:bg-violet-950/40",
        icon: "bg-violet-600",
      },
      onClick: () =>
        navigate(`${privateRoutesName.householdMembers}?householdId=${householdId}`, {
          state: { householdName },
        }),
      visible: Boolean(householdId),
    },
    {
      title: "Tủ lạnh",
      description: fridgeStats(),
      icon: "solar:fridge-linear",
      tone: {
        card: "bg-sky-50 dark:bg-sky-950/40",
        icon: "bg-sky-600",
      },
      onClick: () => navigate(privateRoutesName.inventories.fridgeItem),
      visible: checkPermission(permissions, "fridgeItem", "read"),
    },
    {
      title: "Mua sắm",
      description: shoppingStats(),
      icon: "solar:cart-large-2-linear",
      tone: {
        card: "bg-amber-50 dark:bg-amber-950/40",
        icon: "bg-amber-500",
      },
      onClick: () => navigate(privateRoutesName.inventories.shoppingList),
      visible: checkPermission(permissions, "shoppingList", "read"),
    },
    {
      title: "Thực đơn",
      description: mealStats(),
      icon: "solar:chef-hat-linear",
      tone: {
        card: "bg-rose-50 dark:bg-rose-950/40",
        icon: "bg-rose-500",
      },
      onClick: () => navigate(privateRoutesName.inventories.mealPlan),
      visible: true,
    },
    {
      title: "Công thức",
      description: "Món ăn & cách nấu",
      icon: "solar:notebook-linear",
      tone: {
        card: "bg-emerald-50 dark:bg-emerald-950/40",
        icon: "bg-emerald-600",
      },
      onClick: () => navigate(privateRoutesName.inventories.recipe),
      visible: checkPermission(permissions, "recipe", "read"),
    },
  ];

  return (
    <section>
      <h2 className="m-0 mb-3 text-base font-semibold">Không gian gia đình</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles
          .filter((tile) => tile.visible)
          .map((tile) => (
            <button
              key={tile.title}
              type="button"
              onClick={tile.onClick}
              className={`flex min-w-0 flex-col items-start rounded-2xl border-0 p-3.5 text-left cursor-pointer transition-shadow hover:shadow-md last:odd:col-span-2 sm:last:odd:col-span-1 ${tile.tone.card}`}
            >
              <span className={`flex h-10 w-10 items-center justify-center rounded-full text-white ${tile.tone.icon}`}>
                <Icon icon={tile.icon} width={22} />
              </span>
              <span className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {tile.title}
              </span>
              <span className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {tile.description}
              </span>
            </button>
          ))}
      </div>
    </section>
  );
};
