"""Ikona i animacja Przeglądarki i Edytora Zdjęć by Paker (rysowane wektorowo, przezroczyste tło).
Uruchom: python3 art/icon.py  ->  art/icon.png, art/icon-anim.webp, art/icon.ico, art/installer/*.bmp, art/ic_launcher.png, art/banner.png"""
import cairocffi as cairo, math, os
OUT = os.path.dirname(os.path.abspath(__file__))
S = 512
ORANGE = (0.94, 0.54, 0.14)


def rrect(c, x, y, w, h, r):
    c.new_sub_path(); c.arc(x+w-r, y+r, r, -math.pi/2, 0); c.arc(x+w-r, y+h-r, r, 0, math.pi/2)
    c.arc(x+r, y+h-r, r, math.pi/2, math.pi); c.arc(x+r, y+r, r, math.pi, 1.5*math.pi); c.close_path()


def glow(c, draw, color, width, layers=((14, .10), (8, .18), (4, .35))):
    for w, a in layers:
        c.set_source_rgba(*color, a); c.set_line_width(width + w); draw(); c.stroke()
    c.set_source_rgb(*color); c.set_line_width(width); draw(); c.stroke()


def bicep(c, x, y, s, color, a=1.0):
    """Znak Paker: napięty biceps (kontur)."""
    c.save(); c.translate(x, y); c.scale(s, s)
    def p():
        c.move_to(28, 30); c.curve_to(10, 34, -14, 34, -24, 26)
        c.curve_to(-36, 16, -40, -8, -34, -22)
        c.curve_to(-32, -32, -24, -38, -16, -36)
        c.curve_to(-6, -34, -4, -26, -10, -22)
        c.curve_to(-16, -18, -18, -10, -16, -2)
        c.curve_to(-8, -18, 18, -22, 30, -6)
        c.curve_to(38, 4, 38, 22, 28, 30)
        c.close_path()
        c.move_to(-26, -26); c.curve_to(-22, -24, -18, -26, -16, -30)
    c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND)
    glow(c, p, color, 4.2, ((10, .12*a), (5, .25*a)))
    c.restore()


def sparkle(c, x, y, r, a):
    if a <= 0.01: return
    g = cairo.RadialGradient(x, y, 0, x, y, r*1.6); g.add_color_stop_rgba(0, 1, .95, .8, .9*a); g.add_color_stop_rgba(1, *ORANGE, 0)
    c.set_source(g); c.arc(x, y, r*1.6, 0, 2*math.pi); c.fill()
    c.save(); c.translate(x, y); c.set_source_rgba(1, .97, .88, a)
    c.move_to(0, -r); c.curve_to(r*.12, -r*.12, r*.12, -r*.12, r, 0); c.curve_to(r*.12, r*.12, r*.12, r*.12, 0, r)
    c.curve_to(-r*.12, r*.12, -r*.12, r*.12, -r, 0); c.curve_to(-r*.12, -r*.12, -r*.12, -r*.12, 0, -r); c.close_path(); c.fill()
    c.restore()


