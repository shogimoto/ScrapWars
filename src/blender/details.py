"""Linked Scrap Wars detail library. Run from studio.py after the primary workshop.
Coordinates below are in the same X/up/Z space as the joint and effects renderer.
The depot has a full assembly in the rear and separate small parts in front.
"""
depot=bpy.data.scenes.new('03  Depot')
racks={}
def shelf(label):
    if label not in racks:
        racks[label]=collection(depot.collection,label)
    return racks[label]
def master(key,section,x,y,z,scale=1,yaw=0,shadow=True):
    obj=make(key,shadow=shadow)
    parts.objects.unlink(obj)
    shelf(section).objects.link(obj)
    return loc(obj,(x,y,z),yaw,scale)
gear='01   Nachschub'
work='02   Montage und Ausbau'
ruins='03   Ruinen'
biome='04   Landschaft'
fx='05   Effekte'
steel='354456'; forest='385248'; lime='84ab59'; chalk='fff5cf'; amber='ffbc16'
# Reinforced field chest with recessed panels, contrasting clasps and the
# three bright bars used by the game to signal an available refill.
box(0,.18,0,2.77,.35,1.94,night,.085)
box(0,.74,0,2.63,1.08,1.8,forest,.11,seg=2)
box(0,1.22,0,2.82,.21,1.94,black,.046)
box(0,1.406,0,2.78,.278,1.93,lime,.095,seg=2)
for s in (-1,1):
    for q in (-1,1):
        box(1.235*s,.78,.825*q,.286,1.478,.322,blue,.053)
        box(1.223*s,.274,.83*q,.423,.389,.39,iron,.06)
        box(s*1.225,1.424,.83*q,.396,.32,.386,blue,.052)
        cyl(1.228*s,1.59,.83*q,.091,.042,light,n=6)
    box(.827*s,.863,0,.354,1.561,2.042,amber,.049)
    for q in (-1,1):
        box(.827*s,.924,1.023*q,.445,.525,.114,night,.036)
        box(.827*s,.922,1.079*q,.331,.351,.061,light,.032)
        box(.827*s,.982,1.118*q,.242,.097,.033,blue,.014)
        box(.827*s,.618,1.041*q,.31,.098,.047,ivory,.011)
    box(s*1.325,.788,0,.111,.684,1.23,slate,.041)
    for j in range(3):box(s*1.385,.612+j*.14,0,.056,.073,.827,black,.009)
    box(0,.76,.933*s,1.068,.72,.084,night,.045)
    for k in (-1,0,1):box(k*.237,.773,.99*s,.14,.461-.134*abs(k),.042,yellow,.018)
box(0,1.568,0,1.228,.115,1.425,blue,.067)
for j in (-1,0,1):
    box(.303*j,1.646,0,.172,.051,.886-.264*abs(j),yellow,.022)
for q in (-1,1):box(0,1.64,.578*q,.954,.042,.054,iron,.012)
master('supply-case',gear,-11.78,.02,3.55,1.29,-.15)
ring(0,0,0,1.04,.954,.046,yellow,Z,n=40)
master('supply-ring',gear,-11.78,.062,3.55,1.87,shadow=False).rotation_euler[0]=-pi/2
cases=collection(sc.collection,'Nachschub · 10 Kisten')
for i,c in enumerate(layout['crates']):
    copyobj('supply-ring',cases,(c['x'],.075,c['z']),scale=1.93,label='Leuchtkreis %02d'%(i+1)).rotation_euler[0]=-pi/2
    copyobj('supply-case',cases,(c['x'],0,c['z']),label='Nachschub %02d'%(i+1))

# Cartoon energy orb and matching three-slot robot backpack.
lathe(0,0,0,[(-.89,.34),(-.58,.759),(-.17,.929),(.17,.929),(.58,.759),(.89,.34)],night,10)
for s in (-1,1):
    cyl(0,s*.419,0,.89,.172,amber,n=10,b=.03)
    cyl(0,s*.821,0,.513,.169,slate,n=10,b=.055)
    cyl(0,s*.918,0,.329,.073,yellow,n=10)
