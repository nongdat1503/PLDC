# Ôn thi Pháp luật đại cương — Tổng hợp 7 chương

## Cách chạy
1. Giải nén toàn bộ thư mục.
2. Mở file `index.html` bằng trình duyệt Chrome, Edge hoặc Firefox.
3. Bấm **Bắt đầu thi thử**. Không cần cài Node.js, không cần Internet.
4. Nếu triển khai GitHub Pages, đưa toàn bộ nội dung thư mục vào cùng một vị trí (ví dụ thư mục gốc của repository). Chọn nguồn GitHub Pages tương ứng.

## Cấu trúc dữ liệu
| File | Số câu |
| --- | ---: |
| cauhoichuong1.js | 100 |
| cauhoichuong2.js | 125 |
| cauhoichuong3.js | 150 |
| cauhoichuong4.js | 85 |
| cauhoichuong5.js | 125 |
| cauhoichuong6.js | 150 |
| cauhoichuong7.js | 124 |
| **Tổng** | **859** |

Các câu hỏi được trích từ 7 HTML gốc; không thêm, không bỏ câu hỏi. Mỗi mục có mã định danh, chương, câu hỏi, 4 lựa chọn, chỉ số đáp án đúng (0 = A, 1 = B, 2 = C, 3 = D), lời giải và các trường nguồn có sẵn. Chương VII đưa phương án đúng từ trường correct gốc vào vị trí 0, tiếp theo là 3 phương án nhiễu.

## Cơ chế thi
- 50 câu trong 60 phút, điểm 0–10, mỗi câu đúng 0,2 điểm.
- 7 chương x 15% = 105%; vì vậy mỗi lượt rút 7 câu từ 6 chương và 8 câu từ một chương chọn ngẫu nhiên (14%–16% trên đề).
- Rút không lặp mã câu hỏi trong cùng một đề; xáo thứ tự câu hỏi và lựa chọn, giữ thứ tự phương án nếu phát hiện nội dung phụ thuộc vị trí.
- Có đánh dấu, điều hướng đến từng câu, bỏ lựa chọn, xác nhận nộp và tự động nộp khi hết thời gian.
- Chấm điểm, thống kê từng chương, xem câu sai/bỏ trống và câu đã đánh dấu.
- Ngân hàng câu hỏi cho phép lọc chương, tìm kiếm và mở lời giải.
- Lưu bài đang làm và kết quả gần nhất trên trình duyệt bằng localStorage; đồng hồ dùng mốc thời gian kết thúc nên tải lại không đặt lại thời gian. Nếu trình duyệt không hỗ trợ lưu localStorage ở file://, có thể chạy từ máy chủ tĩnh.

## File
- index.html: giao diện
- style.css: bố cục, giao diện responsive
- app.js: toàn bộ logic
- cauhoichuong1.js ... cauhoichuong7.js: ngân hàng câu hỏi độc lập

## Lưu ý
Đây là công cụ tự ôn tập, không phải hệ thống thi trực tuyến bảo mật. Đáp án và dữ liệu nằm trong JavaScript phía người dùng. Lời giải/đáp án được giữ theo tài liệu đã cung cấp, chưa thẩm định tính chính xác hay hiệu lực pháp lý hiện hành.
