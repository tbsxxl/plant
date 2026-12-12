# Kurze Manim-Schleifen für die Anleitung (je ca. 4–5 s, ohne Ton). Farben und Schrift wie in der App.
# Bauen: siehe README.md in diesem Ordner. Ergebnis: public/media/guide/<name>.mp4
from manim import *
import numpy as np

config.frame_rate = 24
config.pixel_width, config.pixel_height = 720, 406
config.background_color = '#f3eee6'
INK, ACC, MUTE, PASTE, PASTE2, CANVAS = '#1c1712', '#ff4d12', '#8a7c6a', '#e9dcc4', '#c96f3b', '#bfb29e'
FONT = 'Inter'
def T(s, sc=.5, c=INK, w=NORMAL): return Text(s, font=FONT, weight=w, color=c).scale(sc)
def area(f, x0, x1, base, col, n=160):
    xs = np.linspace(x0, x1, n)
    return Polygon(*[np.array([x, base + f(x), 0]) for x in xs], np.array([x1, base, 0]), np.array([x0, base, 0]), stroke_width=0, fill_color=col, fill_opacity=1)
def gs(v): return np.exp(-v * v)

class Klinge(Scene):
    """Spachtel im Seitenschnitt: aufsetzen, in einem Zug ziehen, langsam abheben → Lippe am Ende."""
    def construct(self):
        base = -1.3
        ground = Rectangle(width=13, height=.5, stroke_width=0, fill_color=CANVAS, fill_opacity=1).move_to([0, base - .25, 0])
        self.add(ground)
        t = ValueTracker(0)  # 0..1 Weg, danach 1..2 Abheben
        X0, X1 = -4.6, 3.2
        def xpos(): return X0 + (X1 - X0) * min(1, t.get_value())
        def lift(): return max(0, t.get_value() - 1)
        def layer():
            xe = xpos(); L = lift()
            f = lambda x: (.28 + .03 * np.sin(x * 5)) * min(1, (x - X0) / .25) + (.55 * gs((x - xe + .15) / .35) * min(1, L * 1.4) if L > 0 else 0)
            return area(f, X0, max(X0 + .01, xe), base, PASTE2)
        def blade():
            xe = xpos(); L = lift(); ang = 32 * DEGREES + L * 26 * DEGREES
            b = VGroup(Rectangle(width=2.6, height=.07, stroke_width=0, fill_color='#9aa3ad', fill_opacity=1),
                       RoundedRectangle(corner_radius=.08, width=1.1, height=.28, stroke_width=0, fill_color='#5b4636', fill_opacity=1).shift(RIGHT * 1.75))
            b.rotate(ang, about_point=b[0].get_left()).shift(np.array([xe, base + .3 + L * .9, 0]) - b[0].get_left())
            blob = area(lambda x: .32 * np.sqrt(max(0, 1 - ((x - xe - .45) / .5) ** 2)) * max(0, 1 - t.get_value() * .6), xe - .05, xe + .95, base + .3 + L * .9 + .02, PASTE2)
            return VGroup(blob, b)
        self.add(always_redraw(layer), always_redraw(blade))
        cap = T('aufsetzen', .55, INK, BOLD).to_edge(UP, buff=.5); self.add(cap)
        self.wait(.35)
        self.play(Transform(cap, T('in einem Zug ziehen', .55, INK, BOLD).to_edge(UP, buff=.5)), run_time=.3)
        self.play(t.animate.set_value(1), run_time=2.0, rate_func=linear)
        self.play(Transform(cap, T('am Ende langsam abheben', .55, INK, BOLD).to_edge(UP, buff=.5)), t.animate.set_value(1.9), run_time=1.1, rate_func=smooth)
        arrow = Arrow([X1 - 1.9, base + 1.8, 0], [X1 - .3, base + .62, 0], buff=0, color=ACC, stroke_width=6)
        lip = T('Lippe', .55, ACC, BOLD).next_to(arrow.get_start(), UP, buff=.1)
        self.play(GrowArrow(arrow), FadeIn(lip), run_time=.4)
        self.wait(1.0)
        self.play(*[FadeOut(m) for m in self.mobjects if m is not ground], run_time=.35)

