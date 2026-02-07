
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  LayoutDashboard, Settings, Upload, Activity, X, Save, Palette, Menu, Info, Calendar, Download, CheckCircle, AlertCircle, FileSpreadsheet, Layers, TrendingUp, BarChart3, Database, History, Plus, Eraser, Trash2, Printer, FileText, CalendarDays, Target as TargetIcon
} from 'lucide-react';
import * as XLSX from 'xlsx';
import html2canvas from 'html2canvas';
import { INITIAL_DATA, MONTHS, CATEGORIES, DEFAULT_THRESHOLDS } from './constants';
import HeatmapCell from './components/HeatmapCell';
import MetricsHeader from './components/MetricsHeader';
import CategorySummaryCard from './components/CategorySummaryCard';
import { ThresholdConfig, CategoryData, Category } from './types';

const App: React.FC = () => {
  const [data, setData] = useState(INITIAL_DATA);
  const [thresholds, setThresholds] = useState<ThresholdConfig[]>(DEFAULT_THRESHOLDS);
  const [targetValue, setTargetValue] = useState<number>(10);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [currentPeriod, setCurrentPeriod] = useState({ month: 'Janvier', year: 2025 });
  const [isImporting, setIsImporting] = useState(false);
  const [isImportingAnnual, setIsImportingAnnual] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const annualFileInputRef = useRef<HTMLInputElement>(null);

  const handleDownloadImage = async (e: React.MouseEvent) => {
    e.preventDefault();
    const element = document.getElementById('capture-zone');
    if (!element) return;

    showNotification("Préparation de l'image...", "success");
    setIsCapturing(true);

    const currentWidth = element.offsetWidth;
    const extraPaddingSide = (currentWidth * 0.05); // 5% de chaque côté = 10% total

    setTimeout(async () => {
      try {
        const canvas = await html2canvas(element, {
          scale: 3, 
          useCORS: true,
          allowTaint: true,
          logging: false,
          backgroundColor: null,
          onclone: (clonedDoc) => {
            const clonedZone = clonedDoc.getElementById('capture-zone');
            const clonedPrintable = clonedDoc.getElementById('printable-area');
            
            if (clonedZone && clonedPrintable) {
              clonedZone.classList.add('is-capturing');
              clonedPrintable.classList.add('is-capturing');
              
              // Forcer la largeur pour accommoder tout le contenu (évite que jours 30/31 soient coupés)
              clonedZone.style.width = 'fit-content';
              clonedZone.style.minWidth = '100%';
              clonedPrintable.style.width = 'fit-content';
              clonedPrintable.style.minWidth = '100%';

              // Supprimer l'overflow sur les conteneurs de tableaux pour que html2canvas voie tout
              const scrollContainers = clonedPrintable.querySelectorAll('.overflow-x-auto');
              scrollContainers.forEach(container => {
                (container as HTMLElement).style.overflow = 'visible';
                (container as HTMLElement).style.width = 'auto';
                (container as HTMLElement).style.display = 'block';
              });

              clonedZone.style.boxSizing = 'border-box';
              clonedZone.style.padding = `40px ${40 + extraPaddingSide}px`;
              clonedZone.style.background = 'linear-gradient(to right, #0069b3, #008fcf)';
              clonedZone.style.borderRadius = '0';
              
              const decorations = clonedPrintable.querySelectorAll('.blur-3xl, .blur-2xl, .blur-\\[80px\\], .animate-pulse');
              decorations.forEach(d => (d as HTMLElement).style.display = 'none');
            }
          }
        });
        
        const imgData = canvas.toDataURL('image/jpeg', 0.92);
        const link = document.createElement('a');
        link.href = imgData;
        link.download = `Ecarts_Types_${currentPeriod.month}_${currentPeriod.year}.jpg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showNotification("Téléchargement terminé !", "success");
      } catch (err) {
        console.error("Erreur capture:", err);
        showNotification("Erreur lors de la capture.", "error");
      } finally {
        setIsCapturing(false);
      }
    }, 150);
  };

  const LOT_MAPPING: Record<string, Category> = {
    '01': 'CDD1', '02': 'CDD2', '03': 'CDD3', '04': 'CDD4', '05': 'CDD5',
    'O1': 'CDD1', 'O2': 'CDD2', 'O3': 'CDD3', 'O4': 'CDD4', 'O5': 'CDD5'
  };

  const parseExcelValue = (raw: any): number | null => {
    if (raw === undefined || raw === null || raw === '') return null;
    if (typeof raw === 'number') return raw;
    const cleaned = raw.toString().replace(',', '.').replace(/[^\d.-]/g, '');
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? null : parsed;
  };

  const parseExcelDate = (raw: any): { day: number, month: number, year: number } | null => {
    if (!raw) return null;
    if (raw instanceof Date) {
      return { day: raw.getDate(), month: raw.getMonth(), year: raw.getFullYear() };
    }
    if (typeof raw === 'number') {
      const date = XLSX.SSF.parse_date_code(raw);
      return { day: date.d, month: date.m - 1, year: date.y };
    }
    const str = raw.toString();
    const parts = str.split(/[/-]/);
    if (parts.length >= 3) {
      const d = parseInt(parts[0]);
      const m = parseInt(parts[1]) - 1;
      const y = parseInt(parts[2].length === 2 ? "20" + parts[2] : parts[2]);
      if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
        return { day: d, month: m, year: y };
      }
    }
    return null;
  };

  const clearMonthlyData = () => {
    const newData = data.map(cat => ({
      ...cat,
      days: Array.from({ length: 31 }, (_, i) => ({ day: i + 1, value: null }))
    }));
    setData(newData);
    showNotification("Données mensuelles effacées.", "success");
  };

  const clearAnnualData = () => {
    const newData = data.map(cat => ({
      ...cat,
      monthlyAverages: MONTHS.map(m => ({ month: m, value: 0 }))
    }));
    setData(newData);
    showNotification("Synthèse annuelle effacée.", "success");
  };

  const handleThresholdValueChange = (id: string, newVal: string) => {
    const numericVal = parseFloat(newVal);
    if (!isNaN(numericVal)) {
      setThresholds(prev => prev.map(t => t.id === id ? { ...t, value: numericVal } : t));
    }
  };

  const handleThresholdColorChange = (id: string, newColor: string) => {
    setThresholds(prev => prev.map(t => t.id === id ? { ...t, color: newColor } : t));
  };

  const processExcelData = async (buffer: ArrayBuffer) => {
    setIsImporting(true);
    try {
      const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: null }) as any[][];

      if (!jsonData || jsonData.length < 4) {
        throw new Error("Le fichier semble vide ou mal structuré.");
      }

      const extracted: Record<string, (number | null)[]> = {
        'CDD1': new Array(31).fill(null), 'CDD2': new Array(31).fill(null),
        'CDD3': new Array(31).fill(null), 'CDD4': new Array(31).fill(null),
        'CDD5': new Array(31).fill(null),
      };

      let firstValidDate: { month: number, year: number } | null = null;
      let rowsProcessed = 0;

      for (let i = 3; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || row.length < 3) continue;
        const dateInfo = parseExcelDate(row[0]);
        const lotRaw = row[2]?.toString().trim().toUpperCase();
        const valRaw = row[5];
        if (!dateInfo || !lotRaw) continue;
        if (!firstValidDate) firstValidDate = { month: dateInfo.month, year: dateInfo.year };
        const prefix = lotRaw.substring(0, 2);
        const catId = LOT_MAPPING[prefix];
        const val = parseExcelValue(valRaw);
        if (catId && dateInfo.day >= 1 && dateInfo.day <= 31) {
          extracted[catId][dateInfo.day - 1] = val;
          rowsProcessed++;
        }
      }

      if (rowsProcessed === 0) throw new Error("Aucune donnée valide trouvée.");

      if (firstValidDate) {
        setCurrentPeriod({ month: MONTHS[firstValidDate.month], year: firstValidDate.year });
      }

      const newData: CategoryData[] = CATEGORIES.map(catId => {
        const days = extracted[catId].map((v, i) => ({ day: i + 1, value: v }));
        const validValues = extracted[catId].filter(v => v !== null) as number[];
        const catAvg = validValues.length > 0 ? validValues.reduce((a, b) => a + b, 0) / validValues.length : 0;

        return {
          id: catId,
          days: days,
          monthlyAverages: MONTHS.map((m, idx) => ({
            month: m,
            value: (firstValidDate && idx === firstValidDate.month) 
              ? catAvg 
              : (data.find(c => c.id === catId)?.monthlyAverages[idx].value || 0)
          }))
        };
      });

      setData(newData);
      showNotification(`${rowsProcessed} mesures importées avec succès !`, "success");
    } catch (err: any) {
      showNotification(err.message || "Erreur lors de l'analyse.", "error");
    } finally {
      setIsImporting(false);
    }
  };

  const processAnnualExcelData = async (buffer: ArrayBuffer) => {
    setIsImportingAnnual(true);
    try {
      const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: null }) as any[][];

      if (!jsonData || jsonData.length < 4) throw new Error("Fichier invalide.");

      const accumulation: Record<string, Record<number, number[]>> = {};
      CATEGORIES.forEach(c => accumulation[c] = {});

      let rowsCount = 0;
      for (let i = 3; i < jsonData.length; i++) {
        const row = jsonData[i];
        const dateInfo = parseExcelDate(row[0]);
        const lotRaw = row[2]?.toString().trim().toUpperCase();
        const valRaw = row[5];
        if (!dateInfo || !lotRaw) continue;
        const prefix = lotRaw.substring(0, 2);
        const catId = LOT_MAPPING[prefix];
        const val = parseExcelValue(valRaw);
        if (catId && val !== null) {
          if (!accumulation[catId][dateInfo.month]) accumulation[catId][dateInfo.month] = [];
          accumulation[catId][dateInfo.month].push(val);
          rowsCount++;
        }
      }

      if (rowsCount === 0) throw new Error("Aucune donnée annuelle trouvée.");

      const newData = data.map(cat => {
        const newMonthlyAverages = cat.monthlyAverages.map((ma, idx) => {
          const vals = accumulation[cat.id][idx];
          if (vals && vals.length > 0) {
            return { ...ma, value: vals.reduce((a, b) => a + b, 0) / vals.length };
          }
          return ma;
        });
        return { ...cat, monthlyAverages: newMonthlyAverages };
      });

      setData(newData);
      showNotification(`Synthèse annuelle effectuée sur ${rowsCount} lignes.`, "success");
    } catch (err: any) {
      showNotification(err.message || "Erreur import annuel.", "error");
    } finally {
      setIsImportingAnnual(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, annual: boolean = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const buf = event.target?.result as ArrayBuffer;
      annual ? processAnnualExcelData(buf) : processExcelData(buf);
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const showNotification = (message: string, type: 'success' | 'error') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const monthlyAveragesRow = useMemo(() => {
    return Array.from({ length: 31 }, (_, dayIdx) => {
      const values = data.map(cat => cat.days[dayIdx]?.value).filter(v => v !== null) as number[];
      return values.length === 0 ? null : values.reduce((a, b) => a + b, 0) / values.length;
    });
  }, [data]);

  const yearlyAveragesRow = useMemo(() => {
    return MONTHS.map((_, mIdx) => {
      const values = data.map(cat => cat.monthlyAverages[mIdx]?.value).filter(v => v !== undefined && v > 0);
      return values.length === 0 ? 0 : values.reduce((a, b) => a + b, 0) / values.length;
    });
  }, [data]);

  const globalScore = useMemo(() => {
    const validMonths = yearlyAveragesRow.filter(v => v > 0);
    if (validMonths.length === 0) return 0;
    return validMonths.reduce((a, b) => a + b, 0) / validMonths.length;
  }, [yearlyAveragesRow]);

  const currentMonthAvg = useMemo(() => {
    const monthIndex = MONTHS.indexOf(currentPeriod.month);
    return monthIndex !== -1 ? yearlyAveragesRow[monthIndex] : 0;
  }, [yearlyAveragesRow, currentPeriod.month]);

  const categoryStats = useMemo(() => {
    return CATEGORIES.map(id => {
      const catData = data.find(c => c.id === id);
      const vals = catData?.days.filter(d => d.value !== null) || [];
      const avg = vals.length > 0 ? vals.reduce((acc, d) => acc + d.value!, 0) / vals.length : 0;
      let status = thresholds[3];
      if (avg < thresholds[0].value) status = thresholds[0];
      else if (avg <= thresholds[1].value) status = thresholds[1];
      else if (avg <= thresholds[2].value) status = thresholds[2];
      return { id, avg, status };
    });
  }, [data, thresholds]);

  return (
    <div 
      className={`min-h-screen flex flex-col bg-[linear-gradient(to_right,#0069b3,#008fcf)] selection:bg-white/20 selection:text-white ${isCapturing ? 'is-capturing' : ''}`}
    >
      {notification && (
        <div className="fixed top-8 left-8 z-[100] animate-in slide-in-from-top-4 duration-500 no-print notification-area">
          <div className={`flex items-center gap-3 px-6 py-4 rounded-[1.5rem] shadow-2xl border backdrop-blur-md ${notification.type === 'success' ? 'bg-emerald-500/90 border-emerald-400 text-white' : 'bg-rose-500/90 border-rose-400 text-white'}`}>
            {notification.type === 'success' ? <CheckCircle className="shrink-0" size={20} /> : <AlertCircle className="shrink-0" size={20} />}
            <p className="text-sm font-black tracking-tight">{notification.message}</p>
          </div>
        </div>
      )}

      {isDrawerOpen && <div className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-md transition-all duration-500 no-print drawer-overlay" onClick={() => setIsDrawerOpen(false)} />}

      <input type="file" ref={fileInputRef} onChange={(e) => handleFileChange(e, false)} accept=".xlsx, .xls" className="hidden" />
      <input type="file" ref={annualFileInputRef} onChange={(e) => handleFileChange(e, true)} accept=".xlsx, .xls" className="hidden" />

      <header className="sticky top-0 z-50 px-8 py-4 bg-white/5 backdrop-blur-2xl border-b border-white/10 flex items-center justify-end no-print">
        <div className="flex items-center gap-3">
          <button 
            onClick={handleDownloadImage}
            disabled={isCapturing}
            className={`flex items-center gap-2 px-6 py-3 bg-white text-[#0069b3] rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all shadow-xl group active:scale-95 ${isCapturing ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Download size={18} className="group-hover:translate-y-0.5 transition-transform" />
            <span>{isCapturing ? 'Capture...' : 'Telecharger'}</span>
          </button>

          <div className="flex items-center bg-white/5 p-1 rounded-2xl border border-white/10">
            <span className="text-[9px] font-black text-white/60 uppercase tracking-widest px-3">Annuel</span>
            <button 
              onClick={() => annualFileInputRef.current?.click()}
              disabled={isImportingAnnual}
              title="Importer données annuelles"
              className={`p-3 text-white hover:text-white hover:bg-white/20 rounded-xl transition-all group ${isImportingAnnual ? 'opacity-50' : ''}`}
            >
              <Plus size={18} />
            </button>
            <button 
              onClick={clearAnnualData}
              title="Vider heatmap annuelle"
              className="p-3 text-white/60 hover:text-white hover:bg-white/20 rounded-xl transition-all"
            >
              <Trash2 size={18} />
            </button>
          </div>

          <div className="flex items-center bg-white/5 p-1 rounded-2xl border border-white/10">
            <span className="text-[9px] font-black text-white/60 uppercase tracking-widest px-3">Mensuel</span>
            <button 
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              title="Importer données mensuelles"
              className={`p-3 text-white hover:text-white hover:bg-white/20 rounded-xl transition-all group ${isImporting ? 'opacity-50' : ''}`}
            >
              <Plus size={18} />
            </button>
            <button 
              onClick={clearMonthlyData}
              title="Vider heatmap mensuelle"
              className="p-3 text-white/60 hover:text-white hover:bg-white/20 rounded-xl transition-all"
            >
              <Trash2 size={18} />
            </button>
          </div>
          
          <button onClick={() => setIsDrawerOpen(true)} className="p-3 bg-white/5 border border-white/20 rounded-2xl text-white hover:bg-white/20 transition-all shadow-sm">
            <Menu size={20} />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1450px] mx-auto w-full px-4 py-8 md:px-12 md:py-12">
        <div id="capture-zone" className={`transition-all duration-300 ${isCapturing ? 'p-0' : 'p-0'}`}>
          <div 
            id="printable-area" 
            className={`rounded-[4rem] px-6 pb-6 pt-6 md:px-14 md:pb-14 md:pt-10 space-y-16 relative transition-all duration-500 ${isCapturing ? 'is-capturing shadow-none bg-transparent' : 'bg-transparent'}`}
          >
            <section className="relative z-10">
              <div className="w-full">
                {/* Redesigned Header Layout */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-10 mb-12">
                  {/* Left: Brand Anniversary Logo */}
                  <div className="flex-shrink-0 animate-in fade-in slide-in-from-left-4 duration-1000">
                    <div className="h-40 md:h-56 w-auto flex items-center">
                       <img 
                        src="https://upload.wikimedia.org/wikipedia/fr/b/b3/Caprice_des_dieux_logo.svg" 
                        alt="Caprice des Dieux 70 ans"
                        className="h-full w-auto object-contain drop-shadow-2xl"
                        style={{ filter: isCapturing ? 'none' : 'brightness(0) invert(1) drop-shadow(0 20px 30px rgba(0,0,0,0.2))' }}
                       />
                    </div>
                  </div>

                  {/* Right: Period Information & Title */}
                  <div className="flex flex-col items-start md:items-end text-left md:text-right space-y-4">
                    <div className="flex items-center gap-4">
                       <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-sm">
                         <Calendar className="text-white/80" size={24} />
                       </div>
                       <div className="flex flex-col">
                         <span className="text-[10px] font-black text-white/50 uppercase tracking-[0.4em] leading-none mb-1">Période</span>
                         <span className="text-xl font-bold text-white leading-none">{currentPeriod.year}</span>
                       </div>
                    </div>
                    <div>
                      <h2 className="text-6xl font-black text-white tracking-tighter uppercase leading-tight">
                        ECART TYPE<br/>
                        <span className="text-white/40">{currentPeriod.month}</span>
                      </h2>
                    </div>
                  </div>
                </div>
                
                <MetricsHeader globalScore={globalScore} monthlyAverage={currentMonthAvg} thresholds={thresholds} />
              </div>
            </section>

            <section className="relative z-10 space-y-10">
              <div className="flex items-center justify-between">
                <h3 className="text-3xl font-black text-white tracking-tighter flex items-center gap-4">
                  <BarChart3 className="text-white/80" size={30} />
                  Répartition par Série
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
                {categoryStats.map(stat => (
                  <CategorySummaryCard key={stat.id} id={stat.id} average={stat.avg} status={stat.status} />
                ))}
              </div>
            </section>

            <section className={`${isCapturing ? 'bg-white/20 shadow-none' : 'bg-white/20 backdrop-blur-2xl shadow-2xl'} relative z-10 p-6 md:p-10 rounded-[3rem] border border-white/25 overflow-hidden`}>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <h3 className="text-2xl font-black text-white tracking-tighter uppercase">Ecarts Type Journalier</h3>
                </div>
              </div>

              <div className="overflow-x-auto hide-scrollbar -mx-6 px-6">
                <table className="w-full border-separate border-spacing-x-[1px] border-spacing-y-[2px]">
                  <thead>
                    <tr>
                      <th className="sticky left-0 bg-transparent z-10 pr-2 text-left text-[10px] font-black text-white/40 uppercase tracking-widest min-w-[50px]"></th>
                      {Array.from({length: 31}, (_, i) => i + 1).map(d => (
                        <th key={d} className="px-0 text-center text-[10px] font-black text-white/30 transition-colors hover:text-white">{d}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CATEGORIES.map(catId => (
                      <tr key={catId} className="group/row">
                        <td className="sticky left-0 bg-transparent z-10 pr-2">
                          <div className="flex items-center">
                            <span className="text-sm font-black text-white tracking-tight">{catId}</span>
                          </div>
                        </td>
                        {data.find(c => c.id === catId)?.days.map((d, i) => (
                          <td key={i} className="px-0">
                            <HeatmapCell value={d.value} size="sm" thresholds={thresholds} />
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr className="border-t border-white/10">
                      <td className="sticky left-0 bg-transparent z-10 pr-2 pt-6">
                        <span className="text-[10px] font-black text-white/60 uppercase tracking-wider">Moyenne</span>
                      </td>
                      {monthlyAveragesRow.map((val, i) => (
                        <td key={i} className="px-0 pt-6 text-center">
                          <div className="w-9 h-9 flex items-center justify-center text-[10px] font-black text-white bg-white/5 rounded-md border border-dashed border-white/20">
                            {val?.toFixed(1) || '–'}
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section className={`${isCapturing ? 'bg-white/20 shadow-none' : 'bg-white/20 backdrop-blur-2xl shadow-2xl'} relative z-10 p-6 md:p-10 rounded-[3rem] border border-white/25 overflow-hidden`}>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-4">
                  <CalendarDays className="text-white/60" size={24} />
                  <h3 className="text-2xl font-black text-white tracking-tighter uppercase">Synthèse Annuelle</h3>
                </div>
              </div>

              <div className="overflow-x-auto hide-scrollbar -mx-6 px-6">
                <table className="w-full border-separate border-spacing-x-[1px] border-spacing-y-[2px]">
                  <thead>
                    <tr>
                      <th className="sticky left-0 bg-transparent z-10 pr-2 text-left text-[10px] font-black text-white/40 uppercase tracking-widest min-w-[50px]"></th>
                      {MONTHS.map(m => (
                        <th key={m} className="px-1 text-center text-[10px] font-black text-white/30 transition-colors hover:text-white min-w-[80px]">
                          {m.substring(0, 3)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CATEGORIES.map(catId => (
                      <tr key={catId} className="group/row">
                        <td className="sticky left-0 bg-transparent z-10 pr-2">
                          <div className="flex items-center">
                            <span className="text-sm font-black text-white tracking-tight">{catId}</span>
                          </div>
                        </td>
                        {data.find(c => c.id === catId)?.monthlyAverages.map((ma, i) => (
                          <td key={i} className="px-1">
                            <HeatmapCell value={ma.value > 0 ? ma.value : null} thresholds={thresholds} fullWidth />
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr className="border-t border-white/10">
                      <td className="sticky left-0 bg-transparent z-10 pr-2 pt-6">
                        <span className="text-[10px] font-black text-white/60 uppercase tracking-wider">Moyenne</span>
                      </td>
                      {yearlyAveragesRow.map((val, i) => (
                        <td key={i} className="px-1 pt-6 text-center">
                          <div className="w-full h-11 flex items-center justify-center text-[11px] font-black text-white bg-white/5 rounded-md border border-dashed border-white/20">
                            {val > 0 ? val.toFixed(1) : '–'}
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </main>

      <footer className="py-12 border-t border-white/10 flex flex-col items-center gap-4 no-print">
         <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-2xl border border-white/10 shadow-sm">
           <Database size={14} className="text-white/40" />
           <span className="text-[9px] font-black text-white/40 uppercase tracking-[0.4em]">MxC suivi ET CDD v3.3</span>
         </div>
      </footer>

      <aside className={`fixed top-0 right-0 h-full w-96 bg-white shadow-3xl z-[70] transform transition-transform duration-700 ease-in-out ${isDrawerOpen ? 'translate-x-0' : 'translate-x-full'} flex flex-col border-l border-slate-100 no-print`}>
        <div className="p-8 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="bg-[#0069b3] p-2 rounded-xl text-white"><Settings size={18} /></div>
             <h3 className="text-xl font-black text-slate-900 tracking-tighter uppercase">Configuration</h3>
          </div>
          <button onClick={() => setIsDrawerOpen(false)} className="p-3 hover:bg-slate-50 rounded-2xl transition-all"><X size={20} className="text-slate-400" /></button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-8 space-y-12 custom-scrollbar">
           <section className="space-y-6">
              <div className="flex items-center gap-2">
                <TargetIcon className="text-rose-500" size={16} />
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cible Graphique</h4>
              </div>
              <div className="p-6 bg-rose-50/30 rounded-[2rem] border border-rose-100 flex items-center justify-between group">
                <span className="text-xs font-black text-slate-700 uppercase">Cible Trend (Ligne rouge)</span>
                <input 
                  type="number" 
                  step="0.1"
                  value={targetValue}
                  onChange={(e) => setTargetValue(parseFloat(e.target.value) || 0)}
                  className="w-20 px-3 py-2 rounded-xl border border-slate-200 bg-white text-right font-black text-slate-900 outline-none focus:ring-2 focus:ring-rose-400 transition-all"
                />
              </div>
           </section>

           <section className="space-y-6">
              <div className="flex items-center gap-2">
                <Activity className="text-[#0069b3]" size={16} />
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Seuils de Tolérance</h4>
              </div>
              <div className="space-y-4">
                {thresholds.map((t) => (
                  <div key={t.id} className="p-6 bg-slate-50/50 rounded-[2rem] border border-slate-100 group transition-all hover:bg-white hover:shadow-xl hover:shadow-slate-200/40">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <input 
                          type="color"
                          value={t.color}
                          onChange={(e) => handleThresholdColorChange(t.id, e.target.value)}
                          className="w-8 h-8 rounded-full cursor-pointer border-none p-0 bg-transparent overflow-hidden"
                        />
                        <span className={`text-[10px] font-black uppercase tracking-widest text-slate-600`}>{t.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400">
                          {t.id === 'excellence' ? '<' : (t.id === 'horsCible' ? '>' : '≤')}
                        </span>
                        <input 
                          type="number" 
                          step="0.1"
                          value={t.value}
                          onChange={(e) => handleThresholdValueChange(t.id, e.target.value)}
                          className="w-16 px-2 py-1 rounded-lg border border-slate-200 bg-white text-center font-black text-slate-800 outline-none focus:ring-2 focus:ring-indigo-400"
                        />
                      </div>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                       <div 
                        className={`h-full opacity-60 transition-all duration-500`}
                        style={{ 
                          width: `${Math.min((t.value / 15) * 100, 100)}%`,
                          backgroundColor: t.color
                        }}
                       ></div>
                    </div>
                  </div>
                ))}
              </div>
           </section>
        </div>

        <div className="p-8 border-t border-slate-100 bg-slate-50/50">
           <button 
             onClick={() => setIsDrawerOpen(false)}
             className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl hover:bg-black transition-all active:scale-95"
           >
             Appliquer & Fermer
           </button>
        </div>
      </aside>
    </div>
  );
};

export default App;
