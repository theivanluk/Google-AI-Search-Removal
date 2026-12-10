#!/usr/bin/env python3
"""Generate the extension icons with no third-party deps.

Draws an anti-aliased magnifying glass on a rounded square and writes 512x512
master PNGs. Two variants are produced:
  - icons/icon-master.png      active  (Google blue)
  - icons/icon-off-master.png  inactive (grayed out)
Downscaling to 128/48/32/16 is done by sips in the build step.
"""
import math
import struct
import zlib

S = 512                      # master render size
SS = 3                       # supersampling factor per axis (9 samples/pixel)
FG = (255, 255, 255)         # white glass

# (output master filename, background color)
VARIANTS = [
    ("icons/icon-master.png", (26, 115, 232)),      # active: Google blue
    ("icons/icon-off-master.png", (154, 160, 166)), # inactive: gray
]

# Rounded-square background
RADIUS = S * 0.22
# Magnifying glass geometry (in master-pixel units)
GC = (S * 0.44, S * 0.44)    # ring center
R_OUT = S * 0.24             # ring outer radius
R_IN = S * 0.155             # ring inner radius
HANDLE_HALF = S * 0.045      # handle half-width
# Handle runs diagonally from the ring toward bottom-right corner
ANG = math.radians(45)
H_START = (GC[0] + R_OUT * 0.78 * math.cos(ANG),
           GC[1] + R_OUT * 0.78 * math.sin(ANG))
H_END = (GC[0] + (R_OUT + S * 0.17) * math.cos(ANG),
         GC[1] + (R_OUT + S * 0.17) * math.sin(ANG))


def rounded_rect_inside(x, y):
    r = RADIUS
    cx = min(max(x, r), S - r)
    cy = min(max(y, r), S - r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r


def point_seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy
    t = 0.0 if L2 == 0 else ((px - ax) * dx + (py - ay) * dy) / L2
    t = min(1.0, max(0.0, t))
    qx, qy = ax + t * dx, ay + t * dy
    return math.hypot(px - qx, py - qy)


def glass_inside(x, y):
    d = math.hypot(x - GC[0], y - GC[1])
    if R_IN <= d <= R_OUT:
        return True
    if point_seg_dist(x, y, *H_START, *H_END) <= HANDLE_HALF:
        return True
    return False


def sample(x, y, bg):
    """Return RGBA (0-255) for one master pixel via supersampling."""
    bg_hits = 0
    fg_hits = 0
    n = SS * SS
    for sy in range(SS):
        for sx in range(SS):
            fx = x + (sx + 0.5) / SS
            fy = y + (sy + 0.5) / SS
            if rounded_rect_inside(fx, fy):
                bg_hits += 1
                if glass_inside(fx, fy):
                    fg_hits += 1
    if bg_hits == 0:
        return (0, 0, 0, 0)
    alpha = bg_hits / n
    fg_frac = fg_hits / bg_hits
    r = round(bg[0] * (1 - fg_frac) + FG[0] * fg_frac)
    g = round(bg[1] * (1 - fg_frac) + FG[1] * fg_frac)
    b = round(bg[2] * (1 - fg_frac) + FG[2] * fg_frac)
    return (r, g, b, round(alpha * 255))


def chunk(tag, data):
    out = struct.pack(">I", len(data)) + tag + data
    return out + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def render(path, bg):
    raw = bytearray()
    for y in range(S):
        raw.append(0)  # PNG filter type 0 for this scanline
        for x in range(S):
            raw.extend(sample(x, y, bg))
    ihdr = struct.pack(">IIBBBBB", S, S, 8, 6, 0, 0, 0)  # 8-bit RGBA
    png = (b"\x89PNG\r\n\x1a\n"
           + chunk(b"IHDR", ihdr)
           + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
           + chunk(b"IEND", b""))
    with open(path, "wb") as f:
        f.write(png)
    print("wrote %s (%dx%d)" % (path, S, S))


def main():
    for path, bg in VARIANTS:
        render(path, bg)


if __name__ == "__main__":
    main()
