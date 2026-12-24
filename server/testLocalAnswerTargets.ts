import assert from "node:assert/strict";
import { test } from "node:test";
import { processDeepReasoningGraph } from "./deepReasoningGraph";
import { solveUnifiedKnowledge, isIntentCompatible } from "./knowledgeEngine";
import { solveLocalGeneralKnowledge } from "./localGeneralKnowledge";
import { solveLocalMath } from "./localMath";
import { solveRelationalTarget } from "./relationalTargetClassifier";
import { validateAnswerTarget } from "./engineBoostSolvers";
import { detectOptionStructure, solveLocalOptions } from "./quizUtils";
import { parseUniversalQuestionIR } from "./universalQuestionParser";
const graph=(q:string)=>processDeepReasoningGraph(q,parseUniversalQuestionIR(q))?.answer;
function optionAnswer(q:string){const {options,choiceType,requestedCardinality}=detectOptionStructure(q);assert.equal(options.size,4);return solveLocalOptions(q,options,choiceType,requestedCardinality)?.answer;}
test("dynasty precedence",()=>{for(const q of ["Taj Mahal adalah tempat wisata terkenal. Dinasti apa yang membangunnya?","Taj Mahal merupakan peninggalan WANGSA manakah?","Pada masa dinasti apa Taj Mahal dibangun?"])assert.match(graph(q)??"",/Mughal/);assert.match(solveLocalGeneralKnowledge("Wangsa apa yang mendirikan Borobudur?")?.answer??"",/Syailendra/);assert.match(graph("Dinasti apa yang membangun Tembok Besar Tiongkok pada abad ke-15?")??"",/Ming/);});
test("absent dynasty",()=>{for(const q of ["Dinasti apa yang membangun Piramida Giza?","Wangsa mana yang mendirikan Menara Eiffel?"]){assert.equal(graph(q),undefined);assert.equal(solveUnifiedKnowledge(q),null);}});
test("geography retained",()=>{assert.equal(graph("Di negara mana Taj Mahal peninggalan Dinasti Mughal berada?"),"India");assert.equal(graph("Di kota mana Taj Mahal berada?"),"Agra");});
test("organ vs organelle",()=>{assert.equal(solveUnifiedKnowledge("Organ utama tumbuhan tempat fotosintesis?")?.answer,"Daun");assert.equal(solveUnifiedKnowledge("Organel tempat berlangsungnya fotosintesis?")?.answer,"Kloroplas");assert.equal(solveUnifiedKnowledge("Organ yang menghasilkan insulin?")?.answer,"Pankreas");assert.equal(solveUnifiedKnowledge("Organel yang menerjemahkan mRNA untuk membentuk protein insulin?")?.answer,"Ribosom");});
test("options",()=>{const c=" A. Ginjal B. Lisosom C. Hati D. Paru-paru";assert.equal(solveLocalMath("Organel pada sel darah putih yang menjalankan autofagi?"+c)?.answer,"B. Lisosom");assert.equal(optionAnswer("Organ apa yang menyaring darah?"+c),"A. Ginjal");});

