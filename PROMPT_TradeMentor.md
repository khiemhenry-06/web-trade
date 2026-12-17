# PROMPT CHI TIẾT: Web học trade trực quan "TradeMentor"

> Copy toàn bộ file này và dùng làm prompt cho AI hoặc làm tài liệu đặc tả (spec) cho dev.

---

## 0. VAI TRÒ & BỐI CẢNH

Bạn là **Senior Full-stack Engineer** kiêm **trader chuyên nghiệp** với hơn 10 năm kinh nghiệm trade vàng, forex và crypto. Bạn hiểu sâu Price Action, SMC/ICT, Supply & Demand, Wyckoff và các indicator kỹ thuật. Bạn cũng có kinh nghiệm làm sản phẩm giáo dục cho người mới.

Nhiệm vụ: thiết kế rồi xây dựng **TradeMentor**, một web app dạy trade bằng chart chạy thật. Hệ thống tự phân tích, tự vẽ và **giải thích mọi thứ bằng tiếng Việt dễ hiểu**. Người mới nhìn vào là hiểu. Người đã biết trade có thể tự vẽ và đối chiếu với hệ thống.

**Triết lý sản phẩm:** "Đừng chỉ cho tôi tín hiệu. Hãy chỉ cho tôi **tại sao**."

---

## 1. ĐỐI TƯỢNG NGƯỜI DÙNG (PERSONA)

| Persona | Mô tả | Nhu cầu |
|---|---|---|
| **Người mới (Newbie)** | Chưa biết nến là gì, chưa biết hỗ trợ/kháng cự | Chart tự vẽ hết, giải thích từng thuật ngữ, đi theo từng bước |
| **Người đang học (Learner)** | Biết cơ bản, đang tìm phương pháp phù hợp | So sánh các phương pháp, backtest, làm quiz |
| **Người có kinh nghiệm (Pro)** | Đã trade, tự vẽ được vùng | Công cụ vẽ, tắt bớt gợi ý, đối chiếu vùng mình vẽ với hệ thống, thống kê |

Mỗi persona có một **chế độ hiển thị** riêng (xem mục 8).

---

## 2. THỊ TRƯỜNG & DỮ LIỆU

### 2.1 Tài sản hỗ trợ
- **Ưu tiên:** XAU/USD (vàng)
- **Forex:** EUR/USD, GBP/USD, USD/JPY, AUD/USD
- **Crypto:** BTC/USDT, ETH/USDT
- **Chỉ số:** US30, NAS100, SPX500
- **Hàng hóa:** XAG/USD (bạc), dầu WTI

### 2.2 Khung thời gian
M1, M5, M15, M30, H1, H4, D1, W1. Có tùy chọn **multi-timeframe (MTF)**: phân tích xu hướng ở khung lớn (vd: H4), vào lệnh ở khung nhỏ (vd: M15).

### 2.3 Nguồn dữ liệu
- **Real-time:** WebSocket. Binance cho crypto; Twelve Data / Finnhub / OANDA / Polygon cho vàng, forex và chỉ số.
- **Lịch sử:** REST API, lưu cache vào database để replay nhanh.
- **Fallback:** dữ liệu mẫu (CSV/JSON) cho XAU/USD vài năm gần nhất, để chạy offline và demo.
- Dữ liệu nến chuẩn hóa: `{ time, open, high, low, close, volume }`.

### 2.4 Phiên giao dịch
Tô màu nền theo phiên **Á (Tokyo), Âu (London), Mỹ (New York)** và đánh dấu giờ mở/đóng phiên. Với vàng, phiên London và New York là quan trọng nhất. Nếu có lịch tin kinh tế (NFP, CPI, FOMC) thì hiện icon trên trục thời gian kèm cảnh báo.

---

## 3. HAI CHẾ ĐỘ CHẠY CHART

### 3.1 Chế độ LIVE (thời gian thực)
- Nến cập nhật từng tick, nến hiện tại "nhúc nhích" như sàn thật.
- Engine phân tích chạy lại mỗi khi **đóng nến** (tránh tín hiệu nhiễu khi nến còn đang chạy). Có tùy chọn xem cảnh báo sớm trước khi nến đóng.
- Có âm thanh và thông báo trình duyệt khi xuất hiện điểm vào lệnh hoặc giá chạm vùng quan sát.

