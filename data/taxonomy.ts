// /data/taxonomy.ts
import type { Taxonomy } from "@/src/types";

export const TAXONOMY: Taxonomy[] = [
  // Pacific
  { speciesId:"pac-1", family:"Scombridae", genus:"Thunnus", species:"obesus", order:"Scombriformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"pac-2", family:"Scombridae", genus:"Thunnus", species:"alalunga", order:"Scombriformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"pac-3", family:"Coryphaenidae", genus:"Coryphaena", species:"hippurus", order:"Coryphaeniformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"pac-4", family:"Clupeidae", genus:"Sardinops", species:"sagax", order:"Clupeiformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"pac-5", family:"Istiophoridae", genus:"Makaira", species:"nigricans", order:"Istiophoriformes", class:"Actinopterygii", phylum:"Chordata" },

  // Atlantic
  { speciesId:"atl-1", family:"Scombridae", genus:"Scomber", species:"scombrus", order:"Scombriformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"atl-2", family:"Scombridae", genus:"Thunnus", species:"thynnus", order:"Scombriformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"atl-3", family:"Clupeidae", genus:"Clupea", species:"harengus", order:"Clupeiformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"atl-4", family:"Xiphiidae", genus:"Xiphias", species:"gladius", order:"Istiophoriformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"atl-5", family:"Engraulidae", genus:"Engraulis", species:"encrasicolus", order:"Clupeiformes", class:"Actinopterygii", phylum:"Chordata" },

  // Indian
  { speciesId:"ind-1", family:"Scombridae", genus:"Thunnus", species:"albacares", order:"Scombriformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"ind-2", family:"Scombridae", genus:"Katsuwonus", species:"pelamis", order:"Scombriformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"ind-3", family:"Scombridae", genus:"Rastrelliger", species:"kanagurta", order:"Scombriformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"ind-4", family:"Istiophoridae", genus:"Istiophorus", species:"platypterus", order:"Istiophoriformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"ind-5", family:"Clupeidae", genus:"Sardinella", species:"longiceps", order:"Clupeiformes", class:"Actinopterygii", phylum:"Chordata" },

  // Southern
  { speciesId:"sou-1", family:"Euphausiidae", genus:"Euphausia", species:"superba", class:"Malacostraca", phylum:"Arthropoda" },
  { speciesId:"sou-2", family:"Nototheniidae", genus:"Dissostichus", species:"eleginoides", order:"Perciformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"sou-3", family:"Channichthyidae", genus:"—", species:"spp.", order:"Perciformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"sou-4", family:"Nototheniidae", genus:"Pleuragramma", species:"antarctica", order:"Perciformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"sou-5", family:"Channichthyidae", genus:"Champsocephalus", species:"gunnari", order:"Perciformes", class:"Actinopterygii", phylum:"Chordata" },

  // Arctic
  { speciesId:"arc-1", family:"Osmeridae", genus:"Mallotus", species:"villosus", order:"Osmeriformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"arc-2", family:"Gadidae", genus:"Boreogadus", species:"saida", order:"Gadiformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"arc-3", family:"Pleuronectidae", genus:"Reinhardtius", species:"hippoglossoides", order:"Pleuronectiformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"arc-4", family:"Gadidae", genus:"Gadus", species:"morhua", order:"Gadiformes", class:"Actinopterygii", phylum:"Chordata" },
  { speciesId:"arc-5", family:"Salmonidae", genus:"Salvelinus", species:"alpinus", order:"Salmoniformes", class:"Actinopterygii", phylum:"Chordata" },
];