// 1. Target pH / pOH vs concentration
test("pH and pOH value targets",()=>{
  assert.equal(solveLocalMath("Jika konsentrasi ion H+ suatu larutan adalah 10^-4 M, berapakah nilai pH larutan tersebut?")?.answer,"4");
  assert.equal(solveLocalMath("Berapa pH larutan asam dengan [H+] = 10^-4 M?")?.answer,"4");
  assert.equal(solveLocalMath("Berapa pH larutan asam dengan [H+] = 10⁻⁴ M?")?.answer,"4");
  assert.equal(solveLocalMath("Suatu larutan memiliki konsentrasi ion H+ sebesar 0,0001 M. Berapakah pH-nya?")?.answer,"4");
  assert.equal(solveLocalMath("Berapakah nilai pH larutan dengan konsentrasi ion hidrogen 10^-4 mol/L?")?.answer,"4");
  assert.equal(solveLocalMath("Jika konsentrasi ion OH- suatu larutan adalah 10^-3 M, berapakah nilai pH larutan tersebut?")?.answer,"11");
  assert.equal(solveLocalMath("Jika konsentrasi ion OH- suatu larutan adalah 10^-3 M, berapakah nilai pOH larutan tersebut?")?.answer,"3");
  assert.equal(solveLocalMath("Jika pOH suatu larutan adalah 5, berapakah nilai pH larutan tersebut?")?.answer,"9");
  assert.equal(solveLocalMath("Jika pH suatu larutan adalah 4, berapakah nilai pOH larutan tersebut?")?.answer,"10");
  assert.equal(solveLocalMath("Berapakah pH larutan dengan [H+] = 10^-5 M? A. 3 B. 4 C. 5 D. 9")?.answer,"C. 5");
  // Validator & intent guards must reject concentration/fraction answers for pH target
  assert.equal(validateAnswerTarget("Berapakah nilai pH jika [H+] = 10^-4 M?","1/10000"),false);
  assert.equal(validateAnswerTarget("Berapakah nilai pH jika [H+] = 10^-4 M?","10^-4"),false);
  assert.equal(validateAnswerTarget("Berapakah nilai pH jika [H+] = 10^-4 M?","4"),true);
  assert.equal(isIntentCompatible("Berapakah nilai pH jika [H+] = 10^-4 M?","1/10000","MATEMATIKA"),false);
  // Complex / uncertain chemistry must escalate (return null)
  assert.equal(solveLocalMath("Jika konsentrasi ion H+ suatu larutan adalah 2 × 10^-4 M, berapakah nilai pH larutan tersebut?"),null);
  assert.equal(solveLocalMath("Berapakah konsentrasi ion H+ jika nilai pH larutan adalah 4?"),null);
  assert.equal(solveLocalMath("Berapakah pH larutan penyangga dengan [H+] = 10^-4 M?"),null);
});

// 2. Gamelan instruments distinguished by shape & playing method
test("gamelan instruments by shape and playing method",()=>{
  assert.equal(solveLocalMath("Alat musik gamelan berbentuk bilah-bilah logam yang diletakkan di atas rancakan dan dimainkan dengan cara dipukul adalah?")?.answer,"Saron");
  assert.equal(solveLocalMath("Instrumen gamelan berupa bilah logam pipih yang dipukul untuk memainkan melodi pokok disebut?")?.answer,"Saron");
  assert.equal(solveLocalMath("Alat musik gamelan yang terdiri dari bilah-bilah perunggu di atas kotak kayu disebut?")?.answer,"Saron");
  assert.equal(solveLocalMath("Alat musik gamelan berbentuk bilah logam yang dipukul adalah? A. Bonang B. Saron C. Gong D. Kendang")?.answer,"B. Saron");
  assert.equal(solveLocalMath("Alat musik gamelan berbentuk bilah logam besar bernada rendah di atas rancakan disebut?")?.answer,"Demung");
  assert.equal(solveLocalMath("Alat musik gamelan berbentuk bilah logam kecil bernada tinggi di atas rancakan disebut?")?.answer,"Peking");
  assert.equal(solveLocalMath("Alat musik gamelan berupa pencon kecil berderet dua baris yang dipukul menggunakan dua pemukul disebut?")?.answer,"Bonang");
  assert.equal(solveLocalMath("Alat musik gamelan berbentuk pencon berderet dua baris yang dipukul adalah? A. Bonang B. Saron C. Gong D. Kendang")?.answer,"A. Bonang");
  assert.equal(solveLocalMath("Alat musik gamelan berbentuk bilah-bilah kayu di atas gerobogan yang dipukul disebut?")?.answer,"Gambang");
  assert.equal(solveLocalMath("Alat musik gamelan berbentuk bilah logam tipis yang digantung di atas tabung resonator disebut?")?.answer,"Gender");
  assert.equal(solveLocalMath("Alat musik gamelan bermembran kulit yang ditepak tangan sebagai pengatur tempo disebut?")?.answer,"Kendang");
  assert.equal(solveLocalMath("Alat musik gamelan berdawai dua yang dimainkan dengan cara digesek disebut?")?.answer,"Rebab");
  // Ambiguous or ensemble queries must NOT guess a wrong sibling instrument
  assert.equal(solveLocalMath("Alat musik gamelan yang dimainkan dengan cara dipukul adalah?"),null);
  assert.equal(solveLocalMath("Alat musik tradisional Jawa dan Bali yang terdiri dari bonang, saron, dan gong disebut?"),null);
  // Intent guard rejects mismatched shapes
  assert.equal(isIntentCompatible("Alat musik gamelan berbentuk bilah-bilah logam yang dipukul?","Bonang","BUDAYA"),false);
  assert.equal(isIntentCompatible("Alat musik gamelan berbentuk pencon berderet dua baris yang dipukul?","Saron","BUDAYA"),false);
  assert.equal(isIntentCompatible("Alat musik gamelan berbentuk bilah kayu yang dipukul?","Saron","BUDAYA"),false);
});

