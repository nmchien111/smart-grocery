import { Form, Typography } from "antd";
import { useCallback, useEffect } from "react";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import { Role } from "../role.model";
import { role } from "@/shared/constants/permission";
import SubmitButton from "@/shared/components/button/SubmitButton";
import PermissionSelect from "@/shared/components/uncontrolled_selects/PermissionSelect";
import { useLanguage } from "@/shared/contexts/LanguageContext";

const { Title } = Typography;

interface RolePermissionProps {
  loading: boolean;
  selectedRow: Role | null;
  onUpdateRolePermission?: (record: Role) => void;
  onToggleDrawer: () => void;
}

export const RolePermission: React.FC<RolePermissionProps> = ({
  loading,
  selectedRow,
  onUpdateRolePermission,
  onToggleDrawer,
}) => {
  const [form] = Form.useForm();
  const { language } = useLanguage();
  const tr = (vi: string, en: string) => (language === "en" ? en : vi);

  const handleReset = useCallback(() => {
    form.resetFields();
    if (!selectedRow) return;
    form.setFieldsValue(selectedRow.permissions || {});
  }, [form, selectedRow]);

  useEffect(() => {
    handleReset();
  }, [handleReset]);

  const handleFinish = async (values: any) => {
    if (!selectedRow) return;

    onUpdateRolePermission?.({
      ...selectedRow,
      permissions: values,
    });
  };

  if (!selectedRow) return null;

  return (
    <Form
      form={form}
      onFinish={handleFinish}
      className="flex flex-col h-full relative text-slate-800 dark:text-gray-100"
    >
      <div className="flex items-center gap-3 justify-between h-9">
        <div className="flex min-w-0 items-center gap-2 lg:hidden">
          <Title
            level={5}
            style={{
              fontSize: "1.2rem",
              marginBottom: 0,
              fontWeight: 500,
            }}
            className="truncate dark:!text-gray-100"
          >
            {selectedRow?.name}
          </Title>

          <button
            type="button"
            className="shrink-0 p-1 rounded-full transition-all ease-in-out hover:rotate-180 text-slate-700 dark:text-gray-300"
            aria-label={tr("Đổi vai trò", "Switch role")}
            onClick={onToggleDrawer}
          >
            <ArrowPathIcon className="w-5 h-5" />
          </button>
        </div>
        <Title
          level={5}
          style={{
            fontSize: "1.2rem",
            marginBottom: 0,
            fontWeight: 500,
          }}
          className="hidden lg:flex truncate dark:!text-gray-100"
        >
          {tr("Quyền truy cập hệ thống", "System Access Permissions")}
        </Title>
        {onUpdateRolePermission ? (
          <SubmitButton
            loading={loading}
            onCancel={handleReset}
            cancelText={tr("Hủy", "Cancel")}
            submitText={tr("Lưu", "Save")}
          />
        ) : null}
      </div>
      <div className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto mt-3 sm:px-3">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,420px),1fr))] gap-4">
          {role.map((group) => (
            <div
              key={group.title}
              className="flex flex-col p-4 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900/60"
            >
              <span className="text-[14px] font-medium mb-4 text-slate-800 dark:text-gray-100">
                {tr(group.title, group.titleEn)}
              </span>
              <div className="space-y-4 sm:px-3">
                {group.modules.map((module) => {
                  return (
                    <PermissionSelect
                      key={module}
                      form={form}
                      module={module}
                      disabled={!onUpdateRolePermission}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Form>
  );
};

export default RolePermission;