class Grat(Scene):
    """Grundschicht: mehrere Schwünge überlappen, jeder endet mit einem scharfen Grat – der fängt das Licht."""
    def construct(self):
        base = -1.2
        self.add(Rectangle(width=13, height=.5, stroke_width=0, fill_color=CANVAS, fill_opacity=1).move_to([0, base - .25, 0]))
        cap = T('Klinge am Ende abheben', .55, INK, BOLD).to_edge(UP, buff=.5); self.add(cap)
        ends = [-2.6, -.2, 2.2, 4.6]
        def sw(i, k):
            x0 = ends[i] - 3.2; xe = x0 + 3.2 * k
            f = lambda x: (.32 + .04 * np.sin(x * 4 + i)) * min(1, (x - x0) / .5) + .42 * gs((x - xe + .12) / .16) * (k > .97)
            return area(f, x0, max(x0 + .01, xe), base + i * .0, ['#d9b98c', '#e2c79c', '#d9b98c', '#e2c79c'][i])
        trs = [ValueTracker(0) for _ in ends]
        for i, tr in enumerate(trs): self.add(always_redraw(lambda i=i, tr=tr: sw(i, tr.get_value())))
        for tr in trs: self.play(tr.animate.set_value(1), run_time=.6, rate_func=smooth)
        arrows = VGroup(*[Arrow([-5.6 + i * 1.1, 2.0, 0], [-5.0 + i * 1.1, 1.25, 0], buff=0, color=ACC, stroke_width=5) for i in range(4)])
        self.play(Transform(cap, T('Grate fangen das Licht', .55, INK, BOLD).to_edge(UP, buff=.5)), LaggedStart(*[GrowArrow(a) for a in arrows], lag_ratio=.15), run_time=.7)
        glows = VGroup(*[Dot([e - .14, base + .74, 0], radius=.11, color='#fff7ea') for e in ends])
        shades = VGroup(*[Polygon([e, base + .6, 0], [e + .55, base + .36, 0], [e + .02, base + .3, 0], stroke_width=0, fill_color='#6d5a46', fill_opacity=.55) for e in ends[:-1]])
        self.play(FadeIn(glows, scale=1.6), FadeIn(shades), run_time=.5)
        self.play(Transform(cap, T('nie glattstreichen', .55, ACC, BOLD).to_edge(UP, buff=.5)), run_time=.3)
        self.wait(1.1)
        self.play(*[FadeOut(m) for m in self.mobjects[1:]], run_time=.35)

class Wulst(Scene):
    """Querschnitt: Strich in frische Grundfarbe drücken – die Grundfarbe quillt seitlich hoch."""
    def construct(self):
        base = -1.4
        self.add(Rectangle(width=13, height=.5, stroke_width=0, fill_color=CANVAS, fill_opacity=1).move_to([0, base - .25, 0]))
        p = ValueTracker(0)
        def bed():
            k = p.get_value()
            f = lambda x: .45 - .18 * k * (abs(x) < 1.3) * (1 - (x / 1.3) ** 2) + .55 * k * gs((abs(x) - 1.55) / .32)
            return area(f, -6.5, 6.5, base, PASTE, 400)
        def stroke():
            k = p.get_value(); y = base + .45 + 1.6 * (1 - min(1, k * 1.25))
            return area(lambda x: .5 * max(0, 1 - (x / 1.3) ** 2) ** .3, -1.3, 1.3, y - .12 * min(1, k), PASTE2, 120)
        self.add(always_redraw(bed), always_redraw(stroke))
        cap = T('Strich in frische Grundfarbe drücken', .5, INK, BOLD).to_edge(UP, buff=.5); self.add(cap)
        l1 = T('frische Grundfarbe', .4, MUTE).move_to([-4.3, base + 1.0, 0]); self.add(l1)
        self.wait(.4)
        self.play(p.animate.set_value(1), run_time=1.6, rate_func=smooth)
        a1 = Arrow([-3.2, base + 2.2, 0], [-1.75, base + 1.15, 0], buff=0, color=ACC, stroke_width=6)
        a2 = Arrow([3.2, base + 2.2, 0], [1.75, base + 1.15, 0], buff=0, color=ACC, stroke_width=6)
        self.play(Transform(cap, T('sie quillt seitlich hoch: der Wulst', .5, INK, BOLD).to_edge(UP, buff=.5)), GrowArrow(a1), GrowArrow(a2),
                  FadeIn(T('Wulst', .5, ACC, BOLD).move_to([-3.6, base + 2.5, 0])), FadeIn(T('Wulst', .5, ACC, BOLD).move_to([3.6, base + 2.5, 0])), run_time=.5)
        self.wait(1.6)
        self.play(*[FadeOut(m) for m in self.mobjects[1:]], run_time=.35)

