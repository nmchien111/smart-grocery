# Smart Grocery

Smart Grocery là nền tảng quản lý thực phẩm gia đình, kho tủ lạnh, công thức nấu ăn, kế hoạch bữa ăn, danh sách mua sắm và gợi ý bằng AI.

Repository gồm hai ứng dụng:

```text
smart-grocery-v2/
├── BE/                 # Backend Express.js, TypeScript, TypeORM
└── FE/                 # Frontend React, Vite, Ant Design
```

Mục tiêu của hệ thống:

- Theo dõi nguyên liệu và hạn sử dụng trong tủ lạnh.
- Cảnh báo thực phẩm sắp hết hạn.
- Gợi ý món ăn từ nguyên liệu hiện có.
- Lập kế hoạch bữa ăn theo ngày hoặc tuần.
- Tạo danh sách mua sắm và phân công cho thành viên gia đình.
- Thống kê lãng phí thực phẩm và chi phí mua sắm.
- Cho phép Admin kiểm duyệt danh mục chuẩn, đơn vị và công thức.

---

## Công nghệ

### Backend

- Node.js
- Express.js
- TypeScript
- PostgreSQL
- TypeORM
- Inversify
- Zod
- JWT access/refresh token
- Passport Google/Facebook
- Socket.IO
- Multer và Sharp
- Bull/Redis
- Cron job
- Gemini AI
- ExcelJS
- Puppeteer
- Winston
- Jest

### Frontend

- React 18
- Vite
- TypeScript
- React Router
- Ant Design
- Tailwind CSS
- Redux Toolkit
- TanStack React Query
- Zustand
- Axios
- Socket.IO Client
- Recharts/ApexCharts
- React Konva
- React DND
- FingerprintJS
- PWA Service Worker

---

## Cấu trúc dự án

```text
smart-grocery-v2/
├── BE/
│   ├── src/
│   │   ├── index.ts              # Khởi tạo ứng dụng HTTP
│   │   ├── config/               # Database, DI, môi trường, Socket.IO...
│   │   ├── database/
│   │   │   ├── models/           # TypeORM entities và danh sách đăng ký
│   │   │   ├── migrations/       # Các migration
│   │   │   └── seeders/          # Script khởi tạo dữ liệu
│   │   ├── module/               # Các module nghiệp vụ backend
│   │   ├── routes/v1.route.ts    # Đăng ký API dưới /v1
│   │   ├── shared/               # Base, middleware, types, utils...
│   │   └── job/                  # Công việc theo lịch
│   └── scripts/                  # Script hỗ trợ chạy và sinh mã
├── FE/
│   └── src/
│       ├── modules/              # Giao diện, model, store theo nghiệp vụ
│       └── shared/               # API, hooks, routes, components, pages...
└── README.md
```

### Kiến trúc và quy ước backend

Một module thường có `route`, `controller`, `service`, `repository`, `validator`,
`select`, `types`, `container` và `index`; không phải module nào cũng cần đủ
mọi file. Router gọi controller, controller gọi service và service xử lý nghiệp
vụ qua repository. Các module được bind bằng Inversify trong
`BE/src/config/container.ts`; route được đăng ký tại `BE/src/routes/v1.route.ts`.

- `@/` là alias trỏ tới `BE/src/`.
- Dùng `zodValidate` cho body, query hoặc params; DTO có thể lấy bằng `z.infer`.
- Lỗi nghiệp vụ dùng các lớp trong `BE/src/shared/types/errors.ts`.
- `BaseEntity` cung cấp UUID, audit và soft delete; các lớp `BaseRepository`,
  `BaseService`, `BaseController` cung cấp những thao tác dùng chung. Cần đọc
  triển khai thực tế trước khi dùng lại, nhất là xóa, chọn trường và xử lý file.
- Với thao tác nhiều bảng, `withTransaction` nhận callback có `EntityManager`;
  mọi truy vấn trong cùng thao tác cần dùng manager đó. Khi có manager được
  truyền vào, không tự mở transaction độc lập.
- Entity mới phải được thêm vào `BE/src/database/models/index.ts` và có phương
  án cập nhật schema phù hợp. Không coi việc có file entity là đã có API.

---

## Trạng thái codebase hiện tại

Codebase đã có nền tảng đáng kể cho việc phát triển hệ thống.

### Backend đã có

- Khởi tạo Express và kết nối PostgreSQL bằng TypeORM.
- Đăng ký, đăng nhập và xác thực bằng JWT HTTP-only cookie.
- Passport và express session.
- Phân quyền theo role và danh sách quyền.
- Dependency Injection bằng Inversify.
- Validation bằng Zod.
- Module user, role, attribute, file và notification.
- API household bước đầu: tạo hộ cùng OWNER, xem hộ hiện tại và OWNER cập nhật thông tin cơ bản.
- Upload nhiều file bằng Multer.
- Cron job dọn file tạm.
- Socket.IO.
- Tích hợp Gemini.
- Soft delete và thông tin audit trong `BaseEntity`.
- Thông báo trong ứng dụng.
- Các script kiểm tra, sinh schema, validator và migration.

API household yêu cầu đăng nhập; mỗi user chỉ có tối đa một membership chưa rời
và chưa bị xóa. Tạo hộ và membership OWNER chạy trong cùng transaction. USER chỉ
xem hộ mình tham gia và OWNER được cập nhật; SYSTEM và admin tổng được xem các hộ
và cập nhật hộ đang hoạt động. OWNER có thể tạo hoặc thu hồi mã mời; user đăng
nhập có thể dùng mã còn hạn để tham gia với vai trò MEMBER. API xóa tạm khóa
(503). Giao diện chi tiết thành viên hỗ trợ chuyển OWNER; MEMBER có thể gửi
yêu cầu rời và xem trạng thái chờ duyệt. OWNER xem yêu cầu đang chờ trên bảng
thành viên và duyệt hoặc từ chối trong chi tiết thành viên.
OWNER phải chuyển quyền cho MEMBER đang hoạt
động, không có yêu cầu rời đang chờ, trước khi gửi yêu cầu rời; OWNER mới
duyệt hoặc từ chối yêu cầu. Trang gia đình làm mới trạng thái định kỳ khi
đang mở. Chưa có luồng lưu trữ hay khôi phục; FE cũng có giao diện mời và
tham gia bằng mã.

