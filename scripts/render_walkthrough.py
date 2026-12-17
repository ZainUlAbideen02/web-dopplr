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
mint, blue, white, dim = "#62f4d6", "#5797ff", "#eff8ff", "#93adbf"
font = ImageFont.truetype("arial.ttf", 22)
bold = ImageFont.truetype("arialbd.ttf", 31)


def heat(values):
    level = np.clip(values / (np.max(abs(values)) + 1e-8), -1, 1)
    colors = np.array([[51, 119, 252], [7, 18, 29], [98, 244, 214]])
    return Image.fromarray(np.stack([np.interp(level, [-.55, 0, .55], c)
                                     for c in colors.T], -1).astype("uint8"))


maps = [heat(v.numpy()) for v in features]
source = Image.fromarray((rgb.permute(1, 2, 0).numpy()*255).astype("uint8"))


def frame(step, t):
    im = Image.new("RGB", (960, 600), "#0b1b29")
    d = ImageDraw.Draw(im)
    for x in range(24, 960, 24):
        for y in range(24, 600, 24):
            d.point((x, y), "#426078")

    def label(x, y, text, color=white, face=font):
        d.text((x, y), text, font=face, anchor="mm", fill=color)

    def scan(img, x, y, size):
        im.paste(img.resize((size, size)), (x, y))
        pos = x + round(size*t)
        d.line((pos, y, pos, y+size), white, 2)
        d.rounded_rectangle((x-7, y-7, x+size+7, y+size+7), 8, outline=mint, width=2)

    if step == 0:
        scan(source, 300, 82, 360)
        label(480, 502, "Time  →", mint)
        label(195, 263, "Frequency ↑")
    elif step == 1:
        for k, img in enumerate(maps):
            scan(img, 108+440*k, 104, 304)
            label(260+440*k, 468, ["Contrast", "Luminance"][k])
    elif step == 2:
        # Schematic only. These are not measured activation values.
        for i in range(5):
            x = 156+i*160
            for j in range(7):
                y = 92+j*56
                if i < 4:
                    for k in range(max(0,j-1), min(7,j+2)):
                        d.line((x,y,x+160,92+k*56), "#29516a", 2)
            for j in range(7):
                y = 92+j*56
                radius = 8 + int(10*math.exp(-((t*5-i-.5)**2)*3))
                d.ellipse((x-radius,y-radius,x+radius,y+radius), mint if radius>10 else blue)
        label(480, 515, "Feature detection   →   Seven outputs", mint, bold)
    elif step == 3:
        for i, score in enumerate(scores):
            y = 90+i*68
            label(142, y, f"Class {i}")
            d.rounded_rectangle((235,y-9,735,y+9),9,"#203b4c")
            width = max(1, int(500*score*min(1,t*2)))
            d.rounded_rectangle((235,y-9,235+width,y+9),min(9,width//2),mint if i==winner else blue)
            label(826,y,f"{score:.1%}",mint if i==winner else white)
    else:
        label(480, 94, "Prediction history", mint, bold)
        for i,(key,value) in enumerate([("Gesture",f"Class {winner}"),("Confidence",f"{max(scores):.1%}"),
                                        ("Model",meta["model_version"]),("Storage","MongoDB Atlas")]):
            y = 196+i*86
            d.line((156,y+41,804,y+41),"#24445a",2)
            label(265,y,key,dim)
            label(650,y,value,mint if t*4>=i else dim,bold)
    return im


with subprocess.Popen([sys.argv[1], "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt",
                       "rgb24", "-s", "960x600", "-r", "20", "-i", "-", "-an", "-c:v", "libx264",
                       "-pix_fmt", "yuv420p", "-crf", "18", "-movflags", "+faststart",
                       str(out/"flow.mp4")], stdin=subprocess.PIPE) as encoder:
    for step in range(5):
        frame(step, .84).save(out/f"flow-{step}.webp", quality=94)
        for i in range(100):
            encoder.stdin.write(frame(step, i/100).tobytes())
if encoder.returncode:
    raise SystemExit(encoder.returncode)
