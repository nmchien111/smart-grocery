import { move, ensureDir } from "fs-extra";
import path from "path";
import { FileCategoryEnum, FileStatusEnum, FileTypeEnum } from "../constants/enum";
import fs from "fs";
import { File as FileEntity } from "@/database/models/File";

export interface IMovedFile {
  tempPaths: string[];
  entityType: string;
  entityId: string;
  category: FileCategoryEnum;
  targetFolder: string;
  isPublic?: boolean;
}

export class FileStorageUtils {
  static detectFileType(fileName: string): FileTypeEnum {
    const ext = path.extname(fileName).toLowerCase();

    if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
      return FileTypeEnum.IMAGE;
    }
    if ([".mp4", ".mov"].includes(ext)) {
      return FileTypeEnum.VIDEO;
    }
    if ([".mp3"].includes(ext)) {
      return FileTypeEnum.AUDIO;
    }
    if ([".pdf", ".doc", ".docx", "xlsx"].includes(ext)) {
      return FileTypeEnum.DOCUMENT;
    }
    return FileTypeEnum.OTHER;
  }

  // static async moveFilesFromTemp(params: IMovedFile): Promise<Partial<FileEntity>[]> {
  //   const { tempPaths, targetFolder, entityType, entityId, category, isPublic = false } = params;

  //   const uploadRoot = path.resolve(process.cwd(), "uploads");
  //   const targetDir = path.join(uploadRoot, targetFolder);

  //   await ensureDir(targetDir);

  //   const results: Partial<FileEntity>[] = [];

  //   for (const tempPath of tempPaths) {
  //     const absoluteTempPath = path.resolve(process.cwd(), tempPath);
  //     const fileName = path.basename(tempPath);
  //     const destPath = path.join(targetDir, fileName);

  //     await move(absoluteTempPath, destPath, { overwrite: true });

  //     const stat = await fs.promises.stat(destPath);

  //     results.push({
  //       fileName,
  //       originalName: fileName,
  //       path: destPath.replace(/\\/g, "/"),
  //       url: `/uploads/${targetFolder}/${fileName}`,
  //       size: stat.size,
  //       type: this.detectFileType(fileName),
  //       entityType,
  //       entityId,
  //       category,
  //       isPublic,
  //       isMain: false,
  //       status: FileStatusEnum.ACTIVE,
  //       expiredAt: null,
  //     });
  //   }

  //   return results;
  // }
}
