// S065: separator switched from "x" to "/" to match Premier Padel branding.
// CLAUDE.md rule: always use this helper for team displays — never manual " & " or " x ".
export function formatTeam(p1,p2){return `${p1} / ${p2}`;}
export function win(sets){let a=0,b=0;sets.forEach(([x,y])=>{if(x>y)a++;else b++;});return a>b?"A":"B";}
// S091 (#127.5): prefix the weekday abbreviation (e.g. "SUN") so the day of week
// is visible everywhere dates render. Single source for ~8 render sites.
export function formatDate(d){const dt=new Date(d);const dow=dt.toLocaleString("en-GB",{weekday:"short"}).toUpperCase();const dd=String(dt.getDate()).padStart(2,"0");const mmm=dt.toLocaleString("en-GB",{month:"short"});const yyyy=dt.getFullYear();return `${dow} ${dd} ${mmm} ${yyyy}`;}
// S091 (#127): weekday + date split so callers can stack the day-of-week above
// the date (e.g. the match-history flashcard).
export function formatDateParts(d){const dt=new Date(d);const dow=dt.toLocaleString("en-GB",{weekday:"short"}).toUpperCase();const dd=String(dt.getDate()).padStart(2,"0");const mmm=dt.toLocaleString("en-GB",{month:"short"});const yyyy=dt.getFullYear();return {dow,date:`${dd} ${mmm} ${yyyy}`};}
export function setTotals(sets){return sets.reduce(([a,b],[x,y])=>[a+x,b+y],[0,0]);}

// #161 (S106, USER-CONFIRMED): canonical "Best Pair" ordering, shared by the
// Analytics card + Partnership Ranking (PlayerStats) and the season award Top
// Pair (App calculateSeasonAwards, also the WhatsApp report). Ranks by ABSOLUTE
// WINS first — the mirror of the #160 Worst-Pair rule (most losses). Win rate
// alone let a 2W-0L pair outrank a 4W-2L pair. Order: most wins → win rate →
// games-diff → games. Accepts {w,l} and {wins,losses} records; `??` not `||`,
// so a genuine 0 is kept rather than skipped.
export function compareBestPair(a,b){
  const aw=a.w??a.wins,al=a.l??a.losses,bw=b.w??b.wins,bl=b.l??b.losses;
  if(bw!==aw)return bw-aw;
  const pA=aw/(aw+al),pB=bw/(bw+bl);
  if(pB!==pA)return pB-pA;
  if((b.gamesDiff||0)!==(a.gamesDiff||0))return (b.gamesDiff||0)-(a.gamesDiff||0);
  return (bw+bl)-(aw+al);
}

// #160 (S105, USER-CONFIRMED): canonical "Worst Pair" ordering — most losses →
// worst games-diff → most games. Shared by the Analytics Worst Pair card
// (PlayerStats) and the season report (App buildSeasonReport). Takes {w,l}.
export function compareWorstPair(a,b){
  if(b.l!==a.l)return b.l-a.l;
  if((a.gamesDiff||0)!==(b.gamesDiff||0))return (a.gamesDiff||0)-(b.gamesDiff||0);
  return (b.w+b.l)-(a.w+a.l);
}

// S106: per-pair record over 2-player teams -> [{a,b,w,l,gamesDiff}], a<b.
// Copies before sorting, so match.team_a / team_b are never mutated.
export function pairRecords(matches){
  const rec={};
  matches.forEach(m=>{
    const w=win(m.sets);const [gA,gB]=setTotals(m.sets);
    [[m.team_a,w==="A",gA-gB],[m.team_b,w==="B",gB-gA]].forEach(([team,won,diff])=>{
      if(!team||team.length!==2)return;
      const [a,b]=[...team].sort();const k=`${a}|${b}`;
      if(!rec[k])rec[k]={a,b,w:0,l:0,gamesDiff:0};
      if(won)rec[k].w++;else rec[k].l++;
      rec[k].gamesDiff+=diff;
    });
  });
  return Object.values(rec);
}

// S106 (USER-CONFIRMED): duos-season standings order — identical to the
// individual season Ranking (App seasonLb): wins → win rate → ELO → matches
// played. Used by the Ranking tab leaderboard (PairsRanking) and the Players
// tab pair cards + Pair Standings (PairsList) so they always agree.
export function comparePairStanding(a,b){
  if(b.mw!==a.mw)return b.mw-a.mw;
  const wA=a.mp?a.mw/a.mp:0,wB=b.mp?b.mw/b.mp:0;
  if(wB!==wA)return wB-wA;
  const eA=a.elo||1500,eB=b.elo||1500;
  if(eB!==eA)return eB-eA;
  return b.mp-a.mp;
}

// S100 #151: a player profile counts as "complete" only when every mandatory
// onboarding field is set — the same set OnboardingScreen.canStep1 and
// EditMyProfile.canSave require (name, country, DOB, gender, court position,
// handedness). Used to gate leaderboard access so invited users can't slip in
// with a name-only profile. NB: grade/avatar/nickname are intentionally optional.
export function isProfileComplete(p){
  if(!p)return false;
  return (p.name||"").trim().length>=2
    && !!p.country
    && !!p.date_of_birth
    && (p.gender==="male"||p.gender==="female")
    && (p.playing_position==="left"||p.playing_position==="right"||p.playing_position==="any")
    && (p.handedness==="left"||p.handedness==="right");
}

