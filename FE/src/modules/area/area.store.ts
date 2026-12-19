import { createBaseStore } from "@/shared/base/createBaseStore";
import { Area, AreaQuery } from "./area.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useAreaStore = createBaseStore<Area, AreaQuery>({
  key: "areas",
  apiUrl: apiEndpoint.area.base,
  permissionModule: "area",
});