Role hệ thống gồm `SYSTEM` và `USER`; `OWNER`/`MEMBER` thuộc membership gia đình,
không phải role hệ thống. Tài khoản `admin` không cần role và có quyền quản trị;
role `SYSTEM` cũng có quyền quản trị. Register chỉ gán role `USER` do server chọn.

#### Khởi tạo admin và role

Script `db:bootstrap` chỉ tạo role `USER`, `SYSTEM` và tài khoản `admin` nếu
chưa tồn tại; không xóa hoặc sửa tài khoản/role hiện có. Script dùng transaction,
không tự đồng bộ schema, và dừng nếu có user nhưng thiếu admin hoặc role có type
không đúng. Cần tạo schema tương thích trước, cấu hình rõ kết nối database và
xem lại quyền nếu role `USER` đã tồn tại. `db:seed` hiện chỉ bảo đảm role
`SYSTEM`/`USER` và không xóa tài khoản; phiên bản seeder trước đó đã xóa user
và không nên được dùng để khởi tạo dữ liệu.

Trong PowerShell tại `BE`, nhập mật khẩu admin ít nhất 12 ký tự, tối đa 72 byte
UTF-8; không lưu mật khẩu vào source hoặc lịch sử lệnh:

```powershell
$secret = Read-Host "Mat khau admin" -AsSecureString
$credential = New-Object System.Management.Automation.PSCredential ("admin", $secret)
try {
  $env:BOOTSTRAP_ADMIN_PASSWORD = $credential.GetNetworkCredential().Password
  npm run db:bootstrap
} finally {
  Remove-Item Env:\BOOTSTRAP_ADMIN_PASSWORD -ErrorAction SilentlyContinue
  Remove-Variable secret, credential -ErrorAction SilentlyContinue
}
```

Script chỉ chạy khi được gọi riêng, không tự chạy lúc khởi động BE. Khi chạy lại,
nó không đổi mật khẩu admin hiện có.

Nếu register báo thiếu role mặc định `USER`, kiểm tra database mà BE đang kết
nối: cần role chưa bị soft-delete với `type = user`. Không cần hoặc không dùng
`code` để phân biệt role. Bootstrap
có thể tạo role còn thiếu khi dữ liệu hiện có đáp ứng các điều kiện trên; nếu
script từ chối, cần đối soát dữ liệu thay vì reset database.

Development tự đồng bộ schema khi khởi động, có thể thay đổi database hiện có.
Migration `AddHouseholdMembership` chỉ dành cho baseline `CreateHouseholds` cũ
khi chưa có household và chưa có bảng membership; migration dừng nếu cần đối
soát schema hoặc backfill dữ liệu và không tự xóa dữ liệu khi rollback. Trước khi
khởi động hoặc chạy migration, cần sao lưu và kiểm tra schema, lịch sử migration
và dữ liệu; trường hợp đã synchronize hoặc có household cần kế hoạch đối soát,
backfill riêng. `Ingredient`, `Unit`, `FridgeItem`, `ShoppingList` và
`ShoppingListItem` hiện đã được đăng ký; `UserDietaryProfile` chưa được đăng ký.

API Ingredient đã được mở; API quy đổi riêng đi qua Ingredient, không có API
Unit riêng. Các module công thức, kế hoạch bữa ăn, biến động tồn kho, hồ sơ ăn
uống, báo cáo và AI đang tạm khóa. Route tủ lạnh và danh sách mua sắm đã được
đăng ký nhưng nghiệp vụ vẫn chưa hoàn thiện; không coi việc mở route là xác nhận
an toàn end-to-end. Không chạy `db:seed:ingredients` trước khi đối soát schema
và dữ liệu hiện có.
Các thư mục FE `fridgeItem`, `mealPlan`, `recipe`, `report` và `shoppingList`
không tham gia type-check build; cần khôi phục kiểm tra này khi triển khai lại.

### Frontend đã có

- Routing public/private.
- Auth middleware.
- Redux cho thông tin người dùng, theme, filter, permission và cửa hàng hiện tại.
- TanStack Query cho API và cache.
- Axios interceptor.
- CRUD base store có kiểm tra permission.
- Màn hình dashboard.
- Màn hình đăng ký, đăng nhập và household bước đầu.
- Module nguyên liệu.
- Module mặt hàng.
- Module variant và modifier.
- Module công thức.
- Module role.
- Module người dùng.
- Module cửa hàng, khu vực và bàn.
- Hỗ trợ PWA và notification.

Các màn hình FE nguyên liệu, mặt hàng, công thức và những module kế thừa khác
không đồng nghĩa các API tương ứng đã tồn tại ở BE hoặc đã hoạt động end-to-end.
Route riêng tư chọn mobile layout theo kích thước màn hình; household có trang
mobile riêng, các route không có trang mobile riêng dùng lại trang desktop.

### API hiện có

