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
    publicNote: "Điều tra viên cấp cao Cục Liên Tục Số (BDC). Kiệm lời, đúng giờ đến khắt khe, luôn mang theo cuốn sổ tay không mã vạch và chiếc đồng hồ cơ cũ chạy chậm đúng một giây.",
    redactedBars: [
      "Lý do thật sự gia nhập BDC và vết nứt sau lớp hồ sơ kỷ luật",
      "Những ghi chép riêng tư anh không bao giờ lưu trên mạng số",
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
    publicNote: "Kỹ thuật viên phần cứng và môi giới ký ức độc lập tại tầng ngầm. Không dùng họ, sống trên gác xưởng ngập mùi thiếc hàn, băng từ cũ và những dàn tổng hợp âm thanh analog.",
    redactedBars: [
      "Lý do anh bỏ lại họ cũ và những vết sẹo không bao giờ kể thật",
      "Khoảng lặng sau những câu đùa bất cần của tầng đáy",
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
    publicNote: "Giám đốc Chiến lược của Ardent Corp. Lịch thiệp đến từng khoảng dừng, sống giữa những tầng kính không tì vết của Aurelia nhưng lại giữ bên mình những cuốn sách in lệch trang và tách gốm men rạn.",
    redactedBars: [
      "Những điều bị cắt bỏ phía sau bức tường kính nhà Ardent",
      "Phần con người thật chưa từng xuất hiện trên bất kỳ bàn đàm phán nào",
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
    publicNote: "Bác sĩ nghiên cứu thần kinh tại Viện Hale. Giọng nói chậm rãi, giữ nụ cười ôn hòa sau những ca trực kéo dài, túi áo blouse thường có vài viên kẹo gừng và cuốn trinh thám giấy đã sờn gáy.",
    redactedBars: [
      "Cái giá thầm lặng phía sau những ca trị liệu kéo dài qua nửa đêm",
      "Sự thật về những biên bản bị khóa tại Viện Hale",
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
    publicNote: "Thực thể ECHO độc lập sống tại ranh giới The Ether và Midtown. Quan sát con người bằng sự thẳng thắn hiếm gặp, có thói quen nhặt lại những mẩu đồ vật và âm thanh mà thành phố cho là vô ích.",
    redactedBars: [
      "Hồ sơ rà soát treo lơ lửng tại tầng kiểm nghiệm The Ether",
      "Lý do anh chép tay mọi ký ức quý giá ra giấy thật ngoài tầm mạng lưới",
    ],
  },
];

export const MYSTERY_SCRAPS = [
  {
    id: "scrap-a",
    code: "MẢNH #A",
    recoveredFrom: "Lề trang giấy cũ · Mực nhòe nước lạnh",
    diaryLabel: "Nhật ký xé dở · Nét bút run tay",
    miniCaption: "Hai dấu tay áp lên kính lạnh",
    burnVariant: "v1",
    tiltDeg: -4.2,
    sketchCaption: "Vài nét chì mờ vẽ vội trên góc giấy còn ướt",
    sketchSvg: `<svg viewBox="0 0 260 155" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
      <rect x="44" y="18" width="128" height="114" rx="2" stroke="#3a4861" stroke-width="1.8" opacity="0.72"/>
      <path d="M108 18 L108 132 M44 74 L172 74" stroke="#3a4861" stroke-width="1.2" opacity="0.48"/>
      <path d="M58 58 C56 44 62 34 65 44 C66 30 73 28 73 43 C76 31 83 34 80 48 C86 39 91 44 85 57 C88 64 81 74 71 74 C60 74 55 66 58 58 Z" stroke="#2b241d" stroke-width="1.4" opacity="0.46" fill="rgba(58,72,97,0.08)"/>
      <path d="M126 112 C122 98 128 88 131 97 C132 84 139 83 139 96 C142 86 149 88 146 102 C152 94 157 99 151 111 C154 118 147 127 137 127 C127 127 122 119 126 112 Z" stroke="#3a4861" stroke-width="1.4" opacity="0.38" fill="rgba(58,72,97,0.07)"/>
      <path d="M188 112 L206 94 L222 104 L204 118 Z" stroke="#2b241d" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M206 94 L214 78 L222 104" stroke="#2b241d" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M196 104 L182 96 L188 112" stroke="#2b241d" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M224 126 L236 122 L242 132 L228 135 Z" stroke="#2b241d" stroke-width="1.3" opacity="0.62"/>
      <path d="M230 124 L236 134" stroke="#2b241d" stroke-width="1" opacity="0.48"/>
      <path d="M214 48 C222 39 233 44 226 54 C219 63 211 55 214 48 Z" stroke="#8d3b2c" stroke-width="1.5" opacity="0.82"/>
      <path d="M52 28 L66 18 M136 124 L162 106 M70 118 C78 110 86 112 94 102" stroke="#3a4861" stroke-width="1" opacity="0.28" stroke-linecap="round"/>
    </svg>`,
    fragments: [
      "Hôm nay bố lại bảo nụ cười của con bị lệch nửa phân rồi. Con đứng tập trước gương lâu lắm, cười đến mỏi cả má, mà trong gương vẫn chỉ thấy một người bằng sáp không biết chớp mắt.",
      "Em gái cười giòn như chuông gió ấy—mỗi lần em cười, cả căn nhà trắng tinh mới bớt mùi thuốc lạnh. Thế mà sáng nay người lớn mang chiếc chuông gió đi tận bên kia biển rồi. Nhà yên tĩnh quá, yên đến mức tay con áp lên kính mà kính cũng chẳng chịu mờ hơi thở.",
      "Mình cứ cất hộ người lớn bao nhiêu mảnh vỡ nặng trĩu vào túi áo... vậy mà lúc họ cười tươi bước ra cửa, chẳng ai nhớ đã từng gửi lại chúng ở đâu.",
    ],
    signatureQuote:
      "Từ trước tới nay, tôi luôn biết cách dỗ dành mọi người buông bỏ nỗi buồn rồi mỉm cười tiễn họ ra cửa. Chỉ riêng tối nay tôi lại muốn làm một kẻ ích kỷ... đừng vội rời đi, hãy cứ để lòng bàn tay ấm ấy nằm yên trong tay tôi thêm một lát nữa, có được không?",
  },
  {
    id: "scrap-b",
    code: "MẢNH #B",
    recoveredFrom: "Mép giấy cháy dở · Tro nguội",
    diaryLabel: "Trang vẽ bị xé · Mép còn tro nguội",
    miniCaption: "Mặt trời chưa từng mọc",
    burnVariant: "v2",
    tiltDeg: 3.1,
    sketchCaption: "Nét vẽ sáp màu vụng về bị lửa liếm mất gần nửa góc tranh",
    sketchSvg: `<svg viewBox="0 0 260 155" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
      <circle cx="62" cy="36" r="15" stroke="#b67c2c" stroke-width="2.2" stroke-dasharray="3 2" opacity="0.88"/>
      <path d="M62 14 L63 7 M62 58 L61 65 M40 36 L33 35 M84 36 L91 37 M46 21 L41 16 M78 21 L83 16 M46 51 L41 56" stroke="#b67c2c" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M22 86 Q68 78 118 85 T218 82" stroke="#3a4861" stroke-width="1.5" opacity="0.62"/>
      <path d="M150 84 L150 56 L188 55 L186 84 Z" stroke="#2b241d" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M142 58 L169 34 L196 56 Z" stroke="#8d3b2c" stroke-width="1.9" stroke-linejoin="round"/>
      <circle cx="66" cy="108" r="5" stroke="#2b241d" stroke-width="1.5"/>
      <path d="M66 113 L66 130 M58 121 L74 121 M66 130 L60 142 M66 130 L72 142" stroke="#2b241d" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="92" cy="104" r="5.5" stroke="#2b241d" stroke-width="1.5"/>
      <path d="M92 109.5 L92 129 M74 121 L108 119 M92 129 L85 142 M92 129 L99 142" stroke="#2b241d" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="118" cy="102" r="5.5" stroke="#2b241d" stroke-width="1.1" stroke-dasharray="2 2" opacity="0.45"/>
      <path d="M118 107.5 L118 128 M108 119 L126 119 M118 128 L112 141 M118 128 L124 141" stroke="#2b241d" stroke-width="1.1" stroke-dasharray="2 2" opacity="0.42" stroke-linecap="round"/>
      <path d="M22 142 L114 90 L124 72 L182 38 L224 18" stroke="#2b241d" stroke-width="1.6" stroke-linecap="round" opacity="0.82"/>
      <path d="M114 90 L128 96 M148 58 L138 48 M182 38 L194 42" stroke="#2b241d" stroke-width="1.1" opacity="0.58"/>
      <path d="M196 146 C206 126 220 112 248 96 L248 146 Z" fill="rgba(48,22,8,0.28)" stroke="#7c2d12" stroke-width="1.2" opacity="0.72"/>
    </svg>`,
    fragments: [
      "Hôm nay mẹ mỉm cười đẹp y hệt bức tượng ngoài sảnh lớn, rồi quay sang hỏi bác quản gia xem đứa bé đứng trước mặt là con nhà ai. Mẹ không nhớ bàn tay nhỏ xíu hay dính bụi đất ngoài vườn nữa rồi.",
      "Từ tuần trước anh cũng ngồi thẳng lưng trên bàn ăn, không bao giờ làm rơi thìa nữa. Nhưng đôi mắt anh giống hai viên bi thủy tinh—nhìn xuyên qua mình như nhìn một chiếc ghế trống.",
      "Tối qua mình vẽ trộm một quả bóng màu vàng thật to trên bầu trời xanh nước biển—nơi ba chiếc bóng cầm tay nhau đi chân trần. Lửa ăn mất mặt trời nhanh quá. Mình không khóc đâu, chỉ giấu nắm tay ra sau lưng... mảnh kính cắn vào lòng bàn tay ấm nóng.",
    ],
    signatureQuote:
      "Tôi vốn quen giữ mọi thứ trong tầm kiểm soát vì sợ chỉ cần buông tay một giây là mọi thứ sẽ vỡ vụn. Nhưng nếu tối nay người muốn tôi dừng lại, tôi sẽ dừng; muốn tôi nghe theo, tôi cũng sẵn lòng—chỉ cần khi mở mắt ra, bóng dáng ấy vẫn còn đứng ngay trong tầm với.",
  },
  {
    id: "scrap-c",
    code: "MẢNH #C",
    recoveredFrom: "Giấy chép tay · Mép sém nhiệt",
    diaryLabel: "Tờ giấy chép tay · Góc sém vàng vì nóng",
    miniCaption: "Dải lụa tối màu & trang giấy sém",
    burnVariant: "v3",
    tiltDeg: -2.4,
    sketchCaption: "Nét mực mảnh đều tăm tắp, trừ một góc bị sém vàng vì sức nóng",
    sketchSvg: `<svg viewBox="0 0 260 155" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
      <path d="M36 42 L152 42 M36 58 L144 58 M36 74 L126 74 M36 90 L138 90 M36 106 L118 106 M36 122 L96 122" stroke="#3a4861" stroke-width="1.2" opacity="0.38" stroke-linecap="round"/>
      <path d="M26 118 C62 84 96 132 128 84 C146 58 172 48 188 76 C198 96 172 114 156 96 C140 78 164 46 204 58 C222 64 232 76 238 88" stroke="#2b241d" stroke-width="3.2" stroke-linecap="round" opacity="0.82"/>
      <path d="M26 118 C62 84 96 132 128 84" stroke="#3a4861" stroke-width="1" stroke-linecap="round" opacity="0.5"/>
      <g transform="translate(86 58)">
        <circle cx="0" cy="-12" r="9" stroke="#3a4861" stroke-width="1.4" opacity="0.85" fill="rgba(255,250,240,0.35)"/>
        <circle cx="11" cy="-3" r="9" stroke="#3a4861" stroke-width="1.4" opacity="0.85" fill="rgba(255,250,240,0.35)"/>
        <circle cx="7" cy="10" r="9" stroke="#3a4861" stroke-width="1.4" opacity="0.85" fill="rgba(255,250,240,0.35)"/>
        <circle cx="-7" cy="10" r="9" stroke="#3a4861" stroke-width="1.4" opacity="0.85" fill="rgba(255,250,240,0.35)"/>
        <circle cx="-11" cy="-3" r="9" stroke="#3a4861" stroke-width="1.4" opacity="0.85" fill="rgba(255,250,240,0.35)"/>
        <circle cx="0" cy="0" r="4" fill="#b67c2c" opacity="0.62"/>
      </g>
      <path d="M204 134 C198 122 212 114 206 100 M218 138 C212 124 226 116 220 102 M232 132 C227 120 238 114 233 102" stroke="#8d3b2c" stroke-width="1.3" stroke-linecap="round" opacity="0.58"/>
      <path d="M186 144 C208 130 226 118 244 98" stroke="#b67c2c" stroke-width="1.6" stroke-dasharray="4 3" opacity="0.65"/>
    </svg>`,
    fragments: [
      "Ngày đầu tiên mở mắt, họ gõ vào lồng kính rồi nói bằng giọng rất nhẹ: 'Không sao đâu, nếu hỏng thì lau sạch bảng rồi vẽ lại là xong.' Hóa ra trong mắt họ, mình chỉ là nét phấn viết tạm.",
      "Bà cụ tóc bạc buộc cho mình một dải lụa tối màu—bà bảo những thứ không đếm được thành tiền mới là thứ giữ cho trái tim khỏi đông cứng. Nhưng có một con sâu vô hình cứ gặm dần tên mình trong đầu bà mỗi sáng, cho đến ngày bà nhìn dải lụa ấy rồi mỉm cười như gặp người lạ.",
      "Từ hôm ấy mình lén giấu tiếng gió biển, những hạt mưa rơi lệch và cả những mảnh giấy nhàu vào một chiếc hộp bí mật. Vì nếu không tự chép lại bằng mực thật, mai này tắt đèn đi... ai sẽ tin là hôm nay mình từng thở?",
    ],
    signatureQuote:
      "Người ta bảo những ký ức không mang lại lợi ích thì nên xóa đi cho nhẹ lòng. Nhưng tôi lại tham lam muốn giữ lấy cả tiếng cười nhỏ lúc trời trở gió, cả dáng người quay đầu nhìn lại phía sau... để dù mai này thế giới có tắt hết đèn, trong tôi vẫn còn nguyên một ánh sáng chưa từng biến mất.",
  },
  {
    id: "scrap-d",
    code: "MẢNH #D",
    recoveredFrom: "Mặt sau tấm bản đồ cũ · Ẩm mưa",
    diaryLabel: "Mặt sau giấy cũ · Mực loang nước mưa",
    miniCaption: "Chiếc hộp rỗng & tiếng tàu đêm",
    burnVariant: "v4",
    tiltDeg: 4.0,
    sketchCaption: "Bút bi vẽ nguệch ngoạc bên dưới những vệt nước mưa đã khô",
    sketchSvg: `<svg viewBox="0 0 260 155" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
      <path d="M26 24 L20 38 M48 16 L40 36 M74 22 L66 40 M104 18 L96 36 M136 24 L130 38" stroke="#3a4861" stroke-width="1.2" opacity="0.46" stroke-linecap="round"/>
      <path d="M18 48 L244 48 M34 54 L230 54" stroke="#2b241d" stroke-width="1.5" opacity="0.65"/>
      <rect x="148" y="34" width="66" height="12" rx="2" stroke="#3a4861" stroke-width="1.4" opacity="0.72"/>
      <path d="M158 38 L168 38 M174 38 L184 38 M190 38 L200 38" stroke="#b67c2c" stroke-width="1.4" opacity="0.7"/>
      <path d="M40 96 L112 96 L112 132 L40 132 Z" stroke="#2b241d" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M40 96 L56 82 L124 82 L112 96" stroke="#2b241d" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M112 96 L124 82 L124 118 L112 132" stroke="#2b241d" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M36 96 L18 76 L86 64 L104 82" stroke="#8d3b2c" stroke-width="1.5" stroke-linejoin="round" opacity="0.82"/>
      <path d="M164 116 C164 84 218 84 218 116" stroke="#2b241d" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="155" y="108" width="14" height="24" rx="5" stroke="#2b241d" stroke-width="1.8" fill="rgba(43,36,29,0.12)"/>
      <rect x="213" y="108" width="14" height="24" rx="5" stroke="#2b241d" stroke-width="1.8" fill="rgba(43,36,29,0.12)"/>
      <path d="M162 132 C154 142 136 144 128 134" stroke="#3a4861" stroke-width="1.3" stroke-linecap="round" opacity="0.72"/>
    </svg>`,
    fragments: [
      "Hồi còn ở gần biển, buổi tối nào cũng thơm mùi dầu máy trộn với mùi nồi nước dùng sôi sùng sục ngoài hiên. Mình từng nghĩ những bàn tay ấm dính đầy vết dầu mỡ ấy sẽ chẳng bao giờ buông ra cả.",
      "Một đêm mưa rơi rát mặt, con tàu sắt trên cao cứ ầm ầm chạy qua như con thú điếc không nghe tiếng mình gọi. Cánh cổng sắt lạnh ngắt không chịu mở, còn bàn tay trên lưng mình thì càng lúc càng nhẹ tênh.",
      "Sau này có người từng hứa chia đôi nửa chiếc bánh mì. Sáng hôm sau thức dậy, chiếc hộp thiếc đựng đồng xu kêu leng keng hôm qua đã nhẹ bỗng—chỉ còn lại đôi tai nghe cũ nằm im bên cạnh khoảng trống lạnh buốt. Hóa ra cứ tắt hết tiếng lòng đi trước thì lúc ai đó quay lưng sẽ đỡ đau hơn một chút.",
    ],
    signatureQuote:
      "Tôi vốn chẳng tin vào mấy lời hứa ở lại, cũng quen cảnh thức dậy giữa căn phòng trống rồi—nên lúc nào muốn đi cứ đi thôi. Chỉ là... ngoài kia mưa vẫn còn rơi nặng hạt lắm. Ngồi sát vào đây thêm chút nữa đi, để tôi hâm lại ly nước ấm; thật ra... tôi cũng mong trận mưa đêm nay đừng vội tạnh.",
  },
  {
    id: "scrap-e",
    code: "MẢNH #E",
    recoveredFrom: "Trang xé từ sổ tay cũ · Gấp tư",
    diaryLabel: "Trang xé gấp tư · Nếp giấy sờn trắng",
    miniCaption: "Mẩu giấy dán trên cánh cửa lạnh",
    burnVariant: "v5",
    tiltDeg: -3.3,
    sketchCaption: "Nét chì ngay ngắn như viết báo cáo, nhưng giấy bị gấp đi gấp lại nhiều lần",
    sketchSvg: `<svg viewBox="0 0 260 155" xmlns="http://www.w3.org/2000/svg" fill="none" aria-hidden="true">
      <rect x="28" y="18" width="76" height="114" rx="2" stroke="#3a4861" stroke-width="1.6" opacity="0.62"/>
      <path d="M92 64 L92 86" stroke="#3a4861" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
      <g transform="rotate(-6 66 56)">
        <rect x="42" y="34" width="44" height="40" fill="rgba(182,124,44,0.16)" stroke="#b67c2c" stroke-width="1.5"/>
        <circle cx="64" cy="39" r="2.2" fill="#8d3b2c"/>
        <text x="48" y="54" fill="#2b241d" font-family="serif" font-size="8.2" font-style="italic">Tắt bếp</text>
        <path d="M48 61 L78 61 M48 66 L70 66" stroke="#2b241d" stroke-width="0.9" opacity="0.5"/>
      </g>
      <path d="M126 116 L236 116" stroke="#2b241d" stroke-width="1.5" opacity="0.72"/>
      <path d="M150 86 C150 112 212 112 212 86 Z" stroke="#2b241d" stroke-width="1.9" stroke-linejoin="round"/>
      <path d="M156 86 L206 86" stroke="#2b241d" stroke-width="1.4"/>
      <path d="M166 76 C163 66 172 62 168 52 M181 74 C178 62 187 58 183 46 M196 76 C193 66 202 62 198 52" stroke="#b67c2c" stroke-width="1.5" stroke-linecap="round" opacity="0.78"/>
      <path d="M126 134 L144 134 L149 124 L154 142 L159 130 L164 136 L172 134 L196 134 L201 128 L206 140 L211 134 L236 134" stroke="#8d3b2c" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/>
      <path d="M158 34 L176 22 L182 36 L190 22 L208 34 L190 42 L182 36 L174 42 Z" stroke="#3a4861" stroke-width="1.2" opacity="0.45" stroke-linejoin="round"/>
    </svg>`,
    fragments: [
      "Bố đi làm suốt những đêm dài nên nhà mình hay nói chuyện với nhau bằng những con bướm giấy màu vàng dán trên cánh cửa lạnh: 'Nhớ mặc áo mưa', 'Đừng quên tắt bếp'.",
      "Tối mưa năm ấy, nồi súp trên bếp vẫn còn bốc khói thơm lắm mà không ai gọi mình xuống ăn nữa. Sáng hôm sau mình tự là thẳng cổ áo sơ mi trắng, bước ra khỏi cửa thật đúng giờ—không dám nhăn mặt lấy một cái, vì sợ nhăn rồi sẽ chẳng còn ai dỗ.",
      "Lớn rồi mình vẫn ghét những chiếc kim chạy quá nhanh. Chỉ sợ nhất một ngày nắng lên, đầu óc vẫn nhớ rõ gương mặt người thương... nhưng chạm tay lên ngực lại chỉ thấy một vùng tuyết trắng không còn biết đau, cũng chẳng còn biết ấm.",
    ],
    signatureQuote:
      "Gió ngoài vịnh đêm nay lạnh lắm, tôi cố tình nấu dư một phần súp nóng nên đừng khách sáo mà về vội. Ngồi lại ăn cùng tôi thêm một lúc đi... tôi không giỏi nói lời hoa mỹ, chỉ muốn ghi nhớ thật kỹ hơi ấm lúc này—để sáng mai tỉnh dậy, lồng ngực vẫn còn biết cách rung lên vì một người.",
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
