import { animate, fx } from "./feedback.mjs";
export async function rollColumns(columns, reels, reduced, cell, fast) {
  await Promise.all(
    columns.map(async (col, i) => {
      let old = col.innerHTML,
        final = [0, 1, 2].map((j) => cell(reels[3 * j + i])).join("");
      let ms = reduced ? 150 : fast ? 285 + 35 * i : 560 + 65 * i;
      if (!reduced) {
        col.innerHTML = final + old + final + old;
        await col.animate(
          [{ transform: "translateY(-300%)" }, { transform: "translateY(0)" }],
          { duration: ms, easing: "cubic-bezier(.44,0,.24,1)" },
        ).finished;
      } else await new Promise((r) => setTimeout(r, ms));
      col.innerHTML = final;
      fx("stop", 8);
    }),
  );
}
