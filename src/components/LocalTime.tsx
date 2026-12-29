import { useEffect, useState } from 'react';

import { HOME_BASE } from '#/constants.ts';

const { timeZone, city } = HOME_BASE;
const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone,
});
const hourFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  hourCycle: 'h23',
  timeZone,
});

const quipFor = (hour: number): string => {
  if (hour < 5) return 'I might still be trying to get a chip to meet timing.';
  if (hour < 9) return 'I might still be asleep.';
  if (hour < 12) return 'I’m probably in class.';
  if (hour < 14) return 'I’m probably grabbing lunch.';
  if (hour < 18) return 'I’m probably working on a project.';
  return 'I might be up late with a side project.';
};

/** "It's 8:05 pm in Waterloo", kept current */
const LocalTime = () => {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, []);

  // The prerendered page can't know the time; this holds its place
  if (!now) return <p>&nbsp;</p>;

  return (
    <p className="text-soft">
      It’s <time dateTime={now.toISOString()}>{timeFormat.format(now).toLowerCase()}</time> in{' '}
      {city}. {quipFor(Number(hourFormat.format(now)))}
    </p>
  );
};

export default LocalTime;
