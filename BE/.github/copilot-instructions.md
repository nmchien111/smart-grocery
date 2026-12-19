# Project: XE NOI BAI (Xe Nội Bài)

Hệ thống quản lý đặt xe sân bay Nội Bài – kết nối tài xế và khách hàng đặt xe **tiễn ra sân bay** hoặc **đón từ sân bay** về. Tài xế nạp tiền vào quỹ để "mua chuyến", hệ thống phân phối chuyến tự động và quản lý toàn bộ vòng đời chuyến đi.

---

## Tech Stack

### Backend (`BE_XE_NOI_BAI`)

- **Runtime**: Node.js v22, TypeScript v5
- **Framework**: Express v5
- **ORM**: TypeORM v0.3
- **Database**: PostgreSQL (driver: `pg`)
- **DI Container**: InversifyJS v7
- **Validation**: Zod v4
- **Queue/Job**: Bull + Redis (ioredis)
- **File Storage**: MinIO (`minio`)
- **Auth**: JWT (`jsonwebtoken`) + bcryptjs
- **Push Notification**: Firebase Admin SDK
- **Realtime**: Socket.IO + SSE (Server-Sent Events)
- **Export**: ExcelJS, docx
- **Cron**: node-cron, croner
- **Process Manager (prod)**: PM2 (`ecosystem.config.js`)
- **Logger**: Winston + Morgan
- **Date**: dayjs
- **Decimal**: decimal.js
- **Image processing**: sharp
- **SSH**: ssh2

### Frontend (`FE_XE_NOI_BAI`)

- **Framework**: React + Vite + TypeScript
- **Styling**: Tailwind CSS
- **i18n**: i18next
- **State**: (xem stores/)

### DevOps

- **Containerization**: Docker (multi-stage build), Docker Compose
- **CI/CD**: GitHub Actions (`.github/workflows/node.js.yml`) → self-hosted runner → PM2
- **Node version (CI)**: 22.x

---

## Project Structure

```
BE_XE_NOI_BAI/
├── src/
│   ├── index.ts                  # Entry point (Express app)
│   ├── worker.ts                 # Entry point (Bull worker)
│   ├── database/
│   │   ├── models/               # TypeORM entities (một file = một entity)
│   │   ├── migrations/           # TypeORM migration files
│   │   ├── seeders/              # Seed data
│   │   └── function/             # DB utility scripts (sync, drop, check...)
│   ├── modules/
│   │   ├── container.ts          # Main DI container (load tất cả module)
│   │   ├── common/               # Shared services: TransactionManager, CommonService, FileUpload
│   │   ├── auth/                 # Xác thực (JWT)
│   │   ├── user/                 # Người dùng hệ thống (admin/quản lý)
│   │   ├── token/                # Refresh token
│   │   ├── permissionGroup/      # Nhóm quyền
│   │   ├── attribute/            # Thuộc tính động (UNIT, CATEGORY)
│   │   ├── customer/             # Khách hàng đặt xe
│   │   ├── driver/               # Tài xế
│   │   ├── driverLock/           # Lịch sử khóa/mở khóa tài xế
│   │   ├── trip/                 # Chuyến đi
│   │   ├── tripPrice/            # Cấu hình giá theo thời điểm
│   │   ├── priceReminder/        # Nhắc nhở giá cho tài xế
│   │   ├── callHistory/          # Lịch sử cuộc gọi (driver ↔ customer)
│   │   ├── fund/                 # Quỹ / tài khoản ngân hàng công ty
│   │   ├── fundDeposit/          # Giao dịch nạp tiền của tài xế
│   │   ├── fundTransaction/      # Giao dịch quỹ nội bộ
│   │   ├── notification/         # Thông báo push
│   │   │   └── notificationDetail/
│   │   ├── file/                 # Upload file (MinIO)
│   │   ├── excels/               # Export Excel
│   │   └── sse/                  # Server-Sent Events
│   ├── routers/
│   │   ├── admin.routes.ts       # Admin routes (authenticated)
│   │   ├── client.routes.ts      # Client routes (driver app)
│   │   └── common.routes.ts      # Public routes (no auth)
│   ├── shared/
│   │   ├── base/
│   │   │   ├── BaseEntity.ts
│   │   │   ├── BaseRepository.ts
│   │   │   ├── BaseService.ts
│   │   │   ├── BaseController.ts
│   │   │   ├── BaseSchema.ts     # Zod base schemas
│   │   │   └── TransactionManager.ts
│   │   ├── constants/
│   │   │   ├── constance.ts      # Tất cả Enum dự án
│   │   │   └── errors.ts         # Error messages
│   │   ├── middleware/           # auth, validation, upload, cors...
│   │   ├── types/                # Interfaces, types global
│   │   └── utils/                # Logger, response, file helper...
│   ├── queue/                    # Bull queue definitions
│   └── scripts/                  # Utility scripts (generate module, validator...)
```

