// ─────────────────────────────────────────────────────────────────────────────
// Worlds: every text you might want to edit for the pop-up book and the
// journey into the flower lives in this file.
// ─────────────────────────────────────────────────────────────────────────────

const fa=n=>Number(n).toLocaleString('fa-IR');

/** The 3D pop-up book. */
export const BOOK_TEXT={
  title:'دفتر گل‌های نسا',
  hint:'برای ورق زدن، صفحه رو بکش',
  close:'بستن',
  day:n=>`روز ${fa(n)}`,
  slider:n=>`روز ${fa(n)} از ۳۰`,
  noJournal:'این روز چیزی ننوشتی… ولی گلش این‌جاست.',
  notBloomed:'این گل اون روز کامل شکوفا نشد، ولی هنوز قشنگه.',
  locked:'این صفحه هنوز سفیده؛ گلش تو راهه.',
  photoLabel:'عکس اون روز',
};

/** The journey into the flower. */
export const WORLD_TEXT={
  back:'برگردیم بیرون',
  hint:'دور و برت رو نگاه کن… یه چیزی این‌جا قایم شده',
  tapStamen:'به چراغ‌ها دست بزن',
  welcome:name=>`به دل ${name} خوش اومدی`,
  found:'پیداش کردی ✨',
  close:'باشه',
};

/**
 * Hidden notes inside the flowers. One is picked for each flower (the same flower always hides the same note).
 * PLACEHOLDER: replace with your own short words to Nesa.
 */
export const HIDDEN_NOTES=[
  'اگه تا این‌جا اومدی، یعنی کنجکاوی‌ت هنوز مثل بچگی‌هاته. همینو دوست دارم.',
  'این گوشه‌ی کوچیک رو فقط برای تو ساختم. هیچ‌کس دیگه این‌جا رو نمی‌بینه.',
  'وسط هر گل یه دنیای آرومه؛ امیدوارم وسط روز تو هم یه همچین جایی باشه.',
  'یه نفس عمیق بکش. این‌جا هیچ عجله‌ای نیست.',
  'هر وقت دلت گرفت، یادت باشه یکی اون دورتر داره بهت فکر می‌کنه.',
  'تو از همه‌ی این گل‌ها قشنگ‌تر بلدی خوشحال کنی.',
  'این نور‌ها رو روشن گذاشتم که هیچ‌وقت این‌جا تاریک نباشه.',
  'یه آرزو کن و یکی از گرده‌ها رو فوت کن. قبوله.',
  'از کرج تا استانبول راه زیاده، ولی تا دل این گل فقط یه لمسه.',
  'ممنونم که هر روز میای سر بزنی. همین برام کلی معنی داره.',
];
