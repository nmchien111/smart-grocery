import Title from "@/shared/components/display/Title";
import { PartialProps } from ".";
import { ModifierGroupMultipleSelect } from "@/modules/modifierGroup/components/ModifierGroupMultipleSelect";
import { useAutoResetItem } from "@/shared/hooks/useAutoResetItem";
import { ModifierGroup } from "@/modules/modifierGroup";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { Form } from "antd";
import { collectModifierGroup } from "@/modules/itemModifierGroup/itemModifierGroup.util";

export const ModifierGroupInfo: React.FC<PartialProps> = ({ form, id }) => {
  const [defaultModifierGroup, setDefaultModifierGroup] = useAutoResetItem<ModifierGroup>();

  const itemModifierGroups = Form.useWatch("itemModifierGroups", form) || [];

  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="flex w-full items-center justify-between">
        <Title content="Danh sách nhóm lựa chọn" />

        <div className="w-96">
          <ModifierGroupMultipleSelect
            defaultData={defaultModifierGroup ? [defaultModifierGroup] : undefined}
            value={defaultModifierGroup ? [defaultModifierGroup.id] : undefined}
            onChangeData={(values) => {
              const data = values?.[0];
              setDefaultModifierGroup(data);
              if (!data) return;

              // add({
              //   ingredientId: data.id,
              //   ingredient: data,
              //   unitId: data.baseUnitId,
              //   unit: data.baseUnit,
              // });
            }}
            hideOptions={collectModifierGroup(itemModifierGroups)}
            prefix={<MagnifyingGlassIcon className="w-6 h-6 text-secondary" />}
            suffixIcon={false}
            placeholder="Tìm kiếm và chọn nguyên liệu để thêm"
          />
        </div>
      </div>
    </div>
  );
};
