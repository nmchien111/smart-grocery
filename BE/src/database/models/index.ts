import { Attribute } from "./Attribute";
import { File } from "./File";
import { Household } from "./Household";
import { HouseholdLeaveRequest } from "./HouseholdLeaveRequest";
import { HouseholdMember } from "./HouseholdMember";
import { Notification } from "./Notification";
import { Role } from "./Role";
import { User } from "./User";
import { UserNotification } from "./UserNotification";

export class ColumnNumericTransformer {
  to(value: number): number {
    return value;
  }
  from(value: string): number {
    return parseFloat(value);
  }
}

export const entities = [
  User,
  Role,
  File,
  Notification,
  UserNotification,
  Attribute,
  Household,
  HouseholdMember,
  HouseholdLeaveRequest,
];
