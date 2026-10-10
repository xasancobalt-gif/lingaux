#!/usr/bin/env python3
"""Build a clean LINGAUX 9:16 Reel, with ORIGINAL synthesized instrumental audio.
No unlicensed stock media, unreliable TTS, audio API, external image provider or paid tool.
"""
import argparse
import json
import math
import shutil
import struct
import subprocess
import tempfile
import wave
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W, H = 720, 1280
GOLD = (246, 185, 90)
WHITE = (248, 245, 242)
MUTED = (196, 185, 207)
BACKGROUND = (6, 6, 10)
DURATIONS = [4.2, 4.5, 5.0, 4.2, 4.5]


def font_path(serif=False):
    candidates = (
        ["/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
         "C:/Windows/Fonts/georgia.ttf"] if serif else
        ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
         "C:/Windows/Fonts/arial.ttf"]
    )
    for path in candidates:
        if Path(path).exists():
            return path
    raise RuntimeError("Missing an embeddable system typeface")


def text_font(size, serif=False):
    return ImageFont.truetype(font_path(serif), size)


def lines_for(draw, text, font, max_width):
    words = text.split()
    lines, current = [], ""
    for word in words:
        candidate = (current + " " + word).strip()
        if draw.textbbox((0, 0), candidate, font=font)[2] <= max_width:
            current = candidate
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def draw_center(draw, text, font, top, color, max_width=610, leading=1.3):
    lines = lines_for(draw, text, font, max_width)
    spacing = round(font.size * leading)
    for i, line in enumerate(lines):
        draw.text((W // 2, top + i * spacing), line,
                  font=font, fill=color, anchor="mt", stroke_width=0)
    return top + len(lines) * spacing


def scene_image(scene, index, count):
    im = Image.new("RGB", (W, H), BACKGROUND)
    px = im.load()
    for y in range(H):
        for x in range(W):
            glow = max(0, 1 - (((x - 605) / 750) ** 2 + ((y - 930) / 1050) ** 2))
            violet = max(0, 1 - (((x - 100) / 560) ** 2 + ((y - 1080) / 650) ** 2))
            px[x, y] = (min(255, int(6 + 21 * glow + 8 * violet)),
                        min(255, int(6 + 6 * glow + 5 * violet)),
                        min(255, int(10 + 9 * glow + 29 * violet)))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((52, 48, W - 52, H - 50), 26, outline=(65, 56, 68), width=2)
    d.line((273, 150, 447, 150), fill=GOLD, width=3)
    d.text((W//2, 92), "L I N G A U X", font=text_font(29), fill=WHITE, anchor="mt")
    d.text((W//2, 214), f"COMMUNICATION LAB   /   {index+1:02d}",font=text_font(18),fill=MUTED,anchor="mt")
    headline = scene["headline"]
    headline_font = text_font(56 if len(headline) < 27 else 48, serif=True)
    end = draw_center(d, headline, headline_font, 343, GOLD if index != 4 else WHITE, 604, 1.32)
    d.line((172, min(end+34, 810), 548, min(end+34, 810)), fill=(124, 101, 77), width=2)
    body_font = text_font(29 if len(scene["subline"]) < 78 else 27)
    draw_center(d, scene["subline"], body_font, min(end+92, 854), WHITE, 580, 1.55)
    d.rounded_rectangle((102, 1035, 618, 1122), radius=44, fill=(37, 30, 35), outline=GOLD, width=2)
    cta = "LINGAUX.ONLINE/START" if index == 4 else "ONE TAKE  •  ONE IMPROVEMENT"
    d.text((W//2, 1074), cta,font=text_font(22),fill=GOLD,anchor="mm")
    for n in range(count):
        left=W//2 - (count-1)*18 + n*36
        d.ellipse((left-6, 1190, left+6, 1202),
                  fill=GOLD if n == index else (87, 78, 94))
    return im


def generate_audio(dest, seconds):
    """Own harmonized soft ambient bed at a safe peak, no sampled/licensed sounds."""
    sr = 22050
    total = int((seconds + 0.35) * sr)
    progressions = [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63],
                    [130.81, 164.81, 196.0], [196.0, 246.94, 293.66]]
    with wave.open(str(dest), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(sr)
        frames = bytearray()
        for i in range(total):
            t = i / sr
            chord = progressions[int(t // 5.5) % 4]
            phase = (t % 5.5) / 5.5
            envelope = min(1.0, t / 1.0, max(0.0, (seconds - t) / 1.2))
            pad = 0.0
            for j, freq in enumerate(chord):
                pad += (math.sin(math.tau * freq * t) +
                        0.18 * math.sin(math.tau * 2 * freq * t)) / (j + 2.2)
            pad *= (0.075 + 0.008 * math.sin(math.tau * 0.23 * t))
            pad += 0.008 * math.sin(math.tau * 140 * t) * math.exp(-phase * 9)
            sample = int(max(-0.30, min(0.30, pad * envelope)) * 32767)
            frames.extend(struct.pack("<h", sample))
            if len(frames) > 1_000_000:
                f.writeframesraw(frames)
                frames.clear()
        if frames:
            f.writeframesraw(frames)


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def render(post, outfile):
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        raise RuntimeError("Both ffmpeg and ffprobe are required")
    scenes = post["slides"]
    if len(scenes) != 5:
        raise ValueError("Exactly 5 slide messages required")
    outfile = Path(outfile).resolve()
    outfile.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="lingaux-reel-") as tmp:
        tmp = Path(tmp)
        clips = []
        for i, scene in enumerate(scenes):
            png = tmp / f"scene-{i}.png"
            mp4 = tmp / f"scene-{i}.mp4"
            scene_image(scene, i, len(scenes)).save(png)
            run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                 "-loop", "1", "-framerate", "25", "-i", str(png),
                 "-t", str(DURATIONS[i]), "-c:v", "libx264", "-preset", "veryfast",
                 "-crf", "25", "-pix_fmt", "yuv420p", "-r", "25", str(mp4)])
            clips.append(mp4)
        listing = tmp / "clips.txt"
        listing.write_text("".join(f"file '{p.as_posix()}'\n" for p in clips))
        merged = tmp / "silent.mp4"
        run(["ffmpeg","-hide_banner","-loglevel","error","-y","-f","concat","-safe","0",
             "-i",str(listing),"-c","copy",str(merged)])
        music = tmp / "original-music.wav"
        generate_audio(music, sum(DURATIONS))
        run(["ffmpeg","-hide_banner","-loglevel","error","-y",
             "-i",str(merged),"-i",str(music),"-c:v","copy","-c:a","aac",
             "-b:a","128k","-ar","44100","-shortest","-movflags","+faststart",str(outfile)])
    result = subprocess.check_output(["ffprobe","-v","error","-show_streams",
                                     "-show_format","-of","json",str(outfile)],text=True)
    meta = json.loads(result)
    video = next((s for s in meta["streams"] if s["codec_type"] == "video"), None)
    audio = next((s for s in meta["streams"] if s["codec_type"] == "audio"), None)
    length = float(meta["format"]["duration"])
    assert video and video["width"] == W and video["height"] == H
    assert video["codec_name"] == "h264" and audio and audio["codec_name"] == "aac"
    assert 19 <= length <= 26 and outfile.stat().st_size > 100_000
    print(json.dumps({"status":"RENDER_OK", "durationSeconds":round(length,1),
                      "width":W,"height":H,"audio":"original-soft-instrumental-only",
                      "bytes":outfile.stat().st_size}))


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--calendar",default="marketing/brightbean/autopilot-calendar.json")
    cli.add_argument("--index",required=True,type=int)
    cli.add_argument("--output",required=True)
    opts=cli.parse_args()
    cal=json.loads(Path(opts.calendar).read_text())
    render(cal["posts"][opts.index],opts.output)
