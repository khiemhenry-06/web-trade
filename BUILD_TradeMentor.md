# BUILD PROMPT: TradeMentor (web học trade trực quan), bản hoàn chỉnh

> ⚠️ **ĐÂY LÀ YÊU CẦU VIẾT CODE.** Hãy tạo một **web app chạy được** với đầy đủ source code.
> **KHÔNG** xuất PDF, **KHÔNG** viết tài liệu thiết kế, **KHÔNG** hỏi lại. Bắt đầu code ngay.
> Nếu output bị giới hạn độ dài, hãy code tuần tự theo các PHASE ở mục 14 và tiếp tục cho đến khi xong. Không được bỏ dở.

---

## 1. MÔ TẢ NGẮN

TradeMentor là web app dạy trade vàng (XAU/USD), forex và crypto. Nến chạy **real-time** hoặc **replay quá khứ**. Người dùng **chọn 1 hoặc nhiều phương pháp trade**. Hệ thống **tự vẽ** hỗ trợ/kháng cự, order block, FVG, trendline, Fibo, mô hình giá… lên chart, rồi **giải thích bằng tiếng Việt** (có chuyển sang English) **tại sao** có vùng đó và **tại sao** vào lệnh ở điểm đó. Người mới nhìn chart là hiểu. Người có kinh nghiệm tự vẽ được và đối chiếu với hệ thống.

---

## 2. TECH STACK (BẮT BUỘC)

- **Next.js 14+ (App Router) + TypeScript (strict)**
- **TailwindCSS** + **shadcn/ui** + **lucide-react** (icon) + **framer-motion** (animation)
- **lightweight-charts v4+** (TradingView). Dùng series primitives / custom plugin để vẽ vùng chữ nhật, nhãn, hộp lệnh.
- **Zustand** (state, persist vào localStorage)
- **Web Worker** chạy engine phân tích (không làm lag UI)
- **next-intl** hoặc i18n tự viết (vi/en)
- **Recharts** cho biểu đồ thống kê
- **Vitest** cho unit test engine
- Không cần backend riêng. Dùng Next.js Route Handlers (`/app/api/...`) làm proxy giữ API key.
- Lưu dữ liệu người dùng bằng localStorage / IndexedDB (dexie). Không cần đăng nhập ở bản này.

---

## 3. NGUỒN DỮ LIỆU

Xây một interface `DataProvider` chung:
```ts
interface Candle { time: number; open: number; high: number; low: number; close: number; volume: number }
interface DataProvider {
  id: string
  symbols: string[]
  getHistory(symbol: string, tf: Timeframe, from: number, to: number): Promise<Candle[]>
  subscribe(symbol: string, tf: Timeframe, onCandle: (c: Candle, isClosed: boolean) => void): () => void
}
```
Các provider cần code:
1. **SampleProvider (mặc định, offline):** sinh dữ liệu XAU/USD thực tế bằng thuật toán random-walk có xu hướng, sideway và biến động theo phiên (giá quanh 2000–2700, ATR M15 khoảng 3–6 USD), seed cố định, đủ khoảng 20,000 nến M1, gộp lên các khung khác. Đồng thời hỗ trợ **import file CSV** (định dạng Dukascopy/MT5) để người dùng nạp dữ liệu thật.
2. **BinanceProvider:** REST `https://api.binance.com/api/v3/klines` + WebSocket `wss://stream.binance.com:9443/ws/<symbol>@kline_<tf>`. Symbol: BTCUSDT, ETHUSDT, **PAXGUSDT** (bám giá vàng). Không cần key.
3. **OandaProvider:** dùng env `OANDA_API_KEY`, `OANDA_ACCOUNT_ID`, endpoint practice `https://api-fxpractice.oanda.com` + stream `https://stream-fxpractice.oanda.com`. Symbol XAU_USD, EUR_USD, GBP_USD, USD_JPY. Gọi qua route handler `/api/oanda/*` và SSE để stream xuống client. Nếu không có key: ẩn provider này và hiện hướng dẫn lấy key.
4. **TwelveDataProvider (tùy chọn):** env `TWELVEDATA_API_KEY`, gọi lại định kỳ (polling) nếu không có WebSocket.

File `.env.example` liệt kê đủ các biến trên. App **phải chạy được ngay khi không có key nào**, dùng Sample + Binance.

