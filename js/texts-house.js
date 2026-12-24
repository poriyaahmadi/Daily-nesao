// Texts for Nesa's little house (js/house.js). Everything here can be edited freely.
const fa=n=>Number(n).toLocaleString('fa-IR');

export const HOUSE_TEXT={
  title:'خونه‌ی کوچیک نسا',
  subtitle:'هر گلی که باز میشه، یه چیز تازه میاد تو خونه',
  close:'بستن',
  unlocked:(a,b)=>`${fa(a)} از ${fa(b)} وسیله`,
  hint:'وسیله‌ها رو بکش و جابه‌جا کن، روشون بزن تا رنگشون رو عوض کنی',
  need:n=>`${fa(n)} گل دیگه`,
  lockedMsg:n=>`این یکی هنوز قفله؛ ${fa(n)} گل دیگه که باز بشه، مال تو میشه 🌸`,
  colour:'رنگ',
  lampOn:'روشنش کن',
  lampOff:'خاموشش کن',
  play:'یه آهنگ بذار',
  hug:'بغلش کن',
  chime:'دینگ دانگ',
  fixed:'این یکی جاش ثابته',
  noSpot:'جای خالی پیدا نشد',
  newItem:'تازه!',
  newMany:n=>`${fa(n)} تا وسیله‌ی تازه اومده خونه! 🎀`,
  nesaTap:['سلام! خوش اومدی خونه‌م 🏡','اینجا رو خیلی دوست دارم','پشمک امشب خیلی تنبله 😄'],
  catTap:'میو 🐾',
};

export const ITEM_NAMES={
  rug:'فرش گرد',
  bed:'تخت',
  lamp:'آباژور',
  plant:'گلدون',
  lights:'ریسه‌ی چراغ',
  bookshelf:'قفسه‌ی کتاب',
  armchair:'مبل راحتی',
  catbed:'جای خواب پشمک',
  cushion:'پوف',
  painting:'تابلوی گل',
  gramophone:'گرامافون',
  table:'میز چای',
  clock:'ساعت دیواری',
  mirror:'آینه',
  teddy:'خرس عروسکی',
};