---

## Architecture & Design Patterns

### 1. Module Structure (mỗi module có đủ các file)

```
moduleName/
├── moduleName.types.ts       # Symbol constants cho DI
├── moduleName.container.ts   # Bind DI (ContainerModule)
├── moduleName.repository.ts  # extends BaseRepository<Entity>
├── moduleName.service.ts     # extends BaseService<Entity>
├── moduleName.controller.ts  # extends BaseController<Service>
├── moduleName.route.ts       # Express Router (injectable)
├── moduleName.select.ts      # FindOptionsSelect, Relations
└── moduleName.validator.ts   # Zod schemas + DTO types
```

### 2. Dependency Injection (InversifyJS)

**Types file** – mỗi module khai báo Symbol riêng:

```typescript
// moduleName.types.ts
export const MODULE_TYPES = {
  ModuleService: Symbol.for("ModuleService"),
  ModuleController: Symbol.for("ModuleController"),
  ModuleRepository: Symbol.for("ModuleRepository"),
  ModuleRouter: Symbol.for("ModuleRouter"),
};
```

**Container file** – bind với `ContainerModule`:

```typescript
// moduleName.container.ts
const moduleNameModule = new ContainerModule(
  (options: ContainerModuleLoadOptions) => {
    options.bind<ModuleService>(MODULE_TYPES.ModuleService).to(ModuleService);
    options
      .bind<ModuleController>(MODULE_TYPES.ModuleController)
      .to(ModuleController);
    options
      .bind<ModuleRepository>(MODULE_TYPES.ModuleRepository)
      .to(ModuleRepository);
    options.bind<ModuleRouter>(MODULE_TYPES.ModuleRouter).to(ModuleRouter);
  },
);
export { moduleNameModule };
```

**Main container** (`src/modules/container.ts`) – load tất cả module:

```typescript
const container = new Container();
container.load(commonModule, authModule, userModule, ...);
export { container };
```

### 3. Base Classes

| Class                | Mô tả                                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `BaseEntity`         | Có `id` (uuid), `createdAt`, `updatedAt`, `deletedAt` (soft delete)                                                  |
| `BaseRepository<T>`  | CRUD, soft delete, findByOptions, findById, updateMany, pagination                                                   |
| `BaseService<T>`     | Wraps repository, có hooks: `validateBeforeCreate`, `validateBeforeUpdate`, `actionAfterCreate`, `actionAfterUpdate` |
| `BaseController<S>`  | Wraps service, tự động xử lý `getAllWithPagination`, `getById`, `create`, `update`, `delete`                         |
| `TransactionManager` | Wrap TypeORM transaction (inject `COMMON_TYPES.TransactionManager`)                                                  |

### 4. Route Convention

- **Admin routes**: `/api/v1/admin/...` – cần `authenticate` middleware
- **Client routes**: `/api/v1/client/...` – cần `authenticate` + `clientMiddleware`
- Route có 2 variant: `admin.[module].route.ts` và `client.[module].route.ts` (khi cần phân tách)

### 5. Validation

- Dùng **Zod** cho tất cả request (body, query, params)
- Middleware: `zodValidate(Schema, "body" | "query" | "params")`
- DTO type lấy từ `z.infer<typeof Schema>`:

```typescript
// moduleName.validator.ts
export const CreateModuleSchema = z.object({ ... });
export type CreateModuleDto  = z.infer<typeof CreateModuleSchema>;
```

---

## Coding Conventions

### Service Lifecycle Hooks

```typescript
// Gọi trước khi tạo – throw error nếu invalid
async validateBeforeCreate(data: CreateDto, req?, manager?): Promise<void>

// Gọi trước khi update
async validateBeforeUpdate(id, data: UpdateDto, req?, manager?): Promise<void>

// Hook sau khi tạo thành công
async actionAfterCreate(data: Entity, req?, manager?): Promise<void>

// Hook sau khi update thành công
async actionAfterUpdate(data: Entity, req?, manager?): Promise<void>
```