for i in range(5):
    a=tau*i/5
    box(.916*sin(a),0,.916*cos(a),.28,.347,.071,yellow,.015,turn(a))
master('pulse-orb',gear,-8.7,1,3.55,.91)
for stock in range(1,4):
    box(0,0,0,1.072,.593,.318,blue,.074)
    for i in range(3):
        x=(i-1)*.321
        box(x,0,-.153,.274,.478,.144,black,.038)
        if i<stock:
            cyl(x,0,-.238,.131,.412,amber,n=8,b=.043)
            cyl(x,0,-.238,.139,.11,night,n=8)
            cyl(x,.208,-.238,.086,.055,ivory,n=8)
    master('cargo-'+str(stock),gear,-8.825+stock*2.37,.64,3.53,1.87,pi)

# Freestanding four-post lift. The travelling carriage and the welding head
# are separate objects, with their origins on their guide rails.
Xc,Zc=-8,-4.1
for sx in (-1,1):
    x=4.5*sx
    for sz in (-1,1):
        z=3.63*sz
        box(x,.24,z,.977,.482,1.056,night,.099)
        box(x,.68,z,.713,.565,.776,slate,.086)
        box(x,.938,z,.767,.176,.792,amber,.04)
        box(x,3.48,z,.367,5.234,.384,amber,.039)
        box(x,3.473,z+.171*sz,.155,4.918,.102,steel,.023)
        box(x,6.163,z,.729,.532,.757,blue,.065)
        cyl(x,6.456,z,.269,.144,black,n=10)
        for k in (-1,1):
            pipe((x,5.984,z),(x,4.98,z-sz*1.206),.089,iron)
            cyl(x+.251*k,.643,z+.394*sz,.055,.06,light,Z,6)
        for j in range(6):
            box(x+sx*.191,1.34+.793*j,z,.073,.145,.387,night,.01)
    for y in (5.815,6.245):
        box(x,y,0,.295,.154,7.23,amber,.036)
    for i in range(10):
        pipe((x,5.85+.36*(i%2),-3.52+i*.704),(x,6.21-.36*(i%2),-3.52+(i+1)*.704),.068,steel,6)
    for z in (-2.44,2.44):box(x,6.392,z,.32,.119,.62,ivory,.024)
master('gantry',work,Xc,0,Zc)
for sx in (-1,1):
    for sz in (-1,1):
        x,z=4.5*sx,3.63*sz
        cyl(x,6.684,z,.219,.377,'ff6720',n=10,b=.066)
        cyl(x,6.701,z,.223,.171,yellow,n=10)
master('beacons',work,Xc,0,Zc,shadow=False)
for s in (-1,1):
    box(4.5*s,0,0,.281,.37,7.218,slate,.052)
    z=3.835*s
    box(0,0,z,9.12,.423,.326,night,.029)
    box(0,.02,z+.131*s,8.48,.241,.124,amber,.02)
    for x in (-4.49,4.49):
        box(x,0,3.63*s,.684,.768,.746,blue,.064)
        cyl(x,0,z+s*.181,.226,.183,iron,Z,12,.037)
        cyl(x,0,z+s*.289,.131,.055,black,Z,8)
    for x in (-3.15,3.15):
        for j in range(-2,3):box(x+.268*j,.012,z+.206*s,.141,.262,.048,black,0,roll(.42))
master('carriage',work,Xc,2.73,Zc)
for s in (-1,1):
    box(0,.044,s*3.989,.986,.792,.543,gold,.088)
    for x in (-.348,.348):
        cyl(x,.323,s*3.976,.169,.71,night,Z,10)
        cyl(x,.323,s*4.344,.095,.052,light,Z,8)
    box(0,.002,4.274*s,.698,.288,.089,night,.043)
    box(0,.007,4.338*s,.476,.152,.057,aqua,.024)
    cyl(0,-.401,3.991*s,.244,.248,steel,n=8)
    cyl(0,-.564,3.991*s,.122,.138,aqua,n=8)
