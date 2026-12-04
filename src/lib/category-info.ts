import type { UnitCategory } from '@/types';
// Slugs and paths are in category-slugs.ts, without this file's copy: import them from there.
import { getCategoryBySlug, getCategorySlug } from '@/lib/category-slugs';

export type CategoryInfo = {
  category: UnitCategory;
  slug: string;
  title: string;
  heroTagline: string;
  description: string;
  intro: string;
  quickTips: string[];
  useCases: string[];
  seo: {
    title: string;
    description: string;
    keywords: string[];
  };
  faq: Array<{ question: string; answer: string }>;
};

const baseCategoryInfo: Record<UnitCategory, Omit<CategoryInfo, 'category' | 'slug'>> = {
  Length: {
    title: 'Length Converter & Reference',
    heroTagline: 'Compare distances from nanometers to intercontinental flights.',
    description:
      'The length reference brings metric and imperial measurements together so you can swap between meters, feet, and miles without reaching for a textbook.',
    intro:
      'Length is the foundation of engineering, construction, mapping, and day-to-day DIY projects. The tables and guidance below highlight the base SI unit (meter), how other units relate to it, and the conversions people ask for most often.',
    quickTips: [
      'To jump between metric and imperial, remember that 1 meter is approximately 3.28084 feet and 1 inch is exactly 25.4 millimeters.',
      'When scaling drawings, double-check powers: moving from length to area or volume requires squaring or cubing the conversion factor.',
      'Use kilometers for road distances, meters for building plans, and millimeters for machining or 3D-printing tolerances.',
    ],
    useCases: [
      'Architects translating site plans between metric and imperial standard sizes.',
      'Logistics teams checking pallet lengths against container dimensions.',
      'Travelers comparing running routes or hiking trails shared in a different unit system.',
    ],
    seo: {
      title: 'Length Converter & Chart',
      description:
        'Convert between meters, feet, miles, inches, and more with quick reference charts and tips on when to use each length unit.',
      keywords: [
        'length converter',
        'meters to feet',
        'kilometer conversion',
        'imperial to metric length',
        'distance conversion chart',
        'SwapUnits length table',
      ],
    },
    faq: [
      {
        question: 'What is the base unit for length?',
        answer:
          'The meter (m) is the SI base unit. All other length measurements in the table convert back to meters, which keeps calculations consistent.',
      },
      {
        question: 'How do I convert inches to millimeters quickly?',
        answer:
          'Multiply inches by 25.4 to get millimeters. Because this relationship is exact, it is reliable for engineering and machining work.',
      },
      {
        question: 'Why do surveyors prefer meters instead of feet?',
        answer:
          'Meters tie directly to the global geodetic reference system, which makes integrating GPS data with surveying instruments much easier.',
      },
    ],
  },
  Mass: {
    title: 'Mass Converter & Reference',
    heroTagline: 'Move between grams, kilograms, ounces, and tons with confidence.',
    description:
      'This mass guide keeps metric and customary weight units in one place so you can verify recipes, lab notes, and shipping specs in seconds.',
    intro:
      'Mass conversions pop up in everything from baking to freight forwarding. Use the reference below to see how each unit ties back to the SI kilogram and to learn the shortcuts professionals rely on.',
    quickTips: [
      'One kilogram equals 2.20462 avoirdupois pounds, which is the standard used in most US shipping paperwork.',
      'Milligrams and ounces rarely mix; switch to grams first to avoid rounding errors in chemistry or pharmacology.',
      'Metric tons (t) and US tons (short ton) differ by about 9%; double-check the unit whenever you see “ton” in a contract.',
    ],
    useCases: [
      'Food scientists scaling formulations between metric lab batches and imperial production recipes.',
      'Freight teams reconciling container weight limits stated in kilograms and pounds.',
      'Athletes tracking strength gains in kilograms while competitions list attempts in pounds.',
    ],
    seo: {
      title: 'Mass & Weight Conversion Chart',
      description:
        'Instantly convert between grams, kilograms, pounds, ounces, and tons. Explore quick tips, use cases, and detailed mass tables.',
      keywords: [
        'mass converter',
        'kilograms to pounds',
        'grams to ounces',
        'weight conversion chart',
        'metric ton vs us ton',
        'SwapUnits mass table',
      ],
    },
    faq: [
      {
        question: 'What is the difference between mass and weight?',
        answer:
          'Mass measures how much matter an object contains, while weight is the force exerted by gravity on that mass. Everyday conversions treat them similarly, but scientific calculations distinguish the two.',
      },
      {
        question: 'Why is the kilogram the base SI unit instead of the gram?',
        answer:
          'The International System of Units chose the kilogram as the base unit so that the derived unit for force (newton) maintains practical magnitudes in physics and engineering.',
      },
      {
        question: 'How accurate is the gram-to-ounce relationship?',
        answer:
          'The conversion 1 ounce = 28.3495 grams is exact enough for gourmet baking and nutrition labels. For pharmaceutical precision, convert to milligrams and work with mass balances.',
      },
      {
        question: 'How many pounds are in a stone?',
        answer:
          'A stone is exactly 14 pounds, 6.35029 kg. It is still used for body weight in the UK and Ireland, often as stone plus pounds (11 st 4 lb = 158 lb).',
      },
    ],
  },
  Temperature: {
    title: 'Temperature Converter & Guide',
    heroTagline: 'Translate Celsius, Fahrenheit, and Kelvin without second-guessing offsets.',
    description:
      'Temperature conversions require both scaling and offset adjustments. This page explains the formulas and gives convenient reference points for daily life and lab work.',
    intro:
      'Unlike distance or mass, temperature scales are not simple multiples of each other. Celsius and Fahrenheit include offsets, while Kelvin starts at absolute zero. Use the guidance below to keep formulas straight and avoid costly mistakes.',
    quickTips: [
      'Fahrenheit to Celsius: subtract 32, then multiply by 5/9. Celsius to Fahrenheit: multiply by 9/5, then add 32.',
      'Kelvin and Celsius share the same degree magnitude; add or subtract 273.15 to move between them.',
      'Cooking recipes in Fahrenheit often round to the nearest 5-degree increment—convert and round back to match appliance dials.',
    ],
    useCases: [
      'HVAC technicians aligning thermostat settings across Celsius and Fahrenheit interfaces.',
      'Researchers logging environmental data in Kelvin for simulations while field gear records Celsius.',
      'Home chefs converting international recipes to match local oven settings.',
    ],
    seo: {
      title: 'Temperature Converter (°C ⇄ °F ⇄ K)',
      description:
        'Convert Celsius, Fahrenheit, and Kelvin with clear formulas, reference tables, and practical temperature tips.',
      keywords: [
        'temperature converter',
        'celsius to fahrenheit',
        'fahrenheit to kelvin',
        'temperature conversion chart',
        'c to f formula',
        'SwapUnits temperature guide',
      ],
    },
    faq: [
      {
        question: 'Why does temperature conversion need an offset?',
        answer:
          'Celsius and Fahrenheit define zero at different physical phenomena (freezing water vs. a salted brine). Because of that shift, you must adjust by 32° before scaling the Fahrenheit value.',
      },
      {
        question: 'When should I work in Kelvin instead of Celsius?',
        answer:
          'Kelvin is essential for scientific calculations involving the gas laws, thermodynamics, or absolute temperature differences. It removes negative values and aligns directly with energy equations.',
      },
      {
        question: 'Is 0 °C the same as 273 K?',
        answer:
          '0 °C equals 273.15 K. Kelvin is offset by 273.15 degrees from Celsius, so always include the decimal if your work requires precision.',
      },
    ],
  },
  Time: {
    title: 'Time Conversion Reference',
    heroTagline: 'Sync schedules from nanoseconds to multi-year roadmaps.',
    description:
      'Time conversions power everything from embedded electronics to international projects. The table below places each unit relative to the SI second.',
    intro:
      'Modern systems rely on precise timing. Whether you are scheduling builds, calculating latency, or summarizing historical spans, consistent units prevent misunderstandings.',
    quickTips: [
      'Milliseconds (ms) are ideal for UX performance targets; anything under 100 ms feels instantaneous to most users.',
      'Use ISO 8601 timestamps to avoid ambiguity when sharing data across time zones.',
      'Leap years add 86,400 seconds; when building financial or scientific models, confirm whether the dataset accounts for them.',
    ],
    useCases: [
      'Product managers translating scrum sprints into executive-friendly quarter plans.',
      'Engineers benchmarking request latency in milliseconds while dashboards show seconds.',
      'Educators comparing historical events across centuries with the same time base.',
    ],
    seo: {
      title: 'Time Converter & Unit Chart',
      description:
        'Convert between seconds, minutes, hours, days, and scientific time units with practical tips on where each unit fits best.',
      keywords: [
        'time converter',
        'seconds to minutes',
        'hours to days',
        'time unit chart',
        'milliseconds latency',
        'SwapUnits time table',
      ],
    },
    faq: [
      {
        question: 'What is the base unit of time?',
        answer:
          'The second (s) is the SI base unit for time. All other durations—minutes, hours, days—are multiples of the second.',
      },
      {
        question: 'How many seconds are in a year?',
        answer:
          'One common approximation is 31,536,000 seconds (365 days). For leap years, add 86,400 seconds to that total.',
      },
      {
        question: 'When should I use milliseconds versus microseconds?',
        answer:
          'Milliseconds are a sweet spot for application-level performance metrics. Microseconds are reserved for embedded systems, trading algorithms, or scientific instrumentation.',
      },
    ],
  },
  Pressure: {
    title: 'Pressure Conversion Cheat Sheet',
    heroTagline: 'Translate kilopascals, bar, psi, millibars, and inches of mercury without recalculating from scratch.',
    description:
      'Pressure units span mechanical engineering, meteorology, and scuba diving. This page highlights how they line up and when each one appears in the field.',
    intro:
      'Because pressure equals force divided by area, unit systems vary widely. Use the table to compare readings from gauges, weather bulletins, or hydraulic equipment.',
    quickTips: [
      '1 atmosphere (atm) equals 101.325 kilopascals (kPa) and 14.6959 psi—handy numbers for quick mental checks.',
      'When diving, pressure rises by roughly 1 atm every 10 meters (33 feet) of seawater.',
      'Keep an eye on whether a specification uses gauge pressure (relative to ambient) or absolute pressure.',
    ],
    useCases: [
      'Mechanical engineers cross-checking pneumatic system specs that mix psi and bar.',
      'Meteorologists translating hectopascal reports into inches of mercury for public broadcasts.',
      'Scuba instructors teaching students how breathing gas pressure changes with depth.',
    ],
    seo: {
      title: 'Pressure Converter (kPa, bar, psi, mmHg, inHg)',
      description:
        'Compare pressure units with quick conversions, tables, and guidance on when to use kPa, bar, atm, psi, hPa, mmHg, or inHg.',
      keywords: [
        'pressure converter',
        'kpa to psi',
        'atm to kpa',
        'bar pressure chart',
        'pressure unit comparison',
        'SwapUnits pressure guide',
      ],
    },
    faq: [
      {
        question: 'Why do tire gauges use psi in some countries and kPa in others?',
        answer:
          'Psi is common in the US, while Canada, Europe, and many Asia-Pacific countries use kilopascals. Every modern tire sidewall lists both, so you can always cross-check.',
      },
      {
        question: 'How do I compare gauge pressure to absolute pressure?',
        answer:
          'Absolute pressure equals gauge pressure plus atmospheric pressure. Add roughly 101.3 kPa (or 14.7 psi) to convert gauge readings to absolute values at sea level.',
      },
      {
        question: 'What is bar used for?',
        answer:
          'Bar is convenient for industrial hydraulics because it stays close to atmospheric pressure values. Many European pumps, compressors, and diving instruments quote bar alongside psi or kPa.',
      },
      {
        question: 'Are hPa and mbar the same? What about mmHg and Torr?',
        answer:
          'One hectopascal is exactly one millibar (100 Pa); weather maps use either. The torr is exactly 1/760 of a standard atmosphere, while the conventional millimeter of mercury is 133.322387415 Pa, so the two differ by about one part in seven million. Standard sea-level pressure is 1013.25 hPa, 29.92 inHg, or 760 mmHg.',
      },
    ],
  },
  Area: {
    title: 'Area Converter & Surface Reference',
    heroTagline: 'Move from square millimeters to acres without misplacing zeros.',
    description:
      'Area conversions square the linear ratios, making them easy to miscalculate. This guide keeps the relationships visible and practical.',
    intro:
      'Whether you are sizing floor plans, farmland, or map tiles, consistent area units avoid mispriced materials and misrepresented scope. Refer to the table to compare each unit with the base square meter.',
    quickTips: [
      'To convert between square feet and square meters, remember that 1 ft² ≈ 0.092903 m².',
      'Hectares are exactly 10,000 m². Acres are smaller—about 4,046.86 m²—so don’t treat them as interchangeable.',
      'When scaling drawings, square the length scale factor. Doubling a linear dimension multiplies area by four.',
    ],
    useCases: [
      'Real estate professionals reconciling lot sizes advertised in acres with planning documents in square meters.',
      'Fabricators estimating material usage when CAD files mix imperial and metric inputs.',
      'GIS analysts translating satellite data pixels into region area summaries.',
    ],
    seo: {
      title: 'Area Conversion Chart',
      description:
        'Convert square meters, square feet, hectares, acres, and more. Learn the shortcuts that prevent scaling mistakes.',
      keywords: [
        'area converter',
        'square meters to square feet',
        'acre to hectare',
        'surface area conversion',
        'area conversion table',
        'SwapUnits area guide',
      ],
    },
    faq: [
      {
        question: 'Why is area conversion trickier than length?',
        answer:
          'Area magnifies the scaling factor because both width and height change. Doubling length multiplies area by four. Keep track of squared units to avoid underestimating materials.',
      },
      {
        question: 'When is a hectare more useful than an acre?',
        answer:
          'Hectares align with the metric system and are the standard in agriculture outside the US. They make percentage calculations easier for crop planning and reporting.',
      },
      {
        question: 'What is a square kilometer used for?',
        answer:
          'Square kilometers are ideal for mapping territory, city footprints, and large infrastructure projects. One square kilometer equals 100 hectares.',
      },
    ],
  },
  Volume: {
    title: 'Volume Converter & Liquid Reference',
    heroTagline: 'Pour confidently across liters, gallons, cups, spoons, and cubic measures.',
    description:
      'Volume links everyday cooking to industrial batching. This page clarifies how volumetric units relate and provides quick context for metric and customary systems.',
    intro:
      'Use the volume table to keep track of liters, gallons, and cubic measures when designing recipes, chemical batches, or storage containers. Converting consistently keeps yields and costing on target.',
    quickTips: [
      'One liter is 1.05669 US liquid quarts. Double-check whether a recipe lists US or imperial units; UK gallons are about 20% larger.',
      'Milliliters (mL) and cubic centimeters (cm³) are interchangeable—one cube centimeter of water is exactly one milliliter.',
      'For shipping tanks, cubic meters (m³) convert neatly to liters by multiplying by 1,000.',
    ],
    useCases: [
      'Baristas converting syrup recipes from metric test batches to ounce-based cafe menus.',
      'Brewers aligning mash volumes stated in gallons with equipment that measures in liters.',
      'Lab technicians dosing reagents when equipment is calibrated in cubic centimeters.',
    ],
    seo: {
      title: 'Volume Converter (Liters, Gallons, mL)',
      description:
        'Convert liters to gallons, milliliters, cups, and cubic meters. Explore practical volume tips and tables for kitchen, lab, and industrial work.',
      keywords: [
        'volume converter',
        'liters to gallons',
        'ml to cups',
        'cubic meter conversion',
        'liquid measurement chart',
        'SwapUnits volume table',
      ],
    },
    faq: [
      {
        question: 'Are US and UK gallons the same?',
        answer:
          'No. A US gallon is 3.78541 liters, while an imperial gallon is 4.54609 liters. Always confirm which measurement you are working with.',
      },
      {
        question: 'How do I convert teaspoons to milliliters?',
        answer:
          'In the US system, 1 teaspoon equals approximately 4.92892 mL. Many kitchen conversions round to 5 mL for convenience.',
      },
      {
        question: 'What does a cubic meter represent?',
        answer:
          'A cubic meter equals 1,000 liters. Picture a box one meter on each side. It’s a common unit for water utilities, logistics, and construction concrete pours.',
      },
      {
        question: 'How many milliliters are in a cup?',
        answer:
          'A US customary cup is 8 US fluid ounces, 236.588 mL. US nutrition labels round it to 240 mL, and recipes from Australia, Canada, and New Zealand often use a 250 mL metric cup, so check where a recipe comes from.',
      },
    ],
  },
  Energy: {
    title: 'Energy Conversion Guide',
    heroTagline: 'Track joules, calories, BTU, and kWh in the same dashboard.',
    description:
      'Energy units appear in fitness trackers, electrical billing, and industrial heating. This guide keeps the relationships clear so you can reconcile reports in any system.',
    intro:
      'Because energy spans mechanical work and heat, legacy and modern units coexist. Use the table to relate them all back to the joule, then cross-check the most common conversions for your domain.',
    quickTips: [
      '1 kilowatt-hour equals 3.6 million joules (3.6 MJ). Remember this when comparing electricity usage with natural gas or fuel oil.',
      'Food calories printed on labels are actually kilocalories. Multiply the nutrition “Calorie” value by 4.184 to convert to kilojoules.',
      'BTU (British Thermal Unit) is still used in HVAC sizing—12,000 BTU per hour equals one ton of cooling.',
    ],
    useCases: [
      'Sustainability analysts translating utility bills into a unified carbon footprint metric.',
      'Athletes comparing gym equipment readouts (often in calories) with science-based joule targets.',
      'Mechanical engineers balancing heater specs given in BTU with electrical systems designed in kWh.',
    ],
    seo: {
      title: 'Energy Converter (Joules, Calories, BTU, kWh)',
      description:
        'Convert energy between joules, calories, BTU, and kilowatt-hours. Understand when each unit applies and how to compare them.',
      keywords: [
        'energy converter',
        'joules to calories',
        'kwh to joules',
        'btu conversion chart',
        'energy unit comparison',
        'SwapUnits energy guide',
      ],
    },
    faq: [
      {
        question: 'Why do nutrition labels use Calories with a capital C?',
        answer:
          'A nutrition “Calorie” is a kilocalorie—the energy needed to raise 1 kilogram of water by 1 °C. Scientists often write kcal, while consumer packaging simplifies it to Calorie.',
      },
      {
        question: 'How many BTU are in a kilowatt-hour?',
        answer:
          'One kilowatt-hour equals roughly 3,412 BTU. HVAC designers use this conversion when comparing electric and gas heating efficiency.',
      },
      {
        question: 'Is a joule the same as a newton-meter?',
        answer:
          'Yes. One joule equals the work done by one newton of force acting through one meter. It is the SI unit for energy.',
      },
    ],
  },
  Speed: {
    title: 'Speed Conversion Summary',
    heroTagline: 'Shift between km/h, mph, m/s, and knots without leaving the dashboard.',
    description:
      'Speed conversions help compare dashboards, vehicle specs, and weather data. This guide explains the differences and keeps the math in one place.',
    intro:
      'Different industries prefer different speed units: automotive dashboards show miles or kilometers per hour, pilots rely on knots, and physics models use meters per second. Use the reference below to keep them aligned.',
    quickTips: [
      'Multiply meters per second by 3.6 to get kilometers per hour. Multiply by 2.23694 for miles per hour.',
      'Knots measure nautical miles per hour. 1 knot equals 1.15078 mph or 1.852 km/h.',
      'Running pace charts invert speed; a 4:00 min/km pace equals 15 km/h. Converting speed first makes pace math easier.',
    ],
    useCases: [
      'Fleet managers reconciling telematics data reported in km/h with fuel stats captured in mph.',
      'Pilots and mariners translating weather advisories into the unit used by onboard instruments.',
      'Athletes comparing treadmill workouts (often mph) with outdoor GPS runs (frequently km/h).',
    ],
    seo: {
      title: 'Speed Converter (mph, km/h, m/s, knots)',
      description:
        'Convert speeds between miles per hour, kilometers per hour, meters per second, and knots with ready-made references.',
      keywords: [
        'speed converter',
        'mph to km/h',
        'knots to mph',
        'meters per second conversion',
        'pace vs speed chart',
        'SwapUnits speed guide',
      ],
    },
    faq: [
      {
        question: 'Why do pilots use knots?',
        answer:
          'Knots are based on nautical miles, which tie directly to latitude and longitude. Using knots keeps navigation calculations consistent worldwide.',
      },
      {
        question: 'How do I convert pace to speed?',
        answer:
          'First convert pace (minutes per distance) into total seconds, divide distance by time to get speed, then convert to your preferred unit (km/h or mph).',
      },
      {
        question: 'What is meters per second commonly used for?',
        answer:
          'Meters per second is the SI unit for speed and appears in physics problems, wind tunnel tests, and scientific instrumentation.',
      },
    ],
  },
  Power: {
    title: 'Power Converter & Reference',
    heroTagline: 'Compare milliwatts, watts, kilowatts, horsepower, and BTU per hour side by side.',
    description:
      'Power is the rate at which energy is used or delivered. This page lines up the electrical, mechanical, and heating units found on engine, motor, and HVAC spec sheets.',
    intro:
      'Engines are rated in horsepower or PS, electric motors and chargers in kilowatts, heating and cooling equipment in BTU per hour, and lasers and small electronics in milliwatts. Every unit below converts through the watt, one joule per second.',
    quickTips: [
      '1 kW is about 1.341 mechanical horsepower (hp), and 1 hp is 745.7 W.',
      'Metric horsepower (PS, also written CV or pk) is 735.5 W, about 1.4% less than mechanical hp, so 100 PS is about 98.6 hp.',
      'Multiply BTU/h by 0.29307 to get watts: a 12,000 BTU/h air conditioner moves heat at about 3.52 kW.',
    ],
    useCases: [
      'Car buyers comparing engine output listed in hp, PS, and kW across markets.',
      'Homeowners comparing heat pumps and air conditioners rated in BTU/h with heaters rated in kW.',
      'Engineers translating generator, solar inverter, and grid figures between W, kW, MW, and GW.',
      'Electronics hobbyists comparing laser, LED, and radio output given in milliwatts (1 W = 1,000 mW).',
    ],
    seo: {
      title: 'Power Converter (W, kW, hp, PS, BTU/h)',
      description:
        'Convert power between milliwatts, watts, kilowatts, megawatts, horsepower, metric horsepower (PS), and BTU per hour, with exact factors and quick reference tables.',
      keywords: [
        'power converter',
        'kw to hp',
        'hp to kw',
        'ps to kw',
        'btu/h to watts',
        'watts to horsepower',
      ],
    },
    faq: [
      {
        question: 'What is the difference between hp and PS?',
        answer:
          'Mechanical horsepower (hp) is 550 foot-pounds-force per second, about 745.70 W. Metric horsepower (PS in German, CV in French, Italian, and Spanish) is 75 kilogram-force meters per second, exactly 735.49875 W. 1 PS is about 0.986 hp.',
      },
      {
        question: 'How many watts are in one horsepower?',
        answer:
          'One mechanical horsepower is 745.7 watts (0.7457 kW). Electric motor ratings sometimes use the electrical horsepower of exactly 746 W instead; SwapUnits uses the mechanical definition.',
      },
      {
        question: 'Is power the same as energy?',
        answer:
          'No. Power is the rate of energy use. A kilowatt (kW) is power, and a kilowatt-hour (kWh) is the energy one kilowatt delivers in one hour: a 2 kW heater running for 3 hours uses 6 kWh. Energy units are in the Energy category.',
      },
    ],
  },
  Force: {
    title: 'Force Converter & Reference',
    heroTagline: 'Translate newtons, kilonewtons, pounds-force, and kilograms-force in one place.',
    description:
      'Force is mass times acceleration. This page lines up the SI newton with the gravity-based units still used for loads, thrust, and lifting gear.',
    intro:
      'Structural loads are given in kN or kips, lifting gear and older specifications in kilograms-force, and US thrust and tension figures in pounds-force. All units below convert through the newton (1 kg·m/s²).',
    quickTips: [
      '1 kilogram-force (kgf) is exactly 9.80665 N, the weight of 1 kg under standard gravity.',
      '1 pound-force (lbf) is 4.44822 N, so 1 kN is about 224.81 lbf.',
      'A kip is 1,000 lbf (4.44822 kN), a common unit in US structural engineering.',
    ],
    useCases: [
      'Structural engineers converting design loads between kN and kips.',
      'Climbers and riggers comparing kN strength ratings with kgf or lbf.',
      'Students checking physics problems that mix dynes, newtons, and pounds-force.',
    ],
    seo: {
      title: 'Force Converter (N, kN, lbf, kgf, kip)',
      description:
        'Convert force between newtons, kilonewtons, pounds-force, kilograms-force, kips, and dynes, with exact definitions and quick reference tables.',
      keywords: [
        'force converter',
        'newtons to pounds',
        'kn to lbf',
        'kgf to n',
        'kip to kn',
        'force unit conversion',
      ],
    },
    faq: [
      {
        question: 'Is a kilogram a unit of force?',
        answer:
          'No, the kilogram measures mass. The kilogram-force (kgf) is the force gravity exerts on 1 kg at standard gravity (9.80665 m/s²), so 1 kgf = 9.80665 N. Bathroom scales show kilograms because they assume standard gravity.',
      },
      {
        question: 'What does a 22 kN rating on a carabiner mean?',
        answer:
          'It is the breaking strength measured in a lab: 22 kN is about 2,243 kgf or 4,946 lbf. It is not the load the gear should hold in normal use.',
      },
      {
        question: 'What is a dyne?',
        answer:
          'The dyne is the CGS unit of force: 1 dyn = 1 g·cm/s² = 0.00001 N. It still appears in surface tension figures given in dyn/cm.',
      },
    ],
  },
  Torque: {
    title: 'Torque Converter & Reference',
    heroTagline: 'Switch between newton meters, pound-feet, and kilogram-force meters for any spec sheet.',
    description:
      'Torque is a turning force: a force applied at a distance from a pivot. This page lines up the metric and imperial torque units used for engines, bolts, and motors.',
    intro:
      'Car brochures quote torque in N·m or lb-ft, older Japanese and Korean specifications use kgf·m, and small motors and servos use N·cm, kgf·cm, or oz-in. All units below convert through the newton meter (N·m).',
    quickTips: [
      '1 lbf·ft (pound-foot) is 1.35582 N·m, and 1 N·m is 0.737562 lbf·ft.',
      'Inch-pounds are 12 times smaller than foot-pounds: 120 lbf·in = 10 lbf·ft.',
      'Multiply kgf·m by 9.80665 for N·m, so 25 kgf·m is about 245 N·m.',
    ],
    useCases: [
      'Mechanics setting a torque wrench to a spec printed in the other unit system.',
      'Car and EV buyers comparing engine and motor torque across US, European, and Asian brochures.',
      'Robotics hobbyists matching servo ratings in kgf·cm or oz-in with N·m calculations.',
    ],
    seo: {
      title: 'Torque Converter (N·m, lb-ft, kgf·m, in-lb)',
      description:
        'Convert torque between newton meters, pound-feet, pound-inches, kilogram-force meters, and ounce-inches, with exact factors and torque wrench tips.',
      keywords: [
        'torque converter',
        'nm to lb ft',
        'ft lbs to nm',
        'in lbs to nm',
        'kgf m to nm',
        'torque conversion chart',
      ],
    },
    faq: [
      {
        question: 'Is lb-ft the same as ft-lb?',
        answer:
          'For torque, yes: both mean one pound-force acting one foot from the pivot, 1.35582 N·m. Engineers often write lbf·ft for torque and ft·lbf for work or energy, but the number is the same.',
      },
      {
        question: 'Why is torque not measured in joules?',
        answer:
          'Torque and energy share the dimension newton times meter, but torque is a turning effect, not work done. The SI Brochure gives the newton meter as the unit of torque and notes that the joule is not used for it.',
      },
      {
        question: 'What is kgf·m?',
        answer:
          'A kilogram-force meter is the torque of one kilogram-force (9.80665 N) acting one meter from the pivot, so 1 kgf·m = 9.80665 N·m. It appears in older Japanese and Korean car specifications, often written "kgm".',
      },
    ],
  },
  Density: {
    title: 'Density Converter & Reference',
    heroTagline: 'Compare kg/m³, g/cm³, and lb/ft³ for liquids, metals, and building materials.',
    description:
      'Density is mass per unit of volume. This page relates the SI, laboratory, and US customary units found on material data sheets.',
    intro:
      'Laboratory data usually uses g/cm³ or g/mL, engineering tables use kg/m³, and US references use lb/ft³ or lb/gal. All units below convert through kilograms per cubic meter (kg/m³).',
    quickTips: [
      '1 g/cm³ = 1 g/mL = 1 kg/L = 1,000 kg/m³: the same density written four ways.',
      'Water is about 1,000 kg/m³ (62.4 lb/ft³, 8.34 lb/gal) near 4 °C. Density changes with temperature, so data sheets state one.',
      '1 kg/m³ equals 1 g/L, the form often used for gases: air at sea level is about 1.2 kg/m³.',
    ],
    useCases: [
      'Engineers checking material weights from data sheets in kg/m³ against US tables in lb/ft³.',
      'Lab staff converting g/mL readings into the units a process specification asks for.',
      'Fuel and chemical handlers estimating tank weights from densities in lb/gal.',
    ],
    seo: {
      title: 'Density Converter (kg/m³, g/cm³, lb/ft³)',
      description:
        'Convert density between kg/m³, g/cm³, g/mL, kg/L, g/L, lb/ft³, lb/in³, and lb/gal, with exact factors and reference tables.',
      keywords: [
        'density converter',
        'g/cm3 to kg/m3',
        'kg/m3 to lb/ft3',
        'lb/ft3 to kg/m3',
        'g/ml to lb/gal',
        'density unit conversion',
      ],
    },
    faq: [
      {
        question: 'Are g/cm³ and g/mL the same?',
        answer:
          'Yes. A milliliter is exactly one cubic centimeter, so 1 g/cm³ = 1 g/mL. Both also equal 1 kg/L and 1,000 kg/m³.',
      },
      {
        question: 'What is the density of water?',
        answer:
          'Pure water is about 1,000 kg/m³ (1 g/cm³) near 4 °C and about 997 kg/m³ at 25 °C. In US units that is roughly 62.4 lb/ft³ or 8.34 lb/gal.',
      },
      {
        question: 'Which gallon does lb/gal use?',
        answer:
          'The US gallon of 3.785411784 liters, the same gallon as in the Volume category. 1 lb/gal is about 119.83 kg/m³.',
      },
    ],
  },
  'Fuel Economy': {
    title: 'Fuel Economy & Efficiency Reference',
    heroTagline: 'Compare MPG, L/100 km, and EV efficiency without breaking formulas.',
    description:
      'Fuel economy units flip between “distance per unit of fuel” and “fuel per unit of distance.” This guide clarifies the difference and shows you how to move between them.',
    intro:
      'Use the tables to compare combustion vehicle ratings with electric vehicle efficiency metrics. Pay attention to whether a unit rewards higher or lower numbers and convert accordingly.',
    quickTips: [
      'Higher is better for km/L or MPG. Lower is better for L/100 km or kWh/100 km. The conversion tables highlight which direction indicates efficiency gains.',
      'To convert MPG (US) to L/100 km, divide 235.214 by the MPG value.',
      'EV drivers often compare mi/kWh; multiply by 0.621371 to switch between kilometers and miles in efficiency stats.',
    ],
    useCases: [
      'Automotive analysts comparing fleet efficiency targets in markets that report MPG, km/L, or L/100 km.',
      'EV owners reviewing utility statements in kWh while trip planners show energy use in mi/kWh.',
      'Corporate sustainability teams compiling cross-brand fuel data into one global report.',
    ],
    seo: {
      title: 'Fuel Economy Converter (MPG ⇄ L/100 km ⇄ km/L)',
      description:
        'Understand combustion and EV efficiency with side-by-side conversions between MPG, L/100 km, km/L, and kWh/100 km.',
      keywords: [
        'fuel economy converter',
        'mpg to l/100km',
        'km per liter conversion',
        'ev efficiency chart',
        'fuel consumption calculator',
        'SwapUnits fuel economy guide',
      ],
    },
    faq: [
      {
        question: 'Why are some fuel economy numbers better when they are lower?',
        answer:
          'Units like L/100 km or kWh/100 km measure consumption per distance, so lower values mean less energy used. Units like MPG or km/L measure distance per fuel, so higher values are better.',
      },
      {
        question: 'How do I compare US MPG with UK MPG?',
        answer:
          'UK (imperial) gallons are larger. To convert US MPG to UK MPG, multiply by 1.20095. The reverse conversion divides by the same factor.',
      },
      {
        question: 'What should EV drivers monitor besides mi/kWh?',
        answer:
          'Include charging efficiency and ambient temperature. Cold weather and high-speed driving reduce mi/kWh even if the rated consumption stays constant.',
      },
      {
        question: 'What counts as a good kWh/100km or mi/kWh figure for an EV?',
        answer:
          'Roughly: efficient sedans and small crossovers run 14-18 kWh/100km (about 3.7-4.6 mi/kWh), midsize SUVs 18-24 kWh/100km (2.7-3.7 mi/kWh), and larger trucks or SUVs often exceed 24 kWh/100km (under 2.7 mi/kWh). Lower kWh/100km and higher mi/kWh both mean better efficiency.',
      },
      {
        question: 'Why does my real-world EV efficiency differ from the rated figure?',
        answer:
          'Cold weather, highway speeds, HVAC use, and battery degradation all increase real-world consumption above the rated (typically mild-weather, moderate-speed) test figure. A 20-30% gap in cold conditions is common.',
      },
      {
        question: 'How do I estimate driving range from an efficiency figure?',
        answer:
          'Divide usable battery capacity (kWh) by consumption per 100 km or 100 mi, then multiply by 100. For example, a 60 kWh battery at 18 kWh/100km gives roughly 333 km of range.',
      },
      {
        question: "Why doesn't a gas-to-EV conversion here match the MPGe on an EPA label?",
        answer:
          "EPA's consumer MPGe label uses a fixed energy-equivalence constant (33,705 Wh per gallon of gasoline) derived from five-cycle dynamometer testing. A separate, unrelated figure — the Petroleum Equivalency Factor, used only for manufacturer fuel-economy compliance credit — is being phased down from 82,049 Wh/gallon toward 28,996 Wh/gallon by model year 2030. The two constants serve different purposes and are often confused.",
      },
    ],
  },
  'Data Storage': {
    title: 'Data Storage Conversion Library',
    heroTagline: 'Scale bytes, kilobytes, megabytes, and terabytes accurately—decimal or binary.',
    description:
      'Storage vendors and operating systems toggle between decimal (powers of 10) and binary (powers of 2) units. This reference clarifies both systems so capacity reports stop disagreeing.',
    intro:
      'Hard drives, SSDs, memory modules, and file systems each use different conventions. The table highlights the decimal units (kB, MB, GB) alongside the binary versions (KiB, MiB, GiB) so you know how much space you really have.',
    quickTips: [
      'Manufacturers advertise decimal gigabytes (1 GB = 1,000,000,000 bytes). Operating systems often report binary gibibytes (1 GiB = 1,073,741,824 bytes).',
      'When sizing RAM, stick to binary units (MiB, GiB) to match how CPUs address memory.',
      'Divide by 1024 (not 1000) when moving between binary-prefixed units.',
    ],
    useCases: [
      'IT teams reconciling advertised storage capacity with OS-level disk usage.',
      'Developers sizing caches, logs, and uploads in consistent units across services.',
      'Consumers comparing cloud storage plans that mix terabytes and gibibytes.',
    ],
    seo: {
      title: 'Data Storage Converter (KB, MB, GB, TB, GiB)',
      description:
        'Convert digital storage sizes with confidence. Understand the difference between decimal and binary units and use the right factor every time.',
      keywords: [
        'data storage converter',
        'bytes to gigabytes',
        'kb vs kib',
        'storage capacity chart',
        'binary vs decimal storage',
        'SwapUnits data table',
      ],
    },
    faq: [
      {
        question: 'Why does my computer show less space than advertised?',
        answer:
          'Manufacturers use decimal units, so a 1 TB drive equals 1,000,000,000,000 bytes. Operating systems often divide by 1,073,741,824 to report gibibytes (GiB), which yields a smaller number.',
      },
      {
        question: 'What is the difference between MB and MiB?',
        answer:
          'MB (megabyte) equals 1,000,000 bytes. MiB (mebibyte) equals 1,048,576 bytes. Software developers prefer MiB to avoid ambiguity in memory size calculations.',
      },
      {
        question: 'How many gigabytes are in a terabyte?',
        answer:
          'In decimal terms, 1 TB equals 1,000 GB. In binary terms, 1 TiB equals 1,024 GiB. Check which prefix your tool displays before converting.',
      },
    ],
  },
  'Data Transfer Rate': {
    title: 'Data Transfer Rate Converter',
    heroTagline: 'Benchmark bandwidth from bits per second to gigabytes per second.',
    description:
      'Networks, storage buses, and codecs each choose their own data rate units. This guide lines them up and shows you how to compare throughput fairly.',
    intro:
      'Bits per second dominate networking, while bytes per second are popular in storage and OS utilities. Keep both in sight to avoid overestimating download times or undersizing links.',
    quickTips: [
      'Divide Mbps by 8 to estimate MB/s. Multiply MB/s by 8 to go back to bits per second.',
      'Advertised broadband speeds are in megabits. File transfer utilities usually display megabytes per second.',
      'Latency (ms) and throughput (Mbps) are independent; high bandwidth does not guarantee quick response time.',
    ],
    useCases: [
      'Network engineers comparing WAN contracts stated in Mbps with application requirements written in MB/s.',
      'Content teams estimating upload times for large media files.',
      'IT departments validating that backup windows fit within available bandwidth.',
    ],
    seo: {
      title: 'Data Transfer Rate Converter (bps, Mbps, MB/s, Gbps)',
      description:
        'Convert data rates between bits and bytes per second, from Kbps through Gbps. Understand how advertised bandwidth compares to real-world throughput.',
      keywords: [
        'data transfer rate converter',
        'mbps to mb/s',
        'bandwidth calculator',
        'network speed conversion',
        'bps to kbps to gbps',
        'SwapUnits bandwidth guide',
      ],
    },
    faq: [
      {
        question: 'Why are download speeds slower than my ISP plan?',
        answer:
          'Plans advertise megabits per second. Downloads often display megabytes per second. Divide the plan speed by 8 to estimate top download speeds before protocol overhead.',
      },
      {
        question: 'What is the practical difference between Mbps and MB/s?',
        answer:
          'Megabits per second (Mbps) count bits. Megabytes per second (MB/s) count bytes. Since one byte equals eight bits, MB/s is smaller numerically but measures actual file size movement.',
      },
      {
        question: 'When should I monitor Gbps instead of Mbps?',
        answer:
          'Use Gbps for datacenter trunks, high-performance storage, or backbone links. Mbps remains the norm for office LANs and consumer connections.',
      },
    ],
  },
  'SI Prefixes': {
    title: 'SI Unit Prefix Reference',
    heroTagline: 'Scale any SI quantity with exact powers of ten.',
    description:
      'The SI prefix table shows how to move by factors of 10 from yocto all the way up to yotta. Use it to keep datasheets, lab notes, and hardware specs accurate.',
    intro:
      'When you convert “micro” to “mega” you are really multiplying by 10¹². The quick tables below, adapted from NIST Special Publication 330, keep those jumps straight so you can sanity-check sensor readouts or compute tolerances without guessing.',
    quickTips: [
      'Every prefix changes the magnitude by 10³ or a subdivision thereof. For example, milli → micro is a shift of 10³ because −3 − (−6) = 3.',
      'Use the same exponent math regardless of the underlying unit. Prefix conversions work for meters, grams, bytes, or volts.',
      'µ (micro) may appear as the Latin letter “u” in some CAD tools or firmware, but the exponent stays the same (10⁻⁶).',
    ],
    useCases: [
      'Hardware teams scaling component values from datasheet notation (nF, µH, kΩ).',
      'Scientists comparing measurements logged in different prefixes during experiments.',
      'Educators demonstrating how SI prefixes apply consistently across mass, length, digital storage, and more.',
    ],
    seo: {
      title: 'SI Prefix Converter & Table (NIST SP 330)',
      description:
        'Convert between SI prefixes such as micro, milli, kilo, and giga using exact powers of ten. Includes a quick reference table sourced from NIST SP 330.',
      keywords: [
        'si prefix converter',
        'metric prefixes',
        'micro to milli',
        'kilo to mega',
        'nist sp 330',
        'decimal multiples',
      ],
    },
    faq: [
      {
        question: 'Do SI prefixes change the underlying unit?',
        answer:
          'No. Prefixes only scale the magnitude. “Milliwatt” still measures power in watts; it is simply 10⁻³ watts.',
      },
      {
        question: 'How do I convert between two prefixes?',
        answer:
          'Subtract the exponents. For example, converting from milli (10⁻³) to nano (10⁻⁹) means a shift of −3 − (−9) = 6 in the exponent, so you multiply by 10⁶, one million.',
      },
      {
        question: 'Where do these values come from?',
        answer:
          'The values are standardized by the International Bureau of Weights and Measures (BIPM) and published in the NIST Guide for the Use of the International System of Units (SP 330).',
      },
    ],
  },
  Bitcoin: {
    title: 'Bitcoin & Satoshi Conversion Guide',
    heroTagline: 'Keep BTC, satoshis, and fiat comparisons aligned.',
    description:
      'Bitcoin denominations range from whole coins for treasury discussions down to satoshis for micropayments. This reference keeps the math straight and showcases everyday use cases.',
    intro:
      'One bitcoin contains 100,000,000 satoshis, and Lightning Network invoices frequently rely on those smaller units. Use the tables below to understand BTC subdivisions and compare them with traditional currency values.',
    quickTips: [
      '1 BTC = 100,000,000 sat (satoshis). To convert BTC to sat, multiply by 1e8.',
      'MilliBTC (mBTC) equals 0.001 BTC. MicroBTC (µBTC) equals 0.000001 BTC. They are handy for wallet UI display.',
      'When quoting prices, decide upfront whether to use BTC, sat, or fiat currency to avoid confusion in a negotiation.',
    ],
    useCases: [
      'Crypto treasurers reconciling balances denominated in BTC with Lightning invoices sent in satoshis.',
      'Developers pricing API calls in sat to support microtransactions.',
      'Analysts translating on-chain volume into fiat currency for reporting.',
    ],
    seo: {
      title: 'Bitcoin Unit Converter (BTC ⇄ sat)',
      description:
        'Convert between bitcoin, satoshis, and sub-units like mBTC. Learn practical tips for pricing, reporting, and Lightning Network payments.',
      keywords: [
        'bitcoin converter',
        'btc to sat',
        'satoshi conversion',
        'mbtc to btc',
        'bitcoin unit chart',
        'SwapUnits bitcoin guide',
      ],
    },
    faq: [
      {
        question: 'How many satoshis make up one bitcoin?',
        answer:
          'One bitcoin equals exactly 100,000,000 satoshis. The satoshi is the smallest unit currently transactable on the Bitcoin network.',
      },
      {
        question: 'What are common subdivisions of bitcoin?',
        answer:
          'mBTC represents one-thousandth of a bitcoin (0.001 BTC). µBTC or “bits” represent one-millionth (0.000001 BTC). Lightning invoices often use satoshis directly.',
      },
      {
        question: 'Why do some wallets show BTC while others show sat?',
        answer:
          'Showing BTC keeps balances compact for large holdings. Displaying satoshis is friendlier for small payments. Many wallets let you toggle the preferred display unit.',
      },
    ],
  },
  Currency: {
    title: 'Currency Converter & FX Reference',
    heroTagline: 'Daily ECB reference rates via Frankfurter (EUR base).',
    description:
      'Swap between major currencies using the European Central Bank reference rates exposed by the open-source Frankfurter API. Rates update once per business day (around 16:00 CET) and conversions are routed through EUR for consistency.',
    intro:
      'Use this converter for quick cross-currency checks without worrying about API keys. The app requests the latest available ECB rates and shows when they were published so you know which day the pricing reflects.',
    quickTips: [
      'ECB reference rates update once per working day. If you check outside market hours or on weekends, the latest business day is used.',
      'Cross conversions (e.g., USD → AUD) go through the EUR base to keep rates consistent across all pairs.',
      'Always confirm the rate date when quoting prices or budgeting trips—settlement can differ from the displayed reference.',
    ],
    useCases: [
      'Travelers budgeting expenses between EUR, USD, GBP, AUD, and other majors.',
      'Finance teams reconciling invoices that mix EUR pricing with USD payouts.',
      'Engineers needing a simple FX reference without running a trading terminal.',
    ],
    seo: {
      title: 'FX Converter (ECB/Frankfurter)',
      description:
        'Convert between USD, EUR, GBP, AUD, CAD, and more using daily ECB reference rates via the open Frankfurter API. No keys required.',
      keywords: [
        'currency converter',
        'EUR to USD rate',
        'USD to AUD converter',
        'ECB reference rates',
        'Frankfurter API FX',
      ],
    },
    faq: [
      {
        question: 'How often do the rates update?',
        answer:
          'Frankfurter mirrors the ECB feed, which updates once per working day (typically ~16:00 CET). The app fetches fresh data once per day and shows the published date.',
      },
      {
        question: 'Which base currency is used?',
        answer:
          'Rates are published with EUR as the base. Cross conversions (e.g., USD → AUD) are computed through EUR to keep every pair internally consistent.',
      },
      {
        question: 'Can I self-host the FX API?',
        answer:
          'Yes. Frankfurter provides a Docker image. Point the app’s FX base URL to your self-hosted instance if you need full control or offline capability.',
      },
    ],
  },
  Angle: {
    title: 'Angle Converter & Reference',
    heroTagline: 'Convert degrees, radians, gradians, arcminutes and mils for maths, maps and machining.',
    description:
      'An angle measures rotation between two directions. This page relates the degree, the radian (the SI unit) and the other angle units used in surveying, astronomy and optics.',
    intro:
      'Calculators and code work in radians, drawings and maps in degrees, minutes and seconds, surveyors in gradians and military optics in mils. All units below convert through the radian (rad); a full turn is 2π rad = 360° = 400 gon = 6,400 mils.',
    quickTips: [
      '1 rad = 180/π ≈ 57.2958°, and 1° ≈ 0.0174533 rad.',
      '1° = 60 arcminutes = 3,600 arcseconds, so 0.5° is 30 arcminutes.',
      'A NATO mil is 1/6,400 of a turn (0.05625°); one mil spans about 1 m at 1,000 m.',
    ],
    useCases: [
      'Programmers converting degrees to radians for trigonometric functions.',
      'Surveyors and engineers working with gradians or degrees, minutes and seconds.',
      'Shooters and spotters reading scopes marked in milliradians or mils.',
    ],
    seo: {
      title: 'Angle Converter (Degrees, Radians, Gradians, Mils)',
      description:
        'Convert angles between degrees, radians, gradians, arcminutes, arcseconds, turns and mils, with exact factors.',
      keywords: ['angle converter', 'degrees to radians', 'radians to degrees', 'gradians to degrees', 'arcseconds to degrees', 'mil to degrees'],
    },
    faq: [
      {
        question: 'Why do calculators use radians?',
        answer:
          'A radian is the angle whose arc is as long as the radius, which keeps calculus simple: the derivative of sin x is cos x only when x is in radians. Most programming languages expect radians in their trigonometric functions.',
      },
      {
        question: 'What is the difference between a mil and a milliradian?',
        answer:
          'A milliradian is exactly 0.001 rad, about 6,283 per turn. The NATO mil rounds that to 6,400 per turn, so 1 mil = 2π/6,400 rad ≈ 0.98175 mrad. Rifle scopes marked MIL or MRAD use milliradians.',
      },
    ],
  },
  Acceleration: {
    title: 'Acceleration Converter & Reference',
    heroTagline: 'Convert m/s², g, ft/s² and the per-second speed gains used for cars.',
    description:
      'Acceleration is the rate at which speed changes. This page relates the SI unit, standard gravity and the US customary and vehicle units.',
    intro:
      'Physics and engineering use meters per second squared (m/s²), crash tests and aircraft quote g, US references use ft/s², and car performance is easiest in km/h or mph gained per second. All units below convert through m/s²; standard gravity g₀ is exactly 9.80665 m/s².',
    quickTips: [
      '1 g₀ = 9.80665 m/s² ≈ 32.174 ft/s², a fixed value rather than the local gravity.',
      '0 to 100 km/h in 5 s averages 20 km/h/s, about 5.56 m/s² or 0.57 g₀.',
      '1 cm/s² (the gal of geophysics) = 0.01 m/s².',
    ],
    useCases: [
      'Car enthusiasts turning 0–100 km/h or 0–60 mph times into g.',
      'Engineers converting vibration and shock specifications between m/s² and g.',
      'Students checking physics answers in SI and US units.',
    ],
    seo: {
      title: 'Acceleration Converter (m/s², g, ft/s², km/h/s)',
      description:
        'Convert acceleration between m/s², standard gravity (g), ft/s², cm/s² and km/h or mph per second, with exact factors.',
      keywords: ['acceleration converter', 'g to m/s2', 'm/s2 to g', 'ft/s2 to m/s2', 'g force converter', '0-60 acceleration'],
    },
    faq: [
      {
        question: 'Is g₀ the same as the gravity where I am?',
        answer:
          'No. Standard gravity is a fixed value, 9.80665 m/s², adopted in 1901 to define units such as the kilogram-force. Actual gravity varies from about 9.78 m/s² at the equator to about 9.83 m/s² at the poles.',
      },
      {
        question: 'How do I turn a 0–60 mph time into g?',
        answer:
          'Divide 60 mph by the time to get mph per second, then convert: 60 mph in 4 s is 15 mph/s, which is 6.7056 m/s² or about 0.68 g₀.',
      },
    ],
  },
  'Angular Velocity': {
    title: 'Angular Velocity Converter & Reference',
    heroTagline: 'Convert rpm, rad/s, degrees per second and revolutions per second.',
    description:
      'Angular velocity is how fast something turns. This page relates revolutions per minute to the radian per second, the SI unit, and to degrees per second.',
    intro:
      'Motors, engines and drives are rated in rpm, physics and control software use rad/s, and gyroscopes and motion sensors report degrees per second. All units below convert through the radian per second (rad/s); one revolution is 2π rad.',
    quickTips: [
      '1 rpm = 2π/60 ≈ 0.10472 rad/s, and 1 rad/s ≈ 9.5493 rpm.',
      '1 rpm = 6 °/s, so a 33⅓ rpm record turns 200° every second.',
      '1 rev/s = 60 rpm.',
    ],
    useCases: [
      'Engineers converting motor rpm to rad/s for torque and power formulas (P = T × ω).',
      'Drone and robotics builders reading gyroscope rates in degrees per second.',
      'Students moving between rpm and rad/s in rotational dynamics.',
    ],
    seo: {
      title: 'Angular Velocity Converter (rpm, rad/s, °/s)',
      description:
        'Convert angular velocity between rpm, radians per second, degrees per second and revolutions per second, with exact factors.',
      keywords: ['rpm to rad/s', 'rad/s to rpm', 'angular velocity converter', 'degrees per second to rpm', 'rpm converter', 'rotational speed converter'],
    },
    faq: [
      {
        question: 'How do I get power from torque and rpm?',
        answer:
          'Power is torque times angular velocity in rad/s: P (W) = T (N·m) × rpm × 2π/60. 200 N·m at 3,000 rpm is 200 × 314.16 rad/s ≈ 62.8 kW.',
      },
      {
        question: 'Is rpm the same as hertz?',
        answer:
          'As a rate of turning, 60 rpm is one revolution per second, which is 1 Hz as a frequency. In rad/s the same rotation is 2π rad/s, so hertz and rad/s are not interchangeable; the Frequency category converts rpm to Hz.',
      },
    ],
  },
  Frequency: {
    title: 'Frequency Converter & Reference',
    heroTagline: 'Convert hertz, kilohertz, megahertz, gigahertz and rpm.',
    description:
      'Frequency is the number of cycles per second. This page relates the hertz, its decimal multiples and revolutions per minute.',
    intro:
      'Audio is quoted in Hz and kHz, radio in kHz and MHz, processors and Wi-Fi in GHz, and rotating machines in rpm. All units below convert through the hertz (Hz), one cycle per second.',
    quickTips: [
      '1 kHz = 1,000 Hz, 1 MHz = 1,000 kHz, 1 GHz = 1,000 MHz.',
      'Divide rpm by 60 for Hz: 3,000 rpm is 50 Hz.',
      'FM radio broadcasts at about 88–108 MHz; Wi-Fi uses bands near 2.4 GHz and 5 GHz.',
    ],
    useCases: [
      'Musicians and audio engineers converting between Hz and kHz.',
      'Radio hobbyists reading frequencies in kHz, MHz or GHz.',
      'Technicians matching motor rpm to mains frequency (50 or 60 Hz).',
    ],
    seo: {
      title: 'Frequency Converter (Hz, kHz, MHz, GHz, rpm)',
      description:
        'Convert frequency between hertz, kilohertz, megahertz, gigahertz, terahertz and rpm, with exact factors.',
      keywords: ['frequency converter', 'hz to rpm', 'rpm to hz', 'mhz to khz', 'ghz to mhz', 'hertz converter'],
    },
    faq: [
      {
        question: 'How do I convert rpm to Hz?',
        answer:
          'Divide by 60: one revolution per minute is 1/60 of a cycle per second. 1,500 rpm is 25 Hz, and 50 Hz is 3,000 rpm.',
      },
      {
        question: 'What is the difference between frequency and angular velocity?',
        answer:
          'Frequency counts cycles per second (Hz). Angular velocity measures the angle turned per second (rad/s); one cycle is 2π rad, so 1 Hz corresponds to 2π rad/s.',
      },
    ],
  },
  'Flow Rate': {
    title: 'Flow Rate Converter & Reference',
    heroTagline: 'Convert L/min, m³/h, gallons per minute, CFM and barrels per day.',
    description:
      'Volumetric flow rate is the volume of fluid that passes per unit of time. This page relates the metric, US and imperial flow units used for pumps, fans, pipes and oil.',
    intro:
      'Pumps and taps are rated in L/min or gallons per minute, ventilation in m³/h or CFM, rivers in m³/s or cubic feet per second, and oil output in barrels per day. All units below convert through the cubic meter per second (m³/s). Gallons are US gallons unless marked imperial.',
    quickTips: [
      '1 US gal/min = 3.785411784 L/min; 1 imperial gal/min = 4.54609 L/min.',
      '1 CFM (ft³/min) = 28.316846592 L/min ≈ 1.699 m³/h.',
      '1 m³/h ≈ 16.667 L/min, and a barrel of oil is 42 US gallons (158.987 L).',
    ],
    useCases: [
      'Plumbers and irrigation installers sizing pumps in L/min or GPM.',
      'HVAC technicians converting fan ratings between CFM and m³/h.',
      'Engineers and analysts working with river flow or oil production rates.',
    ],
    seo: {
      title: 'Flow Rate Converter (L/min, m³/h, GPM, CFM)',
      description:
        'Convert volumetric flow between liters per minute, cubic meters per hour, US and imperial gallons per minute, CFM and barrels per day, with exact factors.',
      keywords: ['flow rate converter', 'lpm to gpm', 'gpm to lpm', 'cfm to m3/h', 'm3/h to cfm', 'gallons per minute converter'],
    },
    faq: [
      {
        question: 'Is GPM US or imperial?',
        answer:
          'In the US, GPM means US gallons per minute (3.785 L/min). Older UK and some Commonwealth equipment uses imperial gallons (4.546 L/min), about 20% larger. This converter lists both; gallons are US unless marked imperial.',
      },
      {
        question: 'What is CFM?',
        answer:
          'Cubic feet per minute, the usual US unit for air flow from fans, blowers and HVAC systems. 100 CFM is about 169.9 m³/h or 47.2 L/s.',
      },
    ],
  },
  'Mass Flow Rate': {
    title: 'Mass Flow Rate Converter & Reference',
    heroTagline: 'Convert kg/h, kg/s, lb/h, tonnes per hour and grams per second.',
    description:
      'Mass flow rate is the mass of material that passes per unit of time. This page relates the metric and pound-based units used for steam, fuel, air and bulk materials.',
    intro:
      'Process plants rate steam and fuel in kg/h or lb/h, conveyors and crushers in tonnes per hour, and engine air flow sensors in grams per second. All units below convert through the kilogram per second (kg/s); 1 lb is exactly 0.45359237 kg.',
    quickTips: [
      '1 kg/h ≈ 2.20462 lb/h, and 1 lb/h = 0.45359237 kg/h.',
      '1 t/h = 1,000 kg/h ≈ 0.2778 kg/s.',
      'A car’s mass air flow sensor reads in g/s: 20 g/s is 72 kg/h.',
    ],
    useCases: [
      'Process engineers converting boiler steam ratings between kg/h and lb/h.',
      'Plant operators reading conveyor throughput in tonnes per hour.',
      'Mechanics interpreting mass air flow readings in grams per second.',
    ],
    seo: {
      title: 'Mass Flow Rate Converter (kg/h, lb/h, t/h, g/s)',
      description:
        'Convert mass flow between kilograms per hour, kilograms per second, pounds per hour, tonnes per hour and grams per second, with exact factors.',
      keywords: ['mass flow rate converter', 'kg/h to lb/h', 'lb/h to kg/h', 'kg/s to kg/h', 'tonnes per hour converter', 'g/s to kg/h'],
    },
    faq: [
      {
        question: 'How is mass flow different from volume flow?',
        answer:
          'Mass flow counts kilograms per unit of time; volume flow counts cubic meters or liters. Turning one into the other needs the fluid’s density, which changes with temperature and pressure, so this page converts mass flow units only.',
      },
      {
        question: 'What is a tonne per hour?',
        answer:
          'One metric ton (1,000 kg) per hour, about 0.2778 kg/s or 2,204.6 lb/h. It is the usual unit for conveyors, crushers and bulk handling.',
      },
    ],
  },
  Illuminance: {
    title: 'Illuminance Converter & Reference',
    heroTagline: 'Convert lux, kilolux and foot-candles for lighting design.',
    description:
      'Illuminance is how much light falls on a surface. This page relates the lux, the SI unit, to the foot-candle used in US lighting.',
    intro:
      'International lighting standards use lux (lumens per square meter), and US lighting and photography often use foot-candles (lumens per square foot). All units below convert through the lux (lx).',
    quickTips: [
      '1 fc ≈ 10.7639 lx, and 1 lx ≈ 0.0929 fc.',
      'Offices are typically lit to about 300–500 lx, roughly 30–50 fc.',
      'Direct sunlight is on the order of 100,000 lx, or 100 klx.',
    ],
    useCases: [
      'Lighting designers converting standards between lux and foot-candles.',
      'Photographers and growers reading light meters in either unit.',
      'Facility managers checking workplace lighting levels.',
    ],
    seo: {
      title: 'Illuminance Converter (Lux, Foot-candles)',
      description:
        'Convert illuminance between lux, kilolux and foot-candles, with exact factors from the lumen per square meter and per square foot.',
      keywords: ['lux to foot candles', 'foot candles to lux', 'illuminance converter', 'lux converter', 'fc to lux', 'light level converter'],
    },
    faq: [
      {
        question: 'What is the difference between lux and lumens?',
        answer:
          'Lumens measure the total light a source emits; lux measures how much of it lands on each square meter. 1,000 lumens spread evenly over 10 m² gives 100 lx.',
      },
      {
        question: 'Why is a foot-candle about 10.76 lux?',
        answer:
          'A foot-candle is one lumen per square foot, and a square meter is about 10.7639 square feet, so a lumen on a square foot is 10.7639 times denser than on a square meter.',
      },
    ],
  },
  Ratio: {
    title: 'Percent and ppm Converter',
    heroTagline: 'Convert percent, per mille, basis points, ppm and ppb.',
    description:
      'These units express a ratio of two quantities of the same kind. This page converts between percent, per mille, basis points and parts per million or billion.',
    intro:
      'Finance quotes rate changes in basis points, chemistry and environmental limits use ppm and ppb, and everyday shares use percent. All are pure ratios: 1% is one part in 100, 1 ppm one part in a million. All units below convert through the percent (%).',
    quickTips: [
      '1% = 10 ‰ = 100 basis points = 10,000 ppm.',
      '1 ppm = 1,000 ppb = 0.0001%.',
      'A rate rise of 0.25 percentage points is 25 basis points.',
    ],
    useCases: [
      'Investors and analysts converting rate moves between percentage points and basis points.',
      'Chemists and environmental engineers converting between ppm, ppb and percent.',
      'Anyone checking a concentration or share written in a different form.',
    ],
    seo: {
      title: 'Percent, ppm and Basis Point Converter',
      description:
        'Convert ratios between percent, per mille, basis points, parts per million and parts per billion, with exact factors.',
      keywords: ['percent to ppm', 'ppm to percent', 'basis points to percent', 'ppm to ppb', 'per mille to percent', 'ratio converter'],
    },
    faq: [
      {
        question: 'Is ppm the same as mg/L?',
        answer:
          'Only approximately, and only for dilute solutions in water, where a liter weighs about one kilogram. ppm is a pure ratio (for example mg per kg); mg/L is a mass per volume. This page converts the ratios only.',
      },
      {
        question: 'What is a basis point?',
        answer:
          'One hundredth of a percentage point, 0.01%. Interest rates and bond yields move in basis points: a change from 4.00% to 4.25% is 25 basis points. SwapUnits writes it bp, because bps reads as bits per second.',
      },
    ],
  },
  Typography: {
    title: 'Typography Converter (px, pt, pc, mm)',
    heroTagline: 'Convert CSS pixels, points, picas, millimeters and inches for print and screen.',
    description:
      'Typography uses its own length units for type sizes and layouts. This page converts CSS pixels, points and picas to millimeters and inches using the fixed ratios of the CSS standard.',
    intro:
      'Designers set type in points, web stylesheets use CSS pixels, print layouts use picas, millimeters or inches, and Japanese typesetting uses the Q (quarter millimeter). CSS fixes 1 in = 96 px = 72 pt = 6 pc = 25.4 mm, and all units below convert through the millimeter (mm).',
    quickTips: [
      '12 pt = 16 px = 1 pc ≈ 4.233 mm.',
      '1 px = 0.75 pt ≈ 0.2646 mm; 1 pt ≈ 0.3528 mm.',
      'A CSS pixel is a reference length, not a screen pixel: on a 2× display it covers four device pixels.',
    ],
    useCases: [
      'Web designers turning print specs in points into CSS pixels.',
      'Print designers converting type and margins between points, picas and millimeters.',
      'Developers checking what a font size in px measures when printed.',
    ],
    seo: {
      title: 'Typography Converter (px to pt, pt to mm, picas)',
      description:
        'Convert CSS pixels, points, picas, Q, millimeters, centimeters and inches using the CSS standard: 1 in = 96 px = 72 pt.',
      keywords: ['px to pt', 'pt to px', 'pt to mm', 'px to mm', 'points to picas', 'css units converter'],
    },
    faq: [
      {
        question: 'How many pixels is 12 pt?',
        answer: '16 px. CSS defines 1 pt as 1/72 in and 1 px as 1/96 in, so 1 pt = 4/3 px.',
      },
      {
        question: 'Is a CSS pixel the same as a screen pixel?',
        answer:
          'No. A CSS pixel is 1/96 inch at a reference viewing distance; phones and high-density screens map one CSS pixel to two or three device pixels each way. In print, 96 CSS pixels are one inch.',
      },
      {
        question: 'Is this the traditional printer’s point?',
        answer:
          'No. This is the desktop publishing point used by CSS and most software, exactly 1/72 in. The traditional American printer’s point was slightly smaller, about 0.3515 mm.',
      },
    ],
  },
  'Dynamic Viscosity': {
    title: 'Dynamic Viscosity Converter & Reference',
    heroTagline: 'Convert centipoise, pascal seconds, poise and mPa·s.',
    description: 'Dynamic (absolute) viscosity measures a fluid’s resistance to flow under shear. This page relates the SI pascal second, the CGS poise and centipoise, and the pound-based units used in US engineering.',
    intro: 'Lab and oil data sheets give viscosity in centipoise (cP) or millipascal seconds (mPa·s), which are the same size; engineering formulas use the pascal second (Pa·s), and US lubrication texts use the reyn (1 lbf·s/in²). All units below convert through the pascal second (Pa·s).',
    quickTips: ['1 cP = 1 mPa·s = 0.001 Pa·s, and 1 P = 100 cP.', 'Water at 20 °C is about 1 cP; honey runs to thousands of cP.', '1 reyn = 6,894.757 Pa·s, so lubricant viscosities are often quoted in microreyns.'],
    useCases: ['Formulators reading viscometer results in cP or mPa·s.', 'Engineers putting viscosities into Pa·s for flow and pressure-drop formulas.', 'Bearing designers converting reyns from US textbooks to SI.'],
    seo: {
      title: 'Dynamic Viscosity Converter (cP, Pa·s, P, mPa·s)',
      description: 'Convert dynamic viscosity between centipoise, pascal seconds, poise, millipascal seconds, lb/(ft·s) and reyn, with exact factors.',
      keywords: ['viscosity converter', 'cP to Pa·s', 'centipoise to pascal second', 'poise to centipoise', 'mPa·s to cP', 'dynamic viscosity converter'],
    },
    faq: [
      {
        question: 'Is a centipoise the same as a millipascal second?',
        answer: 'Yes. 1 cP = 1 mPa·s = 0.001 Pa·s exactly, so the two are interchangeable. Centipoise comes from the older CGS system, the millipascal second from the SI.',
      },
      {
        question: 'How is dynamic viscosity different from kinematic viscosity?',
        answer: 'Dynamic viscosity (cP, Pa·s) is resistance to shear; kinematic viscosity (cSt, mm²/s) is dynamic viscosity divided by density. For a fluid with a density of 0.85 g/cm³, 10 cP is about 11.8 cSt. Use the kinematic viscosity converter for cSt and mm²/s.',
      },
    ],
  },
  'Kinematic Viscosity': {
    title: 'Kinematic Viscosity Converter & Reference',
    heroTagline: 'Convert centistokes, mm²/s, stokes and m²/s.',
    description: 'Kinematic viscosity is a fluid’s dynamic viscosity divided by its density: how fast it flows under its own weight. This page relates the SI square meter per second, the CGS stokes and centistokes, and the foot- and inch-based units.',
    intro: 'Oil and fuel specifications give kinematic viscosity in centistokes (cSt) or square millimeters per second (mm²/s), which are the same size; ISO viscosity grades are named after the cSt value at 40 °C. All units below convert through the square meter per second (m²/s).',
    quickTips: ['1 cSt = 1 mm²/s = 10⁻⁶ m²/s, and 1 St = 1 cm²/s = 100 cSt.', 'ISO VG 46 hydraulic oil is about 46 cSt at 40 °C.', '1 ft²/s = 92,903.04 cSt exactly.'],
    useCases: ['Maintenance teams matching lubricants by ISO viscosity grade.', 'Engineers converting fuel and oil viscosities between cSt and m²/s.', 'Students relating US ft²/s data to SI.'],
    seo: {
      title: 'Kinematic Viscosity Converter (cSt, mm²/s, St, m²/s)',
      description: 'Convert kinematic viscosity between centistokes, square millimeters per second, stokes, m²/s, ft²/s and in²/s, with exact factors.',
      keywords: ['kinematic viscosity converter', 'cSt to mm2/s', 'centistokes to m2/s', 'stokes to centistokes', 'cSt to m²/s'],
    },
    faq: [
      {
        question: 'Is a centistokes the same as mm²/s?',
        answer: 'Yes. 1 cSt = 1 mm²/s = 10⁻⁶ m²/s exactly. The centistokes is the CGS name; mm²/s is how the SI writes the same unit.',
      },
      {
        question: 'How do I convert centipoise to centistokes?',
        answer: 'Divide by the density in g/cm³: cSt = cP ÷ density. Water at 20 °C (about 1.0 cP, 0.998 g/cm³) is about 1.0 cSt. The density depends on the fluid and its temperature, so this page converts kinematic units only.',
      },
    ],
  },
  'Temperature Difference': {
    title: 'Temperature Difference Converter & Reference',
    heroTagline: 'Convert a temperature change between °C, °F, K and °R.',
    description: 'A temperature difference is the size of a change or a gap between two temperatures, not a reading. Converting one uses only the size of the degree, without the offsets of the temperature scales.',
    intro: 'A rise of 10 °C is a rise of 18 °F, even though a reading of 10 °C is 50 °F: differences skip the 32-degree offset. Kelvin and Celsius degrees are the same size, as are Fahrenheit and Rankine degrees. All units below convert through the kelvin (ΔK); use the temperature converter for readings.',
    quickTips: ['A 1 °C change = a 1 K change = a 1.8 °F change.', 'A 1 °F change = 5/9 °C ≈ 0.5556 °C.', 'A 20 °F swing is about 11.1 °C; a 5 K rise is 9 °F.'],
    useCases: ['HVAC engineers converting design temperature differences between °F and K.', 'Reading climate figures such as a 1.5 °C warming as 2.7 °F.', 'Lab work reporting heating rates and tolerances in either scale.'],
    seo: {
      title: 'Temperature Difference Converter (Δ°C, Δ°F, K)',
      description: 'Convert a temperature change or interval between Celsius, Fahrenheit, kelvin and Rankine degrees: a 10 °C rise is an 18 °F rise.',
      keywords: ['temperature difference converter', 'temperature change celsius to fahrenheit', 'delta t converter', 'temperature interval conversion', '°C difference to °F'],
    },
    faq: [
      {
        question: 'Why is a 10 °C rise 18 °F and not 50 °F?',
        answer: 'Converting a reading adds the 32-degree offset: 10 °C is 50 °F. A difference has no offset, only the degree size: one Celsius degree is 1.8 Fahrenheit degrees, so a 10 °C rise is an 18 °F rise.',
      },
      {
        question: 'Are kelvin and Celsius differences the same?',
        answer: 'Yes. The kelvin and the Celsius degree are the same size, so a change of 1 K is a change of 1 °C. Only the zero points differ (0 °C = 273.15 K), and differences don’t use them.',
      },
    ],
  },
  'Heat Flux': {
    title: 'Heat Flux Converter & Reference',
    heroTagline: 'Convert W/m², kW/m², BTU/(h·ft²) and other heat flux units.',
    description: 'Heat flux is the rate of heat flow through a unit area, and irradiance is the same quantity for light and solar radiation. This page relates watts per square meter to the BTU- and calorie-based units.',
    intro: 'Solar and fire-safety figures use W/m² and kW/m², US heating and cooling loads use BTU per hour per square foot, and older European literature uses kcal/(h·m²). All units below convert through the watt per square meter (W/m²); the BTU is the International Table BTU, the calorie the thermochemical one (4.184 J).',
    quickTips: ['1 BTU/(h·ft²) ≈ 3.1546 W/m², and 1 W/m² ≈ 0.3170 BTU/(h·ft²).', 'Solar panels are rated at 1,000 W/m² of irradiance, about 317 BTU/(h·ft²).', '1 kcal/(h·m²) ≈ 1.1622 W/m².'],
    useCases: ['Solar designers converting irradiance between W/m² and BTU/(h·ft²).', 'Fire engineers reading radiant heat limits in kW/m².', 'HVAC engineers comparing heat loads per floor area.'],
    seo: {
      title: 'Heat Flux Converter (W/m², BTU/(h·ft²), kW/m²)',
      description: 'Convert heat flux and irradiance between W/m², kW/m², W/cm², BTU per hour square foot, kcal/(h·m²) and cal/(s·cm²).',
      keywords: ['heat flux converter', 'W/m2 to BTU/hr ft2', 'BTU/hr ft2 to W/m2', 'irradiance converter', 'kW/m2 converter'],
    },
    faq: [
      {
        question: 'Is irradiance the same as heat flux?',
        answer: 'They have the same unit, power per area. Irradiance is the term for light and solar radiation arriving on a surface; heat flux covers heat flow by any means. Both convert the same way.',
      },
      {
        question: 'How many W/m² is 1 BTU per hour per square foot?',
        answer: 'About 3.1546 W/m²: one International Table BTU (1,055.05585262 J) per hour (3,600 s) through one square foot (0.09290304 m²).',
      },
    ],
  },
  'Thermal Conductivity': {
    title: 'Thermal Conductivity Converter & Reference',
    heroTagline: 'Convert W/(m·K), BTU/(h·ft·°F) and k-values for insulation.',
    description: 'Thermal conductivity (k or λ) is how well a material conducts heat: the heat flow through a unit thickness per unit area and temperature difference. This page relates the SI watt per meter kelvin to the BTU- and calorie-based units.',
    intro: 'European insulation is labeled with a lambda value in W/(m·K) or mW/(m·K); US data sheets give a k-value in BTU·in/(h·ft²·°F), the conductivity of a 1-inch layer. All units below convert through the watt per meter kelvin (W/(m·K)); the °F and °C here are temperature differences.',
    quickTips: ['1 W/(m·K) ≈ 6.9335 BTU·in/(h·ft²·°F) ≈ 0.5779 BTU/(h·ft·°F).', 'Mineral wool at 0.035 W/(m·K) (35 mW/(m·K)) has a k-value of about 0.24.', 'R-value per inch is 1 ÷ k-value: k = 0.24 gives about R-4.2 per inch.'],
    useCases: ['Builders comparing European lambda values with US k-values.', 'Engineers putting material data into W/(m·K) for heat-loss calculations.', 'Students converting handbook values between BTU and SI units.'],
    seo: {
      title: 'Thermal Conductivity Converter (W/mK, BTU/hr·ft·°F)',
      description: 'Convert thermal conductivity between W/(m·K), mW/(m·K), BTU/(h·ft·°F), BTU·in/(h·ft²·°F), kcal/(h·m·°C) and cal/(s·cm·°C).',
      keywords: ['thermal conductivity converter', 'W/mK to BTU', 'k-value to lambda', 'W/m·K to BTU in/hr ft2 F', 'thermal conductivity units'],
    },
    faq: [
      {
        question: 'Why is the °F in these units a difference?',
        answer: 'Thermal conductivity relates heat flow to a temperature difference across a material, so °F and °C stand for degree sizes: a 1 °C difference is 1 K, a 1 °F difference is 5/9 K. No offset is involved.',
      },
      {
        question: 'What is the difference between BTU/(h·ft·°F) and BTU·in/(h·ft²·°F)?',
        answer: 'Both are thermal conductivity. The first uses a thickness in feet, the second in inches, so 1 BTU/(h·ft·°F) = 12 BTU·in/(h·ft²·°F). US insulation k-values use the inch form.',
      },
    ],
  },
  'Heat Transfer Coefficient': {
    title: 'U-value and Heat Transfer Coefficient Converter',
    heroTagline: 'Convert U-values between W/(m²·K) and BTU/(h·ft²·°F).',
    description: 'A heat transfer coefficient is the heat flow per unit area per degree of temperature difference. For walls, roofs and windows it is called the U-value (thermal transmittance); lower is better insulated.',
    intro: 'European building codes give U-values in W/(m²·K); US window labels give the U-factor in BTU/(h·ft²·°F). The same units describe convection and boiling coefficients. All units below convert through the watt per square meter kelvin (W/(m²·K)); a U-value is the reciprocal of the R-value.',
    quickTips: ['1 BTU/(h·ft²·°F) ≈ 5.6783 W/(m²·K), and 1 W/(m²·K) ≈ 0.1761 BTU/(h·ft²·°F).', 'A US window U-factor of 0.30 is about 1.70 W/(m²·K).', 'U = 1 ÷ R: an RSI of 4 m²·K/W is a U-value of 0.25 W/(m²·K).'],
    useCases: ['Comparing US window U-factors with European W/(m²·K) ratings.', 'Checking wall and roof U-values against building regulations.', 'Engineers converting convection coefficients for heat exchanger design.'],
    seo: {
      title: 'U-value Converter (W/m²K to BTU/hr·ft²·°F)',
      description: 'Convert U-values and heat transfer coefficients between W/(m²·K), BTU/(h·ft²·°F), kcal/(h·m²·°C) and cal/(s·cm²·°C).',
      keywords: ['u-value converter', 'W/m2K to BTU', 'u-factor to u-value', 'heat transfer coefficient converter', 'W/m²K to BTU/hr ft² °F'],
    },
    faq: [
      {
        question: 'Is a U-factor the same as a U-value?',
        answer: 'Yes, both are thermal transmittance. US window labels say U-factor and use BTU/(h·ft²·°F); European codes say U-value and use W/(m²·K). Multiply a U-factor by about 5.678 to get W/(m²·K).',
      },
      {
        question: 'How do U-values relate to R-values?',
        answer: 'They are reciprocals: U = 1/R in matching units. An R-value of 20 ft²·°F·h/BTU is a U-factor of 0.05 BTU/(h·ft²·°F), about 0.284 W/(m²·K). The thermal insulance converter handles R-values.',
      },
    ],
  },
  'Thermal Insulance': {
    title: 'R-value and Thermal Insulance Converter',
    heroTagline: 'Convert US R-values, RSI, tog and clo.',
    description: 'Thermal insulance, usually called the R-value, is how strongly a layer resists heat flow: the temperature difference across it per unit of heat flux. Higher is better insulated.',
    intro: 'US insulation is sold by R-value in ft²·°F·h/BTU; Canada, Australia and the SI use RSI in m²·K/W. Duvets and baby sleeping bags are rated in tog, and clothing in clo. All units below convert through the square meter kelvin per watt (m²·K/W).',
    quickTips: ['R-13 (US) ≈ RSI 2.29, and RSI 1 ≈ R-5.678.', '1 tog = 0.1 m²·K/W, so a 13.5 tog duvet is 1.35 m²·K/W.', '1 clo = 0.155 m²·K/W = 1.55 tog.'],
    useCases: ['Comparing US R-value insulation with RSI values.', 'Converting duvet and sleeping bag tog ratings to clo or SI.', 'Designers relating clothing insulation in clo to thermal resistance.'],
    seo: {
      title: 'R-value Converter (US R to RSI, tog, clo)',
      description: 'Convert thermal insulance between US R-values (ft²·°F·h/BTU), RSI (m²·K/W), tog and clo, with exact factors.',
      keywords: ['r-value converter', 'r-value to rsi', 'rsi to r-value', 'tog to clo', 'tog rating converter'],
    },
    faq: [
      {
        question: 'How do I convert a US R-value to RSI?',
        answer: 'Multiply by about 0.17611: R-19 is RSI 3.35 and R-30 is RSI 5.28. To go back, multiply RSI by about 5.678.',
      },
      {
        question: 'What is a tog?',
        answer: 'A British unit for the warmth of duvets, sleeping bags and fabrics: 1 tog = 0.1 m²·K/W. Summer duvets are around 4.5 tog, winter ones 10.5 to 13.5 tog.',
      },
    ],
  },
  'Specific Heat Capacity': {
    title: 'Specific Heat Capacity Converter & Reference',
    heroTagline: 'Convert J/(kg·K), kJ/(kg·K), cal/(g·°C) and BTU/(lb·°F).',
    description: 'Specific heat capacity is the heat needed to warm one unit of mass by one degree. This page relates the SI joule per kilogram kelvin to the calorie- and BTU-based units.',
    intro: 'Engineering tables give specific heat in kJ/(kg·K), chemistry in J/(g·°C) or cal/(g·°C), and US references in BTU/(lb·°F). All units below convert through the joule per kilogram kelvin (J/(kg·K)); the calorie is the thermochemical calorie (4.184 J), the BTU the International Table BTU.',
    quickTips: ['Water is about 4.18 kJ/(kg·K), or about 1 cal/(g·°C).', '1 BTU/(lb·°F) = 4.1868 kJ/(kg·K) exactly.', '1 cal/(g·°C) = 4.184 kJ/(kg·K) ≈ 0.99933 BTU/(lb·°F).'],
    useCases: ['Engineers sizing heaters and heat exchangers with SI property data.', 'Students converting textbook values between cal/(g·°C) and J/(kg·K).', 'Comparing US BTU-based property tables with metric ones.'],
    seo: {
      title: 'Specific Heat Capacity Converter (kJ/kg·K, BTU/lb·°F)',
      description: 'Convert specific heat capacity between J/(kg·K), kJ/(kg·K), cal/(g·°C) and BTU/(lb·°F), with exact factors.',
      keywords: ['specific heat converter', 'kJ/kg K to BTU/lb F', 'specific heat capacity units', 'cal/g°C to J/kg K', 'BTU/lb°F to kJ/kgK'],
    },
    faq: [
      {
        question: 'Why isn’t 1 cal/(g·°C) exactly 1 BTU/(lb·°F)?',
        answer: 'They come from different calories. The International Table BTU was defined to match the IT calorie, so 1 cal_IT/(g·°C) = 1 BTU/(lb·°F) = 4,186.8 J/(kg·K). The calorie here is the thermochemical one (4.184 J), which is 0.067% smaller.',
      },
      {
        question: 'Is J/(kg·K) the same as J/(kg·°C)?',
        answer: 'Yes. Specific heat uses a temperature difference, and a difference of 1 K equals a difference of 1 °C.',
      },
    ],
  },
  'Specific Energy': {
    title: 'Specific Energy Converter & Reference',
    heroTagline: 'Convert MJ/kg, BTU/lb, Wh/kg and other energy-per-mass units.',
    description: 'Specific energy is energy per unit of mass: the heating value of a fuel, or how much a battery stores per kilogram. This page relates the SI joule per kilogram to the watt-hour, BTU and kilocalorie units.',
    intro: 'Fuel heating values are quoted in MJ/kg or BTU/lb, battery cells in Wh/kg, and feed and food energy in kcal/kg. All units below convert through the joule per kilogram (J/kg); the BTU is the International Table BTU and the kilocalorie the thermochemical one (4,184 J).',
    quickTips: ['1 BTU/lb = 2.326 kJ/kg exactly, and 1 MJ/kg ≈ 429.92 BTU/lb.', '1 kWh/kg = 3.6 MJ/kg; a 250 Wh/kg battery cell stores 0.9 MJ/kg.', '1 kcal/kg = 4.184 kJ/kg, the same as 1 cal/g.'],
    useCases: ['Comparing fuel heating values between MJ/kg and BTU/lb.', 'Battery engineers converting cell energy between Wh/kg and MJ/kg.', 'Nutritionists and feed producers converting kcal/kg to SI.'],
    seo: {
      title: 'Specific Energy Converter (MJ/kg, BTU/lb, Wh/kg)',
      description: 'Convert specific energy and heating values between J/kg, kJ/kg, MJ/kg, Wh/kg, kWh/kg, BTU/lb and kcal/kg, with exact factors.',
      keywords: ['specific energy converter', 'MJ/kg to BTU/lb', 'BTU/lb to MJ/kg', 'Wh/kg to MJ/kg', 'heating value converter'],
    },
    faq: [
      {
        question: 'Is specific energy the same as energy density?',
        answer: 'Not quite. Specific energy is per mass (MJ/kg, Wh/kg); energy density usually means per volume (MJ/L, Wh/L). Battery makers sometimes say gravimetric and volumetric energy density for the two. The energy density converter handles the per-volume units.',
      },
      {
        question: 'How many BTU per pound is 1 MJ/kg?',
        answer: 'About 429.92 BTU/lb, because 1 BTU/lb is exactly 2,326 J/kg.',
      },
    ],
  },
  'Energy Density': {
    title: 'Energy Density Converter & Reference',
    heroTagline: 'Convert MJ/m³, BTU/ft³, MJ/L and BTU/gal.',
    description: 'Energy density here is energy per unit of volume: the heating value of a gas or liquid fuel, or how much a battery stores per liter. This page relates the SI joule per cubic meter to the kilowatt-hour and BTU units.',
    intro: 'Natural gas heating values are given in MJ/m³ or BTU/ft³ (often written BTU/scf), liquid fuels in MJ/L or BTU per US gallon, and batteries in Wh/L. All units below convert through the joule per cubic meter (J/m³); the BTU is the International Table BTU.',
    quickTips: ['1 MJ/m³ ≈ 26.839 BTU/ft³, and 1 BTU/ft³ ≈ 0.037259 MJ/m³.', '1 MJ/L ≈ 3,587.9 BTU/gal (US).', '1 kWh/m³ = 1 Wh/L = 3.6 MJ/m³.'],
    useCases: ['Gas utilities converting heating values between MJ/m³ and BTU/ft³.', 'Comparing liquid fuels in MJ/L and BTU per gallon.', 'Battery engineers converting volumetric energy density from Wh/L.'],
    seo: {
      title: 'Energy Density Converter (MJ/m³, BTU/ft³, MJ/L, BTU/gal)',
      description: 'Convert energy density and fuel heating values between J/m³, MJ/m³, kWh/m³, MJ/L, kWh/L, BTU/ft³ and BTU per US gallon.',
      keywords: ['energy density converter', 'MJ/m3 to BTU/ft3', 'BTU/ft3 to MJ/m3', 'MJ/L to BTU/gal', 'calorific value converter'],
    },
    faq: [
      {
        question: 'Is energy per volume the same quantity as pressure?',
        answer: 'It has the same SI unit: 1 J/m³ = 1 Pa. They are different quantities, though, so SwapUnits keeps them apart; the compound unit converter shows a note when it converts one into the other.',
      },
      {
        question: 'Does a gas heating value depend on the conditions?',
        answer: 'Yes. A gas volume depends on temperature and pressure, so heating values are quoted at reference conditions (standard or normal cubic meters, standard cubic feet). Convert values given at the same conditions.',
      },
    ],
  },
  'Linear Density': {
    title: 'Linear Density Converter (Denier, Tex, Decitex)',
    heroTagline: 'Convert denier, tex, decitex, g/m and lb/ft.',
    description: 'Linear density is mass per unit length. Textiles use it for the fineness of fibers and yarns; engineering uses it for the weight of rails, cables, pipes and bars per length.',
    intro: 'Yarns and fibers are graded in tex (grams per kilometer), decitex and denier (grams per 9,000 meters); hosiery and fabrics are often labeled by denier. Rails, bars and cables are weighed in kg/m or lb/ft. All units below convert through the kilogram per meter (kg/m).',
    quickTips: ['1 tex = 10 dtex = 9 denier, and 1 denier ≈ 1.111 dtex.', '15 denier tights are made of 15 g per 9 km of yarn, about 16.7 dtex.', '1 lb/ft ≈ 1.4882 kg/m, and 1 kg/m ≈ 0.67197 lb/ft.'],
    useCases: ['Textile buyers converting yarn specifications between denier and dtex.', 'Rope and fishing line makers comparing tex and denier ratings.', 'Engineers converting rail, cable and bar weights between kg/m and lb/ft.'],
    seo: {
      title: 'Denier to Dtex Converter (Tex, Linear Density)',
      description: 'Convert linear density between denier, tex, decitex, g/m, kg/m, lb/ft and lb/in: 1 tex = 10 dtex = 9 denier.',
      keywords: ['denier to dtex', 'dtex to denier', 'tex to denier', 'linear density converter', 'kg/m to lb/ft'],
    },
    faq: [
      {
        question: 'How do I convert denier to dtex?',
        answer: 'Multiply by 10/9 (about 1.111): 20 denier is 22.2 dtex, 70 denier is 77.8 dtex. To go back, multiply dtex by 0.9.',
      },
      {
        question: 'What do tex and denier measure?',
        answer: 'Both are mass per length of a fiber or yarn. Tex is grams per 1,000 meters, decitex grams per 10,000 meters and denier grams per 9,000 meters. A higher number means a heavier, thicker yarn.',
      },
    ],
  },
  'Surface Density': {
    title: 'Surface Density Converter (GSM, oz/yd², kg/m²)',
    heroTagline: 'Convert GSM, oz/yd², oz/ft², kg/m² and lb/ft².',
    description: 'Surface (areal) density is mass per unit area. It is how fabric and paper weights are given, and how loads and coatings are spread over a surface.',
    intro: 'Paper and fabric weights are given in grams per square meter (GSM) in most of the world and in ounces per square yard in the US; roofing, plating and floor loads use kg/m² or lb/ft². All units below convert through the kilogram per square meter (kg/m²).',
    quickTips: ['1 oz/yd² ≈ 33.906 g/m², and 100 g/m² ≈ 2.949 oz/yd².', 'Office paper is 80 g/m² (about 2.36 oz/yd²); 12 oz denim is about 407 g/m².', '1 lb/ft² ≈ 4.8824 kg/m².'],
    useCases: ['Fabric buyers converting weights between GSM and oz/yd².', 'Printers comparing paper grammage.', 'Engineers converting surface loads and coating weights between kg/m² and lb/ft².'],
    seo: {
      title: 'GSM to oz/yd² Converter (Fabric and Paper Weight)',
      description: 'Convert surface density between g/m² (GSM), oz/yd², oz/ft², kg/m² and lb/ft²: fabric, paper and coating weights.',
      keywords: ['gsm to oz', 'gsm to oz/yd2', 'oz/yd2 to gsm', 'fabric weight converter', 'g/m2 to oz/yd2'],
    },
    faq: [
      {
        question: 'How do I convert GSM to ounces per square yard?',
        answer: 'Divide by about 33.906: 200 GSM is about 5.9 oz/yd², 340 GSM about 10 oz/yd². Multiply oz/yd² by 33.906 to get GSM.',
      },
      {
        question: 'Is GSM the same as g/m²?',
        answer: 'Yes. GSM stands for grams per square meter, the grammage of paper and the weight of fabric.',
      },
    ],
  },
  'Electric Current': {
    title: 'Electric Current Converter & Reference',
    heroTagline: 'Convert amps, milliamps, microamps and kiloamps.',
    description: 'Electric current is the rate at which charge flows. This page converts between the SI ampere and its decimal multiples, from nanoamps in sensors to kiloamps in power systems.',
    intro: 'Device specs give current in milliamps (mA), wiring and breakers in amps (A), leakage and sensor currents in microamps (µA) or nanoamps (nA), and fault currents in kiloamps (kA). All units below convert through the ampere (A).',
    quickTips: ['1 A = 1,000 mA, and 1 mA = 1,000 µA.', 'A lowercase m is milli and a capital M mega: mA is a milliamp.', 'Current times voltage is power: 2 A at 5 V is 10 W.'],
    useCases: ['Reading charger and USB current ratings in mA or A.', 'Checking a circuit’s draw against a fuse or breaker rating.', 'Converting sensor and leakage currents between µA and nA.'],
    seo: {
      title: 'Electric Current Converter (A, mA, µA, kA)',
      description: 'Convert electric current between amps, milliamps, microamps, nanoamps and kiloamps, with exact SI prefix factors.',
      keywords: ['amps to milliamps', 'ma to a', 'milliamps to amps', 'current converter', 'microamps to milliamps', 'amp converter'],
    },
    faq: [
      {
        question: 'How many milliamps are in an amp?',
        answer: '1 A = 1,000 mA, so 0.5 A is 500 mA and 2,400 mA is 2.4 A.',
      },
      {
        question: 'What is an ampere?',
        answer: 'The SI base unit of electric current. Since 2019 it is defined through the elementary charge, 1.602 176 634 × 10⁻¹⁹ C exactly: one ampere is the flow of about 6.241 509 × 10¹⁸ elementary charges per second.',
      },
    ],
  },
  'Voltage': {
    title: 'Voltage Converter & Reference',
    heroTagline: 'Convert volts, kilovolts, millivolts and microvolts.',
    description: 'Voltage (electric potential difference) drives current through a circuit. This page converts between the volt and its decimal multiples, from microvolt signals to megavolt transmission and lightning.',
    intro: 'Electronics work in volts (V) and millivolts (mV), sensors and biosignals in microvolts (µV), and power grids in kilovolts (kV). The volt is one watt per ampere. All units below convert through the volt (V).',
    quickTips: ['1 kV = 1,000 V, and 1 V = 1,000 mV.', 'mV is a millivolt and MV a megavolt: the case of the m matters.', 'Power is voltage times current: 230 V at 10 A is 2,300 W.'],
    useCases: ['Converting power line and substation ratings between kV and V.', 'Reading sensor and thermocouple outputs in mV or µV.', 'Comparing battery and supply voltages.'],
    seo: {
      title: 'Voltage Converter (V, kV, mV, µV, MV)',
      description: 'Convert voltage between volts, kilovolts, millivolts, microvolts and megavolts, with exact SI prefix factors.',
      keywords: ['kv to v', 'kilovolts to volts', 'mv to v', 'millivolts to volts', 'voltage converter', 'volts to kilovolts'],
    },
    faq: [
      {
        question: 'How many volts are in a kilovolt?',
        answer: '1 kV = 1,000 V, so an 11 kV distribution line is at 11,000 V.',
      },
      {
        question: 'What is a volt?',
        answer: 'The SI unit of electric potential difference: one watt per ampere (V = W/A). A potential difference of 1 V drives 1 A through a resistance of 1 Ω.',
      },
    ],
  },
  'Resistance': {
    title: 'Resistance Converter & Reference',
    heroTagline: 'Convert ohms, kilohms, megohms and milliohms.',
    description: 'Electrical resistance opposes the flow of current. This page converts between the ohm and its decimal multiples, from milliohm contacts and battery cells to gigaohm insulation.',
    intro: 'Resistors are marked in ohms (Ω), kilohms (kΩ) and megohms (MΩ), insulation tests read in megohms or gigaohms (GΩ), and wiring, contacts and battery cells in milliohms (mΩ). One ohm passes one ampere at one volt. All units below convert through the ohm (Ω).',
    quickTips: ['1 kΩ = 1,000 Ω, and 1 MΩ = 1,000 kΩ.', 'mΩ is a milliohm and MΩ a megohm, a factor of 10⁹ apart.', 'Resistor codes put the prefix where the decimal point goes: 4k7 is 4.7 kΩ.'],
    useCases: ['Reading resistor values and color codes in Ω, kΩ and MΩ.', 'Recording insulation resistance tests in MΩ or GΩ.', 'Checking contact, wire and battery cell resistance in mΩ.'],
    seo: {
      title: 'Resistance Converter (Ω, kΩ, MΩ, mΩ)',
      description: 'Convert electrical resistance between ohms, kilohms, megohms, gigaohms, milliohms and microohms, with exact SI prefix factors.',
      keywords: ['kohm to ohm', 'kilohms to ohms', 'megohm to kilohm', 'ohm converter', 'resistance converter', 'mohm to ohm'],
    },
    faq: [
      {
        question: 'How many ohms are in a kilohm?',
        answer: '1 kΩ = 1,000 Ω, so a 4.7 kΩ resistor is 4,700 Ω, and 1 MΩ = 1,000 kΩ = 1,000,000 Ω.',
      },
      {
        question: 'What is an ohm?',
        answer: 'The SI unit of resistance: one volt per ampere (Ω = V/A). A 1 Ω resistance carries 1 A when 1 V is across it.',
      },
    ],
  },
  'Electric Charge': {
    title: 'Electric Charge Converter (mAh, Ah, C)',
    heroTagline: 'Convert mAh, amp-hours, coulombs and their fractions.',
    description: 'Electric charge is current multiplied by time. Batteries are rated in milliamp-hours or amp-hours, physics uses the coulomb; this page converts between them and the SI fractions of the coulomb.',
    intro: 'Phone and laptop batteries are rated in milliamp-hours (mAh), car and solar batteries in amp-hours (Ah), and physics and electrostatics work in coulombs (C), down to nanocoulombs (nC) and picocoulombs (pC). One amp-hour is one ampere for one hour, 3,600 C. All units below convert through the coulomb (C).',
    quickTips: ['1 Ah = 1,000 mAh = 3,600 C exactly.', 'mAh measures charge, not energy: multiply by the voltage for watt-hours (3,000 mAh at 3.7 V is 11.1 Wh).', '1 mAh = 3.6 C.'],
    useCases: ['Comparing battery capacities given in mAh and Ah.', 'Turning a battery rating into coulombs for physics calculations.', 'Converting electrostatic charges between µC, nC and pC.'],
    seo: {
      title: 'mAh to Ah and Coulomb Converter (Electric Charge)',
      description: 'Convert electric charge between milliamp-hours, amp-hours, coulombs and millicoulombs to picocoulombs, with the exact 1 Ah = 3,600 C.',
      keywords: ['mah to ah', 'ah to mah', 'amp hours to coulombs', 'mah to coulombs', 'charge converter', 'coulomb converter'],
    },
    faq: [
      {
        question: 'How many coulombs are in an amp-hour?',
        answer: 'Exactly 3,600: one ampere flowing for 3,600 seconds. So 1 mAh is 3.6 C and a 5,000 mAh battery holds 18,000 C.',
      },
      {
        question: 'Is mAh a measure of energy?',
        answer: 'No, it measures charge. Energy in watt-hours is charge in amp-hours times voltage: 3,000 mAh at 3.7 V is 3 Ah × 3.7 V = 11.1 Wh.',
      },
    ],
  },
  'Capacitance': {
    title: 'Capacitance Converter & Reference',
    heroTagline: 'Convert microfarads, nanofarads, picofarads and farads.',
    description: 'Capacitance is the charge a component stores per volt. This page converts between the farad and the microfarads, nanofarads and picofarads that capacitors are marked in.',
    intro: 'Electrolytic capacitors are marked in microfarads (µF), ceramic and film ones in nanofarads (nF) and picofarads (pF), and supercapacitors in farads (F). One farad stores one coulomb per volt. All units below convert through the farad (F).',
    quickTips: ['1 µF = 1,000 nF, and 1 nF = 1,000 pF.', 'The three-digit code is picofarads: 104 is 10 × 10⁴ pF = 100 nF = 0.1 µF.', 'Type uF for µF if your keyboard has no µ.'],
    useCases: ['Matching capacitor values across µF, nF and pF markings.', 'Reading three-digit ceramic capacitor codes.', 'Sizing supercapacitors in farads.'],
    seo: {
      title: 'Capacitance Converter (µF, nF, pF, F)',
      description: 'Convert capacitance between farads, millifarads, microfarads, nanofarads and picofarads, with exact SI prefix factors.',
      keywords: ['uf to nf', 'microfarad to nanofarad', 'nf to pf', 'pf to nf', 'capacitance converter', 'capacitor converter'],
    },
    faq: [
      {
        question: 'How many nanofarads are in a microfarad?',
        answer: '1 µF = 1,000 nF = 1,000,000 pF, so 0.1 µF is 100 nF.',
      },
      {
        question: 'What does the code 104 on a capacitor mean?',
        answer: 'The first two digits are the value and the third the number of zeros, in picofarads: 104 is 10 followed by four zeros, 100,000 pF = 100 nF = 0.1 µF.',
      },
    ],
  },
  'Inductance': {
    title: 'Inductance Converter & Reference',
    heroTagline: 'Convert henries, millihenries, microhenries and nanohenries.',
    description: 'Inductance is the magnetic flux a coil links per ampere of current. This page converts between the henry and the millihenries, microhenries and nanohenries inductors are rated in.',
    intro: 'Power inductors and chokes are rated in microhenries (µH) and millihenries (mH), RF coils and PCB traces in nanohenries (nH), and large chokes in henries (H). One henry is one weber per ampere. All units below convert through the henry (H).',
    quickTips: ['1 H = 1,000 mH, 1 mH = 1,000 µH and 1 µH = 1,000 nH.', 'The plural is henries: 5 henries, 220 microhenries.', 'A capital H alone is the henry; a lowercase h is the hour.'],
    useCases: ['Matching inductor values across H, mH, µH and nH.', 'Designing filters and switching converters.', 'Estimating trace and RF coil inductance in nH.'],
    seo: {
      title: 'Inductance Converter (H, mH, µH, nH)',
      description: 'Convert inductance between henries, millihenries, microhenries and nanohenries, with exact SI prefix factors.',
      keywords: ['mh to uh', 'millihenry to microhenry', 'uh to nh', 'inductance converter', 'henry converter'],
    },
    faq: [
      {
        question: 'How many microhenries are in a millihenry?',
        answer: '1 mH = 1,000 µH, so a 0.47 mH choke is 470 µH, and 1 µH = 1,000 nH.',
      },
      {
        question: 'What is a henry?',
        answer: 'The SI unit of inductance: one weber of magnetic flux per ampere (H = Wb/A). A current changing by 1 A per second in a 1 H inductor induces 1 V across it.',
      },
    ],
  },
  'Conductance': {
    title: 'Conductance Converter & Reference',
    heroTagline: 'Convert siemens, millisiemens, microsiemens and nanosiemens.',
    description: 'Electrical conductance is how easily current flows: the reciprocal of resistance. This page converts between the siemens (formerly the mho) and its millis, micros and nanos.',
    intro: 'Transistor transconductance and electrolysis cells are given in millisiemens (mS), sensors and insulation in microsiemens (µS) and nanosiemens (nS). The siemens is one ampere per volt, the reciprocal of the ohm: 2 mS is the conductance of 500 Ω. All units below convert through the siemens (S).',
    quickTips: ['1 S = 1,000 mS, and 1 mS = 1,000 µS.', 'Conductance is 1/resistance: 1 kΩ is 1 mS.', 'The mho is the old name of the siemens: 1 mho = 1 S.'],
    useCases: ['Converting between resistance and conductance in circuit analysis.', 'Reading transconductance in mS.', 'Converting sensor conductance between µS and nS.'],
    seo: {
      title: 'Conductance Converter (S, mS, µS, nS, mho)',
      description: 'Convert electrical conductance between siemens, millisiemens, microsiemens and nanosiemens; the mho is the same as the siemens.',
      keywords: ['siemens to millisiemens', 'ms to us conductance', 'mho to siemens', 'conductance converter', 'siemens converter'],
    },
    faq: [
      {
        question: 'Is a siemens the same as a mho?',
        answer: 'Yes. The mho (ohm spelled backwards) is the older name; NIST lists 1 mho = 1 S exactly.',
      },
      {
        question: 'How do I turn resistance into conductance?',
        answer: 'Take the reciprocal: G = 1/R. 1 Ω is 1 S, 1 kΩ is 1 mS and 1 MΩ is 1 µS.',
      },
    ],
  },
  'Electrical Conductivity': {
    title: 'Electrical Conductivity Converter (µS/cm, mS/cm, dS/m)',
    heroTagline: 'Convert µS/cm, mS/cm, dS/m and S/m.',
    description: 'Electrical conductivity is how well a material carries current per unit length and area. Water quality, hydroponics and soil salinity each use their own unit; this page converts between them.',
    intro: 'Water meters read in microsiemens per centimeter (µS/cm) or millisiemens per centimeter (mS/cm), soil salinity is reported in decisiemens per meter (dS/m), and physics uses the SI siemens per meter (S/m). 1 dS/m and 1 mS/cm are the same value. All units below convert through the siemens per meter (S/m).',
    quickTips: ['1 mS/cm = 1,000 µS/cm = 1 dS/m.', '1 S/m = 10 mS/cm = 10,000 µS/cm.', 'µS/cm was once written µmho/cm: the same unit.'],
    useCases: ['Converting water and nutrient solution readings between µS/cm and mS/cm.', 'Comparing soil salinity in dS/m with lab results in mS/cm.', 'Putting meter readings into S/m for calculations.'],
    seo: {
      title: 'Conductivity Converter (µS/cm, mS/cm, dS/m, S/m)',
      description: 'Convert electrical conductivity between microsiemens per centimeter, millisiemens per centimeter, decisiemens per meter and siemens per meter.',
      keywords: ['us/cm to ms/cm', 'ms/cm to us/cm', 'ds/m to ms/cm', 'conductivity converter', 'ec converter', 's/m to us/cm'],
    },
    faq: [
      {
        question: 'How do I convert µS/cm to mS/cm?',
        answer: 'Divide by 1,000: 1,500 µS/cm is 1.5 mS/cm. Multiply mS/cm by 1,000 to get µS/cm.',
      },
      {
        question: 'Is dS/m the same as mS/cm?',
        answer: 'Yes. Both are 0.1 S/m, so a soil reading of 4 dS/m is 4 mS/cm, or 4,000 µS/cm.',
      },
    ],
  },
  'Magnetic Flux Density': {
    title: 'Magnetic Flux Density Converter (Tesla, Gauss)',
    heroTagline: 'Convert tesla, gauss, millitesla, microtesla and milligauss.',
    description: 'Magnetic flux density (the B field) is what a magnetometer, a gaussmeter or an EMF meter reads. This page converts between the SI tesla and the CGS gauss and their fractions.',
    intro: 'MRI scanners and lab magnets are rated in tesla (T), permanent magnets in gauss (G) or kilogauss (kG), the Earth’s field in microtesla (µT) or nanotesla (nT), and EMF exposure in milligauss (mG). One tesla is 10,000 gauss exactly. All units below convert through the tesla (T).',
    quickTips: ['1 T = 10,000 G, and 1 mT = 10 G.', '1 µT = 10 mG: an EMF reading of 2 mG is 0.2 µT.', 'A capital G alone is the gauss and a lowercase g the gram; T is the tesla and t the tonne.'],
    useCases: ['Converting magnet and MRI field strengths between T and G.', 'Reading EMF meter results in mG or µT.', 'Working with geomagnetic data in nT.'],
    seo: {
      title: 'Tesla to Gauss Converter (T, G, mT, µT, mG)',
      description: 'Convert magnetic flux density between tesla, gauss, kilogauss, millitesla, microtesla, nanotesla and milligauss, with 1 T = 10,000 G exactly.',
      keywords: ['tesla to gauss', 'gauss to tesla', 'mg to ut', 'milligauss to microtesla', 'magnetic field converter', 'mt to gauss'],
    },
    faq: [
      {
        question: 'How many gauss are in a tesla?',
        answer: 'Exactly 10,000. So a 1.5 T MRI scanner is 15,000 G, and a 3,000 G magnet is 0.3 T.',
      },
      {
        question: 'How do I convert milligauss to microtesla?',
        answer: 'Divide by 10: 1 mG = 0.1 µT, so 5 mG is 0.5 µT and 1 µT is 10 mG.',
      },
    ],
  },
  'Magnetic Field Strength': {
    title: 'Magnetic Field Strength Converter (Oe, A/m, kA/m)',
    heroTagline: 'Convert oersted, amperes per meter and kiloamperes per meter.',
    description: 'Magnetic field strength (the H field) is set by the currents that produce a field. Magnet data sheets give coercivity in oersted or kA/m; this page converts between them and the SI ampere per meter.',
    intro: 'Permanent magnet coercivity is given in kilo-oersted (kOe) or kiloamperes per meter (kA/m), and electromagnet and coil fields in amperes per meter (A/m), the SI unit. One oersted is 1,000/(4π) A/m, about 79.577 A/m. All units below convert through the ampere per meter (A/m).',
    quickTips: ['1 Oe = 1,000/(4π) A/m ≈ 79.577 A/m.', '1 kA/m ≈ 12.566 Oe (4π), so 1 kOe ≈ 79.577 kA/m.', 'In air a field of 1 Oe goes with a flux density of very nearly 1 G (0.1 mT).'],
    useCases: ['Comparing magnet coercivity in kOe and kA/m.', 'Converting coil field calculations between A/m and Oe.', 'Reading older magnetics literature in oersted.'],
    seo: {
      title: 'Oersted to A/m Converter (Magnetic Field Strength)',
      description: 'Convert magnetic field strength between oersted, amperes per meter and kiloamperes per meter, with 1 Oe = 1,000/(4π) A/m.',
      keywords: ['oersted to a/m', 'a/m to oersted', 'koe to ka/m', 'ka/m to oe', 'magnetic field strength converter'],
    },
    faq: [
      {
        question: 'How many amperes per meter is one oersted?',
        answer: 'Exactly 1,000/(4π) A/m, about 79.577 A/m. So 10 kOe of coercivity is about 795.8 kA/m.',
      },
      {
        question: 'What is the difference between oersted and gauss?',
        answer: 'The oersted measures field strength H and the gauss flux density B. In air they are nearly equal in number (1 Oe goes with about 1 G); inside magnetic materials they differ.',
      },
    ],
  },
  'Magnetic Flux': {
    title: 'Magnetic Flux Converter (Weber, Maxwell)',
    heroTagline: 'Convert webers, milliwebers, microwebers and maxwells.',
    description: 'Magnetic flux is flux density times area: the total field through a surface such as a coil. This page converts between the SI weber and the CGS maxwell.',
    intro: 'Transformer and motor design works in webers (Wb) and milliwebers (mWb), fluxmeters and magnet testing in microwebers (µWb) or maxwells (Mx). One weber is one volt-second, and one tesla is one weber per square meter. All units below convert through the weber (Wb).',
    quickTips: ['1 Wb = 10⁸ Mx, and 1 µWb = 100 Mx.', '1 Wb = 1 V·s; 1 Wb spread over 1 m² is 1 T.', 'Mx is the maxwell; the M is not mega.'],
    useCases: ['Converting fluxmeter readings between µWb and Mx.', 'Working with flux in transformer and motor calculations.', 'Reading older magnetics literature in maxwells.'],
    seo: {
      title: 'Weber to Maxwell Converter (Magnetic Flux)',
      description: 'Convert magnetic flux between webers, milliwebers, microwebers and maxwells, with 1 Wb = 10⁸ Mx exactly.',
      keywords: ['weber to maxwell', 'maxwell to weber', 'mx to uwb', 'magnetic flux converter', 'weber converter'],
    },
    faq: [
      {
        question: 'How many maxwells are in a weber?',
        answer: 'Exactly 10⁸ (100,000,000): NIST lists 1 Mx = 10⁻⁸ Wb. So 1 µWb is 100 Mx.',
      },
      {
        question: 'How is magnetic flux related to flux density?',
        answer: 'Flux is flux density times the area it passes through: 1 T over 1 m² is 1 Wb, and 1 G over 1 cm² is 1 Mx.',
      },
    ],
  },
  'Luminance': {
    title: 'Luminance Converter (Nits, cd/m², Foot-lamberts)',
    heroTagline: 'Convert nits (cd/m²), foot-lamberts, candelas per square foot and stilbs.',
    description: 'Luminance is how bright a surface looks: the light it emits or reflects per unit area in a direction. Screens are rated in nits (cd/m²), cinema screens in foot-lamberts; this page converts between them.',
    intro: 'Phone, monitor and TV brightness is quoted in nits, the everyday name for candelas per square meter (cd/m²); cinema projection uses foot-lamberts (fL); US lighting texts use candelas per square foot or inch; the stilb and lambert are older CGS units. All units below convert through the candela per square meter (cd/m²).',
    quickTips: ['1 nit = 1 cd/m², and 1 fL ≈ 3.426 cd/m².', 'A foot-lambert is 1/π candela per square foot, so 14 fL is about 48 cd/m².', '1 stilb = 10,000 cd/m², and 1 lambert = 10⁴/π ≈ 3,183 cd/m².'],
    useCases: ['Comparing screen brightness specs in nits.', 'Converting cinema screen luminance between fL and cd/m².', 'Reading photometry data in cd/ft², cd/in² or stilbs.'],
    seo: {
      title: 'Nits to Foot-lamberts Converter (Luminance)',
      description: 'Convert luminance between nits (cd/m²), foot-lamberts, candelas per square foot and inch, lamberts and stilbs.',
      keywords: ['nits to foot lamberts', 'foot lamberts to nits', 'cd/m2 to fl', 'luminance converter', 'nits converter'],
    },
    faq: [
      {
        question: 'What is a nit?',
        answer: 'An everyday name for the candela per square meter (cd/m²), the SI unit of luminance. A 1,000-nit display has a peak luminance of 1,000 cd/m².',
      },
      {
        question: 'How many nits is a foot-lambert?',
        answer: 'About 3.426 cd/m²: a foot-lambert is 1/π candela per square foot, and a square foot is 0.3048² m². So 14 fL is about 48 nits.',
      },
    ],
  },
  'Radioactivity': {
    title: 'Radioactivity Converter (Bq, Ci, dpm)',
    heroTagline: 'Convert becquerels, curies, millicuries and disintegrations per minute.',
    description: 'Radioactivity (activity) is the number of nuclear decays per second in a radioactive source. This page converts between the SI becquerel, the curie and its fractions, and disintegrations per minute.',
    intro: 'Nuclear medicine doses and lab sources are given in millicuries (mCi) or megabecquerels (MBq), sealed sources in curies (Ci) or gigabecquerels (GBq), environmental samples in becquerels (Bq) or picocuries (pCi), and lab counts in disintegrations per minute (dpm). One becquerel is one decay per second. All units below convert through the becquerel (Bq).',
    quickTips: ['1 Ci = 3.7 × 10¹⁰ Bq = 37 GBq exactly.', '1 mCi = 37 MBq, so a 10 mCi dose is 370 MBq.', '1 Bq = 60 dpm, and 1 pCi = 0.037 Bq = 2.22 dpm.'],
    useCases: ['Converting nuclear medicine doses between mCi and MBq.', 'Reading source activities in Ci, GBq and TBq.', 'Turning lab counts in dpm into becquerels.'],
    seo: {
      title: 'Radioactivity Converter (Becquerel, Curie, mCi, MBq)',
      description: 'Convert radioactivity between becquerels, kilo- to terabecquerels, curies, milli- to picocuries and disintegrations per minute, with 1 Ci = 3.7 × 10¹⁰ Bq exactly.',
      keywords: ['mci to mbq', 'mbq to mci', 'curie to becquerel', 'bq to pci', 'radioactivity converter', 'ci to gbq'],
    },
    faq: [
      {
        question: 'How many becquerels are in a curie?',
        answer: 'Exactly 3.7 × 10¹⁰ (37 billion): 1 Ci = 37 GBq, 1 mCi = 37 MBq and 1 µCi = 37 kBq.',
      },
      {
        question: 'What is a becquerel?',
        answer: 'The SI unit of activity: one radioactive decay per second (Bq = s⁻¹). In disintegrations per minute that is 60 dpm.',
      },
    ],
  },
  'Absorbed Dose': {
    title: 'Absorbed Dose Converter (Gray, Rad)',
    heroTagline: 'Convert grays, centigrays, milligrays and rads.',
    description: 'Absorbed dose is the energy ionizing radiation deposits per kilogram of matter. This page converts between the SI gray and its fractions and the older rad.',
    intro: 'Radiotherapy plans are written in grays (Gy) or centigrays (cGy), imaging doses in milligrays (mGy) or micrograys (µGy), and older US texts use the rad and millirad. One gray is one joule per kilogram, and the rad is exactly one centigray. All units below convert through the gray (Gy).',
    quickTips: ['1 Gy = 100 rad, and 1 rad = 1 cGy exactly.', '1 mGy = 100 mrad.', 'rad on its own is the angle unit, the radian; "5 rad to Gy" reads it as the dose.'],
    useCases: ['Converting radiotherapy doses between Gy, cGy and rad.', 'Reading imaging doses in mGy and µGy.', 'Translating older literature in rads and millirads.'],
    seo: {
      title: 'Gray to Rad Converter (Absorbed Dose)',
      description: 'Convert absorbed radiation dose between grays, centigrays, milligrays, micrograys, rads and millirads, with 1 Gy = 100 rad exactly.',
      keywords: ['gray to rad', 'rad to gray', 'cgy to gy', 'mgy to mrad', 'absorbed dose converter'],
    },
    faq: [
      {
        question: 'How many rads are in a gray?',
        answer: 'Exactly 100. NIST lists the rad as 10⁻² Gy, so 1 rad = 1 cGy and 1 mGy = 100 mrad.',
      },
      {
        question: 'What is the difference between a gray and a sievert?',
        answer: 'Both are joules per kilogram. The gray measures the energy absorbed; the sievert weights it for the type of radiation and tissue to express the biological effect, so they are converted separately.',
      },
    ],
  },
  'Equivalent Dose': {
    title: 'Equivalent Dose Converter (Sievert, Rem)',
    heroTagline: 'Convert sieverts, millisieverts, microsieverts, rem and millirem.',
    description: 'Equivalent (and effective) dose expresses the biological effect of radiation. This page converts between the SI sievert and its fractions and the rem used in US regulations.',
    intro: 'Radiation protection works in millisieverts (mSv) and microsieverts (µSv) internationally and in rem and millirem (mrem) in US regulations. One sievert is one joule per kilogram, weighted for the radiation and tissue; one rem is exactly 0.01 Sv. All units below convert through the sievert (Sv).',
    quickTips: ['1 Sv = 100 rem, and 1 mSv = 100 mrem.', '1 mrem = 10 µSv.', 'The rem has no separate plural: 5 rem, 50 millirem.'],
    useCases: ['Converting dose limits and reports between mSv and mrem.', 'Reading dosimeter results in µSv.', 'Comparing US and international radiation protection figures.'],
    seo: {
      title: 'Sievert to Rem Converter (mSv, µSv, mrem)',
      description: 'Convert equivalent radiation dose between sieverts, millisieverts, microsieverts, rem and millirem, with 1 Sv = 100 rem exactly.',
      keywords: ['msv to mrem', 'mrem to msv', 'sievert to rem', 'usv to msv', 'radiation dose converter'],
    },
    faq: [
      {
        question: 'How many millirem are in a millisievert?',
        answer: 'Exactly 100: NIST lists the rem as 10⁻² Sv. So 1 mSv = 100 mrem, and 1 mrem = 10 µSv.',
      },
      {
        question: 'Is a sievert the same as a gray?',
        answer: 'Both are joules per kilogram, but the sievert weights the absorbed dose (in grays) for how harmful the radiation and the exposed tissue are, so the two measure different quantities.',
      },
    ],
  },
  'Radiation Exposure': {
    title: 'Radiation Exposure Converter (Roentgen, C/kg)',
    heroTagline: 'Convert roentgens, milliroentgens, microroentgens and coulombs per kilogram.',
    description: 'Exposure measures how much x- or gamma-radiation ionizes air: the charge it frees per kilogram of air. This page converts between the roentgen and the SI coulomb per kilogram.',
    intro: 'Survey meters and older dosimetry give exposure in roentgens (R), milliroentgens (mR) or microroentgens (µR); the SI unit is the coulomb per kilogram (C/kg). One roentgen is exactly 2.58 × 10⁻⁴ C/kg. All units below convert through the coulomb per kilogram (C/kg).',
    quickTips: ['1 R = 2.58 × 10⁻⁴ C/kg exactly.', '1 C/kg is about 3,876 R.', '1 R = 1,000 mR = 1,000,000 µR.'],
    useCases: ['Converting survey meter readings between R, mR and µR.', 'Putting exposure figures into SI units (C/kg).', 'Reading older radiation protection documents.'],
    seo: {
      title: 'Roentgen to C/kg Converter (Radiation Exposure)',
      description: 'Convert radiation exposure between roentgens, milliroentgens, microroentgens and coulombs per kilogram, with 1 R = 2.58 × 10⁻⁴ C/kg exactly.',
      keywords: ['roentgen to c/kg', 'c/kg to roentgen', 'mr to ur', 'radiation exposure converter'],
    },
    faq: [
      {
        question: 'How many coulombs per kilogram is a roentgen?',
        answer: 'Exactly 2.58 × 10⁻⁴ C/kg, so 1 C/kg is about 3,876 R.',
      },
      {
        question: 'Is a roentgen a dose?',
        answer: 'No. The roentgen measures exposure: the ionization x- or gamma-rays produce in air. The absorbed dose (gray, rad) and the equivalent dose (sievert, rem) are separate quantities.',
      },
    ],
  },
  'Dose Rate': {
    title: 'Radiation Dose Rate Converter (µSv/h, mrem/h)',
    heroTagline: 'Convert microsieverts, millisieverts, rem and millirem per hour.',
    description: 'Dose rate is the equivalent dose received per hour, what a radiation meter or Geiger counter displays. This page converts between sieverts and rem per hour and their fractions.',
    intro: 'Radiation meters show dose rate in microsieverts per hour (µSv/h) or, in the US, millirem per hour (mrem/h); higher fields are given in millisieverts or rem per hour. One rem is exactly 0.01 Sv, so 1 mrem/h is 10 µSv/h. All units below convert through the sievert per hour (Sv/h).',
    quickTips: ['1 µSv/h = 0.1 mrem/h, and 1 mrem/h = 10 µSv/h.', '1 mSv/h = 1,000 µSv/h.', 'Multiply a rate by the time spent to get the dose: 2 µSv/h for 5 hours is 10 µSv.'],
    useCases: ['Converting Geiger counter readings between µSv/h and mrem/h.', 'Comparing radiation levels reported in SI and US units.', 'Working out doses from rates and exposure times.'],
    seo: {
      title: 'µSv/h to mrem/h Converter (Radiation Dose Rate)',
      description: 'Convert radiation dose rate between µSv/h, mSv/h, Sv/h, mrem/h and rem/h, with 1 mrem/h = 10 µSv/h exactly.',
      keywords: ['usv/h to mrem/h', 'mrem/h to usv/h', 'msv/h to usv/h', 'dose rate converter', 'geiger counter units'],
    },
    faq: [
      {
        question: 'How do I convert µSv/h to mrem/h?',
        answer: 'Divide by 10: 1 µSv/h = 0.1 mrem/h, because 1 mrem = 10 µSv. So 0.5 µSv/h is 0.05 mrem/h.',
      },
      {
        question: 'How do I get a dose from a dose rate?',
        answer: 'Multiply by the time: 3 µSv/h for 4 hours is 12 µSv.',
      },
    ],
  },
  'Amount of Substance': {
    title: 'Moles Converter (mol, mmol, µmol, lb-mol)',
    heroTagline: 'Convert moles, millimoles, micromoles, kilomoles and pound-moles.',
    description: 'The mole counts elementary entities (atoms, molecules, ions): exactly 6.022 140 76 × 10²³ of them. This page converts between the mole, its SI multiples and the pound-mole of US chemical engineering.',
    intro: 'Lab chemistry works in moles (mol), millimoles (mmol), micromoles (µmol) and nanomoles (nmol); process engineering uses kilomoles (kmol) and, in the US, pound-moles (lb-mol). A pound-mole is 453.592 37 mol, the pound being 453.592 37 g. All units below convert through the mole (mol).',
    quickTips: ['1 mol = 1,000 mmol = 1,000,000 µmol.', '1 lb-mol = 453.59237 mol, and 1 kmol ≈ 2.2046 lb-mol.', 'Converting moles to grams needs the molar mass of the substance.'],
    useCases: ['Scaling reagent amounts between mol, mmol and µmol.', 'Converting process flows between kmol and lb-mol.', 'Checking the size of a mole in entities (Avogadro number).'],
    seo: {
      title: 'Moles Converter (mol to mmol, kmol to lb-mol)',
      description: 'Convert amount of substance between moles, millimoles, micromoles, nanomoles, kilomoles and pound-moles, with 1 lb-mol = 453.59237 mol.',
      keywords: ['mol to mmol', 'mmol to mol', 'umol to mmol', 'lbmol to kmol', 'moles converter'],
    },
    faq: [
      {
        question: 'How many millimoles are in a mole?',
        answer: '1 mol = 1,000 mmol, so 0.25 mol is 250 mmol, and 1 mmol = 1,000 µmol.',
      },
      {
        question: 'How do I convert moles to grams?',
        answer: 'Multiply by the substance’s molar mass in g/mol: 2 mol of water (18.015 g/mol) is about 36.03 g. That depends on the substance, so it isn’t a fixed unit conversion.',
      },
    ],
  },
  'Molar Concentration': {
    title: 'Molar Concentration Converter (mol/L, mmol/L, µmol/L)',
    heroTagline: 'Convert mol/L, mmol/L, µmol/L, nmol/L and mol/m³.',
    description: 'Molar concentration (molarity) is the amount of a dissolved substance per volume of solution. This page converts between moles per liter, its fractions and the SI mole per cubic meter.',
    intro: 'Chemistry gives molarity in moles per liter (mol/L); clinical labs report many results in millimoles (mmol/L), micromoles (µmol/L) or nanomoles per liter (nmol/L); the SI unit is the mole per cubic meter (mol/m³), the same size as mmol/L. All units below convert through the mole per cubic meter (mol/m³).',
    quickTips: ['1 mol/L = 1,000 mmol/L = 1,000 mol/m³.', '1 mmol/L = 1 mol/m³ = 1,000 µmol/L.', 'mmol/L to mg/dL needs the substance’s molar mass: it is a different quantity.'],
    useCases: ['Converting lab results between mmol/L, µmol/L and nmol/L.', 'Preparing solutions from molarities in mol/L.', 'Putting concentrations into SI units (mol/m³).'],
    seo: {
      title: 'Molar Concentration Converter (mol/L, mmol/L, µmol/L)',
      description: 'Convert molar concentration between mol/L, mmol/L, µmol/L, nmol/L and mol/m³.',
      keywords: ['mmol/l to umol/l', 'umol/l to nmol/l', 'mol/l to mmol/l', 'molarity converter', 'molar concentration converter'],
    },
    faq: [
      {
        question: 'How do I convert mmol/L to µmol/L?',
        answer: 'Multiply by 1,000: 0.8 mmol/L is 800 µmol/L. Divide µmol/L by 1,000 to get mmol/L.',
      },
      {
        question: 'Can I convert mmol/L to mg/dL here?',
        answer: 'Not as a plain unit conversion: it needs the substance’s molar mass. For glucose (180.16 g/mol), 1 mmol/L is about 18.0 mg/dL; for other substances the factor differs.',
      },
    ],
  },
  'Mass Concentration': {
    title: 'Mass Concentration Converter (mg/dL, mg/L, g/L)',
    heroTagline: 'Convert mg/dL, mg/L, g/dL, g/L, µg/L and ng/mL.',
    description: 'Mass concentration is the mass of a dissolved substance per volume of solution. Lab reports, water analyses and drug levels each use their own units; this page converts between them.',
    intro: 'US lab reports give many results in milligrams per deciliter (mg/dL) or grams per deciliter (g/dL); much of the world reports g/L or mg/L; water analyses use mg/L and µg/L; drug and hormone levels use ng/mL. 1 ng/mL is the same as 1 µg/L. All units below convert through the gram per liter (g/L).',
    quickTips: ['1 g/dL = 10 g/L, and 1 mg/dL = 10 mg/L.', '1 g/L = 1,000 mg/L, and 1 ng/mL = 1 µg/L.', 'mg/dL to mmol/L needs the molar mass: it is a molar concentration.'],
    useCases: ['Converting lab results between US (mg/dL, g/dL) and SI-style (mg/L, g/L) units.', 'Reading water quality limits in mg/L and µg/L.', 'Converting drug and hormone levels in ng/mL.'],
    seo: {
      title: 'mg/dL to mg/L Converter (Mass Concentration)',
      description: 'Convert mass concentration between mg/dL, mg/L, g/dL, g/L, µg/L and ng/mL.',
      keywords: ['mg/dl to mg/l', 'g/dl to g/l', 'mg/l to ug/l', 'ng/ml to ug/l', 'mass concentration converter'],
    },
    faq: [
      {
        question: 'How do I convert mg/dL to mg/L?',
        answer: 'Multiply by 10, because a deciliter is 0.1 L: 90 mg/dL is 900 mg/L. Divide mg/L by 10 to get mg/dL.',
      },
      {
        question: 'How is mass concentration different from density?',
        answer: 'Both are mass per volume (kg/m³), but density is the mass of the material itself, while mass concentration is the mass of a substance dissolved in it.',
      },
    ],
  },
};

const categoryInfoMap: Record<UnitCategory, CategoryInfo> = Object.fromEntries(
  (Object.entries(baseCategoryInfo) as Array<[UnitCategory, Omit<CategoryInfo, 'category' | 'slug'>]>).map(
    ([category, info]) => [
      category,
      {
        category,
        slug: getCategorySlug(category),
        ...info,
      },
    ],
  ),
) as Record<UnitCategory, CategoryInfo>;


export const categoryInfoList: CategoryInfo[] = Object.values(categoryInfoMap);

export function getCategoryInfo(category: UnitCategory): CategoryInfo {
  return categoryInfoMap[category];
}

export function getCategoryInfoBySlug(slug: string): CategoryInfo | undefined {
  const category = getCategoryBySlug(slug);
  return category && categoryInfoMap[category];
}