Timeframe: `M1, M5, M15, M30, H1, H4, D1`.

---

## 4. HAI CHẾ ĐỘ CHART

### 4.1 LIVE
- Nến cập nhật theo tick. Engine phân tích chạy lại khi **nến đóng**.
- Âm thanh + toast + Notification API khi có tín hiệu hoặc giá vào vùng quan sát.

### 4.2 REPLAY / BACKTEST
- Chọn symbol, timeframe, ngày bắt đầu (date picker) hoặc nút 🎲 **Ngẫu nhiên**.
- Thanh điều khiển: ⏮ lùi 1 nến | ▶️/⏸ | ⏭ tới 1 nến | tốc độ x1 x2 x5 x10 x50 | ⏩ "Tới tín hiệu tiếp theo" | thanh timeline kéo được, có chấm đánh dấu tín hiệu.
- Phím tắt: Space = play/pause, → = tới 1 nến, ← = lùi 1 nến.
- **Chống look-ahead:** engine chỉ nhận `candles.slice(0, currentIndex + 1)`. Phải có unit test chứng minh.
- Hai kiểu đánh:
  - **Auto:** hệ thống tự vào lệnh và giải thích.
  - **Manual:** người dùng bấm BUY/SELL, kéo SL/TP trên chart. Hệ thống chấm điểm và so sánh với lệnh của hệ thống.
- **Backtest nhanh:** chạy toàn bộ khoảng dữ liệu trong Worker, trả về báo cáo (mục 10).

---

## 5. ENGINE PHÂN TÍCH

### 5.1 Interface chung cho mọi phương pháp
```ts
interface MethodModule {
  id: string
  name: { vi: string; en: string }
  group: MethodGroup
  level: 'basic' | 'intermediate' | 'advanced'
  params: ParamSchema[]            // để render form cài đặt tự động
  analyze(candles: Candle[], ctx: AnalysisContext): MethodResult
}
interface MethodResult {
  drawings: Drawing[]              // zone, line, label, marker, box, polyline, fib
  observations: Observation[]      // vùng quan sát: giá gần vùng quan trọng
  signals: Signal[]                // { side, strength 0-1, reasons: Reason[], suggestedSL, suggestedTP[] }
  events: ExplainEvent[]           // sự kiện để sinh giải thích (BOS, chạm vùng, phá vùng…)
}
```
`AnalysisContext` chứa: symbol, timeframe, dữ liệu khung lớn (cho MTF), ATR, phiên giao dịch hiện tại.

### 5.2 Module cần code ĐẦY ĐỦ logic

**Nhóm A, Cấu trúc & S/R (cơ bản)**
1. `swing`: fractal swing high/low (tham số left/right). Đây là nền tảng cho các module khác.
2. `marketStructure`: HH/HL/LH/LL, xác định xu hướng tăng / giảm / sideway.
3. `supportResistance`: gom swing thành vùng (độ rộng = k·ATR). Chấm độ mạnh theo số lần chạm, độ mạnh phản ứng, độ mới và khung thời gian. Phát hiện breakout + đổi vai (role reversal). Thêm mức số tròn (round number).
4. `trendline`: nối ≥ 3 swing, kênh song song, phá vỡ + retest.
5. `pivotPoints`: Classic, Fibonacci, Camarilla, Woodie.

**Nhóm B, Price Action**

6. `candlePatterns`: Pin Bar, Hammer, Shooting Star, Engulfing, Harami, Inside Bar, Outside Bar, Doji, Morning/Evening Star, Three White Soldiers, Three Black Crows, Tweezer, Marubozu, Kicker. **Chỉ tạo signal khi nằm ở vùng quan trọng.** Nếu mô hình nằm ngoài vùng thì tạo event "không đáng tin" kèm giải thích.
7. `chartPatterns`: Hai đỉnh/hai đáy, Vai-Đầu-Vai (thuận/ngược), tam giác (tăng/giảm/cân), cờ, cờ đuôi nheo, nêm, chữ nhật, Quasimodo. Vẽ neckline + mục tiêu giá.

**Nhóm C, SMC / ICT**

8. `smcStructure`: BOS, CHoCH (internal + swing).
9. `orderBlock`: bullish/bearish OB, Breaker Block. Trạng thái: chưa chạm / đã chạm / đã bị phá.
10. `fvg`: Fair Value Gap, trạng thái đã lấp hay chưa, lấp bao nhiêu %.
11. `liquidity`: equal highs/lows, liquidity sweep, inducement.
12. `premiumDiscount` + `ote` (62–79%).
13. `killZones`: tô nền Asian / London / NY, Asian range, London breakout, Power of 3 (AMD).

