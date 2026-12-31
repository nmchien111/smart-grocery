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

## Cài đặt và chạy thử

Các bước dưới đây dành cho máy phát triển với một database **mới, rỗng**. Lệnh
viết cho PowerShell.

### 1. Yêu cầu

| Phần mềm | Ghi chú |
| :------- | :------ |
| Node.js 22 và npm | Đã kiểm tra với Node 22.14, npm 11.4. |
| PostgreSQL | Đã kiểm tra với bản 18. |
| Git | Để lấy mã nguồn. |
| Gemini API key | Tùy chọn, chỉ cần cho các chức năng AI. |

Không cần Redis hay SMTP để chạy thử.

### 2. Lấy mã nguồn và cài thư viện

```powershell
git clone https://github.com/nmchien111/smart-grocery.git
cd smart-grocery
cd BE
npm install
cd ..\FE
npm install
cd ..
```

### 3. Tạo database

Bằng `psql` hoặc pgAdmin:

```sql
CREATE DATABASE smart_grocery;
```

### 4. Cấu hình môi trường

Tạo file `BE\.env` (xem thêm các biến khác trong `BE\.env.example`):

```env
NODE_ENV=development
PORT=4000
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=<mat-khau-postgres>
DB_DATABASE=smart_grocery
JWT_ACCESS_SECRET=<chuoi-ngau-nhien-dai>
JWT_REFRESH_SECRET=<chuoi-ngau-nhien-khac>
FE_DOMAIN=http://localhost:3000
API_DOMAIN=http://localhost:4000

# Tùy chọn: chức năng AI
GEMINI_API_KEY=
GEMINI_MEAL_PLAN_MODEL=gemini-2.5-flash
GEMINI_RECIPE_MODEL=
```

Tạo file `FE\.env` (giữ dấu `/` cuối URL):

```env
VITE_BASE_HOST_URL=http://localhost:4000/
VITE_BASE_FRONTEND_URL=http://localhost:3000/
```

Không commit file `.env` hoặc khóa thật vào repository.

### 5. Khởi động backend và nạp dữ liệu demo

Terminal thứ nhất (giữ chạy). Ở chế độ development, TypeORM tự tạo bảng khi khởi
động, nên database mới **không cần** `npm run db:migrate`:

```powershell
cd BE
npm run dev
```

Đợi log `Server running on port 4000`, rồi mở terminal thứ hai:

```powershell
cd BE
npm run db:seed:demo          # vai trò, tài khoản demo, gia đình demo
npm run db:seed:ingredients   # 8 nguyên liệu và 3 đơn vị mẫu
```

Hai lệnh chỉ bổ sung dữ liệu còn thiếu, không xóa và không đổi mật khẩu tài khoản
đã có. `db:seed:demo` từ chối chạy khi `NODE_ENV=production`, và dừng nếu database
đã có người dùng nhưng không có tài khoản `admin`.

### 6. Khởi động frontend

```powershell
cd FE
npm run dev
```

Mở <http://localhost:3000>. Phải dùng đúng địa chỉ này: backend chỉ cho phép CORS
từ `localhost:3000` và `localhost:3001`, nên `127.0.0.1` hoặc cổng khác sẽ không
đăng nhập được. Kiểm tra backend tại <http://localhost:4000/health>.

### 7. Tài khoản chạy thử

Mật khẩu chung cho tài khoản do `db:seed:demo` tạo: **`SmartGrocery@123`**

| Tên đăng nhập | Vai trò | Dùng để thử |
| :------------ | :------ | :---------- |
| `admin` | Quản trị hệ thống | Người dùng, phân quyền, nguyên liệu, công thức. |
| `demo.owner` | Chủ hộ "Gia đình Demo" | Mời và quản lý thành viên, mua sắm, tủ lạnh, thực đơn, báo cáo. |
| `demo.member` | Thành viên "Gia đình Demo" | Góc nhìn thành viên: cập nhật mua sắm và tủ lạnh, chỉ xem thực đơn. |

`admin` không thuộc gia đình nào nên các màn hình theo gia đình báo lỗi 403; hãy
dùng `demo.owner` hoặc `demo.member` cho những màn hình đó. Đây là mật khẩu công
khai, chỉ dùng cho máy phát triển.

Có thể đăng ký tài khoản mới tại `/register` để thử luồng nhập hồ sơ lần đầu, rồi
tạo gia đình hoặc nhập mã mời của `demo.owner`.

Kịch bản gợi ý:

1. Đăng nhập `admin`, thêm một công thức từ các nguyên liệu mẫu.
2. Đăng nhập `demo.owner`, lập thực đơn tuần với công thức đó.
3. Kiểm tra nguyên liệu còn thiếu và tạo danh sách mua sắm.
4. Đánh dấu đã mua, hoàn thành danh sách để nhập kho.
5. Xem tủ lạnh và trang Báo cáo.

### 8. Build và triển khai

```powershell
cd BE
npm run build
$env:NODE_ENV="production"; npm start

cd ..\FE
npm run build                  # kết quả trong FE\dist
npm run preview -- --port 3000 # xem thử bản build
```

Lưu ý khi triển khai thật:

