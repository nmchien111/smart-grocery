import React, { useEffect, useState } from "react";
import { Alert, Button } from "antd";
import { Icon } from "@iconify/react";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import { useHouseholdStore } from "@/modules/household/household.store";
import { useShoppingListStore } from "@/modules/shoppingList/shoppingList.store";
import { useFridgeItemStore } from "@/modules/fridgeItem/fridgeItem.store";
import { getExpiringLots } from "@/modules/fridgeItem/components/Card";
import { useMealPlanStore } from "@/modules/mealPlan/mealPlan.store";
import { getWeekStart } from "@/modules/mealPlan/mealPlan.util";
import { PROJECT_NAME, ShoppingListStatusEnum } from "@/shared/constants/enum";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { checkPermission } from "@/shared/utils/permission.util";
import { PersonalSection } from "./PersonalSection";
import { NotificationDrawer } from "./NotificationDrawer";
import { MealCards } from "./MealCards";
import { TaskTicket } from "./TaskTicket";
import { ExpiringGrid } from "./ExpiringGrid";
import { HealthCard } from "./HealthCard";

const PREVIEW_SIZE = 2;
const EXPIRING_PREVIEW_SIZE = 4;

export const PersonalPage: React.FC = () => {
  const navigate = useNavigate();
  const { permissions } = useGlobalData();
  const { ownHousehold, loading: householdLoading } = useHouseholdStore();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const householdId = ownHousehold?.id;
  const isLocked = !householdId;

  const canReadShopping = checkPermission(permissions, "shoppingList", "read");
  const canReadFridge = checkPermission(permissions, "fridgeItem", "read");
  const canReadMealPlan = checkPermission(permissions, "mealPlan", "read");

  const shopping = useShoppingListStore({ householdId, page: 1, size: 20, isLocked });
  const fridge = useFridgeItemStore({ householdId, page: 1, size: 100, isLocked });
  const mealPlan = useMealPlanStore({ weekStart: getWeekStart(), isLocked });

  useEffect(() => {
    document.title = `${PROJECT_NAME} | Cá nhân`;
  }, []);

  // Danh sách không có ngày đi chợ xếp cuối
  const tasks = shopping.data
    .filter((list) => list.status !== ShoppingListStatusEnum.COMPLETED)
    .sort((a, b) => (a.shoppingDate || "9999").localeCompare(b.shoppingDate || "9999"))
    .slice(0, PREVIEW_SIZE);

  const expiring = getExpiringLots(fridge.data).slice(0, EXPIRING_PREVIEW_SIZE);

  const today = dayjs().format("YYYY-MM-DD");
  const todayMeals = (mealPlan.data[0]?.items ?? []).filter((item) => item.date === today);

  const shortcuts = [
    {
      title: "Công việc",
      icon: "solar:checklist-minimalistic-linear",
      onClick: () => navigate(privateRoutesName.inventories.shoppingList),
      visible: canReadShopping,
    },
    {
      title: "Lịch cá nhân",
      icon: "solar:calendar-linear",
      onClick: () => navigate(privateRoutesName.inventories.mealPlan),
      visible: canReadMealPlan,
    },
    {
      title: "Thông báo",
      icon: "solar:bell-linear",
      onClick: () => setNotificationsOpen(true),
      visible: true,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 px-4 pt-4 pb-24">
      <HealthCard />

      {!householdLoading && isLocked && (
        <Alert
          type="info"
          showIcon
          message="Tham gia gia đình để xem công việc, thực phẩm và bữa ăn"
          action={
            <Button size="small" onClick={() => navigate(privateRoutesName.household)}>
              Gia đình
            </Button>
          }
        />
      )}

      {!isLocked && canReadMealPlan && (
        <PersonalSection
          icon={<Icon icon="solar:chef-hat-linear" width={20} />}
          title="Thực đơn hôm nay"
          linkText="Xem kế hoạch"
          onLink={() => navigate(privateRoutesName.inventories.mealPlan)}
          loading={mealPlan.loading}
          error={mealPlan.query.isError}
          onRetry={() => void mealPlan.query.refetch()}
          emptyText="Chưa lên món cho hôm nay"
        >
          {[
            <MealCards
              key="meals"
              items={todayMeals}
              canAdd={checkPermission(permissions, "mealPlan", "create")}
              onOpen={() => navigate(privateRoutesName.inventories.mealPlan)}
            />,
          ]}
        </PersonalSection>
      )}

      {!isLocked && canReadShopping && (
        <PersonalSection
          icon={<Icon icon="solar:checklist-minimalistic-linear" width={20} />}
          title="Công việc"
          linkText="Xem tất cả"
          onLink={() => navigate(privateRoutesName.inventories.shoppingList)}
          loading={shopping.loading}
          error={shopping.query.isError}
          onRetry={() => void shopping.query.refetch()}
          emptyText="Không có danh sách nào cần đi chợ"
        >
          {tasks.map((list) => (
            <TaskTicket
              key={list.id}
              title={list.name}
              date={list.shoppingDate}
              onClick={() => navigate(privateRoutesName.inventories.shoppingList)}
            />
          ))}
        </PersonalSection>
      )}

      {!isLocked && canReadFridge && (
        <PersonalSection
          icon={<Icon icon="solar:fridge-linear" width={20} />}
          title="Cần dùng sớm"
          linkText="Xem tủ lạnh"
          onLink={() => navigate(privateRoutesName.inventories.fridgeItem)}
          loading={fridge.loading}
          error={fridge.query.isError}
          onRetry={() => void fridge.query.refetch()}
          emptyText="Không có thực phẩm sắp hết hạn"
        >
          {expiring.length
            ? [
                <ExpiringGrid
                  key="expiring"
                  lots={expiring}
                  onOpen={() => navigate(privateRoutesName.inventories.fridgeItem)}
                />,
              ]
            : []}
        </PersonalSection>
      )}

      {notificationsOpen && <NotificationDrawer onClose={() => setNotificationsOpen(false)} />}
    </div>
  );
};
