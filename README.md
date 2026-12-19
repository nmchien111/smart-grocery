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

## Trạng thái codebase hiện tại

Codebase đã có nền tảng đáng kể cho việc phát triển hệ thống.

### Backend đã có

- Khởi tạo Express và kết nối PostgreSQL bằng TypeORM.
- Authentication bằng JWT HTTP-only cookie.
- Passport và express session.
- Phân quyền theo role và danh sách quyền.
- Dependency Injection bằng Inversify.
- Validation bằng Zod.
- Module user, role, attribute, file và notification.
- Upload nhiều file bằng Multer.
- Cron job dọn file tạm.
- Socket.IO.
- Tích hợp Gemini.
- Soft delete và thông tin audit trong `BaseEntity`.
- Thông báo trong ứng dụng.
- Các script kiểm tra, sinh schema, validator và migration.

### Frontend đã có

- Routing public/private.
- Auth middleware.
- Redux cho thông tin người dùng, theme, filter, permission và cửa hàng hiện tại.
- TanStack Query cho API và cache.
- Axios interceptor.
- CRUD base store có kiểm tra permission.
- Màn hình dashboard.
- Module nguyên liệu.
- Module mặt hàng.
- Module variant và modifier.
- Module công thức.
- Module role.
- Module người dùng.
- Module cửa hàng, khu vực và bàn.
- Hỗ trợ PWA và notification.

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
  -> Trừ nguyên liệu theo FIFO
  -> Tạo COOK_OUT transaction

Hết hạn
  -> Cron job kiểm tra expiry_date
  -> Gửi notification
  -> Cập nhật EXPIRE_WASTE nếu bỏ thực phẩm