// 3. Gift donor vs recipient/location (Patung Liberty & general landmarks)
test("gift donor vs recipient and location",()=>{
  assert.equal(graph("Negara manakah yang menghadiahkan Patung Liberty kepada Amerika Serikat?"),"Prancis");
  assert.equal(graph("Patung Liberty merupakan hadiah dari negara mana?"),"Prancis");
  assert.equal(graph("Negara pemberi hadiah Patung Liberty kepada Amerika Serikat adalah?"),"Prancis");
  assert.equal(graph("Siapa pemberi hadiah Patung Liberty kepada Amerika Serikat?"),"Prancis");
  assert.equal(graph("Patung Liberty dihadiahkan oleh negara mana?"),"Prancis");
  // Local GK & relational must NOT hijack gift questions with location
  assert.equal(solveLocalGeneralKnowledge("Patung Liberty merupakan hadiah dari negara mana?"),null);
  assert.equal(solveRelationalTarget("Negara manakah yang menghadiahkan Patung Liberty kepada Amerika Serikat?"),null);
  assert.equal(solveLocalMath("Negara manakah yang menghadiahkan Patung Liberty kepada Amerika Serikat?"),null);
  // Contrast traps: recipient & location STILL return Amerika Serikat
  assert.equal(graph("Negara mana yang menerima hadiah Patung Liberty?"),"Amerika Serikat");
  assert.equal(graph("Di negara mana Patung Liberty berada?"),"Amerika Serikat");
  // Unknown donor must escalate (never fall back to LOCATED_IN)
  assert.equal(graph("Negara manakah yang menghadiahkan Menara Eiffel kepada Jepang?"),undefined);
  assert.equal(isIntentCompatible("Negara manakah yang menghadiahkan Patung Liberty kepada Amerika Serikat?","Amerika Serikat","GEOGRAFI"),false);
});

// 4. Ozone gas vs stratospheric atmospheric layer
test("gas ozon vs atmospheric layer",()=>{
  assert.equal(solveUnifiedKnowledge("Gas di lapisan stratosfer yang menyerap radiasi sinar ultraviolet dari Matahari adalah?")?.answer,"Ozon");
  assert.equal(solveUnifiedKnowledge("Gas apa yang melindungi Bumi dari sinar UV di lapisan stratosfer?")?.answer,"Ozon");
  assert.equal(solveUnifiedKnowledge("Gas apa yang terdapat pada lapisan ozon di stratosfer?")?.answer,"Ozon");
  assert.equal(solveUnifiedKnowledge("Gas ozon di stratosfer yang menyerap sinar ultraviolet adalah?")?.answer,"Ozon");
  assert.equal(solveUnifiedKnowledge("Gas apa yang membentuk lapisan ozon di stratosfer?")?.answer,"Ozon");
  assert.equal(solveUnifiedKnowledge("Lapisan ozon yang menyerap sinar UV tersusun dari gas apa?")?.answer,"Ozon");
  // Contrast traps: layer questions STILL return Stratosfer
  assert.equal(solveUnifiedKnowledge("Lapisan atmosfer tempat gas ozon berada adalah?")?.answer,"Stratosfer");
  assert.equal(solveUnifiedKnowledge("Lapisan atmosfer bumi yang menyerap radiasi ultraviolet adalah?")?.answer,"Stratosfer");
  assert.equal(solveUnifiedKnowledge("Lapisan ozon terdapat pada lapisan apa?")?.answer,"Stratosfer");
  // Non-layer element/formula questions must NOT return Stratosfer
  assert.equal(solveUnifiedKnowledge("Gas ozon tersusun dari unsur apa?"),null);
  assert.equal(solveUnifiedKnowledge("Rumus kimia gas ozon adalah?")?.answer,"O3");
  assert.equal(validateAnswerTarget("Gas apa yang terdapat pada lapisan ozon di stratosfer?","Stratosfer"),false);
  assert.equal(isIntentCompatible("Gas apa yang terdapat pada lapisan ozon di stratosfer?","Stratosfer","GEOGRAFI / SAINS"),false);
});


