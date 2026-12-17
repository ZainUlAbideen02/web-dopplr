"""Run from the repo root with the backend interpreter and ffmpeg path as argument."""
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
import torch

sys.path.insert(0, str(Path("backend").resolve()))
from app.pipeline.features import resize_normalize_rgb, motion_features

out = Path("frontend/public/motion")
sample = Path("backend/data/raw/ISAC-Gesture/gestures/0/P1-sss-0-1-lab-none-new-1.png")
artifact = Path("backend/artifacts/active_model.ts")
meta = json.loads(artifact.with_suffix(".json").read_text())
assert hashlib.sha256(artifact.read_bytes()).hexdigest() == meta["artifact_sha256"]
rgb = resize_normalize_rgb(str(sample))
features = motion_features(rgb)
with torch.inference_mode():
    scores = torch.jit.load(str(artifact), map_location="cpu").eval()(rgb[None]).softmax(1)[0].tolist()
winner = int(np.argmax(scores))
print(meta["model_version"], winner, max(scores))
ink, teal, ivory, dim, line = "#031211", "#00aebb", "#e8e4d3", "#9baaa1", "#164342"
font = ImageFont.truetype("arial.ttf", 29)
bold = ImageFont.truetype("arialbd.ttf", 34)
fps = 30
chapters = json.loads(Path("frontend/src/components/flow.json").read_text(encoding="utf-8"))


def ease(t):
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)


def heat(values):
    level = np.clip(values / (np.max(abs(values)) + 1e-8), -1, 1)
    colors = np.array([[0, 174, 187], [3, 18, 17], [232, 228, 211]])
    return Image.fromarray(np.stack([np.interp(level, [-.55, 0, .55], c)
                                     for c in colors.T], -1).astype("uint8"))


# Keep the uploaded RGB example intact. Only the derived maps use the site palette.
maps = [heat(v.numpy()).resize((348, 348)) for v in features]
source = Image.fromarray((rgb.permute(1, 2, 0).numpy()*255).astype("uint8")).resize((404, 404))
background = Image.new("RGB", (960, 600), ink)
dots = ImageDraw.Draw(background)
for x in range(16, 960, 24):
    for y in range(12, 600, 24):
        dots.point((x, y), "#296060")


def frame(step, t):
    im = background.copy()
    d = ImageDraw.Draw(im, "RGBA")

    def label(x, y, text, color=ivory, face=font):
        d.text((x, y), text, font=face, anchor="mm", fill=color)

    def scan(img, x, y):
        size = img.width
        im.paste(img, (x, y))
        pos = x + round(size*t)
        for offset in range(min(72, pos-x)):
            d.line((pos-offset, y, pos-offset, y+size), (0, 174, 187, 100-offset*100//72))
        d.line((pos, y, pos, y+size), ivory, 3)
        d.rounded_rectangle((x-8, y-8, x+size+8, y+size+8), 10, outline=teal, width=2)
        d.ellipse((pos-6, y-15, pos+6, y-3), ivory)

    if step == 0:
        scan(source, 278, 64)
        label(480, 527, "Time  →")
        label(148, 264, "Frequency ↑")
    elif step == 1:
        for k, img in enumerate(maps):
            scan(img, 86+440*k, 82)
            label(260+440*k, 498, ["Contrast", "Luminance"][k])
    elif step == 2:
        # Animated schematic, independent of measured activation values.
        phase = 4*t
        for i in range(4):
            x = 132+i*174
            for j in range(7):
                y = 82+j*60
                for k in range(max(0,j-1), min(7,j+2)):
                    end = 82+k*60
                    d.line((x,y,x+174,end), line, 2)
                    if i <= phase < i+1:
                        a = phase-i
                        u, v = x+174*a, y+(end-y)*a
                        d.ellipse((u-3, v-3, u+3, v+3), ivory)
        for i in range(5):
            for j in range(7):
                x, y = 132+i*174, 82+j*60
                strength = math.exp(-((phase-i)**2)*4)
                r = 8 + 7*strength
                d.ellipse((x-2*r,y-2*r,x+2*r,y+2*r), (0,174,187,int(54*strength)))
                d.ellipse((x-r,y-r,x+r,y+r), ivory if strength>.5 else teal)
        label(480, 530, "Feature detection   →   Seven outputs")
    elif step == 3:
        for i, score in enumerate(scores):
            y = 78+i*74
            label(132, y, f"Class {i}")
            d.rounded_rectangle((235,y-10,735,y+10),10,line)
            width = int(500*score*ease((t-i*.045)*2.6))
            if width:
                d.rounded_rectangle((235,y-10,235+width,y+10),min(10,width//2),teal if i==winner else ivory)
            label(835,y,f"{score:.1%}",teal if i==winner else ivory)
    else:
        label(480, 84, "Prediction history", teal, bold)
        for i,(key,value) in enumerate([("Gesture",f"Class {winner}"),("Confidence",f"{max(scores):.1%}"),
                                        ("Model",meta["model_version"]),("Storage","MongoDB Atlas")]):
            y = 185+i*97
            d.line((112,y+46,848,y+46),line,2)
            label(244,y,key,dim)
            if t >= i*.18:
                label(660, y+14*(1-ease((t-i*.18)*7)), value, ivory, bold)
    return im


with subprocess.Popen([sys.argv[1], "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt",
                       "rgb24", "-s", "960x600", "-r", str(fps), "-i", "-", "-an", "-c:v", "libx264",
                       "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart",
                       str(out/"flow.mp4")], stdin=subprocess.PIPE) as encoder:
    previous = None
    for step, chapter in enumerate(chapters):
        frame(step, .84).save(out/f"flow-{step}.webp", quality=94)
        for i in range(fps*chapter["duration"]):
            picture = frame(step, i/(fps*chapter["duration"]))
            if previous is not None and i < 12:
                picture = Image.blend(previous, picture, ease(i/12))
            encoder.stdin.write(picture.tobytes())
        previous = picture
if encoder.returncode:
    raise SystemExit(encoder.returncode)
