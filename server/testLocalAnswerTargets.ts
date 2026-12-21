import assert from "node:assert/strict";
import { test } from "node:test";
import { processDeepReasoningGraph } from "./deepReasoningGraph";
import { solveUnifiedKnowledge } from "./knowledgeEngine";
import { solveLocalGeneralKnowledge } from "./localGeneralKnowledge";
import { solveLocalMath } from "./localMath";
import { detectOptionStructure, solveLocalOptions } from "./quizUtils";
import { parseUniversalQuestionIR } from "./universalQuestionParser";
const graph=(q:string)=>processDeepReasoningGraph(q,parseUniversalQuestionIR(q))?.answer;
function optionAnswer(q:string){const {options,choiceType,requestedCardinality}=detectOptionStructure(q);assert.equal(options.size,4);return solveLocalOptions(q,options,choiceType,requestedCardinality)?.answer;}
test("dynasty precedence",()=>{for(const q of ["Taj Mahal adalah tempat wisata terkenal. Dinasti apa yang membangunnya?","Taj Mahal merupakan peninggalan WANGSA manakah?","Pada masa dinasti apa Taj Mahal dibangun?"])assert.match(graph(q)??"",/Mughal/);assert.match(solveLocalGeneralKnowledge("Wangsa apa yang mendirikan Borobudur?")?.answer??"",/Syailendra/);assert.match(graph("Dinasti apa yang membangun Tembok Besar Tiongkok pada abad ke-15?")??"",/Ming/);});
test("absent dynasty",()=>{for(const q of ["Dinasti apa yang membangun Piramida Giza?","Wangsa mana yang mendirikan Menara Eiffel?"]){assert.equal(graph(q),undefined);assert.equal(solveUnifiedKnowledge(q),null);}});
test("geography retained",()=>{assert.equal(graph("Di negara mana Taj Mahal peninggalan Dinasti Mughal berada?"),"India");assert.equal(graph("Di kota mana Taj Mahal berada?"),"Agra");});
test("organ vs organelle",()=>{assert.equal(solveUnifiedKnowledge("Organ utama tumbuhan tempat fotosintesis?")?.answer,"Daun");assert.equal(solveUnifiedKnowledge("Organel tempat berlangsungnya fotosintesis?")?.answer,"Kloroplas");assert.equal(solveUnifiedKnowledge("Organ yang menghasilkan insulin?")?.answer,"Pankreas");assert.equal(solveUnifiedKnowledge("Organel yang menerjemahkan mRNA untuk membentuk protein insulin?")?.answer,"Ribosom");});
test("options",()=>{const c=" A. Ginjal B. Lisosom C. Hati D. Paru-paru";assert.equal(solveLocalMath("Organel pada sel darah putih yang menjalankan autofagi?"+c)?.answer,"B. Lisosom");assert.equal(optionAnswer("Organ apa yang menyaring darah?"+c),"A. Ginjal");});
