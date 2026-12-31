import { useMutation } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { putData } from "@/shared/api/apiClient";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";
import { updatePersonalInfo } from "@/shared/stores/global.slice";
import type { GenderEnum } from "@/shared/constants/enum";

export interface PersonalProfileInput {
  name: string;
  email?: string;
  phone: string | null;
  dob: string | null;
  gender: GenderEnum | null;
}

interface PersonalProfileResponse {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  dob: Date | null;
  gender: GenderEnum | null;
}

export const usePersonalProfileStore = (userId: string) => {
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: async (data: PersonalProfileInput) => {
      const response = await putData<PersonalProfileResponse>(apiEndpoint.auth.info, data);
      if (!response.data || response.data.id !== userId) {
        throw new Error("Không thể xác nhận hồ sơ đã được cập nhật");
      }
      return response.data;
    },
    onSuccess: (profile) => dispatch(updatePersonalInfo(profile)),
  });
};
