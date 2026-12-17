# TradeMentor

Học đọc biểu đồ qua từng nến. Bản mặc định dùng XAU/USD mô phỏng, chạy trên trình duyệt với Next.js App Router, TypeScript, Lightweight Charts và Web Worker.

**Chỉ phục vụ giáo dục và mô phỏng. Không phải lời khuyên đầu tư.** Ứng dụng không gửi lệnh đến sàn.

## Chạy tại máy

Dùng Node.js 22 hoặc 24 và npm. Mở terminal trong thư mục chứa `package.json` rồi chạy hai lệnh sau.

```sh
npm install
npm run dev
```

Mở [trang chủ](http://localhost:3000/) hoặc vào thẳng [màn hình phân tích](http://localhost:3000/trade). Nếu cổng 3000 đang được dùng, mở địa chỉ in ra bởi Next.js. Trên PowerShell nếu chính sách chặn `npm.ps1`, thay `npm` bằng `npm.cmd`. Không cần tài khoản hay khóa API cho dữ liệu mẫu.

| Mục đích | Lệnh |
|---|---|
| Kiểm tra kiểu dữ liệu | `npm run typecheck` |
| Kiểm tra ESLint | `npm run lint` |
| Chạy bộ kiểm thử Vitest | `npm test` |
| Kiểm thử giao diện với Chrome đã cài trên máy | `npm run test:e2e` |
| Kiểm tra bộ đọc CSV và nguồn giá | `npm test -- tests/providers.test.ts` |
| Chạy bản tối ưu | Dừng máy chủ dev, chạy `npm run build` rồi `npm start` |

## Buổi học đầu tiên

1. Vào [Học](http://localhost:3000/learn) để xem lý thuyết và ví dụ, hoặc chọn **Replay** trên trang phân tích. Bắt đầu bằng XAU/USD khung M15.
2. Nhấn phím cách để phát hoặc tạm dừng. Dùng ← và → để lùi hoặc tiến một nến. Dùng nút tìm tín hiệu để dừng ở cơ hội tiếp theo. Thử ẩn lớp phân tích trước khi tự đánh dấu vùng giá.
3. Kiểm tra lý do trên thẻ, tìm dấu hiệu khiến kịch bản mất hiệu lực rồi mới phát tiếp. Điểm hợp lưu thể hiện mức khớp quy tắc, không phải xác suất thắng.
4. Tạo điều kiện riêng ở [Strategy Builder](http://localhost:3000/builder), so sánh ở [Backtest](http://localhost:3000/backtest) và xem các lệnh mô phỏng tại [Nhật ký](http://localhost:3000/journal). Có thể đổi ngôn ngữ, mức giải thích, âm thanh và nguồn tại [Cài đặt](http://localhost:3000/settings).

Dữ liệu người dùng được lưu trên trình duyệt theo địa chỉ trang (localStorage và IndexedDB). Đổi cổng, dùng trình duyệt khác hoặc xóa dữ liệu trang có thể làm mất quyền truy cập vào phiên trước. Hãy xuất tệp chiến lược và nhật ký quan trọng trước khi xóa.

## Phiên luyện tập và cách tính kết quả

- Replay lưu vị trí, lệnh đang mở và lịch sử theo nguồn giá, mã và khung nến. Khi chọn một ngày ngoài khoảng dữ liệu trực tuyến đã tải, ứng dụng mở phiên riêng cho khoảng mới. Bài tập, ví dụ và Live mẫu chạy trong phiên tạm.
- Khi tua ngược qua điểm vào, lệnh còn mở chuyển sang mục **Đã tua qua** trong Nhật ký. Nếu quay về giữa một lệnh đã đóng, ứng dụng tạo một lệnh mô phỏng riêng để giữ nguyên kết quả và ghi chú cũ.
- Auto xác nhận tín hiệu sau khi nến đóng và mô phỏng khớp ở giá mở nến kế tiếp. Thủ công dùng giá đang hiển thị. Backtest xử lý lệnh theo OHLC. Nếu không xác định được thứ tự chạm SL và TP trong một nến, hệ thống tính SL trước.
- Backtest có ô **Spread** và **Trượt giá mỗi lần khớp**, tính theo đơn vị giá của mã (ví dụ XAU/USD `0.3` là 0,30 USD mỗi ounce). Mỗi lệnh trả spread một lần, cộng trượt giá khi vào lệnh và ở mỗi lần thoát. Mỗi phần chốt bị trừ `(spread + 2 × trượt giá) ÷ khoảng cách SL ban đầu` nhân tỷ lệ phần đó, nên SL thành lỗ hơn 1R và lệnh về hòa vốn thành lỗ nhẹ. Mặc định cả hai bằng 0 nên kết quả giống bản cũ. Phí hoa hồng và phí qua đêm chưa được tính. Replay và lệnh thủ công chưa trừ chi phí.
- Các phương pháp gắn nhãn **Beta** dùng quy tắc nhận dạng thử nghiệm. Có thể kiểm tra lại từng vùng bằng công cụ vẽ và nút chấm điểm trước khi bật lớp phân tích.

## Nguồn dữ liệu

Các khung hỗ trợ là M1, M5, M15, M30, H1, H4 và D1. Mã nguồn trong [src/data](src/data) quy đổi thời điểm mở nến sang giây UTC. Live chỉ xác nhận phân tích sau khi nến đóng.

- **Sample** dùng chuỗi ngẫu nhiên có seed cố định, đổi chế độ xu hướng và dao động theo giờ. Mọi khung đều gộp từ cùng dòng nến phút mô phỏng. Bộ nhớ giữ các khoảng khác nhau, trong đó M1 có 24.000 nến, M15 có 12.000 nến và D1 có 495 nến. Mẫu kết thúc ngày 27/11/2026 UTC, bỏ cuối tuần. Live mẫu chạy nhanh, mỗi nến có 8 cập nhật trong 6 giây. Đây là giá tổng hợp. Sau khi cài các gói, chạy ứng dụng cục bộ với nguồn này không cần kết nối dịch vụ giá.
- **Binance** dùng [REST klines](https://developers.binance.com/docs/binance-spot-api-docs/rest-api/market-data-endpoints) và [WebSocket](https://developers.binance.com/docs/binance-spot-api-docs/web-socket-streams) công khai cho BTCUSDT, ETHUSDT và PAXGUSDT. PAXGUSDT và XAU/USD là hai thị trường khác nhau. Cần mạng cho phép HTTPS và WebSocket đến Binance.
- **OANDA Practice** dùng dữ liệu trung điểm bid/ask từ [API v20 practice](https://developer.oanda.com/rest-live-v20/development-guide/) cho XAU_USD, EUR_USD, GBP_USD và USD_JPY. Next.js chuyển [luồng giá](https://developer.oanda.com/rest-live-v20/pricing-ep/) sang Server-Sent Events tại `/api/oanda/stream`. Khối lượng trong nến đang cập nhật phản ánh số lần nhận giá, có thể khác lịch sử được nhà cung cấp tổng hợp.
- **Twelve Data** dùng [time_series](https://support.twelvedata.com/en/articles/5214728-getting-historical-data) qua `/api/twelvedata` cho XAU/USD, EUR/USD, GBP/USD và USD/JPY. Chế độ Live truy vấn mỗi 15 giây, sau lỗi chờ 60 giây. Nếu nguồn không có khối lượng, giá trị lưu là 0. Chỉ báo dựa trên khối lượng khi đó có thể không hữu ích.

Dữ liệu trực tuyến phụ thuộc vào vùng, gói sử dụng, giờ giao dịch và chất lượng mạng. Hãy kiểm tra quyền truy cập và điều kiện phân phối trước khi dùng dữ liệu ngoài. Khi mạng bị ngắt lâu, tải lại lịch sử để đối chiếu các mốc đã bỏ lỡ.

## Nhập CSV Dukascopy hoặc MT5

1. Xuất **nến OHLC** cho một mã và một khung thời gian. Chọn UTC nếu có thể. Tệp tick bid/ask cần tổng hợp thành nến trước khi nhập.
2. Vào [Cài đặt](http://localhost:3000/settings), chọn tệp CSV và khai báo mã cùng múi giờ gốc nếu tệp dùng giờ địa phương. Mốc có hậu tố `Z` hoặc độ lệch rõ ràng và cột `Gmt time` dùng ngay múi giờ trong dữ liệu. Nếu tệp dùng giờ mùa hè thay đổi theo ngày, nên xuất lại ở UTC.
3. Kiểm tra giá, thời gian đầu/cuối và khung được nhận diện rồi mở Replay. Nên dùng vài trăm nến trở lên để có đủ dữ liệu cho các đường trung bình dài.

Dukascopy có thể xuất dữ liệu như sau.

```csv
Gmt time,Open,High,Low,Close,Volume
04.03.2025 10:00:00.000,2415.20,2419.30,2413.10,2418.60,500
04.03.2025 10:15:00.000,2418.60,2420.70,2416.00,2417.90,520
```

MT5 nhận cột `<DATE>`, `<TIME>`, `<OPEN>`, `<HIGH>`, `<LOW>`, `<CLOSE>`, `<TICKVOL>`, `<VOL>`, `<SPREAD>` phân tách bằng tab. Bộ nhập cũng hỗ trợ dấu phẩy và dấu chấm phẩy. Ưu tiên tệp UTF-8. Mỗi dòng sai thời điểm, trùng thời điểm hoặc vi phạm quan hệ OHLC sẽ báo số dòng. Các khoảng thiếu được giữ nguyên.

## Cấu hình tùy chọn

Tạo `.env.local` cùng cấp `package.json` từ [.env.example](.env.example), chỉ điền dịch vụ muốn dùng rồi khởi động lại Next.js. Có thể dùng `.env` cùng tên biến. Không thêm tiền tố `NEXT_PUBLIC_` và không đưa tệp chứa khóa vào kho mã.

```dotenv
OANDA_API_KEY=
OANDA_ACCOUNT_ID=
TWELVEDATA_API_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

- **OANDA**. Tạo tài khoản demo hỗ trợ v20. Trong hồ sơ OANDA, mở My Account → My Services → Manage API Access, tạo [personal access token](https://developer.oanda.com/rest-live-v20/authentication/) và điền vào `OANDA_API_KEY`. Điền số tài khoản practice tương ứng vào `OANDA_ACCOUNT_ID`. Nếu chưa biết mã, [GET /v3/accounts](https://developer.oanda.com/rest-live-v20/account-ep/) trên máy chủ practice trả về danh sách tài khoản mà token được phép truy cập. Cần cả hai biến để hiện nguồn này.
- **Twelve Data**. Đăng ký, vào bảng điều khiển theo [hướng dẫn chính thức](https://twelvedata.com/docs/introduction/libraries) rồi sao chép khóa vào `TWELVEDATA_API_KEY`. Kiểm tra hạn mức và quyền truy cập từng mã trước khi bật Live.
- **Gemini**. Mở [Google AI Studio](https://aistudio.google.com/apikey), tạo hoặc chọn dự án và tạo khóa theo [hướng dẫn](https://ai.google.dev/gemini-api/docs/api-key). Điền `GEMINI_API_KEY`. Có thể đổi `GEMINI_MODEL` sang tên [mô hình được hỗ trợ](https://ai.google.dev/gemini-api/docs/models). Khi dùng trợ lý có khóa, câu hỏi và ngữ cảnh biểu đồ đi qua `/api/ai` đến Google. Tránh nhập dữ liệu cá nhân. Không có khóa, trợ lý dùng nội dung trả lời cục bộ.

`/api/providers` chỉ trả cờ có cấu hình. Cờ này không kiểm tra hiệu lực khóa. Máy chủ cục bộ không yêu cầu đăng nhập. Nếu triển khai công khai, bảo vệ các route sử dụng khóa bằng xác thực và giới hạn lưu lượng để kiểm soát chi phí. Các bài kiểm thử API dùng phản hồi giả lập, không cần gửi khóa hoặc tiêu tốn quota.

