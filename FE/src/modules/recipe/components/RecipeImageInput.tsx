import { useEffect, useRef, useState } from "react";
import { Button, Image, Input, Upload, message } from "antd";
import { DeleteOutlined, UploadOutlined } from "@ant-design/icons";
import apiInstance from "@/shared/api/apiInstance";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { buildFileUrl } from "@/shared/utils/url.util";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface RecipeImageInputProps {
  value?: string | null;
  onChange?: (value: string | null) => void;
  onUploadingChange: (uploading: boolean) => void;
}

export function RecipeImageInput({ value, onChange, onUploadingChange }: RecipeImageInputProps) {
  const [uploading, setUploading] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      onUploadingChange(false);
    };
  }, [onUploadingChange]);

  const upload = async (file: File) => {
    if (!ALLOWED_TYPES.includes(file.type)) return void message.error("Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP");
    if (file.size > 5 * 1024 * 1024) return void message.error("Ảnh không được vượt quá 5MB");
    const data = new FormData();
    data.append("image", file);
    setUploading(true);
    onUploadingChange(true);
    try {
      const response = await apiInstance.post<{ data: { imageUrl: string } }>(
        apiEndpoint.recipe.images,
        data,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      if (mounted.current) onChange?.(response.data.data.imageUrl);
    } catch (error) {
      const reason = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      message.error(reason || "Không thể tải ảnh lên");
    } finally {
      if (mounted.current) {
        setUploading(false);
        onUploadingChange(false);
      }
    }
  };

  return (
    <div className="space-y-2">
      {value && (
        <Image src={buildFileUrl(value)} alt="Ảnh món ăn" width={160} height={120} className="rounded-lg object-cover" />
      )}
      <div className="flex flex-wrap gap-2">
        <Upload
          accept={ALLOWED_TYPES.join(",")}
          showUploadList={false}
          beforeUpload={(file) => {
            void upload(file);
            return Upload.LIST_IGNORE;
          }}
        >
          <Button icon={<UploadOutlined />} loading={uploading}>
            {value ? "Đổi ảnh" : "Tải ảnh lên"}
          </Button>
        </Upload>
        {value && (
          <Button danger icon={<DeleteOutlined />} disabled={uploading} onClick={() => onChange?.(null)}>
            Gỡ ảnh
          </Button>
        )}
      </div>
      {!value?.startsWith("/uploads/") && (
        <Input
          value={value ?? ""}
          maxLength={500}
          placeholder="Hoặc dán đường dẫn hình ảnh"
          onChange={(event) => onChange?.(event.target.value)}
        />
      )}
    </div>
  );
}
