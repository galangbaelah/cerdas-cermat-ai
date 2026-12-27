import React, { useMemo, useState } from 'react';
import { Calculator, Copy, Check, RotateCcw, ArrowRightLeft } from 'lucide-react';
import { safeCopyToClipboard, DiscordCopyFormat, formatAnswerForDiscord } from '../utils/clipboardOutput';
import { convertUnitValue } from '../utils/questionTargetGuard';

type FormulaCategoryId =
  | 'pekerja'
  | 'kecepatan'
  | 'sosial'
  | 'fpbkpk'
  | 'satuan'
  | 'skala_rasio'
  | 'geometri'
  | 'deret';

interface FormulaCalculatorViewProps {
  discordCopyFormat?: DiscordCopyFormat;
  onSendToConsole?: (questionText: string) => void;
}

interface ComputedFormulaResult {
  answer: string;
  secondary?: string;
  formulaSteps: string;
  sampleQuestion?: string;
}

const CATEGORIES: Array<{ id: FormulaCategoryId; label: string }> = [
  { id: 'pekerja', label: 'Pekerja & Waktu' },
  { id: 'kecepatan', label: 'Kecepatan & Jarak' },
  { id: 'sosial', label: 'Diskon & Untung' },
  { id: 'fpbkpk', label: 'FPB & KPK' },
  { id: 'satuan', label: 'Suhu & Satuan' },
  { id: 'skala_rasio', label: 'Skala & Rasio' },
  { id: 'geometri', label: 'Bangun & Pythagoras' },
  { id: 'deret', label: 'Barisan & Deret' },
];

function num(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return NaN;
  if (/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(cleaned)) {
    return parseFloat(cleaned.replace(/\./g, '').replace(',', '.'));
  }
  return parseFloat(cleaned.replace(',', '.'));
}

function fmt(val: number, maxDec = 4): string {
  if (!Number.isFinite(val)) return '—';
  const rounded = Math.round(val * 1_000_000) / 1_000_000;
  if (Math.abs(rounded - Math.round(rounded)) < 1e-7) {
    return String(Math.round(rounded));
  }
  return String(parseFloat(rounded.toFixed(maxDec))).replace('.', ',');
}

function fmtRp(val: number): string {
  if (!Number.isFinite(val)) return '—';
  const rounded = Math.round(val);
  return `Rp ${rounded.toLocaleString('id-ID')}`;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  const ia = Math.abs(Math.round(a));
  const ib = Math.abs(Math.round(b));
  if (ia === 0 || ib === 0) return 0;
  return (ia * ib) / gcd(ia, ib);
}

const QUANTITY_FACTORS: Record<string, { factor: number; display: string }> = {
  buah: { factor: 1, display: 'buah' },
  lusin: { factor: 12, display: 'lusin' },
  kodi: { factor: 20, display: 'kodi' },
  gross: { factor: 144, display: 'gross' },
  rim: { factor: 500, display: 'rim' },
};

const CALENDAR_FACTORS: Record<string, { factor: number; display: string }> = {
  bulan: { factor: 1 / 12, display: 'bulan' },
  triwulan: { factor: 0.25, display: 'triwulan' },
  semester: { factor: 0.5, display: 'semester' },
  tahun: { factor: 1, display: 'tahun' },
  lustrum: { factor: 5, display: 'lustrum' },
  windu: { factor: 8, display: 'windu' },
  dasawarsa: { factor: 10, display: 'dasawarsa' },
  abad: { factor: 100, display: 'abad' },
};

const UNIT_GROUPS: Record<string, Array<{ value: string; label: string }>> = {
  waktu: [
    { value: 'detik', label: 'detik' },
    { value: 'menit', label: 'menit' },
    { value: 'jam', label: 'jam' },
    { value: 'hari', label: 'hari' },
    { value: 'minggu', label: 'minggu' },
  ],
  panjang: [
    { value: 'km', label: 'km' },
    { value: 'hm', label: 'hm' },
    { value: 'dam', label: 'dam' },
    { value: 'm', label: 'meter (m)' },
    { value: 'dm', label: 'dm' },
    { value: 'cm', label: 'cm' },
    { value: 'mm', label: 'mm' },
  ],
  berat: [
    { value: 'ton', label: 'ton' },
    { value: 'kuintal', label: 'kuintal' },
    { value: 'kg', label: 'kg' },
    { value: 'ons', label: 'ons' },
    { value: 'gram', label: 'gram' },
    { value: 'mg', label: 'mg' },
  ],
  volume: [
    { value: 'm³', label: 'm³' },
    { value: 'liter', label: 'liter / dm³' },
    { value: 'ml', label: 'ml / cc' },
    { value: 'cm³', label: 'cm³' },
  ],
  luas: [
    { value: 'km²', label: 'km²' },
    { value: 'hektar', label: 'hektar (ha)' },
    { value: 'are', label: 'are' },
    { value: 'm²', label: 'm²' },
    { value: 'cm²', label: 'cm²' },
  ],
  kuantitas: [
    { value: 'buah', label: 'buah' },
    { value: 'lusin', label: 'lusin' },
    { value: 'kodi', label: 'kodi' },
    { value: 'gross', label: 'gross' },
    { value: 'rim', label: 'rim' },
  ],
  kalender: [
    { value: 'bulan', label: 'bulan' },
    { value: 'triwulan', label: 'triwulan' },
    { value: 'semester', label: 'semester' },
    { value: 'tahun', label: 'tahun' },
    { value: 'lustrum', label: 'lustrum (5 th)' },
    { value: 'windu', label: 'windu (8 th)' },
    { value: 'dasawarsa', label: 'dasawarsa (10 th)' },
    { value: 'abad', label: 'abad (100 th)' },
  ],
};

