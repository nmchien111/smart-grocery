import { inject, injectable } from "inversify";
import { BaseService } from "@/shared/base/BaseService";
import { File } from "@/database/models/File";
import { FileRepository } from "./file.repository";
import { FILE_TYPES } from "./file.types";
import logger from "@/shared/utils/logger";
import fs from "fs/promises";
import path from "path";
import { NotFoundError } from "@/shared/types/errors";
import { ErrorsMessages } from "@/shared/constants/errors";
import { EntityTypeEnum, FileCategoryEnum, FileStatusEnum, FileTypeEnum } from "@/shared/constants/enum";
import sharp from "sharp";

/**
 * File Service -  scoped
 * 3 methods chính: uploadMultiple, deleteFile, setMainFile
 * + cleanupPendingFiles cho background job
 */
@injectable()
export class FileService extends BaseService<File> {
  protected repository: FileRepository;
  protected searchableFields = ["originalName", "path", "url"];

  constructor(@inject(FILE_TYPES.FileRepository) private fileRepository: FileRepository) {
    super();
    this.repository = fileRepository;
  }

  async resizeAvatar(inputPath: string, outputPath: string) {
    await sharp(inputPath)
      .resize(256, 256, {
        fit: "cover",
        position: "center",
      })
      .jpeg({ quality: 85 })
      .toFile(outputPath);
  }

  /**
   * Upload multiple files
   * 1. Nhận files từ temp (upload middleware)
   * 2. Insert vào DB
   * 3. Move files vào thư mục tenant: uploads/{tenantCode}/
   */
  async uploadMultiple(
    files: Express.Multer.File[],
    options: {
      entityId?: string;
      entityType?: EntityTypeEnum;
      category?: FileCategoryEnum;
      isActive?: boolean;
      isPublic?: boolean;
      metadata?: Record<string, any>;
      groupId?: string;
    },
  ): Promise<File[]> {
    const { entityId, entityType, category } = options;
    const results: File[] = [];

    for (const file of files) {
      try {
        // Tạo đường dẫn đích trong thư mục tenant
        const destDir = path.join(
          process.cwd(),
          "uploads",
          entityType || "other",
          entityId || "temp",
          category || "files",
        );
        const destPath = path.join(destDir, file.filename);

        // Extract extension và type
        const extension = path.extname(file.originalname);
        const type = this.detectFileType(file.mimetype);

        // Tạo file record trong DB với status PENDING
        const fileData: Partial<File> = {
          fileName: file.filename,
          originalName: file.originalname,
          path: destPath,
          url: `/uploads/${entityType || "other"}/${entityId || "temp"}/${category || "files"}/${file.filename}`,
          size: file.size,
          type,
          entityId: entityId || null,
          entityType: entityType || null,
          category,
          isPublic: true,
          isMain: false,
          status: options.isActive ? FileStatusEnum.ACTIVE : FileStatusEnum.PENDING,
        };

        const dbFile = await this.create(fileData);

        // Move file từ temp vào thư mục tenant
        await fs.mkdir(destDir, { recursive: true });

        if (category === FileCategoryEnum.AVATAR) {
          await this.resizeAvatar(file.path, destPath);
          await fs.unlink(file.path);
        } else {
          await fs.rename(file.path, destPath);
        }

        results.push(dbFile);
      } catch (error) {
        logger.error(`Failed to upload file ${file.originalname}`, error);
      }
    }

    return results;
  }

  /**
   * Delete file - Xóa trong DB và file vật lý
   */
  async deleteFile(fileId: string): Promise<void> {
    // Lấy thông tin file từ DB
    const file = await this.findById(fileId);

    if (!file) {
      throw new NotFoundError(`File not found: ${fileId}`, {
        field: "id",
        code: ErrorsMessages.not_found,
      });
    }

    // Xóa file vật lý
    try {
      await fs.unlink(file.path);
      if (file.thumbnailPath) {
        await fs.unlink(file.thumbnailPath);
      }
    } catch (error) {
      logger.error(`Failed to delete physical file ${file.path}`, error);
    }

    // Xóa trong DB
    await this.delete(fileId);
  }

  /**
   * Set file as main file
   * Đặt file làm main, các file khác trong cùng category thành false
   */
  async setMainFile(fileId: string): Promise<boolean> {
    const file = await this.findById(fileId);
    if (!file) {
      throw new NotFoundError(`File not found: ${fileId}`, {
        field: "id",
        code: ErrorsMessages.not_found,
      });
    }

    if (!file.entityType || !file.entityId || !file.category) {
      throw new Error("File must have entityType, entityId, and category");
    }

    return await this.fileRepository.setMainFile(fileId, file.entityType, file.entityId, file.category);
  }

  /**
   * Cleanup pending files (background job)
   * Xóa các file PENDING đã hết hạn (expiresAt < now)
   */
  async cleanupPendingFiles(): Promise<{
    deleted: number;
    failed: number;
  }> {
    const expiredFiles = await this.fileRepository.findExpiredFiles();

    let deleted = 0;
    let failed = 0;

    for (const file of expiredFiles) {
      try {
        await this.deleteFile(file.id);
        deleted++;
      } catch (error) {
        logger.error(`Failed to cleanup file ${file.id}`, error);
        failed++;
      }
    }

    logger.info(`Cleanup pending files: ${deleted} deleted, ${failed} failed`);

    return { deleted, failed };
  }

  /**
   * Confirm files: Update tempEntityId -> realEntityId
   * Gọi sau khi tạo entity thành công
   */
  async confirmFiles(tempEntityId: string, realEntityId: string): Promise<number> {
    return await this.fileRepository.batchUpdateEntityId(tempEntityId, realEntityId);
  }

  /**
   * Get files by entity, grouped by category
   * Returns: { avatar: [...], album: [...], documents: [...] }
   */
  async getFilesByEntityGrouped(
    entityId: string,
    options?: { includeInactive?: boolean },
  ): Promise<Record<string, File[]>> {
    const files = await this.fileRepository.findByEntity(entityId, {
      status: options?.includeInactive ? undefined : FileStatusEnum.ACTIVE,
    });

    // Group by category
    const grouped: Record<string, File[]> = {};
    for (const file of files) {
      const category = file.category || "other";
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(file);
    }

    return grouped;
  }

  async getFilesByEntity(entityId: string): Promise<File[]> {
    const files = await this.fileRepository.findByEntity(entityId, {
      status: FileStatusEnum.ACTIVE,
    });
    return files;
  }

  /**
   * Detect file type từ MIME type
   */
  private detectFileType(mimeType: string): FileTypeEnum {
    if (mimeType.startsWith("image/")) return FileTypeEnum.IMAGE;
    if (mimeType.startsWith("video/")) return FileTypeEnum.VIDEO;
    if (mimeType.startsWith("audio/")) return FileTypeEnum.AUDIO;
    if (
      mimeType.includes("pdf") ||
      mimeType.includes("document") ||
      mimeType.includes("text") ||
      mimeType.includes("sheet") ||
      mimeType.includes("presentation")
    ) {
      return FileTypeEnum.DOCUMENT;
    }
    return FileTypeEnum.OTHER;
  }
}
