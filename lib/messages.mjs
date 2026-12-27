// API responses are translated. Project text and profile details stay as entered.
const messages = {
  missing: ['Page not found.', 'ページが見つかりません。', '페이지를 찾을 수 없습니다.', '页面不存在'],
  method: [
    'Method not allowed.',
    'この操作は利用できません。',
    '허용되지 않는 요청입니다.',
    '不支持该请求方式',
  ],
  format: [
    'Send the form as JSON.',
    'JSON 形式で送信してください。',
    'JSON 형식으로 제출하세요.',
    '请以 JSON 格式提交',
  ],
  tooLarge: [
    'This submission is too large.',
    '送信内容が長すぎます。',
    '전송 내용이 너무 깁니다.',
    '提交内容过长',
  ],
  invalid: [
    'Check the form fields.',
    '入力内容を確認してください。',
    '입력한 내용을 확인하세요.',
    '请检查表单内容',
  ],
  origin: [
    'Reload this page and try again.',
    'ページを再読み込みしてください。',
    '페이지를 새로고침하고 다시 시도하세요.',
    '请刷新页面后再试',
  ],
  limited: [
    'Too many attempts. Try again later.',
    'しばらくしてからもう一度お試しください。',
    '잠시 후 다시 시도하세요.',
    '操作过于频繁，请稍后重试',
  ],
  internal: [
    'Something went wrong. Try again later.',
    'エラーが発生しました。後でもう一度お試しください。',
    '오류가 발생했습니다. 잠시 후 다시 시도하세요.',
    '服务暂时不可用，请稍后再试',
  ],
  login: ['Sign in to continue.', 'ログインしてください。', '로그인해 주세요.', '请先登录'],
  credentials: [
    'Incorrect email or password.',
    'メールアドレスまたはパスワードが違います。',
    '이메일 또는 비밀번호가 올바르지 않습니다.',
    '邮箱或密码不正确',
  ],
  email: [
    'Enter a valid email address.',
    '有効なメールアドレスを入力してください。',
    '올바른 이메일 주소를 입력하세요.',
    '请填写有效邮箱',
  ],
  taken: [
    'Email already registered. Sign in to continue.',
    '登録済みのメールアドレスです。ログインしてください。',
    '등록된 이메일입니다. 로그인해 주세요.',
    '该邮箱已注册，请登录',
  ],
  password: [
    'Use 8–128 characters for your password.',
    'パスワードは8〜128文字で入力してください。',
    '비밀번호는 8~128자로 입력하세요.',
    '密码须为 8 至 128 个字符',
  ],
  name: [
    'Use 2–24 characters for your display name.',
    '表示名は2〜24文字で入力してください。',
    '표시 이름은 2~24자로 입력하세요.',
    '昵称须为 2 至 24 个字符',
  ],
  title: [
    'Use 4–80 characters for the project title.',
    'タイトルは4〜80文字で入力してください。',
    '프로젝트 제목은 4~80자로 입력하세요.',
    '项目标题须为 4 至 80 个字符',
  ],
  description: [
    'Describe the project in 10–4,000 characters.',
    'プロジェクトの説明は10〜4,000文字で入力してください。',
    '프로젝트 설명은 10~4,000자로 입력하세요.',
    '项目描述须为 10 至 4,000 个字符',
  ],
  acceptance: [
    'Describe the acceptance criteria in 2–1,500 characters.',
    '検収条件は2〜1,500文字で入力してください。',
    '검수 기준은 2~1,500자로 입력하세요.',
    '验收标准须为 2 至 1,500 个字符',
  ],
  currency: [
    'Choose a supported project currency.',
    '対応するプロジェクト通貨を選択してください。',
    '지원되는 프로젝트 통화를 선택하세요.',
    '请选择支持的项目币种',
  ],
  bidCurrency: [
    'Use the project currency for this bid.',
    'プロジェクトと同じ通貨で提案してください。',
    '프로젝트와 같은 통화로 제안하세요.',
    '请使用项目指定的币种报价',
  ],
  price: [
    'Enter a whole amount from 1 to 10,000,000.',
    '金額は1〜10,000,000の整数で入力してください。',
    '금액을 1~10,000,000 범위의 정수로 입력하세요.',
    '金额须为 1 至 10,000,000 的整数',
  ],
  deadline: [
    'Choose tomorrow or later (UTC+8).',
    '明日以降の日付を選択してください（UTC+8）。',
    '내일 이후 날짜를 선택하세요(UTC+8).',
    '请选择明天或之后的日期（北京时间）',
  ],
  days: [
    'Enter a duration of 1–365 days.',
    '納期は1〜365日で入力してください。',
    '작업 기간을 1~365일로 입력하세요.',
    '交付周期须为 1 至 365 天',
  ],
  bidMessage: [
    'Describe your offer in 5–1,500 characters.',
    '提案内容は5〜1,500文字で入力してください。',
    '제안 내용은 5~1,500자로 입력하세요.',
    '报价说明须为 5 至 1,500 个字符',
  ],
  notes: [
    'Use 2–1,500 characters for your notes.',
    '説明は2〜1,500文字で入力してください。',
    '내용은 2~1,500자로 입력하세요.',
    '说明须为 2 至 1,500 个字符',
  ],
  bio: [
    'Write a bio of 10–1,500 characters.',
    '自己紹介は10〜1,500文字で入力してください。',
    '자기소개는 10~1,500자로 입력하세요.',
    '个人简介须为 10 至 1,500 个字符',
  ],
  languages: [
    'Add up to 12 languages, each up to 24 characters.',
    '言語は12個まで、各24文字以内で入力してください。',
    '언어를 각각 최대 24자로 12개까지 입력하세요.',
    '最多可填 12 种语言，每项最多 24 个字符',
  ],
  tags: [
    'Add 1–15 items, each up to 24 characters.',
    '項目は1〜15個、各24文字以内で入力してください。',
    '각각 최대 24자로 1~15개 항목을 입력하세요.',
    '请填写 1 至 15 项，每项最多 24 个字符',
  ],
  link: [
    'Enter a valid HTTPS link without credentials.',
    '認証情報を含まない HTTPS リンクを入力してください。',
    '인증 정보가 없는 올바른 HTTPS 링크를 입력하세요.',
    '请填写不含登录凭据的有效 HTTPS 链接',
  ],
  forbidden: [
    'You cannot perform this action.',
    'この操作を行う権限がありません。',
    '이 작업을 수행할 권한이 없습니다.',
    '无权执行此操作',
  ],
  project: [
    'Project not found.',
    'プロジェクトが見つかりません。',
    '프로젝트를 찾을 수 없습니다.',
    '找不到该项目',
  ],
  closed: [
    'This project is closed for bids.',
    'このプロジェクトの募集は終了しました。',
    '이 프로젝트의 모집이 마감되었습니다.',
    '该项目已结束招募',
  ],
  state: [
    'Project status changed. Refresh and try again.',
    '状態が変わりました。再読み込みしてください。',
    '프로젝트 상태가 변경되었습니다. 새로고침하세요.',
    '项目状态已变更，请刷新后再试',
  ],
  own: [
    'You cannot bid on your own project.',
    '自分のプロジェクトには応募できません。',
    '본인의 프로젝트에는 지원할 수 없습니다.',
    '不能对自己发布的项目报价',
  ],
  duplicate: [
    'You have already submitted a bid.',
    'すでに応募済みです。',
    '이미 제안서를 제출했습니다.',
    '你已提交过报价',
  ],
  bid: ['Bid not found.', '提案が見つかりません。', '제안서를 찾을 수 없습니다.', '找不到该报价'],
  talent: [
    'Profile not found.',
    'プロフィールが見つかりません。',
    '프로필을 찾을 수 없습니다.',
    '找不到该公开档案',
  ],
  unavailable: [
    'This person is unavailable.',
    '現在依頼を受け付けていません。',
    '현재 의뢰를 받지 않습니다.',
    '对方暂不接单',
  ],
  invited: [
    'An invitation was already sent.',
    'すでに招待済みです。',
    '이미 초대를 보냈습니다.',
    '已发送过邀请',
  ],
};

export function translate(key, language = '') {
  const locale = language.split(/[,;-]/, 1)[0].trim().toLowerCase();
  const index = ['en', 'ja', 'ko', 'zh'].indexOf(locale);
  return (messages[key] ?? messages.internal)[Math.max(0, index)];
}
