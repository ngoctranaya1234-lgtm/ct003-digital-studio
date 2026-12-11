# CT003 Studio — Năng lực số ứng dụng

Website học mở bằng tiếng Việt: https://ngoctranaya1234-lgtm.github.io/ct003-digital-studio/

8 chủ đề, 72 phần kiến thức, 160 câu hỏi có giải thích; luyện theo chủ đề, thi thử 30 câu / 30 phút, ôn câu sai, ghi chú cá nhân và 3 xưởng thực hành nhỏ.

Nội dung tự biên soạn để tham khảo, chưa đối chiếu đề cương CT003 của một trường cụ thể. Không phải tài liệu hoặc ngân hàng đề chính thức.

## Chạy và triển khai

Mã website nằm trong `docs/`. Phục vụ thư mục này qua một HTTP server. GitHub Pages dùng nhánh `main`, thư mục `/docs`. Không cần máy chủ riêng để học mở.

Supabase SDK đã bundle vào `docs/vendor/supabase.js`. Để build lại: `npm ci` rồi `npm run build`. Chạy kiểm tra bằng `npm test`.

## Supabase

Đã tích hợp Auth, Postgres lưu tiến độ, Realtime thông báo bản mới và Storage riêng cho sản phẩm thực hành. `supabase/schema.sql` là schema cài mới, có RLS theo chủ sở hữu; publication/policies cần chạy một lần.

`docs/config.js` chỉ chứa URL và publishable key dành cho trình duyệt. Không đưa service-role key, SMTP secret hay database password vào website.

**Trạng thái email:** chưa cấu hình SMTP; đăng nhập công cộng chưa sẵn sàng. Học lý thuyết, thực hành, trắc nghiệm, thi thử và lưu tiến độ khách trên trình duyệt hoạt động không cần tài khoản. Tài khoản hiện chỉ dùng trong phạm vi thử nghiệm email mà Supabase cho phép. Không tuyên bố đã kiểm thử đăng nhập email và upload xuyên suốt với người dùng thật.

Dữ liệu khách và từng tài khoản được giữ riêng. Khi có xung đột, người học chủ động chọn tải bản đám mây hoặc gửi bản thiết bị. Tệp riêng tối đa 5 MB, liên kết tải hết hạn sau 60 giây.

## Kiểm chứng

Kiểm tra ngân hàng câu hỏi, xáo đáp án, chấm điểm và khôi phục phiên lỗi bằng `checks.mjs`. Kiểm thử race đồng bộ riêng được thực hiện trong quy trình phát triển. Không lưu thông tin người học hoặc thông tin đăng nhập vào repository.