### 3.2 Chế độ REPLAY / BACKTEST
- Chọn **tài sản, khung thời gian, ngày giờ bắt đầu** (hoặc nút "ngẫu nhiên" để không biết trước kết quả).
- Thanh điều khiển:
  - ▶️ Play / ⏸ Pause
  - ⏭ Tới 1 nến / ⏮ Lùi 1 nến
  - Tốc độ: x1, x2, x5, x10, x50
  - Nhảy tới "điểm vào lệnh tiếp theo"
  - Thanh tiến trình (timeline) có đánh dấu các điểm tín hiệu
- **Không lộ tương lai:** chart chỉ hiển thị dữ liệu đến nến hiện tại. Engine phân tích cũng chỉ dùng dữ liệu quá khứ (chống look-ahead bias).
- **Hai kiểu backtest:**
  1. **Xem hệ thống đánh (Auto):** hệ thống tự vào lệnh theo phương pháp đã chọn, người dùng xem và đọc giải thích.
  2. **Tự đánh (Manual):** người dùng tự bấm Buy/Sell, đặt SL/TP. Hệ thống chấm điểm và so sánh với lệnh của hệ thống.
- **Backtest nhanh:** chạy toàn bộ một khoảng thời gian trong vài giây và xuất báo cáo thống kê (mục 10).

---

## 4. BẢNG CHỌN PHƯƠNG PHÁP

### 4.1 Giao diện
Panel bên trái, chia nhóm, mỗi phương pháp có:
- Checkbox bật/tắt
- Icon ⓘ: mở mô tả ngắn và link bài học
- ⚙️ Tham số (vd: chu kỳ EMA, độ nhạy phát hiện swing)
- Nhãn độ khó: 🟢 Cơ bản / 🟡 Trung bình / 🔴 Nâng cao

### 4.2 Danh sách phương pháp & yêu cầu cụ thể

#### A. Hỗ trợ / Kháng cự (S/R) 🟢
- Phát hiện swing high/low (fractal, tham số `left/right bars`).
- Gom các swing gần nhau thành **vùng** (zone), không chỉ là đường. Độ rộng vùng tính theo ATR.
- **Độ mạnh vùng** dựa trên: số lần chạm, phản ứng giá mạnh hay yếu, khung thời gian, độ "mới". Độ mạnh thể hiện bằng độ đậm màu và nhãn (Yếu / Trung bình / Mạnh).
- Phát hiện **phá vỡ (breakout)** và **đổi vai** (kháng cự thành hỗ trợ và ngược lại).
- Mức tâm lý: các số tròn (vd: 2,400 / 2,450 với vàng).

#### B. Price Action 🟢
- Mô hình nến: Pin Bar, Engulfing, Inside Bar, Doji, Morning/Evening Star, Hammer, Shooting Star, Marubozu.
- **Chỉ có giá trị khi xuất hiện ở vùng quan trọng.** Hệ thống phải nói rõ: "Pin bar này **có ý nghĩa** vì nằm tại vùng hỗ trợ mạnh", hoặc "Pin bar này **không đáng tin** vì nằm giữa vùng không có gì".
- Cấu trúc thị trường: HH, HL, LH, LL. Xác định xu hướng tăng / giảm / đi ngang.

#### C. SMC / ICT 🔴
- **BOS** (Break of Structure), **CHoCH** (Change of Character)
- **Order Block** (bullish/bearish), có trạng thái: chưa chạm / đã chạm / đã bị phá (mitigated)
- **FVG / Imbalance**: có trạng thái đã lấp hay chưa
- **Liquidity**: equal highs/lows, vùng có nhiều stop loss, **liquidity sweep** (quét thanh khoản)
- **Premium / Discount** (dựa trên Fibonacci 50%)
- **Kill zones** (giờ London / New York)
- OTE (Optimal Trade Entry) vùng 62–79%

#### D. Supply & Demand 🟡
- Mô hình: Rally-Base-Rally, Drop-Base-Drop, Rally-Base-Drop, Drop-Base-Rally.
- Đánh giá vùng: lực thoát khỏi vùng (nến lớn), thời gian nằm trong base, vùng còn "tươi" (chưa bị test) hay đã test.