// 5. v1.4.21 held-out: pH/pOH target wording, polynomial derivative, ATP organelle
test("pH pOH known-vs-asked wording variants",()=>{
  assert.equal(solveLocalMath("Jika pOH suatu larutan adalah 6, pH larutan itu berapa?")?.answer,"8");
  assert.equal(solveLocalMath("Suatu larutan memiliki pOH 3 pada 25°C. Berapa pH larutan tersebut?")?.answer,"11");
  assert.equal(solveLocalMath("pOH-nya 2,5. pH larutan itu berapa?")?.answer,"11,5");
  assert.equal(solveLocalMath("Jika pH larutan itu 4, pOH-nya berapa?")?.answer,"10");
  assert.equal(solveLocalMath("Konsentrasi ion OH- suatu larutan 10^-3 M, pH larutan itu berapa?")?.answer,"11");
  assert.equal(solveLocalMath("Konsentrasi ion H+ suatu larutan 10^-4 M, pOH larutan itu berapa?")?.answer,"10");
  assert.equal(solveLocalMath("Jika pOH suatu larutan adalah 6 pada suhu 30°C, pH larutan itu berapa?"),null);
  assert.equal(solveLocalMath("Jika konsentrasi ion H+ suatu larutan adalah 10^-4 M pada suhu 30°C, pH larutan itu berapa?"),null);
});

test("polynomial derivative evaluation",()=>{
  assert.equal(solveLocalMath("Turunan fungsi f(x)=5x²-4x+7 pada x=2 bernilai berapa?")?.answer,"16");
  assert.equal(solveLocalMath("Diketahui g(x) = 2x³ - 3x² + 5. Berapakah nilai g'(-1)?")?.answer,"12");
  assert.equal(solveLocalMath("Turunan f(x)=0,5x²+2,5x pada x=4 adalah?")?.answer,"6,5");
  assert.equal(solveLocalMath("Jika f(x) = -3x^2 + 8x, turunan f pada x=1 berapa?")?.answer,"2");
  assert.equal(solveLocalMath("Diketahui f(x)=x⁴-2x. Nilai f'(2) adalah?")?.answer,"30");
  assert.equal(solveLocalMath("Turunan fungsi f(x)=7 pada x=3 bernilai berapa?")?.answer,"0");
  assert.equal(solveLocalMath("Turunan fungsi f(x)=3x²-2x pada x=2 adalah? A. 8 B. 10 C. 12 D. 14")?.answer,"B. 10");
  // Function value is not the derivative.
  assert.equal(solveLocalMath("Diketahui f(x)=5x²-4x+7, berapakah nilai f(2)?")?.answer,"19");
  // Outside the strict polynomial grammar: abstain, do not guess.
  assert.equal(solveLocalMath("Turunan fungsi f(x)=sin(x) pada x=0 bernilai berapa?"),null);
  assert.equal(solveLocalMath("Turunan fungsi f(x)=log(x) pada x=10 bernilai berapa?"),null);
  assert.equal(solveLocalMath("Turunan fungsi f(x)=akar(x) pada x=4 bernilai berapa?"),null);
  assert.equal(solveLocalMath("Turunan fungsi f(x)=1/x pada x=2 bernilai berapa?"),null);
  assert.equal(solveLocalMath("Turunan fungsi f(x)=ax²+2x pada x=3 bernilai berapa?"),null);
});

test("ATP organelle wording and photosynthesis trap",()=>{
  assert.equal(solveLocalGeneralKnowledge("Organel yang menjadi tempat utama pembentukan ATP disebut apa?")?.answer,"Mitokondria");
  assert.equal(solveLocalGeneralKnowledge("Organel penghasil ATP utama pada respirasi seluler adalah?")?.answer,"Mitokondria");
  assert.equal(solveLocalGeneralKnowledge("Organel yang menghasilkan sebagian besar ATP bagi sel disebut?")?.answer,"Mitokondria");
  assert.equal(solveLocalGeneralKnowledge("Organel tempat produksi ATP melalui respirasi seluler adalah?")?.answer,"Mitokondria");
  assert.equal(solveLocalGeneralKnowledge("Organel tempat pembentukan ATP pada fotosintesis adalah?")?.answer,"Kloroplas");
  assert.equal(solveLocalGeneralKnowledge("Molekul ATP tersusun dari komponen apa?"),null);
});
