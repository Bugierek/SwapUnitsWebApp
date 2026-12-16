import { describe, expect, it } from 'vitest';

import { consentRequired } from '../consent-region';

describe('consentRequired', () => {
  it('asks in the EU/EEA, the UK and Switzerland', () => {
    for (const zone of ['Europe/Warsaw', 'Europe/London', 'Europe/Zurich', 'Europe/Oslo', 'Europe/Lisbon', 'Atlantic/Reykjavik', 'Atlantic/Canary', 'Atlantic/Azores', 'Asia/Nicosia', 'Indian/Reunion', 'America/Martinique', 'Arctic/Longyearbyen', 'GB', 'Poland']) {
      expect(consentRequired(zone), zone).toBe(true);
    }
  });

  it('asks when the zone is unknown', () => {
    expect(consentRequired(undefined)).toBe(true);
    expect(consentRequired('')).toBe(true);
  });

  it("doesn't ask elsewhere", () => {
    for (const zone of ['America/New_York', 'America/Los_Angeles', 'America/Sao_Paulo', 'America/Mexico_City', 'Asia/Tokyo', 'Asia/Kolkata', 'Australia/Melbourne', 'Africa/Johannesburg', 'UTC', 'Etc/UTC', 'Atlantic/Bermuda', 'America/Curacao']) {
      expect(consentRequired(zone), zone).toBe(false);
    }
  });
});
