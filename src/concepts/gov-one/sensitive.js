// Decides whether words suggest grief, loss, abuse or crisis. If they do, the page
// goes quiet and the words never leave for the helper or any AI.
// When unsure, add the word: a calm page for an ordinary question costs nothing.

import { care } from './bestbets.js?v=090e1abf';

export const QUIET = /\b(died|dead|death|dies|dying|passed away|killed)\b|funeral|cremat|coroner|probate|bereave|widow|stillb|miscarr|abortion|terminat(ed|ion) (of )?(my |a )?pregnan|pregnancy loss|(lost|losing|loss of) (my |our |a |the )?(baby|babies|child|children|son|daughter|kids?|mum|dad|mother|father|husband|wife|partner|home|house)|terminal(ly)? ill|end of life|cancer|suicid|kill (my|him|her|them)sel|self.?harm|want to die|end my life|abuse|abusive|(hits?|hitting|hurts?|beats?|threatens?|threatening|controls?|stalk(s|ing)?) me|violen|rape|sexual(ly)? assault|assault|forced marriage|\bfgm\b|slavery|traffick|missing person|homeless|evict|repossess|divorc|separat(ed|ing|ion)|deport|food bank|bailiff|\bdebts?\b|in care|taken into care|custody/;

export const sensitive = (...texts) => texts.some((t) => t && (QUIET.test(t.toLowerCase()) || care(t) !== undefined));
