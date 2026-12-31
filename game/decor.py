"""Street-level decoration taken from photos of the campus: Ruyi Fang's arcade, brick plaza, whitewashed avenue trees,
lantern posts, blue-footed street lamps, hedges, bicycles, drying racks, notice boards. Runs inside build_game.py."""
for k_ in 'herring lattice hexwin hedge block glazed terra steel dark green orange lampred lampblue tripod quilt quiltb edge lotus bronze cardboard flagred'.split(): mat(k_, '808080')     # real colours are in build_game.py's table
RD = random.Random(7); SIGNS, CLEAR, TROW, SPOTS = [], [], [], []
def sign(k, x, y, z, w, h, d): SIGNS.append([k, round(x, 2), round(y, 2), round(z, 2), w, h, round(d, 3)])      # d: heading of the face
def loc(c, ang):                                    # local frame: u along ang, v to its left
    u = (math.cos(ang), math.sin(ang)); return lambda a, b: (c[0]+u[0]*a-u[1]*b, c[1]+u[1]*a+u[0]*b)
FOOT = np.zeros(GX.shape, bool)
for wid, l0 in WAY.items():
    if TAG[wid].get('highway') in ('footway', 'path', 'unclassified', 'tertiary', 'secondary'):
        for l in clip_line(l0): FOOT |= near(l, RW[TAG[wid]['highway']]/2+1)
DOORZ = np.zeros(GX.shape, bool)                    # keep a clear way out of every door
for m_, n_ in DOORP: DOORZ |= near([(m_[0], m_[1]), (m_[0]+n_[0]*16, m_[1]+n_[1]*16)], 3)
def clear(x, y, r=0, wide=False):
    for a, b in ((0, 0), (r, 0), (-r, 0), (0, r), (0, -r)):
        if cell(SOLID, x+a, y+b) or cell(ROAD, x+a, y+b) or cell(FOOT, x+a, y+b) or cell(DOORZ, x+a, y+b) or (wide and cell(BLOCK0, x+a, y+b)): return False
    return not any(q[0]-r < x < q[1]+r and q[2]-r < y < q[3]+r for q in KEEP)
KEEP = [(-316, -225, 5, 63)]                        # Ruyi Fang and its plaza are laid out by hand

# ------------------------------------------------ Ruyi Fang
bpy.data.objects.remove(bpy.data.objects['如意坊'])
c_, L_, W_, a_ = fit_rect(WAY[1347205996]); XW, XE, YS, YN = c_[0]-L_/2, c_[0]+L_/2, c_[1]-W_/2, c_[1]+W_/2
FL, G1, TOP, DEEP = .45, 4.7, 9.8, 3.2
CX0, CX1 = XW+44.4, XW+58.4                         # the open hall through the middle
def one_wall(mb, a, b, z0, z1, floors, step, win):
    L = math.dist(a, b); u = ((b[0]-a[0])/L, (b[1]-a[1])/L); nn = (u[1], -u[0]); q = lambda s, z, o: (a[0]+u[0]*s+nn[0]*o, a[1]+u[1]*s+nn[1]*o, z)
    mb.face([q(0, z0, 0), q(L, z0, 0), q(L, z1, 0), q(0, z1, 0)], 'brick'); N = int((L-1.2)/step); g = L/N; H = (z1-z0)/floors
    for f in range(floors):
        zb = z0+f*H; mb.face([q(0, zb, .08), q(L, zb, .08), q(L, zb+.4, .08), q(0, zb+.4, .08)], 'trim')
        for k in range(N): s = (k+.5)*g; mb.face([q(s-win/2, zb+H*.34, .06), q(s+win/2, zb+H*.34, .06), q(s+win/2, zb+H*.8, .06), q(s-win/2, zb+H*.8, .06)], 'hexwin')
