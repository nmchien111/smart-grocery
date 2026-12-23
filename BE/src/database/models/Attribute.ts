import { BaseEntity } from "@/shared/base/BaseEntity";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { Column, Entity, Index } from "typeorm";

@Entity("attributes")
export class Attribute extends BaseEntity {
  @Column({ type: "varchar" })
  name: string;

  @Index()
  @Column({ type: "enum", enum: AttributeTypeEnum })
  type: AttributeTypeEnum;

  @Column({ type: "uuid", nullable: true, default: null })
  parentId: string | null;
}