| Phạm vi              | Route                                                                                  | Trạng thái                                                                                                                      |
| :------------------- | :------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| Xác thực             | `POST /v1/auth/register`, `POST /v1/auth/login`                                        | Public; đăng ký gán role `USER` phía server.                                                                                    |
| Tài khoản hiện tại   | `/v1/auth/me`, `/v1/auth/logout`, `/v1/auth/change-password`, `/v1/auth/notifications` | Cần xác thực; xem router để biết method.                                                                                        |
| Hộ gia đình          | `GET`/`POST /v1/household`, `GET`/`PUT /v1/household/:id`                              | Cần xác thực; phạm vi và quyền theo membership hoặc admin hệ thống.                                                             |
| Hộ hiện tại          | `GET /v1/household/current`                                                            | Trả hộ và vai trò của người đăng nhập, hoặc `data: null` khi chưa tham gia hộ.                                                  |
| Thành viên           | `GET /v1/household/:id/members`                                                        | Thành viên đang tham gia hoặc admin hệ thống được xem tên, vai trò và ngày tham gia; không trả thông tin sức khỏe hoặc liên hệ. |
| Mã mời               | `POST`/`DELETE /v1/household/:id/invite-code`                                          | Chỉ OWNER của hộ đang hoạt động; tạo mã mới thay mã cũ.                                                                         |
| Tham gia             | `POST /v1/household/join`                                                              | Gửi `{ "inviteCode": "..." }`; user chưa có membership được thêm làm MEMBER.                                                    |
| Yêu cầu rời          | `POST /v1/household/:id/leave-requests`, `GET /v1/household/:id/leave-requests/me`      | MEMBER gửi yêu cầu hoặc xem yêu cầu gần nhất của mình; `data: null` khi chưa có yêu cầu.                                       |
| Duyệt yêu cầu rời    | `GET /v1/household/:id/leave-requests`, `PATCH /v1/household/:id/leave-requests/:requestId` | Chỉ OWNER được xem yêu cầu đang chờ và gửi `{ "decision": "APPROVED" }` hoặc `{ "decision": "REJECTED" }`.              |
| Chuyển chủ hộ        | `POST /v1/household/:id/transfer-ownership`                                            | OWNER gửi `{ "memberId": "..." }` là ID membership của MEMBER nhận quyền.                                                      |
| Hộ gia đình          | `DELETE /v1/household/:id`                                                             | Tạm khóa, trả 503.                                                                                                              |
| Quản trị và tiện ích | `/v1/user`, `/v1/role`, `/v1/attribute`, `/v1/file`, `/v1/code`                        | Cần xác thực; quyền tùy thao tác.                                                                                               |
| Nguyên liệu          | `GET`/`POST /v1/ingredient`, `GET`/`PUT`/`DELETE /v1/ingredient/:id`                   | Cần xác thực và quyền Ingredient; quy đổi riêng gửi trong trường `units`.                                                       |
| Danh sách mua sắm    | `GET`/`POST /v1/shopping-list`, `GET`/`PUT`/`DELETE /v1/shopping-list/:id`             | Cần quyền ShoppingList và membership đang hoạt động trong hộ sở hữu danh sách.                                                   |
| Món cần mua          | `GET`/`POST /v1/shopping-list/:id/items`, `GET`/`PUT`/`DELETE /v1/shopping-list/:id/items/:itemId` | Cần quyền đọc hoặc cập nhật ShoppingList và membership của hộ.                                                   |
| Hoàn thành và nhập kho | `POST /v1/shopping-list/:id/complete` | Cần `shoppingList.update`, `fridgeItem.create` và membership; xác nhận món chưa mua, phân lô các món đã mua. |
| Đọc kho | `GET /v1/fridge-item`, `GET /v1/fridge-item/:id` | Cần `fridgeItem.read`; chỉ trả các lô gắn với danh sách của household hiện tại. POST/PUT/DELETE tạm trả 503. |

`GET /v1/fridge-item` hỗ trợ lọc tùy chọn `location=FRIDGE`, `FREEZER` hoặc
`PANTRY` trước khi phân trang; bỏ `location` để xem tất cả vị trí. Household được
xác định từ membership của người đăng nhập, không dựa vào query client gửi.

`fridge_items.householdId` là bắt buộc. Migration
`1798320000000-BackfillFridgeItemHousehold` điền household từ danh sách mua sắm,
bao gồm cả bản ghi đã xóa mềm; migration dừng nếu không xác định được household
hoặc dữ liệu mâu thuẫn. Bản rollback chỉ bỏ `NOT NULL`, giữ lại cột, dữ liệu và
khóa ngoại. Trước khi chạy, cần sao lưu và đối chiếu schema, dữ liệu và lịch sử
migration; không khởi động BE với `synchronize` trước khi hoàn tất đối soát.
Lệnh chạy migration thông thường có thể chạy cả các migration đang chờ khác.

Thông báo người dùng có route dưới `/v1/auth/notifications`; module notification
được đăng ký trong container nhưng không có router `/v1/notification` riêng tại
`v1.route.ts`. Các endpoint nghiệp vụ khác trong phần đề xuất chưa được khẳng định
là đã triển khai.

Mã mời có 32 ký tự hex, hiệu lực 24 giờ và có thể dùng nhiều lần đến khi hết hạn
hoặc bị thu hồi. Response tạo mã có `inviteCode` và `inviteExpiresAt`; không
chia sẻ mã qua log hoặc API household thông thường. Endpoint tham gia giới hạn
10 yêu cầu mỗi tài khoản trong 15 phút, tính cả yêu cầu sai định dạng. Bộ đếm
hiện lưu trong bộ nhớ của từng tiến trình và mất khi khởi động lại; triển khai
nhiều tiến trình cần rate limiter dùng kho lưu trữ chung.

### Entity và enum hiện có

TypeORM hiện đăng ký `User`, `Role`, `Attribute`, `File`, `Notification`,
`UserNotification`, `Household`, `HouseholdMember`, `HouseholdLeaveRequest`,
`Ingredient`, `Unit`, `FridgeItem`, `ShoppingListItem` và `ShoppingList`.
`UserDietaryProfile` có file model nhưng chưa được đăng ký.

| Enum                              | Giá trị / ý nghĩa hiện tại                                      |
| :-------------------------------- | :-------------------------------------------------------------- |
| `RoleTypeEnum`                    | `SYSTEM` (`system`), `USER` (`user`): loại role hệ thống.       |
| `HouseholdMemberRoleEnum`         | `OWNER`, `MEMBER`: vai trò trong hộ, tách khỏi role hệ thống.   |
| `HouseholdStatusEnum`             | `ACTIVE`, `ARCHIVED`; chưa có luồng lưu trữ/khôi phục.          |
| `HouseholdLeaveRequestStatusEnum` | `PENDING`, `APPROVED`, `REJECTED`; có API gửi và xử lý yêu cầu. |

Ngoài ra có enum cho kho, công thức và kế hoạch bữa ăn trong
`BE/src/shared/constants/enum.ts`; khai báo enum chưa đồng nghĩa nghiệp vụ đã hoạt động.

---

## Kiến trúc đề xuất

```text
React/Vite
    |
    | REST API / Socket.IO
    v
Express API
    |
    ├── Auth & authorization
    ├── Household domain
    ├── Ingredient & inventory domain
    ├── Recipe domain
    ├── Meal planning domain
    ├── Shopping list domain
    ├── Notification jobs
    └── AI orchestration
            |
            v
       PostgreSQL
```

Các luồng chính:

```text
Mua thực phẩm
  -> Thêm vào fridge_items
  -> Tạo PURCHASE_IN transaction
  -> Tạo expiry notification

Lên kế hoạch
  -> Chọn recipe
  -> So sánh recipe_ingredients với fridge_items
  -> Tính lượng thiếu
  -> Tạo shopping_list_items

Nấu ăn
  -> Xác nhận meal_plan_item
  -> Trừ nguyên liệu theo FEFO
  -> Tạo COOK_OUT transaction

Hết hạn
  -> Cron job kiểm tra expiry_date
  -> Gửi notification
  -> Cập nhật EXPIRE_WASTE nếu bỏ thực phẩm
```

---

## Mô hình dữ liệu đề xuất

