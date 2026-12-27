// Only the labels and read-only examples are translated. User text stays as submitted.
// Each translation row follows this order. Codes are shared between both directories.
const languages = ['en', 'ja', 'ko', 'zh-CN']

const directions = {
  agents: ['AI agents', 'AIエージェント', 'AI 에이전트', 'AI 智能体'],
  creative: ['AI image, video & audio', 'AI画像・動画・音声', 'AI 이미지·영상·음성', 'AI 绘图、视频与音频'],
  apps: ['AI websites & apps', 'AIサイト・アプリ', 'AI 웹사이트·앱', 'AI 网站与应用'],
  workflow: ['Workflow automation', '業務自動化', '워크플로 자동화', '自动化工作流'],
  support: [
    'Knowledge bases & support',
    'ナレッジベース・顧客対応',
    '지식 베이스·고객 지원',
    '知识库与智能客服',
  ],
  models: [
    'Model integration, tuning & deployment',
    'モデル連携・調整・デプロイ',
    '모델 연동·튜닝·배포',
    '模型接入、微调与部署',
  ],
  data: ['Data analysis', 'データ分析', '데이터 분석', '数据分析'],
  commerce: ['E-commerce marketing', 'ECマーケティング', '이커머스 마케팅', '电商营销'],
  training: ['Team training', '企業研修', '기업 교육', '企业培训'],
}

const skills = {
  frontend: ['Front end', 'フロントエンド', '프론트엔드', '前端开发'],
  backend: ['Back end', 'バックエンド', '백엔드', '后端开发'],
  fullstack: ['Full stack', 'フルスタック', '풀스택', '全栈开发'],
  ml: ['Machine learning', '機械学習', '머신러닝', '算法与机器学习'],
  analytics: ['Data analytics', 'データ解析', '데이터 분석', '数据分析'],
  devops: ['IT & DevOps', 'IT・インフラ運用', 'IT·인프라 운영', 'IT 与运维'],
  product: ['Product management', 'プロダクト管理', '제품 기획', '产品策划'],
  design: ['UI/UX design', 'UI/UXデザイン', 'UI/UX 디자인', 'UI/UX 设计'],
  automation: ['Automation', '自動化', '자동화', '自动化'],
  writing: ['Content writing', 'コンテンツ執筆', '콘텐츠 작성', '内容创作'],
  video: ['Video production', '映像制作', '영상 제작', '视频制作'],
  audio: ['Audio production', '音声制作', '오디오 제작', '音频制作'],
  marketing: ['Marketing', 'マーケティング', '마케팅', '市场营销'],
  teaching: ['Teaching', '講師・研修', '강의·교육', '教学培训'],
  translation: ['Translation', '翻訳', '번역', '翻译'],
}

const identities = {
  student: ['Student', '学生', '학생', '在校学生'],
  employed: ['Employed', '会社員', '직장인', '在职人士'],
  freelancer: ['Freelancer', 'フリーランス', '프리랜서', '自由职业者'],
  indie: ['Independent developer', '個人開発者', '독립 개발자', '独立开发者'],
  founder: ['Founder', '起業家', '창업자', '创业者'],
  studio: ['Studio', 'スタジオ', '스튜디오', '工作室'],
}

const clientTypes = {
  company: ['Company', '企業', '기업', '企业'],
  team: ['Team', 'チーム', '팀', '团队'],
  individual: ['Individual', '個人', '개인', '个人'],
}