**Nhóm D, Supply & Demand**

14. `supplyDemand`: RBR, DBD, RBD, DBR. Đánh giá lực thoát khỏi vùng, số nến base, vùng còn tươi hay đã test.

**Nhóm E, Fibonacci & hình học**

15. `fibonacci`: tự kéo từ swing gần nhất, retracement 0.236/0.382/0.5/0.618/0.786, extension 1.272/1.618. Đánh dấu khi trùng vùng S/R.
16. `harmonic`: Gartley, Bat, Butterfly, Crab, Shark, Cypher, ABCD (kiểm tra tỷ lệ XABCD có dung sai). Vẽ đường XABCD + vùng PRZ.

**Nhóm F, Indicator** (vẽ ở pane phụ nếu là oscillator)

17. `movingAverages`: SMA/EMA/HMA (20/50/200), Golden/Death Cross.
18. `rsi`: quá mua/quá bán + **phân kỳ thường/ẩn**.
19. `macd`: giao cắt, histogram, phân kỳ.
20. `bollinger`: squeeze, breakout, mean reversion.
21. `stochastic`, `atr`, `adx`, `cci`, `williamsR`, `stochRsi`.
22. `ichimoku`: Tenkan, Kijun, Kumo, Chikou, tín hiệu TK cross / breakout mây.
23. `supertrend`, `parabolicSar`, `keltner`, `donchian` (Turtle).
24. `vwap` + Anchored VWAP, `volumeProfile` (POC/VAH/VAL theo khoảng hiển thị), `obv`.

**Nhóm G, Wyckoff, sóng & chiến lược** (logic heuristic, ghi rõ "thử nghiệm")

25. `wyckoff`: phát hiện vùng tích lũy/phân phối, Spring, Upthrust, SOS.
26. `elliott`: đánh số sóng 1-5, A-B-C dựa trên zigzag + quy tắc Elliott cơ bản.
27. `strategies`: Breakout-Retest, Opening Range Breakout, Mean Reversion, Range Trading, Trend Pullback.

> Module nào phức tạp vẫn phải có logic chạy được, không để stub rỗng. Module thử nghiệm gắn badge "Beta".

### 5.3 Confluence Engine
- Nhận kết quả từ các module đang bật.
- Hai chế độ: **AND** (đủ N điều kiện) và **Score** (trọng số, tổng ≥ ngưỡng).
- Lọc theo xu hướng khung lớn (MTF filter, tùy chọn).
- Xuất `TradeSetup`: `{ side, entry, sl, tp1, tp2, tp3, rr, confidence, checklist: {label, passed, explain}[], invalidation }`.
- SL mặc định: sau vùng hoặc swing + 0.5·ATR đệm. TP: vùng đối diện kế tiếp, hoặc R:R cố định 1:2 / 1:3 (cấu hình được).

### 5.4 Preset chiến lược (chọn nhanh)
1. Người mới: S/R + Price Action
2. SMC cơ bản: CHoCH + OB + FVG
3. ICT Silver Bullet (kill zone + FVG + liquidity sweep)
4. Trend Following: EMA 50/200 + Pullback Fibo 0.618
5. Breakout + Retest
6. Reversal: Phân kỳ RSI + Hai đỉnh/đáy
7. Supply & Demand thuần
8. Ichimoku Trend
9. Harmonic + RSI

### 5.5 Strategy Builder
UI kéo thả (hoặc dạng form nhiều dòng) để ghép điều kiện, ví dụ `[Xu hướng H4 = tăng] AND [Giá trong vùng hỗ trợ] AND [RSI < 35] → BUY`. Chọn cách đặt SL/TP. Lưu, import/export JSON, backtest được.

---

## 6. HỆ THỐNG GIẢI THÍCH (QUAN TRỌNG NHẤT)

### 6.1 Explanation Engine
- Mỗi `ExplainEvent` có `type` + `data`. Map qua **template i18n** (vi/en) để sinh câu.
- Ba mức chi tiết theo cấp độ người dùng: `newbie` (đời thường, giải thích thuật ngữ), `learner`, `pro` (ngắn gọn).
- Viết sẵn template cho **mọi loại event** của mọi module ở trên (tối thiểu 80 template mỗi ngôn ngữ).

