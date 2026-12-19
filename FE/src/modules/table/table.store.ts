import { createBaseStore } from "@/shared/base/createBaseStore";
import { Table, TableQuery } from "./table.model";
import { apiEndpoint } from "@/shared/constants/apiEndpoint";

export const useTable = createBaseStore<Table, TableQuery>({
  key: "tables",
  apiUrl: apiEndpoint.table.base,
  permissionModule: "area",
});