### Error Handling

```typescript
import {
  BadRequestError,
  NotFoundError,
  ConflictError,
  ValidationError,
} from "@/shared/types/errors";

// Sử dụng:
throw new BadRequestError("Thông báo lỗi");
throw new NotFoundError("Không tìm thấy");
throw new ConflictError("Đã tồn tại");
```

### Transaction Pattern

```typescript
// Wrapping trong transaction khi cần atomic operations:
await this.transactionManager.runInTransaction(async (manager) => {
  await this.repository.create(data, manager);
  await this.otherRepository.update(id, updateData, manager);
});
```

### Path Aliases

- `@/` → `src/` (cấu hình trong `tsconfig.json` và `tsconfig-paths`)

### Naming Conventions

- **File**: `camelCase` (ví dụ: `timeKeeping.service.ts`)
- **Class**: `PascalCase`
- **Enum/Constants**: `UPPER_SNAKE_CASE` (value) hoặc `PascalCase` (key)
- **Interface**: bắt đầu bằng `I` (ví dụ: `IEntityManager`)
- **DTO**: hậu tố `Dto` (ví dụ: `CreateEmployeeDto`)
- **Symbol TYPES**: hậu tố `_TYPES` (ví dụ: `EMPLOYEE_TYPES`)

### Database Entities

- Tất cả entity kế thừa `BaseEntity` → có sẵn `id`, `createdAt`, `updatedAt`, `deletedAt`
- Soft delete: gọi `repository.softDelete(id)` → set `deletedAt`
- UUID dùng làm primary key

### Select & Relations Pattern

```typescript
// moduleName.select.ts
export const ModuleSelectFull: FindOptionsSelect<Module> = { id: true, name: true, ... };
export const ModuleRelations: FindOptionsRelations<Module> = { branch: true, ... };
```

---

## Key Enums (`src/shared/constants/constance.ts`)

```typescript
// Trạng thái chuyến đi
enum TripStatusEnum {
  PENDING,
  PURCHASED,
  CANCELLED,
}

// Loại chuyến
enum TripTypeEnum {
  FARE_WELL,
  PICK_UP,
} // Tiễn / Đón

// Loại xe theo số ghế
enum VehicleTypeEnum {
  SEAT4 = "4_SEAT",
  SEAT5 = "5_SEAT",
  SEAT7 = "7_SEAT",
  SEAT16 = "16_SEAT",
  SEAT29 = "29_SEAT",
  SEAT32 = "32_SEAT",
}

// Nhà ga sân bay
enum StationTypeEnum {
  INTERNAL,
  INTERNATIONAL,
}

// Khóa tài xế
enum DriverLockTypeEnum {
  LOCK,
  UNLOCK,
}

// Nạp tiền
enum DepositStatusEnum {
  PENDING,
  COMPLETED,
  FAILED,
}

// Giao dịch quỹ nội bộ
enum FundTransactionTypeEnum {
  DEPOSIT,
  WITHDRAW,
  PURCHASE,
  REFUND,
}

// Thông báo
enum NotificationTypeEnum {
  SYSTEM,
  USER,
  ALERT,
  INFO,
  REMINDER,
}

// Người dùng hệ thống
enum UserRoleEnum {
  ADMIN,
  MANAGER,
  USER,
}
enum GenderType {
  MALE,
  FEMALE,
  OTHER,
}

// Thanh toán
enum PaymentMethodEnum {
  CASH,
  CREDIT_CARD,
  BANK_TRANSFER,
}

// Thuộc tính động
enum AttributeTypeEnum {
  UNIT,
  CATEGORY,
}

// Trạng thái file
enum FileStatusEnum {
  PENDING,
  ACTIVE,
  ARCHIVED,
}
enum FileTypeEnum {
  PICTURE,
  VIDEO,
  FILE,
  IMAGE,
  AUDIO,
  DOCUMENT,
  OTHER,
}
enum FileCategoryEnum {
  AVATAR,
  RECEIPT,
  ATTACHMENT,
  DOCUMENT,
  LOGO,
  IMAGE,
  VIDEO,
  ALBUM,
  MEDIA,
}

// Giao dịch chung
enum TransactionTypeEnum {
  INCOME,
  EXPENSE,
  ADVANCE,
  SETTLEMENT,
  REIMBURSE,
}
```