master('welder',work,Xc+.96,2.73,Zc)
copyobj('car',shelf(work),(Xc,0,Zc))
# Raised stars sit on a slanted enamel sign above the roll-up door.
for level in range(1,6):
    box(0,0,0,4.38,.26,.998,night,.112,tilt(.46))
    box(0,.116,.077,4.16,.119,.81,steel,.069,tilt(.46))
    for k in range(5):
        cx=(k-2)*.793
        for n in range(10):
            a=n*pi/5+pi;b=a+pi/5
            r=.34 if n%2==0 else .161
            s=.161 if n%2==0 else .34
            shape([(0,.118,0),(sin(a)*r,0,cos(a)*r),(sin(b)*s,0,cos(b)*s)],[(0,1,2)],cx,.183,.098,
                  (yellow if n%2 else amber) if k<level else night,tilt(.46))
    master('rank-'+str(level),work,-.77,.426,-7.95+level*1.6,.862)
copyobj('rank-3',shelf(work),(Xc,3.81,Zc+2.28))
for b in layout['buildings']:
    if b.get('level'):copyobj('rank-'+str(b['level']),places,(b['x'],3.81,b['z']+2.28))

# Collapse the fort around a scorched, broken floor and toppled insignia.
rng24=random.Random(2437)
box(0,.143,0,10.58,.34,8.12,night,.119)
box(0,.322,0,10.06,.244,7.78,steel,.08)
box(0,.45,0,8.77,.171,6.58,'312935',.066)
for s in (-1,1):
    for q in (-1,1):
        x,z=4.34*s,3.13*q
        h=1.2+.63*(q<0)+.71*(q*s>0)
        box(x,h*.49,z,1.53,h,1.51,blue,.147,roll(s*.066))
        box(x,h*.621,z,1.555,.456,1.54,deep,.098,roll(s*.066))
        for k in range(3):
            x0=x+(k-1)*.44
            pipe((x0,h-.23,z),(x0+rng24.uniform(-.45,.45),h+rng24.uniform(.25,.69),z-.24),.076,iron,6)
    box(4.46*s,1,0,.587,1.42,5.05,slate,.046,roll(-s*.23))
    box(s*3,.826,-3.43,2.26,.79,.74,deep,.066,roll(.16*s))
    box(s*1.54,.528,3.74,.44,.199,1.932,gold,.055,turn(.19))
for i in range(48):
    a=i*2.4;r=rng24.uniform(.19,1)
    w=rng24.uniform(.29,1.47)
    box(4.4*cos(a)*r,.61+(1-r)*.814,3.23*sin(a)*r,w,w*.381,w*.717,rng24.choice([steel,night,'503e40',rust,iron]),.051,
        (rng24.uniform(-.68,.68),a,rng24.uniform(-.46,.46)))
for j in range(3):
    pipe((2.02,.939,-1.7+j*.53),(3.36,.786,1.44+j*.53),.127,copper)
for i in range(7):
    box(-1.23+i*.51,1.219+.128*i,-1.942,.474,.496,1.55,black,.069,(.3,.175,.42))
cyl(-.962,1.628,1.13,1.64,.222,black,n=24,b=.066)
cyl(-.962,1.749,1.13,1.369,.089,deep,n=20)
star(-.962,1.814,1.13,1.19,'d4b68f')
box(-.845,1.864,1.2,.102,.107,2.614,night,0,turn(-.48))
master('hq-ruin',ruins,7.36,0,-3.94)

# These small sculpted silhouettes are instanced by the live renderer.
# The editor uses a display colour. Animated effects receive their own tint.
def lump(n,levels,colour,seed=12,rough=.12):
    r=random.Random(seed)
    pts=[];faces=[]
    for j,(y,w) in enumerate(levels):
        for i in range(n):
            a=tau*(i+.22*(j%2))/n
            radius=w*(1+r.uniform(-rough,rough))
            pts.append((radius*sin(a),y+r.uniform(-rough,rough)*.62,radius*cos(a)))
            if j:
                p=n*(j-1)+i;q=n*(j-1)+(i+1)%n
                faces.extend([(p,q,p+n),(p+n,q,q+n)])
    faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
    shape(pts,faces,0,0,0,colour)
