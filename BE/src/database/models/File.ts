import { Entity, Column, Index } from "typeorm";
import { BaseEntity } from "@/shared/base/BaseEntity";
import { EntityTypeEnum, FileCategoryEnum, FileStatusEnum, FileTypeEnum } from "@/shared/constants/enum";

// ============================== ATTRIBUTE ENTITIES ==============================
@Entity("files")
export class File extends BaseEntity {
  @Column({ type: "varchar", length: 255, unique: true })
  fileName: string;
  @Column({ type: "varchar", length: 255 })
  originalName: string;
  @Column({ type: "varchar", length: 1024 })
  path: string;
  @Column({ type: "varchar", length: 1024 })
  url: string;
  @Column({ type: "bigint" })
  size: number;
  @Column({ type: "enum", enum: FileTypeEnum })
  type: FileTypeEnum;

  @Column({ type: "enum", enum: EntityTypeEnum, nullable: true })
  entityType: EntityTypeEnum | null;
  @Column({ type: "uuid", nullable: true })
  entityId: string | null;

  @Column({ type: "varchar", length: 1024, nullable: true })
  thumbnailPath: string;
  @Column({ type: "varchar", length: 1024, nullable: true })
  thumbnailUrl: string;

  @Column({ type: "enum", enum: FileCategoryEnum })
  category: FileCategoryEnum;
  @Column({ type: "boolean", default: true })
  isPublic: boolean;
  @Column({ type: "boolean", default: false })
  isMain: boolean;
  @Column({ type: "varchar", length: 255, nullable: true })
  alt: string | null;

  @Index(["storeId", "status"])
  @Column({
    type: "enum",
    enum: FileStatusEnum,
    default: FileStatusEnum.PENDING,
  })
  status: FileStatusEnum;

  @Column({ type: "timestamptz", nullable: true, default: null })
  expiresAt: Date | null;
}
