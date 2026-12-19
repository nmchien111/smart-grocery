import { attributeModule } from "@/module/attribute";
import { authModule } from "@/module/auth";
import { fileModule } from "@/module/file";
import { notificationModule } from "@/module/notification";
import { householdModule } from "@/module/household";
import { permissionModule } from "@/module/permission";
import { userModule } from "@/module/user";
import { Container } from "inversify";

//# ================== Container Setup ====================
const container = new Container();

container.load(
  authModule,
  userModule,
  attributeModule,
  fileModule,
  permissionModule,
  notificationModule,
  householdModule,
);

export { container };
