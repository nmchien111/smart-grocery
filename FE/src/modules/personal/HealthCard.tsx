import React, { useState } from "react";
import { Alert, Button, InputNumber, Modal, Skeleton } from "antd";
import { Icon } from "@iconify/react";
import dayjs from "dayjs";
import { useNavigate } from "react-router-dom";
import { calculateBmi, getBmiCategory } from "@/modules/dietaryProfile/bodyMetrics";
import { useDietaryProfileStore } from "@/modules/dietaryProfile/dietaryProfile.store";
import UserImage from "@/shared/components/image/UserImage";
import { ActivityLevelEnum, dietTypeMap } from "@/shared/constants/enum";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { useErrorState } from "@/shared/hooks/useErrorState";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { getMainImage } from "@/shared/utils/file.util";
import { BmiGauge } from "./BmiGauge";

const activityLabels: Record<ActivityLevelEnum, string> = {
  [ActivityLevelEnum.SEDENTARY]: "Ít vận động",
  [ActivityLevelEnum.LIGHT]: "Vận động nhẹ",
  [ActivityLevelEnum.MODERATE]: "Vận động vừa",
  [ActivityLevelEnum.ACTIVE]: "Vận động nhiều",
  [ActivityLevelEnum.VERY_ACTIVE]: "Vận động rất nhiều",
};

const categoryTones = {
  underweight: "bg-blue-100 text-blue-800",
  normal: "bg-green-100 text-green-800",
  overweight: "bg-amber-100 text-amber-800",
  obese: "bg-red-100 text-red-800",
};

interface InfoRowProps {
  icon: string;
  tone: string;
  label: string;
  value: string;
  onClick: () => void;
}