- Production tắt `synchronize`, và bộ migration hiện **không** đủ để tạo schema
  từ database rỗng. Với database mới, chạy `npm run db:sync` một lần (từ `BE\`)
  để tạo bảng rồi mới chạy production. Database đang có dữ liệu phải được sao
  lưu và đối soát schema trước khi chạy `npm run db:migrate`.
- Không dùng tài khoản demo. Tạo `admin` bằng
  [`db:bootstrap`](#khởi-tạo-admin-và-role), sau đó tạo vai trò chủ hộ và thành
  viên bằng `npm run db:seed:demo -- --roles-only`.
- Phục vụ `FE\dist` bằng web server, trả `index.html` cho mọi route. Biến `VITE_*`
  được gắn vào lúc build.
- Domain của FE phải được thêm vào `BE/src/shared/middleware/cors.middleware.ts`
  (hiện ghi cố định localhost). Cookie đăng nhập dùng `Secure`, `SameSite=None`,
  nên domain thật cần HTTPS.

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

`db:bootstrap`: khi triển khai thật, chạy lệnh này riêng; để chạy thử, dùng
`db:seed:demo` ở phần [Cài đặt và chạy thử](#cài-đặt-và-chạy-thử).

Script `db:bootstrap` chỉ tạo role `USER`, `SYSTEM`, vai trò người chưa có gia
đình và tài khoản `admin` nếu
chưa tồn tại; không xóa hoặc sửa tài khoản/role hiện có. Script dùng transaction,
không tự đồng bộ schema, và dừng nếu có user nhưng thiếu admin hoặc role có type
không đúng. Cần tạo schema tương thích trước, cấu hình rõ kết nối database và
xem lại quyền nếu role `USER` đã tồn tại. `db:seed` cũ tạo role `SYSTEM`/`USER` và
`admin` với mật khẩu mặc định yếu, không nên dùng.

Các lệnh `db:sync`, `db:reset`, `db:drop`, `db:recreate` và migration có thể thay
đổi hoặc xóa dữ liệu; chỉ chạy sau khi xác nhận database an toàn và đã sao lưu.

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

Nếu register báo thiếu cấu hình vai trò, kiểm tra database mà BE đang kết nối:
cần đúng một role chưa bị soft-delete với `type = user` và `code = no_household`.
Tạo hoặc tham gia gia đình còn cần role `code = owner` và `code = member`. Các
script trên tạo được các role còn thiếu; nếu script từ chối, cần đối soát dữ liệu
thay vì reset database.

Development tự đồng bộ schema khi khởi động, có thể thay đổi database hiện có.
Migration `AddHouseholdMembership` chỉ dành cho baseline `CreateHouseholds` cũ
khi chưa có household và chưa có bảng membership; migration dừng nếu cần đối
soát schema hoặc backfill dữ liệu và không tự xóa dữ liệu khi rollback. Trước khi
khởi động hoặc chạy migration, cần sao lưu và kiểm tra schema, lịch sử migration
và dữ liệu; trường hợp đã synchronize hoặc có household cần kế hoạch đối soát,
backfill riêng. `Ingredient`, `Unit`, `FridgeItem`, `InventoryTransaction`,
`ShoppingList`, `ShoppingListItem` và `UserDietaryProfile` hiện đã được đăng ký.
Migration tạo `inventory_transactions` dừng nếu bảng đã tồn
tại; cần đối soát schema và dữ liệu trước khi chạy. Lưu ý `synchronize` ở môi
trường development có thể tự tạo hoặc thay đổi bảng này khi khởi động, kể cả
trước khi chạy migration: kiểm tra và sao lưu database trước khi khởi động.

API Ingredient đã được mở; API quy đổi riêng đi qua Ingredient, không có API
Unit riêng. Các API công thức, kế hoạch bữa ăn, tồn kho, danh sách mua sắm, hồ sơ
ăn uống, báo cáo và AI đã được đăng ký; xem bảng API và `v1.route.ts`. Đăng ký
route chưa phải là xác nhận đã kiểm thử đầy đủ end-to-end.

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
Trang công thức có thể thêm, sửa và xem nguyên liệu sau khi schema được đối soát
và migration đơn vị công thức bên dưới được áp dụng.
Mục Hồ sơ cho phép sửa tên, email và số điện thoại qua `/v1/auth/me`; hồ sơ ăn
uống nằm ngay bên dưới trên cùng trang. API `GET /v1/dietary-profile/me` và
`PUT /v1/dietary-profile/me` chỉ truy cập dữ liệu cá nhân của tài khoản đang
đăng nhập; CRUD chung chỉ dành cho quản trị viên hệ thống.
`GET /v1/dietary-profile/members/:memberId` cho phép xem (không sửa) hồ sơ của
thành viên đang ở cùng gia đình; `memberId` là ID tư cách thành viên. Màn Gia
đình hiển thị hồ sơ này trong chi tiết thành viên. Quyền xem này không thay thế
đồng ý chia sẻ hồ sơ với AI.
Hồ sơ có thêm `heightCm` (30–272) và `weightKg` (1–500), tùy chọn, tối đa một
chữ số thập phân và không gửi cho AI. Môi trường không bật `synchronize` cần
chạy migration `1798356000000-AddDietaryBodyMetrics` trước khi khởi động BE mới.

Tài khoản đăng ký mới (`users.onboardingRequired`) được chuyển tới `/onboarding`
và phải nhập ngày sinh, giới tính, chiều cao, cân nặng, mức độ vận động, dị ứng
(hoặc xác nhận không có) qua `POST /v1/dietary-profile/me/onboarding` trước khi
dùng các màn hình khác. Việc chặn thực hiện ở FE; API nghiệp vụ không bị chặn.
Tài khoản cũ không bị bắt buộc. FE tính BMI (ngưỡng châu Á) và calo ước tính
(Mifflin-St Jeor nhân hệ số vận động, từ 18 tuổi, giới tính nam/nữ) khi hiển thị,
không lưu kết quả. Cần migration `1798357000000-AddOnboardingFields` khi không
bật `synchronize`.
Checkbox xác nhận dị ứng phân biệt thông tin chưa được xác nhận với trường hợp
đã xác nhận không có dị ứng. Dữ liệu dị ứng cũ không tự được xem là đã xác nhận.
Migration `PersonalDietaryProfiles` tạo bảng nếu chưa có hoặc bổ sung cột xác nhận
và chỉ mục duy nhất cho hồ sơ cá nhân trên bảng hiện có. Migration sẽ dừng nếu
schema đã được synchronize theo phiên bản mới hoặc có hồ sơ cá nhân trùng lặp;
không tự xóa dữ liệu. Sao lưu và đối soát schema, dữ liệu và lịch sử migration
trước khi chạy migration hoặc khởi động BE vì development bật `synchronize`.
Route riêng tư chọn mobile layout theo kích thước màn hình; household có trang
mobile riêng, các route không có trang mobile riêng dùng lại trang desktop.
Trong Hồ sơ → Cài đặt, người dùng có thể chọn tiếng Việt hoặc tiếng Anh; lựa chọn
được lưu trên trình duyệt. Menu, Cài đặt và một số màn hình đã hỗ trợ chuyển ngữ;
các nội dung còn lại chưa được dịch đầy đủ.
Trên mobile, Gia đình nằm trong menu Hồ sơ; tab Thực đơn hiển thị kế hoạch theo
ngày hoặc tuần. Các thao tác thêm và sửa món trên giao diện vẫn đang hoàn thiện.

### API hiện có

| Phạm vi              | Route                                                                                  | Trạng thái                                                                                                                      |
| :------------------- | :------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| Xác thực             | `POST /v1/auth/register`, `POST /v1/auth/login`                                        | Public; đăng ký gán role `USER` phía server.                                                                                    |
| Tài khoản hiện tại   | `/v1/auth/me`, `/v1/auth/logout`, `/v1/auth/change-password`, `/v1/auth/notifications` | Cần xác thực; xem router để biết method.                                                                                        |
| Hộ gia đình          | `GET`/`POST /v1/household`, `GET`/`PUT /v1/household/:id`                              | Cần xác thực; phạm vi và quyền theo membership hoặc admin hệ thống.                                                             |
| Hộ hiện tại          | `GET /v1/household/current`                                                            | Trả hộ và vai trò của người đăng nhập, hoặc `data: null` khi chưa tham gia hộ.                                                  |
| Thành viên           | `GET /v1/household/:id/members`                                                        | Thành viên đang tham gia hoặc admin hệ thống được xem tên, vai trò và ngày tham gia; không trả thông tin sức khỏe hoặc liên hệ. |
| Mã mời               | `GET`/`POST`/`DELETE /v1/household/:id/invite-code`                                    | Chỉ OWNER (hoặc quản trị hệ thống) của hộ đang hoạt động; `GET` trả mã còn hạn hoặc `null`; tạo mã mới thay mã cũ.              |
| Tham gia             | `POST /v1/household/join`                                                              | Gửi `{ "inviteCode": "..." }`; user chưa có membership được thêm làm MEMBER.                                                    |
| Yêu cầu rời          | `POST /v1/household/:id/leave-requests`, `GET /v1/household/:id/leave-requests/me`      | MEMBER gửi yêu cầu hoặc xem yêu cầu gần nhất của mình; `data: null` khi chưa có yêu cầu.                                       |
| Duyệt yêu cầu rời    | `GET /v1/household/:id/leave-requests`, `PATCH /v1/household/:id/leave-requests/:requestId` | Chỉ OWNER được xem yêu cầu đang chờ và gửi `{ "decision": "APPROVED" }` hoặc `{ "decision": "REJECTED" }`.              |
| Chuyển chủ hộ        | `POST /v1/household/:id/transfer-ownership`                                            | OWNER gửi `{ "memberId": "..." }` là ID membership của MEMBER nhận quyền.                                                      |
| Hộ gia đình          | `DELETE /v1/household/:id`                                                             | Tạm khóa, trả 503.                                                                                                              |
| Quản trị và tiện ích | `/v1/user`, `/v1/role`, `/v1/attribute`, `/v1/file`, `/v1/code`                        | Cần xác thực; quyền tùy thao tác.                                                                                               |
| Nguyên liệu          | `GET`/`POST /v1/ingredient`, `GET`/`PUT`/`DELETE /v1/ingredient/:id`                   | Cần xác thực và quyền Ingredient; quy đổi riêng gửi trong trường `units`.                                                       |
| Công thức | `GET`/`POST /v1/recipe`, `GET`/`PUT`/`DELETE /v1/recipe/:id` | Cần quyền Recipe theo thao tác; tạo và sửa có thể gửi danh sách `ingredients`. |
| Ảnh món ăn | `POST /v1/recipe/images` | Cần quyền `recipe.create`; `multipart/form-data`, trường `image` (JPG/PNG/WebP, tối đa 5MB). Ảnh được chuyển sang WebP, lưu tại `BE/uploads/recipes`; trả về `imageUrl`. Cần giữ lại thư mục này khi triển khai lại; ảnh đã thay/gỡ chưa được tự xóa. |
| Danh sách mua sắm    | `GET`/`POST /v1/shopping-list`, `GET`/`PUT`/`DELETE /v1/shopping-list/:id`             | Cần quyền ShoppingList và membership đang hoạt động trong hộ sở hữu danh sách.                                                   |
| Món cần mua          | `GET`/`POST /v1/shopping-list/:id/items`, `GET`/`PUT`/`DELETE /v1/shopping-list/:id/items/:itemId` | Cần quyền đọc hoặc cập nhật ShoppingList và membership của hộ.                                                   |
| Hoàn thành và nhập kho | `POST /v1/shopping-list/:id/complete` | Cần `shoppingList.update`, `fridgeItem.create` và membership; xác nhận món chưa mua, phân lô các món đã mua. |
| Đọc kho | `GET /v1/fridge-item`, `GET /v1/fridge-item/:id` | Cần `fridgeItem.read`; chỉ trả các lô gắn với danh sách của household hiện tại. POST/PUT/DELETE tạm trả 503. |
| Thực đơn tuần | `GET /v1/meal-plan?weekStart=YYYY-MM-DD`, `POST /v1/meal-plan/items`, `PUT`/`DELETE /v1/meal-plan/items/:id` | Cần quyền `mealPlan` theo thao tác và membership đang hoạt động; chỉ thao tác thực đơn của hộ hiện tại. |
| Kiểm tra nguyên liệu thực đơn | `POST /v1/meal-plan/requirements`, `POST /v1/meal-plan/requirements/shopping-list` | Kiểm tra nhu cầu và xác nhận tạo danh sách mua sắm theo các món đã chọn. |
| Báo cáo gia đình | `GET /v1/report/overview`, `GET /v1/report/inventory`, `GET /v1/report/spending` | Cần `report.read` và membership đang hoạt động; chỉ tổng hợp dữ liệu của hộ hiện tại. |

`weekStart` phải là thứ Hai. API thêm món nhận `weekStart`, `date`, `recipeId`,
`mealType` (`breakfast`, `lunch`, `dinner`, `snack`), `servings` và `note` tùy
chọn; ngày món phải nằm trong tuần. Thêm món đầu tiên tạo thực đơn tuần nếu chưa
có. Các thao tác này không tự sửa kho hoặc tạo gợi ý AI. Trước khi sử dụng cần sao lưu và đối
soát schema, dữ liệu và lịch sử migration, rồi áp dụng
`1798351000000-CreateWeeklyMealPlans`; migration dừng nếu bảng thực đơn đã tồn
tại. `synchronize` ngoài production có thể tạo/thay đổi schema khi khởi động BE,
nên cần đối soát trước; không tự chạy migration hoặc seed trên dữ liệu chưa kiểm
tra.
Vai trò thành viên cần được quản trị viên cấp quyền `mealPlan` phù hợp và quyền
`recipe.read` để xem, chọn công thức; migration không tự thay đổi quyền hiện có.
Trên FE, chọn ngày và bữa rồi dùng **Thêm món** để chọn công thức, số khẩu phần
và ghi chú. Có thể sửa món đã chọn; thao tác sửa cần quyền `mealPlan.update`.

#### Kiểm tra nguyên liệu và mua sắm theo thực đơn

Nút **Kiểm tra nguyên liệu** cho phép chọn từng món, các món trong ngày hoặc cả
tuần. Cần `mealPlan.read`, `recipe.read`, `fridgeItem.read`, `shoppingList.read`
và membership đang hoạt động. Chỉ thực đơn của gia đình hiện tại được sử dụng.
Nguyên liệu tùy chọn bị bỏ qua mặc định; chọn thêm rồi kiểm tra lại để tính.

Backend tính theo khẩu phần, quy đổi theo đơn vị cơ sở của từng nguyên liệu và
phân bổ các lô theo ngày, thứ tự sáng/trưa/tối/phụ. Không dùng cùng lượng tồn
hai lần trong các món được chọn. Lô hết hạn trước ngày nấu bị loại theo ngày UTC;
lô không có hạn được tính nhưng có cảnh báo. Với món quá khứ, kết quả dùng tồn
hiện tại, không phản ánh tồn lịch sử. Chưa tính các món không được chọn, không
đặt trước và không trừ kho. Thiếu dữ liệu hoặc quy đổi được báo chưa xác định.

Các món cùng nguyên liệu trong danh sách mua sắm chưa hoàn tất được hiển thị
riêng, kể cả món đã đánh dấu mua; không tự trừ vào số lượng đề xuất. Người dùng
có thể sửa lượng mua, nhập 0 để bỏ món và xác nhận tạo danh sách mới. Lượng mặc
định làm tròn lên hai chữ số thập phân theo đơn vị cơ sở; giá ban đầu bằng 0.
Tạo danh sách cần thêm `shoppingList.create` và `shoppingList.update`. Server
tính lại trước khi ghi và yêu cầu kiểm tra lại nếu kết quả đã thay đổi; kết quả
vẫn chỉ là ước tính, không khóa hoặc đặt trước tồn kho. Request ID giữ nguyên khi
thử lại cùng thao tác để tránh tạo trùng. Giới hạn 100 món, 2.000 lô kho và
1.000 món trong các danh sách mua liên quan; vượt giới hạn sẽ báo lỗi.

#### Nguyên liệu công thức

Khi tạo công thức, `ingredients` phải có ít nhất một mục với `ingredientId`,
`unitId`, `quantity`, `note` và `isOptional` tùy chọn. `isOptional` mặc định là
`false`; có thể đánh dấu nguyên liệu tùy chọn khi tạo hoặc sửa công thức. Đối soát
schema và dữ liệu, sau đó áp dụng migration `1798355000000-AddRecipeIngredientOptional`
trước khi triển khai; các nguyên liệu cũ mặc định là bắt buộc. `unitId` là ID `Attribute` loại đơn vị:
đơn vị cơ sở hoặc đơn vị có quy đổi đang hoạt động của nguyên liệu. Số lượng phải
dương và có tối đa hai chữ số thập phân. Khi sửa, bỏ `ingredients` để giữ danh
sách hiện tại hoặc gửi danh sách đầy đủ để cập nhật; danh sách rỗng bị từ chối.
Mục đã có gửi `id`, mục không còn trong danh sách được xóa mềm. Bản ghi cũ có
`unitId` rỗng vẫn được giữ nguyên và cần chọn lại đơn vị trước khi lưu từ FE.
Việc tạo/sửa công thức và nguyên liệu được thực hiện trong cùng transaction.

#### Tạo nháp công thức bằng Gemini

Trang công thức cho phép quản trị viên có quyền `recipe.create`,
`ingredient.read` và `ai.read` yêu cầu tối đa 10 bản nháp mỗi lần qua
`POST /v1/recipe/ai-drafts`. Mỗi lần cần xác nhận gửi yêu cầu tới Gemini;
gửi đi gồm số lượng, yêu cầu tự nhập, cùng tên và đơn vị của nguyên liệu trong
bảng `ingredients` (tối đa 300, ưu tiên nguyên liệu người dùng chọn rồi đến nguyên
liệu đã xác minh); không gửi hồ sơ ăn uống hay dữ liệu tủ lạnh. Có thể chọn tối đa
30 nguyên liệu muốn dùng, và Gemini được yêu cầu chỉ dùng nguyên liệu trong danh
mục. Không nhập thông tin cá nhân hoặc nhạy cảm vào yêu cầu.
Backend kiểm tra kết quả và chỉ tự đối chiếu nguyên liệu, đơn vị khi tên khớp
duy nhất trong danh mục; các mục chưa khớp cần được chọn thủ công. Gemini không
tự ghi công thức. Người dùng phải kiểm tra nội dung, dị ứng và an toàn thực phẩm.

Bản nháp chỉ tồn tại trên màn hình và mất khi đóng hoặc tải lại. Có thể chỉnh sửa,
chọn và lưu từng công thức vào danh mục chung; mỗi công thức được lưu riêng nên
lỗi kiểm tra của một món không chặn các món khác. Nếu kết quả lưu không xác định
(chẳng hạn lỗi mạng), lô sẽ dừng và món đó không tự được lưu lại; hãy kiểm tra
danh sách theo mã công thức trước khi thử lại. Cấu hình `GEMINI_API_KEY` và
`GEMINI_MEAL_PLAN_MODEL` như phần bên dưới; có thể đặt `GEMINI_RECIPE_MODEL`
để chọn riêng model tạo công thức.

Migration `1798353000000-RecipeIngredientAttributeUnit` đổi khóa ngoại
`recipe_ingredients.unitId` từ `units` sang `attributes` và chuyển dữ liệu thông
qua `units.unitId`. Migration yêu cầu các bảng và khóa ngoại cũ đã tồn tại, dừng
nếu không thể đối chiếu; giá trị null không tự chuyển thành đơn vị cơ sở. Rollback
cũng dừng nếu không thể xác định duy nhất Unit cũ, ví dụ đơn vị cơ sở mới không
có Unit tương ứng. Cần sao lưu, đối soát schema, dữ liệu và lịch sử migration
trước khi chạy hoặc khởi động BE vì `synchronize` ngoài production có thể tự
thay đổi schema trước khi chuyển dữ liệu. Không tự chạy migration hoặc seed.

#### Báo cáo gia đình

Trang Báo cáo gia đình trên FE sử dụng API này, cần quyền `report.read` và
membership đang hoạt động. Có thể chọn tuần này, tháng này, tháng trước hoặc khoảng
ngày tùy chọn và làm mới dữ liệu. Tab Tổng quan hiển thị giao dịch, chi tiết tiêu
thụ theo nguyên liệu và kế hoạch; tab Tồn kho hiển thị ảnh chụp hiện tại và số lượt
biến động trong khoảng ngày; tab Giá trị hiển thị giá trị
nhập kho, tiêu thụ và lãng phí đã ghi nhận.
Báo cáo được mở từ mục "Báo cáo" trên cả mobile và desktop.

`GET /v1/report/overview`, `GET /v1/report/inventory` và `GET /v1/report/spending` nhận cả `fromDate` và
`toDate` theo ngày lịch, bao gồm hai đầu khoảng; bỏ cả hai để xem 30 ngày gần
nhất, gồm hôm nay. Không nhận household từ client. Các trường trong `data`:

- `overview.period`: khoảng ngày và múi giờ; `daily` chỉ có số giao dịch theo
  những ngày phát sinh giao dịch nhập, tiêu thụ hoặc lãng phí.
- `inventory.fridge`: số **lô còn hàng** hiện tại (số lượng > 0), tách theo trạng thái
  `AVAILABLE`, `EXPIRED` và trạng thái khác. Số lô quá hạn dựa trên ngày hết
  hạn và có thể trùng với các nhóm trạng thái; số lô sắp hết hạn chỉ tính lô
  `AVAILABLE`, từ hôm nay đến hết ngày thứ ba tới. Cũng trả số lô không có hạn.
  Đây là ảnh chụp hiện tại, không chịu ảnh hưởng của khoảng ngày report.
- `inventory.period` và `inventory.movements`: kỳ đã chọn và số giao dịch nhập,
  tiêu thụ, lãng phí, điều chỉnh trong kỳ, kèm số giao dịch theo từng ngày có
  biến động. Đây là số lượt giao dịch, không phải số lượng hay tồn kho quá khứ.
  `inventory.consumptionQuantities` tổng hợp lượng xuất nấu ăn theo từng nguyên liệu
  và đơn vị cơ sở, dùng tỷ lệ quy đổi hiện tại; không gồm lãng phí. Các mục không
  thể quy đổi được trả riêng trong `inventory.unconvertedConsumptionQuantities`
  theo đơn vị gốc, nên tổng quy đổi của nguyên liệu đó có thể chưa đầy đủ. Vì dùng
  tỷ lệ hiện tại, số liệu lịch sử có thể thay đổi khi tỷ lệ được sửa.
- `overview.consumption` và `overview.waste`: số giao dịch và lượng theo nguyên
  liệu/đơn vị gốc; `waste.reasons` phân loại lý do. Riêng
  `consumption.convertedQuantities` và `consumption.unconvertedQuantities` trả
  lượng tiêu thụ quy đổi và chưa quy đổi theo cùng cách như API tồn kho; FE hiển
  thị các trường này trong tab Tổng quan.
- `overview.purchase`: số giao dịch `purchase_in` và `recordedValue` là tổng giá được
  ghi tại thời điểm nhập kho, **không phải xác nhận đã thanh toán**. Các trường
  `missingValueEvents` và `zeroValueEvents` cho biết số giao dịch thiếu giá hoặc
  có giá bằng 0; giá bằng 0 có thể là giá thực hoặc dữ liệu chưa nhập, không
  phân biệt được. Tổng chỉ bao gồm giá trị đã ghi nhận. Giá trị tiền và số
  lượng trả về dưới dạng chuỗi thập phân.
- `overview.categories`: số giao dịch nhập, tiêu thụ và lãng phí theo danh mục hiện tại
  của nguyên liệu; nguyên liệu chưa có danh mục nằm trong nhóm chưa phân loại.
  Thay đổi danh mục nguyên liệu có thể làm thay đổi thống kê lịch sử.
- `overview.mealPlan`: số món (`plannedItems`) và số bữa khác nhau (`plannedMeals`) đã
  lên lịch trong khoảng ngày, không khẳng định đã nấu hoặc tiêu thụ.
- `spending`: giá trị tuyệt đối đã ghi nhận cho nhập, tiêu thụ, lãng phí, theo
  tổng và danh mục hiện tại. `previousPeriod` là kỳ trước cùng độ dài;
  `purchaseGrowthPercent` là chuỗi thập phân hoặc `null` nếu kỳ trước bằng 0,
  không có kỳ trước hợp lệ, hoặc một trong hai kỳ có giá thiếu/bằng 0.

Các mốc `createdAt` và `expiryDate` trong database hiện là `timestamp` không có
múi giờ. Báo cáo dùng ngày lưu trong cột theo quy ước giờ Việt Nam hiện tại;
nếu dữ liệu cũ được ghi bằng múi giờ khác, cần đối soát trước khi dùng số liệu.
Không có migration mới cho report.
Kiểu dữ liệu trả về được định nghĩa tại
[`report.interface.ts`](./BE/src/module/report/report.interface.ts); response API bọc
kết quả trong trường `data`.

#### Gợi ý thực đơn với Gemini

AI chỉ chọn công thức hiện có, không tự lưu thực đơn. `POST /v1/meal-plan/ai-suggest`
cần `ai.read`, `mealPlan.read` và membership đang hoạt động; nếu bật ngữ cảnh
tủ lạnh còn cần `fridgeItem.read`. Nội dung ví dụ:

```json
{
  "weekStart": "2026-12-28",
  "geminiConsent": true,
  "slots": [{ "date": "2026-12-28", "mealType": "lunch", "servings": 2 }],
  "includeOwnDietaryProfile": true,
  "consentedMemberIds": [],
  "includeFridgeContext": false
}
```

`slots` có tối đa 28 bữa, không trùng ngày/buổi và phải thuộc tuần. Mỗi thành
viên tự bật hoặc thu hồi quyền dùng hồ sơ với Gemini trong trang hồ sơ, hoặc qua
`GET`/`PUT /v1/dietary-profile/me/gemini-consent`; PUT nhận `{ "consent": true }`
hoặc `false`, mặc định `false`. Đây là consent riêng, không kế thừa consent AI nội
bộ. `GET /v1/dietary-profile/gemini-consented-members` trả ID membership và tên
thành viên khác trong cùng hộ đã đồng ý. Server kiểm tra membership và consent
trước và sau khi gọi Gemini. Mỗi lần gợi ý, người yêu cầu phải xác nhận gửi
Gemini (`geminiConsent: true`). Consent bị thu hồi không thể thu hồi dữ liệu
đã gửi. Kiểm tra chính sách dữ liệu và điều khoản của Google trước khi sử dụng.

Gemini nhận ngày, bữa, khẩu phần, tên và ID công thức đã lọc, ID món đã lên lịch
và số dòng nguyên liệu khớp/tổng số dòng theo từng bữa nếu chọn đối chiếu kho.
Không gửi hồ sơ ăn uống thô, danh sách dị ứng hay tên nguyên liệu. Tuy vậy tên
công thức do người dùng đặt có thể chứa thông tin riêng tư; danh sách đã lọc và
chỉ số suy ra có thể tiết lộ thông tin ăn uống hoặc kho. Không nhập dữ liệu nhạy
cảm vào tên công thức. Mỗi lần chỉ xét tối đa 100 công thức đầu tiên theo tên,
1.000 món đã lên lịch thuộc các công thức đó; quá 2.000 lô kho liên quan sẽ báo
lỗi thay vì tính trên dữ liệu bị cắt bớt.

Sau khi xem gợi ý, `POST /v1/meal-plan/ai-confirm` cần `mealPlan.create`, nhận
`weekStart`, `includeOwnDietaryProfile`, `consentedMemberIds` và `items`. Mỗi
item gồm `date`, `mealType`, `recipeId`, `servings`, `note` tùy chọn và bắt buộc
`allergyAcknowledged: true`. Server kiểm tra lại consent, công thức và ràng buộc,
rồi lưu tất cả trong một transaction; món cùng công thức/ngày/buổi đã có sẽ bị
từ chối. Xác nhận không bị ràng buộc bằng token với một bản gợi ý: client phải
gửi lại lựa chọn hồ sơ và các món mà người dùng đã duyệt.

Không có kiểm chứng đầy đủ về dị ứng, dinh dưỡng hay chế độ ăn; kết quả luôn
được đánh dấu `unverified`. Nguyên liệu tùy chọn không được tính mặc định trong
đối chiếu kho của gợi ý AI. So khớp tên nguyên liệu chỉ loại được một số trường
hợp rõ ràng, không phát hiện được tên khác, thành phần ẩn hoặc nhiễm chéo.
Người dùng phải tự kiểm tra trước khi ăn. Chế độ ăn và dinh dưỡng không được tự
động xác minh. Khi chọn đối chiếu kho, backend tính lượng cần theo khẩu phần và
quy đổi của từng nguyên liệu; phân bổ các lô theo ngày và thứ tự sáng, trưa, tối,
phụ, không dùng cùng lượng tồn hai lần giữa các gợi ý. Lô hết hạn trước ngày
ăn bị loại theo ngày UTC; lô không có hạn được tính là khả dụng và cảnh báo khi
dùng. Thiếu dữ liệu hoặc quy đổi được đánh dấu chưa xác định. Kết quả chỉ là
ước tính tại thời điểm đọc, không đặt trước tồn và chưa trừ các món đã lên lịch
khác; cần kiểm tra lại trước khi nấu. Việc lưu thực đơn không tạo danh sách mua
sắm hoặc thay đổi tồn kho.

Cấu hình `GEMINI_API_KEY` và `GEMINI_MEAL_PLAN_MODEL` trong môi trường BE, ví dụ:

```env
GEMINI_API_KEY=<key-cua-ban>
GEMINI_MEAL_PLAN_MODEL=gemini-2.5-flash
```

Chọn model Gemini có hỗ trợ structured JSON và khả dụng cho tài khoản của bạn;
tên trên chỉ là ví dụ. Không đưa key vào source control hoặc frontend. Client chỉ
gọi endpoint Google cố định, không
theo redirect và yêu cầu JSON có schema; backend vẫn kiểm tra cấu trúc, các bữa
và ID công thức. Thiếu cấu hình, hết thời gian hoặc phản hồi không hợp lệ đều
báo lỗi, không tự chuyển sang nhà cung cấp/model khác. Route cũ
`POST /v1/ai/suggest-recipes` vẫn đang mở và đọc dữ liệu tủ lạnh không giới hạn
theo hộ; cần khóa hoặc sửa trước khi triển khai.

Trước khi khởi động BE hoặc áp dụng migration
`1798352000000-AddDietaryAiConsent` và `1798354000000-AddGeminiDietaryConsent`,
cần sao lưu và đối soát schema, dữ liệu,
lịch sử migration; `synchronize` ngoài production có thể tự thay đổi schema.
Các migration consent không tự xóa trạng thái consent khi rollback. Không khởi
động lại backend dev trước khi đã đối soát schema và dữ liệu.

`GET /v1/fridge-item` hỗ trợ lọc tùy chọn `location=FRIDGE`, `FREEZER` hoặc
`PANTRY` trước khi phân trang; bỏ `location` để xem tất cả vị trí. Household được
xác định từ membership của người đăng nhập, không dựa vào query client gửi.

Danh sách mua sắm có ngày đi mua dự kiến `shoppingDate` (`YYYY-MM-DD`), do người
dùng chọn khi tạo hoặc sửa; `GET /v1/shopping-list` hỗ trợ `fromDate` và `toDate`
bao gồm cả hai ngày. Hai màn hình mặc định lọc hôm nay; mua sắm có thêm nút
ngày mai, lịch sử có thêm nút hôm qua, và cả hai có nút tuần này (thứ Hai đến
Chủ nhật). Người dùng cũng có thể chọn hoặc xóa khoảng ngày.
Migration `1798350000000-AddShoppingDate` điền ngày tạo cho danh sách cũ chưa
có ngày đi mua. Sao lưu và đối soát schema, dữ liệu, lịch sử migration trước khi
chạy; lệnh migration có thể chạy thêm các migration đang chờ. Khi development
dùng `synchronize`, cần đối soát trước khi khởi động BE; chưa tự chạy migration.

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
hoặc bị thu hồi. Response tạo và xem mã có `inviteCode` và `inviteExpiresAt`; không
chia sẻ mã qua log hoặc API household thông thường. Endpoint tham gia giới hạn
10 yêu cầu mỗi tài khoản trong 15 phút, tính cả yêu cầu sai định dạng. Bộ đếm
hiện lưu trong bộ nhớ của từng tiến trình và mất khi khởi động lại; triển khai
nhiều tiến trình cần rate limiter dùng kho lưu trữ chung.

### Entity và enum hiện có

TypeORM hiện đăng ký `User`, `Role`, `Attribute`, `File`, `Notification`,
`UserNotification`, `Household`, `HouseholdMember`, `HouseholdLeaveRequest`,
`Ingredient`, `Unit`, `FridgeItem`, `InventoryTransaction`, `ShoppingList`,
`ShoppingListItem`, `Recipe`, `RecipeIngredient`, `UserDietaryProfile`,
`MealPlan` và `MealPlanItem`.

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
Kho hỗ trợ đọc theo household, nhập qua thao tác hoàn thành danh sách, chuyển
vị trí, tiêu thụ và ghi nhận lãng phí; tạo/xóa trực tiếp tạm trả 503.
Danh sách kho chỉ hiển thị các lô còn số lượng dương, kể cả lô đã hết hạn;
lô hết tồn được ẩn trước khi phân trang, không bị xóa và vẫn có thể truy cập
qua API chi tiết theo ID.
`POST /v1/fridge-item/:id/waste` nhận `quantity` dương, tối đa hai chữ số thập
phân, `reason` là `expired`, `spoiled`, `spilled` hoặc `other`, và `note` tùy
chọn. Có thể bỏ một phần hoặc toàn bộ lô dù chưa hết hạn; khi bỏ hết, lô chuyển
sang `DISCARDED`. Thao tác cập nhật kho và ghi `WASTE` trong cùng transaction,
theo đơn vị lô. FE có thao tác ghi nhận lãng phí tại thẻ và chi tiết lô. Hoàn thành danh sách mua
sắm ghi `PURCHASE_IN` cho từng lô (giá trị bằng giá phân bổ của lô, đơn giá
thực phẩm làm tròn sáu chữ số thập phân); thao tác dùng ghi `COOK_OUT`. Giá trị
tiêu thụ và lãng phí được tính từ giá và số lượng nhập gốc của lô: hiệu giữa
giá trị tồn sau và trước, mỗi giá trị làm tròn hai chữ số thập phân. Không dùng
đơn giá đã làm tròn để tính giá trị; lô thiếu giao dịch nhập hoặc thiếu giá
nhập gốc có giá trị xuất `null`, còn giá nhập 0 được ghi nhận là 0. Nếu dữ liệu
nhập gốc mâu thuẫn, thao tác dừng để đối soát. Phản hồi ghi lãng phí trả
`unitCost` và `valueDelta` dạng chuỗi thập phân hoặc `null`. Các biến động trước
khi triển khai chưa được backfill nên sổ chưa đầy đủ.
API lịch sử chỉ đọc theo household của thành viên hiện tại, hỗ trợ phân trang và
`fromDate`, `toDate` tùy chọn dạng `YYYY-MM-DD`: từ đầu `fromDate` (bao gồm)
đến đầu `toDate` (không bao gồm), theo giờ Việt Nam. FE chọn khoảng ngày bao gồm
cả hai ngày và chuyển ngày cuối thành đầu ngày kế tiếp khi gửi API. Điều này
giả định `inventory_transactions.createdAt` (`timestamp` không múi giờ) lưu
giờ Việt Nam; cần đảm bảo múi giờ của session PostgreSQL khi ghi và đối soát
dữ liệu cũ trước khi áp dụng nếu thực tế khác với giả định này.
Thao tác tạo, sửa và xóa trực tiếp bị khóa. FE có trang lịch sử mở từ tủ lạnh.
Trang hiển thị bảng trên desktop, thẻ trên mobile và chi tiết từng biến động;
chưa hỗ trợ tìm kiếm hoặc lọc theo lô, loại.
Nhập kho và tiêu thụ phụ thuộc bảng `inventory_transactions`; đối soát schema
trước khi triển khai, bao gồm `unitCost` có kiểu `numeric(21,6)`.

Tạo danh sách gửi `name`, `householdId` và `description` tùy chọn. Tạo item gửi
`ingredientId`, `unitId`, `quantity` dương; `totalPrice` và `isPurchased` là tùy
chọn. Cập nhật item dùng cùng các trường tùy chọn. Trạng thái danh sách không tự
đồng bộ với `isPurchased`. Khi hoàn thành thủ công, gửi `confirmUnpurchased` và
`items`: mỗi phần tử có `itemId` cùng `batches` (`quantity`, `price`, `location`
và `expiryDate` bắt buộc, dạng `YYYY-MM-DD`). Mỗi lô (ví dụ một khay thịt) có
số lượng và giá riêng. Tổng số lượng các lô phải đủ hoặc dư so với món đã mua,
kho ghi theo số thực nhập; tổng giá các lô phải bằng đúng `totalPrice` của món.
Tất cả món đã mua phải được gửi. Các lô và
trạng thái được lưu trong cùng transaction; danh sách hoàn thành chỉ đọc và
không thể nhập lại. Chưa kiểm thử tích hợp trên PostgreSQL.

Giá chưa nhập và giá miễn phí đều đang lưu là 0 đồng. Trước khi hoàn thành, FE
liệt kê các món đã mua có giá 0 để người dùng sửa giá hoặc xác nhận là miễn phí.
API nhận `confirmedZeroPriceItemIds` tùy chọn: nếu có món đã mua giá 0, mảng này
phải chứa đúng ID các món đó. Backend kiểm tra lại trong transaction và trả lỗi
nếu danh sách thay đổi. Món chưa mua không cần xác nhận giá.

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