Thiết kế dưới đây dựa trên tài liệu CSDL được cung cấp; các bảng và quy tắc chưa
được triển khai không phải là chức năng hiện có. Tên cột trong bảng là tên thuộc
tính dự kiến, cần đối chiếu entity và migration khi triển khai.

Các bảng nghiệp vụ dự kiến dùng `BaseEntity` (UUID, audit và soft delete) theo
codebase hiện tại. Riêng sổ cái append-only cần có chính sách bất biến phù hợp;
không coi việc kế thừa soft delete là cho phép sửa hoặc xóa giao dịch.
`creatorSnapshot`/`updaterSnapshot` hiện được khai báo kiểu `uuid` trong
`BaseEntity`, chưa phải JSON snapshot hoàn chỉnh; cần xử lý khi triển khai audit.

### 1. Nhóm Tài khoản, Phân quyền & Hộ gia đình

| Bảng                           | Ý nghĩa                                                                                       | Các trường quan trọng                                                                                                                          | Quan hệ chính                                                                               |
| :----------------------------- | :-------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------ |
| **`users`**                    | Lưu thông tin tài khoản người dùng trên hệ thống.                                             | `code`, `username`, `password`, `name`, `email`, `phone`, `dob`, `gender`, `isActive`, `canLogin`, `roleId`, `positionId`.                     | N-1 tới `roles`, `attributes` (chức vụ); 1-N tới `user_notifications`, `household_members`. |
| **`roles`**                    | Định nghĩa vai trò hệ thống và quyền hạn theo module.                                         | `name`, `type` (`SYSTEM`/`USER`), `permissions` (`JSONB` lưu dạng `{ module: ["create", "read", "update", "delete"] }`).                       | 1-N tới `users`.                                                                            |
| **`households`**               | Đại diện cho một nhóm hộ gia đình dùng chung tủ lạnh, danh sách mua sắm và kế hoạch bữa ăn.   | `code`, `name`, `inviteCode` (`UNIQUE`), `inviteExpiresAt`, `status` (`ACTIVE`/`ARCHIVED`), `createdById`, `lastOwnerId`.                      | N-1 tới `users` (người tạo và OWNER cuối); 1-N tới `household_members`.                     |
| **`household_members`**        | Bảng nối quản lý thành viên và quyền trong từng hộ gia đình.                                  | `householdId`, `userId`, `role` (`OWNER`/`MEMBER`), `joinedAt`, `leftAt`. Mỗi user tối đa một membership với `leftAt` và `deletedAt` đều NULL. | N-1 tới `households`, `users`.                                                              |
| **`household_leave_requests`** | Lưu yêu cầu rời hộ và quyết định duyệt/từ chối.                                              | `memberId`, `status` (`PENDING`/`APPROVED`/`REJECTED`), `decidedById`, `decidedAt`. Mỗi membership tối đa một yêu cầu PENDING chưa xóa.        | N-1 tới `household_members`, `users`.                                                       |
| **`user_dietary_profiles`**    | Hồ sơ ăn uống và dinh dưỡng cá nhân hoặc cả gia đình để lọc công thức và làm ngữ cảnh cho AI. | `userId`, `householdId`, `dietType` (`DietTypeEnum`), `allergies` (`JSONB`), `dislikedIngredients` (`JSONB`), `calorieTarget`.                 | N-1 tới `users`, `households`.                                                              |

---

### 2. Nhóm Danh mục Chuẩn hóa & Công thức

| Bảng                     | Ý nghĩa                                                                                                                 | Các trường quan trọng                                                                                                                  | Quan hệ chính                                                           |
| :----------------------- | :---------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------- |
| **`attributes`**         | Bảng danh mục dùng chung (tái sử dụng cho phân loại thực phẩm, khu vực bảo quản, chức vụ...).                           | `name`, `type` (`AttributeTypeEnum`), `parentId` (hỗ trợ phân cấp).                                                                    | 1-N tới `ingredients`, `shopping_list_items`, `users`.                  |
| **`units`**              | Quy đổi riêng theo nguyên liệu; các trường quy đổi chung trong model chưa có luồng nghiệp vụ hoàn chỉnh.                | `ingredientId`, `unitId`, `conversionRate`; còn các trường kế thừa `code`, `name`, `baseUnitId`, `conversionFactor`.                  | N-1 tới `ingredients` và `attributes`; tự tham chiếu qua `baseUnitId`.   |
| **`ingredients`**        | Từ điển nguyên liệu chuẩn hóa để liên kết xuyên suốt giữa mua sắm, tủ lạnh và công thức.                                | `name`, `categoryId`, `baseUnitId`, `defaultShelfLifeDays`, `storageTip`, `isVerified`.                                                 | N-1 tới `attributes` (`categoryId`, `baseUnitId`).                      |
| **`recipes`**            | Lưu công thức món ăn (dùng cho cả gợi ý AI và thực đơn tuần).                                                           | `title`, `instructions`, `prepMinutes`, `isPopular`, `status` (`DRAFT`/`APPROVED`), `createdById`.                                     | N-1 tới `users`; 1-N tới `recipe_ingredients`.                          |
| **`recipe_ingredients`** | Chi tiết định lượng nguyên liệu của từng công thức.                                                                     | `recipeId`, `ingredientId`, `quantity` (`NUMERIC(12,3)`), `unitId`, `isOptional`. Ràng buộc `UNIQUE (recipeId, ingredientId)`.         | N-1 tới `recipes`, `ingredients`, `units`.                              |

---

`units.conversionRate` tính theo đơn vị cơ sở của nguyên liệu đó, không áp dụng
cho nguyên liệu khác. Không tự chuyển khối lượng, thể tích và số lượng nếu thiếu
quy tắc hợp lệ. Giá mua nên được lưu theo lần mua hoặc lô, không phải quy đổi.
Luồng kho, giao dịch và công thức vẫn cần triển khai cách lưu và sử dụng tham
chiếu quy cách để giữ được ý nghĩa dữ liệu lịch sử.

---

### 3. Nhóm Kho Tủ lạnh, FEFO & Sổ cái Giao dịch