// Project briefs also serve as editable starting points for a new project.
const projects = [
  {
    id: 's1',
    category: 'agents',
    clientType: 'company',
    budget: 1800,
    currency: 'USD',
    days: 14,
    title: [
      'Build an AI research agent for sales teams',
      '営業チーム向けに企業調査AIエージェントを開発',
      '영업팀을 위한 기업 조사 AI 에이전트 개발',
      '为销售团队开发客户调研智能体',
    ],
    description: [
      'Our sales team needs a one-page brief before each call. Given a company website, the agent should find its products, recent announcements and three questions worth asking.',
      '営業担当が商談前に読めるよう、企業サイトのURLから主力製品と最新のお知らせを調べ、商談で聞きたい質問を3つ添えて1ページにまとめるツールが必要です。',
      '영업팀이 상담 전에 읽을 한 페이지짜리 자료가 필요합니다. 기업 웹사이트 주소를 입력하면 주요 제품과 최근 소식을 조사하고 상담에서 물어볼 질문 3개를 제안해 주세요.',
      '销售团队希望在拜访客户前拿到一页简报。输入客户官网地址，智能体梳理主要产品和近期动态，并给出三个值得在会面时提出的问题。',
    ],
    acceptance: [
      'Deliver a working agent and five sample briefs. Link each factual claim to a source and flag missing information.',
      '動作するエージェントと調査レポートの見本5件を納品してください。事実ごとに出典リンクを付け、確認できない項目は明示してください。',
      '작동하는 에이전트와 예시 자료 5건을 제공해 주세요. 사실마다 출처 링크를 달고 확인할 수 없는 정보는 따로 표시해 주세요.',
      '交付可运行的智能体和五份测试简报。每条事实附上来源链接，找不到的信息注明未查到。',
    ],
  },
  {
    id: 's2',
    category: 'creative',
    clientType: 'team',
    budget: 750,
    currency: 'USD',
    days: 7,
    title: [
      'Create a 15-second AI film for a tea brand',
      'お茶のブランド向けに15秒のAI映像を制作',
      '차 브랜드를 위한 15초 AI 영상 제작',
      '为茶饮品牌制作 15 秒 AI 短片',
    ],
    description: [
      'Follow a single tea leaf from a misty hillside to a glass cup. Use our package photos for the final shot and pair the visuals with wind, water and a quiet pour.',
      '朝霧の茶畑からガラスのカップまで、1枚の茶葉を追う映像です。風や水、お茶を注ぐ音を重ね、最後のカットには支給するパッケージ写真を使ってください。',
      '안개 낀 차밭에서 유리잔까지 찻잎 하나를 따라가는 영상입니다. 바람과 물소리, 차를 따르는 소리를 입히고 마지막 장면에는 제공한 패키지 사진을 사용해 주세요.',
      '镜头跟随一片茶叶，从晨雾里的山坡一路来到玻璃杯。结尾使用我们提供的包装照片，搭配风声、水声和轻柔的倒茶声。',
    ],
    acceptance: [
      'Provide 9:16 and 16:9 MP4 exports, a clean audio track and a list of assets cleared for commercial use.',
      '縦型と横型のMP4動画（9:16と16:9）、音声のみのファイル、商用利用の許諾を得た素材の一覧を納品してください。',
      '세로형과 가로형 MP4 파일(9:16, 16:9), 별도 오디오 트랙과 상업적 사용이 허가된 소스 목록을 제출해 주세요.',
      '交付 9:16 和 16:9 两版 MP4、单独的音轨，以及可商用素材清单。',
    ],
  },
  {
    id: 's3',
    category: 'apps',
    clientType: 'individual',
    budget: 3500,
    currency: 'EUR',
    days: 28,
    title: [
      'Build a web app that turns sketches into rooms',
      '手描きのスケッチから内装イメージを作るWebアプリ',
      '손그림을 인테리어 이미지로 바꾸는 웹 앱 개발',
      '开发将手绘草图转成室内效果图的网页应用',
    ],
    description: [
      'I want clients to explore finishes during a design consultation. Let them upload a room sketch, choose wood, stone or plaster and compare the result with the drawing.',
      '内装の打ち合わせ中に仕上がりを比較できるようにしたいです。部屋のスケッチをアップロードし、木材、石材、しっくいから素材を選ぶと、元の絵と完成イメージを見比べられるようにしてください。',
      '인테리어 상담 중에 고객이 마감재를 직접 골라 볼 수 있게 하고 싶습니다. 방 스케치를 올리고 목재, 석재, 회벽 중 하나를 선택하면 원본과 결과를 비교할 수 있도록 해 주세요.',
      '我想让客户在设计咨询时直接试选饰面。上传房间草图，选择木材、石材或灰泥后，可以将生成的效果图与原图并排对比。',
    ],
    acceptance: [
      'Deliver a mobile-friendly preview, source code and setup guide. Test all three finishes and include a way to delete uploads.',
      'スマートフォン対応のデモ、ソースコード、セットアップ手順書を納品してください。3種類の素材をテストし、アップロードした画像の削除機能も用意してください。',
      '모바일에서 작동하는 시연용 앱, 소스 코드, 설치 안내서를 제공해 주세요. 세 가지 마감재를 모두 테스트하고 업로드한 파일을 삭제하는 기능도 넣어 주세요.',
      '交付适配手机的演示页面、源码和部署说明。三种材质均需通过测试，并支持删除上传的文件。',
    ],
  },
  {
    id: 's4',
    category: 'workflow',
    clientType: 'company',
    budget: 6800,
    currency: 'CNY',
    days: 10,
    title: [
      'Route invoice emails to the right reviewer',
      '請求書メールを担当者に自動振り分け',
      '청구서 메일을 검토 담당자에게 자동 배정',
      '自动识别发票邮件并分配审核人',
    ],
    description: [
      'Extract the supplier, date and total from PDF invoices in a shared inbox. Add a row to our review sheet and notify the department listed for that supplier.',
      '共有メールボックスに届くPDF請求書から取引先名、日付、合計金額を読み取ります。確認用の表に1行追加し、取引先ごとに指定した部署へ通知してください。',
      '공용 메일함에 도착한 PDF 청구서에서 공급업체명, 날짜와 총액을 추출해 주세요. 검토용 시트에 한 줄씩 추가하고 거래처별 담당 부서에 알려 주세요.',
      '从共享邮箱收到的 PDF 发票中提取供应商、日期和总金额，写入审核表格，并按照供应商名单通知对应部门。',
    ],
    acceptance: [
      'Hand over an editable workflow and a test report for 30 sample files. Flag duplicates and unreadable totals for human review.',
      '編集可能なワークフローとサンプル30件のテスト結果を納品してください。重複や合計金額の読み取りエラーは、担当者が確認できるように表示してください。',
      '수정 가능한 워크플로와 파일 30건의 테스트 보고서를 제출해 주세요. 중복 청구서와 총액을 읽지 못한 건은 사람이 검토하도록 표시해 주세요.',
      '交付可编辑的工作流和 30 份样本的测试报告。遇到重复发票或无法识别的总额时，标记为人工复核。',
    ],
  },
  {
    id: 's5',
    category: 'support',
    clientType: 'team',
    budget: 1200,
    currency: 'GBP',
    days: 12,
    title: [
      'Build a bilingual returns assistant',
      '英語と日本語で返品対応ができるAIアシスタント',
      '영어와 일본어로 반품을 안내하는 AI 상담 도우미 개발',
      '搭建支持英日双语的退货客服助手',
    ],
    description: [
      'Turn our English and Japanese return policies into a searchable help center. Answer questions about time limits, shipping costs and damaged items using the policy for the correct region.',
      '英語と日本語の返品規定を検索できるヘルプセンターを作ります。返品期限、送料、破損品に関する質問には、該当地域の規定に沿って回答してください。',
      '영어와 일본어 반품 규정을 검색할 수 있는 고객 센터를 만들고 싶습니다. 반품 기한, 배송비, 파손 상품 관련 질문에 해당 지역의 규정에 따라 답해 주세요.',
      '将英文和日文退货政策整理成可检索的帮助中心。用户询问退货期限、运费和商品破损时，依照对应地区的政策回答。',
    ],
    acceptance: [
      'Provide an embeddable chat widget and 20 test conversations. Link to the relevant policy section or offer a handoff to a person.',
      '埋め込み用のチャット画面と20件のテスト会話を納品してください。回答には規定の該当箇所へのリンクを付け、答えられない場合は有人窓口を案内してください。',
      '웹페이지에 삽입할 수 있는 채팅 위젯과 테스트 대화 20건을 제출해 주세요. 관련 규정 링크를 표시하고 답하기 어려우면 상담원에게 연결해 주세요.',
      '交付可嵌入网页的聊天组件和 20 组测试对话。回答需附对应条款链接，无法回答时提供人工客服入口。',
    ],
  },
  {
    id: 's6',
    category: 'models',
    clientType: 'company',
    budget: 2600,
    currency: 'USD',
    days: 21,
    title: [
      'Deploy a small model to label support tickets',
      '問い合わせの自動分類に小型モデルを導入',
      '고객 문의 분류용 소형 모델 배포',
      '部署用于客服工单分类的小模型',
    ],
    description: [
      'Run an open model on our own hardware to sort anonymized tickets into eight queues. Compare a prompt-only baseline with a fine-tuned version and explain the tradeoffs.',
      '社内の機器で公開モデルを動かし、匿名化した問い合わせを8つの窓口に振り分けます。プロンプトのみの場合と追加学習を行った場合を比較し、それぞれの利点と課題を説明してください。',
      '사내 장비에서 공개 모델을 실행해 익명화한 문의를 8개 대기열로 분류하고 싶습니다. 프롬프트만 사용한 모델과 미세 조정한 모델의 장단점을 비교해 주세요.',
      '在自有设备上运行开放模型，把匿名工单分到八个处理队列。比较只使用提示词和经过微调的两种方案，说明各自的取舍。',
    ],
    acceptance: [
      'Deliver a local API, a restart guide and a report on accuracy and latency using the same 200 held-out tickets for both versions.',
      'ローカルAPIと再起動手順書を納品してください。学習に使っていない同じ200件で両方のモデルを評価し、正解率と応答時間を報告してください。',
      '로컬 API와 재시작 안내서를 제공해 주세요. 학습에서 제외한 동일한 문의 200건으로 두 모델의 정확도와 응답 시간을 측정해 보고해 주세요.',
      '交付本地 API 和重启指南。用同一批未参与训练的 200 条工单评估两个版本，提交准确率和响应时间报告。',
    ],
  },
  {
    id: 's7',
    category: 'data',
    clientType: 'team',
    budget: 3600,
    currency: 'CNY',
    days: 5,
    title: [
      'Map drop-offs in a mobile sign-up flow',
      'モバイル登録画面の離脱ポイントを分析',
      '모바일 회원 가입 단계별 이탈 분석',
      '分析移动端注册流程的用户流失节点',
    ],
    description: [
      'Use anonymized event logs and support notes to find where new users stop signing up. Compare device types and group recurring complaints by step with an AI text classifier.',
      '匿名化した操作ログとサポート記録から、新規ユーザーが登録を中断する箇所を調べます。端末別に比較し、AIでよくある問い合わせを登録ステップごとに分類してください。',
      '익명 처리한 이벤트 로그와 고객 상담 기록으로 신규 사용자가 가입을 중단하는 구간을 찾아 주세요. 기기별 차이를 비교하고 AI로 반복되는 불편 사항을 가입 단계별로 분류해 주세요.',
      '结合匿名事件日志和客服记录，找出新用户在哪一步放弃注册。比较不同设备的表现，并用 AI 文本分类器按注册步骤归纳常见反馈。',
    ],
    acceptance: [
      'Share a reproducible notebook, a funnel chart and two experiments to try. Document how you handled missing events and duplicate sessions.',
      '再実行できる分析ノートブック、ファネル図、実験案2件を共有してください。イベントの欠損やセッションの重複の扱いも記載してください。',
      '다시 실행할 수 있는 분석 노트북, 퍼널 차트와 실험 제안 2건을 공유해 주세요. 누락된 이벤트와 중복 세션을 처리한 방법도 기록해 주세요.',
      '提交可复现的分析笔记本、漏斗图和两个实验建议，并注明缺失事件与重复会话的处理方式。',
    ],
  },
  {
    id: 's8',
    category: 'commerce',
    clientType: 'individual',
    budget: 50000,
    currency: 'JPY',
    days: 6,
    title: [
      'Write Japanese listings for a ceramics shop',
      '陶器店の日本語商品ページを作成',
      '도자기 쇼핑몰의 일본어 상품 소개 작성',
      '为陶器网店撰写日文商品详情',
    ],
    description: [
      'Use AI to draft Japanese copy for 18 handmade cups and bowls, then edit each listing by hand. Keep the maker’s voice and check every size and care instruction against my catalog.',
      '手作りのカップや器18点について、AIで日本語の下書きを作り、1点ずつ人の手で推敲してください。作り手の語り口を残し、寸法とお手入れ方法はカタログと照合してください。',
      '수제 컵과 그릇 18점의 일본어 상품 설명을 AI로 초안 작성한 뒤 하나씩 직접 다듬어 주세요. 작가의 말투를 살리고 규격과 관리 방법은 카탈로그와 대조해 주세요.',
      '用 AI 为 18 款手工杯碗起草日文介绍，再逐条人工润色。保留手艺人的语气，所有尺寸和养护说明都要与我的产品目录核对。',
    ],
    acceptance: [
      'Supply an import-ready CSV with a title, short description and search terms for each item, plus a glossary of glaze names.',
      '各商品のタイトル、短い説明、検索キーワードをまとめたインポート用CSVと、釉薬名の用語集を納品してください。',
      '상품별 제목, 짧은 설명과 검색어를 담은 업로드용 CSV 파일과 유약 명칭 용어집을 제출해 주세요.',
      '交付可直接导入的 CSV 文件，每款商品包含标题、短描述和搜索词，另附釉色术语表。',
    ],
  },
  {
    id: 's9',
    category: 'training',
    clientType: 'company',
    budget: 550,
    currency: 'USD',
    days: 8,
    title: [
      'Run an AI workshop for a newsroom',
      '編集部向けにAI活用ワークショップを開催',
      '편집국을 위한 AI 활용 워크숍 진행',
      '为新闻编辑部举办 AI 实操培训',
    ],
    description: [
      'Teach a small editorial team to summarize public interviews and verify quotations. Build a hands-on exercise around a transcript with a few deliberate transcription errors.',
      '少人数の編集チームに、公開インタビューの要約と引用の確認方法を教えてください。意図的に誤りを加えた文字起こしを使い、実習を行ってください。',
      '소규모 편집팀에 공개 인터뷰를 요약하고 인용문을 검증하는 방법을 알려 주세요. 일부러 오류를 섞은 녹취록을 이용해 실습을 구성해 주세요.',
      '教小型编辑团队如何总结公开采访并核实引语。准备一份刻意保留几处转写错误的采访稿，带大家动手练习。',
    ],
    acceptance: [
      'Lead a 90-minute online session and share the exercise, answer key and a one-page checklist for verifying AI drafts.',
      '90分のオンライン研修を実施し、課題と解答例、AI原稿の確認用チェックリスト1枚を共有してください。',
      '온라인 강의를 90분간 진행하고 실습 자료, 정답과 AI 초안 검토용 체크리스트 한 장을 공유해 주세요.',
      '完成 90 分钟线上教学，并分享练习题、参考答案和一页 AI 初稿核查清单。',
    ],
  },
]