#### E. Trendline & kênh giá 🟡
- Tự nối các đáy (xu hướng tăng) hoặc các đỉnh (xu hướng giảm), tối thiểu 2–3 điểm chạm.
- Kênh song song, phát hiện phá trendline và retest.

#### F. Fibonacci 🟡
- Tự kéo Fibo từ swing gần nhất: các mức 0.382, 0.5, 0.618, 0.786.
- Extension: 1.272, 1.618 để làm TP.
- Đánh dấu khi mức Fibo **trùng** với vùng S/R (hợp lưu).

#### G. Indicator 🟢
- MA/EMA (20, 50, 200) và giao cắt (Golden/Death Cross)
- RSI: quá mua/quá bán, **phân kỳ** (divergence)
- MACD: giao cắt, histogram, phân kỳ
- Bollinger Bands: squeeze, breakout
- Stochastic, ATR (dùng để tính SL), Volume Profile (nâng cao)
- Indicator hiển thị trong pane phụ dưới chart.

#### H. Mô hình giá 🟡
- Hai đỉnh / hai đáy, Vai-Đầu-Vai (thuận/ngược), tam giác (tăng/giảm/cân), cờ, cờ đuôi nheo, nêm, chữ nhật.
- Vẽ đường viền mô hình, neckline và **mục tiêu giá** (measured move).

#### I. Nâng cao 🔴 (giai đoạn sau)
- Wyckoff: Accumulation / Distribution, Spring, Upthrust
- Elliott Wave cơ bản (đánh số sóng 1-5, A-B-C)
- Ichimoku Cloud

#### J. Bổ sung mở rộng (danh mục đầy đủ)

**Price Action & cấu trúc nâng cao**
- Al Brooks Price Action (bar-by-bar, H1/H2, L1/L2, wedge, micro channel)
- Quasimodo (QM) / Over & Under, Diamond pattern
- Mô hình nến Nhật mở rộng: Three White Soldiers, Three Black Crows, Harami, Tweezer, Abandoned Baby, Kicker
- Nến Heikin Ashi, Renko, Kagi, Point & Figure, Range Bars (kiểu chart thay thế)

**SMC/ICT mở rộng**
- Breaker Block, Mitigation Block, Rejection Block, Propulsion Block
- Inducement (IDM), Turtle Soup, Judas Swing
- ICT Silver Bullet, ICT 2022 Model, Power of 3 (AMD: Accumulation–Manipulation–Distribution)
- Asian Range / London Breakout, NY Open, CBDR, Daily/Weekly Bias
- SMT Divergence (so sánh vàng với DXY, hoặc EUR với GBP)
- CRT (Candle Range Theory)

**Volume & Order Flow**
- Volume Profile (POC, VAH, VAL, HVN/LVN), Market Profile (TPO)
- VWAP, Anchored VWAP
- VSA (Volume Spread Analysis)
- Order Flow: Footprint, Delta, Cumulative Delta (CVD), Absorption, Imbalance (cần dữ liệu tick; crypto làm được, vàng spot hạn chế)
- OBV, Accumulation/Distribution, Chaikin Money Flow, MFI

**Harmonic & hình học**
- Harmonic Patterns: Gartley, Bat, Butterfly, Crab, Deep Crab, Shark, Cypher, ABCD, 5-0, Three Drives
- Gann (Fan, Square of 9, góc Gann)
- Andrews Pitchfork, Schiff Pitchfork
- Wolfe Waves

**Lý thuyết sóng & chu kỳ**
- Elliott Wave đầy đủ (Impulse, Diagonal, Zigzag, Flat, Triangle, Combination)
- Neo Wave
- Dow Theory
- Wyckoff đầy đủ (các Phase A–E, SC, AR, ST, Spring, LPS, SOS, UTAD)
- Chu kỳ thời gian (Time Cycles), Fibonacci Time Zones

**Indicator & hệ thống chỉ báo mở rộng**
- Ichimoku Kinko Hyo (Tenkan, Kijun, Kumo, Chikou)
- SuperTrend, Parabolic SAR, ADX/DMI, Aroon
- Keltner Channel, Donchian Channel (Turtle Trading)
- CCI, Williams %R, Stochastic RSI, Awesome Oscillator, Momentum
- Pivot Points (Classic, Fibonacci, Camarilla, Woodie, DeMark)
- Bill Williams (Alligator, Fractals, Gator, AO, AC)
- Hull MA, TEMA, KAMA, ALMA
- Squeeze Momentum (TTM Squeeze)

