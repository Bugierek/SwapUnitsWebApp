import * as React from 'react';

import { translatedMetadata } from '@/i18n/metadata';
import { msg } from '@/i18n/translate';
import { Footer } from '@/components/footer';
import { CategoryTopbarBridge } from '@/components/category-topbar-bridge';
import { UnitNotationsContent } from '@/components/unit-notations-content';

// Reference page for unit notations (the content is UnitNotationsContent, shared with the Android
// app). Static: no search params, nothing per request.

const path = '/unit-notations';
export const generateMetadata = translatedMetadata(path, {
  title: msg('Unit Notations: Same Unit, Different Names'),
  description: msg(
    'N/mm² is the same as MPa, cc is a cubic centimetre, kph is km/h and J/s is a watt. A reference of alternative unit notations, and of look-alike units that are not the same.',
  ),
  type: 'article',
});

export default function UnitNotationsPage() {
  return (
    <div className="min-h-screen bg-background">
      <CategoryTopbarBridge />
      <UnitNotationsContent />
      <Footer />
    </div>
  );
}
