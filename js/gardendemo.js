// Opt-in geometry demonstration. The entry's explanation stays readable without JS.
import { cube, rotate, project } from "./geometry.js";

for (const demo of document.querySelectorAll("[data-garden-demo]")) {
  function initialize() {
    if (!demo.open) return;
    demo.removeEventListener("toggle", initialize);
    const controls = demo.querySelector("[data-garden-rotate]");
    const slider = controls.querySelector("input");
    const canvas = demo.querySelector("canvas");
    const context = canvas.getContext("2d");
    if (!context) return;
    const { vertices, edges } = cube();
    function draw() {
      const points = vertices.map((vertex) => project(rotate(vertex, 0.35, Number(slider.value) * Math.PI / 180), 160, 90, 46));
      context.clearRect(0, 0, 320, 180);
      context.strokeStyle = getComputedStyle(demo).color;
      context.beginPath();
      for (const [a, b] of edges) {
        context.moveTo(...points[a]);
        context.lineTo(...points[b]);
      }
      context.stroke();
    }
    slider.addEventListener("input", draw);
    slider.addEventListener("focus", draw);
    controls.hidden = false;
    draw();
  }
  demo.addEventListener("toggle", initialize);
  initialize();
}
