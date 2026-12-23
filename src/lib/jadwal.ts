type Schedule = {
  shoot_date: string | null;
  shoot_time: string | null;
  shoot_end: string | null;
};

const day = 86400000;

// Treat date and time as local clock values, independent of the device timezone.
export function nearbyDates(date: string) {
  const base = Date.parse(date);
  return [-1, 0, 1].map(offset => new Date(base + offset * day).toISOString().slice(0, 10));
}

function interval(job: Schedule) {
  if (!job.shoot_date) return null;
  const midnight = Date.parse(job.shoot_date);
  if (!job.shoot_time) return [midnight, midnight + day];
  function at(time: string) {
    const [hour, minute] = time.split(':').map(Number);
    return midnight + (hour * 60 + minute) * 60000;
  }
  const start = at(job.shoot_time);
  const end = job.shoot_end ? at(job.shoot_end) : start + 7200000;
  return [start, end <= start ? end + day : end];
}

export function overlaps(a: Schedule, b: Schedule) {
  const x = interval(a);
  const y = interval(b);
  return !!x && !!y && x[0] < y[1] && y[0] < x[1];
}

export function describeShoot(job: Schedule & { title: string }) {
  const date = job.shoot_date?.split('-').reverse().join('/');
  const start = job.shoot_time?.slice(0, 5);
  const end = job.shoot_end?.slice(0, 5);
  const hours = !start ? 'jam belum ditentukan' : !end ? start + ' (2 jam)'
    : start + '–' + end + (end <= start ? ' (+1 hari)' : '');
  return job.title + ' · ' + date + ' · ' + hours;
}