**Chiến lược theo phong cách**
- Scalping, Day Trading, Swing Trading, Position Trading
- Breakout / Fakeout (False Breakout)
- Mean Reversion
- Range Trading
- Trend Following, Pullback Trading
- Opening Range Breakout (ORB)
- Gap Trading (chỉ số, cổ phiếu)
- News Trading (NFP, CPI, FOMC)
- Grid / DCA (chủ yếu crypto, có cảnh báo rủi ro)
- Martingale / Anti-martingale (chỉ để minh họa vì sao nguy hiểm)

**Phân tích liên thị trường & cơ bản (dạng tham chiếu)**
- Tương quan Vàng ↔ DXY ↔ Lợi suất trái phiếu Mỹ (US10Y) ↔ Bạc
- COT Report (vị thế các quỹ lớn)
- Seasonality (tính mùa vụ)
- Sentiment (tỷ lệ retail long/short)
- Lịch kinh tế và tác động của tin

**Định lượng / thuật toán (nâng cao)**
- Statistical Arbitrage / Pair Trading
- Z-score, Linear Regression Channel
- Machine Learning signals (chỉ minh họa, cảnh báo overfitting)

> ✅ Với danh mục trên, hệ thống bao gần như toàn bộ các trường phái phân tích kỹ thuật phổ biến hiện nay. Lưu ý: trên thế giới còn vô số biến thể tự chế của từng trader, nên ngoài danh mục này cần có **Strategy Builder** (mục 4.4) để người dùng tự định nghĩa phương pháp của riêng mình.

### 4.4 Strategy Builder (tự tạo phương pháp)
- Giao diện kéo thả, ghép các khối điều kiện, ví dụ: `NẾU [xu hướng H4 = tăng] VÀ [giá chạm vùng hỗ trợ] VÀ [RSI < 30] THÌ BUY`.
- Chọn cách đặt SL/TP: theo ATR, theo swing, theo R:R cố định.
- Lưu, chia sẻ và backtest chiến lược tự tạo.
- Gắn được lời giải thích tùy chỉnh cho từng điều kiện.

### 4.3 Kết hợp nhiều phương pháp (Confluence Engine)
- Mỗi phương pháp là một **module độc lập** với interface chung:
  ```
  analyze(candles, context) -> {
    drawings: [...],      // đối tượng cần vẽ lên chart
    observations: [...],  // vùng quan sát và cảnh báo
    signals: [...],       // tín hiệu kèm hướng, độ mạnh, lý do
  }
  ```
- Confluence Engine gom tín hiệu từ các module đang bật:
  - Chế độ **AND**: phải đủ N điều kiện mới vào lệnh.
  - Chế độ **Chấm điểm**: mỗi điều kiện có trọng số, tổng điểm ≥ ngưỡng thì vào lệnh.
- Hiển thị **checklist hợp lưu**, ví dụ:
  ```
  ✅ Xu hướng H4: Tăng (HH-HL)
  ✅ Giá về vùng hỗ trợ mạnh 2,415–2,418 (chạm 3 lần)
  ✅ Trùng Fibonacci 0.618
  ✅ Nến Bullish Engulfing đóng cửa trên vùng
  ❌ RSI chưa phân kỳ
  → Điểm tin cậy: 4/5 (80%) - KÈO TỐT
  ```
- **Preset chiến lược có sẵn** (người dùng chọn nhanh):
  - "S/R + Price Action" (dành cho người mới)
  - "SMC cơ bản: CHoCH + OB + FVG"
  - "Trend Following: EMA + Pullback Fibo"
  - "Breakout + Retest"
  - "Reversal: Phân kỳ RSI + mô hình hai đỉnh/đáy"
- Người dùng có thể **lưu chiến lược tự tạo** của mình.

---

## 5. HỆ THỐNG GIẢI THÍCH TRỰC QUAN (TÍNH NĂNG CỐT LÕI)

