/**
 * Where a website must ask before setting analytics cookies: the EU/EEA, the UK and Switzerland
 * (ePrivacy rules), told apart by the device's IANA time zone. Errs towards asking: all of Europe/*,
 * and an unknown zone.
 */

// Europe/* (wider than the EU, which is harmless), the EU's outermost regions, Cyprus and Iceland
// outside Europe/*, and old zone names that are European countries.
const CONSENT_TIME_ZONE =
  /^(?:Europe\/|Atlantic\/(?:Azores|Madeira|Canary|Reykjavik|Faroe|Faeroe)$|Arctic\/Longyearbyen$|Asia\/(?:Nicosia|Famagusta)$|Indian\/(?:Reunion|Mayotte)$|America\/(?:Guadeloupe|Martinique|Cayenne|Marigot)$|(?:GB|GB-Eire|Eire|Iceland|Poland|Portugal|WET|CET|MET|EET)$)/;

export function consentRequired(timeZone?: string): boolean {
  return !timeZone || CONSENT_TIME_ZONE.test(timeZone);
}