| Bảng                         | Ý nghĩa                                                                                                                        | Các trường quan trọng                                                                                                                                                                                    | Quan hệ chính                                                          |
| :--------------------------- | :----------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------- |
| **`fridge_items`**           | Quản lý **từng lô thực phẩm** đang có trong nhà (phân lô theo lần mua/hạn dùng). **Không xóa cứng** khi dùng hết hoặc hết hạn. | `householdId`, `ingredientId`, `customName`, `storageLocation` (`FRIDGE`/`FREEZER`/`PANTRY`), `quantity`, `unitId`, `expiryDate`, `receivedAt`, `status` (`AVAILABLE`/`CONSUMED`/`EXPIRED`/`DISCARDED`). | N-1 tới `households`, `ingredients`, `units`.                          |
| **`inventory_transactions`** | **Sổ cái duy nhất** ghi lại mọi biến động kho (append-only) để phục vụ truy vết và báo cáo tiêu thụ/lãng phí.                  | `householdId`, `fridgeItemId`, `ingredientId`, `type` (`PURCHASE_IN`/`COOK_OUT`/`EXPIRE_WASTE`/`MANUAL_ADJUST`), `quantityDelta`, `unitId`, `unitPrice`, `actorId`.                                      | N-1 tới `households`, `fridge_items`, `ingredients`, `units`, `users`. |
| **`expiry_notifications`**   | Lịch sử nhắc hạn dùng cho từng lô thực phẩm, chống gửi trùng thông báo.                                                        | `fridgeItemId`, `notifyDate`, `channel` (`IN_APP`/`PUSH`/`EMAIL`), `sentAt`, `status`. Ràng buộc `UNIQUE (fridgeItemId, notifyDate, channel)`.                                                           | N-1 tới `fridge_items`.                                                |

---

### 4. Nhóm Mua sắm, Kế hoạch Bữa ăn & AI

| Bảng                      | Ý nghĩa                                                                                              | Các trường quan trọng                                                                                                                                                                    | Quan hệ chính                                                            |
| :------------------------ | :--------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------- |
| **`shopping_lists`**      | Danh sách đi chợ theo ngày hoặc tuần của hộ gia đình.                                                | `householdId`, `title`, `periodType` (`DAILY`/`WEEKLY`), `targetDate`, `status` (`OPEN`/`COMPLETED`).                                                                                    | N-1 tới `households`; 1-N tới `shopping_list_items`.                     |
| **`shopping_list_items`** | Từng mặt hàng cần mua, có hỗ trợ phân công thành viên và đồng bộ tự động vào tủ lạnh.                | `shoppingListId`, `ingredientId`, `customName`, `categoryId`, `quantity`, `unitId`, `estimatedPrice`, `assignedToUserId`, `isChecked`, `checkedByUserId`, `checkedAt`, `syncedToFridge`. | N-1 tới `shopping_lists`, `ingredients`, `attributes`, `units`, `users`. |
| **`meal_plans`**          | Kế hoạch bữa ăn theo ngày/tuần của hộ gia đình.                                                      | `householdId`, `periodType` (`DAILY`/`WEEKLY`), `startDate`, `endDate`, `status` (`DRAFT`/`ACTIVE`/`ARCHIVED`).                                                                          | N-1 tới `households`; 1-N tới `meal_plan_items`.                         |
| **`meal_plan_items`**     | Từng món ăn được gán vào từng buổi trong kế hoạch.                                                   | `mealPlanId`, `planDate`, `mealSlot` (`BREAKFAST`/`LUNCH`/`DINNER`/`SNACK`), `recipeId`, `servings`, `isConfirmed`. Ràng buộc `UNIQUE (mealPlanId, planDate, mealSlot, recipeId)`.       | N-1 tới `meal_plans`, `recipes`.                                         |
| **`ai_suggestion_logs`**  | Lưu vết toàn bộ lần gọi AI (gợi ý món, lên thực đơn, OCR hóa đơn) để debug và chống bịa nguyên liệu. | `householdId`, `userId`, `contextType` (`RECIPE_SUGGEST`/`MEAL_PLAN`/`OCR_RECEIPT`), `inputSnapshot` (`JSONB`), `outputPayload` (`JSONB`), `modelName`.                                  | N-1 tới `households`, `users`.                                           |

---

### 5. Nhóm Hệ thống, Thông báo & Tệp đính kèm

| Bảng                     | Ý nghĩa                                                        | Các trường quan trọng                                                                                                                               | Quan hệ chính                                   |
| :----------------------- | :------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------- |
| **`notifications`**      | Nội dung thông báo hệ thống/nhắc hạn/hoạt động gia đình.       | `title`, `content`, `oId` (`UUID` trỏ tới đối tượng liên quan), `type` (`NotificationTypeEnum`), `action` (`ActionTypeEnum`), `metadata` (`JSONB`). | 1-N tới `user_notifications`.                   |
| **`user_notifications`** | Trạng thái đã đọc/chưa đọc của thông báo theo từng người dùng. | `userId`, `notificationId`, `isRead`.                                                                                                               | N-1 tới `users`, `notifications`.               |
| **`files`**              | Quản lý tệp đính kèm (avatar, ảnh món ăn, hóa đơn OCR).        | `fileName`, `originalName`, `path`, `url`, `size`, `type`, `entityType`, `entityId`, `category`, `status`, `expiresAt`.                             | Liên kết đa hình qua `entityType` + `entityId`. |

---

### 6. Quy tắc Nghiệp vụ & Toàn vẹn Dữ liệu cần lưu ý

1. **Ranh giới đa hộ gia đình (Multi-tenant theo `householdId`):** Mọi truy vấn dữ liệu dùng chung (`fridge_items`, `shopping_lists`, `meal_plans`, `inventory_transactions`, `ai_suggestion_logs`) bắt buộc lọc theo `householdId` sau khi xác thực thành viên trong `household_members`.
2. **Đồng bộ Mua sắm → Tủ lạnh:** Khi tick mua `shopping_list_items`, chạy trong **1 DB transaction**: cập nhật `isChecked = true`, tạo lô mới trong `fridge_items` (dùng `ingredients.defaultShelfLifeDays` để tính `expiryDate` nếu có), ghi bút toán `PURCHASE_IN` vào `inventory_transactions`, đánh dấu `syncedToFridge = true`. Cần chống xử lý lặp và kiểm tra thành viên được phân công thuộc household.
3. **Xuất kho FEFO (First Expired, First Out):** Khi nấu món, trừ dần `fridge_items` có `status = 'AVAILABLE'` theo thứ tự `expiryDate ASC NULLS LAST, receivedAt ASC`, ghi `COOK_OUT` vào `inventory_transactions`. Nếu `quantity` về `0` thì chuyển `status = 'CONSUMED'`.
4. **Ràng buộc chống dữ liệu trống tên:** `fridge_items` và `shopping_list_items` phải có `ingredientId` hoặc `customName` không rỗng; tên cột trong `CHECK` phải khớp tên cột thực tế của migration.
5. **Lưu ý kỹ thuật từ codebase hiện tại:**
   - `user_notifications.userId` và `notificationId` cần thống nhất kiểu `uuid` (thay vì `int`) để khớp với `User.id` và `Notification.id`.
   - Cột `jsonb` dạng mảng (`allergies`, `dislikedIngredients`) có thể dùng `default: () => "'[]'::jsonb"`; cần kiểm tra schema và migration PostgreSQL khi triển khai.

