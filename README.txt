SỔ BÁN HÀNG – app web chạy toàn màn hình trên iPhone
=====================================================

Thư mục này là toàn bộ app. Không có danh mục giá bên trong: danh mục được nhập
từ file Quan_Ly_Ban_Hang_v5.xlsx ngay trên iPhone và chỉ lưu trong máy.

ĐƯA LÊN GITHUB PAGES (miễn phí, làm 1 lần)
1. Vào github.com, đăng nhập (chưa có tài khoản thì đăng ký).
2. Bấm "+" góc trên phải → New repository → tên: so-ban-hang → chọn Public → Create repository.
3. Trong trang repo vừa tạo, bấm "uploading an existing file".
4. Kéo TẤT CẢ các file trong thư mục này vào (index.html, app.js, sw.js,
   manifest.webmanifest, 3 file .png). Bấm "Commit changes".
5. Vào Settings → Pages → mục "Build and deployment": Source = Deploy from a branch,
   Branch = main, thư mục = / (root) → Save.
6. Chờ 1–2 phút, trang Pages hiện địa chỉ dạng:
   https://<tên-tài-khoản>.github.io/so-ban-hang/

CÀI LÊN IPHONE
1. Mở địa chỉ trên bằng Safari.
2. Bấm nút Chia sẻ → "Thêm vào Màn hình chính" → Thêm.
3. Mở app từ biểu tượng mới → "Nhập danh mục từ file Excel" → chọn
   Quan_Ly_Ban_Hang_v5.xlsx trong Google Drive.
4. Đang dùng app Sổ Bán Hàng trong Claude: ở app cũ bấm "Đồng bộ & tải file Excel đầy đủ",
   lưu vào Drive; ở app mới vào Xuất & giá → "Chuyển dữ liệu từ app cũ" → chọn file đó.

CẬP NHẬT APP SAU NÀY
- Tải các file mới lên repo (ghi đè file cũ). Mở sw.js, tăng số "sbh-v1" thành "sbh-v2"...
  để iPhone tải bản mới. Dữ liệu trong iPhone không bị ảnh hưởng.

LƯU Ý QUAN TRỌNG
- Dữ liệu nằm trong iPhone. Xóa biểu tượng app hoặc xóa dữ liệu trang web trong Cài đặt
  Safari sẽ mất dữ liệu chưa sao lưu.
- Mỗi tuần bấm "Xuất Excel đầy đủ" và lưu vào Google Drive (chọn Thay thế khi trùng tên).
  Nút trạng thái góc trên sẽ nhắc khi quá 7 ngày chưa sao lưu.
- Lần mở đầu tiên cần có mạng để tải bộ đọc/ghi Excel; sau đó dùng được khi mất mạng.
