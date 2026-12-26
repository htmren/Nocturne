/**
 * NOCTURNE (2189) — Zero-Spoiler Interactive World Guide Data (Cyberpunk Neon-Noir)
 * Tuyệt đối không chứa spoiler cốt truyện Act II–III hoặc ảnh thân mật.
 */

export const FLOORS = [
  {
    id: "aurelia",
    floorCode: "F5",
    name: "Aurelia",
    altitude: "+2,100m",
    altitudeShort: "+2,100m",
    color: "#FFD166",
    accent2: "#E0F2FE",
    dustMode: "calm",
    tag: "Đỉnh tháp vô trùng Bắc Lĩnh",
    image: "../assets/images/districts/aurelia.webp",
    tagline: "Pháo đài cẩm thạch và kính trắng lơ lửng trên biển mây nhân tạo — nơi quyền lực giữ sự tĩnh lặng tuyệt đối.",
    geography: "Tọa lạc trên dãy đỉnh núi đá Bắc Lĩnh (+1.000–2.500m), vây quanh bởi biển mây nhân tạo và các trụ khiên khí quyển; tách biệt khỏi phần còn lại bởi vách núi dựng đứng và một tuyến thang máy cao tốc duy nhất.",
    demographics: "Giới tài phiệt tập đoàn, quan chức cấp cao NCC/FCO, học giả chiến lược · Mức sống thượng đỉnh (3.500+ Cr/tuần).",
    strategicRole: "Đầu não chính trị, tài chính và điều phối hệ thống khiên khí quyển toàn đặc khu Nocturne.",
    highContrastScrim: true,
    tabs: {
      culture: {
        body: "Kiến trúc tối giản bằng đá cẩm thạch trắng, kính phản quang lạnh và ánh vàng champagne giả lập hoàng hôn bật đúng 17:30 mỗi ngày. Văn hóa giao tiếp kín kẽ, trọng nghi thức, ưa trà hữu cơ thủ công và những buổi hòa nhạc học viện khép kín.",
        note: "Các điểm mốc chi tiết của Aurelia (AUR-01..AUR-08) được đánh dấu trên Bản đồ Hidden Atlas ở Màn 03.",
      },
      environment: {
        body: "Không khí được lọc khô tuyệt đối, thoang thoảng mùi hoa tổng hợp pha ozone và gần như không có tiếng ồn đường phố. Giám sát sinh trắc học ở mức tối đa: cấm tuyệt đối Modified Link; khách thông hành tạm phải rời đi trước 23:00.",
        note: "Tuyến tiếp cận chính duy nhất từ Midtown chạy dưới 2 phút bằng thang máy cao tốc Bắc–Trung.",
      },
      friction: {
        body: "Sự xa hoa vô trùng che giấu khoảng cách giàu–nghèo ngày càng gay gắt với tầng đáy bên dưới. Trong nội bộ giới cầm quyền cũng âm thầm lộ rạn nứt giữa cơ quan hành chính NSAT và các tập đoàn lớn về quyền kiểm soát dữ liệu và an ninh đêm.",
        note: "Nhật ký bảo trì vùng rìa đôi khi ghi nhận những chuyến cáp đêm muộn không kèm báo cáo công khai.",
      },
    },
  },
  {
    id: "midtown",
    floorCode: "F4",
    name: "Midtown",
    altitude: "+650m",
    altitudeShort: "+650m",
    color: "#00E5FF",
    accent2: "#FF2E93",
    dustMode: "fast",
    tag: "Trung tâm Vịnh Grand Harbor",
    image: "../assets/images/districts/midtown.webp",
    tagline: "Trái tim hành chính và vịnh cảng mưa rực sáng 24/24 — giao điểm giữa trật tự công nghệ và nhịp sống đô thị hối hả.",
    geography: "Trải dài quanh lòng vịnh biển Grand Harbor (+250–1.000m), tựa lưng vào sườn núi dẫn lên Aurelia phía Bắc, phía dưới là kết cấu cầu cảng nối thẳng xuống tầng ngầm Underline và bên kia mặt nước nhìn sang mũi Zero District.",
    demographics: "Công chức, điều tra viên BDC, bác sĩ, sinh viên kỹ thuật và dân lao động tri thức · Mức sống trung lưu (850–1.400 Cr/tuần).",
    strategicRole: "Trục giao thông Metro Link, nơi đặt trụ sở hành chính BDC, bệnh viện thần kinh trung tâm và kho lưu trữ giấy tờ của cả thành phố.",
    tabs: {
      culture: {
        body: "Tháp kính bê tông ướt mưa xen lẫn tuyến tàu điện trên cao, bảng tin neon xanh cô-ban – hồng – ngọc y tế. Văn hóa thực dụng, nhanh gọn: cà phê tổng hợp pha giấy hồ sơ, thói quen thuê buồng nghe băng analog cách âm để xả tải đầu óc sau giờ làm.",
        note: "Các điểm chiến lược Midtown (MID-01..MID-10) đã được đưa lên Bản đồ Hidden Atlas ở Màn 03.",
      },
      environment: {
        body: "Sương muối ẩm từ vịnh phủ dày lúc 05:30 sáng và đêm muộn, hòa với tiếng tàu Metro Link lướt qua màn mưa. Giám sát cao ở khu hành chính và ga trung tâm; chốt cầu vượt sang Underline siết kiểm tra hành lý gắt từ 21:00 đến 05:00.",
        note: "Buồng quang học công cộng giúp cả cư dân không cấy chip vẫn bước vào lớp số The Ether.",
      },
      friction: {
        body: "Áp lực đồng bộ hóa thời gian và chỉ số Neural Load đè nặng lên tầng lớp trung lưu phải tăng ca triền miên. Thời gian gần đây, một số cư dân khu Đông than mất ngủ nhẹ và thoáng quên lý do mình rời nhà vào buổi khuya.",
        note: "Dân làm đêm rỉ tai rằng dữ liệu số dễ sửa hơn sổ giấy cũ ở kho lưu trữ.",
      },
    },
  },
  {
    id: "underline",
    floorCode: "B1",
    name: "Underline",
    altitude: "-120m",
    altitudeShort: "-120m",
    color: "#FF5E1A",
    accent2: "#00FFA3",
    dustMode: "fast",
    tag: "Tầng ngầm B-12 dưới móng cầu",
    image: "../assets/images/districts/underline.webp",
    tagline: "Mê cung bê tông ẩm ướt và hẻm neon cam–xanh dưới gầm vịnh — nơi tồn tại mọi thứ thành phố tầng trên không muốn nhận.",
    geography: "Nằm chìm dưới hệ thống móng cầu cảng và hầm biển Midtown (0–250m tính từ mực nước ngầm), bị bao bọc bởi đường ống công nghiệp, bến hàng xuyên vịnh và các hành lang bảo trì thông sang rìa Zero District.",
    demographics: "Kỹ thuật viên tự do, thợ cơ khí, tiểu thương chợ đen, người không sinh trắc và dân nhập cư · Mức sống thấp–tự xoay xở (250–500 Cr/tuần).",
    strategicRole: "Mạch máu logistics ngầm, trung tâm tái chế phần cứng ngoài luồng, sửa chữa chip lậu và trao đổi thông tin ngoài tầm quét.",
    tabs: {
      culture: {
        body: "Kiến trúc chắp vá từ container xếp chồng, mái tôn đọng hơi nước và dây điện lộ thiên nhuộm ánh cam natri. Cộng đồng đa văn hóa, sòng phẳng kiểu đường phố: giao dịch tiền mặt, sửa đồng hồ cơ, ăn mì nóng lúc 02:00 sáng và nghe nhạc analog rè.",
        note: "Chợ linh kiện, hẻm mì và các xưởng ngầm (UND-02..UND-07) nằm ở Màn 03 — Bản đồ Hidden Atlas.",
      },
      environment: {
        body: "Mưa ngưng tụ nhỏ giọt quanh năm, mùi thiếc hàn và dầu máy hòa nước dùng nóng, kèm tiếng rè điện áp thấp. Không có giới nghiêm hành chính nhưng giám sát rất lỏng lẻo, nhiều điểm chết sóng và rủi ro va chạm đường phố ban đêm.",
        note: "Hoạt động đông đặc nhất từ 20:00 đến 03:00 sáng khi hàng xuyên vịnh cập bến.",
      },
      friction: {
        body: "Cư dân tầng đáy thường xuyên chịu cảnh mất điện cục bộ, thiếu tiếp cận y tế chính thống và bị siết kiểm soát mỗi khi tầng trên căng thẳng. Nhiều ca ù tai hay mất đoạn ký ức ngắn bị bỏ sót ngoài mọi bản thống kê sạch của Midtown.",
        note: "Những cuộn băng cũ ở tầng đáy thỉnh thoảng phát ra tiếng rít 404Hz mỗi khi gió lạnh tràn về.",
      },
    },
  },
  {
    id: "zero",
    floorCode: "Z0",
    name: "Zero District",
    altitude: "0m · Ngoài sóng",
    altitudeShort: "0m · Mất sóng",
    color: "#7C7A8A",
    accent2: "#9B87F5",
    dustMode: "off",
    tag: "Vành đai tàn tích 2179",
    image: "../assets/images/districts/zero_district.webp",
    tagline: "Mũi đất bỏ hoang chìm trong màn đêm thật — không ánh neon nhân tạo, ngoài vùng phủ sóng EVE, chỉ còn gió biển và cỏ lân tinh.",
    geography: "Nằm trên bán đảo Tây Nam và dải đảo đá ngoài khơi (0–250m), bị cô lập khỏi Midtown bởi mặt vịnh và hàng rào thép ngoại vi; phía trên vách núi xa xa có thể thấy đường cáp bảo trì chạy xuống từ Aurelia.",
    demographics: "Hầu như không có cư dân thường trú; chỉ lác đác người thu hái thực vật vùng đệm, thợ nhặt phế liệu và nhóm tuần tra · Sinh hoạt tự túc bằng tiền mặt (xuồng rìa vịnh 80–150 Cr).",
    strategicRole: "Vùng cách ly lịch sử sau vụ sập tháp 2179, nguồn cung thảo mộc hiếm hợp pháp và là điểm mù hoàn toàn ngoài mọi hệ thống nghe lén.",
    isZeroZone: true,
    tabs: {
      culture: {
        body: "Những khối bê tông sụp đổ, tháp sắt gỉ sét và ngọn hải đăng tắt đèn giữa bầu trời sao thật chưa từng qua bộ lọc. Người qua lại vùng đệm quen dùng đèn pin cầm tay, la bàn cơ học và giấy mực thay cho thiết bị kết nối.",
        note: "Rào chắn ngoại vi, bến tàu gió và hải đăng (ZRO-02..ZRO-07) hiển thị trên Bản đồ Màn 03.",
      },
      environment: {
        body: "Gió biển mặn, mùi đất ẩm và tiếng kim loại rít trong đêm. Hoàn toàn mất sóng Neural Link; vùng đệm hợp pháp mở 06:00–20:00, trong khi phía bên trong rào thép có drone tuần tra quét nhiệt định kỳ mỗi 40 phút.",
        note: "Bầu không khí tĩnh lặng tuyệt đối — không còn âm thanh điện tử hay ánh đèn quảng cáo.",
      },
      friction: {
        body: "Nguyên nhân thực sự quanh vùng cấm 2179 vẫn bị giới hạn tiếp cận trên mọi tài liệu công khai. Người làm nghề vùng rìa lo ngại khi thảm cỏ phát quang tím bạc đang dần lan ra ngoài hàng rào thép.",
        note: "Một vài đêm rạng sáng, cảm biến hàng rào ngoại vi ngưng quét đúng 90 giây ngoài lịch bảo trì.",
      },
    },
  },
  {
    id: "ether",
    floorCode: "∞",
    name: "The Ether",
    altitude: "∞ · Lớp số",
    altitudeShort: "∞ · Lớp số",
    color: "#A855F7",
    accent2: "#22D3EE",
    dustMode: "ether",
    tag: "Đại dương ý thức số",
    image: "../assets/images/districts/the_ether.webp",
    tagline: "Tầng không gian phi vật lý chồng lấp lên Nocturne — nơi con người làm việc từ xa và các bản thể ECHO cư trú không trọng lực.",
    geography: "Không có ranh giới địa lý trên mặt đất: phủ khắp không phận số bên trên Aurelia, Midtown và phần lớn Underline, nhưng hoàn toàn đứt gãy ở vùng chết sóng Zero District và các hầm sâu tầng đáy.",
    demographics: "Công dân có Neural Link, kỹ sư dữ liệu, khách thuê buồng quang học và cộng đồng ECHO · Mức phí tiếp cận linh hoạt (buồng MID-10: 15 Cr/15p, đảo riêng 40 Cr/giờ).",
    strategicRole: "Hạ tầng giao tiếp, kho sao lưu ký ức – hồ sơ hành chính, văn phòng xác minh ECHO và trung tâm vận hành mạng xã hội toàn thành phố.",
    isEther: true,
    tabs: {
      culture: {
        body: "Kiến trúc hình học lơ lửng không trọng lực ánh tử ngoại – aqua – hồng holo và bụi quang học bạc. Mọi sinh hoạt từ họp hành, giao dịch đến hẹn hò thư giãn đều diễn ra qua đảo ảo riêng với âm thanh vọng số trong trẻo.",
        note: "Các nút giao thức chính (ETH-03..ETH-06) được đánh dấu quanh cụm Tây Bắc trên Bản đồ Màn 03.",
      },
      environment: {
        body: "Không gió, không nhiệt độ vật lý, mọi chuyển động đều do giao thức lõi điều phối. Giám sát lõi EVE gần như tuyệt đối; toàn hệ thống bảo trì quét lỗi định kỳ từ 03:00 đến 03:15 mỗi ngày.",
        note: "Người không cấy chip (Unlinked) vẫn vào được hợp pháp thông qua buồng quang học công cộng MID-10.",
      },
      friction: {
        body: "Sự phân tầng giữa dữ liệu công khai và các nút chợ xám khiến niềm tin vào độ toàn vẹn của lưu trữ số dần rạn nứt. Gần đây, một số ECHO dân sự xuất hiện độ trễ nửa giây bất thường khi đối diện câu hỏi ngoài kịch bản.",
        note: "Các mảnh dữ liệu kẹt ở mốc 00:00:00 thỉnh thoảng trôi dạt ở vùng chợ dữ liệu xám.",
      },
    },
  },
];