Ví dụ template (vi, newbie):
```
zone.approach.resistance:
"👀 Giá đang tiến về vùng KHÁNG CỰ {low}–{high}. Vùng này đã chặn giá {touches} lần trước đây, nghĩa là ở đây có nhiều người bán. Kịch bản 1: nến từ chối → có thể SELL. Kịch bản 2: nến đóng cửa mạnh trên {high} → chờ retest để BUY. Hiện tại: CHỜ, chưa vào vội."
```

### 6.2 Bốn kiểu hiển thị (người dùng chọn 1 hoặc nhiều trong Settings)
1. **Timeline bình luận** ở panel phải: mỗi sự kiện kèm giờ, icon, màu. Click vào thì chart nhảy tới nến đó.
2. **Popup Trade Card** tại điểm vào lệnh.
3. **Bong bóng chú thích** ngay trên chart, gắn với vùng/nến.
4. **Linh vật trợ lý AI** (avatar góc dưới phải, dạng chat): nói lại các sự kiện và trả lời câu hỏi. Nếu có env `GEMINI_API_KEY` thì gọi `/api/ai` (gửi context: nến gần nhất, vùng, tín hiệu) để trả lời tự do như "Tại sao không sell ở đây?". Không có key thì trả lời bằng template + FAQ.

### 6.3 Trade Card (chart tự dừng khi có tín hiệu, có toggle tắt)
Gồm: hướng lệnh, Entry/SL/TP1-3, R:R, độ tin cậy (thanh %), **"Vì sao vào lệnh ở đây"** (danh sách đánh số ①②③ khớp với số vẽ trên chart), **"Vì sao SL ở đó"**, **"Vì sao TP ở đó"**, **"Kịch bản sai khi…"**, **"Mẹo cho người mới"**. Nút: Theo lệnh này (vào lệnh giả lập) / Bỏ qua / Hỏi AI.

### 6.4 Theo dõi lệnh
Bình luận khi chạm TP1 (gợi ý dời SL về hòa vốn), khi giá test lại entry, khi chạm SL. Khi đóng lệnh hiện tổng kết + **bài học** (ví dụ: "Thua vì ngược xu hướng H4").

### 6.5 Tooltip & Từ điển
- Hover vào mọi đối tượng trên chart thì hiện tooltip: tên, định nghĩa ngắn, vì sao nó xuất hiện ở đây.
- Từ điển thuật ngữ (≥ 60 thuật ngữ vi/en). Thuật ngữ trong panel được gạch chân, click thì mở định nghĩa.

---

## 7. CÔNG CỤ VẼ CHO NGƯỜI DÙNG
- Toolbar dọc bên trái chart: con trỏ, đường ngang, vùng chữ nhật, trendline, kênh song song, Fibonacci, hộp Long/Short, text, mũi tên, xóa. Có magnet bám OHLC.
- Lưu bản vẽ theo symbol + timeframe (IndexedDB).
- **Chế độ "Chấm bản vẽ":** người dùng vẽ S/R rồi bấm "Chấm điểm". Hệ thống so sánh với vùng của engine (overlap IoU), báo vùng đúng ✅ / bỏ sót ⚠️ / thừa ❌, kèm giải thích và điểm số.
- Nút **"Ẩn/hiện toàn bộ phân tích"** để tự luyện mắt.

---

## 8. CẤP ĐỘ NGƯỜI DÙNG

| | Người mới | Đang học | Pro |
|---|---|---|---|
| Auto-draw | Bật hết | Bật | Tắt mặc định |
| Giải thích | Rất chi tiết | Vừa | Ngắn |
| Tooltip thuật ngữ | Luôn hiện | Khi hover | Tắt |
| Tự dừng tại tín hiệu | Có | Tùy chọn | Không |

---

