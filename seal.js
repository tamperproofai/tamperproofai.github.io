(() => {
  const source = document.querySelector(".seal-inner");
  if (!source || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const namespace = source.namespaceURI;
  const group = document.createElementNS(namespace, "g");
  group.setAttribute("transform", source.getAttribute("transform"));

  // Each move command begins a separate pen stroke in the TikZ export.
  const strokes = source.getAttribute("d").match(/M[^M]+/g).map((drawing) => {
    const path = source.cloneNode();
    path.setAttribute("class", "seal-stroke");
    path.removeAttribute("transform");
    path.removeAttribute("pathLength");
    path.setAttribute("d", drawing.trim());
    group.append(path);
    return { path, length: path.getTotalLength() };
  }).filter(({ length }) => length > 0);

  const spark = document.createElementNS(namespace, "circle");
  spark.setAttribute("class", "seal-spark");
  spark.setAttribute("r", "2.4");
  spark.style.visibility = "hidden";
  group.append(spark);
  source.replaceWith(group);

  for (const { path, length } of strokes) {
    path.style.strokeDasharray = `${length} ${length}`;
    path.style.strokeDashoffset = length;
    path.style.visibility = "hidden";
  }

  const total = strokes.reduce((sum, stroke) => sum + stroke.length, 0);
  const delay = 400;
  const duration = 1550;
  let started;
  let active = 0;
  let completed = 0;

  function draw(now) {
    started ??= now;
    const progress = (now - started - delay) / duration;
    if (progress < 0) {
      requestAnimationFrame(draw);
      return;
    }
    const distance = Math.min(progress, 1) * total;
    while (active < strokes.length && distance >= completed + strokes[active].length) {
      const { path, length } = strokes[active++];
      path.style.removeProperty("stroke-dasharray");
      path.style.removeProperty("stroke-dashoffset");
      path.style.visibility = "visible";
      completed += length;
    }
    if (active === strokes.length) {
      spark.remove();
      return;
    }
    const { path, length } = strokes[active];
    const position = distance - completed;
    path.style.visibility = "visible";
    path.style.strokeDashoffset = length - position;
    const point = path.getPointAtLength(position);
    spark.setAttribute("cx", point.x);
    spark.setAttribute("cy", point.y);
    spark.style.visibility = "visible";
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
})();