export const FormulaCalculatorView: React.FC<FormulaCalculatorViewProps> = ({
  discordCopyFormat = 'NORMAL' as DiscordCopyFormat,
  onSendToConsole,
}) => {
  const [category, setCategory] = useState<FormulaCategoryId>('pekerja');
  const [copied, setCopied] = useState(false);

  // 1. Pekerja & Waktu / Ternak
  const [pekMode, setPekMode] = useState<'total' | 'tambahan' | 'ternak'>('total');
  const [pekW1, setPekW1] = useState('5');
  const [pekT1, setPekT1] = useState('12');
  const [pekSourceUnit, setPekSourceUnit] = useState<'hari' | 'jam' | 'menit' | 'minggu'>('hari');
  const [pekW2, setPekW2] = useState('10');
  const [pekTargetUnit, setPekTargetUnit] = useState<'hari' | 'jam' | 'menit' | 'minggu'>('hari');

  // 2. Kecepatan, Jarak, Waktu, Berpapasan, Menyusul
  const [kecMode, setKecMode] = useState<'jarak' | 'kecepatan' | 'waktu' | 'papasan' | 'susul'>('waktu');
  const [kecS, setKecS] = useState('120');
  const [kecV1, setKecV1] = useState('60');
  const [kecV2, setKecV2] = useState('40');
  const [kecT, setKecT] = useState('2');
  const [kecTargetUnit, setKecTargetUnit] = useState<'jam' | 'menit'>('jam');

  // 3. Aritmatika Sosial
  const [sosMode, setSosMode] = useState<'diskon' | 'untung' | 'bunga' | 'netto'>('diskon');
  const [sosHargaAwal, setSosHargaAwal] = useState('200000');
  const [sosDiskon1, setSosDiskon1] = useState('25');
  const [sosDiskon2, setSosDiskon2] = useState('0');
  const [sosHargaBeli, setSosHargaBeli] = useState('80000');
  const [sosHargaJual, setSosHargaJual] = useState('100000');
  const [sosModal, setSosModal] = useState('2000000');
  const [sosBungaPct, setSosBungaPct] = useState('6');
  const [sosBulan, setSosBulan] = useState('8');
  const [sosBruto, setSosBruto] = useState('50');
  const [sosTaraPct, setSosTaraPct] = useState('2');

  // 4. FPB & KPK
  const [fpbA, setFpbA] = useState('12');
  const [fpbB, setFpbB] = useState('18');
  const [fpbC, setFpbC] = useState('');

  // 5. Suhu & Satuan
  const [satTab, setSatTab] = useState<'suhu' | 'satuan'>('suhu');
  const [suhuVal, setSuhuVal] = useState('100');
  const [suhuFrom, setSuhuFrom] = useState<'°C' | '°F' | '°R' | 'K'>('°C');
  const [suhuTo, setSuhuTo] = useState<'°C' | '°F' | '°R' | 'K'>('°F');
  const [unitGroup, setUnitGroup] = useState<keyof typeof UNIT_GROUPS>('waktu');
  const [unitVal, setUnitVal] = useState('3');
  const [unitFrom, setUnitFrom] = useState('hari');
  const [unitTo, setUnitTo] = useState('jam');

  // 6. Skala & Rasio
  const [skalaMode, setSkalaMode] = useState<'js' | 'jp' | 'skala' | 'rasio_jumlah' | 'rasio_selisih'>('js');
  const [skalaN, setSkalaN] = useState('500000');
  const [skalaJp, setSkalaJp] = useState('4');
  const [skalaJsKm, setSkalaJsKm] = useState('20');
  const [rasioA, setRasioA] = useState('3');
  const [rasioB, setRasioB] = useState('5');
  const [rasioTotal, setRasioTotal] = useState('40');

  // 7. Geometri & Pythagoras
  const [geoShape, setGeoShape] = useState<
    | 'persegi'
    | 'persegi_panjang'
    | 'segitiga'
    | 'lingkaran'
    | 'kubus'
    | 'balok'
    | 'tabung'
    | 'pythagoras_c'
    | 'pythagoras_a'
  >('lingkaran');
  const [geoA, setGeoA] = useState('14');
  const [geoB, setGeoB] = useState('10');
  const [geoC, setGeoC] = useState('5');

  // 8. Barisan & Deret
  const [deretType, setDeretType] = useState<'aritmatika' | 'geometri'>('aritmatika');
  const [deretA, setDeretA] = useState('3');
  const [deretB, setDeretB] = useState('4');
  const [deretN, setDeretN] = useState('15');

  const computed: ComputedFormulaResult | null = useMemo(() => {
    if (category === 'pekerja') {
      const w1 = num(pekW1);
      const t1 = num(pekT1);
      const w2Input = num(pekW2);
      if (!(w1 > 0 && t1 > 0 && w2Input >= 0)) return null;
      const effectiveW2 = pekMode === 'tambahan' ? w1 + w2Input : w2Input;
      if (!(effectiveW2 > 0)) return null;
      const rawT2 = (w1 * t1) / effectiveW2;
      const conv = convertUnitValue(rawT2, pekSourceUnit, pekTargetUnit);
      const finalAnswer = conv ? conv.formatted : `${fmt(rawT2)} ${pekSourceUnit}`;
      const noun = pekMode === 'ternak' ? 'ekor' : 'pekerja';
      const stepSuffix =
        pekMode === 'tambahan' ? ` (total ${fmt(effectiveW2)} ${noun} dari ${fmt(w1)} + ${fmt(w2Input)})` : '';
      const convNote =
        pekSourceUnit !== pekTargetUnit && conv ? ` = ${conv.formatted}` : '';
      return {
        answer: finalAnswer,
        secondary: `Total beban: ${fmt(w1 * t1)} ${noun}·${pekSourceUnit}`,
        formulaSteps: `(${fmt(w1)} × ${fmt(t1)}) ÷ ${fmt(effectiveW2)}${stepSuffix} = ${fmt(rawT2)} ${pekSourceUnit}${convNote}`,
        sampleQuestion:
          pekMode === 'ternak'
            ? `${fmt(w1)} ekor sapi menghabiskan persediaan dalam ${fmt(t1)} ${pekSourceUnit}, berapa ${pekTargetUnit} jika ${fmt(effectiveW2)} ekor sapi?`
            : pekMode === 'tambahan'
            ? `Jika ${fmt(w1)} pekerja menyelesaikan pekerjaan dalam ${fmt(t1)} ${pekSourceUnit}, lalu ditambah ${fmt(w2Input)} pekerja, berapa ${pekTargetUnit} selesai?`
            : `Jika ${fmt(w1)} pekerja menyelesaikan pekerjaan dalam ${fmt(t1)} ${pekSourceUnit}, berapa ${pekTargetUnit} jika dikerjakan ${fmt(effectiveW2)} pekerja?`,
      };
    }

    if (category === 'kecepatan') {
      const s = num(kecS);
      const v1 = num(kecV1);
      const v2 = num(kecV2);
      const t = num(kecT);
      if (kecMode === 'jarak') {
        if (!(v1 >= 0 && t >= 0)) return null;
        const ans = v1 * t;
        return {
          answer: `${fmt(ans)} km`,
          secondary: `${fmt(ans * 1000)} meter`,
          formulaSteps: `Jarak = Kecepatan × Waktu = ${fmt(v1)} × ${fmt(t)} = ${fmt(ans)} km`,
          sampleQuestion: `Kecepatan ${fmt(v1)} km/jam selama ${fmt(t)} jam, berapa km jaraknya?`,
        };
      }
      if (kecMode === 'kecepatan') {
        if (!(s >= 0 && t > 0)) return null;
        const ans = s / t;
        const ms = ans / 3.6;
        return {
          answer: `${fmt(ans)} km/jam`,
          secondary: `${fmt(ms, 2)} m/s`,
          formulaSteps: `Kecepatan = Jarak ÷ Waktu = ${fmt(s)} ÷ ${fmt(t)} = ${fmt(ans)} km/jam`,
          sampleQuestion: `Jarak ${fmt(s)} km ditempuh dalam ${fmt(t)} jam, berapa km/jam kecepatannya?`,
        };
      }
      if (kecMode === 'waktu') {
        if (!(s >= 0 && v1 > 0)) return null;
        const hours = s / v1;
        if (kecTargetUnit === 'menit') {
          const mins = hours * 60;
          return {
            answer: `${fmt(mins)} menit`,
            secondary: `${fmt(hours, 2)} jam`,
            formulaSteps: `Waktu = Jarak ÷ Kecepatan = ${fmt(s)} ÷ ${fmt(v1)} = ${fmt(hours)} jam = ${fmt(mins)} menit`,
            sampleQuestion: `Jarak ${fmt(s)} km dengan kecepatan ${fmt(v1)} km/jam, berapa menit waktu tempuhnya?`,
          };
        }
        return {
          answer: `${fmt(hours)} jam`,
          secondary: `${fmt(hours * 60)} menit`,
          formulaSteps: `Waktu = Jarak ÷ Kecepatan = ${fmt(s)} ÷ ${fmt(v1)} = ${fmt(hours)} jam`,
          sampleQuestion: `Jarak ${fmt(s)} km dengan kecepatan ${fmt(v1)} km/jam, berapa jam waktu tempuhnya?`,
        };
      }
      if (kecMode === 'papasan') {
        if (!(s > 0 && v1 > 0 && v2 > 0)) return null;
        const hours = s / (v1 + v2);
        const mins = hours * 60;
        const ans = kecTargetUnit === 'menit' ? `${fmt(mins)} menit` : `${fmt(hours)} jam`;
        return {
          answer: ans,
          secondary: kecTargetUnit === 'menit' ? `${fmt(hours, 2)} jam` : `${fmt(mins)} menit`,
          formulaSteps: `Waktu berpapasan = ${fmt(s)} ÷ (${fmt(v1)} + ${fmt(v2)}) = ${fmt(hours)} jam (${fmt(mins)} menit)`,
          sampleQuestion: `Jarak kota A-B ${fmt(s)} km, berpapasan dari dua arah dengan kecepatan ${fmt(v1)} km/jam dan ${fmt(v2)} km/jam. Berapa ${kecTargetUnit} mereka berpapasan?`,
        };
      }
      // susul
      if (!(s >= 0 && v2 > v1 && v1 >= 0)) return null;
      const hours = s / (v2 - v1);
      const mins = hours * 60;
      const ans = kecTargetUnit === 'menit' ? `${fmt(mins)} menit` : `${fmt(hours)} jam`;
      return {
        answer: ans,
        secondary: kecTargetUnit === 'menit' ? `${fmt(hours, 2)} jam` : `${fmt(mins)} menit`,
        formulaSteps: `Waktu menyusul = Selisih Jarak ÷ (V2 − V1) = ${fmt(s)} ÷ (${fmt(v2)} − ${fmt(v1)}) = ${fmt(hours)} jam`,
      };
    }

    if (category === 'sosial') {
      if (sosMode === 'diskon') {
        const h = num(sosHargaAwal);
        const d1 = num(sosDiskon1);
        const d2 = num(sosDiskon2) || 0;
        if (!(h >= 0 && d1 >= 0 && d2 >= 0)) return null;
        const after1 = h * (1 - d1 / 100);
        const finalPrice = after1 * (1 - d2 / 100);
        const hemat = h - finalPrice;
        return {
          answer: fmtRp(finalPrice),
          secondary: `Potongan ${fmtRp(hemat)}`,
          formulaSteps:
            d2 > 0
              ? `${fmtRp(h)} × (1 − ${fmt(d1)}%) × (1 − ${fmt(d2)}%) = ${fmtRp(finalPrice)}`
              : `${fmtRp(h)} − (${fmt(d1)}% × ${fmtRp(h)}) = ${fmtRp(finalPrice)}`,
        };
      }
      if (sosMode === 'untung') {
        const beli = num(sosHargaBeli);
        const jual = num(sosHargaJual);
        if (!(beli > 0 && jual >= 0)) return null;
        const diff = jual - beli;
        const pct = (Math.abs(diff) / beli) * 100;
        const label = diff >= 0 ? 'Untung' : 'Rugi';
        return {
          answer: `${fmt(pct, 2)}%`,
          secondary: `${label} ${fmtRp(Math.abs(diff))}`,
          formulaSteps: `${label}: (${fmtRp(Math.abs(diff))} ÷ ${fmtRp(beli)}) × 100% = ${fmt(pct, 2)}%`,
        };
      }
      if (sosMode === 'bunga') {
        const modal = num(sosModal);
        const pct = num(sosBungaPct);
        const bln = num(sosBulan);
        if (!(modal >= 0 && pct >= 0 && bln >= 0)) return null;
        const bunga = modal * (pct / 100) * (bln / 12);
        const total = modal + bunga;
        return {
          answer: fmtRp(total),
          secondary: `Bunga saja: ${fmtRp(bunga)}`,
          formulaSteps: `Bunga = ${fmtRp(modal)} × ${fmt(pct)}% × (${fmt(bln)}/12) = ${fmtRp(bunga)} · Total = ${fmtRp(total)}`,
        };
      }
      const bruto = num(sosBruto);
      const taraPct = num(sosTaraPct);
      if (!(bruto >= 0 && taraPct >= 0)) return null;
      const taraKg = bruto * (taraPct / 100);
      const netto = bruto - taraKg;
      return {
        answer: `${fmt(netto)} kg`,
        secondary: `Tara = ${fmt(taraKg)} kg`,
        formulaSteps: `Netto = Bruto − Tara = ${fmt(bruto)} − (${fmt(taraPct)}% × ${fmt(bruto)}) = ${fmt(netto)} kg`,
      };
    }

    if (category === 'fpbkpk') {
      const a = Math.round(num(fpbA));
      const b = Math.round(num(fpbB));
      const cRaw = fpbC.trim();
      const c = cRaw ? Math.round(num(cRaw)) : null;
      if (!(a > 0 && b > 0) || (c !== null && !(c > 0))) return null;
      const fpbVal = c !== null ? gcd(gcd(a, b), c) : gcd(a, b);
      const kpkVal = c !== null ? lcm(lcm(a, b), c) : lcm(a, b);
      const listLabel = c !== null ? `${a}, ${b}, dan ${c}` : `${a} dan ${b}`;
      return {
        answer: `FPB ${fpbVal}, KPK ${kpkVal}`,
        secondary: `FPB = ${fpbVal} · KPK = ${kpkVal}`,
        formulaSteps: `Untuk bilangan ${listLabel}: FPB = ${fpbVal}, KPK = ${kpkVal}`,
        sampleQuestion: `Berapa FPB dan KPK dari ${listLabel}?`,
      };
    }

    if (category === 'satuan') {
      if (satTab === 'suhu') {
        const val = num(suhuVal);
        if (!Number.isFinite(val)) return null;
        const conv = convertUnitValue(val, suhuFrom, suhuTo);
        const toC = convertUnitValue(val, suhuFrom, '°C')?.formatted ?? '—';
        const toF = convertUnitValue(val, suhuFrom, '°F')?.formatted ?? '—';
        const toR = convertUnitValue(val, suhuFrom, '°R')?.formatted ?? '—';
        const toK = convertUnitValue(val, suhuFrom, 'K')?.formatted ?? '—';
        return {
          answer: conv?.formatted ?? '—',
          secondary: `C: ${toC} · F: ${toF} · R: ${toR} · K: ${toK}`,
          formulaSteps: `Konversi ${fmt(val)} ${suhuFrom} ke ${suhuTo} = ${conv?.formatted ?? '—'}`,
          sampleQuestion: `Ubah ${fmt(val)} ${suhuFrom} ke ${suhuTo}!`,
        };
      }
      const val = num(unitVal);
      if (!Number.isFinite(val)) return null;
      if (unitGroup === 'kuantitas') {
        const f = QUANTITY_FACTORS[unitFrom];
        const t = QUANTITY_FACTORS[unitTo];
        if (!f || !t) return null;
        const res = (val * f.factor) / t.factor;
        return {
          answer: `${fmt(res)} ${t.display}`,
          formulaSteps: `${fmt(val)} ${f.display} = ${fmt(res)} ${t.display}`,
          sampleQuestion: `${fmt(val)} ${f.display} berapa ${t.display}?`,
        };
      }
      if (unitGroup === 'kalender') {
        const f = CALENDAR_FACTORS[unitFrom];
        const t = CALENDAR_FACTORS[unitTo];
        if (!f || !t) return null;
        const res = (val * f.factor) / t.factor;
        return {
          answer: `${fmt(res)} ${t.display}`,
          formulaSteps: `${fmt(val)} ${f.display} = ${fmt(res)} ${t.display}`,
          sampleQuestion: `${fmt(val)} ${f.display} berapa ${t.display}?`,
        };
      }
      const conv = convertUnitValue(val, unitFrom, unitTo);
      if (!conv) return null;
      return {
        answer: conv.formatted,
        formulaSteps: `${fmt(val)} ${unitFrom} = ${conv.formatted}`,
        sampleQuestion: `Ubah ${fmt(val)} ${unitFrom} ke ${unitTo}`,
      };
    }

    if (category === 'skala_rasio') {
      if (skalaMode === 'js') {
        const n = num(skalaN);
        const jp = num(skalaJp);
        if (!(n > 0 && jp >= 0)) return null;
        const km = (jp * n) / 100_000;
        return {
          answer: `${fmt(km)} km`,
          secondary: `${fmt(jp * n)} cm`,
          formulaSteps: `JS = ${fmt(jp)} cm × ${n.toLocaleString('id-ID')} = ${fmt(jp * n)} cm = ${fmt(km)} km`,
        };
      }
      if (skalaMode === 'jp') {
        const n = num(skalaN);
        const jsKm = num(skalaJsKm);
        if (!(n > 0 && jsKm >= 0)) return null;
        const jpCm = (jsKm * 100_000) / n;
        return {
          answer: `${fmt(jpCm)} cm`,
          formulaSteps: `JP = (${fmt(jsKm)} × 100.000 cm) ÷ ${n.toLocaleString('id-ID')} = ${fmt(jpCm)} cm`,
        };
      }
      if (skalaMode === 'skala') {
        const jp = num(skalaJp);
        const jsKm = num(skalaJsKm);
        if (!(jp > 0 && jsKm > 0)) return null;
        const scaleVal = (jsKm * 100_000) / jp;
        return {
          answer: `1 : ${Math.round(scaleVal).toLocaleString('id-ID')}`,
          formulaSteps: `Skala = ${fmt(jp)} : ${fmt(jsKm * 100_000)} = 1 : ${fmt(scaleVal)}`,
        };
      }
      const a = num(rasioA);
      const b = num(rasioB);
      const tot = num(rasioTotal);
      if (!(a > 0 && b > 0 && tot >= 0)) return null;
      const denom = skalaMode === 'rasio_jumlah' ? a + b : Math.abs(a - b);
      if (denom === 0) return null;
      const valA = (a / denom) * tot;
      const valB = (b / denom) * tot;
      return {
        answer: `A = ${fmt(valA)}, B = ${fmt(valB)}`,
        secondary: `Jumlah = ${fmt(valA + valB)} · Selisih = ${fmt(Math.abs(valA - valB))}`,
        formulaSteps: `Perbandingan ${fmt(a)} : ${fmt(b)} (${skalaMode === 'rasio_jumlah' ? 'jumlah' : 'selisih'} ${fmt(tot)}): per 1 bagian = ${fmt(tot / denom)}`,
      };
    }

    if (category === 'geometri') {
      const a = num(geoA);
      const b = num(geoB);
      const c = num(geoC);
      if (geoShape === 'persegi') {
        if (!(a > 0)) return null;
        return {
          answer: `Luas ${fmt(a * a)} · Keliling ${fmt(4 * a)}`,
          formulaSteps: `Luas = ${fmt(a)}² = ${fmt(a * a)} · Keliling = 4 × ${fmt(a)} = ${fmt(4 * a)}`,
        };
      }
      if (geoShape === 'persegi_panjang') {
        if (!(a > 0 && b > 0)) return null;
        return {
          answer: `Luas ${fmt(a * b)} · Keliling ${fmt(2 * (a + b))}`,
          formulaSteps: `Luas = ${fmt(a)} × ${fmt(b)} = ${fmt(a * b)} · Keliling = 2 × (${fmt(a)} + ${fmt(b)}) = ${fmt(2 * (a + b))}`,
        };
      }
      if (geoShape === 'segitiga') {
        if (!(a > 0 && b > 0)) return null;
        return {
          answer: `${fmt(0.5 * a * b)}`,
          formulaSteps: `Luas Segitiga = ½ × ${fmt(a)} × ${fmt(b)} = ${fmt(0.5 * a * b)}`,
        };
      }
      if (geoShape === 'lingkaran') {
        if (!(a > 0)) return null;
        const pi = a % 7 === 0 ? 22 / 7 : Math.PI;
        const luas = pi * a * a;
        const kel = 2 * pi * a;
        return {
          answer: `Luas ${fmt(luas, 2)} · Keliling ${fmt(kel, 2)}`,
          secondary: `π = ${a % 7 === 0 ? '22/7' : '3,14...'}`,
          formulaSteps: `r = ${fmt(a)}: Luas = πr² = ${fmt(luas, 2)} · Keliling = 2πr = ${fmt(kel, 2)}`,
        };
      }
      if (geoShape === 'kubus') {
        if (!(a > 0)) return null;
        return {
          answer: `V = ${fmt(a ** 3)} · LP = ${fmt(6 * a * a)}`,
          formulaSteps: `Volume = ${fmt(a)}³ = ${fmt(a ** 3)} · Luas Permukaan = 6 × ${fmt(a)}² = ${fmt(6 * a * a)}`,
        };
      }
      if (geoShape === 'balok') {
        if (!(a > 0 && b > 0 && c > 0)) return null;
        const v = a * b * c;
        const lp = 2 * (a * b + a * c + b * c);
        return {
          answer: `V = ${fmt(v)} · LP = ${fmt(lp)}`,
          formulaSteps: `Volume = ${fmt(a)} × ${fmt(b)} × ${fmt(c)} = ${fmt(v)} · Luas Permukaan = ${fmt(lp)}`,
        };
      }
      if (geoShape === 'tabung') {
        if (!(a > 0 && b > 0)) return null;
        const pi = a % 7 === 0 ? 22 / 7 : Math.PI;
        const v = pi * a * a * b;
        const lp = 2 * pi * a * (a + b);
        return {
          answer: `V = ${fmt(v, 2)} · LP = ${fmt(lp, 2)}`,
          formulaSteps: `r = ${fmt(a)}, t = ${fmt(b)}: Volume = πr²t = ${fmt(v, 2)} · LP = ${fmt(lp, 2)}`,
        };
      }
      if (geoShape === 'pythagoras_c') {
        if (!(a > 0 && b > 0)) return null;
        const hyp = Math.sqrt(a * a + b * b);
        return {
          answer: fmt(hyp, 4),
          formulaSteps: `c = √(${fmt(a)}² + ${fmt(b)}²) = √${fmt(a * a + b * b)} = ${fmt(hyp, 4)}`,
        };
      }
      // pythagoras_a
      if (!(a > 0 && b > a)) return null;
      const side = Math.sqrt(b * b - a * a);
      return {
        answer: fmt(side, 4),
        formulaSteps: `a = √(${fmt(b)}² − ${fmt(a)}²) = √${fmt(b * b - a * a)} = ${fmt(side, 4)}`,
      };
    }

    // deret
    const a = num(deretA);
    const br = num(deretB);
    const n = Math.round(num(deretN));
    if (!Number.isFinite(a) || !Number.isFinite(br) || !(n >= 1 && n <= 1000)) return null;
    if (deretType === 'aritmatika') {
      const un = a + (n - 1) * br;
      const sn = (n / 2) * (2 * a + (n - 1) * br);
      return {
        answer: `U${n} = ${fmt(un)}, S${n} = ${fmt(sn)}`,
        secondary: `Suku ke-${n}: ${fmt(un)} · Jumlah ${n} suku: ${fmt(sn)}`,
        formulaSteps: `U${n} = ${fmt(a)} + (${n}−1)×${fmt(br)} = ${fmt(un)} · S${n} = (${n}/2)×(${fmt(a)}+${fmt(un)}) = ${fmt(sn)}`,
        sampleQuestion: `Diketahui barisan aritmatika suku pertama ${fmt(a)} dan beda ${fmt(br)}, berapa suku ke-${n}?`,
      };
    }
    const un = a * Math.pow(br, n - 1);
    const sn = Math.abs(br - 1) < 1e-9 ? a * n : (a * (Math.pow(br, n) - 1)) / (br - 1);
    return {
      answer: `U${n} = ${fmt(un)}, S${n} = ${fmt(sn)}`,
      secondary: `Suku ke-${n}: ${fmt(un)} · Jumlah ${n} suku: ${fmt(sn)}`,
      formulaSteps: `U${n} = ${fmt(a)} × ${fmt(br)}^(${n}−1) = ${fmt(un)}`,
    };
  }, [
    category,
    pekMode, pekW1, pekT1, pekSourceUnit, pekW2, pekTargetUnit,
    kecMode, kecS, kecV1, kecV2, kecT, kecTargetUnit,
    sosMode, sosHargaAwal, sosDiskon1, sosDiskon2, sosHargaBeli, sosHargaJual, sosModal, sosBungaPct, sosBulan, sosBruto, sosTaraPct,
    fpbA, fpbB, fpbC,
    satTab, suhuVal, suhuFrom, suhuTo, unitGroup, unitVal, unitFrom, unitTo,
    skalaMode, skalaN, skalaJp, skalaJsKm, rasioA, rasioB, rasioTotal,
    geoShape, geoA, geoB, geoC,
    deretType, deretA, deretB, deretN,
  ]);

  const handleCopyAnswer = async () => {
    if (!computed?.answer) return;
    const formatted = formatAnswerForDiscord(computed.answer, discordCopyFormat, 'MATEMATIKA');
    const ok = await safeCopyToClipboard(formatted, document);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleSelectUnitGroup = (nextGroup: keyof typeof UNIT_GROUPS) => {
    setUnitGroup(nextGroup);
    const opts = UNIT_GROUPS[nextGroup];
    setUnitFrom(opts[0]?.value ?? '');
    setUnitTo(opts[1]?.value ?? opts[0]?.value ?? '');
  };

  const inputClass =
    'w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 text-sm font-mono tabular-nums text-[var(--text)] placeholder:text-[var(--muted)] transition-colors';
  const selectClass =
    'w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 text-sm text-[var(--text)] transition-colors cursor-pointer';
  const labelClass = 'block text-xs font-medium text-[var(--muted)] mb-1.5';

  return (
    <div id="formula-calculator-view" className="space-y-5">
      {/* Header & Category Tabs */}
      <div className="bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4 text-[var(--accent)]" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text)] tracking-tight">
                Kalkulator Rumus Lomba (0 ms)
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Isi angka saja tanpa mengetik kalimat soal — hasil keluar seketika dan siap salin.
              </p>
            </div>
          </div>
        </div>

        {/* Category Segmented Controls */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              id={`btn-formula-cat-${cat.id}`}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)] font-semibold'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted-2)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Column Calculator Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Input Form */}
        <section className="lg:col-span-7 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-5 space-y-5">
          {category === 'pekerja' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'total', label: 'Pekerja Total Baru' },
                  { id: 'tambahan', label: 'Pekerja Tambahan (+)' },
                  { id: 'ternak', label: 'Persediaan Ternak' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPekMode(m.id as typeof pekMode)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                      pekMode === m.id
                        ? 'bg-[var(--surface-3)] border-[var(--border-strong)] text-[var(--text)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>
                    {pekMode === 'ternak' ? 'Jumlah Ternak Awal (ekor)' : 'Jumlah Pekerja Awal'}
                  </label>
                  <input value={pekW1} onChange={(e) => setPekW1(e.target.value)} className={inputClass} inputMode="decimal" />
                </div>
                <div>
                  <label className={labelClass}>Waktu Awal &amp; Satuan</label>
                  <div className="flex gap-2">
                    <input value={pekT1} onChange={(e) => setPekT1(e.target.value)} className={inputClass} inputMode="decimal" />
                    <select
                      value={pekSourceUnit}
                      onChange={(e) => setPekSourceUnit(e.target.value as typeof pekSourceUnit)}
                      className="min-h-[44px] px-3 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 text-sm text-[var(--text)] shrink-0"
                    >
                      <option value="hari">hari</option>
                      <option value="jam">jam</option>
                      <option value="menit">menit</option>
                      <option value="minggu">minggu</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>
                    {pekMode === 'tambahan'
                      ? 'Tambahan Pekerja (+orang)'
                      : pekMode === 'ternak'
                      ? 'Jumlah Ternak Baru (ekor)'
                      : 'Jumlah Pekerja Baru'}
                  </label>
                  <input value={pekW2} onChange={(e) => setPekW2(e.target.value)} className={inputClass} inputMode="decimal" />
                </div>
                <div>
                  <label className={labelClass}>Satuan Jawaban yang Ditanyakan</label>
                  <select
                    value={pekTargetUnit}
                    onChange={(e) => setPekTargetUnit(e.target.value as typeof pekTargetUnit)}
                    className={selectClass}
                  >
                    <option value="hari">hari</option>
                    <option value="jam">jam</option>
                    <option value="menit">menit</option>
                    <option value="minggu">minggu</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {category === 'kecepatan' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'waktu', label: 'Cari Waktu' },
                  { id: 'jarak', label: 'Cari Jarak' },
                  { id: 'kecepatan', label: 'Cari Kecepatan' },
                  { id: 'papasan', label: 'Berpapasan' },
                  { id: 'susul', label: 'Menyusul' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setKecMode(m.id as typeof kecMode)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                      kecMode === m.id
                        ? 'bg-[var(--surface-3)] border-[var(--border-strong)] text-[var(--text)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {kecMode !== 'jarak' && (
                  <div>
                    <label className={labelClass}>
                      {kecMode === 'susul' ? 'Selisih Jarak Awal (km)' : 'Jarak Tempuh (km)'}
                    </label>
                    <input value={kecS} onChange={(e) => setKecS(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                )}
                {kecMode !== 'kecepatan' && (
                  <div>
                    <label className={labelClass}>
                      {kecMode === 'papasan' || kecMode === 'susul' ? 'Kecepatan 1 / Lebih Pelan (km/jam)' : 'Kecepatan (km/jam)'}
                    </label>
                    <input value={kecV1} onChange={(e) => setKecV1(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                )}
                {(kecMode === 'papasan' || kecMode === 'susul') && (
                  <div>
                    <label className={labelClass}>
                      {kecMode === 'susul' ? 'Kecepatan Penyusul (km/jam)' : 'Kecepatan 2 (km/jam)'}
                    </label>
                    <input value={kecV2} onChange={(e) => setKecV2(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                )}
                {(kecMode === 'jarak' || kecMode === 'kecepatan') && (
                  <div>
                    <label className={labelClass}>Waktu Tempuh (jam)</label>
                    <input value={kecT} onChange={(e) => setKecT(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                )}
                {(kecMode === 'waktu' || kecMode === 'papasan' || kecMode === 'susul') && (
                  <div>
                    <label className={labelClass}>Satuan Waktu Output</label>
                    <select
                      value={kecTargetUnit}
                      onChange={(e) => setKecTargetUnit(e.target.value as 'jam' | 'menit')}
                      className={selectClass}
                    >
                      <option value="jam">jam</option>
                      <option value="menit">menit</option>
                    </select>
                  </div>
                )}
              </div>
            </div>
          )}

          {category === 'sosial' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'diskon', label: 'Diskon Harga' },
                  { id: 'untung', label: 'Untung / Rugi (%)' },
                  { id: 'bunga', label: 'Bunga Bank' },
                  { id: 'netto', label: 'Bruto · Netto · Tara' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSosMode(m.id as typeof sosMode)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                      sosMode === m.id
                        ? 'bg-[var(--surface-3)] border-[var(--border-strong)] text-[var(--text)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {sosMode === 'diskon' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Harga Awal (Rp)</label>
                    <input value={sosHargaAwal} onChange={(e) => setSosHargaAwal(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                  <div>
                    <label className={labelClass}>Diskon 1 (%)</label>
                    <input value={sosDiskon1} onChange={(e) => setSosDiskon1(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                  <div>
                    <label className={labelClass}>Diskon Tambahan (%)</label>
                    <input value={sosDiskon2} onChange={(e) => setSosDiskon2(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                </div>
              )}

              {sosMode === 'untung' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Harga Beli / Modal (Rp)</label>
                    <input value={sosHargaBeli} onChange={(e) => setSosHargaBeli(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                  <div>
                    <label className={labelClass}>Harga Jual (Rp)</label>
                    <input value={sosHargaJual} onChange={(e) => setSosHargaJual(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                </div>
              )}

              {sosMode === 'bunga' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Tabungan Awal (Rp)</label>
                    <input value={sosModal} onChange={(e) => setSosModal(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                  <div>
                    <label className={labelClass}>Bunga per Tahun (%)</label>
                    <input value={sosBungaPct} onChange={(e) => setSosBungaPct(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                  <div>
                    <label className={labelClass}>Lama Menabung (bulan)</label>
                    <input value={sosBulan} onChange={(e) => setSosBulan(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                </div>
              )}

              {sosMode === 'netto' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Bruto / Berat Kotor (kg)</label>
                    <input value={sosBruto} onChange={(e) => setSosBruto(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                  <div>
                    <label className={labelClass}>Tara (%)</label>
                    <input value={sosTaraPct} onChange={(e) => setSosTaraPct(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                </div>
              )}
            </div>
          )}

          {category === 'fpbkpk' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Bilangan ke-1</label>
                <input value={fpbA} onChange={(e) => setFpbA(e.target.value)} className={inputClass} inputMode="numeric" />
              </div>
              <div>
                <label className={labelClass}>Bilangan ke-2</label>
                <input value={fpbB} onChange={(e) => setFpbB(e.target.value)} className={inputClass} inputMode="numeric" />
              </div>
              <div>
                <label className={labelClass}>Bilangan ke-3 (Opsional)</label>
                <input
                  value={fpbC}
                  onChange={(e) => setFpbC(e.target.value)}
                  placeholder="Kosongkan jika 2 angka"
                  className={inputClass}
                  inputMode="numeric"
                />
              </div>
            </div>
          )}

          {category === 'satuan' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSatTab('suhu')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    satTab === 'suhu'
                      ? 'bg-[var(--surface-3)] border-[var(--border-strong)] text-[var(--text)]'
                      : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  Konversi Suhu (°C / °F / °R / K)
                </button>
                <button
                  type="button"
                  onClick={() => setSatTab('satuan')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    satTab === 'satuan'
                      ? 'bg-[var(--surface-3)] border-[var(--border-strong)] text-[var(--text)]'
                      : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  Satuan &amp; Jumlah (Lusin/Gross/Windu)
                </button>
              </div>

              {satTab === 'suhu' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Nilai Suhu</label>
                    <input value={suhuVal} onChange={(e) => setSuhuVal(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                  <div>
                    <label className={labelClass}>Dari Skala</label>
                    <select value={suhuFrom} onChange={(e) => setSuhuFrom(e.target.value as typeof suhuFrom)} className={selectClass}>
                      <option value="°C">Celcius (°C)</option>
                      <option value="°F">Fahrenheit (°F)</option>
                      <option value="°R">Reamur (°R)</option>
                      <option value="K">Kelvin (K)</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Ke Skala</label>
                    <select value={suhuTo} onChange={(e) => setSuhuTo(e.target.value as typeof suhuTo)} className={selectClass}>
                      <option value="°C">Celcius (°C)</option>
                      <option value="°F">Fahrenheit (°F)</option>
                      <option value="°R">Reamur (°R)</option>
                      <option value="K">Kelvin (K)</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelClass}>Kategori Satuan</label>
                      <select
                        value={unitGroup}
                        onChange={(e) => handleSelectUnitGroup(e.target.value as keyof typeof UNIT_GROUPS)}
                        className={selectClass}
                      >
                        <option value="waktu">Waktu (detik - minggu)</option>
                        <option value="panjang">Panjang (km - mm)</option>
                        <option value="berat">Berat / Massa (ton - mg)</option>
                        <option value="volume">Volume (m³ - liter - ml)</option>
                        <option value="luas">Luas (km² - hektar - cm²)</option>
                        <option value="kuantitas">Kuantitas (buah, lusin, kodi, gross, rim)</option>
                        <option value="kalender">Kalender (bulan, windu, lustrum, abad)</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Nilai Awal</label>
                      <input value={unitVal} onChange={(e) => setUnitVal(e.target.value)} className={inputClass} inputMode="decimal" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 items-end">
                    <div>
                      <label className={labelClass}>Dari Satuan</label>
                      <select value={unitFrom} onChange={(e) => setUnitFrom(e.target.value)} className={selectClass}>
                        {UNIT_GROUPS[unitGroup].map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const prevFrom = unitFrom;
                        setUnitFrom(unitTo);
                        setUnitTo(prevFrom);
                      }}
                      className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer flex items-center justify-center transition-colors"
                      title="Tukar satuan"
                    >
                      <ArrowRightLeft className="w-4 h-4" />
                    </button>
                    <div>
                      <label className={labelClass}>Ke Satuan</label>
                      <select value={unitTo} onChange={(e) => setUnitTo(e.target.value)} className={selectClass}>
                        {UNIT_GROUPS[unitGroup].map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {category === 'skala_rasio' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'js', label: 'Jarak Sebenarnya (km)' },
                  { id: 'jp', label: 'Jarak Peta (cm)' },
                  { id: 'skala', label: 'Cari Skala (1 : N)' },
                  { id: 'rasio_jumlah', label: 'Rasio A : B (Diketahui Jumlah)' },
                  { id: 'rasio_selisih', label: 'Rasio A : B (Diketahui Selisih)' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSkalaMode(m.id as typeof skalaMode)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                      skalaMode === m.id
                        ? 'bg-[var(--surface-3)] border-[var(--border-strong)] text-[var(--text)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {skalaMode === 'js' || skalaMode === 'jp' || skalaMode === 'skala' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {skalaMode !== 'skala' && (
                    <div>
                      <label className={labelClass}>Skala Peta (1 : N)</label>
                      <input value={skalaN} onChange={(e) => setSkalaN(e.target.value)} className={inputClass} inputMode="numeric" />
                    </div>
                  )}
                  {skalaMode !== 'jp' && (
                    <div>
                      <label className={labelClass}>Jarak pada Peta (cm)</label>
                      <input value={skalaJp} onChange={(e) => setSkalaJp(e.target.value)} className={inputClass} inputMode="decimal" />
                    </div>
                  )}
                  {skalaMode !== 'js' && (
                    <div>
                      <label className={labelClass}>Jarak Sebenarnya (km)</label>
                      <input value={skalaJsKm} onChange={(e) => setSkalaJsKm(e.target.value)} className={inputClass} inputMode="decimal" />
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Perbandingan A</label>
                    <input value={rasioA} onChange={(e) => setRasioA(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                  <div>
                    <label className={labelClass}>Perbandingan B</label>
                    <input value={rasioB} onChange={(e) => setRasioB(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                  <div>
                    <label className={labelClass}>
                      {skalaMode === 'rasio_jumlah' ? 'Total Jumlah (A + B)' : 'Selisih (|A − B|)'}
                    </label>
                    <input value={rasioTotal} onChange={(e) => setRasioTotal(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                </div>
              )}
            </div>
          )}

          {category === 'geometri' && (
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Pilih Bangun atau Pythagoras</label>
                <select
                  value={geoShape}
                  onChange={(e) => setGeoShape(e.target.value as typeof geoShape)}
                  className={selectClass}
                >
                  <option value="lingkaran">Lingkaran (Jari-jari r)</option>
                  <option value="persegi">Persegi (Sisi s)</option>
                  <option value="persegi_panjang">Persegi Panjang (Panjang × Lebar)</option>
                  <option value="segitiga">Segitiga (Alas × Tinggi)</option>
                  <option value="kubus">Kubus (Rusuk s)</option>
                  <option value="balok">Balok (p × l × t)</option>
                  <option value="tabung">Tabung (Jari-jari r &amp; Tinggi t)</option>
                  <option value="pythagoras_c">Pythagoras — Cari Sisi Miring (c)</option>
                  <option value="pythagoras_a">Pythagoras — Cari Sisi Tegak (a)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>
                    {geoShape === 'lingkaran' || geoShape === 'tabung'
                      ? 'Jari-jari (r)'
                      : geoShape === 'segitiga'
                      ? 'Alas (a)'
                      : geoShape === 'pythagoras_c'
                      ? 'Sisi a'
                      : geoShape === 'pythagoras_a'
                      ? 'Sisi b (tegak diketahui)'
                      : geoShape === 'persegi' || geoShape === 'kubus'
                      ? 'Sisi / Rusuk (s)'
                      : 'Panjang (p)'}
                  </label>
                  <input value={geoA} onChange={(e) => setGeoA(e.target.value)} className={inputClass} inputMode="decimal" />
                </div>

                {(geoShape === 'persegi_panjang' ||
                  geoShape === 'segitiga' ||
                  geoShape === 'balok' ||
                  geoShape === 'tabung' ||
                  geoShape === 'pythagoras_c' ||
                  geoShape === 'pythagoras_a') && (
                  <div>
                    <label className={labelClass}>
                      {geoShape === 'segitiga' || geoShape === 'tabung'
                        ? 'Tinggi (t)'
                        : geoShape === 'pythagoras_c'
                        ? 'Sisi b'
                        : geoShape === 'pythagoras_a'
                        ? 'Sisi Miring (c)'
                        : 'Lebar (l)'}
                    </label>
                    <input value={geoB} onChange={(e) => setGeoB(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                )}

                {geoShape === 'balok' && (
                  <div>
                    <label className={labelClass}>Tinggi (t)</label>
                    <input value={geoC} onChange={(e) => setGeoC(e.target.value)} className={inputClass} inputMode="decimal" />
                  </div>
                )}
              </div>
            </div>
          )}

          {category === 'deret' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDeretType('aritmatika')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    deretType === 'aritmatika'
                      ? 'bg-[var(--surface-3)] border-[var(--border-strong)] text-[var(--text)]'
                      : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  Aritmatika (+ beda)
                </button>
                <button
                  type="button"
                  onClick={() => setDeretType('geometri')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                    deretType === 'geometri'
                      ? 'bg-[var(--surface-3)] border-[var(--border-strong)] text-[var(--text)]'
                      : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  Geometri (× rasio)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Suku Pertama (a)</label>
                  <input value={deretA} onChange={(e) => setDeretA(e.target.value)} className={inputClass} inputMode="decimal" />
                </div>
                <div>
                  <label className={labelClass}>{deretType === 'aritmatika' ? 'Beda (b)' : 'Rasio (r)'}</label>
                  <input value={deretB} onChange={(e) => setDeretB(e.target.value)} className={inputClass} inputMode="decimal" />
                </div>
                <div>
                  <label className={labelClass}>Urutan ke-n</label>
                  <input value={deretN} onChange={(e) => setDeretN(e.target.value)} className={inputClass} inputMode="numeric" />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Right: Instant Result Panel */}
        <section className="lg:col-span-5 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
              <span>Hasil Hitung Instan</span>
              <span>0 ms lokal</span>
            </div>

            <div className="rounded-xl bg-[var(--surface)] border border-[var(--border)] p-4 sm:p-5 space-y-2">
              <div
                id="formula-result-answer"
                className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-[var(--accent)] tracking-tight break-words"
              >
                {computed ? computed.answer : 'Input belum valid'}
              </div>
              {computed?.secondary && (
                <p className="text-xs font-mono tabular-nums text-[var(--muted-2)]">{computed.secondary}</p>
              )}
            </div>

            {computed && (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[var(--muted)]">Langkah Rumus</span>
                <p className="text-xs sm:text-sm text-[var(--text)] leading-relaxed font-mono tabular-nums">
                  {computed.formulaSteps}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[var(--border)]">
            <button
              id="btn-formula-copy"
              type="button"
              disabled={!computed}
              onClick={() => void handleCopyAnswer()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--accent-fg)] font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Tersalin' : 'Salin Hasil'}</span>
            </button>

            {onSendToConsole && computed?.sampleQuestion && (
              <button
                type="button"
                onClick={() => onSendToConsole(computed.sampleQuestion!)}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[var(--muted-2)]" />
                <span>Uji di Konsol</span>
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
