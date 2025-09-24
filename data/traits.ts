// /data/traits.ts
import type { Traits } from "@/src/types";

export const TRAITS: Traits[] = [
  // Pacific sample values (plausible ranges)
  { speciesId:"pac-1", lengthCmMax:250, weightKgMax:200, habitat:"Epipelagic to mesopelagic, 0–250 m", diet:"Fish, cephalopods", growthRate:"Fast", reproduction:"Batch spawner", spawningSeason:"Tropics year-round", lifeNotes:"Highly migratory; associates with fronts." },
  { speciesId:"pac-2", lengthCmMax:140, weightKgMax:60,  habitat:"Epipelagic", diet:"Fish, squid", growthRate:"Fast", reproduction:"Broadcast spawner", spawningSeason:"Spring–summer (by region)", lifeNotes:"Long pectoral fins; temperate-tropical." },
  { speciesId:"pac-3", lengthCmMax:200, weightKgMax:40,  habitat:"Epipelagic, near FADs", diet:"Fish, crustaceans", growthRate:"Very fast", reproduction:"Pelagic eggs", spawningSeason:"Multiple peaks", lifeNotes:"Short lived (4–5y)." },
  { speciesId:"pac-4", lengthCmMax:30,  weightKgMax:0.3, habitat:"Coastal pelagic", diet:"Plankton", growthRate:"Rapid", reproduction:"Batch spawner", spawningSeason:"Spring–summer", lifeNotes:"Boom–bust dynamics." },
  { speciesId:"pac-5", lengthCmMax:500, weightKgMax:900, habitat:"Epipelagic", diet:"Large fish, squid", growthRate:"Moderate", reproduction:"Ovoviviparous? (billfish spawn pelagic eggs)", spawningSeason:"Warm seasons", lifeNotes:"Apex billfish." },

  // Atlantic
  { speciesId:"atl-1", lengthCmMax:60,  weightKgMax:1.0, habitat:"Shelf, coastal pelagic", diet:"Zooplankton, small fish", growthRate:"Fast", reproduction:"Pelagic eggs", spawningSeason:"Spring", lifeNotes:"Schooling." },
  { speciesId:"atl-2", lengthCmMax:300, weightKgMax:600, habitat:"Epipelagic", diet:"Fish, squid", growthRate:"Moderate", reproduction:"Pelagic eggs", spawningSeason:"Region-specific", lifeNotes:"Endothermic." },
  { speciesId:"atl-3", lengthCmMax:45,  weightKgMax:0.7, habitat:"Coastal pelagic", diet:"Plankton", growthRate:"Fast", reproduction:"Batch spawner", spawningSeason:"Spring–summer", lifeNotes:"Massive schools." },
  { speciesId:"atl-4", lengthCmMax:455, weightKgMax:650, habitat:"Epipelagic", diet:"Fish, squid", growthRate:"Moderate", reproduction:"Pelagic eggs", spawningSeason:"Warm seasons", lifeNotes:"Heat-exchange in eye-brain." },
  { speciesId:"atl-5", lengthCmMax:20,  weightKgMax:0.08, habitat:"Coastal pelagic", diet:"Plankton", growthRate:"Fast", reproduction:"Batch spawner", spawningSeason:"Spring–summer", lifeNotes:"Short-lived." },

  // Indian
  { speciesId:"ind-1", lengthCmMax:200, weightKgMax:180, habitat:"Epipelagic", diet:"Fish, squid", growthRate:"Fast", reproduction:"Batch spawner", spawningSeason:"Regional peaks", lifeNotes:"Purse-seine & longline." },
  { speciesId:"ind-2", lengthCmMax:110, weightKgMax:30,  habitat:"Epipelagic", diet:"Fish, squid", growthRate:"Fast", reproduction:"Batch spawner", spawningSeason:"Multiple peaks", lifeNotes:"Most abundant tropical tuna." },
  { speciesId:"ind-3", lengthCmMax:35,  weightKgMax:0.6, habitat:"Coastal pelagic", diet:"Plankton, small fish", growthRate:"Fast", reproduction:"Batch spawner", spawningSeason:"Monsoon linked", lifeNotes:"Artisanal mainstay." },
  { speciesId:"ind-4", lengthCmMax:340, weightKgMax:100, habitat:"Epipelagic", diet:"Fish, squid", growthRate:"Fast", reproduction:"Pelagic eggs", spawningSeason:"Warm seasons", lifeNotes:"Very fast swimmer." },
  { speciesId:"ind-5", lengthCmMax:23,  weightKgMax:0.1, habitat:"Coastal pelagic", diet:"Plankton", growthRate:"Rapid", reproduction:"Batch spawner", spawningSeason:"Monsoon linked", lifeNotes:"Climate sensitive." },

  // Southern
  { speciesId:"sou-1", lengthCmMax:6,  weightKgMax:0.002, habitat:"Pelagic swarms", diet:"Phytoplankton, zooplankton", growthRate:"Rapid", reproduction:"Multiple broods", spawningSeason:"Summer", lifeNotes:"Penguins/whales prey." },
  { speciesId:"sou-2", lengthCmMax:200, weightKgMax:120, habitat:"Deep demersal", diet:"Fish, squid", growthRate:"Slow", reproduction:"Late maturity", spawningSeason:"Winter", lifeNotes:"Long-lived." },
  { speciesId:"sou-3", lengthCmMax:70,  weightKgMax:2,   habitat:"Shelf demersal", diet:"Fish, invertebrates", growthRate:"Slow", reproduction:"Variable", spawningSeason:"Winter", lifeNotes:"No hemoglobin." },
  { speciesId:"sou-4", lengthCmMax:25,  weightKgMax:0.2, habitat:"Coastal pelagic (Antarctic)", diet:"Krill", growthRate:"Moderate", reproduction:"Pelagic eggs", spawningSeason:"Summer", lifeNotes:"Key prey." },
  { speciesId:"sou-5", lengthCmMax:65,  weightKgMax:1.5, habitat:"Pelagic", diet:"Krill, fish", growthRate:"Moderate", reproduction:"Batch spawner", spawningSeason:"Summer", lifeNotes:"Commercially fished." },

  // Arctic
  { speciesId:"arc-1", lengthCmMax:25, weightKgMax:0.06, habitat:"Coastal pelagic", diet:"Zooplankton", growthRate:"Fast", reproduction:"Beach spawner", spawningSeason:"Spring", lifeNotes:"Capelin runs." },
  { speciesId:"arc-2", lengthCmMax:40, weightKgMax:0.5,  habitat:"Ice-edge pelagic", diet:"Zooplankton, fish", growthRate:"Moderate", reproduction:"Pelagic eggs", spawningSeason:"Spring", lifeNotes:"Sea-ice associated." },
  { speciesId:"arc-3", lengthCmMax:120,weightKgMax:25,  habitat:"Deep demersal", diet:"Fish, invertebrates", growthRate:"Slow", reproduction:"Late maturity", spawningSeason:"Spring", lifeNotes:"Greenland halibut." },
  { speciesId:"arc-4", lengthCmMax:200,weightKgMax:96,  habitat:"Shelf demersal", diet:"Fish, invertebrates", growthRate:"Variable", reproduction:"Demersal eggs", spawningSeason:"Winter", lifeNotes:"Iconic cod." },
  { speciesId:"arc-5", lengthCmMax:100,weightKgMax:15,  habitat:"Cold lakes & coast", diet:"Inverts, fish", growthRate:"Variable", reproduction:"Anadromous runs", spawningSeason:"Autumn", lifeNotes:"Ecotype diversity." },
];