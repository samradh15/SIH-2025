import {
    DriversRecord, EDNARun, MonthISO, Occurrence, OceanName,
    OceanSummary, Species, Station
  } from "./schema";
  
  // ----- deterministic RNG
  function rng(seed: string) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return () => {
      h += 0x6D2B79F5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  
  const OCEANS: OceanName[] = [
    "Pacific Ocean", "Atlantic Ocean", "Indian Ocean", "Southern Ocean", "Arctic Ocean"
  ];
  
  const SPECIES_BANK: Record<OceanName, Array<[string, string]>> = {
    "Pacific Ocean": [
      ["Yellowfin Tuna", "Thunnus albacares"],
      ["Skipjack Tuna", "Katsuwonus pelamis"],
      ["Pacific Sardine", "Sardinops sagax"],
      ["Mahi-mahi", "Coryphaena hippurus"],
      ["Blue Shark", "Prionace glauca"]
    ],
    "Atlantic Ocean": [
      ["Atlantic Mackerel", "Scomber scombrus"],
      ["Atlantic Bluefin Tuna", "Thunnus thynnus"],
      ["European Anchovy", "Engraulis encrasicolus"],
      ["Hake", "Merluccius merluccius"],
      ["Swordfish", "Xiphias gladius"]
    ],
    "Indian Ocean": [
      ["Indian Mackerel", "Rastrelliger kanagurta"],
      ["Yellowfin Tuna", "Thunnus albacares"],
      ["Oil Sardine", "Sardinella longiceps"],
      ["Bigeye Tuna", "Thunnus obesus"],
      ["Ribbonfish", "Trichiurus lepturus"]
    ],
    "Southern Ocean": [
      ["Antarctic Toothfish", "Dissostichus mawsoni"],
      ["Icefish", "Channichthyidae sp."],
      ["Patagonian Toothfish", "Dissostichus eleginoides"],
      ["Krill Predator (Mock)", "Euphausia eater"],
      ["Mackerel Icefish", "Champsocephalus gunnari"]
    ],
    "Arctic Ocean": [
      ["Arctic Cod", "Boreogadus saida"],
      ["Capelin", "Mallotus villosus"],
      ["Greenland Halibut", "Reinhardtius hippoglossoides"],
      ["Herring", "Clupea harengus"],
      ["Saithe", "Pollachius virens"]
    ]
  };
  
  function monthsBack(n = 24): MonthISO[] {
    const out: MonthISO[] = [];
    const d = new Date();
    d.setDate(1);
    for (let i = 0; i < n; i++) {
      const y = d.getFullYear();
      const m = `${d.getMonth() + 1}`.padStart(2, "0") as MonthISO extends `${infer _}-${infer __}` ? any : never;
      out.unshift(`${y}-${m}` as MonthISO);
      d.setMonth(d.getMonth() - 1);
    }
    return out;
  }
  
  function envFor(ocean: OceanName) {
    // coarse ocean envelopes
    switch (ocean) {
      case "Arctic Ocean": return { sst: [-2, 6],  sal: [30, 34.5], dox: [7, 12], chl: [0.2, 3] };
      case "Southern Ocean": return { sst: [-1, 8], sal: [33, 35],   dox: [6.5, 11], chl: [0.2, 4] };
      case "Indian Ocean": return { sst: [18, 30], sal: [33, 36],   dox: [4, 8],    chl: [0.1, 2] };
      case "Atlantic Ocean": return { sst: [8, 28], sal: [33, 37],  dox: [4.5, 9],  chl: [0.1, 2.5] };
      case "Pacific Ocean": return { sst: [10, 29], sal: [33, 36],  dox: [4, 9],    chl: [0.1, 2.2] };
    }
  }
  
  export function mockSpeciesFor(ocean: OceanName): Species[] {
    const seed = rng(`species:${ocean}`);
    const months = monthsBack(24);
    const base = envFor(ocean);
  
    return SPECIES_BANK[ocean].map(([common, sci], i) => {
      const id = `${ocean.split(" ")[0].toLowerCase()}-${i}`;
      // species-specific envelope tweaks
      const e = {
        sstC: [base.sst[0] + seed()*2, base.sst[1] - seed()*2] as [number, number],
        salinityPsu: [base.sal[0] + seed(), base.sal[1] - seed()] as [number, number],
        dissolvedOxygenMgL: [base.dox[0] + seed(), base.dox[1] - seed()] as [number, number],
        chlMgM3: [base.chl[0], base.chl[1] - seed()*0.5] as [number, number],
      };
  
      const life = {
        longevityYears: Math.round(5 + seed()*10),
        spawningMonths: Array.from({length: 3}, () => Math.floor(seed()*12)).sort((a,b)=>a-b),
        maturityLengthCm: Math.round(30 + seed()*70)
      };
  
      const traits = {
        trophicLevel: +(2 + seed()*3).toFixed(1),
        typicalLengthCm: Math.round(20 + seed()*80),
        maxLengthCm: Math.round(60 + seed()*140),
        depthMinM: Math.round(5 + seed()*60),
        depthMaxM: Math.round(50 + seed()*300)
      };
  
      const monthlyIndex = months.map((m, idx) => {
        // smooth seasonality plus noise
        const phi = ((idx/12) * 2*Math.PI) + i*0.7;
        const season = 0.55 + 0.35*Math.sin(phi);
        const noise = (seed() - 0.5) * 0.15;
        return { month: m, index: Math.max(0, Math.min(1, season + noise)) };
      });
  
      return {
        id, commonName: common, scientificName: sci, ocean,
        conservation: seed() > 0.85 ? "Vulnerable" : "Least Concern",
        traits, life, envelope: e, monthlyIndex
      } as Species;
    });
  }
  
  export function mockStations(ocean: OceanName): Station[] {
    const s = rng(`stations:${ocean}`);
    const base: Record<OceanName,[number,number]> = {
      "Indian Ocean":[10,78], "Pacific Ocean":[0,-140], "Atlantic Ocean":[5,-30],
      "Southern Ocean":[-60,0], "Arctic Ocean":[75,0]
    };
    const [lat0,lng0] = base[ocean];
    return Array.from({length: 12}).map((_,i)=>({
      id: `${ocean.split(" ")[0]}-S${i+1}`,
      name: `${ocean.split(" ")[0]} Station ${i+1}`,
      ocean,
      lat: lat0 + (s()-0.5)*20,
      lng: lng0 + (s()-0.5)*40
    }));
  }
  
  export function mockOccurrences(ocean: OceanName, speciesId?: string): Occurrence[] {
    const s = rng(`occ:${ocean}:${speciesId ?? "all"}`);
    const st = mockStations(ocean);
    const months = monthsBack(6);
    const out: Occurrence[] = [];
    for (const m of months) {
      for (let i = 0; i < 60; i++) {
        const station = st[Math.floor(s()*st.length)];
        out.push({
          id: `${m}-${i}`,
          speciesId: speciesId ?? "mixed",
          date: `${m}-01`,
          lat: station.lat + (s()-0.5)*2.5,
          lng: station.lng + (s()-0.5)*2.5,
          count: 1 + Math.floor(s()*6)
        });
      }
    }
    return out;
  }
  
  export function mockDrivers(ocean: OceanName): DriversRecord[] {
    const s = rng(`drv:${ocean}`);
    const months = monthsBack(24);
    const base = envFor(ocean);
    return months.map((m, i) => {
      const wave = Math.sin((i/12)*2*Math.PI)*0.5 + 0.5;
      return {
        date: m, ocean,
        sstC: +(base.sst[0] + (base.sst[1]-base.sst[0])*(0.3 + 0.6*wave) + (s()-0.5)*1.2).toFixed(2),
        salinityPsu: +(base.sal[0] + (base.sal[1]-base.sal[0])*(0.5 + (s()-0.5)*0.05)).toFixed(2),
        dissolvedOxygenMgL: +(base.dox[0] + (base.dox[1]-base.dox[0])*(0.6 - 0.2*wave) + (s()-0.5)*0.4).toFixed(2),
        chlMgM3: +(base.chl[0] + (base.chl[1]-base.chl[0])*(0.2 + 0.6*wave) + (s()-0.5)*0.05).toFixed(3),
        currentMs: +(0.1 + 0.6*wave + (s()-0.5)*0.1).toFixed(2)
      };
    });
  }
  
  export function mockEDNA(ocean: OceanName, species: Species[]): EDNARun[] {
    const s = rng(`edna:${ocean}`);
    const st = mockStations(ocean);
    const months = monthsBack(6);
    const loci = ["12S", "16S", "COI"];
    const out: EDNARun[] = [];
    for (const m of months) {
      for (let i=0;i<20;i++){
        const sp = species[Math.floor(s()*species.length)];
        const station = st[Math.floor(s()*st.length)];
        out.push({
          id: `${station.id}-${m}-${i}`,
          stationId: station.id,
          date: `${m}-0${1+(s()*8|0)}`,
          speciesId: sp.id,
          locus: loci[Math.floor(s()*loci.length)],
          identityPct: +(92 + s()*8).toFixed(1),
          reads: 200 + Math.floor(s()*4000),
          confidence: +(0.6 + s()*0.4).toFixed(2)
        });
      }
    }
    return out;
  }
  
  export function oceanSummary(ocean: OceanName): OceanSummary {
    const species = mockSpeciesFor(ocean);
    const top = species.map(s => ({
      id: s.id,
      commonName: s.commonName,
      indexNow: s.monthlyIndex.at(-1)!.index
    })).sort((a,b)=>b.indexNow-a.indexNow).slice(0,5);
  
    return {
      kpis: {
        datasets: 1200 + (ocean==="Indian Ocean"?80:0) + (ocean==="Pacific Ocean"?140:0),
        activeStations: mockStations(ocean).length,
        speciesObserved: 2000 + Math.floor(Math.random()*300),
        ednaMatches30d: 8000 + Math.floor(Math.random()*1200)
      },
      topSpecies: top
    };
  }