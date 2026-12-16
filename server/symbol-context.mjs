// Classical nature/qualities: 《說卦傳》 chapters 7 and 11 (public domain).
// The reflective English wording is editorial; no deterministic fortune claims.
export const trigramSymbols={
 '乾':{nature:'天 / heaven',classical_quality:'健 / strength',association:'initiative, sustained direction'},
 '坤':{nature:'地 / earth',classical_quality:'順 / receptivity',association:'support, accommodation, what carries a situation'},
 '震':{nature:'雷 / thunder',classical_quality:'動 / movement',association:'an impulse, a beginning, something stirring'},
 '巽':{nature:'風、木 / wind, wood',classical_quality:'入 / entering',association:'gradual influence, entering, subtle penetration'},
 '坎':{nature:'水 / water',classical_quality:'陷 / a pit or difficulty',association:'depth, uncertainty, a passage with obstacles'},
 '離':{nature:'火、日 / fire, sun',classical_quality:'麗 / clinging or attachment',association:'illumination, visibility, what depends on something'},
 '艮':{nature:'山 / mountain',classical_quality:'止 / stillness',association:'a boundary, a pause, a threshold'},
 '兑':{nature:'澤 / lake',classical_quality:'說（悅） / joy',association:'exchange, speech, responsiveness'},
 '兌':{nature:'澤 / lake',classical_quality:'說（悅） / joy',association:'exchange, speech, responsiveness'}
};
trigramSymbols['离']=trigramSymbols['離'];
export function symbolicContext(h){return {upper:{name:h.upper,...trigramSymbols[h.upper]},lower:{name:h.lower,...trigramSymbols[h.lower]}};}
export function dreamContext(question){
 if(!/(梦见|夢見|梦到|夢到|梦里|夢裡|梦中|夢中|梦境|夢境|做梦|做夢|解梦|解夢|\bdream(?:ed|t|ing)?\b)/i.test(question))return null;
 return {
  approach:'Chinese dream-book traditions, including works transmitted under the name Zhougong, attend to dream images. Here use a contemporary symbolic reading inspired by that tradition, not an authenticated Zhougong entry or a factual omen.',
  method:'Work only with people, places, actions and feelings actually stated. Follow the direction of the action (arriving/leaving/approaching/being blocked), relationships and changes in the scene. Connect 2–3 specific details to the supplied hexagram imagery. Offer plausible metaphorical alternatives, not a fixed symbol dictionary.',
  contemporary_lenses:'An arrival can be read as renewed relevance or something seeking a place in one’s present life; distance can be read as an unfinished connection or a boundary. These are modern interpretive possibilities, not ancient quotations. Use a lens only when the corresponding detail exists in the question. Do not invent a house, door, weather, emotion, deceased status or relationship history.',
  attribution:'No verified Zhougong dream-entry excerpts are supplied. Do not write “周公解梦说/记载” or invent an ancient quote. Never infer telepathy, another person’s private feelings, an omen of death/illness, exact dates, reunion or guaranteed fortune.'
 };
}