---

## Tinh chỉnh cần thực hiện từ codebase hiện tại

### 1. Tách Role hệ thống khỏi Permission gia đình

Codebase hiện có `Role` cho permission trong hệ thống. Thiết kế bổ sung role thành viên gia đình, tách biệt với quyền hệ thống.

Nên phân biệt:

- `household_members.role`: quyền OWNER/MEMBER trong gia đình.
- `Role.permissions`: quyền thao tác module trong backend; định nghĩa vai trò quản trị tương ứng.

Ví dụ:

```text
admin tổng hoặc SYSTEM
  -> Quyền quản trị hệ thống
  -> Kiểm duyệt ingredient/category/recipe (đề xuất)

USER
  -> Truy cập theo permission và membership

OWNER
  -> Cập nhật thông tin household đang hoạt động
  -> Quản lý thành viên (đề xuất)

MEMBER
  -> Xem household của mình
  -> Quản lý kho, kế hoạch và mua sắm (đề xuất)
```

### 2. Đồng nhất module permission

Permission ở FE đang dùng tên module:

- `item`
- `ingredient`
- `menu`
- `role`
- `store`
- `area`

Danh sách module permission ở BE được định nghĩa trong
`BE/src/database/models/Role.ts`, gồm `household`, `user`, `role`, `ingredient`,
`fridge`, `recipe`, `shoppingList`, `mealPlan` và các module khác.

Hai bên phải đồng nhất thành danh mục mới:

- `household`
- `ingredient`
- `recipe`
- `fridgeItem`
- `mealPlan`
- `shoppingList`
- `category`
- `unit`
- `dashboard`
- `adminCatalog`

Tên trong danh sách đề xuất chưa hoàn toàn trùng danh sách BE hiện tại, ví dụ
`fridgeItem` so với `fridge`. Cần chọn tên thống nhất trước khi triển khai.
Mỗi module nên có quyền `create`, `read`, `update`, `delete`.

### 3. Tái sử dụng entity hiện có

Phù hợp tái sử dụng:

- `User`
- `Role`
- `Attribute`
- `File`
- `Notification`
- `UserNotification`
- `BaseEntity`
- `BaseRepository`
- `BaseService`
- `BaseController`
- `createBaseStore`
- API client và auth hooks

Không nên tái sử dụng trực tiếp `Attribute` làm Ingredient. Ingredient cần entity riêng vì có `category`, unit, shelf life và storage tip.

### 4. Chuyển tên field sang convention nhất quán

Backend hiện dùng camelCase trong PostgreSQL model:

- `createdAt`
- `updatedAt`
- `deletedAt`
- `roleId`

Thiết kế trên sử dụng camelCase cho thuộc tính và khóa ngoại. Nên thống nhất một
convention cho toàn hệ thống. Nếu tiếp tục theo TypeORM hiện tại:

- Entity: camelCase
- Database column: camelCase hoặc explicit mapping
- API response: camelCase
- Migrations: snake_case hoặc camelCase tùy TypeORM/PostgreSQL

Không nên để một module dùng snake_case và module khác dùng camelCase.

### 5. Tách audit và soft delete

`BaseEntity` đã có:

- `creatorId`
- `creatorSnapshot`
- `updaterId`
- `updaterSnapshot`
- `deletedAt`

Nên tiếp tục dùng cho entity nghiệp vụ. Tuy nhiên cần thêm:

- `actorId` cho transaction/inventory
- `householdId` khi cần phân vùng dữ liệu
- indexes theo household và thời gian

Không lưu JSON snapshot quá lớn cho mọi entity.

### 6. Thêm quan hệ household cho dữ liệu gia đình

Các bảng sau có `householdId` trực tiếp theo thiết kế:

- `fridge_items`
- `inventory_transactions`
- `shopping_lists`
- `meal_plans`
- `ai_suggestion_logs`

`shopping_list_items`, `meal_plan_items` và `expiry_notifications` xác định
household qua bảng cha. Mọi query phải kiểm tra membership và lọc theo household,
kể cả khi truy cập qua quan hệ cha, để tránh truy cập chéo dữ liệu.

### 7. Bổ sung security và tenancy

- Row-level authorization ở repository/service.
- Không tin `householdId` lấy từ request body.
- Lấy household/member hiện tại từ session/JWT context.
- Kiểm tra OWNER/MEMBER ở middleware.
- Database unique index cho member và household.
- CORS origin whitelist.
- Validate file MIME và kích thước thực tế.
- Giới hạn rate limit cho login và AI.
- Không lưu API key ở frontend.
- Bật transaction cho thay đổi inventory.
- Mask dữ liệu nhạy cảm trong AI log.

### 8. Migration thay synchronize

Backend đang bật `synchronize: true` trong development. Phù hợp giai đoạn prototype, nhưng không phù hợp khi phát triển lâu dài.

Cần:

- Tạo migration cho schema đầu tiên.
- Không chạy synchronize trong production.
- Dùng bootstrap để tạo role và admin; chỉ dùng seeder dev/demo sau khi đã kiểm tra
  tác động và xác nhận database an toàn.
- Giữ migration nhỏ và có thể rollback.

---

## API modules đề xuất

```text
/v1/auth
/v1/user
/v1/household
/v1/category
/v1/unit
/v1/ingredient
/v1/recipe
/v1/fridge-item
/v1/inventory-transaction
/v1/shopping-list
/v1/meal-plan
/v1/notification
/v1/ai
/v1/admin/catalog
/v1/file
```

Các API quản trị gồm:

```text
/v1/admin/categories
/v1/admin/units
/v1/admin/ingredients
/v1/admin/recipes
/v1/admin/households
/v1/admin/users
```

---

## Module backend đề xuất

```text
BE/src/module/
├── auth/
├── user/
├── household/
├── member/
├── category/
├── unit/
├── ingredient/
├── recipe/
├── fridge-item/
├── inventory/
├── shopping-list/
├── meal-plan/
├── notification/
├── ai/
├── file/
└── permission/
```