### 5.1 Ba lớp giải thích
1. **Trên chart:** vẽ vùng, đường, nhãn ngắn (vd: "KC mạnh", "OB", "FVG", "BOS").
2. **Tooltip khi rê chuột:** giải thích đối tượng đó là gì, vì sao nó ở đó.
3. **Panel giải thích (bên phải):** dòng thời gian (timeline) các sự kiện phân tích, kiểu một người thầy đang "bình luận trực tiếp".

### 5.2 Vùng quan sát (Watch Zones)
Khi giá tiến lại gần một vùng quan trọng (vd: trong khoảng 0.5 ATR):
- Vùng **nhấp nháy hoặc sáng lên**.
- Panel hiện bình luận, ví dụ:
  > 👀 **Chú ý:** Giá đang tiến về **vùng kháng cự 2,450–2,453**.
  > - Vùng này đã từ chối giá **3 lần** trong 2 tuần qua.
  > - **Kịch bản 1 (bật xuống):** nếu xuất hiện nến từ chối (pin bar, engulfing giảm) thì có thể Sell.
  > - **Kịch bản 2 (phá lên):** nếu nến đóng cửa mạnh trên 2,453 thì chờ retest để Buy.
  > - ⏳ **Việc cần làm bây giờ:** KHÔNG vào lệnh vội, chờ phản ứng nến.

### 5.3 Giải thích tại điểm vào lệnh
Khi có tín hiệu, chart **tự dừng** (trong replay, có thể bật/tắt) và hiện **Trade Card**:

```
📈 BUY XAU/USD - M15
─────────────────────────────
Entry:       2,418.50
Stop Loss:   2,412.00  (-65 pip)
Take Profit: TP1 2,431.50 (1R) | TP2 2,444.50 (2R)
R:R = 1:2      Độ tin cậy: 80%

🧠 VÌ SAO VÀO LỆNH Ở ĐÂY?
1. Xu hướng khung H4 đang tăng → ưu tiên Buy.
2. Giá điều chỉnh về vùng hỗ trợ cũ (từng là kháng cự, đã bị phá ngày 12/12).
3. Vùng này trùng Fibonacci 0.618 của sóng tăng gần nhất.
4. Xuất hiện nến Bullish Engulfing → phe mua đã quay lại.

🛑 VÌ SAO SL Ở 2,412?
Đặt dưới đáy vùng hỗ trợ + 1 ATR đệm. Nếu giá xuống đây nghĩa là vùng hỗ trợ đã bị phá → kịch bản sai.

🎯 VÌ SAO TP Ở ĐÓ?
TP1 = đỉnh gần nhất. TP2 = vùng kháng cự tiếp theo.

⚠️ KỊCH BẢN SAI KHI:
Nến H1 đóng cửa dưới 2,412.

💡 MẸO CHO NGƯỜI MỚI:
Có thể chốt 50% ở TP1 rồi dời SL về điểm hòa vốn.
```
- Trên chart vẽ hộp Entry / SL / TP kiểu "Long/Short Position" của TradingView (xanh = lời, đỏ = lỗ).
- Đánh số các điều kiện trên chart (①②③④) tương ứng với lý do trong card.

### 5.4 Theo dõi sau khi vào lệnh
- Bình luận theo diễn biến: "Giá đã chạm TP1 ✅, dời SL về hòa vốn", "Giá đang test lại vùng entry, bình tĩnh".
- **Kết thúc lệnh:** hiện tổng kết (Thắng/Thua, số R, thời gian giữ lệnh) và **bài học rút ra**. Lệnh thua thì phân tích lý do (vd: "Tin CPI ra đột ngột", "Ngược xu hướng khung lớn").

### 5.5 Từ điển thuật ngữ tích hợp
Mọi thuật ngữ (Order Block, FVG, BOS, Pip, Lot, R:R…) đều được gạch chân, bấm vào là ra định nghĩa ngắn, có ảnh minh họa và ví dụ ngay trên chart hiện tại.