def band(r,inner,n,colour,rough=0):
    points=[];faces=[]
    for i in range(n):
        a=tau*i/n
        f=1+rough*(sin(a*5)+.46*cos(a*3)+.35*sin(a*13))
        points.extend([(q*f*cos(a),q*f*sin(a),0) for q in (r,inner)])
        k=i*2;l=(k+2)%(2*n)
        faces.append((k,l,l+1,k+1))
    shape(points,faces,0,0,0,colour)
def sample(key,index,size=.91,y=1):
    return master(key,fx,-13.75+index*2.5,y,8.16,size,shadow=False)
lump(7,[(-.95,.32),(-.28,.94),(.39,.92),(.96,.24)],'ff9145',183,.128)
sample('burst',0)
lathe(0,0,0,[(-.5,.041),(.181,.499),(.408,.952),(.5,.644)],yellow,7)
sample('spark',1,.84)
box(0,0,0,.99,.396,.85,slate,.084)
box(-.254,.258,0,.28,.218,.84,iron,.04)
for s in (-1,1):cyl(.231,.24,.209*s,.096,.12,light,n=6)
sample('shard',2,1.52)
lump(6,[(-.91,.336),(-.23,.975),(.43,.92),(.89,.272)],'6c6d79',435,.219)
sample('plume',3)
lump(5,[(-.437,.194),(-.106,.544),(.349,.402)],'ac6540',32,.124)
sample('chip',4,1.48)
lump(6,[(-.491,.258),(-.15,.608),(.335,.476),(.546,.173)],'e4bd8f',9,.129)
sample('dust',5,1.48)
lathe(0,0,0,[(-.501,.133),(-.271,.4),(.05,.46),(.699,.022)],aqua,6)
sample('drop',6,1.5)
for key,index,width,rough,c in [('wave',7,.915,.067,aqua),('shock',8,.942,.012,ivory),('scorch',9,.005,.112,'70433e')]:
    band(1,width,40,c,rough)
    sample(key,index,.98,.12).rotation_euler[0]=-pi/2
lathe(0,0,0,[(-1.32,.19),(-.54,.797),(.19,.984),(1.392,.274)],white,8)
cyl(0,-.418,0,.816,.22,gold,n=8)
sample('pulse',10,.65)
lump(6,[(-.82,.35),(-.12,.956),(.676,.56)],'ff631d',519,.177)
sample('cinder',11,.82)
if volcanic:
    # Magma visible between isolated black plates.
    lump(8,[(-.93,.389),(-.43,.883),(.376,.925),(.881,.341)],'ff8c0b',238,.11)
    for i in range(15):
        a=i*2.4; y=(i%3-1)*.52
        r=.859-.31*abs(y)
        box(sin(a)*r,y,cos(a)*r,.549,.424,.366,['422638','713733','352536'][i%3],.134,(.24-y,a,.6*sin(a)))
    lathe(0,0,0,[(.75,.34),(.925,.229)],yellow,7)
    master('magma',biome,4.41,1.52,3.54,1.42)
    lump(6,[(-.85,.29),(-.21,.916),(.565,.793),(.924,.34)],'594251',89,.139)
    master('ash',biome,8.29,1.379,3.64,1.38)
    lump(10,[(-.57,.553),(-.21,.938),(.63,.844),(.938,.39)],'ffca27',18,.08)
    master('lava-dome',biome,11.89,.63,3.64,1.49)
if frost:
    for i in range(6):
        a=tau*i/6
        shape([(-.096,0,0),(.096,0,0),(.09,.6,0),(.42,.84,0),(.093,.769,0),(0,1.14,0),(-.093,.769,0),(-.42,.84,0),(-.09,.6,0)],
              [(0,1,2,8),(2,3,4),(2,4,6,8),(4,5,6),(6,7,8)],0,0,0,'dff8ff',roll(a))
    master('snowflake',biome,8.2,1.56,3.46,1.62,shadow=False).rotation_euler[0]=-.48