export const ATLAS_PINS = [
  {
    id: "aurelia",
    name: "Aurelia",
    label: "Aurelia · Northern Ridge",
    altitude: "+2,100m",
    color: "#FFD166",
    x: 56,
    y: 21,
    summary: "Tầng đỉnh cẩm thạch và trụ sở các tập đoàn lớn trên sườn núi phía Bắc. An ninh chặt, cấm tuyệt đối Modified Link.",
    transit: "Tuyến cáp cao tầng từ Midtown · Khách tạm rời đi trước 23:00.",
    subSpots: [
      { code: "AUR-01", name: "Tháp Kính Ardent", role: "Trụ sở tập đoàn & điều phối công nghệ", x: 52, y: 16 },
      { code: "AUR-02", name: "Đại Sảnh Hiến Chương", role: "Hành chính tối cao NCC & FCO", x: 61, y: 18 },
      { code: "AUR-04", name: "The Stray Spire Tea-Lounge", role: "Quán trà hữu cơ kín đáo rìa Nam", x: 63, y: 25 },
      { code: "AUR-05", name: "Thang Máy Cao Tốc Bắc–Trung", role: "Cửa ngõ duy nhất nối từ Midtown", x: 56, y: 29 },
      { code: "AUR-08", name: "Trạm Cáp Bảo Trì Vùng Đệm", role: "Tuyến kỹ thuật trụ khiên khí quyển", x: 68, y: 28 },
    ],
  },
  {
    id: "midtown",
    name: "Midtown",
    label: "Midtown · Grand Harbor",
    altitude: "+650m",
    color: "#00E5FF",
    x: 58,
    y: 40,
    summary: "Trung tâm hành chính và cảng mưa rực sáng neon cyan–magenta bao quanh vịnh chính. Nơi đặt BDC HQ và Viện Hale.",
    transit: "Tuyến tàu điện Metro nội đô 10 Cr/lượt · Chốt đêm MID-07.",
    subSpots: [
      { code: "MID-01", name: "Trụ Sở BDC HQ", role: "Giám sát hồ sơ & đồng bộ thời gian", x: 55, y: 35 },
      { code: "MID-02", name: "Viện Thần Kinh Hale", role: "Khám giấc ngủ & chỉnh Neural Load", x: 64, y: 37 },
      { code: "MID-03", name: "Kho Lưu Trữ Đô Thị", role: "Phục chế sổ giấy & băng từ vật lý", x: 51, y: 41 },
      { code: "MID-04", name: "Ga Trung Tâm Grand Harbor", role: "Siêu nút giao 3 tầng tàu điện", x: 60, y: 44 },
      { code: "MID-07", name: "Cầu Vượt Midtown–Underline", role: "Chốt chuyển tầng & soi hành lý đêm", x: 53, y: 47 },
      { code: "MID-10", name: "Buồng Quang Học Công Cộng", role: "Cổng vào The Ether cho người Unlinked", x: 65, y: 45 },
    ],
  },
  {
    id: "underline",
    name: "Underline",
    label: "Underline · Tầng ngầm B-12",
    altitude: "-120m",
    color: "#FF5E1A",
    x: 47,
    y: 52,
    summary: "Mạng lưới hẻm đêm, chợ linh kiện và quán bar analog nằm ngay bên dưới kết cấu cầu cảng Midtown.",
    transit: "Lối xuống thang bộ và thang hàng gần bến cảng · Chạy 24/24.",
    subSpots: [
      { code: "UND-02", name: "Chợ Linh Kiện Cầu Ngầm", role: "Phần cứng tái chế & thiết bị analog", x: 44, y: 48 },
      { code: "UND-03", name: "Hẻm Mì Đêm", role: "Ẩm thực bình dân & giao điểm xuyên tầng", x: 51, y: 53 },
      { code: "UND-04", name: "Cửa Hầm Xuyên Biển & Bến Hàng", role: "Logistics xuyên vịnh & kho ngầm", x: 54, y: 59 },
      { code: "UND-06", name: "Xưởng Cấy Ghép Đèn Hổ Phách", role: "Sửa cơ khí & y tế ngoài luồng", x: 40, y: 56 },
      { code: "UND-07", name: "Bar Analog Static 404", role: "Nhạc analog & sàn tin đồn tầng ngầm", x: 46, y: 59 },
    ],
  },
  {
    id: "zero",
    name: "Zero District",
    label: "Zero District · Vành đai 2179",
    altitude: "0m · Mất sóng",
    color: "#7C7A8A",
    x: 78,
    y: 58,
    isZeroPin: true,
    summary: "Mũi đất bị cô lập phía Đông Nam chìm trong bóng tối, tháp lưu trữ bỏ hoang và thảm cỏ tím nhợt ngoài tầm phủ sóng EVE.",
    transit: "Xuồng rìa vịnh 80–150 Cr · Vùng đệm mở 06:00–20:00.",
    subSpots: [
      { code: "ZRO-02", name: "Vành Đai Rào Chắn Ngoại Vi", role: "Ranh giới mất sóng & drone quét 40p", x: 71, y: 53 },
      { code: "ZRO-03", name: "Bến Tàu Gió Rìa Vịnh", role: "Cầu cảng hoang ngoài tầm nghe lén", x: 73, y: 62 },
      { code: "ZRO-06", name: "Lán Thu Hái Thực Vật", role: "Trạm tiếp tế hợp pháp ngoài rào", x: 82, y: 52 },
      { code: "ZRO-07", name: "Hải Đăng Tắt Sóng Tây Nam", role: "Đài ngắm sao thật không lọc khí quyển", x: 83, y: 65 },
    ],
  },
  {
    id: "ether",
    name: "The Ether",
    label: "The Ether · Nút kết nối số",
    altitude: "∞ · Lớp số",
    color: "#A855F7",
    x: 37,
    y: 31,
    summary: "Tầng thực tại ảo chồng lấp lên thành phố, nơi công dân có Neural Link và các ECHO giao tiếp không trọng lực.",
    transit: "Truy cập trực tiếp bằng chip hoặc qua buồng quang học MID-10.",
    subSpots: [
      { code: "ETH-03", name: "Quảng Trường Giao Thức", role: "Làm việc từ xa & gặp gỡ ECHO công cộng", x: 32, y: 27 },
      { code: "ETH-04", name: "Hành Lang Dữ Liệu Tầng Trung", role: "Bản sao số lưu trữ & thư viện mạng", x: 41, y: 26 },
      { code: "ETH-05", name: "Chợ Dữ Liệu Xám", role: "Nút định tuyến ẩn & tin đồn mạng", x: 31, y: 37 },
      { code: "ETH-06", name: "Văn Phòng Xác Minh ECHO", role: "Cấp mã danh tính số & kiểm duyệt", x: 42, y: 36 },
    ],
  },
];