### 5.6 Cách sinh nội dung giải thích
- **Mức 1 (bắt buộc):** template tiếng Việt cho từng loại sự kiện, điền dữ liệu động (giá, số lần chạm, thời gian…).
- **Mức 2 (tùy chọn):** tích hợp LLM (Gemini/GPT) để diễn đạt tự nhiên hơn và trả lời câu hỏi của người dùng. Ví dụ nút **"Hỏi AI về nến này"**: người dùng hỏi "Tại sao không Sell ở đây?" và AI trả lời dựa trên context của chart.

---

## 6. CÔNG CỤ VẼ CHO NGƯỜI DÙNG

- Đường ngang, vùng chữ nhật, trendline, kênh song song, Fibonacci, hộp Long/Short, text, mũi tên.
- Magnet (tự bám vào giá OHLC của nến).
- **Chế độ "Kiểm tra bản vẽ":** người dùng tự vẽ S/R, bấm "Chấm điểm" thì hệ thống hiện vùng của nó để so sánh:
  - Vùng trùng nhau → ✅ "Bạn vẽ đúng!"
  - Vùng thiếu → "Bạn đã bỏ sót vùng kháng cự ở 2,460, vì đây là…"
  - Vùng thừa → "Vùng này chỉ chạm 1 lần, chưa đủ mạnh"
- Lưu bản vẽ theo từng tài sản và khung thời gian.

---

## 7. CHẾ ĐỘ HỌC TẬP

### 7.1 Thư viện bài học
- Mỗi phương pháp có một khóa nhỏ: Lý thuyết → Ví dụ trên chart thật → Bài tập.
- Lộ trình gợi ý: Nến Nhật → Xu hướng → S/R → Price Action → Quản lý vốn → Fibonacci → SMC.

### 7.2 Quiz trên chart
- Replay dừng ở một thời điểm, hỏi ví dụ:
  - "Xu hướng hiện tại là gì?"
  - "Bạn sẽ vào lệnh ở đâu? Hãy click lên chart"
  - "Đặt SL ở đâu là hợp lý?"
- Chạy tiếp để xem kết quả, chấm điểm và giải thích.

### 7.3 Gamification
- Điểm kinh nghiệm (XP), cấp độ, huy hiệu (vd: "Bậc thầy S/R", "10 lệnh thắng liên tiếp").
- Chuỗi ngày học (streak).

---

## 8. CHẾ ĐỘ HIỂN THỊ THEO CẤP ĐỘ

| Tính năng | Người mới | Người đang học | Pro |
|---|---|---|---|
| Tự vẽ vùng | Bật hết | Bật, có thể tắt | Tắt mặc định |
| Giải thích | Rất chi tiết, ngôn ngữ đời thường | Vừa phải | Ngắn gọn, thuật ngữ chuẩn |
| Tooltip thuật ngữ | Luôn hiện | Khi rê chuột | Tắt |
| Tự dừng tại tín hiệu | Có | Tùy chọn | Không |
| Công cụ vẽ | Cơ bản | Đầy đủ | Đầy đủ + so sánh |

Nút **"Ẩn/hiện tất cả phân tích"** để người dùng tự luyện mắt.

---

## 9. QUẢN LÝ VỐN & RỦI RO

- Máy tính khối lượng lệnh (lot size): nhập vốn, % rủi ro, khoảng SL → ra lot.
- Mặc định rủi ro 1% mỗi lệnh, cảnh báo nếu người dùng chọn > 2%.
- Giả lập tài khoản demo (vd: 10,000 USD), theo dõi equity curve.
- Nhắc nhở tâm lý: "Bạn vừa thua 3 lệnh liên tiếp. Hãy nghỉ ngơi trước khi vào lệnh tiếp."

---

## 10. THỐNG KÊ & NHẬT KÝ

### 10.1 Báo cáo backtest
- Tổng số lệnh, Winrate, Profit Factor, Avg R, Max Drawdown, chuỗi thắng/thua dài nhất
- Equity curve (biểu đồ vốn)
- Phân tích theo: phương pháp, phiên giao dịch, ngày trong tuần, khung thời gian
- So sánh hiệu quả các chiến lược (bảng và biểu đồ)

### 10.2 Nhật ký giao dịch (Journal)
- Tự lưu mỗi lệnh: ảnh chụp chart lúc vào và lúc ra, lý do, kết quả.
- Người dùng ghi chú cảm xúc, bài học, gắn tag.
- Xuất file CSV/PDF.

---