const InfoRow: React.FC<InfoRowProps> = ({ icon, tone, label, value, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex w-full items-center gap-3 border-0 bg-transparent p-3 text-left cursor-pointer"
  >
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
      <Icon icon={icon} width={22} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-xs text-slate-500 dark:text-slate-400">{label}</span>
      <span className="block text-sm font-semibold text-slate-900 dark:text-slate-100">{value}</span>
    </span>
    <Icon icon="solar:alt-arrow-right-linear" className="shrink-0 text-slate-400" />
  </button>
);

export const HealthCard: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { info } = useGlobalData();
  const { notify, onError } = useErrorState();
  const { query, mutation } = useDietaryProfileStore(info?.id);
  const [weightOpen, setWeightOpen] = useState(false);
  const [weight, setWeight] = useState<number | null>(null);

  const profile = query.data;
  const bmi = calculateBmi({ heightCm: profile?.heightCm, weightKg: profile?.weightKg });
  const category = bmi === null ? null : getBmiCategory(bmi);
  const heightM = (profile?.heightCm ?? 0) / 100;
  const age = info?.dob ? dayjs().diff(dayjs(info.dob), "year") : null;
  const subtitle = [
    age !== null && `${age} tuổi`,
    profile?.activityLevel && activityLabels[profile.activityLevel],
  ]
    .filter(Boolean)
    .join(" · ");
  const openProfile = () => navigate(privateRoutesName.profile);

  // Chưa xác nhận thì không được hiểu là không dị ứng
  const allergies = profile?.allergies.length
    ? profile.allergies.join(", ")
    : profile?.allergiesConfirmed
      ? "Không có"
      : "Chưa khai báo";
  const diet = profile
    ? [
        dietTypeMap[profile.dietType],
        profile.calorieTarget && `${profile.calorieTarget.toLocaleString("vi-VN")} kcal/ngày`,
      ]
        .filter(Boolean)
        .join(" · ")
    : "Chưa khai báo";

  const openWeight = () => {
    if (!profile) return openProfile();
    setWeight(profile.weightKg);
    setWeightOpen(true);
  };

  const saveWeight = () => {
    if (!profile || weight === null) return;
    const { id: _id, ...values } = profile;
    mutation.mutate(
      { ...values, weightKg: weight },
      {
        onSuccess: () => {
          setWeightOpen(false);
          notify("success", t("dietary.saved"));
        },
        onError,
      },
    );
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-solid border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3 bg-[#5f8f2e] p-4 text-white">
        <UserImage
          image={getMainImage(info?.avatar)}
          name={info?.name?.trim() || undefined}
          size={52}
          isHiddenPreview
        />
        <div className="min-w-0 flex-1">
          <h2 className="m-0 truncate text-lg font-bold text-white">{info?.name}</h2>
          {subtitle && <div className="truncate text-xs text-white/85">{subtitle}</div>}
        </div>
        <Button
          type="text"
          shape="circle"
          className="!bg-white/20 !text-white"
          icon={<Icon icon="solar:pen-linear" width={18} />}
          onClick={openProfile}
          aria-label="Chỉnh sửa hồ sơ"
        />
      </div>

      {query.isPending ? (
        <Skeleton active className="p-4" />
      ) : query.isError ? (
        <Alert
          type="error"
          showIcon
          className="m-4"
          message={t("dietary.loadError")}
          action={<Button size="small" onClick={() => void query.refetch()}>Thử lại</Button>}
        />
      ) : (
        <div className="p-4">
          <div className="grid grid-cols-2 items-center gap-3">
            <div className="text-center">
              <BmiGauge bmi={bmi} />
              <div className="text-2xl font-bold">{bmi ?? "--"}</div>
              {category ? (
                <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${categoryTones[category]}`}>
                  {t(`metrics.${category}`)}
                </span>
              ) : (
                <span className="text-xs text-slate-500">Chưa đủ số đo</span>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex items-start justify-between rounded-2xl bg-slate-50 p-3 dark:bg-slate-800">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Cân nặng</div>
                  <div className="text-lg font-bold">
                    {profile?.weightKg ?? "--"} <span className="text-xs font-normal">kg</span>
                  </div>
                </div>
                <Button
                  shape="circle"
                  size="small"
                  className="!border-0 !bg-[#5f8f2e] !text-white"
                  icon={<Icon icon="solar:add-circle-linear" width={18} />}
                  onClick={openWeight}
                  aria-label="Cập nhật cân nặng"
                />
              </div>
              <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800">
                <div className="text-xs text-slate-500 dark:text-slate-400">Chiều cao</div>
                <div className="text-lg font-bold">
                  {profile?.heightCm ?? "--"} <span className="text-xs font-normal">cm</span>
                </div>
              </div>
            </div>
          </div>

          {heightM > 0 && (
            <div className="mt-3 flex flex-wrap justify-between gap-1 border-0 border-t border-dashed border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-700">
              <span>
                Cân nặng khỏe mạnh:{" "}
                <b className="text-slate-900 dark:text-slate-100">
                  {Math.round(18.5 * heightM ** 2)}–{Math.round(22.9 * heightM ** 2)} kg
                </b>
              </span>
              <span>BMI chuẩn châu Á</span>
            </div>
          )}

          <div className="mt-3 divide-x-0 divide-y divide-solid divide-slate-200 rounded-2xl border border-solid border-slate-200 dark:divide-slate-700 dark:border-slate-700">
            <InfoRow
              icon="solar:plate-linear"
              tone="bg-amber-50 text-amber-700 dark:bg-amber-950/50"
              label="Chế độ ăn · mục tiêu calo"
              value={diet}
              onClick={openProfile}
            />
            <InfoRow
              icon="solar:danger-triangle-linear"
              tone="bg-red-50 text-red-600 dark:bg-red-950/50"
              label="Dị ứng"
              value={allergies}
              onClick={openProfile}
            />
          </div>
        </div>
      )}

      <Modal
        title="Cập nhật cân nặng"
        open={weightOpen}
        onCancel={() => !mutation.isPending && setWeightOpen(false)}
        onOk={saveWeight}
        okText={t("common.save")}
        cancelText="Hủy"
        confirmLoading={mutation.isPending}
        okButtonProps={{ disabled: weight === null }}
      >
        <InputNumber
          className="!w-full"
          min={1}
          max={500}
          precision={1}
          addonAfter="kg"
          value={weight}
          onChange={setWeight}
          aria-label="Cân nặng"
          autoFocus
        />
      </Modal>
    </section>
  );
};
