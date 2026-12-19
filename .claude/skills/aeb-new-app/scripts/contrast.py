#!/usr/bin/env python3
"""Print the WCAG contrast ratio of each color against white (or --on).

  contrast.py "#E9A951" "#9A5B12"
"""
import argparse


def lum(hex_color):
    h = hex_color.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


ap = argparse.ArgumentParser()
ap.add_argument('colors', nargs='+')
ap.add_argument('--on', default='#FFFFFF')
a = ap.parse_args()
bg = lum(a.on)
for c in a.colors:
    l = lum(c)
    ratio = (max(l, bg) + 0.05) / (min(l, bg) + 0.05)
    print(f'{c} on {a.on}: {ratio:.2f}:1 {"OK for text" if ratio >= 4.5 else "too light for text"}')