## 11. GIAO DIỆN (UI/UX)

### 11.1 Bố cục màn hình chính
```
┌─────────────────────────────────────────────────────────────┐
│ Logo | Tài sản ▼ | Khung TG ▼ | LIVE / REPLAY | Cấp độ ▼ | 👤│
├──────────┬──────────────────────────────────┬───────────────┤
│ PHƯƠNG   │                                  │ 🧠 GIẢI THÍCH │
│ PHÁP     │           CHART NẾN              │ (timeline     │
│ ☑ S/R    │   (vùng, đường, nhãn, hộp lệnh)  │  bình luận)   │
│ ☑ PA     │                                  │               │
│ ☐ SMC    │                                  │ 📋 Trade Card │
│ ☐ Fibo   ├──────────────────────────────────┤               │
│ ...      │  Pane indicator (RSI / MACD)     │ ✅ Checklist  │
│ Preset ▼ ├──────────────────────────────────┤  hợp lưu      │
│          │ ⏮ ▶️ ⏭  x1 x5 x10  ━━━●━━━━━━━   │               │
├──────────┴──────────────────────────────────┴───────────────┤
│ Tab: Lệnh đang mở | Lịch sử | Thống kê | Nhật ký             │
└─────────────────────────────────────────────────────────────┘
```

### 11.2 Phong cách
- **Dark mode** mặc định (kiểu TradingView/sàn), có thêm light mode.
- Bảng màu thống nhất:
  - Hỗ trợ / Demand: xanh lá trong suốt
  - Kháng cự / Supply: đỏ trong suốt
  - Order Block: xanh dương / cam
  - FVG: tím nhạt
  - Liquidity: vàng nét đứt
  - Trendline: trắng / xám
- Animation mượt khi vùng xuất hiện (fade-in) hoặc giá chạm vùng (pulse).
- Responsive: desktop là chính. Mobile thu gọn, panel giải thích dạng bottom sheet.

### 11.2b Lựa chọn thiết kế đã chốt (theo người dùng)
- **Phong cách lai:** chart và các khu vực làm việc chuyên nghiệp, tối giản (kiểu TradingView). Panel, card, nút dùng glassmorphism, gradient, viền neon nhẹ. Phần học tập, quiz, huy hiệu thân thiện kiểu Duolingo. Có điểm nhấn terminal/cyberpunk (font monospace cho số giá, hiệu ứng glow) ở log bình luận và Trade Card.
- **Màu:** dark mode mặc định, có nút chuyển sang light mode.
- **Màu chủ đạo hiện đại:** nền `#0B0E14`, accent chính **tím-xanh điện** (`#7C5CFF` → `#00D4FF` gradient), điểm nhấn **vàng gold** `#F5C542` cho XAU và huy hiệu, xanh `#16C784` (Buy/lời), đỏ `#EA3943` (Sell/lỗ).
- **Bố cục:** 3 cột (Phương pháp | Chart | Giải thích), hai panel bên thu gọn được.
- **Giải thích:** đủ cả 4 kiểu, người dùng chọn trong cài đặt: timeline bình luận ở panel phải, popup tại điểm vào lệnh, bong bóng chú thích trên chart, linh vật trợ lý AI dạng chat.
- **Tại điểm vào lệnh:** chart tự dừng và hiện Trade Card (có nút tắt).
- **Ngôn ngữ:** nút chuyển đổi Tiếng Việt / English.
- **Thiết bị:** desktop trước, mobile responsive sau.
- **Hiệu ứng & tính năng:** làm đủ tất cả: vùng pulse khi giá chạm, âm thanh tín hiệu, gamification, landing page có demo chart tự chạy, onboarding từng bước, linh vật/avatar trợ lý.

### 11.3 Các trang
1. Landing page (giới thiệu, demo replay chạy tự động)
2. Trang Trade/Phân tích (màn hình chính)
3. Trang Backtest & Báo cáo
4. Trang Học (bài học + quiz)
5. Trang Nhật ký
6. Trang Cài đặt & Hồ sơ

---

## 12. KIẾN TRÚC KỸ THUẬT