export const LINK_MODES = [
  {
    id: "Standard",
    label: "Standard",
    subtitle: "HUD số · Đồng bộ mượt",
    hudStatus: "SYNC: OK · MID-05 · Neural Load 1/5 · Gió vịnh 17°C",
    hudTag: "NL-3.1 · SYNCED",
    accent: "#00E5FF",
    isAnalog: false,
    telemetry: {
      signalPct: 98,
      signalText: "98% · ỔN ĐỊNH",
      latencyText: "12ms",
      loadPct: 20,
      loadText: "1/5 · THẤP",
    },
    pros: [
      "Ngủ chỉ 1–2 giờ/đêm, vào The Ether tức thì",
      "Thanh toán Credits & nhận tin mọi nơi",
      "Được phép lên Aurelia bằng vé thông hành",
    ],
    cons: [
      "Nằm trọn dưới radar giám sát của BDC",
      "Tích tụ Neural Load khi gặp vùng nhiễu sóng",
      "Dễ bị gắn cờ từ xa nếu Heat tăng cao",
    ],
  },
  {
    id: "Outdated",
    label: "Outdated",
    subtitle: "Đời cũ · Trễ nhịp nhẹ",
    hudStatus: "PING: 420ms · Đang đồng bộ lại... [Cảnh báo ấm gáy]",
    hudTag: "NL-1.8 · LATENCY",
    accent: "#FFD166",
    isAnalog: false,
    telemetry: {
      signalPct: 62,
      signalText: "62% · CHẬP CHỜN",
      latencyText: "420ms",
      loadPct: 60,
      loadText: "3/5 · ẤM GÁY",
    },
    pros: [
      "Chi phí rẻ, phổ biến với sinh viên & lao động",
      "Hòa nhập tự nhiên tại Midtown và tầng ngầm",
      "Đôi khi bắt được vệt log trễ hiếm gặp",
    ],
    cons: [
      "Quá nhiệt nhẹ sau gáy khi dùng dài giờ",
      "Trễ kết nối The Ether vào giờ cao điểm",
      "Hạn chế vào khu phân tầng bảo mật cao",
    ],
  },
  {
    id: "Modified",
    label: "Modified",
    subtitle: "Bẻ khóa · Chặn định vị",
    hudStatus: "MASK: ON // ERR-404 · Chặn truy vết tầng ngầm",
    hudTag: "NL-3.1* · MASKED",
    accent: "#FF2E93",
    isAnalog: false,
    telemetry: {
      signalPct: 84,
      signalText: "MASKED · 404",
      latencyText: "ERR-404",
      loadPct: 80,
      loadText: "4/5 · QUÁ TẢI",
    },
    pros: [
      "Chặn quét trực tiếp từ cổng BDC thông thường",
      "Giao dịch tự do tại chợ đen Underline",
      "Tương thích phần cứng lậu & lọc sóng 404Hz",
    ],
    cons: [
      "Cấm tuyệt đối vào Aurelia — báo động cổng",
      "Đau đầu & nhiễu thị giác RGB khi thiếu bảo trì",
      "Phạt nặng nếu lộ diện qua chốt đêm MID-07",
    ],
  },
  {
    id: "Unlinked",
    label: "Unlinked",
    subtitle: "Analog · Không cấy chip",
    hudStatus: "Sổ giấy #04 · 22:15 · Tiền mặt: 520 Cr · Không có tín hiệu số.",
    hudTag: "ANALOG · CHARTER 2118",
    accent: "#A33D0B",
    isAnalog: true,
    paperMeta: {
      docNo: "HỒ SƠ GIẤY #04",
      stamp: "EXEMPT · 2118",
    },
    pros: [
      "Miễn nhiễm 100% Neural Load & quét sóng từ xa",
      "Hợp pháp hoàn toàn theo Hiến chương 2118",
      "Sổ tay vật lý nằm ngoài tầm đọc hệ thống",
    ],
    cons: [
      "Dùng tiền mặt, thẻ giấy và sổ ghi chép tay",
      "Vào The Ether phải thuê buồng quang MID-10",
      "Không nhận tin nhắn thần kinh từ xa",
    ],
  },
];