## 9. HỌC TẬP & GAMIFICATION
- **Trang Học:** mỗi nhóm phương pháp có bài học (markdown/MDX): lý thuyết, ví dụ (nút "Xem trên chart" mở replay tại đoạn minh họa), bài tập. Viết sẵn nội dung tiếng Việt cho ít nhất 15 bài: Nến Nhật, Xu hướng, S/R, Price Action, Quản lý vốn, Fibonacci, EMA, RSI & phân kỳ, MACD, Mô hình giá, Supply & Demand, SMC cơ bản, Order Block & FVG, Liquidity, Kill Zone.
- **Quiz trên chart:** replay dừng lại và hỏi "Xu hướng là gì?", "Click vào điểm bạn sẽ vào lệnh", "Đặt SL ở đâu?". Sau đó chạy tiếp để chấm điểm và giải thích.
- **Gamification:** XP, cấp độ, ≥ 15 huy hiệu, streak ngày học, hiệu ứng confetti khi đạt thành tích.
- **Onboarding:** tour hướng dẫn từng bước cho lần đầu vào app (highlight từng khu vực).

---

## 10. QUẢN LÝ VỐN, THỐNG KÊ, NHẬT KÝ
- **Tài khoản demo:** vốn mặc định 10,000 USD, reset được.
- **Máy tính lot size:** vốn, % rủi ro, khoảng SL (pip) → lot (XAU: 1 lot = 100 oz). Cảnh báo khi rủi ro > 2%.
- **Nhắc nhở tâm lý:** thua 3 lệnh liên tiếp thì hiện gợi ý nghỉ.
- **Báo cáo backtest:** số lệnh, winrate, profit factor, avg R, expectancy, max drawdown, chuỗi thắng/thua dài nhất, equity curve, phân tích theo phương pháp / phiên / ngày trong tuần. So sánh nhiều chiến lược trên cùng biểu đồ.
- **Nhật ký:** tự lưu mỗi lệnh (ảnh chụp chart qua `chart.takeScreenshot()`, lý do, kết quả), ghi chú cảm xúc, tag, lọc, xuất CSV.

---

## 11. GIAO DIỆN

### 11.1 Phong cách (đã chốt)
- **Lai 4 phong cách, phân vùng rõ ràng:**
  - Chart và vùng làm việc: chuyên nghiệp, tối giản kiểu TradingView.
  - Panel, card, modal: **glassmorphism** (`backdrop-blur`, nền bán trong suốt), viền gradient neon mảnh.
  - Trang Học / Quiz / Huy hiệu: thân thiện kiểu Duolingo (bo tròn lớn, màu tươi, minh họa).
  - Timeline bình luận + Trade Card: chất **terminal/cyberpunk** (font mono cho giá, glow nhẹ).
- **Dark mode mặc định**, có toggle light mode.
- **Bảng màu:**
  - Nền `#0B0E14`, surface `#121722`, border `#1F2633`
  - Accent gradient `#7C5CFF → #00D4FF`
  - Gold `#F5C542` (XAU, huy hiệu)
  - Buy/Lời `#16C784`, Sell/Lỗ `#EA3943`
  - Vùng hỗ trợ/demand: xanh lá 15% opacity; kháng cự/supply: đỏ 15%; OB: xanh dương/cam; FVG: tím nhạt; Liquidity: vàng nét đứt; Fibo: xám-vàng.
- Font: **Inter** (UI), **JetBrains Mono** (số giá).
- Animation: vùng fade-in khi xuất hiện; **pulse** khi giá chạm; Trade Card slide-in; confetti khi thắng.
- Âm thanh: tín hiệu, chạm vùng, TP, SL (có nút mute).

### 11.2 Bố cục màn hình Trade (3 cột, 2 panel bên thu gọn được)
```
┌────────────────────────────────────────────────────────────────┐
│ Logo │ Symbol ▼ │ TF ▼ │ [LIVE|REPLAY] │ Cấp độ ▼ │ VI/EN │ ☀/🌙 │
├───────────┬───────────────────────────────────┬────────────────┤
│ PHƯƠNG    │ ✏ │                               │ 🧠 GIẢI THÍCH  │
│ PHÁP      │ ⟋ │        CHART NẾN              │ (timeline)     │
│ 🔍 search │ ▭ │  vùng / nhãn / ①②③ / hộp lệnh │                │
│ Preset ▼  │ φ │                               │ 📋 Trade Card  │
│ ▸ Nhóm A  │   ├───────────────────────────────┤ ✅ Checklist   │
│ ▸ Nhóm B… │   │ Pane indicator (RSI/MACD)     │                │
│ Builder + │   ├───────────────────────────────┤                │
│           │   │ ⏮ ▶ ⏭ x1 x5 x10 ━━●━━━━ 🎲    │           🤖   │
├───────────┴───┴───────────────────────────────┴────────────────┤
│ Tab: Lệnh mở │ Lịch sử │ Thống kê │ Nhật ký │ Lot calculator    │
└────────────────────────────────────────────────────────────────┘
```
- Panel trái: danh sách phương pháp theo nhóm (accordion), có ô tìm kiếm, checkbox, ⓘ (mô tả + link bài học), ⚙ (tham số render tự động từ `params`), badge độ khó 🟢🟡🔴, badge Beta.
- Panel phải: tab Timeline / Trade Card / Checklist.