const talents = [
  {
    id: 's1',
    name: 'Morgan Li',
    identity: 'indie',
    languages: ['English', '简体中文'],
    skills: ['fullstack', 'automation', 'product'],
    directions: ['agents', 'apps', 'workflow'],
    bio: [
      'I build research agents for small teams. I can turn a spreadsheet of companies into a searchable workspace with source links and a human review step.',
      '少人数のチーム向けにリサーチエージェントを開発しています。企業一覧の表を、出典リンク付きで検索や担当者の確認ができるツールに仕立てます。',
      '소규모 팀을 위한 조사 에이전트를 만듭니다. 기업 목록이 담긴 시트를 바탕으로 출처를 검색하고 담당자가 결과를 검토하는 작업 공간을 구축할 수 있습니다.',
      '我为小团队开发调研智能体。可以把一张企业名单做成可检索的工作台，为每条信息附上来源，并加入人工审核环节。',
    ],
  },
  {
    id: 's2',
    name: 'Morrow Studio',
    identity: 'studio',
    languages: ['English', '한국어', '简体中文'],
    skills: ['video', 'audio', 'design'],
    directions: ['creative', 'commerce'],
    bio: [
      'We pair AI storyboards with product photography and original sound. Send us a few product shots for a short launch film or a series of vertical ads.',
      'AIで作る絵コンテに商品写真とオリジナルの音を組み合わせます。数枚の商品写真から、新作紹介の短編映像や縦型広告のシリーズを制作します。',
      'AI 스토리보드에 제품 사진과 직접 만든 사운드를 더합니다. 제품 사진 몇 장으로 출시 영상이나 세로형 광고 시리즈를 제작합니다.',
      '我们把 AI 分镜、商品实拍和原创音效结合起来。提供几张产品照片，就能一起制作新品短片或一组竖屏广告。',
    ],
  },
  {
    id: 's3',
    name: 'Mina Seo',
    identity: 'student',
    languages: ['English', '한국어'],
    skills: ['frontend', 'design', 'analytics'],
    directions: ['apps', 'data'],
    bio: [
      'I study interaction design and build mobile web prototypes. I take on short projects such as visual search demos, chart redesigns and usability tests.',
      '大学でインタラクションデザインを学びながら、モバイルWebの試作品を作っています。画像検索のデモ、グラフの改善、使いやすさのテストなどの短期案件に対応します。',
      '인터랙션 디자인을 전공하며 모바일 웹 프로토타입을 만듭니다. 이미지 검색 데모, 차트 디자인 개선, 사용성 테스트 같은 단기 프로젝트를 맡습니다.',
      '我正在学习交互设计，擅长制作移动网页原型。可以承接图片搜索演示、图表改版和可用性测试等短期项目。',
    ],
  },
  {
    id: 's4',
    name: 'Ellis Tan',
    identity: 'employed',
    languages: ['简体中文', 'English'],
    skills: ['backend', 'ml', 'devops'],
    directions: ['models', 'support', 'agents'],
    bio: [
      'I help teams run small language models on their own servers. I can benchmark response times, connect a private knowledge base and document the deployment.',
      '自社サーバーで小型言語モデルを運用したいチームを支援します。応答時間の測定、社内ナレッジベースとの連携、導入手順書の作成に対応します。',
      '사내 서버에서 소형 언어 모델을 운영하는 팀을 돕습니다. 응답 시간 측정, 사내 지식 베이스 연동, 배포 문서 작성을 맡을 수 있습니다.',
      '我帮助团队在自有服务器上运行小型语言模型。可以测试响应时间、接入内部知识库，并编写部署文档。',
    ],
  },
  {
    id: 's5',
    name: 'Nami Kito',
    identity: 'freelancer',
    languages: ['日本語', 'English'],
    skills: ['writing', 'translation', 'marketing'],
    directions: ['commerce', 'support', 'creative'],
    bio: [
      'I edit English and Japanese copy for online shops. I can review AI product descriptions, build a bilingual glossary or rewrite support replies in your brand’s voice.',
      'オンラインショップの英語と日本語の原稿を編集します。AIが書いた商品説明の校正、日英用語集の作成、ブランドに合わせた問い合わせ文面の改善をお任せください。',
      '온라인 쇼핑몰의 영어와 일본어 문구를 다듬습니다. AI 상품 설명 검수, 영일 용어집 제작, 브랜드 어조에 맞는 고객 응대 문구 작성을 맡습니다.',
      '我为网店编辑英文和日文文案。可以审核 AI 撰写的商品介绍、整理双语术语表，或用品牌惯用的语气改写客服回复。',
    ],
  },
  {
    id: 's6',
    name: 'Ari Lin',
    identity: 'founder',
    languages: ['简体中文', 'English'],
    skills: ['teaching', 'automation', 'analytics'],
    directions: ['training', 'workflow', 'data'],
    bio: [
      'I run workshops for operations teams. Bring an anonymized report and I’ll teach your team to automate weekly updates and check the numbers before sharing them.',
      '業務部門向けの研修を企画しています。匿名化したレポートを教材に、週次更新の自動化と共有前の数字の確認方法を実践形式で教えます。',
      '운영팀을 위한 실습 교육을 진행합니다. 익명 처리한 보고서를 준비해 주시면 주간 업데이트를 자동화하고 공유 전에 수치를 검증하는 방법을 알려 드립니다.',
      '我面向运营团队开展实操培训。带上一份匿名报告，我会教大家如何自动更新周报，并在分享前核对关键数字。',
    ],
  },
]

export function catalog(lang = 'en') {
  const index = Math.max(0, languages.indexOf(lang))
  const translate = (rows) =>
    Object.fromEntries(Object.entries(rows).map(([key, values]) => [key, values[index]]))

  return {
    directions: translate(directions),
    skills: translate(skills),
    identities: translate(identities),
    clientTypes: translate(clientTypes),
    projects: projects.map(({ title, description, acceptance, ...project }) => ({
      ...project,
      title: title[index],
      description: description[index],
      acceptance: acceptance[index],
      company: '',
    })),
    talents: talents.map(({ languages, skills, directions, bio, ...talent }) => ({
      ...talent,
      languages: [...languages],
      skills: [...skills],
      directions: [...directions],
      bio: bio[index],
      portfolio: '',
      available: true,
    })),
  }
}