def arcade(mb, south):
    ux, ny, bx, by = (1, -1, XW, YS) if south else (-1, 1, XE, YN); hd = math.pi if south else 0
    q = lambda s, o, z: (bx+ux*s, by+ny*o, z); L = XE-XW
    def slab(s0, s1, o0, o1, z0, z1, m): a, b = q(s0, o0, 0), q(s1, o1, 0); mb.prism(SR(min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1])), z0, z1, m)
    def quad(s0, s1, o, z0, z1, m): mb.face([q(s0, o, z0), q(s1, o, z0), q(s1, o, z1), q(s0, o, z1)], m)
    c0, c1 = (CX0-XW, CX1-XW) if south else (XE-CX1, XE-CX0); bays = []
    for a, b in ((0, c0), (c1, L)): n = max(1, round((b-a)/(7.4 if b-a > 25 else 9.2))); bays += [(a+(b-a)*k/n, a+(b-a)*(k+1)/n) for k in range(n)]
    slab(0, L, -DEEP, 0, 0, FL, 'stone')
    for i, (s0, s1) in enumerate(bays):
        a, b = s0+.95, s1-.95; m, hw = (a+b)/2, (b-a)/2; sp, rise, N = 2.75, 1.15, 12; Z = lambda x: sp+rise*(1-((x-m)/hw)**2)
        quad(s0, a, 0, 0, G1, 'brick'); quad(b, s1, 0, 0, G1, 'brick')
        for e in (a, b): mb.face([q(e, 0, 0), q(e, -.5, 0), q(e, -.5, sp), q(e, 0, sp)], 'white')
        quad(a-.3, a, .07, 0, sp, 'white'); quad(b, b+.3, .07, 0, sp, 'white')
        for k in range(N):
            x, y = a+(b-a)*k/N, a+(b-a)*(k+1)/N; X, Y = m+(x-m)*(hw+.3)/hw, m+(y-m)*(hw+.3)/hw
            mb.face([q(x, 0, Z(x)), q(y, 0, Z(y)), q(y, 0, G1), q(x, 0, G1)], 'brick'); mb.face([q(x, 0, Z(x)), q(y, 0, Z(y)), q(y, -.5, Z(y)), q(x, -.5, Z(x))], 'white')
            mb.face([q(x, .07, Z(x)), q(y, .07, Z(y)), q(Y, .07, Z(y)+.32), q(X, .07, Z(x)+.32)], 'white')
        for k in range(3): slab(s0+.9, s1-.9, 0, .35*(3-k), 0, .15*(k+1)-.004*(k == 2), 'stone')
        quad(s0, s1, -DEEP, FL, G1, 'white'); p = q(m, -DEEP+.05, 0); sign(f"{'s' if south else 'n'}{i}", p[0], p[1], 3.05, round(b-a, 1), .95, hd); sign(f"{'S' if south else 'N'}{i}", p[0], p[1], FL+.02, round(b-a, 1), 2.45, hd)
        lamps.append((*q(m, -1.6, 0)[:2], 4.25)); slab(m-.6, m+.6, -1.7, -1.5, 4.33, 4.42, 'lampglass')
        big = south and s0 >= c1-.1
        if big:                                      # blue lattice band and the long ink mural
            quad(s0+1, s1-1, .06, 5.35, 5.95, 'lattice'); p = q(m, .1, 0); sign(f'mural{i%2}', p[0], p[1], 6.65, round(s1-s0-1.6, 1), 2.1, hd); quad(s0+.65, s1-.65, .05, 6.5, 8.9, 'white')
        else:
            for t in (.27, .73): x = s0+(s1-s0)*t; quad(x-1.35, x+1.35, .05, 6.3, 8.7, 'white'); quad(x-1.22, x+1.22, .08, 6.42, 8.58, 'hexwin')
    for a, b in ((0, c0), (c1, L)):
        quad(a, b, 0, G1, TOP, 'brick'); mb.face([q(a, -DEEP, G1-.25), q(b, -DEEP, G1-.25), q(b, 0, G1-.25), q(a, 0, G1-.25)], 'white')
        for z in (4.95, 6.02): slab(a, b, 0, .14, z, z+.26, 'white')
    for s in sorted({round(v, 2) for bay in bays for v in bay}):
        w = 1.15 if abs(s-c0) < .1 or abs(s-c1) < .1 else .8; s = min(max(s, w), L-w)
        slab(s-w, s+w, 0, .42, 0, 1.75, 'block'); slab(s-w-.1, s+w+.1, 0, .52, 1.75, 1.98, 'white'); slab(s-w*.75, s+w*.75, 0, .24, 1.98, TOP, 'brick'); slab(s-w*.85, s+w*.85, 0, .34, 9.1, 9.3, 'white')
    # the hall: double height at the front, a balcony with the name board behind it
    for k in range(3): slab(c0+1.2, c1-1.2, 0, .35*(3-k), 0, .15*(k+1)-.004*(k == 2), 'stone')
    for s in (c0, c1):
        mb.face([q(s, 0, G1-.25), q(s, -DEEP, G1-.25), q(s, -DEEP, TOP), q(s, 0, TOP)], 'glazed'); mb.face([q(s, -DEEP, FL), q(s, -W_/2, FL), q(s, -W_/2, TOP), q(s, -DEEP, TOP)], 'glazed'); 
        e = s+.6 if s == c0 else s-.6; slab(min(s, e), max(s, e), -.7, 0, 0, TOP, 'brick')
    slab(c0, c1, -W_/2, -DEEP, 0, FL, 'stone'); quad(c0, c1, 0, 9.0, TOP, 'white'); quad(c0, c1, -.5, 9.0, TOP, 'white')
    slab(c0, c1, -W_/2, -6.4, 4.4, 4.75, 'white'); slab(c0, c1, -6.4, -6.15, 4.0, 5.75, 'glazed'); quad(c0, c1, -9.4, 4.75, 9.2, 'glazed')
    for k in range(5): s = c0+(c1-c0)*(k+.5)/5; quad(s-.95, s+.95, -6.12, 4.98, 5.5, 'lattice'); quad(s-.9, s+.9, -9.35, 5.7, 8, 'hexwin')
    m = (c0+c1)/2; p = q(m, -6.05, 0); sign('ruyi', p[0], p[1], 5.0, 4.2, .8, hd); p = q(m, -6.08, 0); sign('welcome', p[0], p[1], 4.02, 13.6, .85, hd)
    mb.face([q(c0, 0, 9.2), q(c1, 0, 9.2), q(c1, -9.4, 9.2), q(c0, -9.4, 9.2)], 'metal'); o = q(m, -3.2, 0); mb.prism([(o[0]+4.4*math.cos(t*math.pi/10), o[1]+2*math.sin(t*math.pi/10)) for t in range(20)], 8.85, 9.1, 'white')
    for t in (-3.2, -11): p = q(m, t, 0); z = 8.7 if t > -5 else 4.2; lamps.append((p[0], p[1], z)); box(mb, p[:2], 1.4, .24, z+.05, z+.15, 'lampglass')
mr = MB(); arcade(mr, True); arcade(mr, False)
one_wall(mr, (XE, YS), (XE, YN), 0, TOP, 3, 4.6, 2.3); one_wall(mr, (XW, YN), (XW, YS), 0, TOP, 3, 4.6, 2.3)
p_ = ccw(rect(c_, L_, W_, 0)); mr.prism(inset(p_, -1.5), TOP, TOP+.45, 'terra'); o_ = inset(p_, -1.9); i_ = ccw(inset(o_, 9)); roof(mr, o_, i_, TOP+.85, 4.4); mr.sides(i_[::-1], TOP+3.6, TOP+5.25, 'trim'); mr.fill(i_, TOP+3.6, 'flat')
for s in (-1, 1): g_ = ccw(rect((( CX0+CX1)/2, c_[1]+s*(W_/2-3)), 15, 9, 0)); mr.prism(g_, TOP+.5, TOP+3.4, 'brick'); g_ = inset(g_, -1.1); roof(mr, g_, inset(g_, 4.6), TOP+3.8, 2.6)
hx = (CX0+CX1)/2
def table(x, y, z, m='door'):
    box(mr, (x, y), .8, .8, z+.7, z+.75, m); box(mr, (x, y), .08, .08, z, z+.7, 'metal'); box(mr, (x, y), .45, .45, z, z+.04, 'metal')
    for a in range(4):
        if RD.random() < .8: t = a*math.pi/2+RD.uniform(-.2, .2); e = (x+.75*math.cos(t), y+.75*math.sin(t)); box(mr, e, .4, .4, z+.4, z+.45, m, t); box(mr, (e[0]+.18*math.cos(t), e[1]+.18*math.sin(t)), .05, .4, z+.45, z+.85, m, t); box(mr, e, .3, .3, z, z+.4, 'metal', t)
