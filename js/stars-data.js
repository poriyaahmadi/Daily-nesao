// A compact bright-star catalogue (J2000 equinox) and constellation figures for js/birthsky.js.
// Each star: id -> [RA hours, Dec degrees, visual magnitude, B-V colour index].
// Values follow the Yale Bright Star Catalogue to about 0.01h / 0.1°, far finer than the view needs.
// Precession from J2000 to 2007 (~6 arcmin) is ignored on purpose.
// Variable stars carry a typical magnitude. Entries marked `// ~` have a less certain last digit in
// magnitude or colour (written from memory of the catalogue, not looked up); positions are not affected.

export const STARS={
  // ── Orion ──
  betelgeuse:[5.9195,7.407,0.50,1.85],rigel:[5.2423,-8.202,0.13,-0.03],bellatrix:[5.4189,6.350,1.64,-0.22],
  alnilam:[5.6036,-1.202,1.69,-0.18],alnitak:[5.6793,-1.943,1.77,-0.21],mintaka:[5.5334,-0.299,2.23,-0.22],
  saiph:[5.7959,-9.670,2.07,-0.17],meissa:[5.5856,9.934,3.39,-0.16],
  // ── Canis Major / Minor, Lepus, Columba ──
  sirius:[6.7525,-16.716,-1.46,0.00],mirzam:[6.3783,-17.956,1.98,-0.23],adhara:[6.9771,-28.972,1.50,-0.21],
  wezen:[7.1399,-26.393,1.83,0.68],aludra:[7.4016,-29.303,2.45,-0.08],procyon:[7.6550,5.225,0.34,0.42],
  gomeisa:[7.4525,8.289,2.89,-0.10],arneb:[5.5455,-17.822,2.58,0.21],nihal:[5.4709,-20.759,2.84,0.82],
  phact:[5.6608,-34.074,2.65,-0.12],
  // ── Taurus, Pleiades, Auriga, Gemini ──
  aldebaran:[4.5987,16.509,0.86,1.54],elnath:[5.4382,28.608,1.65,-0.13],zetaTau:[5.6274,21.143,3.00,-0.19],
  ain:[4.4769,19.180,3.53,1.01],gammaTau:[4.3299,15.628,3.65,0.99],deltaTau:[4.3825,17.543,3.76,0.98],
  alcyone:[3.7914,24.105,2.87,-0.09],
  capella:[5.2782,45.998,0.08,0.80],menkalinan:[5.9921,44.948,1.90,0.03],thetaAur:[5.9954,37.213,2.62,-0.08],
  hassaleh:[4.9498,33.166,2.69,1.53],epsAur:[5.0328,43.823,3.03,0.54],// ~
  pollux:[7.7553,28.026,1.14,1.00],castor:[7.5767,31.888,1.58,0.03],alhena:[6.6285,16.399,1.93,0.00],
  tejat:[6.3827,22.514,2.87,1.64],mebsuta:[6.7322,25.131,2.98,1.40],wasat:[7.3354,21.982,3.53,0.34],alzirr:[6.7548,12.896,3.35,0.43],
  // ── Perseus, Andromeda, Cassiopeia, Cepheus, Triangulum, Aries ──
  mirfak:[3.4054,49.861,1.79,0.48],algol:[3.1361,40.956,2.09,-0.05],epsPer:[3.9642,40.010,2.89,-0.18],
  zetaPer:[3.9022,31.884,2.85,0.12],deltaPer:[3.7154,47.788,3.01,-0.13],gammaPer:[3.0799,53.506,2.93,0.70],
  alpheratz:[0.1398,29.090,2.06,-0.11],mirach:[1.1622,35.621,2.05,1.58],almach:[2.0650,42.330,2.10,1.37],deltaAnd:[0.6555,30.861,3.27,1.28],
  schedar:[0.6751,56.537,2.24,1.17],caph:[0.1530,59.150,2.27,0.34],gammaCas:[0.9451,60.717,2.47,-0.15],
  ruchbah:[1.4303,60.235,2.68,0.13],segin:[1.9066,63.670,3.37,-0.15],
  alderamin:[21.3097,62.586,2.45,0.26],alfirk:[21.4777,70.561,3.23,-0.22],errai:[23.6558,77.632,3.21,1.03],
  zetaCep:[22.1809,58.201,3.35,1.57],iotaCep:[22.8280,66.200,3.52,1.05],
  betaTri:[2.1590,34.987,3.00,0.14],hamal:[2.1196,23.462,2.00,1.15],sheratan:[1.9107,20.808,2.64,0.13],
  // ── Pegasus, Aquarius, Capricornus, Piscis Austrinus, Cetus, Grus, Phoenix ──
  markab:[23.0793,15.205,2.49,-0.04],scheat:[23.0629,28.083,2.42,1.67],algenib:[0.2206,15.184,2.83,-0.23],
  enif:[21.7364,9.875,2.39,1.53],homam:[22.6910,10.831,3.40,-0.09],biham:[22.1700,6.198,3.53,0.08],
  sadalsuud:[21.5260,-5.571,2.87,0.83],sadalmelik:[22.0964,-0.320,2.94,0.98],skat:[22.9108,-15.821,3.27,0.05],zetaAqr:[22.4805,-0.020,3.65,0.38],// ~
  dabih:[20.3502,-14.781,3.05,0.79],algedi:[20.3001,-12.545,3.57,0.94],gammaCap:[21.6682,-16.662,3.68,0.32],denebAlgedi:[21.7840,-16.127,2.81,0.29],
  fomalhaut:[22.9608,-29.622,1.16,0.09],diphda:[0.7265,-17.987,2.04,1.02],menkar:[3.0380,4.090,2.54,1.64],
  gammaCet:[2.7217,3.236,3.47,0.09],iotaCet:[0.3238,-8.824,3.56,1.22],
  alnair:[22.1372,-46.961,1.73,-0.13],tiaki:[22.7111,-46.885,2.10,1.60],ankaa:[0.4381,-42.306,2.40,1.09],
  // ── Cygnus, Lyra, Aquila, Delphinus ──
  deneb:[20.6905,45.280,1.25,0.09],sadr:[20.3705,40.257,2.23,0.67],gienahCyg:[20.7702,33.970,2.48,1.03],
  deltaCyg:[19.7496,45.131,2.87,-0.03],albireo:[19.5120,27.960,3.05,1.13],zetaCyg:[21.2156,30.227,3.21,0.99],etaCyg:[19.9384,35.083,3.89,1.02],
  vega:[18.6156,38.784,0.03,0.00],sheliak:[18.8347,33.363,3.52,0.00],sulafat:[18.9824,32.690,3.24,-0.05],
  altair:[19.8464,8.868,0.77,0.22],tarazed:[19.7710,10.613,2.72,1.52],alshain:[19.9219,6.407,3.71,0.86],
  deltaAql:[19.4249,3.115,3.36,0.32],zetaAql:[19.0902,13.863,2.99,0.01],thetaAql:[20.1884,-0.821,3.23,-0.07],lambdaAql:[19.1041,-4.882,3.43,-0.09],
  sualocin:[20.6606,15.912,3.77,-0.06],rotanev:[20.6255,14.595,3.63,0.44],
  // ── Hercules, Corona Borealis, Boötes ──
  kornephoros:[16.5037,21.490,2.77,0.94],zetaHer:[16.6881,31.603,2.81,0.65],piHer:[17.2508,36.809,3.16,1.44],
  etaHer:[16.7149,38.922,3.53,0.92],epsHer:[17.0047,30.926,3.92,-0.01],deltaHer:[17.2505,24.839,3.14,0.08],rasalgethi:[17.2441,14.390,3.48,1.44],// ~ variable
  alphecca:[15.5781,26.715,2.23,-0.02],betaCrB:[15.4638,29.106,3.68,0.28],gammaCrB:[15.7124,26.296,3.84,0.00],
  arcturus:[14.2610,19.182,-0.05,1.23],izar:[14.7498,27.074,2.37,0.97],muphrid:[13.9114,18.398,2.68,0.58],
  seginus:[14.5347,38.308,3.03,0.19],deltaBoo:[15.2581,33.315,3.47,0.95],nekkar:[15.0324,40.391,3.50,0.97],rhoBoo:[14.5305,30.371,3.58,1.30],
  // ── Ursa Major / Minor, Draco ──
  dubhe:[11.0621,61.751,1.79,1.07],merak:[11.0307,56.382,2.37,-0.02],phecda:[11.8972,53.695,2.44,0.04],
  megrez:[12.2571,57.033,3.32,0.08],alioth:[12.9005,55.960,1.77,-0.02],mizar:[13.3988,54.925,2.23,0.02],alkaid:[13.7923,49.313,1.86,-0.19],
  polaris:[2.5303,89.264,1.98,0.60],kochab:[14.8451,74.156,2.08,1.47],pherkad:[15.3455,71.834,3.05,0.05],
  epsUMi:[16.7662,82.037,4.21,0.89],deltaUMi:[17.5369,86.586,4.35,0.02],zetaUMi:[15.7343,77.795,4.29,0.04],etaUMi:[16.2918,75.755,4.95,0.37],// ~
  eltanin:[17.9434,51.489,2.23,1.52],rastaban:[17.5072,52.301,2.79,0.98],grumium:[17.8921,56.873,3.75,1.18],
  altais:[19.2093,67.662,3.07,1.00],zetaDra:[17.1464,65.715,3.17,-0.12],etaDra:[16.3999,61.514,2.73,0.91],
  edasich:[15.4155,58.966,3.29,1.16],thuban:[14.0731,64.376,3.65,-0.05],
  // ── Leo, Cancer, Hydra, Virgo, Corvus, Libra ──
  regulus:[10.1395,11.967,1.35,-0.11],denebola:[11.8177,14.572,2.14,0.09],algieba:[10.3329,19.842,2.08,1.13],
  zosma:[11.2351,20.524,2.56,0.12],chertan:[11.2373,15.430,3.33,-0.01],epsLeo:[9.7642,23.774,2.98,0.81],
  muLeo:[9.8794,26.007,3.88,1.22],etaLeo:[10.1222,16.763,3.48,-0.03],betaCnc:[8.2753,9.186,3.52,1.48],
  alphard:[9.4598,-8.659,1.98,1.44],
  spica:[13.4199,-11.161,0.97,-0.23],porrima:[12.6943,-1.449,2.74,0.36],vindemiatrix:[13.0363,10.959,2.83,0.94],
  deltaVir:[12.9267,3.397,3.38,1.58],zavijava:[11.8448,1.765,3.61,0.55],zetaVir:[13.5783,-0.596,3.37,0.11],
  gienahCrv:[12.2634,-17.542,2.59,-0.11],algorab:[12.4977,-16.515,2.95,-0.05],kraz:[12.5731,-23.397,2.65,0.89],epsCrv:[12.1687,-22.620,3.00,1.33],
  zubenelgenubi:[14.8480,-16.042,2.75,0.15],zubeneschamali:[15.2834,-9.383,2.61,-0.11],
  // ── Ophiuchus, Serpens, Scorpius, Sagittarius ──
  rasalhague:[17.5822,12.560,2.08,0.15],cebalrai:[17.7245,4.567,2.77,1.16],sabik:[17.1730,-15.725,2.43,0.06],
  zetaOph:[16.6193,-10.567,2.56,0.02],yedPrior:[16.2391,-3.694,2.74,1.58],yedPost:[16.3054,-4.692,3.24,0.96],kappaOph:[16.9612,9.375,3.20,1.15],
  unukalhai:[15.7378,6.426,2.63,1.17],etaSer:[18.3552,-2.899,3.26,0.94],
  antares:[16.4901,-26.432,0.96,1.83],acrab:[16.0906,-19.806,2.62,-0.07],dschubba:[16.0056,-22.622,2.29,-0.12],
  piSco:[16.1100,-26.114,2.89,-0.19],sigmaSco:[16.3531,-25.593,2.89,0.13],tauSco:[16.5980,-28.216,2.82,-0.25],
  epsSco:[16.8361,-34.293,2.29,1.15],mu1Sco:[16.8645,-38.047,3.08,-0.20],zeta2Sco:[16.9097,-42.362,3.62,1.37],
  etaSco:[17.2026,-43.239,3.33,0.41],sargas:[17.6219,-42.998,1.86,0.40],iota1Sco:[17.7931,-40.127,2.99,0.51],
  kappaSco:[17.7081,-39.030,2.39,-0.17],shaula:[17.5601,-37.104,1.62,-0.22],lesath:[17.5127,-37.296,2.70,-0.22],
  kausAustralis:[18.4029,-34.385,1.85,-0.03],kausMedia:[18.3499,-29.828,2.70,1.38],kausBorealis:[18.4662,-25.422,2.81,1.04],
  alnasl:[18.0968,-30.424,2.99,1.00],nunki:[18.9211,-26.297,2.05,-0.13],ascella:[19.0435,-29.880,2.60,0.08],
  phiSgr:[18.7609,-26.991,3.17,-0.11],tauSgr:[19.1157,-27.671,3.32,1.19],
  // ── far southern sky (computed, rarely or never above this horizon) ──
  canopus:[6.3992,-52.696,-0.74,0.15],achernar:[1.6286,-57.237,0.46,-0.16],rigilKent:[14.6600,-60.834,-0.27,0.71],
  hadar:[14.0637,-60.373,0.61,-0.23],acrux:[12.4433,-63.099,0.76,-0.24],mimosa:[12.7953,-59.689,1.25,-0.23],
  gacrux:[12.5194,-57.113,1.63,1.60],miaplacidus:[9.2200,-69.717,1.67,0.07],avior:[8.3752,-59.510,1.86,1.28],
  atria:[16.8111,-69.028,1.91,1.45],peacock:[20.4275,-56.735,1.94,-0.20],menkent:[14.1114,-36.370,2.06,1.01],
  muhlifain:[12.6919,-48.960,2.17,-0.01],naos:[8.0597,-40.003,2.21,-0.27],aspidiske:[9.2848,-59.275,2.21,0.18],
  suhail:[9.1333,-43.433,2.21,1.66],alphaLup:[14.6988,-47.388,2.30,-0.15],etaCen:[14.5918,-42.158,2.31,-0.19],
  kappaVel:[9.3680,-55.011,2.47,-0.14],cursa:[5.1308,-5.086,2.79,0.13],zaurak:[3.9672,-13.509,2.95,1.59],
};