if jungle:
    # Reeds, the paired pads of a water lily and low plants at the tree line.
    def leaf3(x,y,z,a,h,r,w,c,tip):
        pts=[(0,0,0),(-w,.46*h,r*.45),(0,.68*h,.46*r),(w,.46*h,r*.45),(0,h,r)]
        shape(pts,[(0,1,2),(0,2,3)],x,y,z,c,turn(a))
        shape(pts,[(1,4,2),(2,4,3)],x,y,z,tip,turn(a))
    for i in range(7):
        a=2.4*i
        leaf3(0,0,0,a,.719+.33*cos(a),.46+.33*sin(a),.093,'477932','90c732')
    for s in (-1,1):
        pipe((.06*s,0,0),(.2*s,1.11,0),.029,'80ad32',5)
        cyl(.2*s,1.18,0,.079,.304,'a96328',n=6)
        cyl(.2*s,1.323,0,.064,.043,'ffcb58',n=6)
    master('reed',biome,2.38,.014,3.58,1.49)
    for bloom in (False,True):
        for x,z,r,c in [(0,0,.418,'54af40'),(.391,.356,.261,'92ca39')]:
            pts=[(x,.092,z)]+[(x+r*sin(.22+i*.53),.069,z+r*cos(.22+i*.53)) for i in range(12)]
            shape(pts,[(0,i+1,i+2) for i in range(11)],0,0,0,c)
            shape(pts,[(0,3,4),(0,5,6),(0,9,10)],0,.007,0,'b2d53f')
        if bloom:
            for i in range(8):
                leaf3(0,.098,0,tau*i/8,.265+.08*(i%2),.289,.112,'ff5895','ffc7db')
            cyl(0,.316,0,.118,.145,'ffcb2b',n=7)
        master('water-lily' if bloom else 'lily-pad',biome,7.1 if bloom else 4.52,.012,3.91,1.73)
    for i in range(9):
        a=i*2.4
        leaf3(0,0,0,a,.86+.384*sin(a),.828+.298*cos(a),.203,'0e653a','7ebd33' if i%2 else '2b9d44')
    master('fern',biome,9.97,.024,3.44,1.54)
    for i in range(5):
        leaf3(0,.08,0,i*2.4,1.04+.26*sin(i),.373,.131,'f44d24','ffb732')
    master('heliconia',biome,12.631,.042,3.59,1.63)
    plants=collection(sc.collection,'Schilf, Farne und Wasserblumen')
    for key,x,z,size,a in layout['wetlands']:
        copyobj(key,plants,(x,.033,z),1,a,size)

# These display plinths belong only to the project, never the game.
def bench(key,x,z,w,d,c):
    box(x,-.29,z,w,.55,d,c,.132)
    for s in (-1,1):
        box(x,-.038,z+s*(d*.5-.193),w-.51,.066,.059,'8297a5')
        for side in (-1,1):cyl(x+s*(w*.5-.262),.018,z+side*(d*.5-.268),.076,.042,iron,n=6)
    o=make(key)
    parts.objects.unlink(o)
    shelf('00   Präsentationsflächen').objects.link(o)
    del models[key]
    del o['asset_key']
bench('Boden',0,0,120,105,'15212e')
# Lower backdrop below the platforms.
bpy.data.objects['Boden'].location.z=-.66
for i,(x,z,w,d) in enumerate([(-8,-4.1,11.6,10.05),(-.77,-4.1,4.18,10.05),(7.36,-4.1,11.52,10.05),
                              (-7.05,3.54,13.52,4.13),(6.54,3.54,12.93,4.13),(0,8.1,30.34,4.03)]):
    bench('Platte '+str(i+1),x,z,w,d,'2d4051' if i%2 else '394959')
if frost:
    copyobj('pine',shelf(biome),(3.74,.026,3.54),scale=1.09)
    copyobj('metal-pile',shelf(biome),(11.86,.02,3.62),scale=.8)
elif not jungle and not volcanic:
    copyobj('cactus',shelf(biome),(2.391,.02,3.56),scale=1.16)
    copyobj('scrap',shelf(biome),(6.1,.02,3.43),yaw=.34)
    copyobj('fence',shelf(biome),(10.756,.02,3.6),yaw=-.36,scale=.84)