Mỗi module nên có:

- Controller
- Service
- Repository
- Router
- Validator
- Types
- Container
- Select
- Index

---

## Module frontend đề xuất

```text
FE/src/modules/
├── auth/
├── dashboard/
├── household/
├── ingredient/
├── category/
├── unit/
├── recipe/
├── fridge/
├── shoppingList/
├── mealPlan/
├── notification/
├── ai/
├── user/
├── role/
├── store/
├── area/
└── table/
```

Nên giữ `createBaseStore` cho các CRUD đơn giản và tạo custom store cho:

- Inventory transaction
- Meal plan
- Shopping list checklist
- AI suggestion
- Expiry notification
- Recipe availability

---

## Đơn vị và quy đổi tồn kho

Hiện tại, đơn vị cơ sở của Ingredient tham chiếu Attribute loại `unit`. Các
quy đổi riêng được lưu trong `units` với `ingredientId`, `unitId` (Attribute)
và `conversionRate`: `1 unitId = conversionRate` đơn vị cơ sở. Chưa có API
quy đổi chuẩn dùng chung hoặc luồng tồn kho hoàn chỉnh.

`ShoppingListItem.unitId` và `FridgeItem.unitId` bắt buộc là ID của Attribute
loại `unit`, không phải ID của bản ghi `Unit`. Khi lưu qua service tương ứng,
đơn vị phải là đơn vị cơ sở của Ingredient hoặc có quy đổi đang hoạt động cho
chính Ingredient đó. Quy đổi đã được item sử dụng không thể sửa hoặc xóa.
Không thể đổi loại của Attribute đơn vị đã được nguyên liệu, quy đổi hoặc item
tham chiếu.
Kho hiện chỉ hỗ trợ đọc theo household và nhập qua thao tác hoàn thành danh sách.
Các thao tác tạo/sửa/xóa trực tiếp tạm trả 503; chưa có lịch sử biến động kho
hoàn chỉnh. Household của lô được xác định qua món và danh sách mua sắm nguồn.

Tạo danh sách gửi `name`, `householdId` và `description` tùy chọn. Tạo item gửi
`ingredientId`, `unitId`, `quantity` dương; `totalPrice` và `isPurchased` là tùy
chọn. Cập nhật item dùng cùng các trường tùy chọn. Trạng thái danh sách không tự
đồng bộ với `isPurchased`. Khi hoàn thành thủ công, gửi `confirmUnpurchased` và
`items`: mỗi phần tử có `itemId` cùng `batches` (số lượng, `location` và
`expiryDate` dạng `YYYY-MM-DD` hoặc `null`). Tổng số lượng các lô phải bằng số
lượng của từng món đã mua; tất cả món đã mua phải được gửi. Tổng giá được phân
bổ theo tỷ lệ số lượng, làm tròn đến hai chữ số và bảo toàn tổng giá. Các lô và
trạng thái được lưu trong cùng transaction; danh sách hoàn thành chỉ đọc và
không thể nhập lại. Chưa kiểm thử tích hợp trên PostgreSQL.

Việc chuyển khóa ngoại `unitId` của hai entity từ `Unit` sang `Attribute` không
tự chuyển đổi dữ liệu cũ. Database đã có item cần đối soát và backfill trước khi
áp dụng; môi trường không bật `synchronize` cần migration phù hợp.

API tạo/sửa Ingredient nhận `units` tùy chọn dưới dạng
`[{ "unitId": "<uuid>", "conversionRate": "10" }]`; khi sửa, gửi thêm `id`
của quy đổi đã có. Không gửi `units` để giữ nguyên, gửi `[]` để xóa các quy đổi
chưa được tham chiếu. Đơn vị cơ sở không thể đổi sau khi tạo; quy đổi đã được
tham chiếu bằng khóa ngoại không thể sửa hoặc xóa.

Migration `1798220000000-IngredientUnitConversions` thay đổi kiểu hệ số và
thêm ràng buộc; cần sao lưu và kiểm tra schema/dữ liệu trước khi áp dụng. Không
khởi động ứng dụng với `synchronize` bật trước khi áp dụng migration, vì có thể
làm schema thay đổi ngoài migration. Không chạy migration trên database đã được
đồng bộ tự động nếu chưa đối chiếu trạng thái schema và bảng migration.

Ví dụ:

```text
Quy đổi chung: 1 kg = 1000 g
Quy đổi riêng: 1 hộp trứng = 10 quả trứng
```

Các quy tắc dưới đây còn cần triển khai cho nghiệp vụ tồn kho:

- Hệ số quy đổi dương; `Attribute` tham chiếu đúng loại đơn vị.
- Quy cách riêng thuộc đúng nguyên liệu; không áp dụng tỷ lệ của trứng cho nguyên liệu khác.
- Unit dimension tương thích.
- Không cộng gram và piece.
- Không cho quantity âm.
- Không trừ nhiều hơn tồn kho.
- Không cho transaction tách lot không hợp lệ.

---

## FEFO và quản lý lô thực phẩm

Khi nấu ăn, hệ thống nên:

1. Lọc `fridge_items AVAILABLE` của household.
2. Chỉ lấy item có cùng `ingredientId` hoặc đã được map.
3. Sắp theo `expiryDate ASC NULLS LAST`, sau đó `receivedAt ASC`.
4. Trừ từng lot.
5. Cập nhật status lot khi quantity bằng 0.
6. Tạo inventory transaction cho từng lot.
7. Chạy cả thao tác trong một database transaction.

FEFO ưu tiên lô hết hạn trước; `receivedAt` quyết định thứ tự khi hạn dùng bằng nhau.

---

## Quy trình gợi ý AI

```text
Frontend gửi householdId và nhu cầu
  -> Backend xác thực thành viên household
  -> Load profile dinh dưỡng
  -> Load nguyên liệu tồn kho
  -> Load nguyên liệu sắp hết hạn
  -> Load công thức APPROVED
  -> Gửi context đã lọc tới Gemini
  -> Validate JSON bằng Zod
  -> Kiểm tra recipe/ingredient trong database
  -> Lưu input/output vào ai_suggestion_logs
  -> Trả kết quả có thể thực thi
```

AI không nên được phép:

- Tự ghi inventory.
- Tự tạo shopping list không qua business rule.
- Tự sửa meal plan.
- Tự tạo ingredient không qua quy trình kiểm duyệt.

