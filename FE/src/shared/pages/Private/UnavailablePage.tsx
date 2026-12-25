import { Alert } from "antd";

export const UnavailablePage = () => (
  <div className="p-4">
    <Alert
      type="warning"
      showIcon
      message="Chức năng đang được hoàn thiện"
      description="Chức năng này tạm thời chưa khả dụng."
    />
  </div>
);