export const CAST_DOSSIERS = [
  {
    id: "adrian",
    name: "Adrian Voss",
    shortName: "Adrian",
    cardCode: "MID-BDC-0419",
    registryNo: "BDC-MID-21580419",
    idClass: "CIV-2",
    clearanceLabel: "BDC / SENIOR",
    clearanceBars: 4,
    bornDisplay: "2158",
    sexCode: "M",
    linkStatus: "Standard",
    linkBanner: "// NEURAL LINK: STANDARD //",
    linkGen: "NL-3.1",
    linkStateLabel: "SYNCED",
    accessMap: { AUR: "pass", MID: "ok", UND: "ok", ETH: "ok" },
    role: "Điều tra viên cấp cao BDC",
    district: "Midtown",
    homeId: "MID-01",
    residenceLabel: "MID-06 · Midtown",
    color: "#00E5FF",
    neon1: "#00E5FF",
    neon2: "#3B82F6",
    portrait: "../assets/images/characters/adrian_portrait.webp",
    publicNote: "Điều tra viên cấp cao thuộc Cục Liên Tục Số (BDC), phụ trách rà soát sai lệch dữ liệu liên phân khu. Hồ sơ công vụ đạt chuẩn kỷ luật tuyệt đối, không ghi nhận vi phạm quy trình.",
    redactedBars: [
      "Nguyên nhân thực sự gia nhập BDC và phần hồ sơ lưu trữ bị khóa",
      "Những ghi chép cá nhân nằm ngoài hệ thống đồng bộ công vụ",
    ],
  },
  {
    id: "kael",
    name: "Kael",
    shortName: "Kael",
    cardCode: "UND-404-NULL",
    registryNo: "BDC-UND-UNREG404",
    idClass: "CIV-3",
    clearanceLabel: "UND / UNREG",
    clearanceBars: 2,
    bornDisplay: "2161",
    sexCode: "M",
    linkStatus: "Modified",
    linkBanner: "// NEURAL LINK: STANDARD* //",
    linkGen: "NL-3.1*",
    linkStateLabel: "MASKED",
    accessMap: { AUR: "no", MID: "ok", UND: "ok", ETH: "ok" },
    role: "Kỹ thuật viên & môi giới ký ức ngầm",
    district: "Underline",
    homeId: "UND-01",
    residenceLabel: "UND-01 · Underline",
    color: "#FF5E1A",
    neon1: "#FF5E1A",
    neon2: "#00FFA3",
    portrait: "../assets/images/characters/kael_portrait.webp",
    publicNote: "Nhân sự kỹ thuật tự do hoạt động tại khu vực tầng dưới, không đăng ký họ gia đình trên hệ thống cư trú chuẩn. Mức độ tuân thủ giám sát: thấp; thường xuyên xuất hiện tại các nút mất sóng.",
    redactedBars: [
      "Lý do tự xóa họ cũ và giai đoạn gián đoạn hồ sơ cư trú",
      "Ranh giới thật phía sau thái độ bất cần khi tiếp xúc",
    ],
  },
  {
    id: "lucien",
    name: "Lucien Ardent",
    shortName: "Lucien",
    cardCode: "AUR-ARD-0001",
    registryNo: "BDC-AUR-21590001",
    idClass: "TIER-A",
    clearanceLabel: "TIER-A / ARDENT",
    clearanceBars: 5,
    bornDisplay: "2159",
    sexCode: "M",
    linkStatus: "Standard",
    linkBanner: "// NEURAL LINK: SOVEREIGN //",
    linkGen: "NL-4.0",
    linkStateLabel: "SYNCED",
    accessMap: { AUR: "ok", MID: "ok", UND: "ok", ETH: "ok" },
    role: "Giám đốc Chiến lược Ardent Corp",
    district: "Aurelia",
    homeId: "AUR-01",
    residenceLabel: "AUR-07 · Aurelia",
    color: "#FFD166",
    neon1: "#FFD166",
    neon2: "#FF2E93",
    portrait: "../assets/images/characters/lucien_portrait.webp",
    publicNote: "Giám đốc Chiến lược thuộc Ardent Corp, hạng cư trú cấp cao tại Aurelia. Mọi chỉ số hiệu suất và lịch trình công khai đều đạt mức tối ưu theo tiêu chuẩn tập đoàn.",
    redactedBars: [
      "Những biến cố bị cắt bỏ khỏi tiểu sử công khai của gia tộc",
      "Khía cạnh cá nhân chưa từng xuất hiện trên bất kỳ bàn đàm phán nào",
    ],
  },
  {
    id: "vincent",
    name: "Vincent Hale",
    shortName: "Vincent",
    cardCode: "MID-MED-8820",
    registryNo: "BDC-MID-21578820",
    idClass: "CIV-2",
    clearanceLabel: "MED / INSTITUTE",
    clearanceBars: 4,
    bornDisplay: "2157",
    sexCode: "M",
    linkStatus: "Standard",
    linkBanner: "// NEURAL LINK: CLINICAL //",
    linkGen: "NL-3.1",
    linkStateLabel: "SYNCED",
    accessMap: { AUR: "pass", MID: "ok", UND: "ok", ETH: "ok" },
    role: "Bác sĩ thần kinh Viện Hale",
    district: "Midtown",
    homeId: "MID-02",
    residenceLabel: "MID-02 · Midtown",
    color: "#10B981",
    neon1: "#10B981",
    neon2: "#00E5FF",
    portrait: "../assets/images/characters/vincent_portrait.webp",
    publicNote: "Nghiên cứu viên thần kinh học trực thuộc Viện Hale, được cấp phép can thiệp lâm sàng bậc cao. Đánh giá hài lòng từ đối tượng tiếp nhận luôn duy trì ở mức tuyệt đối.",
    redactedBars: [
      "Cái giá cá nhân sau những phiên làm việc kéo dài qua nửa đêm",
      "Những bản lưu lâm sàng bị giới hạn quyền truy cập tại Midtown",
    ],
  },
  {
    id: "soren",
    name: "Soren Vale",
    shortName: "Soren",
    cardCode: "ETH-ECHO-07X",
    registryNo: "EVE-ETH-V07X-ALT",
    idClass: "ECHO-V",
    clearanceLabel: "ECHO / AUTONOMOUS",
    clearanceBars: 3,
    bornDisplay: "REG. ECHO",
    sexCode: "M",
    linkStatus: "Standard",
    linkBanner: "// RECOGNIZED ECHO // V07X //",
    linkGen: "CORE-V",
    linkStateLabel: "SYNCED",
    accessMap: { AUR: "pass", MID: "ok", UND: "ok", ETH: "ok" },
    role: "ECHO độc lập · Tầng số The Ether",
    district: "The Ether",
    homeId: "ETH-02",
    residenceLabel: "ETH-02 · The Ether",
    color: "#A855F7",
    neon1: "#A855F7",
    neon2: "#F472B6",
    portrait: "../assets/images/characters/soren_portrait.webp",
    publicNote: "Thực thể ECHO được công nhận tình trạng tự chủ có điều kiện, hoạt động quanh vùng đệm The Ether – Midtown. Đang nằm trong danh sách theo dõi định kỳ của bộ phận kiểm nghiệm.",
    redactedBars: [
      "Hồ sơ rà soát treo lơ lửng tại phân khu kiểm nghiệm The Ether",
      "Phần lưu trữ cá nhân được tách biệt hoàn toàn khỏi mạng lưới chuẩn",
    ],
  },
];