for x, y in ((hx-3.6, 31), (hx-3.6, 35), (hx+3.2, 33), (hx-3.4, 47), (hx+3.4, 45)): table(x, y, FL)
for x in (-248.2, -234.4, -290.8): table(x, YS+1.7, FL, 'steel')
for k in range(3): x, y = CX0+.55, 38+k*1.3; box(mr, (x, y), .8, 1.1, FL, FL+1.95, 'steel' if k != 1 else 'redcol'); sign('vend', x+.43, y, FL+.06, 1.0, 1.82, math.pi/2)
VEND = (CX0+1.0, 39.3, FL)
# plaza, tree pits, parked bicycles, lantern posts, the lane past the west end and the vine arch
mr.fill(SR(XW-2, XE+2, 16.4, YS), .135, 'herring'); mr.fill(SR(XW-2, XE+2, YN, YN+3.5), .135, 'herring')
strip(mr, [(XW-5.6, 13), (XW-5.6, 113)], 4.4, .195, 'road'); strip(mr, [(XW-5.6, 16), (XW-5.6, 113)], 5.4, .165, 'trim')
for x in np.arange(XW+4, XE-2, 8.6):
    if abs(x-hx) < 6: continue
    TROW.append((x, 18.3)); mr.fill(SR(x-.75, x+.75, 17.55, 19.05), .15, 'soil')
    for a, b, l, w in ((0, .8, 1.7, .14), (0, -.8, 1.7, .14), (.8, 0, .14, 1.7), (-.8, 0, .14, 1.7)): box(mr, (x+a, 18.3+b), l, w, 0, .26, 'trim')
def lantern(mb, x, y):
    for r, z0, z1, m in ((.24, 0, .25, 'lampred'), (.13, .25, .8, 'lampred'), (.065, .8, 2.75, 'lampred'), (.17, 2.75, 2.85, 'lampred')): mb.prism(ngon((x, y), r, 8), z0, z1, m)
    for (r0, z0), (r1, z1), m in (((.13, 2.85), (.23, 3.25), 'lampglass'), ((.33, 3.25), (.05, 3.6), 'lampred')):
        a, b = ngon((x, y), r0, 6), ngon((x, y), r1, 6)
        for k in range(6): j = (k+1) % 6; mb.face([(*a[k], z0), (*a[j], z0), (*b[j], z1), (*b[k], z1)], m)
    lamps.append((x, y, 3.05))
for x, y in ((-303.5, 16.9), (-285, 16.9), (hx-8, 16.9), (hx+8, 16.9), (-232, 16.9), (XW-2.6, 27), (XW-2.6, 50)): lantern(mr, x, y)
def bike(mb, x, y, ang, m):
    P = loc((x, y), ang)
    for s in (-.52, .52):
        r = [(s+.33*math.cos(k*math.pi/5), .34+.33*math.sin(k*math.pi/5), s+.23*math.cos(k*math.pi/5), .34+.23*math.sin(k*math.pi/5)) for k in range(10)]
        for k in range(10): a, b = r[k], r[(k+1) % 10]; mb.face([(*P(a[0], 0), a[1]), (*P(b[0], 0), b[1]), (*P(b[2], 0), b[3]), (*P(a[2], 0), a[3])], 'dark')
    for (a, z), (b, w) in (((-.52, .34), (-.12, .38)), ((-.12, .38), (-.25, .85)), ((-.25, .78), (.36, .82)), ((-.12, .38), (.38, .74)), ((.52, .34), (.34, .98))):
        mb.face([(*P(a, 0), z-.05), (*P(b, 0), w-.05), (*P(b, 0), w+.05), (*P(a, 0), z+.05)], m)
    box(mb, P(-.27, 0), .26, .15, .85, .92, 'dark', ang); box(mb, P(.33, 0), .06, .54, .97, 1.02, 'dark', ang)
    if RD.random() < .45: box(mb, P(.6, 0), .3, .34, .72, .95, 'metal', ang)
BC = ('blue', 'redcol', 'metal', 'steel', 'yellow', 'dark')
def scooter(mb, x, y, ang, m):
    P = loc((x, y), ang)
    for s in (-.6, .6): mb.prism([P(s+.24*math.cos(k*math.pi/3), .05*0) for k in (0, 3)] + [P(s-.24, .1), P(s+.24, .1)], .02, .46, 'dark')
    box(mb, P(-.38, .05), .8, .34, .42, .74, m, ang); box(mb, P(-.3, .05), .72, .3, .74, .84, 'dark', ang); box(mb, P(.12, .05), .5, .3, .24, .34, m, ang); box(mb, P(.48, .05), .12, .36, .3, 1.0, m, ang); box(mb, P(.45, .05), .07, .66, 1.0, 1.06, 'dark', ang)
for k in range(4): bike(mr, hx+3.4+k*1.05, 20.7+RD.uniform(-.1, .1), math.pi/2+RD.uniform(-.2, .2), RD.choice(BC))
for k in range(7): bike(mr, XW-1.6, 30+k*1.0, RD.uniform(-.15, .15), RD.choice(BC))
for x, a, m in ((-267.5, .3, 'white'), (-259.2, .5, 'steel'), (hx+7.3, 1.1, 'blue')): scooter(mr, x, 20.6, a, m)
P = loc((XW-5.4, 78), math.pi/2)                    # the little utility truck in the lane
for a, b, l, w, z0, z1, m in ((0, 0, 3.6, 1.6, .4, .8, 'orange'), (-1.25, 0, 1.1, 1.55, .8, 1.35, 'orange'), (-1.82, 0, .05, 1.4, .95, 1.75, 'dark'), (-1.2, 0, 1.3, 1.6, 1.78, 1.9, 'orange'), (.75, 0, 2.1, 1.6, .8, 1.25, 'steel'), (-.6, 0, .1, 1.5, .8, 1.8, 'dark')): box(mr, P(a, b), l, w, z0, z1, m, math.pi/2)
for a in (-1.2, 1.2):
    for b in (-.72, .72): box(mr, P(a, b), .56, .2, .05, .6, 'dark', math.pi/2)