// C6: single source for the per-component avatar/country lookups that were
// duplicated verbatim in LogMatch, MatchApprovalsQueue, MatchHistory and
// PlayerStats. Pure synchronous lookups — identical behaviour to the inline
// versions, so avatar URLs still resolve instantly with no fetch/render change.
export const findAvatar=(players,pid)=>players.find(p=>p.id===pid)?.avatar_url;
export const findCountry=(players,pid)=>players.find(p=>p.id===pid)?.country;

// S067: compute integer age in years from a YYYY-MM-DD date_of_birth string.
// Returns null when input is empty/invalid so UI surfaces can hide the row.
export function getAge(dob){
  if(!dob)return null;
  const d=new Date(dob);
  if(isNaN(d.getTime()))return null;
  const now=new Date();
  let age=now.getFullYear()-d.getFullYear();
  const m=now.getMonth()-d.getMonth();
  if(m<0||(m===0&&now.getDate()<d.getDate()))age--;
  return age>=0&&age<150?age:null;
}

// S050 expansion: ISO-3 country code → ISO-2 (used to derive the flag emoji).
// Covers all UN member states + Palestine + Taiwan + Vatican.
// Israel intentionally excluded per project decision.
// Renders empty string for unknown codes — UI surfaces hide the flag when this returns "".
const ISO3_TO_ISO2={
  AFG:"AF",ALB:"AL",DZA:"DZ",AND:"AD",AGO:"AO",ATG:"AG",ARG:"AR",ARM:"AM",AUS:"AU",AUT:"AT",AZE:"AZ",
  BHS:"BS",BHR:"BH",BGD:"BD",BRB:"BB",BLR:"BY",BEL:"BE",BLZ:"BZ",BEN:"BJ",BTN:"BT",BOL:"BO",BIH:"BA",BWA:"BW",BRA:"BR",BRN:"BN",BGR:"BG",BFA:"BF",BDI:"BI",
  CPV:"CV",KHM:"KH",CMR:"CM",CAN:"CA",CAF:"CF",TCD:"TD",CHL:"CL",CHN:"CN",COL:"CO",COM:"KM",COG:"CG",COD:"CD",CRI:"CR",CIV:"CI",HRV:"HR",CUB:"CU",CYP:"CY",CZE:"CZ",
  DNK:"DK",DJI:"DJ",DMA:"DM",DOM:"DO",
  ECU:"EC",EGY:"EG",SLV:"SV",GNQ:"GQ",ERI:"ER",EST:"EE",SWZ:"SZ",ETH:"ET",
  FJI:"FJ",FIN:"FI",FRA:"FR",
  GAB:"GA",GMB:"GM",GEO:"GE",DEU:"DE",GHA:"GH",GBR:"GB",GRC:"GR",GRD:"GD",GTM:"GT",GIN:"GN",GNB:"GW",GUY:"GY",
  HTI:"HT",HND:"HN",HUN:"HU",
  ISL:"IS",IND:"IN",IDN:"ID",IRN:"IR",IRQ:"IQ",IRL:"IE",ITA:"IT",
  JAM:"JM",JPN:"JP",JOR:"JO",
  KAZ:"KZ",KEN:"KE",KIR:"KI",PRK:"KP",KOR:"KR",KWT:"KW",KGZ:"KG",
  LAO:"LA",LVA:"LV",LBN:"LB",LSO:"LS",LBR:"LR",LBY:"LY",LIE:"LI",LTU:"LT",LUX:"LU",
  MDG:"MG",MWI:"MW",MYS:"MY",MDV:"MV",MLI:"ML",MLT:"MT",MHL:"MH",MRT:"MR",MUS:"MU",MEX:"MX",FSM:"FM",MDA:"MD",MCO:"MC",MNG:"MN",MNE:"ME",MAR:"MA",MOZ:"MZ",MMR:"MM",
  NAM:"NA",NRU:"NR",NPL:"NP",NLD:"NL",NZL:"NZ",NIC:"NI",NER:"NE",NGA:"NG",MKD:"MK",NOR:"NO",
  OMN:"OM",
  PAK:"PK",PLW:"PW",PSE:"PS",PAN:"PA",PNG:"PG",PRY:"PY",PER:"PE",PHL:"PH",POL:"PL",PRT:"PT",
  QAT:"QA",
  ROU:"RO",RUS:"RU",RWA:"RW",
  KNA:"KN",LCA:"LC",VCT:"VC",WSM:"WS",SMR:"SM",STP:"ST",SAU:"SA",SEN:"SN",SRB:"RS",SYC:"SC",SLE:"SL",SGP:"SG",SVK:"SK",SVN:"SI",SLB:"SB",SOM:"SO",ZAF:"ZA",SSD:"SS",ESP:"ES",LKA:"LK",SDN:"SD",SUR:"SR",SWE:"SE",CHE:"CH",SYR:"SY",
  TWN:"TW",TJK:"TJ",TZA:"TZ",THA:"TH",TLS:"TL",TGO:"TG",TON:"TO",TTO:"TT",TUN:"TN",TUR:"TR",TKM:"TM",TUV:"TV",
  UGA:"UG",UKR:"UA",ARE:"AE",USA:"US",URY:"UY",UZB:"UZ",
  VUT:"VU",VAT:"VA",VEN:"VE",VNM:"VN",
  YEM:"YE",
  ZMB:"ZM",ZWE:"ZW",
};
export function flagEmoji(iso3){if(!iso3)return"";const c=ISO3_TO_ISO2[iso3.toUpperCase()];if(!c)return"";return String.fromCodePoint(...c.split("").map(ch=>0x1F1E6+ch.charCodeAt(0)-65));}
