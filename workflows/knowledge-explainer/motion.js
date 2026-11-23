// HyperFrames 通过同一条暂停时间轴定位任意帧。
const root = document.querySelector("#explainer");
const timeline = gsap.timeline({paused: true});

for (const scene of root.querySelectorAll(".scene")) {
  const start = Number(scene.dataset.start);
  const duration = Number(scene.dataset.duration);
  const title = scene.querySelector("h1");
  if (title) {
    timeline.from(title, {opacity: 0.7, y: 10, duration: 0.24, ease: "power2.out"}, start);
  }
  const picture = scene.querySelector(".story-picture");
  if (picture) {
    const scale = Number(picture.dataset.scale);
    timeline.fromTo(picture, {scale}, {scale: scale + 0.073, duration, ease: "sine.inOut"}, start);
  }
  const steps = [...scene.querySelectorAll(".step")];
  const bar = scene.querySelector(".process-progress b");
  for (const [index, step] of steps.entries()) {
    const at = Number(step.dataset.reveal);
    const arrow = step.querySelector(".step-arrow");
    timeline.from(step, {
      opacity: 0, y: 18, duration: 0.28, ease: "power3.out",
    }, Math.max(start, at - 0.16));
    if (arrow) {
      timeline.from(arrow, {scaleX: 0, duration: 0.26, ease: "power2.out"}, at);
    }
    timeline.to(bar, {width: `${100 * (index + 1) / steps.length}%`, duration: 0.32}, at);
    timeline.fromTo(step, {borderColor: "#a4efae"}, {
      borderColor: "#5c8165", duration: 0.6, ease: "power2.out",
    }, at);
  }
}
timeline.to({}, {duration: Number(root.dataset.duration)}, 0);
window.__timelines = window.__timelines || {};
window.__timelines["explainer"] = timeline;
