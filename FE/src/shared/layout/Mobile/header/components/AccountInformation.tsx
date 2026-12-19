import React from "react";
import { Col, Modal, Row } from "antd";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import UserImage from "@/shared/components/image/UserImage";
import { getMainImage } from "@/shared/utils/file.util";
import InfoCol from "@/shared/components/display/InfoCol";
import { formatDate } from "@/shared/utils/date.util";
import { getFullAddress } from "@/shared/utils/common.util";

interface InfoProps {
  open: boolean;
  onClose: () => void;
}

const AccountInformation: React.FC<InfoProps> = ({ open, onClose }) => {
  const { info } = useGlobalData();

  return (
    <Modal
      open={open}
      centered
      onCancel={onClose}
      footer={null}
      afterOpenChange={(open) => {
        if (!open) return; // chỉ chạy khi Modal mở
      }}
    >
      <div className="max-w-3xl mx-auto rounded md:rounded-lg">
        <h1 className="text-2xl font-semibold text-center mb-8">Thông tin tài khoản</h1>
        <div className="text-center mb-8">
          <div className="flex justify-center relative">
            <span className="px-3 rounded bg-primary/20 text-primary absolute top-0 left-1">
              #{info?.code}
            </span>
            <UserImage size={100} image={getMainImage(info?.avatar)} />
          </div>
        </div>
        <div className="flex flex-col mt-4 gap-4 pb-6">
          <Row gutter={[32, 16]}>
            <Col span={24}>
              <InfoCol bold label="Họ và tên" value={info?.name} />
            </Col>

            <Col span={12}>
              <InfoCol bold label="Số điện thoại" value={info?.phone} />
            </Col>

            <Col span={12}>
              <InfoCol bold label="Email" value={info?.email} />
            </Col>

            <Col span={12}>
              <InfoCol bold label="Sinh nhật" value={formatDate(info?.dob)} />
            </Col>

            <Col span={12}>
              <InfoCol bold label="Vị trí công việc" value={info?.position?.name} />
            </Col>

            <Col span={24}>
              <InfoCol bold label="Địa chỉ" value={getFullAddress(info?.address)} />
            </Col>

            <Col span={24}>
              <InfoCol bold label="Ghi chú" value={info?.note} />
            </Col>
          </Row>
          <div className="w-full border-b" />
          <div className="flex flex-col gap-4">
            <InfoCol bold label="Tên đăng nhập" value={info?.username} />
            <InfoCol bold label="Vai trò hệ thống" value={info?.role?.name} />
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default AccountInformation;