### 11.3 Các trang (routes)
- `/` Landing: hero, chart demo tự chạy replay có giải thích, danh sách tính năng, CTA "Bắt đầu học".
- `/trade` Màn hình chính.
- `/backtest` Backtest nhanh + báo cáo + so sánh chiến lược.
- `/learn` và `/learn/[slug]` Bài học + quiz.
- `/journal` Nhật ký.
- `/builder` Strategy Builder.
- `/glossary` Từ điển.
- `/settings` Cấp độ, ngôn ngữ, kiểu giải thích, âm thanh, provider/API, màu.
- `/achievements` Huy hiệu, XP.

### 11.4 Responsive
Desktop trước. Mobile: panel trái/phải thành drawer / bottom sheet, chart full width.

---

## 12. CẤU TRÚC THƯ MỤC
```
/src
  /app            (routes ở mục 11.3 + /api/oanda, /api/twelvedata, /api/ai)
  /components
    /chart        (ChartContainer, primitives: ZonePrimitive, LabelPrimitive, PositionBox, FibPrimitive…)
    /panels       (MethodPanel, ExplainPanel, TradeCard, Checklist, ReplayControls)
    /drawing      (DrawingToolbar, tools/*)
    /learn, /journal, /backtest, /builder, /mascot, /ui
  /engine
    /core         (types, swing, atr, utils, mtf)
    /methods      (mỗi module một file như mục 5.2)
    /confluence
    /explain      (templates.vi.ts, templates.en.ts, explainer.ts)
    /backtest     (simulator, stats)
    worker.ts
  /data           (providers/*, sampleGenerator, csvImport)
  /store          (zustand stores)
  /i18n           (vi.json, en.json)
  /content        (bài học MDX, glossary)
  /lib
/tests            (vitest: no-lookahead, swing, S/R, patterns, confluence, stats)
```

---

## 13. YÊU CẦU CHẤT LƯỢNG
- `npm install && npm run dev` chạy được ngay, **không cần API key**.
- TypeScript không lỗi, ESLint sạch.
- Chart mượt với ≥ 5,000 nến. Engine chạy trong Worker.
- Không có hàm stub rỗng / TODO. Mọi nút trên UI đều hoạt động.
- Unit test pass, có test chống look-ahead.
- Footer + landing có disclaimer: *"Chỉ phục vụ giáo dục và mô phỏng. Không phải lời khuyên đầu tư."*
- README.md: cài đặt, cấu hình `.env`, cách lấy key OANDA demo / Twelve Data / Gemini, cách import CSV Dukascopy.

---

## 14. THỨ TỰ THỰC HIỆN (code liên tục hết các phase)
1. **PHASE 1:** setup project, theme, layout 3 cột, SampleProvider, chart + Replay controls.
2. **PHASE 2:** engine core + nhóm A + B, Confluence, Explanation Engine, Trade Card, timeline, tooltip.
3. **PHASE 3:** BinanceProvider (live), OandaProvider, TwelveData, thông báo/âm thanh.
4. **PHASE 4:** nhóm C, D, E, F (SMC, S&D, Fibo, Harmonic, toàn bộ indicator).
5. **PHASE 5:** trade giả lập (auto/manual), lot calculator, backtest nhanh + báo cáo, journal.
6. **PHASE 6:** công cụ vẽ + chấm bản vẽ, Strategy Builder, preset.
7. **PHASE 7:** nhóm G, linh vật AI, trang Học + quiz, gamification, onboarding, glossary.
8. **PHASE 8:** landing page, i18n đủ vi/en, light mode, responsive mobile, README, tests.

Sau mỗi phase, in ra danh sách file đã tạo rồi **tiếp tục phase kế tiếp** cho đến PHASE 8.

**BẮT ĐẦU CODE NGAY TỪ PHASE 1.**