export const MYSTERY_SCRAPS = [
  {
    id: "scrap-a",
    code: "MẢNH #01",
    recoveredFrom: "GIẤY KẺ NGANG · MỰC XANH NHẠT",
    diaryLabel: "GIẤY KẺ NGANG · MỰC XANH NHẠT",
    miniCaption: "Hai chấm chì trên gương",
    burnVariant: "v1",
    tiltDeg: -4.2,
    sketchCaption: "Vài nét chì mờ vẽ vội trên góc giấy kẻ ngang",
    sketchSvg: `<svg viewBox="0 0 260 155" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
      <rect x="38" y="18" width="126" height="114" rx="2" stroke="#3a4861" stroke-width="1.8" opacity="0.72"/>
      <path d="M101 18 L101 132 M38 74 L164 74" stroke="#3a4861" stroke-width="1.15" opacity="0.46"/>
      <circle cx="84" cy="48" r="2.2" fill="#2b241d" opacity="0.78"/>
      <circle cx="118" cy="48" r="2.2" fill="#2b241d" opacity="0.78"/>
      <path d="M88 55 Q101 63 114 55" stroke="#2b241d" stroke-width="1.2" stroke-dasharray="2 2" opacity="0.42"/>
      <path d="M54 114 C51 101 56 91 59 100 C60 88 67 86 67 99 C70 89 76 92 74 105 C79 97 84 102 79 113 C82 120 75 128 66 128 C56 128 51 121 54 114 Z" stroke="#3a4861" stroke-width="1.3" opacity="0.42" fill="rgba(58,72,97,0.06)"/>
      <path d="M122 114 C119 101 124 91 127 100 C128 88 135 86 135 99 C138 89 144 92 142 105 C147 97 152 102 147 113 C150 120 143 128 134 128 C124 128 119 121 122 114 Z" stroke="#3a4861" stroke-width="1.3" opacity="0.34" fill="rgba(58,72,97,0.05)"/>
      <path d="M188 26 L236 26" stroke="#2b241d" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M212 26 L212 44 C212 50 205 52 205 46" stroke="#8d3b2c" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M204 72 L220 72 M207 82 L217 82" stroke="#3a4861" stroke-width="1.1" stroke-dasharray="2 3" opacity="0.38"/>
    </svg>`,
    fragments: [
      "Hồi nhỏ tôi lấy bút chì chấm hai vết mờ lên gương để tập cười cho cân. Lớn rồi không cần vết chì nữa—ai gặp cũng khen tôi dịu dàng.",
      "Nhà từng có một tiếng cười rất giòn, nhưng người lớn mang nó đi xa vào một buổi sáng lặng gió, rồi tháo luôn chiếc chuông ngoài hiên cho đỡ ồn. Đêm ấy tôi áp cả hai bàn tay lên cửa kính rất lâu, vậy mà mặt kính vẫn khô ráo, trong veo.",
      "Sau này tôi quen giữ hộ những thứ khiến người khác khó ngủ. Lạ ở chỗ, ai nhờ xong cũng quay lưng đi rất nhẹ—chỉ có tay tôi là cứ lạnh thêm một bậc.",
    ],
    signatureQuote:
      "Uống hết ly nước ấm này rồi nghỉ đi, những thứ khiến em bất an tôi đều đã thu xếp ổn thỏa cả rồi. Em không cần cố nhớ xem trước đây mình từng sống thế nào đâu—từ giờ trở đi, cứ để tôi chăm là đủ.",
  },
  {
    id: "scrap-b",
    code: "MẢNH #02",
    recoveredFrom: "GIẤY CHÉP TAY · MÉP HƠI QUĂN",
    diaryLabel: "GIẤY CHÉP TAY · MÉP HƠI QUĂN",
    miniCaption: "Mép giấy quăn vì nóng",
    burnVariant: "v2",
    tiltDeg: 3.1,
    sketchCaption: "Nét mực mảnh đều tăm tắp, trừ một góc mép quăn lại vì sức nóng",
    sketchSvg: `<svg viewBox="0 0 260 155" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
      <path d="M32 36 L166 36 M32 54 L158 54 M32 72 L134 72 M32 90 L146 90 M32 108 L122 108 M32 126 L104 126" stroke="#3a4861" stroke-width="1.2" opacity="0.38" stroke-linecap="round"/>
      <path d="M26 116 C64 82 98 130 132 82 C152 54 178 44 192 74 C202 94 174 114 158 94 C142 74 168 42 208 58 C224 64 232 74 238 84" stroke="#2b241d" stroke-width="3.1" stroke-linecap="round" opacity="0.82"/>
      <path d="M26 116 C64 82 98 130 132 82" stroke="#3a4861" stroke-width="1" stroke-linecap="round" opacity="0.46"/>
      <path d="M204 134 C198 122 212 114 206 100 M218 138 C212 124 226 116 220 102 M232 132 C227 120 238 114 233 102" stroke="#b67c2c" stroke-width="1.4" stroke-linecap="round" opacity="0.72"/>
      <path d="M188 144 C210 130 228 118 244 98" stroke="#8d3b2c" stroke-width="1.6" stroke-dasharray="4 3" opacity="0.68"/>
      <path d="M214 146 C228 138 238 126 246 112" stroke="#8d3b2c" stroke-width="1.2" opacity="0.52"/>
    </svg>`,
    fragments: [
      "Lần đầu nghe người ta nhắc đến mình, giọng họ nhẹ bẫng: “Hỏng thì lau đi viết lại, có gì đâu.” Lúc ấy tôi chẳng thấy giận—tôi còn chưa hiểu rõ cảm giác tổn thương là như thế nào.",
      "Sau này có người đưa cho tôi một dải lụa tối màu, dặn rằng thứ không đổi ra giá trị được mới đáng giữ. Nhưng trí nhớ của người ấy cạn dần qua từng buổi sáng, cho đến hôm họ nhìn tôi mỉm cười lịch sự như gặp khách lạ. Tôi đứng im ngoài hiên, hai lòng bàn tay tự dưng nóng rực lên đến mức làm quăn cả mép giấy.",
      "Từ đó tôi hay lén chép lại những chuyện chẳng ai cần bằng mực thật. Thứ gì không kịp in xuống giấy, mai này biết đâu chẳng còn ai tin là nó từng ở đây.",
    ],
    signatureQuote:
      "Tôi không tin vào những thứ dễ bị lau sạch. Thế nên em đừng chỉ lướt qua đời tôi như một người khách—hãy để tôi ở cạnh đủ lâu, len vào từng thói quen nhỏ nhất của em, để dù mai này có ai đó xóa tên tôi khỏi trí nhớ mọi người, em vẫn thấy thiếu một chỗ trống không ai lấp nổi.",
  },
  {
    id: "scrap-c",
    code: "MẢNH #03",
    recoveredFrom: "MẶT SAU GIẤY CŨ · MỰC HƠI LOANG",
    diaryLabel: "MẶT SAU GIẤY CŨ · MỰC HƠI LOANG",
    miniCaption: "Đêm mưa sau song sắt",
    burnVariant: "v3",
    tiltDeg: -2.4,
    sketchCaption: "Nét bút vội bị loang nhẹ dưới vài vệt nước mưa đã khô",
    sketchSvg: `<svg viewBox="0 0 260 155" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
      <path d="M24 22 L16 44 M54 16 L46 42 M92 24 L82 50 M134 18 L126 44 M178 26 L170 50 M222 18 L214 44" stroke="#3a4861" stroke-width="1.25" stroke-linecap="round" opacity="0.48"/>
      <path d="M18 32 L144 32 M18 128 L144 128" stroke="#2b241d" stroke-width="2" stroke-linecap="round"/>
      <path d="M36 32 L36 128 M58 32 L58 128 M80 32 L80 128 M102 32 L102 128 M124 32 L124 128" stroke="#2b241d" stroke-width="1.9" opacity="0.82"/>
      <path d="M72 80 L94 80" stroke="#8d3b2c" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M174 88 C168 72 186 64 180 48 M192 92 C186 76 204 68 198 52 M210 88 C204 74 220 66 214 54" stroke="#b67c2c" stroke-width="1.5" stroke-linecap="round" opacity="0.68"/>
      <rect x="168" y="102" width="58" height="24" rx="2" stroke="#3a4861" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.62"/>
      <path d="M18 138 L242 138" stroke="#3a4861" stroke-width="1.1" opacity="0.32"/>
    </svg>`,
    fragments: [
      "Hồi nhỏ tôi thích nhất mùi nồi nước dùng sôi sùng sục ngoài hiên mỗi tối, cạnh những bàn tay thô ráp mà ấm sực. Tôi từng tưởng nắm chặt đến thế thì chẳng thể nào buông ra được.",
      "Thế rồi một đêm mưa lớn, tiếng ồn trên cao nuốt chửng cả giọng tôi gọi; cánh cửa sắt không nhích lấy một phân. Sau này có người hứa chia đôi nửa ổ bánh mì, nhưng sáng ra chỉ còn khoảng trống lạnh ngắt bên cạnh.",
      "Giờ cứ trời trở ẩm là cánh tay trái tôi lại tê buốt khó chịu. Còn hễ ai thề thốt ngọt quá, tai tôi cứ ong lên, mắt cũng thấy chói—chắc tại ở đây lời hứa rẻ hơn cả nước mưa.",
    ],
    signatureQuote:
      "Cửa không khóa, muốn về lúc nào cứ tự nhiên—tôi không giữ ai bao giờ. Chỉ là ngoài kia mưa vẫn rát mặt lắm, áo khoác em còn ẩm nguyên kia kìa. Ngồi yên đấy nán lại thêm mười phút đi, chờ ngớt hẳn rồi muốn đi đâu thì đi.",
  },
  {
    id: "scrap-d",
    code: "MẢNH #04",
    recoveredFrom: "TỜ GẤP TƯ · NẾP SỜN TRẮNG",
    diaryLabel: "TỜ GẤP TƯ · NẾP SỜN TRẮNG",
    miniCaption: "Mẩu giấy không đề tên",
    burnVariant: "v4",
    tiltDeg: 4.0,
    sketchCaption: "Nét chì ngay ngắn, gấp đi gấp lại đến trắng cả nếp giấy",
    sketchSvg: `<svg viewBox="0 0 260 155" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
      <rect x="28" y="18" width="76" height="114" rx="2" stroke="#3a4861" stroke-width="1.6" opacity="0.62"/>
      <path d="M92 64 L92 86" stroke="#3a4861" stroke-width="2" stroke-linecap="round" opacity="0.58"/>
      <g transform="rotate(-5 66 56)">
        <rect x="44" y="34" width="44" height="40" fill="rgba(182,124,44,0.16)" stroke="#b67c2c" stroke-width="1.5"/>
        <circle cx="66" cy="39" r="2.1" fill="#8d3b2c"/>
        <path d="M51 52 L81 52 M51 59 L75 59 M51 66 L67 66" stroke="#2b241d" stroke-width="1.1" opacity="0.46"/>
      </g>
      <path d="M126 112 L236 112" stroke="#2b241d" stroke-width="1.5" opacity="0.72"/>
      <path d="M150 82 C150 108 212 108 212 82 Z" stroke="#2b241d" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M156 82 L206 82" stroke="#2b241d" stroke-width="1.35"/>
      <path d="M166 72 C163 62 172 58 168 48 M181 70 C178 58 187 54 183 42 M196 72 C193 62 202 58 198 48" stroke="#b67c2c" stroke-width="1.5" stroke-linecap="round" opacity="0.76"/>
      <path d="M126 134 L148 134 L152 126 L156 140 L160 134 L182 134 L186 126 L190 140 L194 134 L216 134 L220 126 L224 140 L228 134 L238 134" stroke="#8d3b2c" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/>
    </svg>`,
    fragments: [
      "Tuổi thơ tôi phần lớn là những mẩu giấy ngắn dán trên cánh cửa lạnh: “Nhớ mang áo mưa”, “Tắt bếp rồi hãy đi”.",
      "Tối mưa năm đó, bữa ăn trên bếp vẫn còn bốc khói mà không còn ai gọi tôi xuống nữa. Sáng hôm sau tôi dậy sớm hơn hai mươi phút, chỉnh cổ áo thật phẳng rồi ra khỏi nhà đúng giờ—không dám nhăn mặt lấy một cái.",
      "Lớn lên tôi có thói quen ghi lại vài chuyện nhỏ mỗi đêm trước khi ngủ. Tôi nhớ ngày tháng và con số rất giỏi; chỉ ngại một sáng tỉnh dậy, đầu óc vẫn nhớ rõ gương mặt một người, còn trong ngực thì chỉ có tiếng đập quá đều đặn—không đau, cũng chẳng ấm.",
    ],
    signatureQuote:
      "Súp còn trên bếp, ăn nóng đi rồi tôi đưa về. Sáng mai đi làm nhớ mặc thêm áo ấm. Tối về muộn cứ gọi… tôi chưa ngủ đâu.",
  },
  {
    id: "scrap-e",
    code: "MẢNH #05",
    recoveredFrom: "TRANG XÉ RỜI · GÓC CÓ VẾT XÁM",
    diaryLabel: "TRANG XÉ RỜI · GÓC CÓ VẾT XÁM",
    miniCaption: "Mặt trời vàng còn tro",
    burnVariant: "v5",
    tiltDeg: -3.3,
    sketchCaption: "Nét sáp màu trẻ con bị xé rời, một góc bám lớp tro xám",
    sketchSvg: `<svg viewBox="0 0 260 155" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
      <circle cx="72" cy="52" r="21" stroke="#b67c2c" stroke-width="2.4" stroke-dasharray="4 2.5" fill="rgba(182,124,44,0.12)" opacity="0.88"/>
      <path d="M72 20 L73 10 M72 84 L71 95 M40 52 L29 51 M104 52 L116 54 M49 29 L41 21 M95 29 L104 20 M49 75 L41 84 M95 75 L103 83" stroke="#b67c2c" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M18 142 L118 82 L134 62 L198 28 L234 12" stroke="#2b241d" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>
      <path d="M118 82 L132 90 M162 46 L150 38 M198 28 L210 34" stroke="#2b241d" stroke-width="1.05" opacity="0.48"/>
      <path d="M158 128 L158 76 L192 76 M158 102 L196 102 L196 128" stroke="#3a4861" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.56"/>
      <ellipse cx="216" cy="86" rx="5" ry="9" stroke="#2b241d" stroke-width="1.5"/>
      <path d="M216 95 L216 128" stroke="#2b241d" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M190 148 C206 132 222 122 246 108 L246 148 Z" fill="rgba(48,38,32,0.22)" stroke="#5c4938" stroke-width="1.1" opacity="0.65"/>
    </svg>`,
    fragments: [
      "Có một buổi sáng, người thân nhất của tôi mỉm cười rất đẹp rồi hỏi xem đứa trẻ tay dính bùn này là con nhà ai. Mấy tuần sau, người ngồi đối diện bàn ăn cũng thôi không làm rơi thìa nữa—lưng thẳng tắp, còn mắt thì trong veo như nhìn xuyên qua một chiếc ghế trống.",
      "Tôi từng lén vẽ một mặt trời màu vàng nguệch ngoạc, nhưng chưa kịp khô mực đã bị đem đốt sạch. Tôi không khóc, chỉ giấu sau lưng một mảnh kính nhỏ. Lúc nó cứa vào lòng bàn tay, ít ra cảm giác nóng rát ấy không hề giả dối.",
      "Lớn rồi, mỗi khi mọi thứ xung quanh sạch sẽ và ngay ngắn đến ngộp thở, đầu ngón cái tôi vẫn vô thức ấn vào vết sẹo cũ ấy—chỉ để chắc rằng mình chưa biến thành một bức tượng biết cười.",
    ],
    signatureQuote:
      "Cả đời tôi bị dạy phải gọt giũa mọi thứ sao cho hoàn hảo không tì vết. Chỉ riêng với em, tôi chẳng muốn sửa lấy một nét nào—cứ để em làm sai số duy nhất trong đời tôi đi, được không?",
  },
];