// Constellation figures as chains of star ids. fa: the Persian name shown on tap.
export const FIGURES=[
  {id:'cyg',fa:'ماکیان (قو)',lines:[['deneb','sadr','gienahCyg','zetaCyg'],['deltaCyg','sadr','etaCyg','albireo']]},
  {id:'lyr',fa:'شلیاق (چنگ)',lines:[['vega','sheliak','sulafat','vega']]},
  {id:'aql',fa:'عقاب',lines:[['tarazed','altair','alshain'],['altair','deltaAql','lambdaAql'],['deltaAql','zetaAql'],['deltaAql','thetaAql']]},
  {id:'del',fa:'دلفین',lines:[['sualocin','rotanev']]},
  {id:'her',fa:'زانوزده (هرکول)',lines:[['zetaHer','etaHer','piHer','epsHer','zetaHer'],['zetaHer','kornephoros'],['epsHer','deltaHer','rasalgethi']]},
  {id:'crb',fa:'تاج شمالی',lines:[['betaCrB','alphecca','gammaCrB']]},
  {id:'boo',fa:'گاوران',lines:[['arcturus','izar','deltaBoo','nekkar','seginus','rhoBoo','arcturus'],['arcturus','muphrid']]},
  {id:'uma',fa:'خرس بزرگ (دب اکبر)',lines:[['dubhe','merak','phecda','megrez','dubhe'],['megrez','alioth','mizar','alkaid']]},
  {id:'umi',fa:'خرس کوچک و ستاره‌ی قطبی',lines:[['polaris','deltaUMi','epsUMi','zetaUMi','kochab','pherkad','etaUMi','zetaUMi']]},
  {id:'dra',fa:'اژدها',lines:[['eltanin','rastaban','grumium','eltanin'],['grumium','altais','zetaDra','etaDra','edasich','thuban']]},
  {id:'cas',fa:'ذات‌الکرسی',lines:[['caph','schedar','gammaCas','ruchbah','segin']]},
  {id:'cep',fa:'قیفاووس',lines:[['alderamin','alfirk','errai','iotaCep','zetaCep','alderamin']]},
  {id:'and',fa:'زن در زنجیر (آندرومدا)',lines:[['alpheratz','deltaAnd','mirach','almach']]},
  {id:'peg',fa:'اسب بالدار',lines:[['alpheratz','scheat','markab','algenib','alpheratz'],['markab','homam','biham','enif']]},
  {id:'per',fa:'برساوش',lines:[['gammaPer','mirfak','deltaPer','epsPer','zetaPer'],['mirfak','algol']]},
  {id:'tri',fa:'سه‌گوش',lines:[['betaTri','almach']]},
  {id:'ari',fa:'بره (حمل)',lines:[['hamal','sheratan']]},
  {id:'aur',fa:'ارابه‌ران',lines:[['capella','menkalinan','thetaAur','elnath','hassaleh','epsAur','capella']]},
  {id:'tau',fa:'گاو (ثور)',lines:[['aldebaran','gammaTau','deltaTau','ain','elnath'],['aldebaran','zetaTau'],['gammaTau','alcyone']]},
  {id:'gem',fa:'دوپیکر (جوزا)',lines:[['castor','mebsuta','tejat'],['pollux','wasat','alhena'],['wasat','alzirr']]},
  {id:'ori',fa:'شکارچی (جبار)',lines:[['betelgeuse','alnitak','alnilam','mintaka','bellatrix'],['betelgeuse','meissa','bellatrix'],['alnitak','saiph'],['mintaka','rigel']]},
  {id:'cma',fa:'سگ بزرگ',lines:[['mirzam','sirius','adhara','wezen','aludra'],['wezen','sirius']]},
  {id:'cmi',fa:'سگ کوچک',lines:[['procyon','gomeisa']]},
  {id:'leo',fa:'شیر (اسد)',lines:[['regulus','etaLeo','algieba','zosma','denebola','chertan','regulus'],['algieba','muLeo','epsLeo']]},
  {id:'vir',fa:'خوشه (سنبله)',lines:[['spica','porrima','deltaVir','vindemiatrix'],['porrima','zavijava'],['spica','zetaVir','deltaVir']]},
  {id:'crv',fa:'کلاغ',lines:[['gienahCrv','algorab','kraz','epsCrv','gienahCrv']]},
  {id:'lib',fa:'ترازو (میزان)',lines:[['zubenelgenubi','zubeneschamali']]},
  {id:'oph',fa:'مارافسا',lines:[['rasalhague','cebalrai','sabik','zetaOph','yedPost','yedPrior'],['rasalhague','kappaOph','yedPrior']]},
  {id:'sco',fa:'کژدم (عقرب)',lines:[['acrab','dschubba','piSco'],['dschubba','sigmaSco','antares','tauSco','epsSco','mu1Sco','zeta2Sco','etaSco','sargas','iota1Sco','kappaSco','shaula','lesath']]},
  {id:'sgr',fa:'کماندار (قوس)',lines:[['alnasl','kausMedia','kausAustralis','alnasl'],['kausMedia','kausBorealis','phiSgr','kausMedia'],['phiSgr','nunki','tauSgr','ascella','phiSgr'],['kausAustralis','ascella']]},
  {id:'cap',fa:'بزغاله (جدی)',lines:[['algedi','dabih','denebAlgedi','gammaCap','algedi']]},
  {id:'aqr',fa:'آبریز (دلو)',lines:[['sadalsuud','sadalmelik','zetaAqr'],['sadalmelik','skat']]},
  {id:'gru',fa:'درنا',lines:[['alnair','tiaki']]},
];

/** B-V colour index → an RGB triplet (0..1) for drawing. */
export function bvToRgb(bv){
  const t=Math.max(-.4,Math.min(2,bv));
  const stops=[[-.4,[.62,.72,1]],[0,[.86,.9,1]],[.4,[1,.98,.94]],[.8,[1,.9,.75]],[1.2,[1,.8,.6]],[2,[1,.62,.42]]];
  for(let i=1;i<stops.length;i++){const[a,ca]=stops[i-1],[b,cb]=stops[i];if(t<=b){const k=(t-a)/(b-a);return ca.map((v,j)=>v+(cb[j]-v)*k);}}
  return stops[stops.length-1][1];
}
