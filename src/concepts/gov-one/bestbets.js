// Common needs, matched to the GOV.UK page that covers them. Search engines
// call these best bets. They matter most for life events, where people's own
// words ("my mum has died") are furthest from page titles. First match wins.
// Searches made at the worst moments. Only these pages are offered, never
// whatever the words happen to match: "miscarriage" must not find
// "miscarriage of justice". An empty list means the phone number is the answer.
export const CARE = [
  [/suicid|kill myself|self.?harm|want to die|end my life/, []],
  [/forced marriage/, ['/stop-forced-marriage']],
  [/rape|sexual(ly)? assault/, ['/report-rape-sexual-assault']],
  [/domestic|abus(e|ive)|(hits?|hitting|hurts?|beats?|threatens?|threatening|controls?) me\b/, ['/report-domestic-abuse', '/injunction-domestic-violence']],
  [/stillb/, ['/register-stillbirth', '/parental-bereavement-pay-leave']],
  [/miscarr|pregnancy loss/, ['/request-baby-loss-certificate']],
  [/(lost|losing|loss of) (my |our |a )?(baby|child|son|daughter)\b(?! benefit)/, ['/parental-bereavement-pay-leave', '/request-baby-loss-certificate', '/after-a-death']],
  [/\b(died|dead|passed away|death of)\b|funeral|bereave/, ['/after-a-death', '/bereavement-support-payment', '/funeral-payments']],
  [/homeless|evict/, ['/if-youre-homeless-at-risk-of-homelessness', '/private-renting-evictions']],
  [/food bank/, ['/cost-of-living', '/universal-credit']],
  [/bailiff/, ['/your-rights-bailiffs', '/options-for-dealing-with-your-debts']],
  [/\bdebts?\b/, ['/options-for-dealing-with-your-debts']],
];
export const care = (question) => CARE.find(([re]) => re.test(question.toLowerCase()))?.[1];

export const BEST_BETS = [
  [/\b(died|dead|passed away|death of)\b/, '/after-a-death'],
  [/deposit.*(back|return|landlord|tenan|protect)|landlord.*deposit/, '/tenancy-deposit-protection'],
  [/(lost|losing|made redundant|redundan|sacked).*(job|work|redundan)|\bredundan/, '/redundancy-your-rights'],
  [/lost.*passport|passport.*(lost|stolen)/, '/report-a-lost-or-stolen-passport'],
  [/child.*passport|passport.*(child|baby|son|daughter)/, '/get-a-child-passport'],
  [/(renew|replace|new|cost|much).*passport|passport.*(renew|cost)/, '/renew-adult-passport'],
  [/^(apply for |get |my )?(a )?(uk |british )?passport$/, '/apply-renew-passport'],
  [/need.*visa|visa.*(need|visit)/, '/check-uk-visa'],
  [/(how much|cost|rate).*(car|vehicle|road).*tax|(how much|cost|rate).*tax.*(car|vehicle)/, '/vehicle-tax-rate-tables'],
  [/tax.*\b(car|vehicle|van|motorbike)\b|(car|road|vehicle) tax/, '/vehicle-tax'],
  [/(when|age).*(state )?pension|pension age/, '/state-pension-age'],
  [/state pension/, '/new-state-pension'],
  [/(help|cost|pay|afford).*(childcare|nursery)|childcare (cost|help)/, '/help-with-childcare-costs'],
  [/tax return/, '/self-assessment-tax-returns'],
  [/renew.*driving licen/, '/renew-driving-licence'],
  [/(lost|stolen|replace).*driving licen/, '/replace-a-driving-licence'],
  [/register.*birth/, '/register-birth'],
  [/get(ting)? married|marr(y|iage)|wedding|civil partner/, '/marriages-civil-partnerships'],
  [/divorc/, '/divorce'],
  [/how much holiday|holiday (entitle|allowance|pay)|annual leave/, '/holiday-entitlement-rights'],
  [/blue badge/, '/apply-blue-badge'],
  [/register.*vote|vote.*register/, '/register-to-vote'],
  [/student (finance|loan)/, '/student-finance'],
  [/sick pay|off sick/, '/statutory-sick-pay'],
  [/(minimum|living) wage/, '/national-minimum-wage-rates'],
  [/homeless|evict/, '/if-youre-homeless-at-risk-of-homelessness'],
  [/council (house|housing|flat)/, '/apply-for-council-housing'],
  [/what benefits|benefits (can|could|am|calc)/, '/benefits-calculators'],
  [/universal credit/, '/universal-credit'],
  [/maternity|pregnan/, '/maternity-pay-leave'],
  [/power of attorney/, '/power-of-attorney'],
  [/probate/, '/applying-for-probate'],
  [/small claim|claim.*court|court.*claim/, '/make-court-claim-for-money'],
  [/sole trader|(set|start).*business/, '/set-up-business'],
  [/council tax/, '/council-tax'],
];
export const bestBet = (question) => care(question)?.[0] || BEST_BETS.find(([re]) => re.test(question.toLowerCase()))?.[1];
