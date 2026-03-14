export type Lang = "ja" | "en";

export const LANG_LABELS: Record<Lang, string> = {
  ja: "日本語",
  en: "English",
};

const translations = {
  ja: {
    // Nav
    nav_profile: "プロフィール",
    nav_credits: "クレジット",
    nav_plans: "料金プラン",
    nav_developer: "開発者",
    nav_settings: "設定",
    nav_help: "ヘルプ",
    nav_history: "利用履歴",
    nav_admin: "管理ダッシュボード",
    nav_logout: "ログアウト",
    nav_login: "ログイン",
    nav_register: "新規登録",

    // Home LP
    hero_title1: "SIN JAPAN AI で",
    hero_title2: "すべての AI がつかえる。",
    hero_subtitle: "ChatGPT・Claude・Gemini・Grok etc…\nチャット、画像生成、動画生成、AIエージェントまで。すべてを一つのインターフェースで。",
    search_heading: "何を検索しましょうか？",
    search_placeholder: "チャット、画像生成、動画生成、エージェントを検索...",
    see_all: "全てを見る",
    search_results: "「{q}」の検索結果 — {n} 件",
    no_results: "該当するモデルが見つかりませんでした。",

    // Category labels
    cat_chat: "チャット",
    cat_images: "画像",
    cat_videos: "動画",
    cat_code: "コード",
    cat_audio: "音声",
    cat_writing: "文章",
    cat_agents: "エージェント",

    // Login
    login_title: "ログイン",
    continue_google: "Google で続行",
    continue_apple: "Apple で続行",
    continue_microsoft: "Microsoft で続行",
    or: "または",
    email_placeholder: "メールアドレス",
    password_placeholder: "パスワード",
    continue_btn: "続行",
    no_account: "アカウントをお持ちでない方は",
    sign_up: "新規登録",
    forgot_password: "パスワードを忘れた方",
    terms: "利用規約",
    privacy: "プライバシーポリシー",

    // Register
    register_title: "新規登録",
    name_placeholder: "お名前",
    password_min_placeholder: "パスワード（8文字以上）",
    create_account: "アカウントを作成",
    already_account: "すでにアカウントをお持ちの方は",
    log_in: "ログイン",

    // Cookie banner
    cookie_title: "クッキーの使用について",
    cookie_desc: "利便性向上・アクセス解析のためクッキーを使用しています。詳細は",
    cookie_desc2: "をご覧ください。",
    cookie_decline: "拒否",
    cookie_accept: "すべて許可",

    // Footer
    footer_lang: "日本語",
  },

  en: {
    // Nav
    nav_profile: "Profile",
    nav_credits: "Credits",
    nav_plans: "Plans",
    nav_developer: "Developer",
    nav_settings: "Settings",
    nav_help: "Help",
    nav_history: "History",
    nav_admin: "Admin Dashboard",
    nav_logout: "Log out",
    nav_login: "Log in",
    nav_register: "Sign up",

    // Home LP
    hero_title1: "Access All AI",
    hero_title2: "with SIN JAPAN AI.",
    hero_subtitle: "ChatGPT · Claude · Gemini · Grok and more…\nChat, image generation, video, AI agents — all in one interface.",
    search_heading: "What are you looking for?",
    search_placeholder: "Search chat, images, video, agents...",
    see_all: "See all",
    search_results: "Results for \"{q}\" — {n} items",
    no_results: "No models found.",

    // Category labels
    cat_chat: "Chat",
    cat_images: "Images",
    cat_videos: "Videos",
    cat_code: "Code",
    cat_audio: "Audio",
    cat_writing: "Writing",
    cat_agents: "Agents",

    // Login
    login_title: "Log in",
    continue_google: "Continue with Google",
    continue_apple: "Continue with Apple",
    continue_microsoft: "Continue with Microsoft",
    or: "or",
    email_placeholder: "Email address",
    password_placeholder: "Password",
    continue_btn: "Continue",
    no_account: "Don't have an account?",
    sign_up: "Sign up",
    forgot_password: "Forgot password?",
    terms: "Terms",
    privacy: "Privacy Policy",

    // Register
    register_title: "Sign up",
    name_placeholder: "Your name",
    password_min_placeholder: "Password (8+ characters)",
    create_account: "Create account",
    already_account: "Already have an account?",
    log_in: "Log in",

    // Cookie banner
    cookie_title: "About Cookie Usage",
    cookie_desc: "We use cookies to improve your experience and analyze traffic. See our",
    cookie_desc2: "for details.",
    cookie_decline: "Decline",
    cookie_accept: "Accept All",

    // Footer
    footer_lang: "English",
  },
} as const;

export type TranslationKey = keyof typeof translations.ja;
export type Translations = typeof translations.ja;

export function getTranslations(lang: Lang): Translations {
  return translations[lang];
}
