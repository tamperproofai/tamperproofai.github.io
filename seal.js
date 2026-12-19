(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const sources = Array.from(document.querySelectorAll(".seal-inner"));
  if (!sources.length) return;

  function animateSeal(source, baseDelay) {
    const namespace = source.namespaceURI;
    const group = document.createElementNS(namespace, "g");
    group.setAttribute("transform", source.getAttribute("transform"));
    source.after(group);

    const drawings = source.getAttribute("d").match(/M[^M]+/g);
    const strokes = drawings.map((drawing, index) => {
      const path = source.cloneNode();
      path.setAttribute("class", "seal-stroke");
      path.removeAttribute("transform");
      path.removeAttribute("pathLength");
      path.setAttribute("d", drawing.trim());
      group.append(path);

      const length = path.getTotalLength();
      if (!length) {
        path.remove();
        return null;
      }

      path.style.strokeDasharray = `${length} ${length}`;
      path.style.strokeDashoffset = length;
      path.style.visibility = "hidden";

      const spark = document.createElementNS(namespace, "circle");
      spark.setAttribute("class", "seal-spark");
      spark.setAttribute("r", "3.2");
      spark.style.visibility = "hidden";
      group.append(spark);

      return { path, spark, length, delay: baseDelay + index * 75 };
    }).filter(Boolean);
    source.remove();

    const longest = Math.max(...strokes.map(({ length }) => length));
    let started;

    function draw(now) {
      started ??= now;
      let running = false;
      for (const stroke of strokes) {
        if (stroke.done) continue;
        const { path, spark, length, delay } = stroke;
        const progress = (now - started - delay) / (180 + 520 * length / longest);
        if (progress >= 1) {
          path.style.removeProperty("stroke-dasharray");
          path.style.removeProperty("stroke-dashoffset");
          path.style.visibility = "visible";
          spark.remove();
          stroke.done = true;
          continue;
        }
        running = true;
        if (progress <= 0) continue;

        const drawn = progress * length;
        const point = path.getPointAtLength(drawn);
        path.style.strokeDashoffset = length - drawn;
        path.style.visibility = "visible";
        spark.setAttribute("cx", point.x);
        spark.setAttribute("cy", point.y);
        spark.style.visibility = "visible";
      }
      if (running) requestAnimationFrame(draw);
    }

    requestAnimationFrame(draw);
  }

  sources.forEach((src, i) => animateSeal(src, i === 0 ? 120 : 280));
})();