for s in (-1, 1):                                   # vine arch over the street
    for a in (-.7, .7): strip(mr, [(-303+a, 12+s*5.3), (-303+a*.7, 12+s*4.4)], .12, 0, 'steel', .1, lambda p, s=s: .1 if abs(p[1]-12) > 5 else 3.3)
for k in range(17):
    t = -5+10*k/16; z = 2.9+1.1*math.cos(t/5*1.35); mr.prism(ngon((-303+RD.uniform(-.35, .35), 12+t), RD.uniform(1.0, 1.45), 7, RD.random()), z, z+RD.uniform(.9, 1.35), 'hedge')
box(mr, (-303, 7), 1.1, .9, .05, 2.6, 'hedge'); box(mr, (-303, 17), 1.1, .9, .05, 2.6, 'hedge')
CLEAR += [(XW-9.5, XE+3, 5.5, YN+5), (XW-8.6, XW-2.6, 5, 113)]
mr.obj('如意坊', '03 Buildings')

# ------------------------------------------------ the rest of the campus
STP = [q for l, w_ in streets for q in [(l, w_)]]
def crossing(p, own, pad): return any(l is not own and near_pt(p, l) < w_/2+pad for l, w_ in STP)
def near_pt(p, l):
    m = 1e9
    for a, b in zip(l, l[1:]): L2 = (b[0]-a[0])**2+(b[1]-a[1])**2 or 1; t = max(0, min(1, ((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/L2)); m = min(m, math.dist(p, (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)))
    return m
HB, BINS, NBIKE = 0, 0, 0
for l, w_ in streets:                                # painted edges, kerbs, hedges, bins
    d = densify(l, 7)
    for off, wd, z, m, th in ((w_/2-.38, .15, .236, 'edge', 0), (w_/2+.8, .38, .33, 'trim', .3)):
        for e in strip(MB(), d, off*2, 0, 'line'):
            for a, b in zip(e, e[1:]):
                mid = ((a[0]+b[0])/2, (a[1]+b[1])/2)
                if crossing(mid, l, 4.2) or (th and (cell(FOOT, *mid) or cell(SOLID, *mid) or cell(DOORZ, *mid) or KEEP[0][0] < mid[0] < KEEP[0][1] and mid[1] > 12 and mid[1] < 60)): continue
                strip(mb, [a[:2], b[:2]], wd, z, m, th)
    acc = 6
    for a, b in zip(l, l[1:]):
        L = math.dist(a, b); u = ((b[0]-a[0])/max(L, .01), (b[1]-a[1])/max(L, .01)); ang = math.atan2(u[1], u[0])
        while acc < L:
            for s in (-1, 1):
                k = w_/2+2.75; x, y = a[0]+u[0]*acc-u[1]*s*k, a[1]+u[1]*acc+u[0]*s*k; e = [(x+u[0]*t, y+u[1]*t) for t in (-3.4, -1.7, 0, 1.7, 3.4)]
                r = RD.random()
                if r < .5 and all(clear(*p, .6) and not crossing(p, l, 2.5) for p in e):
                    box(mb, (x, y), 7, 1.05, 0, .88, 'hedge', ang); box(mb, (x+RD.uniform(-.3, .3), y), 6.2, .72, .88, 1.06, 'hedge', ang); HB += 1; CLEAR.append((x-abs(u[0])*3.6-.8, x+abs(u[0])*3.6+.8, y-abs(u[1])*3.6-.8, y+abs(u[1])*3.6+.8))
                elif r > .94 and clear(x, y, 1):
                    for t in (-.42, .42): p = (x+u[0]*t, y+u[1]*t); box(mb, p, .62, .7, .1, 1.0, 'green', ang); box(mb, p, .68, .78, 1.0, 1.1, 'green', ang)
                    BINS += 1; CLEAR.append((x-1.5, x+1.5, y-1.5, y+1.5))
            acc += 10.5
        acc -= L
for (m_, n_) in DOORP:                               # bicycles beside the doors
    u = (-n_[1], n_[0]); s = RD.choice((-1, 1)); n = RD.randint(3, 6); at = [(m_[0]+n_[0]*2.4+u[0]*s*(5.4+k*.95), m_[1]+n_[1]*2.4+u[1]*s*(5.4+k*.95)) for k in range(n)]
    if any(cell(ROAD, *p) or cell(SOLID, p[0]+n_[0]*1.2, p[1]+n_[1]*1.2) for p in at) or KEEP[0][0] < m_[0] < KEEP[0][1] and 5 < m_[1] < 63: continue
    for p in at: bike(mb, *p, math.atan2(n_[1], n_[0])+RD.uniform(-.2, .2), RD.choice(BC)); NBIKE += 1
    CLEAR.append((min(p[0] for p in at)-1.6, max(p[0] for p in at)+1.6, min(p[1] for p in at)-1.6, max(p[1] for p in at)+1.6))
NAC, RACK = 0, 0
for wid, _n in D7:                                   # dormitories: air conditioners, down-pipes, quilts out to dry
    c, L, W, a = fit_rect(WAY[wid]); p = ccw(rect(c, L, W, a))
    for A, B_ in zip(p, p[1:]+p[:1]):
        l = math.dist(A, B_)
        if l < 40: continue
        u = ((B_[0]-A[0])/l, (B_[1]-A[1])/l); n = (u[1], -u[0]); N = int((l-1.2)/3.6); g = l/N; ang = math.atan2(u[1], u[0]); at = lambda s, o: (A[0]+u[0]*s+n[0]*o, A[1]+u[1]*s+n[1]*o)
        for f in range(1, 7):
            for k in range(1, N):
                if RD.random() < .3: z = f*22/7+.62; box(mb, at(k*g, .27), .86, .36, z, z+.58, 'white', ang); e = at(k*g, .46); h = .21; mb.face([(e[0]-u[0]*h, e[1]-u[1]*h, z+.08), (e[0]+u[0]*h, e[1]+u[1]*h, z+.08), (e[0]+u[0]*h, e[1]+u[1]*h, z+.5), (e[0]-u[0]*h, e[1]-u[1]*h, z+.5)], 'dark'); NAC += 1
        for k in range(2, N-1, 5): box(mb, at(k*g-.7, .14), .13, .13, .1, 21.6, 'white', ang)
        for t in (.22, .78):
            s = l*t; P = loc(at(s, 5.4), ang)
            if not all(clear(*P(v, 0), 1) for v in (-3, 0, 3)): continue
            for v in (-3.2, 0, 3.2): box(mb, P(v, 0), .08, .08, 0, 1.85, 'steel', ang)
            box(mb, P(0, 0), 6.5, .06, 1.82, 1.88, 'steel', ang); RACK += 1; x, y = P(0, 0); CLEAR.append((x-4.5, x+4.5, y-4.5, y+4.5))
            for v, m in ((-2.2, 'quilt'), (-.7, 'white'), (1.5, 'quiltb')):
                if RD.random() < .75: box(mb, P(v+RD.uniform(-.2, .2), 0), RD.uniform(1.0, 1.5), .1, RD.uniform(.7, .95), 1.93, m, ang)
def find(x, y, r=1.6):
    for d in range(0, 26, 2):
        for t in range(12):
            p = (x+d*math.cos(t*math.pi/6), y+d*math.sin(t*math.pi/6))
            if clear(*p, r): return p
def notice(x, y, d, k, w=3.0):                       # glazed notice board under a little tiled roof
    p = find(x, y)
    if not p: return
    ang = -d; P = loc(p, ang); s = (math.sin(d), math.cos(d))
    for v in (-w/2-.1, w/2+.1): box(mb, P(v, 0), .14, .14, 0, 2.45, 'redcol', ang)
    box(mb, P(0, 0), w, .12, .85, 2.25, 'redcol', ang); box(mb, P(0, 0), w+.9, .75, 2.45, 2.56, 'slate', ang); box(mb, P(0, 0), w+.5, .4, 2.56, 2.68, 'slate', ang)
    sign(k, p[0]+s[0]*.075, p[1]+s[1]*.075, .93, w-.16, 1.24, d); CLEAR.append((p[0]-2.6, p[0]+2.6, p[1]-2.6, p[1]+2.6))
for i, a in enumerate(((52, 206, 0), (300, 208, 0), (196, 78, 0), (196, -58, 0), (-196, 18, math.pi), (-322, 330, 0), (-300, -140, math.pi/2), (-52, -152, 0), (482, 98, .31), (150, 440, 0))): notice(a[0], a[1], a[2], f'board{i%4}')
def banner(x, y, d, k, w=6.4):
    p = find(x, y, 3.4)
    if not p: return
    P = loc(p, -d); s = (math.sin(d), math.cos(d))
    for v in (-w/2, w/2): box(mb, P(v, 0), .09, .09, 0, 2.9, 'steel', -d)
    box(mb, P(0, 0), w, .05, 2.05, 2.85, 'lampred', -d); sign(k, p[0]+s[0]*.04, p[1]+s[1]*.04, 2.08, w-.1, .74, d); sign(k, p[0]-s[0]*.04, p[1]-s[1]*.04, 2.08, w-.1, .74, d+math.pi); CLEAR.append((p[0]-4, p[0]+4, p[1]-4, p[1]+4))
for i, a in enumerate(((120, 205, 0), (235, 205, 0), (-120, 20, 0), (-240, -62, 0), (-330, 335, 0), (150, 420, math.pi/2), (440, 100, .3))): banner(*a, f'ban{i%4}')
for x, y in ((150, 118), (201, 118), (30, 62), (60, 70), (-14, -118), (150, 420), (201, 420), (150, 330), (201, 330), (150, 240), (201, 240)):
    p = find(x, y, .8); p and lantern(mb, *p)
for x, y in ((44, 70), (120, 60), (232, 60), (104, -40), (250, -40), (60, -110), (-10, -100), (230, -200), (120, -215)):   # lakeside benches
    p = find(x, y, 1.4)
    if p: a = RD.uniform(0, 3.1); P = loc(p, a); box(mb, P(0, 0), 1.8, .5, .4, .48, 'door', a); box(mb, P(0, -.26), 1.8, .06, .6, .95, 'door', a); [box(mb, P(v, 0), .1, .46, 0, .4, 'steel', a) for v in (-.7, .7)]
PROP = 0
for o in COL['05 Trees'].objects:                    # green tripods round some of the lawn trees
    x, y = o.location.x, o.location.y
    if PROP < 70 and -460 < x < -120 and -240 < y < 60 and RD.random() < .09 and clear(x, y, 1.7) and not any(q[0] < x < q[1] and q[2] < y < q[3] for q in CLEAR):
        for k in range(3): t = k*2.094+.4; strip(mb, [(x+1.55*math.cos(t), y+1.55*math.sin(t)), (x+.16*math.cos(t), y+.16*math.sin(t))], .08, 0, 'tripod', .08, lambda p, x=x, y=y: .06 if math.dist(p, (x, y)) > 1 else 1.95)
        PROP += 1

# ------------------------------------------------ SMU Shunde campus landmarks & authentic details
# 1. North Gate plaques, security booths, guardian lions & screen wall (影壁墙)
gx, gy = 175.5, 449
sign('smugate', gx, gy+.84, 10.0, 17.6, 2.9, 0)
sign('smugate', gx, gy-.84, 10.0, 17.6, 2.9, math.pi)
for s in (-1, 1):
    # security booth tucked neatly under each side arch (leaves central 165.5..185.5 road clear)
    bx, by = gx+s*18.0, gy
    box(mb, (bx, by), 3.6, 2.8, 0, .18, 'stone')
    box(mb, (bx, by), 3.2, 2.4, .18, 2.65, 'brick')
    for wy in (by+1.22, by-1.22): box(mb, (bx, wy), 2.0, .06, 1.05, 2.25, 'glass')
    box(mb, (bx-s*1.62, by), .06, 1.5, 1.05, 2.25, 'glass')
    o_b = rect((bx, by), 4.2, 3.4); roof(mb, o_b, inset(o_b, 1.6), 2.65, 1.0, 'gold', 'goldridge', lift=.2, rw=.12)
    # barrier gate post beside booth with raised striped boom
    box(mb, (bx-s*2.3, by+1.4), .34, .34, 0, 1.05, 'lampred')
    box(mb, (bx-s*2.3, by+1.4), .12, .12, 1.05, 3.8, 'white')
    box(mb, (bx-s*2.3, by+1.4), .14, .14, 2.0, 2.5, 'lampred')
    # white marble guardian lion on stepped pedestal flanking the main archway
    lx, ly = gx+s*8.2, gy+3.4
    box(mb, (lx, ly), 1.45, 1.75, 0, .35, 'stone'); box(mb, (lx, ly), 1.15, 1.45, .35, 1.05, 'white')
    box(mb, (lx, ly), 1.25, 1.55, 1.05, 1.18, 'stone')
    box(mb, (lx, ly-.18), .62, .72, 1.18, 1.78, 'white')   # haunches
    box(mb, (lx, ly+.22), .72, .56, 1.32, 2.02, 'white')   # chest
    box(mb, (lx, ly+.30), .56, .52, 1.98, 2.48, 'white')   # head
    for px_ in (-.22, .22): box(mb, (lx+px_, ly+.46), .16, .22, 1.18, 1.68, 'white')  # forelegs
    CLEAR.append((lx-1.2, lx+1.2, ly-1.4, ly+1.4))
# Screen wall (影壁墙 at y=387) double-sided relief panels
sign('motto_wall', gx, 388.06, .75, 17.6, 4.5, 0)
sign('campus_mural', gx, 385.94, .75, 17.6, 4.5, math.pi)
SPOTS.append(['motto', gx, 389.2, 'Screen wall: "博学笃行，尚德济世" — Southern Medical University motto.'])

# 2. Motto Stone & flowerbed (校训石) along the North Gate entrance plaza
ms = find(192.5, 415, 2.4)
if ms:
    mx, my = ms
    mb.prism(ngon((mx, my), 2.7, 10), 0, .28, 'trim', 'soil')
    mb.prism(ngon((mx, my), 2.1, 8, .2), .28, .52, 'stone')
    box(mb, (mx, my), 1.4, 3.6, .52, 2.25, 'block', -.2)
    box(mb, (mx+.15, my+.15), 1.1, 2.7, 2.25, 3.05, 'stone', -.2)
    box(mb, (mx-.1, my-.35), .95, 1.5, 2.25, 2.75, 'block', -.2)
    sign('motto_stone', mx-.74, my, .95, 2.9, 1.15, -math.pi/2-.2)
    CLEAR.append((mx-3.2, mx+3.2, my-3.2, my+3.2))
    SPOTS.append(['stone', mx-2.0, my, 'Motto stone: "博学笃行  尚德济世" — Erudition, Diligence, Integrity, Benevolence.'])

# 3. Ceremonial Flag Platform (升旗广场 & 三旗杆) on the central axis north of Admin
fx_, fy_ = 175.5, 106.0
box(mb, (fx_, fy_), 7.6, 5.4, 0, .22, 'stone'); box(mb, (fx_, fy_), 6.6, 4.4, .22, .44, 'white')
for sx_ in (-3.2, 3.2): box(mb, (fx_+sx_, fy_), .18, 4.2, .44, 1.18, 'white')
box(mb, (fx_, fy_-2.1), 6.5, .18, .44, 1.18, 'white')
for off, fh, fm in ((0, 14.0, 'flagred'), (-2.1, 11.4, 'lampblue'), (2.1, 11.4, 'lampblue')):
    mb.prism(ngon((fx_+off, fy_-.4), .24, 8), .44, .75, 'stone')
    mb.prism(ngon((fx_+off, fy_-.4), .07, 8), .75, fh, 'steel')
    mb.prism(ngon((fx_+off, fy_-.4), .13, 8), fh, fh+.22, 'goldridge')
    # gently billowing flag panels
    for k in range(4):
        box(mb, (fx_+off+.35+k*.52, fy_-.4+math.sin(k*.9)*.08), .54, .05, fh-1.45, fh-.22, fm, math.sin(k*.9)*.12)
sign('flag_crest', fx_, fy_+2.26, .48, 2.4, .75, 0)
CLEAR.append((fx_-5.0, fx_+5.0, fy_-4.0, fy_+4.0))
SPOTS.append(['flag', fx_, fy_+3.6, 'Flag square on the central axis. Morning flag-raising ceremonies are held here.'])

# 4. Iconic building plaques (行政楼、紫荆坛、图书馆、凌云塔、春华堂、秋实堂、陶然轩、门诊部)
sign('plaque_admin', 175.0, 67.9, 14.2, 6.4, 1.4, 0)
sign('plaque_zijing', 175.5, 36.12, 3.85, 4.4, 1.05, 0)
sign('plaque_zijing', 176.0, -9.8, 11.4, 4.6, 1.1, math.pi)
sign('plaque_lib', 176.0, -66.4, 7.2, 5.8, 1.35, 0)
sign('plaque_lib', 176.0, -148.65, 14.6, 6.2, 1.4, math.pi)
sign('plaque_tower', 8.0, -60.86, 5.4, 3.6, 1.0, math.pi)
sign('plaque_teach', 29.0, 196.8, 4.2, 4.2, 1.05, 0)
sign('plaque_lab', 320.0, 195.2, 4.2, 4.2, 1.05, 0)
sign('plaque_cant', -175.1, 27.5, 4.2, 4.2, 1.05, math.pi)
sign('plaque_clinic', -37.4, -158.9, 4.1, 3.8, 1.0, 0)
for px_ in (5.2, 10.8): lantern(mb, px_, -69.6)

# 5. Library South Plaza Medical Oath Sculpture (医学生誓言碑 & 生命之光蛇杖雕塑)
sx_, sy_ = 176.0, -166.0
mb.prism(ngon((sx_, sy_), 3.3, 8, math.pi/8), 0, .24, 'stone')
mb.prism(ngon((sx_, sy_), 2.5, 8, math.pi/8), .24, .48, 'white')
box(mb, (sx_, sy_), 1.5, 1.5, .48, 1.65, 'trim')
# bronze Staff of Asclepius (central column + coiled helix + golden sphere)
mb.prism(ngon((sx_, sy_), .14, 10), 1.65, 4.55, 'bronze')
for k in range(14):
    t = k/13; a_ = t*math.pi*4; r_ = .36-.12*t; z_ = 1.9+t*2.3
    mb.prism(ngon((sx_+r_*math.cos(a_), sy_+r_*math.sin(a_)), .09, 6), z_, z_+.26, 'bronze')
mb.prism(ngon((sx_, sy_), .34, 10), 4.55, 5.15, 'goldridge')
# angled open stone book at the base
box(mb, (sx_-.35, sy_-.85), .75, .5, .48, .92, 'white', .18)
box(mb, (sx_+.35, sy_-.85), .75, .5, .48, .92, 'white', -.18)
sign('oath_plaque', sx_, sy_-.78, .62, 1.32, .92, math.pi)
sign('oath_plaque', sx_, sy_+.78, .62, 1.32, .92, 0)
CLEAR.append((sx_-4.2, sx_+4.2, sy_-4.2, sy_+4.2))
SPOTS.append(['oath', sx_, sy_-2.6, 'Medical Student Oath: "健康所系，性命相托" — Health entrusted, lives depended upon.'])

# 6. Hongqiao Footbridge white marble balustrades & bridge stele (虹桥白玉栏杆)
fa, fb_ = fb[0], fb[-1]; fL = math.dist(fa, fb_); fu = ((fb_[0]-fa[0])/fL, (fb_[1]-fa[1])/fL); fn = (-fu[1], fu[0]); fang = math.atan2(fu[1], fu[0])
for s in (-1, 1):
    # continuous top & bottom marble rails at edges of the 5m-wide bridge deck (z=0.9)
    p0 = (fa[0]+fn[0]*s*2.35, fa[1]+fn[1]*s*2.35); p1 = (fb_[0]+fn[0]*s*2.35, fb_[1]+fn[1]*s*2.35)
    strip(mb, [p0, p1], .16, 1.85, 'white', .14); strip(mb, [p0, p1], .18, 1.05, 'stone', .15)
    nposts = int(fL/4.5)
    for k in range(nposts+1):
        t = k/nposts; px_ = p0[0]+(p1[0]-p0[0])*t; py_ = p0[1]+(p1[1]-p0[1])*t
        box(mb, (px_, py_), .22, .22, .9, 2.02, 'white', fang)
        mb.prism(ngon((px_, py_), .14, 6), 2.02, 2.18, 'stone')
# Hongqiao bridge stele near the north landing
bp = find(fa[0]+3.5, fa[1]+5.0, 1.2)
if bp:
    box(mb, bp, 1.5, .42, 0, .4, 'stone'); box(mb, bp, 1.2, .26, .4, 2.05, 'white')
    box(mb, bp, 1.55, .62, 2.05, 2.25, 'slate')
    sign('bridge_sign', bp[0], bp[1]+.15, .55, 1.05, 1.35, 0)
    sign('bridge_sign', bp[0], bp[1]-.15, .55, 1.05, 1.35, math.pi)
    CLEAR.append((bp[0]-2.0, bp[0]+2.0, bp[1]-2.0, bp[1]+2.0))

# 7. Jinghu Lake Lotus Ponds (景湖荷叶与粉白荷花)
WGRID = np.zeros(GX.shape, bool)
for p_w in WATERS.values(): WGRID |= inpoly(p_w)
WGRID &= ~inpoly(ISLE)
LOTUS_C = [(48, 22), (82, 4), (112, -26), (130, -52), (225, -45), (265, -20), (295, 15), (-18, -32), (-32, -74), (42, -88), (245, -135), (85, -125)]
NLOTUS = 0
for cx_l, cy_l in LOTUS_C:
    for _ in range(18):
        lx_ = cx_l+RD.uniform(-16, 16); ly_ = cy_l+RD.uniform(-14, 14)
        if not cell(WGRID, lx_, ly_) or near_pt((lx_, ly_), fb) < 4.5 or cell(ROAD, lx_, ly_): continue
        pr = RD.uniform(.32, .62)
        mb.fill(ngon((lx_, ly_), pr, 7, RD.random()), WATER_Z+.035, 'leaf2' if RD.random() < .6 else 'hedge')
        if RD.random() < .32:
            bm_c = 'lotus' if RD.random() < .75 else 'white'
            mb.prism(ngon((lx_, ly_), .16, 6, RD.random()), WATER_Z+.04, WATER_Z+.22, bm_c)
            mb.prism(ngon((lx_, ly_), .09, 6, RD.random()), WATER_Z+.22, WATER_Z+.34, 'goldridge' if bm_c == 'white' else 'lotus')
        NLOTUS += 1

# 8. Four Residential Academies (四大书院文化标识碑: 博雅/知行/尚进/德风书院)
ACADS = [(-390, 62, 0, 'acad0'), (-310, 12, math.pi, 'acad1'), (-208, -68, 0, 'acad2'), (-270, -142, 0, 'acad3')]
for ax_, ay_, ad_, ak_ in ACADS:
    ap = find(ax_, ay_, 1.8)
    if not ap: continue
    P_ = loc(ap, -ad_); s_ = (math.sin(ad_), math.cos(ad_))
    box(mb, P_(0, 0), 2.5, .65, 0, .42, 'stone')
    box(mb, P_(0, 0), 2.15, .3, .42, 2.15, 'brick')
    box(mb, P_(0, 0), 2.75, .92, 2.15, 2.34, 'slate'); box(mb, P_(0, 0), 2.3, .55, 2.34, 2.48, 'slate')
    sign(ak_, ap[0]+s_[0]*.17, ap[1]+s_[1]*.17, .58, 1.95, 1.42, ad_)
    sign(ak_, ap[0]-s_[0]*.17, ap[1]-s_[1]*.17, .58, 1.95, 1.42, ad_+math.pi)
    CLEAR.append((ap[0]-2.8, ap[0]+2.8, ap[1]-2.8, ap[1]+2.8))

# 9. Campus Shuttle Bus Stop & Parked SMU Shuttle Bus (校巴候车亭 + 蓝白通勤大巴)
bsp = find(144, 464, 3.6)
if bsp:
    bx, by = bsp; ba = 0
    box(mb, (bx, by), 4.6, 1.8, 0, .14, 'stone')
    for vx in (-2.0, 2.0): box(mb, (bx+vx, by-.7), .1, .1, .14, 2.55, 'steel')
    box(mb, (bx, by-.75), 4.2, .08, .4, 2.45, 'glass')
    box(mb, (bx, by), 4.8, 2.0, 2.55, 2.72, 'lampblue')
    box(mb, (bx, by-.4), 2.8, .42, .45, .52, 'door')
    for vx in (-1.1, 1.1): box(mb, (bx+vx, by-.4), .08, .38, .14, .45, 'steel')
    sign('busstop', bx, by-.68, .85, 2.2, 1.35, 0)
    CLEAR.append((bx-3.6, bx+3.6, by-2.6, by+2.6))
    SPOTS.append(['bus', bx, by+1.4, 'SMU Shuttle Bus Stop: Shunde Campus <-> Guangzhou Main Campus (07:00 - 21:30).'])
    # Parked SMU Blue & White Shuttle Bus nearby
    busp = find(bx-7.5, by-1.5, 4.2) or find(128, 462, 4.2)
    if busp:
        ux, uy = busp; bang = 0
        box(mb, (ux, uy), 8.8, 2.45, .48, 1.48, 'lampblue', bang)   # lower blue body
        box(mb, (ux, uy), 8.8, 2.45, 1.48, 2.95, 'white', bang)     # upper white body
        box(mb, (ux, uy), 8.2, 2.52, 1.58, 2.52, 'dark', bang)      # side tinted windows
        box(mb, (ux+4.43, uy), .06, 2.18, 1.45, 2.68, 'dark', bang) # front windshield
        box(mb, (ux-4.43, uy), .06, 2.1, 1.65, 2.55, 'dark', bang)  # rear window
        box(mb, (ux, uy), 3.6, 1.5, 2.95, 3.22, 'white', bang)      # roof AC unit
        for wx in (-2.6, 2.7):
            for wy in (-1.15, 1.15): box(mb, (ux+wx, uy+wy), .92, .26, .04, .94, 'dark', bang)
        for ly in (-.82, .82):
            box(mb, (ux+4.44, uy+ly), .06, .34, .75, .98, 'lampglass', bang)
            box(mb, (ux-4.44, uy+ly), .06, .32, .82, 1.04, 'lampred', bang)
        sign('busfront', ux+4.45, uy, 2.58, 1.65, .36, math.pi/2)
        CLEAR.append((ux-5.6, ux+5.6, uy-2.6, uy+2.6))

# 10. Campus Parcel Station (校园快递驿站) near Ruyi Fang west lane
pp = find(-315, 58, 3.2)
if pp:
    px_, py_ = pp
    box(mb, (px_, py_), 5.8, 3.4, 0, .14, 'stone')
    for sx_ in (-2.6, 2.6):
        for sy_ in (-1.4, 1.4): box(mb, (px_+sx_, py_+sy_), .14, .14, .14, 2.85, 'steel')
    box(mb, (px_, py_), 6.2, 3.8, 2.85, 3.08, 'lampblue')
    box(mb, (px_, py_+1.4), 5.2, .75, .14, .22, 'metal'); box(mb, (px_, py_+1.4), 5.2, .75, 1.05, 1.12, 'metal')
    for k in range(11):
        bx_ = px_-2.2+k*.44; bw_ = RD.uniform(.26, .38); bh_ = RD.uniform(.22, .44); shelf = .22 if k % 2 == 0 else 1.12
        box(mb, (bx_, py_+1.4+RD.uniform(-.15, .15)), bw_, RD.uniform(.28, .48), shelf, shelf+bh_, 'cardboard', RD.uniform(-.2, .2))
    sign('parcel', px_, py_-1.82, 2.38, 5.2, .68, math.pi)
    sign('parcel', px_, py_+1.82, 2.38, 5.2, .68, 0)
    CLEAR.append((px_-3.8, px_+3.8, py_-2.8, py_+2.8))
    SPOTS.append(['parcel', px_, py_-2.2, 'Campus Parcel Station: Express deliveries stacked on the racks.'])

# 11. Athletics Field Soccer Goals (南北足球门) & Stadium Scoreboard (田径场记分牌)
for gy_s, sgn in ((229+46.5, 1), (229-46.5, -1)):
    gx_s = -386.0
    for px_ in (-3.66, 3.66):
        box(mb, (gx_s+px_, gy_s), .14, .14, .12, 2.56, 'white')
        box(mb, (gx_s+px_, gy_s+sgn*1.5), .1, .1, .12, 2.25, 'steel')
        box(mb, (gx_s+px_, gy_s+sgn*.75), .08, 1.5, .14, .22, 'steel')
        box(mb, (gx_s+px_, gy_s+sgn*.75), .08, 1.5, 2.35, 2.45, 'white')
    box(mb, (gx_s, gy_s), 7.46, .14, 2.44, 2.58, 'white')
    box(mb, (gx_s, gy_s+sgn*1.5), 7.36, .08, 2.2, 2.3, 'steel')
box(mb, (-335.5, 229.0), .4, 7.6, 2.8, 6.2, 'dark')
for vy in (-2.6, 2.6): box(mb, (-335.5, 229.0+vy), .32, .32, 0, 2.8, 'steel')
sign('stadium', -335.74, 229.0, 2.95, 7.2, 3.0, -math.pi/2)

# 12. Central Axis Stone Flower Planters & Painted Campus Manholes (石花钵 + 彩绘井盖)
for y_pl in range(148, 360, 52):
    for x_pl in (161.2, 189.8):
        if clear(x_pl, y_pl, .9):
            mb.prism(ngon((x_pl, y_pl), .65, 8), 0, .58, 'trim', 'soil')
            mb.prism(ngon((x_pl, y_pl), .54, 7, RD.random()), .56, 1.05, 'hedge')
for mx_m, my_m, mc_m in ((170.5, 434, 'lampblue'), (180.5, 412, 'orange'), (171.0, 355, 'lotus'), (180.0, 260, 'green'), (170.5, 165, 'yellow'), (-265.0, 20.5, 'lampblue'), (-250.0, 20.5, 'lotus'), (35.0, 198.0, 'orange')):
    mb.fill(ngon((mx_m, my_m), .42, 10), .206, 'dark')
    mb.fill(ngon((mx_m, my_m), .33, 10), .209, mc_m)

print('DECOR', dict(hedges=HB, bins=BINS, bikes=NBIKE, ac=NAC, racks=RACK, props=PROP, signs=len(SIGNS), lamps=len(lamps), lotus=NLOTUS, spots=len(SPOTS)))
