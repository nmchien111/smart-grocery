import React from "react";
import { Avatar, Button, Popover } from "antd";
import { Icon } from "@iconify/react";
import {
  Household,
  HouseholdMemberRoleEnum,
  HouseholdStatusEnum,
} from "../household.model";
import { useHouseholdMembers } from "../household.store";
import { HouseholdLeaveButton } from "./HouseholdLeaveButton";

const MAX_AVATARS = 4;

interface HouseholdHeroProps {
  household: Household;
  userId: string;
  roleLabel: string;
  onEdit?: () => void;
  onInvite?: () => void;
  canLeave: boolean;
}

export const HouseholdHero: React.FC<HouseholdHeroProps> = ({
  household,
  userId,
  roleLabel,
  onEdit,
  onInvite,
  canLeave,
}) => {
  const { data: members = [] } = useHouseholdMembers(household.id, userId);
  const owner = members.find((member) => member.role === HouseholdMemberRoleEnum.OWNER);

  return (
    <section className="rounded-3xl bg-gradient-to-br from-emerald-800 to-emerald-600 p-4 text-white shadow-md">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="m-0 truncate text-xl font-bold text-white">{household.name}</h2>
          <div className="mt-0.5 truncate text-xs text-emerald-100">
            {household.code || "Chưa có mã định danh"}
            {owner && ` · Chủ hộ: ${owner.name}`}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            <span className="rounded-full bg-white/20 px-2 py-0.5">{roleLabel}</span>
            {household.status !== HouseholdStatusEnum.ACTIVE && (
              <span className="rounded-full bg-black/25 px-2 py-0.5">Lưu trữ</span>
            )}
          </div>
        </div>
        {(onEdit || canLeave) && (
          <Popover
            trigger="click"
            placement="bottomRight"
            content={
              <div className="flex w-56 flex-col gap-2">
                {onEdit && (
                  <Button icon={<Icon icon="solar:pen-linear" />} onClick={onEdit}>
                    Chỉnh sửa gia đình
                  </Button>
                )}
                {canLeave && <HouseholdLeaveButton household={household} userId={userId} />}
              </div>
            }
          >
            <Button
              type="text"
              shape="circle"
              className="!text-white hover:!bg-white/15"
              icon={<Icon icon="solar:menu-dots-bold" width={20} />}
              aria-label="Tùy chọn gia đình"
            />
          </Popover>
        )}
      </div>
      <div className="mt-4 flex min-h-8 items-center justify-between gap-3">
        <Avatar.Group>
          {members.slice(0, MAX_AVATARS).map((member) => (
            <Avatar key={member.id} className="!bg-emerald-100 !font-semibold !text-emerald-800">
              {member.name.trim().split(/\s+/).pop()?.charAt(0).toUpperCase()}
            </Avatar>
          ))}
          {members.length > MAX_AVATARS && (
            <Avatar className="!bg-emerald-900 !text-white">+{members.length - MAX_AVATARS}</Avatar>
          )}
        </Avatar.Group>
        {onInvite && (
          <Button
            shape="round"
            className="!border-0 !bg-white !font-semibold !text-emerald-800"
            icon={<Icon icon="solar:user-plus-linear" />}
            onClick={onInvite}
          >
            Mời thành viên
          </Button>
        )}
      </div>
    </section>
  );
};
