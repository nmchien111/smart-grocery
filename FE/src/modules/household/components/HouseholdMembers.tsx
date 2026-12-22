import React, { useState } from "react";
import { Alert, Button, Card, Descriptions, Modal, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import { HouseholdMember, HouseholdMemberRoleEnum } from "../household.model";
import { useHouseholdMembers } from "../household.store";

const formatDate = (date: string) => new Date(date).toLocaleDateString("vi-VN");
const roleLabel = (role: HouseholdMemberRoleEnum) =>
  role === HouseholdMemberRoleEnum.OWNER ? "Chủ hộ" : "Thành viên";

export const HouseholdMembers: React.FC<{ householdId: string; userId: string }> = ({
  householdId,
  userId,
}) => {
  const { data, isLoading, isError, refetch } = useHouseholdMembers(householdId, userId);
  const [selectedMember, setSelectedMember] = useState<HouseholdMember | null>(null);

  const columns: TableColumnsType<HouseholdMember> = [
    { title: "Thành viên", dataIndex: "name", key: "name" },
    {
      title: "Vai trò",
      key: "role",
      render: (_, member) => (
        <Tag color={member.role === HouseholdMemberRoleEnum.OWNER ? "blue" : "default"}>
          {roleLabel(member.role)}
        </Tag>
      ),
    },
    {
      title: "Ngày tham gia",
      dataIndex: "joinedAt",
      key: "joinedAt",
      responsive: ["sm"],
      render: (date: string) => formatDate(date),
    },
  ];

  return (
    <>
      <Card
        title="Thành viên gia đình"
        className="rounded-2xl border-slate-200 dark:border-slate-800 dark:bg-slate-900"
      >
        {isError ? (
          <Alert
            type="error"
            showIcon
            message="Không thể tải danh sách thành viên"
            action={
              <Button size="small" onClick={() => refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : (
          <Table<HouseholdMember>
            rowKey="id"
            columns={columns}
            dataSource={data}
            loading={isLoading}
            pagination={data && data.length > 10 ? { pageSize: 10, size: "small" } : false}
            locale={{ emptyText: "Chưa có thành viên" }}
            onRow={(member) => ({
              onClick: () => setSelectedMember(member),
              onKeyDown: (event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelectedMember(member);
                }
              },
              tabIndex: 0,
              "aria-label": `Xem chi tiết ${member.name}`,
              className: "cursor-pointer",
            })}
          />
        )}
      </Card>
      <Modal
        title="Chi tiết thành viên"
        open={!!selectedMember && !isError}
        onCancel={() => setSelectedMember(null)}
        footer={<Button onClick={() => setSelectedMember(null)}>Đóng</Button>}
        centered
        width={520}
        style={{ maxWidth: "calc(100vw - 32px)" }}
      >
        {selectedMember && (
          <Descriptions column={1} size="small">
            <Descriptions.Item label="Tên">{selectedMember.name}</Descriptions.Item>
            <Descriptions.Item label="Vai trò">{roleLabel(selectedMember.role)}</Descriptions.Item>
            <Descriptions.Item label="Ngày tham gia">
              {formatDate(selectedMember.joinedAt)}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </>
  );
};
