// ─────────────────────────────────────────────────────────────────────────────
// Keepsakes: every text you might want to edit for the bloom film, the poster,
// the secret room and the seasons lives in this file.
// ─────────────────────────────────────────────────────────────────────────────

/** Bloom film / finale film (burned into the video). */
export const RECORD_TEXT={
  brand:'Daily Nesa',
  day:n=>`روز ${Number(n).toLocaleString('fa-IR')}`,     // "روز ۱۲"
  finaleTitle:'سی روز، سی گل',
  recording:'در حال ضبط',
  cancel:'لغو',
  preparing:'داره آماده می‌شه…',
  saved:'فیلم آماده‌ست ♡',
};

/** The herbarium poster. */
export const POSTER_TEXT={
  title:'سی روز، سی گل · برای نسا',
  kicker:'HERBARIUM · DAILY NESA',
  // PLACEHOLDER: one handwritten line from the giver at the bottom of the poster.
  line:'هر کدوم از این گل‌ها یه روزی بود که بهت فکر کردم.',
  dayLabel:n=>`روز ${Number(n).toLocaleString('fa-IR')}`,
  empty:'جای خالی',
  progress:(i,n)=>`گل ${Number(i).toLocaleString('fa-IR')} از ${Number(n).toLocaleString('fa-IR')} داره خشک می‌شه…`,
  finishing:'دارم قابش می‌کنم…',
};

/** The secret room, which opens once every secret has been found. */
export const SECRET_ROOM={
  title:'اتاق مخفی',
  sub:'این‌جا رو فقط کسی پیدا می‌کنه که همه‌ی رازها رو پیدا کرده باشه.',
  close:'برگردیم',
  sign:'— از طرف من، برای تو',
  // PLACEHOLDER: a long letter from the giver (first person, never gendered). Replace with your own words.
  letter:`نسا، سلام.
اگه داری این رو می‌خونی، یعنی همه‌ی رازهای کوچیکی که این گوشه و کنار قایم کرده بودم رو پیدا کردی. راستش وقتی داشتم این‌ها رو می‌ساختم، با خودم فکر می‌کردم آخه کی این‌قدر حوصله داره که هفت بار روی یه آدمک بزنه یا گربه رو پنج بار ناز کنه؟ و حالا تو این‌جایی. همین برام کلی معنی داره.
این اتاق کوچیک رو برای این ساختم که یه جایی باشه فقط مال تو؛ یه جای گرم، با شمع و فانوس و دیوارهایی پر از گل‌هایی که این مدت با هم دیدیم. هر وقت دلت گرفت، یا روزت شلوغ و سنگین بود، بدون که این گوشه همیشه همین‌جاست و در کوچیکش برای تو بازه.
من از کرج تا استانبول نمی‌تونم هر روز برات گل بیارم، ولی می‌تونستم هر روز یه بهونه بسازم که یادت بندازه یکی اون دورتر، هر صبح به فکرته. امیدوارم این سی روز، حتی یه لحظه‌ش، لبخند رو لبت آورده باشه.
ممنونم که هستی، که صبوری، که حتی چیزهای کوچیک رو می‌بینی. این دنیا با تو قشنگ‌تره.
هر وقت خواستی برگرد این‌جا. شمع‌ها روشن می‌مونن.`,
};

/** Seasons: after every 30 days a new garden begins (cycle 0 → season 1, …). */
export const SEASON_TEXT={
  carried:'باغت هنوز اینجاست 🌱',
  tapToStart:'برای شروع بزن',
  seasonWord:n=>`فصل ${Number(n).toLocaleString('fa-IR')}`,
};

/** One entry per season. After the 4th it loops with small variations (see js/season.js). */
export const SEASONS=[
  {title:'باغ اول',tagline:'اولین سی روز، اولین سی گل',
    sub:'یه باغ کوچیک که هر روز یه گل تازه توش باز می‌شه.',
    letterPrefix:''},
  {title:'باغ دوم: ستاره‌ها',tagline:'این بار گل‌ها زیر نور ستاره‌ها باز می‌شن',
    sub:'سی روز دیگه، سی گل دیگه؛ این بار با یه آسمون پرستاره.',
    letterPrefix:'فصل دوم ✨ '},
  {title:'باغ سوم: بارون',tagline:'گل‌هایی که بارون رو دوست دارن',
    sub:'یه فصل نم‌دار و آروم؛ گل‌ها بعد از بارون قشنگ‌ترن.',
    letterPrefix:'فصل سوم ☔ '},
  {title:'باغ چهارم: شکوفه‌ها',tagline:'یه تاج گل برای کسی که این‌همه راه اومده',
    sub:'چهارمین باغ؛ این دیگه یه باغ واقعیه.',
    letterPrefix:'فصل چهارم 🌸 '},
];
