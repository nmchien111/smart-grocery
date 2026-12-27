import { Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import { HouseholdMember, HouseholdMemberRoleEnum, PendingHouseholdLeaveRequest } from "../household.model";

interface HouseholdMemberTableProps {
  members: HouseholdMember[] | undefined;
  loading: boolean;
  pendingRequests: PendingHouseholdLeaveRequest[] | undefined;
  onSelectMember: (member: HouseholdMember) => void;
}

const getColumns = (pendingRequests: PendingHouseholdLeaveRequest[] | undefined): TableColumnsType<HouseholdMember> => [
  {
    title: "Thành viên",
    dataIndex: "name",
    key: "name",
    render: (name: string, member) => (
      <div className="flex flex-wrap items-center gap-2">
        <span>{name}</span>
        {pendingRequests?.some((request) => request.memberId === member.id) && (
          <Tag color="orange">Chờ duyệt rời</Tag>
        )}
      </div>
    ),
  },
  {
    title: "Vai trò",
    key: "role",
    render: (_, member) => (
      <Tag color={member.role === HouseholdMemberRoleEnum.OWNER ? "blue" : "default"}>
        {member.role === HouseholdMemberRoleEnum.OWNER ? "Chủ hộ" : "Thành viên"}
      </Tag>
    ),
  },
  {
    title: "Ngày tham gia",
    dataIndex: "joinedAt",
    key: "joinedAt",
    responsive: ["sm"],
    render: (date: string) => new Date(date).toLocaleDateString("vi-VN"),
  },
];

export const HouseholdMemberTable: React.FC<HouseholdMemberTableProps> = ({
  members,
  loading,
  pendingRequests,
  onSelectMember,
}) => (
  <Table<HouseholdMember>
    rowKey="id"
    columns={getColumns(pendingRequests)}
    dataSource={members}
    loading={loading}
    pagination={members && members.length > 10 ? { pageSize: 10, size: "small" } : false}
    locale={{ emptyText: "Chưa có thành viên" }}
    onRow={(member) => ({
      onClick: () => onSelectMember(member),
      onKeyDown: (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelectMember(member);
        }
      },
      tabIndex: 0,
      "aria-label": `Xem chi tiết ${member.name}`,
      className: "cursor-pointer",
    })}
  />
);
