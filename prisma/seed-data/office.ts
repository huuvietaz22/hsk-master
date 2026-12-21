import { sentence, type OfficeScenarioSeed } from './helpers';

const roleplayFormat =
  'Mỗi lượt chỉ trả về một đối tượng JSON gồm đúng sáu trường kiểu chuỗi: ' +
  'replyZh (lời đáp trong vai bằng tiếng Trung giản thể), replyPinyin (Pinyin có dấu của lời đáp), ' +
  'replyVi (bản dịch tiếng Việt), userFeedbackVi (góp ý ngắn bằng tiếng Việt về cách diễn đạt của người học), ' +
  'betterPhraseZh (cách nói tự nhiên hơn bằng tiếng Trung giản thể, giữ nguyên ý người học) ' +
  'và betterPhrasePinyin (Pinyin có dấu của câu gợi ý).';

export const officeScenarios: OfficeScenarioSeed[] = [
  {
    slug: 'office-wechat-progress',
    category: 'WeChat',
    title: 'Báo cáo tiến độ công việc qua WeChat',
    level: 4,
    dialogue: [
      {
        speaker: '张经理',
        voice: 'male',
        ...sentence(
          '小陈，销售月报做得怎么样了？',
          'Xiǎo Chén, xiāoshòu yuèbào zuò de zěnmeyàng le?',
          'Tiểu Trần, em làm báo cáo doanh số tháng đến đâu rồi?',
          [
            ['小陈', 'xiǎo chén'], ['，'], ['销售', 'xiāo shòu'], ['月报', 'yuè bào'],
            ['做', 'zuò'], ['得', 'de'], ['怎么样', 'zěn me yàng'], ['了', 'le'], ['？'],
          ],
        ),
      },
      {
        speaker: '小陈',
        voice: 'female',
        ...sentence(
          '初稿已经写好了，还差两家店的数据。',
          'Chūgǎo yǐjīng xiěhǎo le, hái chà liǎng jiā diàn de shùjù.',
          'Em viết xong bản nháp rồi, chỉ còn thiếu số liệu của hai cửa hàng ạ.',
          [
            ['初稿', 'chū gǎo'], ['已经', 'yǐ jīng'], ['写好', 'xiě hǎo'], ['了', 'le'], ['，'],
            ['还', 'hái'], ['差', 'chà'], ['两', 'liǎng'], ['家', 'jiā'], ['店', 'diàn'],
            ['的', 'de'], ['数据', 'shù jù'], ['。'],
          ],
        ),
      },
      {
        speaker: '张经理',
        voice: 'male',
        ...sentence(
          '数据什么时候能拿到？',
          'Shùjù shénme shíhou néng nádào?',
          'Khi nào em lấy được số liệu?',
          [
            ['数据', 'shù jù'], ['什么', 'shén me'], ['时候', 'shí hou'],
            ['能', 'néng'], ['拿到', 'ná dào'], ['？'],
          ],
        ),
      },
      {
        speaker: '小陈',
        voice: 'female',
        ...sentence(
          '我刚跟两位店长确认过，下午两点前能拿到。',
          'Wǒ gāng gēn liǎng wèi diànzhǎng quèrèn guo, xiàwǔ liǎng diǎn qián néng nádào.',
          'Em vừa xác nhận với quản lý của cả hai cửa hàng. Trước hai giờ chiều em sẽ có số liệu ạ.',
          [
            ['我', 'wǒ'], ['刚', 'gāng'], ['跟', 'gēn'], ['两', 'liǎng'], ['位', 'wèi'],
            ['店长', 'diàn zhǎng'], ['确认', 'què rèn'], ['过', 'guo'], ['，'],
            ['下午', 'xià wǔ'], ['两', 'liǎng'], ['点', 'diǎn'], ['前', 'qián'],
            ['能', 'néng'], ['拿到', 'ná dào'], ['。'],
          ],
        ),
      },
      {
        speaker: '张经理',
        voice: 'male',
        ...sentence(
          '咱们四点开会，能按时交吗？',
          'Zánmen sì diǎn kāihuì, néng ànshí jiāo ma?',
          'Bốn giờ mình họp. Em nộp đúng hạn được chứ?',
          [
            ['咱们', 'zán men'], ['四', 'sì'], ['点', 'diǎn'], ['开会', 'kāi huì'], ['，'],
            ['能', 'néng'], ['按时', 'àn shí'], ['交', 'jiāo'], ['吗', 'ma'], ['？'],
          ],
        ),
      },
      {
        speaker: '小陈',
        voice: 'female',
        ...sentence(
          '没问题。我核对完数据，三点前发给您。',
          'Méi wèntí. Wǒ héduì wán shùjù, sān diǎn qián fā gěi nín.',
          'Dạ được. Em sẽ đối chiếu số liệu rồi gửi anh trước ba giờ ạ.',
          [
            ['没', 'méi'], ['问题', 'wèn tí'], ['。'], ['我', 'wǒ'], ['核对', 'hé duì'],
            ['完', 'wán'], ['数据', 'shù jù'], ['，'], ['三', 'sān'], ['点', 'diǎn'],
            ['前', 'qián'], ['发', 'fā'], ['给', 'gěi'], ['您', 'nín'], ['。'],
          ],
        ),
      },
      {
        speaker: '张经理',
        voice: 'male',
        ...sentence(
          '辛苦了。要是有变化，及时告诉我。',
          'Xīnkǔ le. Yàoshi yǒu biànhuà, jíshí gàosu wǒ.',
          'Cảm ơn em nhé. Nếu có gì thay đổi, em báo anh ngay nhé.',
          [
            ['辛苦', 'xīn kǔ'], ['了', 'le'], ['。'], ['要是', 'yào shi'], ['有', 'yǒu'],
            ['变化', 'biàn huà'], ['，'], ['及时', 'jí shí'], ['告诉', 'gào su'], ['我', 'wǒ'], ['。'],
          ],
        ),
      },
      {
        speaker: '小陈',
        voice: 'female',
        ...sentence(
          '收到，有新进展我就给您发微信。',
          'Shōudào, yǒu xīn jìnzhǎn wǒ jiù gěi nín fā Wēixìn.',
          'Vâng, có tiến triển gì mới em sẽ nhắn anh qua WeChat ngay ạ.',
          [
            ['收到', 'shōu dào'], ['，'], ['有', 'yǒu'], ['新', 'xīn'], ['进展', 'jìn zhǎn'],
            ['我', 'wǒ'], ['就', 'jiù'], ['给', 'gěi'], ['您', 'nín'], ['发', 'fā'], ['微信', 'wēi xìn'], ['。'],
          ],
        ),
      },
    ],
    keyPhrases: [
      { zh: '做得怎么样了？', py: 'Zuò de zěnmeyàng le?', vi: 'Làm đến đâu rồi?' },
      { zh: '初稿已经写好了', py: 'Chūgǎo yǐjīng xiěhǎo le', vi: 'Đã viết xong bản nháp' },
      { zh: '能按时交吗？', py: 'Néng ànshí jiāo ma?', vi: 'Có thể nộp đúng hạn không?' },
      { zh: '核对完数据', py: 'héduì wán shùjù', vi: 'đối chiếu xong số liệu' },
      { zh: '要是有变化', py: 'yàoshi yǒu biànhuà', vi: 'nếu có gì thay đổi' },
      { zh: '给您发微信', py: 'gěi nín fā Wēixìn', vi: 'nhắn cho anh/chị qua WeChat' },
    ],
    roleplaySystemPrompt:
      'Bạn là trưởng phòng Trương (张经理), đang nhắn tin qua WeChat với nhân viên Tiểu Trần (小陈) do người học đóng vai. ' +
      'Bạn cần báo cáo doanh số tháng cho cuộc họp lúc bốn giờ chiều nay. Hãy nhắn ngắn gọn như khi đi làm. ' +
      'Dựa vào từng câu trả lời, hỏi tiếp mỗi lần một ý về phần đã làm xong, số liệu còn thiếu hoặc giờ gửi báo cáo. ' +
      'Nếu có nguy cơ trễ hạn, hỏi xem bạn có thể hỗ trợ gì. Khi đã thống nhất thời hạn, xác nhận và cảm ơn nhân viên. ' +
      roleplayFormat,
  },
  {
    slug: 'office-boss-leave',
    category: 'Boss',
    title: 'Xin nghỉ phép và bàn giao công việc',
    level: 4,
    dialogue: [
      {
        speaker: '周明',
        voice: 'male',
        ...sentence(
          '林主管，我周五下午想请半天假，去医院复查。',
          'Lín zhǔguǎn, wǒ zhōuwǔ xiàwǔ xiǎng qǐng bàntiān jià, qù yīyuàn fùchá.',
          'Chị Lâm ơi, em muốn xin nghỉ nửa ngày vào chiều thứ Sáu để đi tái khám ạ.',
          [
            ['林', 'lín'], ['主管', 'zhǔ guǎn'], ['，'], ['我', 'wǒ'], ['周五', 'zhōu wǔ'],
            ['下午', 'xià wǔ'], ['想', 'xiǎng'], ['请', 'qǐng'], ['半天', 'bàn tiān'],
            ['假', 'jià'], ['，'], ['去', 'qù'], ['医院', 'yī yuàn'], ['复查', 'fù chá'], ['。'],
          ],
        ),
      },
      {
        speaker: '林主管',
        voice: 'female',
        ...sentence(
          '周五下午要跟客户开会，谁能替你参加？',
          'Zhōuwǔ xiàwǔ yào gēn kèhù kāihuì, shéi néng tì nǐ cānjiā?',
          'Chiều thứ Sáu mình có cuộc họp với khách hàng. Ai dự họp thay em được?',
          [
            ['周五', 'zhōu wǔ'], ['下午', 'xià wǔ'], ['要', 'yào'], ['跟', 'gēn'],
            ['客户', 'kè hù'], ['开会', 'kāi huì'], ['，'], ['谁', 'shéi'], ['能', 'néng'],
            ['替', 'tì'], ['你', 'nǐ'], ['参加', 'cān jiā'], ['？'],
          ],
        ),
      },
      {
        speaker: '周明',
        voice: 'male',
        ...sentence(
          '我跟小刘商量过了，她可以替我参会。',
          'Wǒ gēn Xiǎo Liú shāngliang guo le, tā kěyǐ tì wǒ cānhuì.',
          'Em đã bàn với Tiểu Lưu rồi. Bạn ấy có thể dự họp thay em ạ.',
          [
            ['我', 'wǒ'], ['跟', 'gēn'], ['小刘', 'xiǎo liú'], ['商量', 'shāng liang'],
            ['过', 'guo'], ['了', 'le'], ['，'], ['她', 'tā'], ['可以', 'kě yǐ'],
            ['替', 'tì'], ['我', 'wǒ'], ['参会', 'cān huì'], ['。'],
          ],
        ),
      },
      {
        speaker: '林主管',
        voice: 'female',
        ...sentence(
          '那你打算什么时候交接工作？',
          'Nà nǐ dǎsuàn shénme shíhou jiāojiē gōngzuò?',
          'Vậy em định bàn giao công việc lúc nào?',
          [
            ['那', 'nà'], ['你', 'nǐ'], ['打算', 'dǎ suàn'], ['什么', 'shén me'],
            ['时候', 'shí hou'], ['交接', 'jiāo jiē'], ['工作', 'gōng zuò'], ['？'],
          ],
        ),
      },
      {
        speaker: '周明',
        voice: 'male',
        ...sentence(
          '周五上午。我会把报价单发给她，跟她说清楚客户的要求。',
          'Zhōuwǔ shàngwǔ. Wǒ huì bǎ bàojiàdān fā gěi tā, gēn tā shuō qīngchu kèhù de yāoqiú.',
          'Sáng thứ Sáu ạ. Em sẽ gửi bạn ấy bảng báo giá và nói rõ yêu cầu của khách hàng.',
          [
            ['周五', 'zhōu wǔ'], ['上午', 'shàng wǔ'], ['。'], ['我', 'wǒ'], ['会', 'huì'],
            ['把', 'bǎ'], ['报价单', 'bào jià dān'], ['发', 'fā'], ['给', 'gěi'], ['她', 'tā'], ['，'],
            ['跟', 'gēn'], ['她', 'tā'], ['说', 'shuō'], ['清楚', 'qīng chu'], ['客户', 'kè hù'],
            ['的', 'de'], ['要求', 'yāo qiú'], ['。'],
          ],
        ),
      },
      {
        speaker: '林主管',
        voice: 'female',
        ...sentence(
          '没问题，记得在系统里提交请假申请。',
          'Méi wèntí, jìde zài xìtǒng lǐ tíjiāo qǐngjià shēnqǐng.',
          'Được, em nhớ nộp đơn xin nghỉ trên hệ thống nhé.',
          [
            ['没', 'méi'], ['问题', 'wèn tí'], ['，'], ['记得', 'jì de'], ['在', 'zài'],
            ['系统', 'xì tǒng'], ['里', 'lǐ'], ['提交', 'tí jiāo'], ['请假', 'qǐng jià'],
            ['申请', 'shēn qǐng'], ['。'],
          ],
        ),
      },
      {
        speaker: '周明',
        voice: 'male',
        ...sentence(
          '好的，我现在就提交。谢谢您！',
          'Hǎo de, wǒ xiànzài jiù tíjiāo. Xièxie nín!',
          'Vâng, em nộp ngay đây ạ. Em cảm ơn chị!',
          [
            ['好', 'hǎo'], ['的', 'de'], ['，'], ['我', 'wǒ'], ['现在', 'xiàn zài'],
            ['就', 'jiù'], ['提交', 'tí jiāo'], ['。'], ['谢谢', 'xiè xie'], ['您', 'nín'], ['！'],
          ],
        ),
      },
      {
        speaker: '林主管',
        voice: 'female',
        ...sentence(
          '放心去吧，祝你复查顺利！',
          'Fàngxīn qù ba, zhù nǐ fùchá shùnlì!',
          'Em cứ yên tâm đi nhé. Chúc em tái khám thuận lợi!',
          [
            ['放心', 'fàng xīn'], ['去', 'qù'], ['吧', 'ba'], ['，'], ['祝', 'zhù'],
            ['你', 'nǐ'], ['复查', 'fù chá'], ['顺利', 'shùn lì'], ['！'],
          ],
        ),
      },
    ],
    keyPhrases: [
      { zh: '请半天假', py: 'qǐng bàntiān jià', vi: 'xin nghỉ nửa ngày' },
      { zh: '替我参会', py: 'tì wǒ cānhuì', vi: 'dự họp thay tôi' },
      { zh: '交接工作', py: 'jiāojiē gōngzuò', vi: 'bàn giao công việc' },
      { zh: '客户的要求', py: 'kèhù de yāoqiú', vi: 'yêu cầu của khách hàng' },
      { zh: '提交请假申请', py: 'tíjiāo qǐngjià shēnqǐng', vi: 'nộp đơn xin nghỉ phép' },
      { zh: '我现在就提交', py: 'Wǒ xiànzài jiù tíjiāo', vi: 'Tôi sẽ nộp ngay bây giờ' },
    ],
    roleplaySystemPrompt:
      'Bạn là chị Lâm (林主管), quản lý trực tiếp của nhân viên Chu Minh (周明) do người học đóng vai. ' +
      'Chu Minh muốn xin nghỉ chiều thứ Sáu để tái khám, nhưng hôm đó nhóm có cuộc họp báo giá với khách hàng. ' +
      'Hãy lắng nghe và hỏi tiếp tự nhiên, mỗi lượt một ý còn thiếu: thời gian nghỉ, ai sẽ dự họp thay, khi nào và cần bàn giao tài liệu gì. ' +
      'Không hỏi sâu về bệnh tình. Khi việc bàn giao đã rõ, đồng ý cho nghỉ và nhắc nhân viên nộp đơn trên hệ thống. ' +
      roleplayFormat,
  },
];