class Licht(Scene):
    """Figuren: Licht von links oben → heller Rand links oben, kleiner Schatten rechts unten."""
    def construct(self):
        self.add(Rectangle(width=14.5, height=8.5, stroke_width=0, fill_color='#c9b79a', fill_opacity=1))
        fig = VGroup(Circle(radius=.32, stroke_width=0, fill_color='#2f6fd6', fill_opacity=1).move_to([0, 1.05, 0]),
                     RoundedRectangle(corner_radius=.25, width=.8, height=1.5, stroke_width=0, fill_color='#2f6fd6', fill_opacity=1).move_to([0, -.1, 0]),
                     RoundedRectangle(corner_radius=.12, width=.26, height=1.0, stroke_width=0, fill_color='#1c3f80', fill_opacity=1).move_to([-.2, -1.2, 0]),
                     RoundedRectangle(corner_radius=.12, width=.26, height=1.0, stroke_width=0, fill_color='#1c3f80', fill_opacity=1).move_to([.2, -1.2, 0]))
        cap = T('Licht kommt von links oben', .55, INK, BOLD).to_edge(UP, buff=.45)
        self.add(fig, cap)
        sun = VGroup(*[Arrow([-5.2 + i * .55, 2.9 - i * .25, 0], [-3.9 + i * .55, 1.6 - i * .25, 0], buff=0, color=ACC, stroke_width=6) for i in range(3)])
        self.play(LaggedStart(*[GrowArrow(a) for a in sun], lag_ratio=.2), run_time=.8)
        shadow = Polygon([.35, -1.7, 0], [1.6, -1.95, 0], [1.4, -1.55, 0], [.45, -1.35, 0], stroke_width=0, fill_color='#5b4a38', fill_opacity=.0)
        side = VGroup(RoundedRectangle(corner_radius=.2, width=.22, height=1.3, stroke_width=0, fill_color='#173a74', fill_opacity=0).move_to([.27, -.15, 0]),
                      Arc(radius=.32, start_angle=-PI / 3, angle=PI * .55, stroke_width=7, color='#173a74').move_to([.18, .98, 0]).set_opacity(0))
        hi = VGroup(Arc(radius=.3, start_angle=PI * .55, angle=PI * .5, stroke_width=6, color='#ffffff').move_to([-.13, 1.13, 0]),
                    Line([-.36, .5, 0], [-.36, -.45, 0], stroke_width=6, color='#ffffff')).set_opacity(0)
        self.add(shadow, side, hi)
        self.play(Transform(cap, T('Schatten nach rechts unten', .55, INK, BOLD).to_edge(UP, buff=.45)), shadow.animate.set_fill(opacity=.75), side[0].animate.set_fill(opacity=1), side[1].animate.set_stroke(opacity=1), run_time=.8)
        self.play(Transform(cap, T('helle Kante links oben', .55, INK, BOLD).to_edge(UP, buff=.45)), hi.animate.set_stroke(opacity=1), run_time=.8)
        self.wait(1.4)
        self.play(FadeOut(VGroup(shadow, side, hi, sun)), Transform(cap, T('Licht kommt von links oben', .55, INK, BOLD).to_edge(UP, buff=.45)), run_time=.4)
