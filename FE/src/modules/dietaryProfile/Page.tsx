import { Alert, Button, Card, Checkbox, Form, InputNumber, Select, Spin, Switch, Typography } from "antd";
import { Navigate } from "react-router-dom";
import { ActivityLevelEnum, DietTypeEnum, dietTypeMap } from "@/shared/constants/enum";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { BodyMetricsSummary } from "./BodyMetricsSummary";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { useErrorState } from "@/shared/hooks/useErrorState";
import type { DietaryProfile, DietaryProfileInput } from "./dietaryProfile.model";
import { useDietaryProfileStore, useGeminiDietaryConsent } from "./dietaryProfile.store";

const DietaryProfileForm = ({
  profile,
  mutation,
}: {
  profile: DietaryProfile | null;
  mutation: ReturnType<typeof useDietaryProfileStore>["mutation"];
}) => {
  const { t, language } = useLanguage();
  const { notify, onError } = useErrorState();
  const [form] = Form.useForm<DietaryProfileInput>();
  const { info } = useGlobalData();
  const heightCm = Form.useWatch("heightCm", form);
  const weightKg = Form.useWatch("weightKg", form);
  const activityLevel = Form.useWatch("activityLevel", form);
  const dietLabels: Record<DietTypeEnum, string> = language === "vi" ? dietTypeMap : {
    [DietTypeEnum.NORMAL]: "Regular",
    [DietTypeEnum.VEGETARIAN]: "Vegetarian",
    [DietTypeEnum.VEGAN]: "Vegan",
    [DietTypeEnum.LOW_CARB]: "Low carb",
    [DietTypeEnum.KETO]: "Keto",
    [DietTypeEnum.HIGH_PROTEIN]: "High protein",
  };
  const listRules = [{
    validator: (_: unknown, values: string[]) =>
      values.length <= 50 && values.every((value) => value.trim().length > 0 && value.trim().length <= 150)
        ? Promise.resolve()
        : Promise.reject(new Error(t("dietary.listInvalid"))),
  }];

  return (
    <Form<DietaryProfileInput>
      form={form}
      layout="vertical"
      disabled={mutation.isPending}
      initialValues={profile ?? {
        dietType: DietTypeEnum.NORMAL,
        allergies: [],
        allergiesConfirmed: false,
        dislikedIngredients: [],
        calorieTarget: null,
        heightCm: null,
        weightKg: null,
        activityLevel: null,
      }}
      onFinish={(values) => mutation.mutate({
        ...values,
        allergies: values.allergies.map((value) => value.trim()),
        dislikedIngredients: values.dislikedIngredients.map((value) => value.trim()),
        calorieTarget: values.calorieTarget ?? null,
        heightCm: values.heightCm ?? null,
        weightKg: values.weightKg ?? null,
        activityLevel: values.activityLevel ?? null,
      }, {
        onSuccess: (saved) => {
          form.setFieldsValue(saved);
          notify("success", t("dietary.saved"));
        },
        onError,
      })}
    >
      <Form.Item name="dietType" label={t("dietary.type")} rules={[{ required: true }]}>
        <Select options={Object.values(DietTypeEnum).map((value) => ({ value, label: dietLabels[value] }))} />
      </Form.Item>
      <Form.Item name="allergies" label={t("dietary.allergies")} rules={listRules} extra={t("dietary.tagsHelp")}>
        <Select mode="tags" tokenSeparators={[","]} open={false} />
      </Form.Item>
      <Form.Item name="allergiesConfirmed" valuePropName="checked">
        <Checkbox>{t("dietary.confirmAllergies")}</Checkbox>
      </Form.Item>
      <Form.Item name="dislikedIngredients" label={t("dietary.dislikes")} rules={listRules} extra={t("dietary.tagsHelp")}>
        <Select mode="tags" tokenSeparators={[","]} open={false} />
      </Form.Item>
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Form.Item name="heightCm" label={t("dietary.height")} rules={[{ type: "number", min: 30, max: 272, message: t("dietary.heightInvalid") }]}>
          <InputNumber precision={1} className="!w-full" />
        </Form.Item>
        <Form.Item name="weightKg" label={t("dietary.weight")} rules={[{ type: "number", min: 1, max: 500, message: t("dietary.weightInvalid") }]}>
          <InputNumber precision={1} className="!w-full" />
        </Form.Item>
      </div>
      <Form.Item name="activityLevel" label={t("dietary.activity")}>
        <Select allowClear options={Object.values(ActivityLevelEnum).map((value) => ({ value, label: t(`activity.${value}`) }))} />
      </Form.Item>
      <BodyMetricsSummary
        dob={info?.dob}
        gender={info?.gender}
        heightCm={heightCm}
        weightKg={weightKg}
        activityLevel={activityLevel}
        onApply={(calories) => form.setFieldValue("calorieTarget", calories)}
      />
      <Form.Item name="calorieTarget" label={t("dietary.calories")}>
        <InputNumber min={0} max={20000} precision={0} className="!w-full" />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={mutation.isPending}>{t("common.save")}</Button>
    </Form>
  );
};

export const DietaryProfileSection = ({ userId }: { userId: string }) => {
  const { t } = useLanguage();
  const { query, mutation } = useDietaryProfileStore(userId);

  return (
    <Card title={t("nav.dietaryProfile")} className="rounded-xl">
      <Alert type="info" showIcon className="mb-4" message={t("dietary.householdVisible")} />
      {query.isPending ? (
        <Spin />
      ) : query.isError ? (
        <Alert type="error" showIcon message={t("dietary.loadError")} action={<Button onClick={() => void query.refetch()}>{t("common.retry")}</Button>} />
      ) : (
        <DietaryProfileForm profile={query.data} mutation={mutation} />
      )}
      <GeminiConsent userId={userId} />
    </Card>
  );
};

function GeminiConsent({ userId }: { userId: string }) {
  const { language } = useLanguage();
  const { onError } = useErrorState();
  const { query, mutation } = useGeminiDietaryConsent(userId);
  const vi = language === "vi";
  return (
    <div className="mt-6 space-y-2 border-t pt-4">
      <Typography.Text strong>{vi ? "Đồng ý dùng hồ sơ với Gemini" : "Consent to using your profile with Gemini"}</Typography.Text>
      <p className="text-sm text-slate-500">
        {vi
          ? "Cho phép thành viên gia đình dùng hồ sơ của bạn để lọc công thức trước khi gửi tên công thức và chỉ số đối chiếu tới Gemini. Dữ liệu suy ra có thể tiết lộ thông tin ăn uống. Bạn có thể thu hồi bất cứ lúc nào."
          : "Allow household members to use your profile to filter recipes before recipe names and matching scores are sent to Gemini. Derived data may reveal dietary information. You can withdraw consent at any time."}
      </p>
      {query.isPending ? <Spin size="small" /> : query.isError ? (
        <Alert type="warning" showIcon message={vi ? "Không thể tải đồng ý Gemini. Hãy kiểm tra bạn đã tham gia gia đình." : "Unable to load Gemini consent. Check your household membership."}
          action={<Button onClick={() => void query.refetch()}>{vi ? "Thử lại" : "Retry"}</Button>} />
      ) : (
        <Switch checked={query.data.consent} loading={mutation.isPending}
          aria-label={vi ? "Đồng ý dùng hồ sơ với Gemini" : "Consent to Gemini profile use"}
          onChange={(consent) => mutation.mutate(consent, { onError })} />
      )}
    </div>
  );
}

export const DietaryProfilePage = () => <Navigate to={privateRoutesName.profile} replace />;
