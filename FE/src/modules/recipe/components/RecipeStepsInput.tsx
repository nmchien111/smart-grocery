import { Button, Input } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";

interface RecipeStepsInputProps {
  id?: string;
  value?: string;
  onChange?: (value: string) => void;
}

export function RecipeStepsInput({ id, value = "", onChange }: RecipeStepsInputProps) {
  const steps = value.split("\n");
  const update = (next: string[]) => onChange?.(next.join("\n"));

  return (
    <div id={id} className="space-y-2">
      {steps.map((step, index) => (
        <div key={index} className="flex items-start gap-2">
          <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            {index + 1}
          </span>
          <Input.TextArea
            autoSize={{ minRows: 1 }}
            value={step}
            aria-label={`Bước ${index + 1}`}
            placeholder="Mô tả bước này"
            onPressEnter={(event) => event.preventDefault()}
            onChange={(event) => update(steps.map((item, i) => (i === index ? event.target.value : item)))}
          />
          <Button
            danger
            type="text"
            icon={<DeleteOutlined />}
            aria-label={`Xóa bước ${index + 1}`}
            disabled={steps.length === 1 ? true : undefined}
            onClick={() => update(steps.filter((_, i) => i !== index))}
          />
        </div>
      ))}
      <Button
        type="dashed"
        block
        icon={<PlusOutlined />}
        disabled={!steps[steps.length - 1].trim() ? true : undefined}
        onClick={() => update([...steps, ""])}
      >
        Thêm bước
      </Button>
    </div>
  );
}