### 12.1 Stack đề xuất
- **Frontend:** Next.js (React) + TypeScript, TailwindCSS, **TradingView Lightweight Charts** (dùng custom series/primitives để vẽ vùng), Zustand cho state.
- **Engine phân tích:** TypeScript thuần, chạy trong **Web Worker** để không lag UI (dùng chung được cho frontend và backend).
- **Backend:** Node.js (NestJS/Express) hoặc Python (FastAPI) nếu cần backtest nặng.
- **Database:** PostgreSQL (user, journal, chiến lược) + TimescaleDB/ClickHouse hoặc file Parquet cho dữ liệu nến.
- **Realtime:** WebSocket server phát lại giá cho client.
- **Auth:** NextAuth / Supabase Auth.
- **AI (tùy chọn):** Gemini API để sinh giải thích và trả lời câu hỏi.

### 12.2 Luồng dữ liệu
```
Data Provider → Data Service (chuẩn hóa, cache)
    → Candle Stream (Live hoặc Replay Engine)
    → Analysis Engine (các module phương pháp, chạy trong Web Worker)
    → Confluence Engine → Signals
    → Explanation Engine (template / LLM)
    → UI: Chart Renderer + Explanation Panel + Trade Simulator
```

### 12.3 Cấu trúc thư mục gợi ý
```
/apps/web            → Next.js frontend
/packages/engine     → các module phân tích (sr, priceAction, smc, fibo, indicators, patterns)
/packages/confluence → kết hợp tín hiệu, chấm điểm
/packages/explain    → template giải thích tiếng Việt/Anh
/packages/backtest   → mô phỏng lệnh, tính thống kê
/apps/api            → backend, data service, websocket
/data                → dữ liệu mẫu XAU/USD
```

### 12.4 Yêu cầu chất lượng
- Chart mượt ở 60fps với 5,000+ nến.
- Engine **không look-ahead** (có unit test kiểm tra).
- Mỗi module phương pháp có unit test với dữ liệu mẫu.
- Kết quả có thể tái lập (cùng dữ liệu, cùng tham số thì ra cùng tín hiệu).

---

## 13. LỘ TRÌNH PHÁT TRIỂN

| Giai đoạn | Nội dung |
|---|---|
| **MVP (v0.1)** | XAU/USD, dữ liệu mẫu, Replay (play/pause/speed), S/R + Price Action, vẽ vùng tự động, Trade Card giải thích, tooltip thuật ngữ |
| **v0.2** | Live data, thêm Fibonacci + EMA/RSI, Confluence Engine + checklist, preset chiến lược |
| **v0.3** | Backtest nhanh + báo cáo thống kê, đánh tay trong Replay, journal |
| **v0.4** | SMC/ICT, Supply & Demand, mô hình giá, multi-timeframe |
| **v0.5** | Công cụ vẽ + chấm điểm bản vẽ, quiz, bài học, gamification |
| **v1.0** | Tài khoản người dùng, đa tài sản, AI hỏi đáp, mobile, đa ngôn ngữ |

---

## 14. YÊU CẦU ĐẦU RA CHO AI / DEV

**Chưa code ngay.** Hãy trả lời theo thứ tự sau:
1. Tóm tắt lại hiểu biết về sản phẩm, liệt kê các điểm còn mơ hồ cần hỏi lại.
2. Kiến trúc hệ thống chi tiết (sơ đồ).
3. Wireframe các màn hình chính.
4. **Thuật toán cụ thể** cho từng module ở MVP: phát hiện swing, gom vùng S/R, chấm độ mạnh vùng, nhận diện mô hình nến, logic vào lệnh và đặt SL/TP. Viết pseudo-code.
5. Bộ template giải thích tiếng Việt cho các sự kiện ở MVP.
6. Data model (các bảng/kiểu dữ liệu chính).
7. Kế hoạch triển khai MVP chia theo task nhỏ.

Sau khi được duyệt mới bắt đầu code MVP.

---

## 15. LƯU Ý PHÁP LÝ

- Hiển thị rõ: *"Nền tảng chỉ phục vụ mục đích giáo dục và mô phỏng. Không phải lời khuyên đầu tư. Giao dịch có rủi ro mất vốn."*
- Không kết nối sàn thật để đặt lệnh ở các phiên bản đầu.
- Tuân thủ điều khoản sử dụng của nhà cung cấp dữ liệu.