---

## Quy trình OCR hóa đơn

OCR receipt nên là context type `OCR_RECEIPT`.

Luồng đề xuất:

1. Upload ảnh hóa đơn.
2. Chạy OCR.
3. Chuẩn hóa tên sản phẩm.
4. Map với `ingredients` hoặc trả về candidate.
5. Cho người dùng xác nhận.
6. Tạo `fridge_items`.
7. Tạo `PURCHASE_IN` transactions.
8. Lưu AI/OCR log sau khi ẩn dữ liệu nhạy cảm.

---

## Index đề xuất

Ít nhất nên có các index sau:

- `users(email)` unique
- `household_members(userId)` và `(householdId, userId)` unique với membership chưa rời và chưa bị xóa
- `units(code)` unique
- `ingredient_units(ingredientId, unitId)` unique
- `ingredients(categoryId)`
- `ingredients(name)`
- `ingredients(isVerified)`
- `recipes(status, isPopular)`
- `recipe_ingredients(recipeId, ingredientId)` unique
- `fridge_items(householdId, ingredientId, status)`
- `fridge_items(householdId, expiryDate)`
- `inventory_transactions(householdId, createdAt)`
- `inventory_transactions(fridgeItemId)`
- `shopping_lists(householdId, status, targetDate)`
- `shopping_list_items(shoppingListId, isChecked)`
- `meal_plans(householdId, startDate, endDate)`
- `meal_plan_items(mealPlanId, planDate, mealSlot, recipeId)` unique
- `expiry_notifications(fridgeItemId, notifyDate, channel)` unique
- `expiry_notifications(status, notifyDate)`
- `ai_suggestion_logs(householdId, createdAt)`

---

## Cài đặt

### Backend

1. Cài dependency trong `BE/` bằng `npm install`.
2. Tạo `.env` từ `.env.example`, cấu hình PostgreSQL và các secret riêng.
3. Kiểm tra schema và dữ liệu trước khi khởi động: development bật
   `synchronize`, có thể thay đổi schema. Với database mới, chạy BE để tạo
   schema hoặc áp dụng migration phù hợp với baseline đã kiểm tra.
4. Chạy bootstrap theo hướng dẫn [Khởi tạo admin và role](#khởi-tạo-admin-và-role).
5. Chạy `npm run dev`. Register cần role `USER` đã được bootstrap.

Backend mặc định chạy trên port cấu hình trong `.env`, mặc định là `4000`.

Các lệnh thông dụng (chạy tại `BE/`):

```bash
npm run build
npm run start
npm run test
npm run db:migrate
npm run db:migrate:revert
npm run db:bootstrap
```

`db:seed` hiện chỉ bảo đảm role `SYSTEM`/`USER` và không xóa tài khoản; dùng
`db:bootstrap` khi cần khởi tạo tài khoản admin. Các lệnh `db:sync`, `db:reset`, `db:drop`, `db:recreate` và
migration có thể thay đổi hoặc xóa dữ liệu; chỉ chạy sau khi xác nhận database
an toàn, sao lưu và kiểm tra tác động.

### Frontend

```bash
cd FE
npm install
npm run dev
npm run build
npm run lint
```

Frontend cấu hình Vite port `3000`; nếu cổng bận, Vite có thể chọn cổng khác.

---

## Biến môi trường

Backend nên có:

```env
NODE_ENV=development
PORT=4000

DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=smart_grocery

JWT_ACCESS_SECRET=change-this-secret
JWT_REFRESH_SECRET=change-this-secret

GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash

REDIS_HOST=localhost
REDIS_PORT=6379

MAIL_HOST=smtp.example.com
MAIL_USERNAME=user
MAIL_PASSWORD=password

VAPID_PUBLIC_KEY=your-public-key
VAPID_PRIVATE_KEY=your-private-key

FE_DOMAIN=http://localhost:3000
API_DOMAIN=http://localhost:4000
```

Frontend nên có:

```env
VITE_BASE_HOST_URL=http://localhost:4000/
VITE_BASE_FRONTEND_URL=http://localhost:3000/
VITE_VAPID_PUBLIC_KEY=your-public-key
```

Không commit khóa thật hoặc secret vào repository.

---

## Danh sách triển khai đề xuất

### Giai đoạn 1 - MVP

- Đồng nhất auth và permission.
- Tạo household và household member.
- Quản lý category, unit và ingredient.
- Quản lý fridge item.
- Tạo inventory transaction.
- Cảnh báo expiry.
- CRUD recipe cơ bản.
- Admin duyệt ingredient và recipe.
- Danh sách mua sắm cơ bản.
- Lập meal plan hàng ngày.

### Giai đoạn 2

- Gợi ý công thức từ fridge inventory.
- Tính nguyên liệu thiếu.
- Tự tạo shopping list từ meal plan.
- Gợi ý ưu tiên nguyên liệu sắp hết hạn.
- FEFO inventory.
- Thông báo real-time bằng Socket.IO.
- Push notification.

### Giai đoạn 3

- Gemini meal planning.
- OCR receipt.
- Barcode lookup.
- AI nutritional analysis.
- Household dietary profile.
- Báo cáo lãng phí.
- Dashboard chi tiêu thực phẩm.
- Mobile PWA.

---

## Các điểm rủi ro

### Quy đổi đơn vị

Đây là phần lỗi nghiệp vụ dễ xảy ra nhất. Cần chuẩn hóa base unit và validate dimension trước khi cộng hoặc trừ.

### Hạn dùng và nhiều lô

Không nên lưu một dòng duy nhất cho cùng một ingredient mà không tách lot.

### Mapping ingredient

Người dùng nhập tên tự do, nhưng công thức gắn theo ingredient chuẩn. Cần quy trình candidate/mapping và review.

### Recipe approval

Admin kiểm duyệt và user tạo công thức phải có workflow riêng. Công thức cũ trong kế hoạch không nên bị thay đổi ngầm.

### AI hallucination

Gemini có thể tạo tên nguyên liệu hoặc công thức không tồn tại. Backend phải validate JSON, map entity và không cho AI ghi trực tiếp.

### Household privacy

AI và inventory API phải luôn kiểm tra membership. Không được tin householdId từ frontend nếu không kiểm tra trong service.

---

## Tài liệu hiện có

- Backend docs: [BE/docs/](./BE/docs/)
- Backend README: [BE/README.md](./BE/README.md)
- Frontend README: [FE/README.md](./FE/README.md)
