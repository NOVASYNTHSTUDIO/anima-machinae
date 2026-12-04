import math,sys
def svg(sym='psi', mask=False):
    C='#8e3119'; T='#a9472b'
    s=[]
    cx=cy=256; R=196
    # gear teeth on two arcs (top-left, bottom-right)
    teeth=[]
    for a0,a1 in [(195,255),(15,75)]:
        n=4
        for i in range(n):
            a=math.radians(a0+(a1-a0)*(i+0.5)/n)
            w=math.radians(4.2)
            pts=[]
            for aa,rr in [(a-w*1.2,R+8),(a-w*0.75,R+40),(a+w*0.75,R+40),(a+w*1.2,R+8)]:
                pts.append(f"{cx+rr*math.cos(aa):.1f},{cy+rr*math.sin(aa):.1f}")
            teeth.append(f'<polygon points="{" ".join(pts)}" fill="{C}" stroke="{C}" stroke-width="6" stroke-linejoin="round"/>')
    s+=teeth
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="{C}" stroke-width="24"/>')
    s.append(f'<circle cx="{cx}" cy="{cy}" r="{R-24}" fill="none" stroke="{T}" stroke-width="3"/>')
    # circuit top-right
    def P(a,r): a=math.radians(a); return (cx+r*math.cos(a), cy+r*math.sin(a))
    for ang,dx,dy in [(-58,0,-1),(-45,1,-1),(-32,1,0)]:
        x,y=P(ang,R+12)
        if dx==1 and dy==-1:
            x2,y2=x+40,y-40
        elif dx==0: x2,y2=x+0,y-44
        else: x2,y2=x+44,y
        s.append(f'<path d="M{x:.1f},{y:.1f} L{x2:.1f},{y2:.1f}" stroke="{C}" stroke-width="11" stroke-linecap="round" fill="none"/>')
        s.append(f'<circle cx="{x2:.1f}" cy="{y2:.1f}" r="11" fill="#e9d8b4" stroke="{C}" stroke-width="8"/>')
    # alembic bottom-left
    s.append(f'<g fill="none" stroke="{C}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">'
             f'<path d="M72,420 A30,30 0 1 0 92,420 L92,402 M72,420 L72,402"/>'
             f'<path d="M62,404 Q82,368 102,404 Z"/>'
             f'<path d="M64,392 L26,418"/>'
             f'</g>')
    s.append(f'<path d="M58,454 Q82,462 106,454" stroke="{T}" stroke-width="4" fill="none" stroke-linecap="round"/>')
    # symbol
    if sym=='psi':
        s.append(f'<g fill="none" stroke="{C}" stroke-linecap="round" stroke-linejoin="round">'
                 f'<path d="M256,92 L256,408" stroke-width="30"/>'
                 f'<path d="M148,150 C150,250 190,300 256,300 C322,300 362,250 364,150" stroke-width="28"/>'
                 f'<path d="M206,410 L306,410" stroke-width="22"/>'
                 f'<path d="M226,92 L286,92" stroke-width="16"/>'
                 f'<path d="M128,146 L166,146 M346,146 L384,146" stroke-width="14"/>'
                 f'</g>')
    else:
        s.append(f'<g fill="none" stroke="{C}" stroke-linecap="round">'
                 f'<ellipse cx="256" cy="256" rx="112" ry="92" stroke-width="28"/>'
                 f'<path d="M256,92 L256,420" stroke-width="30"/>'
                 f'<path d="M222,92 L290,92 M222,420 L290,420" stroke-width="16"/>'
                 f'</g>')
    body="\n".join(s)
    flt='''<filter id="h"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="1" seed="7"/><feDisplacementMap in="SourceGraphic" scale="2.5"/></filter>
<filter id="pap"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.04" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 0.55 0 0 0 0 0.42 0 0 0 0 0.25 0 0 0 0.10 0"/></filter>
<radialGradient id="g" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#f0e1bf"/><stop offset="1" stop-color="#dcc497"/></radialGradient>'''
    if mask:
        bg='<rect width="512" height="512" fill="url(#g)"/><rect width="512" height="512" filter="url(#pap)"/>'
        tr='translate(256,256) scale(0.78) translate(-256,-256)'
    else:
        bg='<clipPath id="c"><rect width="512" height="512" rx="72"/></clipPath><g clip-path="url(#c)"><rect width="512" height="512" fill="url(#g)"/><rect width="512" height="512" filter="url(#pap)"/></g>'
        tr='translate(256,256) scale(0.97) translate(-256,-256)'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><defs>{flt}</defs>{bg}<g transform="{tr}" filter="url(#h)">{body}</g></svg>'
import os
out=sys.argv[1]
for sym in ['psi','phi']:
    for m in [False,True]:
        open(f"{out}/{sym}{'_maskable' if m else ''}.svg","w").write(svg(sym,m))
