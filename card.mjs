// Compose an offline score card from the same local raster art used in the game.
export async function makeCard({
  asset,
  score,
  rounds,
  mode,
  summary,
  caption,
  language,
}) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  const [bg, logo, trophy, tile] = await Promise.all(
    ["bg", "logo", 6, 11].map(async (name) => {
      const image = new Image();
      image.src = asset(name);
      await image.decode();
      return image;
    }),
  );
  await document.fonts.load("600 64px Fred");
  const height = (bg.height * canvas.width) / bg.width;
  ctx.drawImage(bg, 0, (canvas.height - height) * 0.75, canvas.width, height);
  ctx.fillStyle = "rgba(5,8,66,.30)";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.drawImage(logo, 195, 36, 690, (690 * logo.height) / logo.width);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#080339";
  ctx.shadowBlur = 15;
  ctx.shadowOffsetY = 6;
  function label(text, y, size, color = "#fff") {
    ctx.font = "600 " + size + "px Fred, sans-serif";
    ctx.fillStyle = color;
    ctx.fillText(text, 540, y, 950);
  }
  label(mode, 542, 54, "#95ffff");
  label(score, 706, 186);
  label(summary, 858, 53);
  if (rounds) {
    const step = 840 / rounds.length;
    rounds.forEach((value, i) => {
      const x = 540 + (i - (rounds.length - 1) / 2) * step;
      ctx.globalAlpha = value === null ? 0.47 : 1;
      ctx.drawImage(tile, x - 74, 918, 148, 148);
      ctx.font = "600 45px Fred, sans-serif";
      ctx.fillStyle = value === 0 ? "#ffbbd2" : "#fff";
      ctx.fillText(value === null ? "–" : String(value), x, 992, 120);
    });
    ctx.globalAlpha = 1;
  } else ctx.drawImage(trophy, 475, 930, 130, 130);
  label(caption, 1130, 50, "#aeffff");
  label("varisco07.github.io/spin-square", 1266, 40);
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("PNG");
  return new File([blob], "Spin-Square-" + language + ".png", {
    type: "image/png",
  });
}
