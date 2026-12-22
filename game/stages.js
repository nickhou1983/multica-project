"use strict";

const STAGES = [
  {
    name: "雨栈街", district: "01 / RAIN DEPOT", sky: "#10192f", haze: "#452954", neon: "#ff79bf",
    motif: "rain", width: 1820, gaps: [[600, 690], [1180, 1285]],
    units: [[345, "crawler"], [820, "crawler"], [1025, "orb"], [1390, "crawler"]],
  },
  {
    name: "逆光高架", district: "02 / SKY RAIL", sky: "#161535", haze: "#423974", neon: "#92a9ff",
    motif: "rail", width: 2010, gaps: [[420, 525], [975, 1100], [1450, 1560]],
    units: [[275, "orb"], [660, "crawler"], [830, "orb"], [1240, "crawler"], [1670, "crawler"]],
  },
  {
    name: "盐雾数据港", district: "03 / BRINE ARRAY", sky: "#082831", haze: "#145457", neon: "#74ffe1",
    motif: "dock", width: 2140, gaps: [[540, 675], [890, 1005], [1570, 1710]],
    units: [[350, "crawler"], [760, "turret"], [1160, "orb"], [1360, "crawler"], [1830, "orb"]],
  },
  {
    name: "赤铜铸场", district: "04 / COPPER FOUNDRY", sky: "#291331", haze: "#63313b", neon: "#ffad6e",
    motif: "furnace", width: 2220, gaps: [[365, 470], [825, 985], [1720, 1845]],
    units: [[270, "crawler"], [555, "turret"], [705, "orb"], [1120, "turret"], [1520, "crawler"], [1950, "orb"]],
  },
  {
    name: "全息温室", district: "05 / GLASS CANOPY", sky: "#111e35", haze: "#25445b", neon: "#d3fa84",
    motif: "garden", width: 2300, gaps: [[490, 615], [940, 1060], [1210, 1330], [1780, 1915]],
    units: [[300, "orb"], [740, "crawler"], [1120, "orb"], [1490, "turret"], [1650, "orb"], [2005, "crawler"]],
  },
  {
    name: "磁暴升降井", district: "06 / STORM LIFT", sky: "#201635", haze: "#4b326b", neon: "#e5a0ff",
    motif: "storm", width: 2430, gaps: [[425, 575], [850, 1010], [1390, 1545], [1840, 1985]],
    units: [[300, "turret"], [680, "orb"], [775, "crawler"], [1180, "turret"], [1640, "orb"], [2095, "turret"]],
  },
  {
    name: "黎明中枢", district: "07 / DAWN CORE", sky: "#102641", haze: "#6d4659", neon: "#ffd78a",
    motif: "core", width: 2600, gaps: [[555, 705], [1000, 1155], [1530, 1695], [1900, 2050]],
    units: [[340, "orb"], [455, "turret"], [810, "crawler"], [905, "orb"], [1330, "turret"], [1790, "orb"], [2150, "crawler"]],
  },
];