def frame(t=None):
    """t=None: ikona statyczna; t w [0,1): klatka animacji (wschodzi słońce, pędzel maluje, iskry)."""
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S); c = cairo.Context(surf)
    ph = 0.0 if t is None else t
    # cień
    c.save(); c.translate(256, 474); c.scale(1, .11); c.arc(0, 0, 210, 0, 2*math.pi); c.restore()
    g = cairo.RadialGradient(256, 474, 0, 256, 474, 210); g.add_color_stop_rgba(0, 0, 0, 0, .35); g.add_color_stop_rgba(1, 0, 0, 0, 0); c.set_source(g); c.fill()
    # zdjęcie z tyłu (przechylone)
    c.save(); c.translate(256, 250); c.rotate(math.radians(-9 if t is None else -9 - 2*math.sin(2*math.pi*ph)))
    rrect(c, -190, -150, 380, 300, 26); c.set_source_rgba(0, 0, 0, .30); c.fill()
    rrect(c, -196, -158, 380, 300, 26)
    g = cairo.LinearGradient(0, -158, 0, 142); g.add_color_stop_rgb(0, .30, .32, .38); g.add_color_stop_rgb(1, .14, .15, .19); c.set_source(g); c.fill()
    rrect(c, -176, -138, 340, 230, 14); c.set_source_rgb(.10, .14, .24); c.fill()
    c.restore()
    # zdjęcie z przodu
    c.save(); c.translate(270, 276); c.rotate(math.radians(5))
    fx, fy, fw, fh = -196, -150, 392, 300
    rrect(c, fx, fy+8, fw, fh, 28); c.set_source_rgba(0, 0, 0, .35); c.fill()
    rrect(c, fx, fy, fw, fh, 28)
    g = cairo.LinearGradient(0, fy, 0, fy+fh); g.add_color_stop_rgb(0, .27, .29, .34); g.add_color_stop_rgb(1, .10, .11, .14); c.set_source(g); c.fill()
    rrect(c, fx+2, fy+2, fw-4, fh-4, 26); c.set_source_rgba(1, 1, 1, .10); c.set_line_width(2); c.stroke()
    px, py, pw, ph2 = fx+22, fy+22, fw-44, fh-78
    c.save(); rrect(c, px, py, pw, ph2, 14); c.clip()
    g = cairo.LinearGradient(0, py, 0, py+ph2); g.add_color_stop_rgb(0, .05, .17, .36); g.add_color_stop_rgb(.65, .16, .38, .66); g.add_color_stop_rgb(1, .98, .66, .34)
    c.set_source(g); c.paint()
    # słońce (wschodzi i pulsuje)
    rise = 0 if t is None else 18*math.cos(2*math.pi*ph)
    sx, sy = px+pw*.70, py+ph2*.42 + rise
    g = cairo.RadialGradient(sx, sy, 0, sx, sy, 90); g.add_color_stop_rgba(0, 1, .80, .45, .9); g.add_color_stop_rgba(1, *ORANGE, 0)
    c.set_source(g); c.arc(sx, sy, 90, 0, 2*math.pi); c.fill()
    c.set_source_rgb(1, .72, .30); c.arc(sx, sy, 30, 0, 2*math.pi); c.fill()
    # góry
    c.move_to(px-10, py+ph2); c.line_to(px+pw*.30, py+ph2*.38); c.line_to(px+pw*.48, py+ph2*.62); c.line_to(px+pw*.66, py+ph2*.46)
    c.line_to(px+pw+10, py+ph2*.86); c.line_to(px+pw+10, py+ph2); c.close_path()
    g = cairo.LinearGradient(0, py+ph2*.38, 0, py+ph2); g.add_color_stop_rgb(0, .20, .26, .40); g.add_color_stop_rgb(1, .06, .08, .14); c.set_source(g); c.fill()
    c.move_to(px+pw*.30, py+ph2*.38); c.line_to(px+pw*.36, py+ph2*.47); c.line_to(px+pw*.30, py+ph2*.45); c.line_to(px+pw*.25, py+ph2*.49); c.close_path()
    c.set_source_rgba(.92, .95, 1, .9); c.fill()
    c.move_to(px-10, py+ph2); c.line_to(px+pw*.18, py+ph2*.78); c.line_to(px+pw*.42, py+ph2*.90); c.line_to(px+pw*.62, py+ph2*.74)
    c.line_to(px+pw+10, py+ph2*.95); c.line_to(px+pw+10, py+ph2); c.close_path(); c.set_source_rgb(.04, .06, .10); c.fill()
    c.restore()
    # ramka kadrowania (świeci na pomarańczowo)
    def crop():
        L = 34
        for (x0, y0, dx, dy) in ((px, py, 1, 1), (px+pw, py, -1, 1), (px, py+ph2, 1, -1), (px+pw, py+ph2, -1, -1)):
            c.move_to(x0, y0+dy*L); c.line_to(x0, y0); c.line_to(x0+dx*L, y0)
    c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND)
    a = 1.0 if t is None else 0.55 + 0.45*(0.5 + 0.5*math.sin(2*math.pi*ph*2))
    glow(c, crop, ORANGE, 7, ((12, .10*a), (6, .22*a)))
    # pasek pod zdjęciem (suwak jasności)
    by = fy+fh-30
    c.set_source_rgba(1, 1, 1, .16); c.set_line_width(6); c.move_to(px+10, by); c.line_to(px+pw-120, by); c.stroke()
    kx = px+10 + (px+pw-120 - px-10)*(.62 if t is None else .25 + .5*(0.5 - 0.5*math.cos(2*math.pi*ph)))
    c.set_source_rgb(*ORANGE); c.move_to(px+10, by); c.line_to(kx, by); c.stroke()
    c.arc(kx, by, 10, 0, 2*math.pi); c.set_source_rgb(1, .85, .6); c.fill()
    bicep(c, fx+fw-40, fy+fh-30, .36, ORANGE)
    c.restore()
    # iskry
    for i, (x, y, r) in enumerate(((112, 92, 22), (452, 104, 16), (70, 330, 14))):
        a = 1.0 if t is None else max(0.0, math.sin(math.pi*((ph*2 + i*0.33) % 1.0)))
        sparkle(c, x, y, r, a)
    return surf


if __name__ == '__main__':
    from PIL import Image
    import io
    def pil(s):
        b = io.BytesIO(); s.write_to_png(b); b.seek(0); return Image.open(b).convert('RGBA')
    icon = pil(frame()); icon.save(os.path.join(OUT, 'icon.png'))
    N = 24
    fr = [pil(frame(i / N)).resize((256, 256), Image.LANCZOS) for i in range(N)]
    fr[0].save(os.path.join(OUT, 'icon-anim.webp'), save_all=True, append_images=fr[1:], duration=70, loop=0, lossless=False, quality=88, method=4)
    icon.save(os.path.join(OUT, 'icon.ico'), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    def panel(im, w, h, size, y):
        bg = Image.new('RGBA', (w, h), (15, 20, 32, 255)); ic = im.resize((size, size), Image.LANCZOS)
        bg.alpha_composite(ic, ((w-size)//2, y)); return bg.convert('RGB')
    INS = os.path.join(OUT, 'installer'); os.makedirs(INS, exist_ok=True)
    panel(icon, 328, 628, 280, 150).save(os.path.join(INS, 'welcome.bmp'))
    for i, k in enumerate((0, 4, 8, 12)): panel(pil(frame(k / N)), 328, 628, 280, 150).save(os.path.join(INS, f'welcome-{i+1}.bmp'))
    hb = Image.new('RGBA', (150, 57), (255, 255, 255, 255)); hb.alpha_composite(icon.resize((52, 52), Image.LANCZOS), (94, 2)); hb.convert('RGB').save(os.path.join(INS, 'header.bmp'))
    icon.resize((192, 192), Image.LANCZOS).save(os.path.join(OUT, 'ic_launcher.png'))
    bn = Image.new('RGBA', (320, 180), (13, 21, 38, 255)); bn.alpha_composite(icon.resize((150, 150), Image.LANCZOS), (85, 15)); bn.convert('RGB').save(os.path.join(OUT, 'banner.png'))
    print('ok')
