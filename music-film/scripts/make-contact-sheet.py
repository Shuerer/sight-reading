from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

out = Path(__file__).resolve().parent.parent / "out"
thumb_w, thumb_h, header, gap = 480, 270, 34, 12
sheet = Image.new("RGB", (gap + 4 * (thumb_w + gap), gap + 2 * (thumb_h + header + gap)), "#183f40")
draw = ImageDraw.Draw(sheet)
times = ["06s · opening", "15s · sound", "30s · keys", "44s · staff", "60s · clefs", "76.5s · rhythm", "95s · melody", "104s · outro"]
for i, label in enumerate(times):
    image = Image.open(out / f"review-{i+1:02}.png").convert("RGB")
    image = image.resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
    x = gap + (i % 4) * (thumb_w + gap)
    y = gap + (i // 4) * (thumb_h + header + gap)
    draw.text((x + 5, y + 8), label, fill="#f4ecdc", font=ImageFont.load_default())
    sheet.paste(image, (x, y + header))
sheet.save(out / "review-contact-sheet.jpg", quality=91)
print((out / "review-contact-sheet.jpg").resolve())