### BIN ngân hàng (BIN_BANK)

```typescript
const BIN_BANK = {
  MBBANK,
  VIETCOMBANK,
  VIETTINBANK,
  BIDV,
  AGRIBANK,
  TECHCOMBANK,
  ACB,
  VPBANK,
  TPBANK,
  SACOMBANK,
};
```

---

## Database Models (entities)

| Entity                                | Mô tả                                                                                                                                                                                                                                        |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User`                                | Người dùng hệ thống (admin/quản lý), có `role: UserRoleEnum`, `permissionGroupId`                                                                                                                                                            |
| `Driver`                              | Tài xế: `name`, `code`, `phone`, `licensePlate`, `vehicleName`, `vehicleType: VehicleTypeEnum`, ảnh CCCD/bằng lái                                                                                                                            |
| `Customer`                            | Khách hàng: `name`, `phone`, `address: Address`, `email`, `dob`                                                                                                                                                                              |
| `Trip`                                | Chuyến đi: `code`, `customerId`, `driverId`, `tripType`, `isRoundTrip`, `addressBooking: Address`, `timeAt`, `seatCount`, `vehicleType`, `price`, `amountCollected`, `isCustomerPaid`, `status: TripStatusEnum`, `flightInfo`, `stationType` |
| `TripPrice`                           | Cấu hình giá theo thời điểm: `tripId`, `timeAt`, `price`                                                                                                                                                                                     |
| `PriceReminder`                       | Nhắc giá tài xế: `tripId`, `driverId`, `price`, `isNotified`                                                                                                                                                                                 |
| `DriverLock`                          | Lịch sử khóa/mở khóa tài xế: `driverId`, `timeAt`, `type: DriverLockTypeEnum`                                                                                                                                                                |
| `CallHistory`                         | Lịch sử gọi điện: `startTime`, `endTime`, `phone`, `receiverPhoneNumber`, `driverId`, `customerId`                                                                                                                                           |
| `Fund`                                | Quỹ / tài khoản ngân hàng công ty: `name`, `bankName`, `bin`, `accountNumber`, `accountHolder`, `isDefault`                                                                                                                                  |
| `FundDeposit`                         | Nạp tiền của tài xế vào quỹ: `code`, `fundId`, `driverId`, `amount`, `transferAmount`, `transactionCode`, `status: DepositStatusEnum`, `qrCode`                                                                                              |
| `FundTransaction`                     | Giao dịch quỹ nội bộ: `type: FundTransactionTypeEnum`                                                                                                                                                                                        |
| `Notification` / `NotificationDetail` | Thông báo push: `type: NotificationTypeEnum`                                                                                                                                                                                                 |
| `Attribute`                           | Thuộc tính động: `type: AttributeTypeEnum` (UNIT, CATEGORY)                                                                                                                                                                                  |
| `PermissionGroup`                     | Nhóm quyền truy cập                                                                                                                                                                                                                          |
| `File` / `FileUpload`                 | File đính kèm lưu MinIO                                                                                                                                                                                                                      |
| `Token`                               | Refresh token                                                                                                                                                                                                                                |

---

## Common Scripts

```bash
yarn dev          # Chạy dev server (nodemon + ts-node-dev)
yarn worker       # Chạy Bull worker riêng
yarn build        # Build TypeScript → dist/
yarn db:sync      # Sync schema từ entities (dev only)
yarn db:seed      # Chạy seeders
yarn db:migrate   # Chạy migration
yarn test         # Jest unit tests
yarn entity:gen   # Auto-generate module từ entity (scripts/generate-modules.sh)
yarn validator:gen # Auto-generate Zod validators
```

---

## Business Rules

### Vòng đời chuyến đi (Trip)

- Quản lý tạo `Trip` (tripType: `FARE_WELL` hoặc `PICK_UP`) với trạng thái `PENDING`, chuyến có thể là 1 chiều hoặc 2 chiều (`isRoundTrip`) ✅
- Có thể thêm các điểm đón phụ (nếu có) -> nếu là chuyến 2 chiều thì điểm phụ áp dụng cho cả chiều đi và chiều về
- Tài xế xem danh sách chuyến và **mua chuyến** (trừ tiền từ số dư quỹ) → trạng thái `PURCHASED` ✅
- Tài xế thực hiện chuyến; `isCustomerPaid` = true nếu khách đã thanh toán trước qua app
- Admin có thể **hủy chuyến** (có lý do) → trạng thái `CANCELLED` → hoàn tiền nếu đã mua
- Sắp xếp chuyến tự động theo `timeAt` gần thời điểm hiện tại nhất -> đến thời gian xa nhất
- Không cần đặt giờ hết hạn cho chuyến, nhưng có thể thêm cron job để tự động hủy chuyến nếu đến giờ mà tài xế chưa mua
- Khi tài xế chưa mua chuyến thì không thể xem được địa chỉ chi tiết chuyến (địa chỉ, thông tin khách) → chỉ hiển thị khi đã mua
- Admin có thể cài đặt giá theo thời điểm (`TripPrice`) khi **tạo chuyến** → hệ thống tự động nhắc giá cho tài xế trước thời điểm chuyến (`PriceReminder`)
- Chuyến đi có 3 trạng thái : `PENDING` (chưa có tài xế mua), `PURCHASED` (đã có tài xế mua), `CANCELLED` (bị hủy bởi admin)

* Quy định khi mua chuyến: tài xế phải có số dư quỹ đủ để mua chuyến → trừ tiền từ quỹ → ghi `FundTransaction` loại `PURCHASE`
* Quy định khi hủy chuyến: nếu đã có tài xế mua → hoàn tiền vào quỹ → ghi `FundTransaction` loại `REFUND`
* Xe 4 chỗ chỉ nhận được chuyến 4 chỗ
* Xe 5 chỗ có thể nhận chuyến 4 chỗ hoặc 5 chỗ
* Xe 7 chỗ có thể nhận chuyến 4 chỗ, 5 chỗ hoặc 7 chỗ
* Xe 16 chỗ chỉ nhận được chuyến 16 chỗ
* Xe 29 chỗ có thể nhận được chuyến 16 chỗ hoặc 29 chỗ
* Xe 32 chỗ có thể nhận được chuyến 16 chỗ, 29 chỗ hoặc 32 chỗ

### Nạp tiền (FundDeposit)

- Tài xế tạo `FundDeposit` → hệ thống sinh `transactionCode` và `qrCode` để chuyển khoản
- Hệ thống tự đối soát qua API thanh toán → cập nhật `transferAmount`, `status: COMPLETED`
- Sau khi nạp thành công → số dư tài xế tăng, ghi `FundTransaction` loại `DEPOSIT`

### Rút tiền (FundTransaction)

- Tài xế phải liên hệ admin để rút tiền → admin tạo `FundTransaction` loại `WITHDRAW` → số dư tài xế giảm tương ứng

### Tài xế

- Danh sách tài xế hiển thị luôn số dư quỹ hiện tại (tính từ `FundDeposit` và `FundTransaction`)
- Tài xế có thể xem lịch sử nạp tiền (`FundDeposit`) và lịch sử giao dịch quỹ (`FundTransaction`) của mình
- Có thông tin ngày hết hạn đăng kiểm → gửi thông báo cho tài xế trước khi hết hạn

### Khóa tài xế (DriverLock)

- Ghi lại mỗi lần admin LOCK / UNLOCK tài xế với `timeAt`
- Tài xế bị khóa không thể mua chuyến mới

### Nhắc giá (PriceReminder)

- Trước thời điểm chuyến, hệ thống gửi thông báo nhắc giá (`isNotified = false → true`)
- Mỗi `TripPrice` mô tả giá áp dụng từ `timeAt` → giá thay đổi theo múi giờ

### Dashboard thống kê

- Thống kê doanh thu , tổng số chuyến, tổng số tài xế, tổng số chuyến đang chờ xử lý, doanh thu theo ngày/tháng/năm, top tài xế theo doanh thu, top khách hàng theo số chuyến
- Với tài khoản quản lý thì không xem được dữ liệu doanh thu

### General Rules

- Tránh **circular dependency**: không inject `Service A` vào `Service B` nếu `B` đã inject `Repository` của A → inject thẳng `Repository` thay thế
- Tất cả thao tác multi-table cần wrap trong `TransactionManager.runInTransaction`
- Route `/api/v1/admin/...` – cần `authenticate` middleware (JWT)
- Route `/api/v1/client/...` – cần `authenticate` + `clientMiddleware` (tài xế app)