```

---

## Mô hình dữ liệu đề xuất

### Nhóm tài khoản và gia đình

#### `users`

- `id`
- `email`
- `password_hash`
- `full_name`
- `system_role`: `USER`, `ADMIN`
- `status`
- `created_at`
- `updated_at`
- `deleted_at`

#### `households`

- `id`
- `name`
- `created_by`
- `created_at`
- `updated_at`
- `deleted_at`

#### `household_members`

- `household_id`
- `user_id`
- `role`: `OWNER`, `MEMBER`
- `joined_at`
- `left_at`

Khuyến nghị đặt khóa chính phức hợp `(household_id, user_id)`.

#### `user_dietary_profiles`

- `id`
- `household_id`
- `user_id`, nullable
- `diet_type`
- `allergies`
- `calorie_target`
- `disliked_ingredients`
- `updated_at`

`household_id` nên bắt buộc để hỗ trợ cấu hình chung của gia đình. `user_id` optional cho cấu hình riêng từng thành viên.

---

### Danh mục chuẩn hóa và công thức

#### `categories`

- `id`
- `name`
- `parent_id`
- `type`: `FOOD`, `STORAGE_ZONE`
- `is_active`
- `created_at`
- `updated_at`

Nên thêm `slug` và `sort_order`. Với phân cấp sâu nhiều cấp, có thể lưu thêm `path` hoặc closure table để truy vấn nhanh.

#### `units`

- `id`
- `code`
- `name`
- `base_unit_id`
- `conversion_factor`

Không nên để `base_unit_id` trỏ trực tiếp đến một quantity scheme tự do. Nên gom đơn vị theo `dimension`:

- `MASS`
- `VOLUME`
- `COUNT`

Ví dụ:

- `kg`: `1000 g`
- `l`: `1000 ml`
- `piece`: không convert sang gram

Các công thức phải quy đổi về đơn vị cơ sở trước khi cộng/trừ tồn kho.

#### `ingredients`

- `id`
- `category_id`
- `default_unit_id`
- `name`
- `default_shelf_life_days`
- `storage_tip`
- `is_verified`
- `image_url`
- `created_by`
- `verified_by`
- `created_at`
- `updated_at`
- `deleted_at`

#### `recipes`

- `id`
- `title`
- `description`
- `instructions`
- `prep_minutes`
- `cook_minutes`
- `servings`
- `is_popular`
- `created_by`
- `approved_by`
- `status`: `DRAFT`, `PENDING_REVIEW`, `APPROVED`, `REJECTED`
- `version`
- `created_at`
- `updated_at`

Không dùng một dòng duy nhất là phiên bản công thức được duyệt nếu công thức có thể chỉnh sửa. Nên lưu lịch sử hoặc tăng `version`/tách bảng approval.

#### `recipe_ingredients`

- `recipe_id`
- `ingredient_id`
- `quantity`
- `unit_id`
- `quantity_base_unit`
- `base_unit_id`
- `is_optional`

Khóa chính nên là `(recipe_id, ingredient_id)` hoặc thêm dòng phụ nếu công thức cho phép hai đơn vị/cách chế biến.

---

### Kho tủ lạnh và truy vết hạn dùng

#### `fridge_items`

- `id`
- `household_id`
- `ingredient_id`, nullable
- `custom_name`
- `storage_location`: `FRIDGE`, `FREEZER`, `PANTRY`
- `quantity`
- `quantity_base_unit`
- `unit_id`
- `base_unit_id`
- `expiry_date`
- `received_at`
- `status`: `AVAILABLE`, `CONSUMED`, `EXPIRED`, `DISCARDED`
- `purchase_unit_price`
- `created_at`
- `updated_at`

`ingredient_id` phải nullable khi người dùng chưa map thực phẩm sang danh mục chuẩn. Tài khoản hoặc Admin có thể map/candidate merge sau.

Một thực phẩm có thể mua nhiều lần. Mỗi lần nhập nên là một lot riêng để hỗ trợ FIFO và expiry tracking.

#### `inventory_transactions`

- `id`
- `household_id`
- `fridge_item_id`
- `ingredient_id`
- `type`: `PURCHASE_IN`, `COOK_OUT`, `EXPIRE_WASTE`, `MANUAL_ADJUST`
- `quantity_delta`
- `quantity_delta_base_unit`
- `unit_id`
- `unit_price`
- `actor_id`
- `reference_type`
- `reference_id`
- `created_at`

Nên là append-only. Không sửa/xóa transaction đã ghi. Số dương là nhập kho, số âm là xuất hoặc điều chỉnh. `reference_id` liên kết meal plan, shopping item hoặc thao tác chỉnh kho.

#### `expiry_notifications`

- `id`
- `household_id`
- `fridge_item_id`
- `notify_date`
- `channel`
- `sent_at`
- `status`: `PENDING`, `SENT`, `FAILED`, `SKIPPED`
- `retry_count`
- `error_message`

Thêm unique constraint `(fridge_item_id, notify_date, channel)` để tránh gửi trùng.

---

### Danh sách mua sắm

#### `shopping_lists`

- `id`
- `household_id`
- `title`
- `period_type`: `DAILY`, `WEEKLY`
- `target_date`
- `status`: `OPEN`, `COMPLETED`, `CANCELLED`
- `created_by`
- `created_at`
- `updated_at`

#### `shopping_list_items`

- `id`
- `shopping_list_id`
- `ingredient_id`, nullable
- `custom_name`
- `category_id`
- `quantity`
- `quantity_base_unit`
- `unit_id`
- `base_unit_id`
- `estimated_price`
- `assigned_to_user_id`
- `is_checked`
- `checked_by_user_id`
- `checked_at`
- `synced_to_fridge`
- `fridge_item_id`

Một dòng mua được tick vẫn có thể tạo nhiều lot kho nếu mua nhiều lần hoặc có hạn dùng khác nhau. `synced_to_fridge` nên chuyển thành trạng thái hoặc reference transaction thay vì boolean đơn lẻ.

---

### Kế hoạch bữa ăn và AI

#### `meal_plans`

- `id`
- `household_id`
- `period_type`: `DAILY`, `WEEKLY`
- `start_date`
- `end_date`
- `status`: `DRAFT`, `CONFIRMED`, `COMPLETED`, `CANCELLED`
- `created_by`
- `created_at`
- `updated_at`

#### `meal_plan_items`

- `id`
- `meal_plan_id`
- `plan_date`
- `meal_slot`: `BREAKFAST`, `LUNCH`, `DINNER`, `SNACK`
- `recipe_id`
- `servings`
- `is_confirmed`
- `cooked_at`

Lưu `recipe_snapshot` khi công thức được xác nhận để kế hoạch không thay đổi khi công thức gốc được sửa.

#### `ai_suggestion_logs`

- `id`
- `household_id`
- `user_id`
- `context_type`: `RECIPE_SUGGEST`, `MEAL_PLAN`, `OCR_RECEIPT`
- `input_snapshot`
- `output_payload`
- `model_name`
- `prompt_version`
- `status`
- `request_metadata`
- `created_at`

AI không được ghi trực tiếp vào entity nghiệp vụ. Response cần validate bằng Zod, map sang ingredient/recipe hiện có và kiểm tra số liệu trước khi lưu hoặc hiển thị.

Nên mã hóa hoặc loại bỏ dữ liệu nhạy cảm trong `input_snapshot`. Log không nên lưu password, token hoặc thông tin cá nhân không cần thiết.

---

## Tinh chỉnh cần thực hiện từ codebase hiện tại

### 1. Tách Role hệ thống khỏi Permission gia đình

Codebase hiện có `Role` cho permission trong hệ thống. Mô hình đề xuất thêm `system_role` và role thành viên gia đình.

Nên phân biệt:

- `system_role`: quyền cấp toàn hệ thống.
- `household_members.role`: quyền OWNER/MEMBER trong gia đình.
- `Role.permissions`: quyền thao tác module trong backend.

Ví dụ:

```text
ADMIN
  -> Kiểm duyệt ingredient/category/recipe

