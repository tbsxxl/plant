# Manim-Erklärteil (4,8 s): ein Spachtelstrich im Querschnitt → Höhenkurve → Licht von links oben → helle und dunkle Flanken.
# So rechnet auch die App: Höhenkarte, Normalen, Licht. Farben und Schrift aus der App (Papier, Malerorange, Inter).
from manim import *
import numpy as np

config.frame_rate = 24
config.pixel_width, config.pixel_height = 1920, 1080
config.background_color = '#f3eee6'
INK, ACC, MUTE, PASTE = '#1c1712', '#ff4d12', '#8a7c6a', '#e9e1d2'
FONT = 'Inter'

def prof(x):  # Querschnitt eines Spachtelstrichs: Plateau, Grate am Rand, weicher Auslauf (wie engine.js)
    u = x / 2.6
    core = np.maximum(0, 1 - u * u) ** .3
    ridge = .5 * np.exp(-((np.abs(u) - .86) / .07) ** 2)
    return 1.15 * (core + ridge) * (np.abs(u) < 1)

class Relief(Scene):
    def construct(self):
        ax = Axes(x_range=[-4, 4, 1], y_range=[0, 2, 1], x_length=11, y_length=2.6, tips=False,
                  axis_config={'stroke_color': MUTE, 'stroke_width': 3, 'include_ticks': False}).shift(DOWN * .55)
        ax.y_axis.set_opacity(0)
        t1 = Text('1  Strich', font=FONT, weight=BOLD, color=INK).scale(.62)
        t2 = Text('2  Höhe', font=FONT, weight=BOLD, color=INK).scale(.62)
        t3 = Text('3  Licht', font=FONT, weight=BOLD, color=INK).scale(.62)
        steps = VGroup(t1, t2, t3).arrange(RIGHT, buff=1.1).to_edge(UP, buff=.75)
        for t in steps: t.set_opacity(.25)
        self.add(ax, steps)
        # 1) die Paste wird als Fläche aufgezogen (von links, wie der Spachtel)
        xs = np.linspace(-2.62, 2.62, 260)
        def shape(k):
            k = max(k, .002); xe = -2.62 + 5.24 * k
            pts = [ax.c2p(x, prof(x) * min(1, (xe - x + .4) / .4) if x <= xe else 0) for x in xs]
            return Polygon(*pts, ax.c2p(2.62, 0), ax.c2p(-2.62, 0), stroke_width=0, fill_color=PASTE, fill_opacity=1)
        tr = ValueTracker(0)
        paste = always_redraw(lambda: shape(tr.get_value()))
        self.add(paste)
        self.play(t1.animate.set_opacity(1), tr.animate.set_value(1), run_time=1.15, rate_func=smooth)
        # 2) die Höhenkurve
        curve = ax.plot(prof, x_range=[-2.6, 2.6, .01], color=INK, stroke_width=5)
        hl = Text('Höhenkarte', font=FONT, color=MUTE).scale(.42).next_to(ax.c2p(2.7, 1.2), RIGHT, buff=.2)
        self.play(t1.animate.set_opacity(.35), t2.animate.set_opacity(1), Create(curve), FadeIn(hl, shift=LEFT * .2), run_time=1.0)
        # 3) Licht von links oben, Normalen, Helligkeit
        L = np.array([-.62, .78]); L /= np.linalg.norm(L)
        arrows = VGroup(*[Arrow(ax.c2p(-3.6 + i * .9, 2.2) , ax.c2p(-3.6 + i * .9 + .62, 2.2 - .78), buff=0, color=ACC, stroke_width=6,
                                max_tip_length_to_length_ratio=.35) for i in range(4)])
        sun = Text('Licht', font=FONT, weight=BOLD, color=ACC).scale(.45).next_to(arrows, LEFT, buff=.2)
        def shade(x):
            d = 1e-3; dy = (prof(x + d) - prof(x - d)) / (2 * d) * .45; n = np.array([-dy, 1]); n /= np.linalg.norm(n)
            return max(0, n @ L)
        bars = VGroup()
        for x in np.linspace(-2.58, 2.58, 86):
            v = .5 + .6 * shade(x); c = interpolate_color(ManimColor('#4a3f35'), ManimColor('#fff7ea'), min(1, max(0, (v - .5) / .6)))
            r = Rectangle(width=11 / 8 * 5.16 / 86 * 1.02, height=.42, stroke_width=0, fill_color=c, fill_opacity=1)
            r.move_to(ax.c2p(x, 0) + DOWN * .55); bars.add(r)
        lab = Text('hell  ·  Schatten', font=FONT, color=MUTE).scale(.38).next_to(bars, DOWN, buff=.18)
        self.play(t2.animate.set_opacity(.35), t3.animate.set_opacity(1), LaggedStart(*[GrowArrow(a) for a in arrows], lag_ratio=.12), FadeIn(sun),
                  LaggedStart(*[FadeIn(b) for b in bars], lag_ratio=.01), run_time=1.25)
        # Abschluss: die Höhe bekommt das Licht – die Paste wird zur beleuchteten Fläche
        lit = VGroup()
        for i, x in enumerate(np.linspace(-2.6, 2.6, 120)[:-1]):
            x2 = x + 5.2 / 119; v = .5 + .6 * shade((x + x2) / 2)
            c = interpolate_color(ManimColor('#8c7d68'), ManimColor('#fffaf0'), min(1, max(0, (v - .5) / .6)))
            lit.add(Polygon(ax.c2p(x, 0), ax.c2p(x, prof(x)), ax.c2p(x2, prof(x2)), ax.c2p(x2, 0), stroke_width=0, fill_color=c, fill_opacity=1))
        self.play(FadeIn(lit), FadeIn(lab), curve.animate.set_stroke(width=3), run_time=.6)
        self.wait(4.8 - 1.15 - 1.0 - 1.25 - .6)
