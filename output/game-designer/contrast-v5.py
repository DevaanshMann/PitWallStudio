# Contrast ratios for design-doc-v5.md (WCAG 2 relative luminance). Run: python3 output/game-designer/contrast-v5.py
# Source: tasks/in-progress/21-game-designer-design-v5.md
def lin(c):
    c=c/255; return c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
def L(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16) for i in (0,2,4)]
    return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)
def cr(a,b):
    la,lb=L(a),L(b); hi,lo=max(la,lb),min(la,lb); return (hi+0.05)/(lo+0.05)
def mix(fg,bg,a):
    f=[int(fg.lstrip('#')[i:i+2],16) for i in (0,2,4)]; g=[int(bg.lstrip('#')[i:i+2],16) for i in (0,2,4)]
    return '#'+''.join('%02X'%round(a*x+(1-a)*y) for x,y in zip(f,g))
pairs=[('#0B0F14','#3FCF6E','banner green'),('#111111','#FFB020','banner sc'),('#111111','#FFD23F','banner vsc'),
('#FFB020','#10161E','track SC'),('#FFD23F','#10161E','track VSC'),('#66738C','#10161E','track'),
('#FF7A7A','#141A22','red'),('#FF9F5A','#141A22','orange'),('#B9A2FF','#141A22','violet'),('#3FCF6E','#141A22','green'),
('#FFB020','#141A22','amber'),('#FFD23F','#141A22','yellow'),('#A9B3C1','#141A22','muted'),('#F1F4F8','#2B2147','player'),
('#8B5CF6','#141A22','violet line'),('#B9A2FF','#141A22','player line light'),
('#0B0F14','#36C2FF','primary'),('#05131C','#36C2FF','primary btn'),('#F1F4F8','#141A22','text'),('#A9B3C1','#1C2430','muted popup'),
('#E5484D','#141A22','S fill'),('#FFD23F','#141A22','M fill'),('#F1F4F8','#141A22','H fill'),('#F1F4F8','#1C2430','text popup'),
('#C9CFDA','#2B2147','player muted'),('#3FCF6E','#2B2147','green on player'),('#FF7A7A','#2B2147','red on player'),
]
for f,b,n in pairs: print(f"{n:20s} {f} {b} {cr(f,b):.2f}")
sc=mix('#FFB020','#141A22',0.18); vsc=mix('#FFD23F','#141A22',0.10)
print('sc band',sc, 'amber text',round(cr('#FFB020',sc),2),'white',round(cr('#F1F4F8',sc),2), 'violet line', round(cr('#B9A2FF',sc),2))
print('vsc band',vsc,'yellow text',round(cr('#FFD23F',vsc),2),'white',round(cr('#F1F4F8',vsc),2),'violet line', round(cr('#B9A2FF',vsc),2))
for t in ['#FFFFFF','#F1F4F8']: print('box btn', t, round(cr(t,'#C2410C'),2), round(cr(t,'#B42318'),2))
print('box armed', round(cr('#0B0F14','#3FCF6E'),2))