USER
  -> Quản lý gia đình của mình

OWNER
  -> Cấu hình household
  -> Xóa household member

MEMBER
  -> Thêm/xem/cập nhật kho
  -> Lên kế hoạch và mua sắm
```

### 2. Đồng nhất module permission

Permission ở FE đang dùng tên module:

- `item`
- `ingredient`
- `menu`
- `role`
- `store`
- `area`

Permission ở BE đang dùng danh sách khác:

- `user`
- `permission`
- `warehouse`
- `order`
- `sku`
- `material`
- `production`
- `dashboard`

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

Mô hình gợi ý dùng snake_case.

Nên thống nhất một convention cho toàn hệ thống. Nếu tiếp tục theo TypeORM hiện tại:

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

- `actor_id` cho transaction/inventory
- `approved_by`
- `verified_by`
- `household_id`
- indexes theo household và thời gian

Không lưu JSON snapshot quá lớn cho mọi entity.

### 6. Thêm quan hệ household cho dữ liệu gia đình

Các bảng sau bắt buộc phải có `household_id`:

- `fridge_items`
- `inventory_transactions`
- `shopping_lists`
- `shopping_list_items`
- `meal_plans`
- `meal_plan_items`
- `expiry_notifications`
- `ai_suggestion_logs`

Mọi query phải lọc theo household và role thành viên để tránh truy cập chéo dữ liệu.

### 7. Bổ sung security và tenancy

- Row-level authorization ở repository/service.
- Không tin `household_id` lấy từ request body.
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
- Seed data dev/demo bằng seeder.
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

Mọi entity liên quan quantity nên lưu cả quantity theo unit giao dịch và quantity quy đổi về base unit.

Ví dụ:

```text
1 kg gạo
quantity = 1
unit_id = kg
base_unit_id = g
quantity_base_unit = 1000
```

Backend nên validate:

- Unit dimension tương thích.
- Không cộng gram và piece.
- Không cho quantity âm.
- Không trừ nhiều hơn tồn kho.
- Không cho transaction tách lot không hợp lệ.

---

## FIFO và quản lý lô thực phẩm

Khi nấu ăn hoặc điều chỉnh tồn kho, hệ thống nên:

1. Lọc `fridge_items AVAILABLE` của household.
2. Chỉ lấy item có cùng `ingredient_id` hoặc đã được map.
3. Sắp theo `expiry_date ASC`, sau đó `received_at ASC`.
4. Trừ từng lot.
5. Cập nhật status lot khi quantity bằng 0.
6. Tạo inventory transaction cho từng lot.
7. Chạy cả thao tác trong một database transaction.

Ưu tiên FIFO kết hợp hạn sử dụng giúp giảm lãng phí.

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
- `household_members(household_id, user_id)` unique
- `household_members(user_id)`
- `ingredients(category_id)`
- `ingredients(name)`
- `ingredients(is_verified)`
- `recipes(status, is_popular)`
- `recipe_ingredients(recipe_id)`
- `fridge_items(household_id, ingredient_id, status)`
- `fridge_items(household_id, expiry_date)`
- `inventory_transactions(household_id, created_at)`
- `inventory_transactions(fridge_item_id)`
- `shopping_lists(household_id, status, target_date)`
- `shopping_list_items(shopping_list_id, is_checked)`
- `meal_plans(household_id, start_date, end_date)`
- `meal_plan_items(meal_plan_id, plan_date)`
- `expiry_notifications(status, notify_date)`
- `ai_suggestion_logs(household_id, created_at)`

---

## Cài đặt

### Backend

```bash
cd BE
npm install
cp .env.example .env
npm run db:seed
npm run dev
```

Backend mặc định chạy trên port cấu hình trong `.env`, mặc định là `4000`.

Các lệnh chính:

```bash
npm run build
npm run start
npm run test
npm run db:migrate
npm run db:migrate:revert
npm run db:seed
npm run db:sync
npm run db:reset
```

### Frontend

```bash
cd FE
npm install
npm run dev
npm run build
npm run lint
```

Frontend mặc định chạy trên Vite port `3000`.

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
- FIFO inventory.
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
