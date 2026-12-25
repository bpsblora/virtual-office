// Only the temporary Wi-Fi version reports aggregate metrics to its own origin.
(() => {
  const report = document.createElement("button");
  report.textContent = "Hasil uji HP";
  document.getElementById("more-menu").append(report);
  const samples = [];
  report.onclick = () => alert(samples.join("\n") || "Tunggu hingga kantor siap.");
  const transmit = location.protocol === "http:" && location.search === "?demo"
    ? window.fetch.bind(window) : null;
  const send = (kind, value = 0) => {
    const data = kind + "-" + innerWidth + "x" + innerHeight + "-" + Math.round(value);
    if (kind === "ready" || kind === "sample")
      samples.push(innerWidth + " × " + innerHeight + " · " + Math.round(value) +
        (kind === "ready" ? " ms waktu muat" : " fps"));
    if (transmit) transmit("./measure?" + data, { cache: "no-store" }).catch(() => {});
  };
  window.addEventListener("error", () => send("error"));
  window.addEventListener("unhandledrejection", () => send("error"));
  const labels = {
    "#joy": "stick", "#stage canvas": "map", "[data-floor]": "floor", "#admin-open": "editor",
    "#account": "profile", "#search": "search", ".camera-tools": "zoom", "#book": "book", "#release": "cancel",
  };
  const seen = new Set();
  document.addEventListener("pointerdown", e => {
    if (e.pointerType !== "touch") return;
    for (const [selector, label] of Object.entries(labels)) {
      if (!seen.has(label) && e.target.closest(selector)) {
        seen.add(label);
        send(label);
      }
    }
  }, true);
  let orientation = innerWidth > innerHeight;
  window.addEventListener("resize", () => {
    if (orientation === (innerWidth > innerHeight)) return;
    orientation = !orientation;
    send("rotate");
    sample();
  });
  let run = 0;
  function sample() {
    const id = ++run;
    let start, frames = 0;
    function tick(now) {
      if (id !== run || document.hidden) return;
      if (start === undefined) start = now;
      if (now - start >= 4000) send("sample", frames * 1000 / (now - start));
      else {
        frames++;
        requestAnimationFrame(tick);
      }
    }
    requestAnimationFrame(tick);
  }
  const observer = new MutationObserver(() => {
    if (!document.getElementById("load").hidden) return;
    observer.disconnect();
    send("ready", performance.now());
    sample();
  });
  observer.observe(document.getElementById("load"), { attributes: true, attributeFilter: ["hidden"] });
})();
