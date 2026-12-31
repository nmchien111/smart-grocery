import { useMemo, useState } from "react";
import { Alert, App, Button, Card, ConfigProvider, Empty, Skeleton } from "antd";
import { Icon } from "@iconify/react";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { useHouseholdStore } from "@/modules/household/household.store";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { checkPermission } from "@/shared/utils/permission.util";
import { privateRoutesName } from "@/shared/constants/routerName";
import { MEAL_SLOT_OPTIONS, MEAL_SLOT_STYLES, type MealPlanItem, type MealSlotKey } from "./mealPlan.model";
import { useMealPlanStore } from "./mealPlan.store";
import { getWeekDays, getWeekStart, groupItemsByDateAndSlot } from "./mealPlan.util";
import { WeekNavigator, type MealPlanViewMode } from "./components/WeekNavigator";
import { DaySelectorBar } from "./components/DaySelectorBar";
import { MealSlotSection } from "./components/MealSlotSection";
import { AISuggestionModal } from "./components/AISuggestionModal";
import { MealPlanItemModal } from "./components/MealPlanItemModal";
import { MealPlanRequirementsModal } from "./components/MealPlanRequirementsModal";

export const MealPlanPage: React.FC = () => {
  const navigate = useNavigate();
  const { message } = App.useApp();
  const { currentHousehold, permissions } = useGlobalData();
  const { ownHousehold, loading: householdLoading } = useHouseholdStore();
  const householdId = currentHousehold?.id ?? ownHousehold?.id;

  const canRead = checkPermission(permissions, "mealPlan", "read");
  const canCreate = checkPermission(permissions, "mealPlan", "create");
  const canUpdate = checkPermission(permissions, "mealPlan", "update");
  const canDelete = checkPermission(permissions, "mealPlan", "delete");
  const canSuggest = checkPermission(permissions, "ai", "read");
  const canReadFridge = checkPermission(permissions, "fridgeItem", "read");
  const canReadRecipes = checkPermission(permissions, "recipe", "read");
  const canReadShopping = checkPermission(permissions, "shoppingList", "read");
  const canCreateShopping = checkPermission(permissions, "shoppingList", "create") &&
    checkPermission(permissions, "shoppingList", "update");

  const [weekStart, setWeekStart] = useState(() => getWeekStart());
  const [selectedDate, setSelectedDate] = useState(() => dayjs().format("YYYY-MM-DD"));
  const [viewMode, setViewMode] = useState<MealPlanViewMode>("day");
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [activeSlot, setActiveSlot] = useState<MealSlotKey>("lunch");
  const [editingItem, setEditingItem] = useState<MealPlanItem | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [requirementsOpen, setRequirementsOpen] = useState(false);

  const { data, query, loading, errors, addItemAsync, addingItem, updateItemAsync, updatingItem, deleteItemAsync, deletingItem, suggestAiAsync, suggestingAi, confirmAiAsync, confirmingAi, checkRequirementsAsync, checkingRequirements, createShoppingListAsync, creatingShoppingList } = useMealPlanStore({
    weekStart,
    isLocked: !householdId,
  });

  const plan = data[0] ?? null;
  const error = errors[0] ?? (query.error as { message?: string } | null);

  const weekDays = useMemo(() => getWeekDays(weekStart), [weekStart]);
  const groupedSlots = useMemo(
    () => groupItemsByDateAndSlot(plan?.items, selectedDate),
    [plan?.items, selectedDate],
  );
  const weekGrouped = useMemo(() => {
    const map = new Map<string, ReturnType<typeof groupItemsByDateAndSlot>>();
    for (const day of weekDays) {
      map.set(day.date, groupItemsByDateAndSlot(plan?.items, day.date));
    }
    return map;
  }, [plan?.items, weekDays]);

  const handleChangeWeek = (nextWeekStart: string) => {
    setWeekStart(nextWeekStart);
    setSelectedDate(nextWeekStart);
  };

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    setViewMode("day");
  };

  const handleOpenAdd = (slot: MealSlotKey) => {
    setActiveSlot(slot);
    setEditingItem(null);
    setItemModalOpen(true);
  };

  const handleOpenEdit = (item: MealPlanItem) => {
    const slot = MEAL_SLOT_OPTIONS.find((option) => option.value === item.mealType);
    if (!slot) {
      message.error("Bữa ăn không hợp lệ");
      return;
    }
    setActiveSlot(slot.value);
    setEditingItem(item);
    setItemModalOpen(true);
  };

  const handleDeleteItem = async (itemId: string) => {
    try {
      await deleteItemAsync(itemId);
      message.success("Đã xóa món khỏi thực đơn");
    } catch (err) {
      const msg =
        typeof err === "object" && err !== null && "message" in err
          ? String((err as { message?: unknown }).message ?? "Không thể xóa món")
          : "Không thể xóa món";
      message.error(msg);
    }
  };

  const visibleDates = viewMode === "day" ? [selectedDate] : weekDays.map((day) => day.date);
  const visibleCount = (plan?.items ?? []).filter((item) => visibleDates.includes(item.date)).length;
  const summary = loading || error
    ? undefined
    : `${visibleCount || "Chưa có"} món ${viewMode === "day" ? `ngày ${dayjs(selectedDate).format("DD/MM")}` : "trong tuần"}`;

  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#047857" } }}>
    <div className="min-h-full w-full space-y-3 bg-slate-50 px-3 pb-24 pt-3 dark:bg-slate-950">
      {!householdLoading && !householdId ? (
        <Card className="rounded-2xl border-slate-200 py-8 dark:border-slate-800 dark:bg-slate-900">
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Bạn chưa thuộc gia đình nào để lập thực đơn chung."
          >
            <Button
              type="primary"
              className="rounded-xl"
              onClick={() => navigate(privateRoutesName.household)}
            >
              Đi tới trang Gia đình
            </Button>
          </Empty>
        </Card>
      ) : !canRead ? (
        <Alert type="warning" showIcon message="Bạn không có quyền xem thực đơn." />
      ) : (
        <>
          <WeekNavigator
            weekStart={weekStart}
            selectedDate={selectedDate}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            onChangeWeek={handleChangeWeek}
            summary={summary}
          >
            {canSuggest && (
              <Button
                shape="round"
                icon={<Icon icon="solar:magic-stick-3-linear" width={16} />}
                className="!border-0 !bg-white !font-semibold !text-emerald-800"
                onClick={() => setAiModalOpen(true)}
              >
                Gợi ý AI
              </Button>
            )}
            {Boolean(plan?.items?.length) && (
              <Button
                shape="round"
                icon={<Icon icon="solar:checklist-minimalistic-linear" width={16} />}
                className="!border-0 !bg-white/20 !text-white disabled:!text-white/50"
                disabled={!canReadRecipes || !canReadFridge || !canReadShopping}
                title={!canReadRecipes || !canReadFridge || !canReadShopping
                  ? "Cần quyền xem công thức, tủ lạnh và danh sách mua sắm" : undefined}
                onClick={() => setRequirementsOpen(true)}
              >
                Kiểm tra nguyên liệu
              </Button>
            )}
          </WeekNavigator>

          {viewMode === "day" && (
            <DaySelectorBar
              days={weekDays}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
            />
          )}

          {householdLoading || loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="rounded-2xl">
                  <Skeleton active paragraph={{ rows: 2 }} />
                </Card>
              ))}
            </div>
          ) : error ? (
            <Alert
              type="error"
              showIcon
              className="rounded-2xl"
              message="Không thể tải thực đơn"
              description={error.message}
              action={
                <Button size="small" onClick={() => void query.refetch()}>
                  Thử lại
                </Button>
              }
            />
          ) : viewMode === "day" ? (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {MEAL_SLOT_OPTIONS.map((slot) => (
                <MealSlotSection
                  key={slot.value}
                  slotKey={slot.value}
                  label={slot.label}
                  items={groupedSlots[slot.value]}
                  canCreate={canCreate}
                  canUpdate={canUpdate}
                  canDelete={canDelete}
                  deleting={deletingItem}
                  onAdd={handleOpenAdd}
                  onEdit={handleOpenEdit}
                  onDelete={(id) => void handleDeleteItem(id)}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
              {weekDays.map((day) => {
                const daySlots = weekGrouped.get(day.date);
                const isSelected = day.date === selectedDate;
                const filledSlots = MEAL_SLOT_OPTIONS.filter((slot) => daySlots?.[slot.value].length);
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => handleSelectDate(day.date)}
                    className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-2xl border border-solid bg-white p-3 text-left transition hover:shadow-md dark:bg-slate-900 xl:flex-col ${
                      isSelected
                        ? "border-emerald-600"
                        : "border-slate-200 dark:border-slate-800"
                    }`}
                  >
                    <span
                      className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl ${
                        day.isToday
                          ? "bg-emerald-700 text-white"
                          : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      }`}
                    >
                      <span className="text-[11px]">{day.label}</span>
                      <span className="text-base font-bold leading-tight">{day.dayOfMonth}</span>
                    </span>
                    <span className="min-w-0 flex-1 space-y-1.5 self-center xl:w-full">
                      {filledSlots.length === 0 && (
                        <span className="block text-xs text-slate-400">Chưa lên món</span>
                      )}
                      {filledSlots.map((slot) => (
                        <span key={slot.value} className="flex items-start gap-2 text-xs">
                          <span
                            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${MEAL_SLOT_STYLES[slot.value].tone}`}
                          />
                          <span className="min-w-0 text-slate-700 dark:text-slate-200">
                            <span className="text-slate-400">{slot.label}: </span>
                            {daySlots?.[slot.value]
                              .map((item) => `${item.recipe?.name ?? "Công thức đã xóa"} (${item.servings})`)
                              .join(", ")}
                          </span>
                        </span>
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
      {itemModalOpen && householdId && (
        <MealPlanItemModal
          weekStart={weekStart}
          date={editingItem?.date ?? selectedDate}
          slot={activeSlot}
          item={editingItem}
          canReadRecipes={canReadRecipes}
          saving={addingItem || updatingItem}
          add={addItemAsync}
          update={updateItemAsync}
          onClose={() => setItemModalOpen(false)}
        />
      )}
      {aiModalOpen && householdId && (
        <AISuggestionModal
          weekStart={weekStart}
          householdId={householdId}
          canReadFridge={canReadFridge}
          canCreate={canCreate}
          suggest={suggestAiAsync}
          suggesting={suggestingAi}
          confirm={confirmAiAsync}
          confirming={confirmingAi}
          onClose={() => setAiModalOpen(false)}
        />
      )}
      {requirementsOpen && householdId && plan?.items && (
        <MealPlanRequirementsModal
          weekStart={weekStart}
          selectedDate={selectedDate}
          initiallyWeek={viewMode === "week"}
          items={plan.items}
          canCreateShopping={canCreateShopping}
          checking={checkingRequirements}
          creating={creatingShoppingList}
          check={checkRequirementsAsync}
          create={createShoppingListAsync}
          onClose={() => setRequirementsOpen(false)}
        />
      )}
    </div>
    </ConfigProvider>
  );
};
