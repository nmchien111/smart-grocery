import React from "react";
import { Alert, Button, Empty, Skeleton } from "antd";
import { useLocation, useSearchParams } from "react-router-dom";
import { useGlobalData } from "@/shared/hooks/useGlobalData";
import { useHouseholdStore } from "./household.store";
import { HouseholdMemberRoleEnum, HouseholdStatusEnum } from "./household.model";
import { HouseholdMembers } from "./components/HouseholdMembers";

export const HouseholdMembersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { info } = useGlobalData();
  const { ownHousehold, loading, ownError, refetch, transferOwnershipAsync, transferringOwnership } =
    useHouseholdStore(undefined, 1, true);

  // Admin có thể xem thành viên của gia đình khác qua ?householdId=
  const householdId = searchParams.get("householdId") ?? ownHousehold?.id;
  const isOwnHousehold = !!householdId && householdId === ownHousehold?.id;
  const householdName = isOwnHousehold
    ? ownHousehold?.name
    : (location.state as { householdName?: string } | null)?.householdName;
  const canTransferOwnership =
    isOwnHousehold &&
    ownHousehold?.currentMemberRole === HouseholdMemberRoleEnum.OWNER &&
    ownHousehold.status === HouseholdStatusEnum.ACTIVE &&
    ownHousehold.isActive;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-3 px-4 pt-4 pb-24">
      {householdName && <h2 className="m-0 truncate text-lg font-semibold">{householdName}</h2>}
      {loading ? (
        <Skeleton active paragraph={{ rows: 3 }} />
      ) : ownError ? (
        <Alert
          type="error"
          showIcon
          message="Không thể tải thông tin gia đình"
          action={
            <Button size="small" onClick={() => refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : !householdId || !info?.id ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Bạn chưa thuộc gia đình nào" />
      ) : (
        <HouseholdMembers
          key={`${householdId}:${info.id}`}
          householdId={householdId}
          userId={info.id}
          isOwnHousehold={isOwnHousehold}
          canTransferOwnership={canTransferOwnership}
          transferringOwnership={transferringOwnership}
          onTransferOwnership={(memberId) => transferOwnershipAsync({ householdId, memberId })}
        />
      )}
    </div>
  );
};
