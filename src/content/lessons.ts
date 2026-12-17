import type { Local } from "@/engine/core/types";

export type QuizType = "trend" | "entry" | "stop";
export interface Lesson {
  slug: string;
  method: string;
  title: Local;
  theory: Local;
  example: Local;
  question: Local;
  choices: Local[];
  answer: number;
  feedback: Local;
  quiz: QuizType;
  source?: string;
}
const L = (vi: string, en = vi): Local => ({ vi, en });
const fidelity =
  "https://www.fidelity.com/learning-center/trading-investing/technical-analysis/technical-indicator-guide/";
const chartschool = "https://chartschool.stockcharts.com/table-of-contents/";

export const chapters = [
  L("Đọc biểu đồ", "Reading the chart"),
  L("Đo rủi ro và động lượng", "Risk and momentum"),
  L("Đọc tín hiệu trong bối cảnh", "Signals in context"),
  L("Vùng giá và phiên giao dịch", "Zones and sessions"),
];

/** Bilingual Markdown is bundled with the app for offline use. */
export const lessons: Lesson[] = [
  {
    slug: "candles",
    method: "candlePatterns",
    quiz: "entry",
    title: L("Nến Nhật", "Japanese candlesticks"),
    theory: L(
      "**Mỗi nến ghi lại bốn mức giá.** Trên M15, một nến tóm tắt 15 phút. Hai đầu thân là giá mở và đóng. Hai đầu râu là giá cao nhất và thấp nhất. Màu tăng nghĩa là nến đóng cao hơn lúc mở.\n\nThử che nến kế tiếp. Bạn có thể đọc được giá đã đi xa đến đâu, nhưng chỉ bốn mức này chưa cho biết đỉnh hay đáy xuất hiện trước.",
      "**Each candle records four prices.** An M15 bar covers 15 minutes. The body runs between the open and close. Wick tips mark the high and low. A rising candle closes above its open.\n\nCover the next candle. You can tell how far price travelled, but the four numbers alone cannot tell you whether the high or low came first.",
    ),
    example: L(
      "Một nến mở ở 100, chạm 106 và 98 rồi đóng ở 104. Trên biểu đồ, tìm một nến tăng và chỉ ra hai đầu thân của nó.",
      "A candle opens at 100, touches 106 and 98 and closes at 104. Find a rising candle on the chart and identify both ends of its body.",
    ),
    question: L("Thân nến trong ví dụ dài bao nhiêu?", "How long is the example body?"),
    choices: [L("2"), L("4"), L("8")],
    answer: 1,
    feedback: L(
      "Thân dài 104 − 100 = 4. Cả biên nến dài 106 − 98 = 8.",
      "The body is 104 − 100 = 4. The entire range is 106 − 98 = 8.",
    ),
    source: chartschool + "chart-analysis/candlestick-charts/introduction-to-candlesticks",
  },
  {
    slug: "trend",
    method: "marketStructure",
    quiz: "trend",
    title: L("Xu hướng và đỉnh đáy", "Trends and swings"),
    theory: L(
      "**So sánh từng cặp cùng loại.** Một đỉnh mới cao hơn là HH. Một đáy mới cao hơn là HL. Khi hai điều cùng xảy ra, cấu trúc của bài học là tăng. LH đi cùng LL cho cấu trúc giảm.\n\nMột nến đỏ riêng lẻ vẫn có thể thuộc xu hướng tăng. Đợi đủ nến bên phải để xác nhận điểm xoay trước khi gắn nhãn.",
      "**Compare like with like.** A higher high is HH and a higher low is HL. Together they define an uptrend in this exercise. A lower high (LH) with a lower low (LL) defines a downtrend.\n\nA single red candle can still belong to an uptrend. A swing must wait for the required bars on its right before confirmation.",
    ),
    example: L(
      "Hai đỉnh lần lượt là 102 và 106. Hai đáy là 96 và 98. Trên biểu đồ, lần theo hai cặp nhãn gần nhất.",
      "Successive highs are 102 and 106. The lows are 96 and 98. Trace the most recent pair of high and low labels on the chart.",
    ),
    question: L("Cấu trúc trong ví dụ thuộc hướng nào?", "What is the example structure?"),
    choices: [L("Tăng", "Up"), L("Giảm", "Down"), L("Chưa đủ cặp", "Missing a pair")],
    answer: 0,
    feedback: L(
      "Đỉnh 106 cao hơn 102 và đáy 98 cao hơn 96. Hai cặp cùng hướng lên.",
      "106 exceeds 102, and 98 exceeds 96. Both pairs are rising.",
    ),
  },
  {
    slug: "support-resistance",
    method: "supportResistance",
    quiz: "entry",
    title: L("Hỗ trợ và kháng cự", "Support and resistance"),
    theory: L(
      "**Quan sát cả vùng.** Hỗ trợ là nơi giá từng chững giảm hoặc bật lên. Kháng cự là nơi nhịp tăng từng hụt lực. Nhiều điểm xoay gần nhau có thể tạo thành một vùng.\n\nVùng mạnh vẫn có thể bị phá. Khi gặp lại vùng, đối chiếu râu với giá đóng. Sau khi nến đóng vượt ngưỡng, quan sát lần kiểm tra lại từ phía bên kia.",
      "**Read the entire zone.** Support marks earlier stalls or rebounds in a decline. Resistance marks failed advances. Several nearby turning points can form one zone.\n\nEven a strong zone can break. Compare the wick and the close on a revisit. After a close clears the boundary, look for a retest from the opposite side.",
    ),
    example: L(
      "Kháng cự trải từ 100 đến 102. Nến chạm 103 nhưng đóng ở 101. Hãy tìm một lần râu xuyên vùng trên biểu đồ.",
      "Resistance spans 100 to 102. A candle reaches 103 but closes at 101. Look for a wick passing through a zone.",
    ),
    question: L(
      "Nếu yêu cầu giá đóng trên 102, điều gì đã xảy ra?",
      "If a close above 102 is required, what happened?",
    ),
    choices: [
      L("Đã phá", "Confirmed break"),
      L("Đã đổi vai", "Confirmed role reversal"),
      L("Chỉ có râu vượt", "Only the wick crossed"),
    ],
    answer: 2,
    feedback: L(
      "Giá đóng 101 vẫn nằm trong vùng. Chưa có dữ kiện xác nhận phá hay đổi vai.",
      "The 101 close is inside the zone. It confirms neither a break nor a role reversal.",
    ),
  },
  {
    slug: "price-action",
    method: "candlePatterns",
    quiz: "entry",
    title: L("Hành động giá", "Price action"),
    theory: L(
      "**Đọc hình nến cùng vị trí.** Một Pin Bar có râu dài về một phía. Một mẫu nhấn chìm có thân mới đổi hướng và bao thân cũ. Cả hai chỉ là cách mô tả những gì vừa xảy ra.\n\nBài tập yêu cầu thêm một vùng quan trọng. Hãy hỏi nến vừa thử vùng nào và đóng ở đâu so với biên trước khi đánh giá tín hiệu.",
      "**Read the shape in its location.** A pin bar has a long wick to one side. In an engulfing pair the new body changes direction and contains the prior body. Both describe recent price behaviour.\n\nThis exercise also requires an important zone. Identify which zone was tested and where the bar closed relative to its boundary.",
    ),
    example: L(
      "Cặp nến đầu mở 103, đóng 101. Nến sau mở 100, đóng 104. Tìm cùng mẫu trên Replay và bật lớp hỗ trợ để kiểm tra vị trí.",
      "The first bar opens at 103 and closes at 101. The next opens at 100 and closes at 104. Find a similar pair in Replay and turn on support to inspect its location.",
    ),
    question: L(
      "Cặp nến này xuất hiện xa mọi vùng. Bài tập cho phép kết luận gì?",
      "The pair appears far from all zones. What can you conclude?",
    ),
    choices: [
      L("Luôn tăng tiếp", "Price must rise"),
      L("Có mẫu, thiếu vị trí", "Pattern present, location missing"),
      L("Không có mẫu", "No pattern"),
    ],
    answer: 1,
    feedback: L(
      "Thân sau bao thân trước, nhưng điều kiện về vùng chưa đạt.",
      "The second body contains the first, but the zone condition fails.",
    ),
  },
  {
    slug: "risk",
    method: "supportResistance",
    quiz: "stop",
    title: L("Quản lý vốn và đơn vị R", "Risk and position size"),
    theory: L(
      "**Tách khoảng giá khỏi số tiền.** Khoảng từ Entry đến SL là rủi ro trên một đơn vị. Số tiền dự kiến chịu rủi ro bằng vốn mô phỏng nhân với tỷ lệ đã chọn. Chia số tiền đó cho khoảng giá và quy mô hợp đồng để tính số lot.\n\nMột đơn vị **1R** bằng rủi ro ban đầu của cả vị thế. Khi giá nhảy qua SL hoặc có phí, lỗ thực tế có thể lớn hơn mức dự kiến.",
      "**Separate price distance from money.** The gap between entry and stop is risk per unit. Multiply demo capital by the selected percentage to find the risk budget. Divide it by price distance and contract units to estimate lots.\n\n**1R** is the original risk of the entire position. Gaps through a stop or transaction costs can increase actual losses.",
    ),
    example: L(
      "Vốn mô phỏng 10.000 USD, giả định rủi ro 1%, SL cách Entry 5 USD mỗi ounce. Một lot vàng trong bài là 100 ounce. Kiểm tra lại bằng máy tính lot.",
      "Demo capital is $10,000 with 1% risk and a $5 stop distance per ounce. The exercise uses 100 ounces per lot. Check your result with the lot calculator.",
    ),
    question: L(
      "Bỏ qua chi phí, khối lượng minh họa là bao nhiêu?",
      "Ignoring costs, what is the example lot size?",
    ),
    choices: [L("0,02 lot", "0.02 lots"), L("2 lot", "2 lots"), L("0,20 lot", "0.20 lots")],
    answer: 2,
    feedback: L(
      "Ngân sách 100 USD chia cho 5 × 100 USD mỗi lot cho 0,20 lot.",
      "A $100 budget divided by $5 × 100 per lot gives 0.20 lots.",
    ),
    source: "https://www.cmegroup.com/education/courses/trade-and-risk-management/proper-position-size",
  },
  {
    slug: "fibonacci",
    method: "fibonacci",
    quiz: "entry",
    title: L("Fibonacci và nhịp hồi", "Fibonacci retracements"),
    theory: L(
      "**Chọn hai đầu nhịp trước khi đo.** Khi giá tăng từ A đến B, mức hồi theo tỷ lệ r nằm ở B − r × (B − A). Với một nhịp giảm, cùng công thức sẽ chiếu mức hồi lên trên.\n\nCác mức 38,2% và 61,8% là tham chiếu. Hãy so sánh với vùng độc lập đã có trước đó để tránh đổi điểm neo chỉ vì đã thấy kết quả.",
      "**Choose the swing endpoints before measuring.** For a rise from A to B, a retracement ratio r lies at B − r × (B − A). The same formula projects upward for a falling swing.\n\n38.2% and 61.8% are reference levels. Compare them with previously identified independent zones. Avoid shifting the anchors after seeing the outcome.",
    ),
    example: L(
      "Một nhịp tăng đi từ 100 đến 120. Hãy định vị mức hồi 61,8% rồi tìm trên biểu đồ một mức trùng với vùng cũ.",
      "A rally runs from 100 to 120. Locate the 61.8% pullback, then look for a retracement overlapping a prior zone.",
    ),
    question: L("Mức hồi 61,8% từ đỉnh 120 là bao nhiêu?", "Where is the 61.8% retracement from 120?"),
    choices: [L("107,64", "107.64"), L("112,36", "112.36"), L("132,36", "132.36")],
    answer: 0,
    feedback: L(
      "Độ dài nhịp là 20. Lấy 120 − 20 × 0,618 được 107,64.",
      "The swing length is 20. Subtract 20 × 0.618 from 120 to obtain 107.64.",
    ),
    source: fidelity + "fibonacci-retracement",
  },
  {
    slug: "ema",
    method: "movingAverages",
    quiz: "trend",
    title: L("Đường trung bình EMA", "Exponential moving averages"),
    theory: L(
      "**EMA đặt trọng số lớn hơn cho giá gần đây.** Đường ngắn phản ứng nhanh hơn đường dài khi cùng nhận một giá đóng mới. Hãy nhìn cả thứ tự và độ dốc của hai đường.\n\nĐể nói có giao cắt, cần so thứ tự trước và sau. Khi hai đường đi ngang, giá có thể cắt qua lại nhiều lần mà chưa hình thành xu hướng rõ.",
      "**EMA weights recent prices more heavily.** A shorter average reacts faster to the same new close. Inspect both the ordering and slope of two curves.\n\nA crossover requires a change in their ordering. Flat moving averages can cross repeatedly without establishing a trend.",
    ),
    example: L(
      "Nến trước EMA 50 là 99 và EMA 200 là 100. Sau khi nến mới đóng, hai giá trị là 101 và 100. Tìm vị trí hai đường đổi thứ tự.",
      "Previously EMA 50 was 99 and EMA 200 was 100. At the new close they read 101 and 100. Find where the lines swap order.",
    ),
    question: L("EMA 50 vừa thay đổi thế nào?", "What happened to EMA 50?"),
    choices: [
      L("Cắt xuống", "Crossed below"),
      L("Cắt lên", "Crossed above"),
      L("Luôn nằm trên", "Stayed above"),
    ],
    answer: 1,
    feedback: L(
      "EMA 50 từ dưới EMA 200 chuyển lên trên. Cần cả hai thời điểm để gọi là giao cắt.",
      "EMA 50 moved from below EMA 200 to above it. Both observations are needed to identify the cross.",
    ),
    source: fidelity + "ema",
  },
  {
    slug: "rsi",
    method: "rsi",
    quiz: "trend",
    title: L("RSI và phân kỳ", "RSI and divergence"),
    theory: L(
      "**So hai đáy giá với RSI tại cùng hai thời điểm.** Giá tạo đáy thấp hơn còn RSI tạo đáy cao hơn là phân kỳ tăng thường. Nếu giá có đáy cao hơn nhưng RSI thấp hơn, bài học gọi đó là phân kỳ tăng ẩn.\n\nRSI dao động từ 0 đến 100. Giá trị dưới 30 hay trên 70 có thể kéo dài. Ghi lại diễn biến tiếp theo thay vì giả định giá sẽ lập tức đảo chiều.",
      "**Compare two lows with RSI at those same moments.** A lower price low and a higher RSI low make a regular bullish divergence. A higher price low with a lower RSI low is hidden bullish divergence.\n\nRSI ranges from 0 to 100. Readings below 30 or above 70 can persist. Record what follows without assuming an immediate reversal.",
    ),
    example: L(
      "Đáy giá lần lượt là 100 và 97. RSI tương ứng là 25 và 31. Trên ô RSI, đối chiếu trục thời gian với hai điểm xoay giá.",
      "Price lows are 100 and 97. Their RSI readings are 25 and 31. Match the oscillator timestamps with the two price turns.",
    ),
    question: L("Đây là loại phân kỳ nào?", "Which divergence is this?"),
    choices: [
      L("Tăng ẩn", "Hidden bullish"),
      L("Giảm thường", "Regular bearish"),
      L("Tăng thường", "Regular bullish"),
    ],
    answer: 2,
    feedback: L(
      "Đáy giá giảm ba đơn vị trong khi đáy RSI tăng sáu điểm.",
      "The price low fell three units while the RSI low rose six points.",
    ),
    source: fidelity + "RSI",
  },
  {
    slug: "macd",
    method: "macd",
    quiz: "trend",
    title: L("MACD và cột động lượng", "MACD and its histogram"),
    theory: L(
      "**Tách ba đại lượng.** MACD là EMA nhanh trừ EMA chậm, thường lấy 12 và 26 nến. Đường tín hiệu làm mượt MACD. Histogram bằng MACD trừ đường tín hiệu.\n\nCột dương ngắn dần có nghĩa là khoảng cách dương đang thu hẹp. Hai đường chỉ giao cắt khi thứ tự của chúng thay đổi.",
      "**Separate three quantities.** MACD is fast EMA minus slow EMA, commonly 12 and 26 bars. Its signal line smooths MACD. The histogram is MACD minus the signal line.\n\nShrinking positive bars indicate a narrowing positive gap. A cross requires the order of the two lines to change.",
    ),
    example: L(
      "MACD là 1,2 và đường tín hiệu là 0,8. Nến kế tiếp lần lượt còn 1,0 và 0,9. Tìm một đoạn cột dương thấp dần trên biểu đồ.",
      "MACD reads 1.2 and the signal line 0.8. At the next close they read 1.0 and 0.9. Find shrinking positive bars in the chart.",
    ),
    question: L("Giá trị cột sau là bao nhiêu?", "What is the second histogram value?"),
    choices: [L("0,1", "0.1"), L("0,4", "0.4"), L("−0,1", "−0.1")],
    answer: 0,
    feedback: L(
      "1,0 − 0,9 = 0,1. Khoảng cách giảm nhưng vẫn dương.",
      "1.0 − 0.9 = 0.1. The gap narrowed but remains positive.",
    ),
    source: fidelity + "macd",
  },
  {
    slug: "chart-patterns",
    method: "chartPatterns",
    quiz: "entry",
    title: L("Mô hình giá và đường cổ", "Price patterns and necklines"),
    theory: L(
      "**Phân biệt hình dạng với xác nhận.** Với hai đỉnh, hai nhịp tăng dừng gần cùng mức. Đáy nằm giữa chúng cho mốc đường cổ. Trong bài tập này, chỉ xác nhận khi nến đóng dưới mốc đó.\n\nCó thể ước lượng một mức tham khảo bằng cách chiếu chiều cao mẫu từ đường cổ xuống. Mục tiêu này có thể không đạt được.",
      "**Distinguish shape from confirmation.** Two rallies stall near the same price in a double top. The intervening trough provides a neckline. This exercise requires a close below that level.\n\nProjecting the pattern height downward from the neckline gives a reference target. It may never be reached.",
    ),
    example: L(
      "Hai đỉnh đều ở 110 và đáy giữa ở 104. Nến mới đóng ở 103. Trên biểu đồ, xác định đường cổ trước khi nhìn mục tiêu.",
      "Two peaks are at 110 and the middle trough at 104. The new candle closes at 103. Identify the neckline before viewing the target.",
    ),
    question: L(
      "Chiếu một chiều cao mẫu xuống từ đường cổ cho mức nào?",
      "Where does one pattern height below the neckline fall?",
    ),
    choices: [L("97"), L("98"), L("104")],
    answer: 1,
    feedback: L(
      "Chiều cao 110 − 104 = 6. Phép chiếu bắt đầu ở đường cổ nên 104 − 6 = 98.",
      "The height is 110 − 104 = 6. Start at the neckline to get 104 − 6 = 98.",
    ),
  },
  {
    slug: "supply-demand",
    method: "supplyDemand",
    quiz: "entry",
    title: L("Vùng cung và cầu", "Supply and demand"),
    theory: L(
      "**Đọc nhịp vào, nền và nhịp ra.** Một cụm nến hẹp trước chuyển động mạnh tạo vùng quan sát. Nhịp ra tăng cho vùng cầu, nhịp ra giảm cho vùng cung trong bài này.\n\nGhi độ dài nền, biên độ nến thoát và số lần giá đã quay lại. Vùng còn mới khi chưa có lần trở lại nào. Hình nến không chứng minh có lệnh đang chờ tại vùng.",
      "**Read the approach, base and departure.** A tight group of bars before a strong move forms a watch zone. An upward departure marks demand and a downward departure marks supply in this exercise.\n\nRecord base length, departure range and revisits. A fresh zone has no revisits. Candles cannot prove resting orders exist there.",
    ),
    example: L(
      "Giá giảm từ 110 về 102, đi ngang ba nến quanh 102 rồi bật lên 109. Trên biểu đồ, chọn nền để kiểm tra nhịp thoát.",
      "Price falls from 110 to 102, pauses for three bars around 102, then rises to 109. Select a base on the chart and inspect the exit.",
    ),
    question: L("Mẫu giảm, tạo nền rồi tăng có tên gì?", "Which pattern falls, forms a base and rises?"),
    choices: [L("RBR"), L("DBD"), L("DBR")],
    answer: 2,
    feedback: L(
      "Drop, Base, Rally tạo vùng cầu theo quy ước này. Chữ cuối mô tả hướng thoát.",
      "Drop, Base, Rally marks demand here. The last letter describes the departure.",
    ),
  },
  {
    slug: "smc",
    method: "smcStructure",
    quiz: "trend",
    title: L("Cấu trúc SMC cơ bản", "SMC structure basics"),
    theory: L(
      "**Xác định hướng cũ trước khi gọi tên lần phá.** Trong bài này, BOS là phá cấu trúc theo xu hướng. CHoCH mô tả giá phá theo hướng ngược lại. Dùng các mốc đã xác nhận.\n\nMột thay đổi cục bộ trên khung nhỏ có thể chỉ là nhịp hồi trên khung lớn. Ghi khung và loại cấu trúc đang quan sát bên cạnh kết luận.",
      "**Identify the prior direction before naming the break.** In this lesson BOS is a break along the trend. CHoCH describes a break against it. Use confirmed reference points.\n\nA local change on a small timeframe can be a pullback on a larger one. Record the timeframe and structure scale with your conclusion.",
    ),
    example: L(
      "Trong xu hướng tăng, đáy được theo dõi ở 100. Nến mới đóng ở 98. Trên biểu đồ, tìm điểm bị phá và hướng ngay trước đó.",
      "During an uptrend the tracked low is 100. A new bar closes at 98. Find the broken level and the trend immediately before it.",
    ),
    question: L(
      "Nhãn nào phù hợp với lần phá ngược hướng?",
      "Which label matches this countertrend break?",
    ),
    choices: [L("CHoCH"), L("BOS tăng", "Bullish BOS"), L("HH")],
    answer: 0,
    feedback: L(
      "Phá xuống đáy trong một cấu trúc tăng báo thay đổi cục bộ. Đảo chiều dài hạn vẫn cần kiểm tra.",
      "Breaking the low of an uptrend marks a local change. A longer-term reversal still needs confirmation.",
    ),
  },
  {
    slug: "order-block",
    method: "fvg",
    quiz: "entry",
    title: L("Order Block và FVG", "Order blocks and FVGs"),
    theory: L(
      "**Phân biệt hai cách tạo vùng.** Order Block (OB) trong bài dựa trên nến ngược màu trước một nhịp phá mạnh. FVG tăng xuất hiện khi đáy nến thứ ba cao hơn đỉnh nến thứ nhất. Khoảng giữa hai mức là vùng cần theo dõi.\n\nKiểm tra nến gốc, thời điểm có thể xác nhận và phần khoảng trống đã được giá đi lại. Hai loại vùng có thể chồng lên nhau.",
      "**Separate two zone definitions.** The lesson's order block (OB) uses an opposing candle before a strong break. A bullish FVG appears when the third low exceeds the first high. The space between them is the zone to watch.\n\nCheck the origin, earliest confirmation and how much of the gap has been revisited. The two zone types can overlap.",
    ),
    example: L(
      "Đỉnh nến một là 101, đáy nến ba là 105. Sau đó giá từ trên lùi về 103. Bật thêm Order Block để đối chiếu nguồn gốc hai vùng.",
      "The first high is 101 and the third low is 105. Price later dips from above to 103. Enable Order Block alongside FVG to compare their origins.",
    ),
    question: L("Bao nhiêu phần khoảng trống đã được lấp?", "How much of the gap has been filled?"),
    choices: [L("25%"), L("50%"), L("100%")],
    answer: 1,
    feedback: L(
      "Độ rộng là 4, giá đi lại 2 đơn vị từ biên trên nên đã lấp 50%.",
      "The gap spans four units. Price retraced two from the upper edge, filling half.",
    ),
  },
  {
    slug: "liquidity",
    method: "liquidity",
    quiz: "stop",
    title: L("Thanh khoản và quét biên", "Liquidity and sweeps"),
    theory: L(
      "**Đánh dấu cụm đỉnh và đáy gần bằng nhau.** Một quy tắc quét đỉnh đơn giản yêu cầu râu vượt mốc cũ rồi nến đóng trở lại dưới mốc. Với quét đáy, đảo hai điều kiện.\n\nCách gọi này mô tả diễn biến trên nến. Chỉ từ biểu đồ OHLC, bạn chưa biết số lệnh dừng hay ý định của bên giao dịch.",
      "**Mark clusters of similar highs and lows.** A simple high sweep requires a wick above a prior level and a close back below it. Reverse the inequalities for a low sweep.\n\nThis label describes candle behaviour. OHLC alone does not reveal the number of stops or any participant's intent.",
    ),
    example: L(
      "Hai đỉnh cũ ở 110. Nến sau chạm 111 rồi đóng 109. Tìm lại cùng kịch bản ở phía đáy trên biểu đồ.",
      "Two old highs sit at 110. The next bar reaches 111 and closes at 109. Find the mirror case around a low on the chart.",
    ),
    question: L("Theo quy tắc trên, nến mới phù hợp nhãn nào?", "Under that rule, what is the new bar?"),
    choices: [
      L("Đóng vượt đỉnh", "Close above the highs"),
      L("Quét đáy", "Low sweep"),
      L("Quét đỉnh", "High sweep"),
    ],
    answer: 2,
    feedback: L(
      "Đỉnh 111 vượt 110, giá đóng 109 lại nằm dưới mốc cũ.",
      "The 111 high clears 110 while the 109 close returns below it.",
    ),
  },
  {
    slug: "kill-zones",
    method: "killZones",
    quiz: "entry",
    title: L("Kill Zone và biên phiên Á", "Kill zones and the Asian range"),
    theory: L(
      "**Giờ là điều kiện quan sát.** Bài minh họa cố định dùng UTC với phiên Á 00–07, London 07–12 và New York 12–21. Các cửa sổ này phục vụ so sánh và có thể khác giờ của nhà cung cấp.\n\nSau khi cửa sổ Á kết thúc, lưu đỉnh và đáy của nó. Quan sát lần đầu một nến sau đó đóng ngoài biên rồi theo dõi xem giá duy trì hay quay lại.",
      "**Time is an observation condition.** This exercise uses fixed UTC windows of 00–07 for Asia, 07–12 for London and 12–21 for New York. These comparison windows can differ from a provider's actual hours.\n\nOnce the Asian window ends, record its high and low. Watch the first later close outside the range and track whether price stays outside or returns.",
    ),
    example: L(
      "Phiên Á dao động từ 100 đến 108. Lúc 07:15 UTC, một nến London đóng ở 109. Tìm hai đường biên và nến đầu tiên đóng vượt chúng.",
      "Asia spans 100 to 108. A London bar closes at 109 at 07:15 UTC. Find both range boundaries and the first close beyond them.",
    ),
    question: L(
      "Độ rộng biên phiên Á đã chốt là bao nhiêu?",
      "What is the completed Asian range width?",
    ),
    choices: [L("8"), L("9"), L("109")],
    answer: 0,
    feedback: L(
      "108 − 100 = 8. Nến đóng ở 109 xảy ra sau khi biên phiên Á đã chốt.",
      "108 − 100 = 8. The 109 close belongs to a later window.",
    ),
  },
  {
    slug: "wyckoff",
    method: "wyckoff",
    quiz: "trend",
    title: L("Wyckoff và vùng đi ngang", "Wyckoff and trading ranges"),
    theory: L(
      "**Bắt đầu bằng hai biên đã quan sát.** Trong khung đọc Wyckoff, một nhịp xuyên đáy rồi quay lại bên trong có thể được gọi là Spring. Một lần vượt đỉnh rồi quay xuống có thể là Upthrust.\n\nMô-đun **Beta** chỉ gợi ý bằng các quy tắc gần đúng. Ghi lại phản ứng sau đó và đối chiếu khối lượng nếu nguồn có số liệu phù hợp. Chưa thể kết luận tích lũy chỉ từ một lần xuyên đáy.",
      "**Begin with two observed boundaries.** In a Wyckoff reading, a dip below support followed by recovery may be a spring. A failed push above resistance may be an upthrust.\n\nThis **Beta** module uses approximate rules. Track the subsequent reaction and compare volume if your data source supports it. A single dip cannot establish accumulation.",
    ),
    example: L(
      "Biên dưới 95, biên trên 105. Nến hạ xuống 94 rồi đóng ở 97. Trên biểu đồ, ghi thêm hai nến tiếp theo để thử lại giả thuyết.",
      "The range spans 95 to 105. Price dips to 94 and closes at 97. On the chart, record the next two candles to reassess the idea.",
    ),
    question: L("Nhãn giả thuyết nào phù hợp nhất?", "Which tentative label fits best?"),
    choices: [L("Upthrust"), L("Spring"), L("Phá lên", "Upward breakout")],
    answer: 1,
    feedback: L(
      "Giá xuyên biên dưới rồi quay vào vùng. Một nhãn Spring vẫn cần bối cảnh xác nhận.",
      "Price pierced the lower boundary and returned inside. The spring hypothesis still needs context.",
    ),
    source: chartschool + "market-analysis/wyckoff-analysis-articles/the-wyckoff-method-a-tutorial",
  },
];