export const HEAT_LEVELS = [
  {
    level: 0,
    tier: "calm",
    label: "Cấp 0 · Bình thường",
    color: "#00FFA3",
    desc: "Bạn chỉ là một công dân bình thường giữa biển người Midtown hoặc tầng ngầm.",
    msg: "Chủ nhà container UND-08: \"Tiền thuê tuần này đến hạn tối thứ Sáu nhé.\"",
  },
  {
    level: 1,
    tier: "calm",
    label: "Cấp 1 · Đời thường",
    color: "#00E5FF",
    desc: "Vài biên lai nhỏ và ánh mắt liếc qua từ trạm kiểm soát hành chính.",
    msg: "Biên lai chốt MID-07: Kiểm tra hành lý thông thường. Phí giữ băng trễ: 20 Cr.",
  },
  {
    level: 2,
    tier: "watch",
    label: "Cấp 2 · Dằn mặt ngầm",
    color: "#FFD166",
    desc: "Các dịch vụ quen thuộc bỗng trục trặc đúng lúc bạn bắt đầu hỏi quá nhiều.",
    msg: "Thông báo tự động: Ví Credits tạm đóng băng xác minh 48 giờ. Bậc thông hành tạm hạ.",
  },
  {
    level: 3,
    tier: "audit",
    label: "Cấp 3 · Bắt đầu truy vết",
    color: "#FF5E1A",
    desc: "Những lá thư không ký tên và buổi hẹn \"tự nguyện\" xuất hiện đúng lịch trình của bạn.",
    msg: "Thư không ghi tên người gửi: \"Mời bạn tham gia buổi trị liệu giấc ngủ tự nguyện tối nay.\"",
  },
  {
    level: 4,
    tier: "danger",
    label: "Cấp 4 · Toan tính cấp cao",
    color: "#FF2E93",
    desc: "Dữ liệu quá khứ bắt đầu bị sửa ngầm; người quen có thể trở nên lạ lẫm hoặc im lặng.",
    msg: "Cảnh báo hệ thống: Hồ sơ cá nhân xuất hiện log chỉnh sửa bất thường tại BDC. Có người đang bám theo.",
  },
  {
    level: 5,
    tier: "critical",
    label: "Cấp 5 · Cờ đỏ sinh tử",
    color: "#FF1744",
    desc: "Toàn bộ mạng giám sát chuyển sang truy tìm liên phân khu. Mọi lựa chọn đều để lại vết hằn.",
    msg: "CỜ ĐỎ LIÊN PHÂN KHU: Lệnh truy tìm ngầm kích hoạt. Chuẩn bị đánh lạc hướng hoặc rời khỏi khu vực!",
  },
];

