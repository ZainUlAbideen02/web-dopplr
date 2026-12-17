"""Optional offline artwork tool. Run with uv run --with numpy --with pillow --with imageio-ffmpeg python docs/design/render_particles.py"""
import json
import subprocess
import tempfile
from pathlib import Path
import sys
import imageio_ffmpeg as ff
import numpy as np
from numpy import cos, sin, pi
from PIL import Image, ImageFilter, ImageColor

root = Path(__file__).resolve().parent
p = json.loads((root / "particles.json").read_text())
n = p["size"]
rng = np.random.default_rng(p["seed"])
count = p["rings"] * p["dotsPerRing"]
total = count + p["dust"]
u, v = np.indices((p["dotsPerRing"], p["rings"]))
u = np.r_[u.ravel() / p["dotsPerRing"], rng.random(p["dust"])] * 2*pi
v = np.r_[v.ravel() / p["rings"], rng.random(p["dust"])] * 2*pi
scatter = rng.normal(0, 0.65, (3, total))
scatter[:, count:] *= 95
light = rng.uniform(.42, 1.15, total)
light[count:] *= .55
colors = np.array([ImageColor.getrgb(c) for c in p["palette"]])
bg = np.array(ImageColor.getrgb(p["background"]))


def frame(t):
    # A travelling deformation along a torus, projected with perspective.
    a = u + .17*sin(t + v) + .04*cos(2*t - 3*u)
    b = v + t + .55*sin(3*a - t)
    thickness = p["thickness"] * (1 + p["twist"]*sin(3*a-t) + .18*cos(5*a+t))
    radius = p["radius"] + thickness*cos(b) + 30*sin(2*a+t)
    x, y, z = scatter + [radius*cos(a), radius*sin(a), thickness*sin(b) + 88*cos(2*a-t)]
    tilt = .84 + .16*sin(t)
    y, z = y*cos(tilt) - z*sin(tilt), z*cos(tilt) + y*sin(tilt)
    roll = -.56 + .17*cos(t)
    scale = 1160 / (1350-z)
    X = n/2 + (x*cos(roll) - y*sin(roll))*scale
    Y = n/2 + (y*cos(roll) + x*sin(roll))*scale
    intensity = light * (.82 + .33*cos(b + a*3) + .28*sin(2*a+t)) * scale
    hue = np.clip(.45 + .32*cos(a+1.5) + .17*sin(b+t) + z/1300, 0, 1)
    rgb = np.stack([np.interp(hue, np.linspace(0, 1, len(colors)), ch)
                    for ch in colors.T], axis=1) * intensity[:, None]
    # Bilinear point splats and two bloom scales keep distant dots smooth.
    buf = np.zeros((n,n,3), np.float32)
    i,j = X.astype(int), Y.astype(int)
    rgb *= np.clip(np.minimum.reduce([X,Y,n-X,n-Y])/65,0,1)[:,None]
    for dx in (0,1):
        for dy in (0,1):
            weight = (1-abs(X-i-dx))*(1-abs(Y-j-dy))
            np.add.at(buf, ((j+dy)%n,(i+dx)%n), rgb*weight[:,None])
    points = Image.fromarray(np.clip(buf*2,0,255).astype('uint8'))
    glow = points.resize((n//6,n//6)).filter(ImageFilter.GaussianBlur(4)).resize((n,n))
    result = buf*1.7 + np.asarray(points.filter(ImageFilter.GaussianBlur(1.2)))*.65
    result += np.asarray(glow)*.85
    return Image.fromarray(np.minimum(result+bg,255).astype('uint8'))


if __name__ == "__main__":
    frame(0).save(root / "particles.webp", quality=94)
    if "--poster" in sys.argv:
        sys.exit()
    scratch = tempfile.TemporaryDirectory()
    master = Path(scratch.name) / "master.mp4"
    video = ff.write_frames(str(master), (n,n), fps=p["fps"],
                            codec="libx264", quality=None,
                            output_params=["-crf","20","-movflags","+faststart"])
    video.send(None)
    try:
        frames = p["seconds"] * p["fps"]
        for index in range(frames):
            video.send(frame(index*2*pi/frames).tobytes())
    finally:
        video.close()
    for size, crf in [(768,25), (480,26)]:
        subprocess.run([ff.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", str(master),
                        "-vf", f"scale={size}:{size}:flags=lanczos", "-an", "-c:v", "libx264",
                        "-crf", str(crf), "-movflags", "+faststart",
                        str(root/f"particles-{size}.mp4")], check=True)
    scratch.cleanup()
