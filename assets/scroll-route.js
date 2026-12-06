(() => {
  const route = document.querySelector('.scroll-route');
  const track = route.querySelector('.scroll-route__track');
  const trail = route.querySelector('.scroll-route__trail');
  const halo = route.querySelector('.scroll-route__halo');
  const head = route.querySelector('.scroll-route__head');
  const crossings = document.querySelectorAll('.clients__label, #path h2, #rnd h2, #contact h2');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const horizontalScrollWeight = 0.045;

  let length = 0;
  let top = 0;
  let bottom = 0;
  let position = 0;
  let frame = 0;
  let needsLayout = true;

  function layout() {
    const body = document.body.getBoundingClientRect();
    const narrow = matchMedia('(max-width: 640px)').matches;
    top = document.querySelector('.nav').offsetHeight + 20;
    bottom = body.height - 24;
    const content = document.querySelector('.hero').getBoundingClientRect();
    const left = Math.max(10, content.left - body.left - 20);
    const right = Math.min(body.width - 10, content.right - body.left + 20);
    let x = left;
    let path = `M ${x} ${top}`;
    for (const heading of crossings) {
      const end = heading.getBoundingClientRect().top - body.top - 10;
      const radius = narrow ? 20 : 26;
      const start = end - 2 * radius;
      const nextX = x === left ? right : left;
      const rightward = nextX > x;
      const direction = rightward ? 1 : -1;
      const acrossStart = x + direction * radius;
      const acrossEnd = nextX - direction * radius;

      path += ` V ${start}
        A ${radius} ${radius} 0 0 ${rightward ? 0 : 1} ${acrossStart} ${start + radius}
        H ${acrossEnd}
        A ${radius} ${radius} 0 0 ${rightward ? 1 : 0} ${nextX} ${end}`;
      x = nextX;
    }
    path += ` V ${bottom}`;

    track.setAttribute('d', path);
    trail.setAttribute('d', path);
    length = track.getTotalLength();
    trail.style.strokeDasharray = `${length} ${length}`;
    halo.setAttribute('r', narrow ? 5 : 6);
    head.setAttribute('r', narrow ? 2.5 : 3.25);
  }

  // Give horizontal segments scroll distance even though their height stays fixed.
  function distanceAt(progress) {
    if (progress === 0) return 0;
    if (progress === 1) return length;
    const target = top + (bottom - top + length * horizontalScrollWeight) * progress;
    let low = 0;
    let high = length;
    while (high - low > 0.25) {
      const middle = (low + high) / 2;
      const scrollPosition = track.getPointAtLength(middle).y + middle * horizontalScrollWeight;
      if (scrollPosition < target) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  }

  function render() {
    frame = 0;
    if (motion.matches) return;

    const page = document.scrollingElement;
    const maxScroll = Math.max(1, page.scrollHeight - page.clientHeight);
    const progress = Math.max(0, Math.min(1, page.scrollTop / maxScroll));
    const snap = needsLayout;
    if (snap) {
      layout();
      needsLayout = false;
    }

    // Keep the head in view at both ends of the page, including its initial position.
    const target = distanceAt(progress);
    position = snap || Math.abs(target - position) < 0.5
      ? target
      : position + (target - position) * 0.24;

    const point = track.getPointAtLength(position);
    trail.style.strokeDashoffset = length - position;
    for (const circle of [halo, head]) {
      circle.setAttribute('cx', point.x);
      circle.setAttribute('cy', point.y);
    }
    route.dataset.ready = '';
    if (position !== target) schedule();
  }

  function schedule() {
    if (!frame && !motion.matches) frame = requestAnimationFrame(render);
  }

  function invalidate() {
    needsLayout = true;
    schedule();
  }

  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', invalidate);
  addEventListener('pageshow', invalidate);
  motion.addEventListener('change', invalidate);
  new ResizeObserver(invalidate).observe(document.querySelector('main'));
  schedule();
})();
