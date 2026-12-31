import { Button, Card, DatePicker, Form, Input, Select, Spin, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { GenderEnum } from "@/shared/constants/enum";
import { DietaryProfileSection } from "@/modules/dietaryProfile";
import { useLanguage } from "@/shared/contexts/LanguageContext";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useErrorState } from "@/shared/hooks/useErrorState";
import { usePersonalProfileStore } from "./personalProfile.store";
import type { UserInfo } from "@/shared/interfaces/auth";

const PersonalProfileForm = ({ info }: { info: UserInfo }) => {
  const { t } = useLanguage();
  const { notify, onError } = useErrorState();
  const mutation = usePersonalProfileStore(info.id);
  const [form] = Form.useForm<{ name: string; email: string; phone: string; dob: Dayjs | null; gender: GenderEnum | null }>();

  return (
    <Card title={t("profile.account")} className="rounded-xl">
      <Form
        form={form}
        layout="vertical"
        disabled={mutation.isPending}
        initialValues={{
          name: info.name,
          email: info.email ?? "",
          phone: info.phone ?? "",
          dob: info.dob ? dayjs(info.dob) : null,
          gender: info.gender ?? null,
        }}
        onFinish={(values) => {
          mutation.mutate({
            name: values.name.trim(),
            ...(values.email.trim() ? { email: values.email.trim() } : {}),
            phone: values.phone.trim() || null,
            dob: values.dob?.format("YYYY-MM-DD") ?? null,
            gender: values.gender ?? null,
          }, {
            onSuccess: (saved) => {
              form.setFieldsValue({ name: saved.name, email: saved.email ?? "", phone: saved.phone ?? "" });
              notify("success", t("profile.saved"));
            },
            onError,
          });
        }}
      >
        <Form.Item name="name" label={t("profile.name")} rules={[
          { required: true, whitespace: true, message: t("profile.nameRequired") },
          { max: 255 },
        ]}>
          <Input autoComplete="name" maxLength={255} />
        </Form.Item>
        <Form.Item name="email" label="Email" rules={[
          { required: Boolean(info.email), message: t("profile.emailRequired") },
          { type: "email", message: t("profile.emailInvalid") },
          { max: 255 },
        ]}>
          <Input autoComplete="email" maxLength={255} />
        </Form.Item>
        <Form.Item name="phone" label={t("profile.phone")} rules={[{ max: 32 }]}>
          <Input autoComplete="tel" maxLength={32} />
        </Form.Item>
        <div className="grid gap-x-3 sm:grid-cols-2">
          <Form.Item name="dob" label={t("onboarding.dob")}>
            <DatePicker className="!w-full" format="DD/MM/YYYY" minDate={dayjs("1900-01-01")} maxDate={dayjs()} />
          </Form.Item>
          <Form.Item name="gender" label={t("onboarding.gender")}>
            <Select allowClear options={Object.values(GenderEnum).map((value) => ({ value, label: t(`gender.${value}`) }))} />
          </Form.Item>
        </div>
        <Button type="primary" htmlType="submit" loading={mutation.isPending}>
          {t("common.save")}
        </Button>
      </Form>
    </Card>
  );
};

export const ProfilePage = () => {
  const { t } = useLanguage();
  const { info } = useGlobalData();

  return (
    <div className="mx-auto w-full max-w-xl space-y-4 p-4 md:p-6">
      <Typography.Title level={4} className="!mb-0">{t("nav.profile")}</Typography.Title>
      {info ? (
        <>
          <PersonalProfileForm key={info.id} info={info} />
          <DietaryProfileSection key={info.id} userId={info.id} />
        </>
      ) : <Spin />}
    </div>
  );
};
