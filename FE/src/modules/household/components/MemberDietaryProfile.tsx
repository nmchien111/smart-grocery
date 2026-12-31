import { Alert, Button, Descriptions, Skeleton, Tag } from "antd";
import { useMemberDietaryProfile } from "@/modules/dietaryProfile";
import { dietTypeMap } from "@/shared/constants/enum";
import { useLanguage } from "@/shared/contexts/LanguageContext";

const renderTags = (values: string[], emptyText: string) =>
  values.length ? values.map((value) => <Tag key={value}>{value}</Tag>) : emptyText;

export function MemberDietaryProfile({ viewerId, memberId }: { viewerId: string; memberId: string }) {
  const query = useMemberDietaryProfile(viewerId, memberId);
  const { t: translate } = useLanguage();

  if (query.isPending) return <Skeleton active paragraph={{ rows: 3 }} />;
  if (query.isError) {
    return (
      <Alert
        type="error"
        showIcon
        message="Không thể tải hồ sơ ăn uống"
        action={<Button size="small" onClick={() => void query.refetch()}>Thử lại</Button>}
      />
    );
  }

  const profile = query.data;
  if (!profile) return <Alert type="info" message="Thành viên này chưa khai báo hồ sơ ăn uống." />;

  return (
    <Descriptions title="Hồ sơ ăn uống" column={1} size="small">
      <Descriptions.Item label="Chế độ ăn">{dietTypeMap[profile.dietType]}</Descriptions.Item>
      <Descriptions.Item label="Dị ứng">
        <div>
          {renderTags(profile.allergies, profile.allergiesConfirmed ? "Không có" : "Chưa xác nhận")}
          {profile.allergies.length > 0 && !profile.allergiesConfirmed && <span>(chưa xác nhận)</span>}
        </div>
      </Descriptions.Item>
      <Descriptions.Item label="Không thích">
        <div>{renderTags(profile.dislikedIngredients, "Chưa ghi nhận")}</div>
      </Descriptions.Item>
      <Descriptions.Item label="Chiều cao">
        {profile.heightCm === null ? "Chưa khai báo" : `${profile.heightCm} cm`}
      </Descriptions.Item>
      <Descriptions.Item label="Cân nặng">
        {profile.weightKg === null ? "Chưa khai báo" : `${profile.weightKg} kg`}
      </Descriptions.Item>
      <Descriptions.Item label="Mức vận động">
        {profile.activityLevel ? translate(`activity.${profile.activityLevel}`) : "Chưa khai báo"}
      </Descriptions.Item>
      <Descriptions.Item label="Năng lượng">
        {profile.calorieTarget === null ? "Chưa đặt" : `${profile.calorieTarget} kcal/ngày`}
      </Descriptions.Item>
    </Descriptions>
  );
}
