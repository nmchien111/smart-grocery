# Smart Grocery

Smart Grocery hướng tới quản lý thực phẩm gia đình: tủ lạnh, hạn sử dụng,
danh sách mua sắm, công thức, kế hoạch bữa ăn và gợi ý món ăn. Phân biệt
chức năng hiện có với thiết kế đề xuất trong `../README.md`; không giả định
những module dự kiến đã được triển khai.

## Codebase hiện tại

- `BE/`: Express 4, TypeScript, PostgreSQL, TypeORM, Inversify và Zod.
- `FE/`: React, TypeScript, Vite, Ant Design, Tailwind CSS, Redux Toolkit và
  TanStack Query.
- Backend có các module `auth`, `user`, `permission`, `attribute`, `file` và
  `notification`. API được đăng ký dưới `/v1` trong `BE/src/routes/v1.route.ts`.
- FE có các màn hình và module nghiệp vụ rộng hơn API hiện tại. Kiểm tra route
  và service thực tế trước khi khẳng định một luồng đã hoạt động end-to-end.
- `BE/src/database/models/index.ts` tập hợp entities được đăng ký với TypeORM.
  Khi thêm entity, cập nhật danh sách này và xử lý schema phù hợp.

## Backend

- Làm theo cấu trúc module hiện có trong `BE/src/module/`: route, controller,
  service, repository, validator, select, types và container khi cần.
- Đăng ký module trong `BE/src/config/container.ts` và route trong
  `BE/src/routes/v1.route.ts` khi bổ sung API.
- Dùng `zodValidate` cho body, query và params; đặt quy tắc nghiệp vụ trong
  service. Dùng các kiểu lỗi và middleware xử lý lỗi hiện có.
- Xác thực qua middleware hiện có; kiểm tra quyền ở từng thao tác phù hợp.
  Đối với dữ liệu gia đình mới, xác minh membership và phạm vi household ở
  server; không tin household ID chỉ vì client gửi lên.
- Kiểm tra kỹ các lớp trong `BE/src/shared/base/` trước khi tái sử dụng:
  hành vi xóa, transaction, xử lý file và chọn trường không phải lúc nào cũng
  giống comment hoặc đáp ứng mọi nghiệp vụ.
- Không trả mật khẩu, password hash, token hoặc secret trong API và log.
  Chỉ chọn và trả những trường thực sự cần thiết.
- Với thao tác nhiều bảng, truyền cùng `EntityManager` qua các truy vấn trong
  transaction. Với tồn kho, cân nhắc đồng thời, không cho tồn âm và lưu lịch
  sử biến động phù hợp nghiệp vụ.
- TypeORM hiện bật `synchronize` ngoài production. Thay đổi schema cần xem
  xét migration và dữ liệu hiện có; không chạy lệnh reset, drop hoặc seed
  trên cơ sở dữ liệu chưa được xác nhận an toàn. Seeder hiện tại xóa user
  đã có trước khi tạo dữ liệu mẫu.
- Alias `@/` trỏ đến `BE/src/`; giữ cấu hình tương thích build hiện tại.

## Định hướng nghiệp vụ

- Household, thành viên, nguyên liệu, kho, công thức, danh sách mua sắm và
  kế hoạch bữa ăn là các lĩnh vực dự kiến; xây dựng theo yêu cầu cụ thể.
- Theo thiết kế được thảo luận, đơn vị sẽ tham chiếu `Attribute` để lấy tên,
  còn dữ liệu quy đổi thuộc `Unit`. Kiểm tra loại attribute và quy tắc quy đổi
  khi triển khai; không coi `Attribute` hiện có là một hệ thống đơn vị hoàn chỉnh.
- Với gợi ý AI, kiểm tra đầu ra và dữ liệu liên quan ở backend; không cho mô
  hình tự ghi dữ liệu nghiệp vụ mà không qua xác thực và quy tắc ứng dụng.

## Frontend

- Ưu tiên giao diện responsive/mobile-first cho các luồng gia đình; kiểm tra
  cả mobile và desktop. Mobile layout hiện có chưa được nối vào route chính.
- Theo cấu trúc `FE/src/modules/` và dùng lại component, API client, hooks
  và React Query hiện có khi phù hợp.
- Đồng bộ API, kiểu dữ liệu và permission giữa FE và BE; không giả định các
  endpoint được khai báo trong FE đều đã tồn tại ở backend.

## Kiểm tra

- Chạy lệnh trong đúng thư mục: `npm run build` tại `BE/` hoặc `FE/`;
  `npm test` tại `BE/`; `npm run lint` tại `FE/`.
- Ưu tiên test tập trung cho hành vi mới hoặc đã sửa; nếu không thể chạy,
  nêu rõ lý do. Không chạy lệnh thay đổi hoặc xóa dữ liệu chỉ để kiểm tra.
- Giữ thay đổi tập trung vào yêu cầu, tuân theo code hiện có và cập nhật tài
  liệu trực tiếp liên quan. Không đưa secret hoặc file `.env` vào source control.
