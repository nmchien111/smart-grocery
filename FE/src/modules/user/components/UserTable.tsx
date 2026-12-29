import TableColumnConfig, { ObjectTableProps } from "@/shared/components/table/TableColumnConfig";
import { User } from "../user.model";
import UserImage from "@/shared/components/image/UserImage";
import { getMainImage } from "@/shared/utils/file.util";
import { formatDate } from "@/shared/utils/date.util";
import { getFullAddress } from "@/shared/utils/common.util";
import ContentTooltip from "@/shared/components/table/ContentTooltip";

export const UserTable: React.FC<ObjectTableProps> = ({ ...rest }) => {
  // Read the width directly: the table keeps its first columns, before the global isMobile is set
  const isMobile = window.innerWidth < 768;
  const columns: any = [
    {
      title: "Mã nhân sự",
      dataIndex: "code",
      className: "code-column",
      key: "code",
      width: 120,
    },
    {
      title: "Tên nhân sự",
      dataIndex: "name",
      key: "name",
      width: 250,
      render: (name: string, record: User) => (
        <div className="flex items-center gap-2">
          <UserImage size={24} image={getMainImage(record.avatar || [])} />
          <span className="block truncate">{name}</span>
        </div>
      ),
    },
    {
      title: "Số điện thoại",
      dataIndex: "phone",
      key: "phone",
      width: 120,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      width: 150,
    },
    // {
    //   title: "Giới tính",
    //   dataIndex: "gender",
    //   key: "gender",
    //   width: 100,
    //   render: (gender: GenderEnum) => genderMap[gender] || "",
    // },
    {
      title: "Ngày sinh",
      dataIndex: "dob",
      key: "dob",
      width: 120,
      render: (dob: string) => formatDate(dob),
    },
    {
      title: "Địa chỉ",
      dataIndex: "address",
      key: "address",
      width: 200,
      render: (address: User["address"]) => getFullAddress(address),
    },
    {
      title: "Tên đăng nhập",
      dataIndex: "username",
      key: "username",
      width: 150,
    },
    {
      title: "Vai trò hệ thống",
      dataIndex: ["role", "name"],
      key: "roleName",
      width: 150,
    },
    {
      title: "Ghi chú",
      dataIndex: "note",
      key: "note",
      width: 300,
      render: (note: string) => <ContentTooltip width={300} content={note} />,
    },
  ];

  columns.push({
    title: "Gia đình",
    dataIndex: ["household", "name"],
    key: "householdName",
    width: 150,
    fixed: isMobile ? undefined : "right",
  });

  return (
    <TableColumnConfig columns={columns} itemName={"nhân sự"} tableKey={"user-table"} {...rest} />
  );
};
