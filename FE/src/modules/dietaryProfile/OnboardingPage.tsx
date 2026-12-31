import { Button, Card, Checkbox, DatePicker, Form, InputNumber, Select, Spin, Typography } from "antd";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import { useMutation } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { postData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { ActivityLevelEnum, GenderEnum } from "@/shared/constants/enum";
import { privateRoutesName } from "@/shared/constants/routerName";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { useAuth } from "@/shared/hooks/useAuth";
import { useErrorState } from "@/shared/hooks/useErrorState";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import type { UserInfo } from "@/shared/interfaces/auth";
import { BodyMetricsSummary } from "./BodyMetricsSummary";

interface OnboardingValues {
  dob: Dayjs;
  gender: GenderEnum;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevelEnum;
  allergies?: string[];
  noAllergy?: boolean;
}

const OnboardingForm = ({ info }: { info: UserInfo }) => {
  const { t } = useLanguage();
  const { onError } = useErrorState();
  const { handleSetInfo } = useGlobalData();
  const { getInfo } = useAuth();
  const [form] = Form.useForm<OnboardingValues>();
  const values = Form.useWatch([], form);

  const mutation = useMutation({
    mutationFn: async ({ dob, noAllergy, allergies = [], ...rest }: OnboardingValues) => {
      const response = await postData<{ dob: string; gender: GenderEnum }>(apiEndpoint.dietaryProfile.onboarding, {
        ...rest,
        dob: dob.format("YYYY-MM-DD"),
        allergies: noAllergy ? [] : allergies.map((value) => value.trim()),
        allergiesConfirmed: true,
      });
      if (!response.success || !response.data) throw { message: response.message, errors: response.detailError || [] };
      return response.data;
    },
  });

  return (
    <Form<OnboardingValues>
      form={form}
      layout="vertical"
      disabled={mutation.isPending}
      onFinish={(submitted) => mutation.mutate(submitted, {
        onSuccess: (saved) => handleSetInfo({ ...info, ...saved, dob: new Date(saved.dob), onboardingRequired: false }),
        onError: (error) => {
          onError(error as never);
          getInfo();
        },
      })}
    >
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Form.Item name="dob" label={t("onboarding.dob")} rules={[{ required: true, message: t("onboarding.required") }]}>
          <DatePicker
            className="!w-full"
            format="DD/MM/YYYY"
            minDate={dayjs("1900-01-01")}
            maxDate={dayjs()}
          />
        </Form.Item>
        <Form.Item name="gender" label={t("onboarding.gender")} rules={[{ required: true, message: t("onboarding.required") }]}>
          <Select options={Object.values(GenderEnum).map((value) => ({ value, label: t(`gender.${value}`) }))} />
        </Form.Item>
        <Form.Item name="heightCm" label={t("dietary.height")} rules={[
          { required: true, message: t("onboarding.required") },
          { type: "number", min: 30, max: 272, message: t("dietary.heightInvalid") },
        ]}>
          <InputNumber precision={1} className="!w-full" />
        </Form.Item>
        <Form.Item name="weightKg" label={t("dietary.weight")} rules={[
          { required: true, message: t("onboarding.required") },
          { type: "number", min: 1, max: 500, message: t("dietary.weightInvalid") },
        ]}>
          <InputNumber precision={1} className="!w-full" />
        </Form.Item>
      </div>
      <Form.Item name="activityLevel" label={t("dietary.activity")} rules={[{ required: true, message: t("onboarding.required") }]}>
        <Select options={Object.values(ActivityLevelEnum).map((value) => ({ value, label: t(`activity.${value}`) }))} />
      </Form.Item>
      <Form.Item
        name="allergies"
        label={t("dietary.allergies")}
        extra={t("dietary.tagsHelp")}
        dependencies={["noAllergy"]}
        rules={[({ getFieldValue }) => ({
          validator: (_, list: string[] = []) => {
            if (getFieldValue("noAllergy")) return Promise.resolve();
            if (!list.length) return Promise.reject(new Error(t("onboarding.allergyRequired")));
            return list.length <= 50 && list.every((item) => item.trim().length > 0 && item.trim().length <= 150)
              ? Promise.resolve()
              : Promise.reject(new Error(t("dietary.listInvalid")));
          },
        })]}
      >
        <Select mode="tags" tokenSeparators={[","]} open={false} disabled={values?.noAllergy || mutation.isPending} />
      </Form.Item>
      <Form.Item name="noAllergy" valuePropName="checked">
        <Checkbox onChange={(event) => event.target.checked && form.setFieldValue("allergies", [])}>
          {t("onboarding.noAllergy")}
        </Checkbox>
      </Form.Item>
      <BodyMetricsSummary {...values} dob={values?.dob?.toDate()} />
      <Typography.Paragraph type="secondary">{t("dietary.householdVisible")}</Typography.Paragraph>
      <Button block type="primary" htmlType="submit" loading={mutation.isPending}>{t("onboarding.submit")}</Button>
    </Form>
  );
};

export const OnboardingPage = () => {
  const { t } = useLanguage();
  const { info } = useGlobalData();
  const { logout, logoutLoading } = useAuth();

  if (info && !info.onboardingRequired) return <Navigate to={privateRoutesName.dashboard} replace />;

  return (
    <div className="mx-auto w-full max-w-xl p-4 md:py-10">
      <Card title={t("onboarding.title")} className="rounded-xl" extra={
        <Button type="link" loading={logoutLoading} onClick={() => logout(undefined, {
          onSuccess: () => window.location.assign("/login"),
        })}>
          {t("onboarding.logout")}
        </Button>
      }>
        {info ? <OnboardingForm key={info.id} info={info} /> : <Spin />}
      </Card>
    </div>
  );
};
