import * as React from 'react';

import { N, T } from '@/i18n/components';
import { msg } from '@/i18n/translate';
import { CalculatorPage, CalculatorSection, Strong, calculatorMetadata } from '@/components/calculators/calculator-page';
import { TimeCalculator } from '@/components/calculators/time-calculator';
import { ClockTime } from '@/components/calculators/time-ui';
import { expectAnswer } from '@/lib/calculators/electrical';
import { SP330_TIME_UNITS } from '@/lib/calculators/sources';
import { addToClock, formatDurationClock, sumDurations, timeBetween, toSeconds as at } from '@/lib/calculators/time';

export const generateMetadata = calculatorMetadata('time', {
  title: msg('Time Calculator: Add and Subtract Hours, Minutes and Seconds'),
  description: msg(
    'Add or subtract times in hours, minutes and seconds, find the time between two clock times (overnight too), or add hours and minutes to a time of day.',
  ),
});

// 1:45:30 + 2:30:45, a night shift from 22:00 to 06:30, and 22:30 plus 3 hours.
const SUM = { first: { hours: 1, minutes: 45, seconds: 30 }, second: { hours: 2, minutes: 30, seconds: 45 } };
const sum = expectAnswer(sumDurations([{ sign: 1, ...SUM.first }, { sign: 1, ...SUM.second }]));
const NIGHT = { start: at(22), end: at(6, 30) };
const night = expectAnswer(timeBetween(NIGHT.start, NIGHT.end));
const LATER = { start: at(22, 30), add: at(3) };
const later = expectAnswer(addToClock(LATER.start, LATER.add));

const clock = ({ hours, minutes, seconds }: { hours: number; minutes: number; seconds: number }) => formatDurationClock(at(hours, minutes, seconds));
export default function TimeCalculatorPage() {
  return (
    <CalculatorPage
      slug="time"
      intro={
        <p>
          <T>
            Add up or subtract times in hours, minutes and seconds, find how long it is from one time of day to another, or see what
            time it will be after a number of hours and minutes.
          </T>
        </p>
      }
      calculator={<TimeCalculator />}
      faq={[
        {
          question: <T>How do I add hours and minutes?</T>,
          answer: (
            <p>
              <T>
                Add the seconds, minutes and hours separately, then carry: every 60 seconds make a minute and every 60 minutes an hour.
                1:45:30 + 2:30:45 is 3 hours, 75 minutes and 75 seconds, which carries to 4:16:15.
              </T>
            </p>
          ),
        },
        {
          question: <T>How do I turn minutes into decimal hours?</T>,
          answer: (
            <p>
              <T>Divide the minutes by 60: 45 minutes is 0.75 hours, so 7 hours 45 minutes is 7.75 hours. The calculator shows every result in decimal hours and in minutes too.</T>
            </p>
          ),
        },
        {
          question: <T>What if the end time is earlier than the start time?</T>,
          answer: (
            <p>
              <T>The calculator takes the end time as the next day, as for a night shift: 22:00 to 06:30 is 8 hours 30 minutes.</T>
            </p>
          ),
        },
      ]}
      sources={[SP330_TIME_UNITS]}
    >
      <CalculatorSection id="time-examples" title={msg('Worked examples')}>
        <ul className="space-y-2">
          <li>
            <T vars={{ first: <N>{clock(SUM.first)}</N>, second: <N>{clock(SUM.second)}</N>, sum: <Strong>{sum.clock}</Strong> }}>
              {'{first} + {second} = {sum}'}
            </T>
          </li>
          <li>
            <T
              vars={{
                start: <ClockTime seconds={NIGHT.start} />,
                end: <ClockTime seconds={NIGHT.end} />,
                duration: <Strong>{night.clock}</Strong>,
              }}
            >
              {'From {start} to {end} the next day: {duration}'}
            </T>
          </li>
          <li>
            <T
              vars={{
                start: <ClockTime seconds={LATER.start} />,
                duration: <N>{formatDurationClock(LATER.add)}</N>,
                end: <Strong><ClockTime seconds={later.time} /></Strong>,
              }}
            >
              {'{start} + {duration} = {end} the next day'}
            </T>
          </li>
        </ul>
      </CalculatorSection>
    </CalculatorPage>
  );
}