export const LIVING_RULES = [
  {
    id: "r1",
    num: "01",
    tag: "LUẬT VẬT LÝ",
    pinColor: "cyan",
    tiltDeg: -1.4,
    featured: false,
    title: "Công nghệ & cái giá đánh đổi",
    body: "Ở Nocturne không có gì miễn phí. Neural Link giúp bạn ngủ 1–2 giờ/đêm, thanh toán nhanh và vào The Ether, nhưng luôn tích tụ Neural Load và nằm dưới radar giám sát. Sống Unlinked (Hiến chương 2118) giúp bạn sạch sóng tuyệt đối, đổi lại phải tự xoay xở bằng tiền mặt, sổ giấy và buồng quang công cộng.",
    callout: "Tiện nghi số = Dấu vết · Sạch sóng = Tự xoay xở",
    linkSummary: "Luật 01 nối tới [02 Sáng tạo công nghệ] (mọi đồ tự chế đều phải tuân vật lý 2189) và [03 Credits] (chọn chip hay tiền mặt quyết định dấu vết).",
  },
  {
    id: "r2",
    num: "02",
    tag: "SÁNG TẠO MC",
    pinColor: "amber",
    tiltDeg: 1.1,
    featured: false,
    title: "Tự do sáng tạo công nghệ — nhưng phải có giới hạn",
    body: "Bạn hoàn toàn được tự do sáng tạo thiết bị tự chế, phần mềm lậu, cấy ghép cá nhân hay năng lực kỹ thuật riêng cho MC trong khung năm 2189. Tuy nhiên, mọi công nghệ tạo ra đều bắt buộc có giới hạn, nhược điểm hoặc cái giá thực tế (hao pin/linh kiện, quá nhiệt, dễ lộ sóng BDC, phạm vi hẹp…).",
    callout: "Tự soạn giới hạn → thế giới tôn trọng · Bỏ trống / tạo đồ “toàn năng” → hệ thống tự động áp giới hạn & hậu quả lên bạn.",
    linkSummary: "Luật 02 nối tới [01 Luật vật lý], [04 Heat] (đồ tự chế quá lộ sẽ hút truy vết) và [06 Trợ lý OOC] (nơi thử trước độ khả thi công nghệ).",
  },
  {
    id: "r3",
    num: "03",
    tag: "KINH TẾ SỐNG",
    pinColor: "amber",
    tiltDeg: -1.1,
    featured: false,
    title: "Kinh tế Credits & sổ tay tiền mặt",
    body: "Mọi bữa mì đêm, chuyến tàu, phòng trọ hay linh kiện chợ đen đều tính thật bằng Credits. Thanh toán qua Comm-Link nhanh gọn nhưng lưu lại lịch sử chi tiêu có thể bị truy xuất; trả tiền mặt và giữ biên lai giấy giúp bạn nằm ngoài tầm thống kê của thành phố.",
    callout: "Ví số dễ bị đóng băng · Tiền mặt khó truy vết",
    linkSummary: "Luật 03 nối tới [01 Phân hạng Link] và [04 Heat] (Heat tăng cao có thể khiến ví Credits bị đóng băng xác minh 48 giờ).",
  },
  {
    id: "r4",
    num: "04",
    tag: "TRUY VẾT",
    pinColor: "red",
    tiltDeg: 1.4,
    featured: false,
    title: "Heat 0 → 5 & hệ quả sống",
    body: "Bạn được tự do hỏi xoáy, nghe lỏm, đột nhập, thương lượng hay im lặng bước đi. Nocturne không chặn bạn bằng bức tường vô hình — thành phố phản hồi bằng thang truy vết Heat, từ một biên lai phạt nhỏ, dịch vụ trục trặc ngầm cho tới lệnh truy tìm liên phân khu.",
    callout: "Không tường vô hình · Mọi hành động đều có dư chấn",
    linkSummary: "Luật 04 nối tới [02 Công nghệ tự chế], [03 Kinh tế] và [05 Quyền tác giả] (mọi lựa chọn liều lĩnh đều mở ra nhánh thật, không chặn kịch bản).",
  },
  {
    id: "r5",
    num: "05",
    tag: "BẢN SẮC MC",
    pinColor: "cyan",
    tiltDeg: -1.2,
    featured: false,
    title: "Đa giới tính & quyền tác giả tuyệt đối",
    body: "MC có thể là Nữ, Nam, Phi nhị nguyên hoặc bất kỳ bản dạng nào bạn muốn — cư dân và các nhân vật chính phản ứng tự nhiên theo chuẩn mực xã hội thật của thế giới này. Bạn giữ toàn quyền định đoạt lời nói, hành động và kết cục của MC.",
    callout: "Hệ thống tuyệt đối không viết hộ lời thoại, suy nghĩ hay áp đặt tiểu sử lên bạn.",
    linkSummary: "Luật 05 nối tới [02 Tự do sáng tạo] và [06 Riêng tư tuyệt đối] (không gian nhập vai hoàn toàn thuộc về riêng bạn).",
  },
  {
    id: "r6",
    num: "06",
    tag: "★ QUAN TRỌNG · BẢO MẬT",
    pinColor: "emerald",
    tiltDeg: 0.6,
    featured: true,
    title: "Riêng tư tuyệt đối (BYOK) & Trợ lý OOC",
    body: "Chỉ duy nhất bạn mới thấy được cuộc trò chuyện của bản thân. Cẩm nang này mở hoàn toàn không cần đăng nhập hay API Key; khi vào game, khóa API và toàn bộ lịch sử hội thoại được mã hóa cục bộ ngay trên thiết bị của bạn (.nocsave) — không gửi qua bất kỳ máy chủ trung gian nào và không ai khác đọc được. Bất cứ lúc nào muốn thử tính khả thi của công nghệ tự chế hay kế hoạch đột nhập trước khi chơi thật, hãy hỏi Trợ Lý Thế Giới OOC.",
    callout: "CHỈ MÌNH BẠN THẤY · MÃ HÓA CỤC BỘ .NOCSAVE · CÓ TRỢ LÝ OOC ĐỒNG HÀNH",
    linkSummary: "★ Luật 06 là nền tảng an toàn nối thẳng tới [02 Thử độ khả thi công nghệ với Trợ lý OOC], [04 Lập kế hoạch né Heat] và [05 Không gian nhập vai riêng tư].",
  },
];

export const RULE_LINKS = [
  { from: "r1", to: "r2", tone: "amber" },
  { from: "r1", to: "r3", tone: "red" },
  { from: "r2", to: "r4", tone: "red" },
  { from: "r2", to: "r6", tone: "emerald" },
  { from: "r3", to: "r4", tone: "amber" },
  { from: "r4", to: "r5", tone: "red" },
  { from: "r5", to: "r6", tone: "emerald" },
  { from: "r4", to: "r6", tone: "amber" },
];
