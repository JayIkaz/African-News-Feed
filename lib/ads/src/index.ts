// Where each advert leads. The website links to /go/<id>; the API looks the id
// up here, adds one to the day's count and sends the reader on. Only addresses
// in this list can be reached that way.
//
// The id is also the name the clicks are counted under, so give a new advert a
// new id. Leave an ended advert's line here: pages already open still link to it.
const HORIZON = "https://horizontuitionredbridge.co.uk/contact/?utm_source=africannewsfeed&utm_medium=display&utm_campaign=horizon-trial";
const AUKIZAN = "https://aukizan.com/?utm_source=africannewsfeed&utm_medium=house&utm_campaign=cross-promo";

export const AD_LINKS = {
  "horizon-logo": `${HORIZON}&utm_content=logo`,
  "horizon-offer": `${HORIZON}&utm_content=offer`,
  "aukizan-logo": `${AUKIZAN}&utm_content=logo`,
  "aukizan-headline": `${AUKIZAN}&utm_content=headline`,
} as const;

export type AdId = keyof typeof AD_LINKS;

export function isAdId(id: string): id is AdId {
  return Object.hasOwn(AD_LINKS, id);
}
