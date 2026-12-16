"""Scrap Wars environments. Build with Blender 4.3 or newer in background mode."""
import bpy, bmesh, random, math, sys, json, os, struct, gzip, base64, time
from pathlib import Path
from math import sin, cos, pi, tau, sqrt
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
from functools import lru_cache
import numpy as np
root=Path(__file__).resolve().parent
frost = '--frostwerk' in sys.argv
volcanic='--vulkan' in sys.argv
first=-24 if volcanic else -52
jungle='--delta' in sys.argv
layout=json.loads((root/('vulkan-layout.json' if volcanic else 'delta-layout.json' if jungle else 'winter-layout.json' if frost else 'layout.json')).read_text())
title=layout.get('title','Rust Valley')
channels=(1,) if frost else (-1,1)
plant = 'kapok' if jungle else 'pine' if frost else 'cactus'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.name='01  '+title
sc.view_settings.view_transform='Standard'
sc.unit_settings.system='METRIC'
kit=bpy.data.scenes.new('02  Modellwerkstatt')
kit.view_settings.view_transform='Standard'
def collection(parent,name):
    c=bpy.data.collections.new(name)
    parent.children.link(c)
    return c
parts=collection(kit.collection,'Baugruppen')
land=collection(sc.collection,title+'  |  Gelände')
models={}
# Design in local game coordinates. Blender is right handed, +Z up.
def bz(p): return (p[0],-p[2],p[1])
def srgb(value):
    rgb=bytes.fromhex(value)
    return tuple((v/255/12.92 if v<=10 else ((v/255+.055)/1.055)**2.4) for v in rgb)+(1,)
paint='ff6017'; trim='ffad35'; deep='ae3016'
night='142033'; black='0b121e'; blue='263950'; slate='435872'; iron='778ca0'; light='bdcfd5'; ivory='fff0c8'
gold='ffb32a'; yellow='ffe251'; copper='bd6231'; rust='863827'; red='ff3b32'; aqua='53ecec'; glass='175276'; white='fffcf2'
teams=[[paint,trim,deep],['02c8cd','6bfff1','006079'],['aca992','ece4c9','585769']]
palette=[]; mats={}
def material(h):
    if h not in mats:
        name={paint:'Lack',trim:'Lichtkante',deep:'Unterlack',night:'Stahlblau',black:'Gummi',iron:'Stahl',ivory:'Elfenbein'}.get(h,'SW - '+h)
        m=bpy.data.materials.new(name)
        m.diffuse_color=srgb(h)
        m.roughness=.38 if h in [paint,trim,glass] else .63
        m.metallic=.26 if h in [slate,iron,light] else .05
        mats[h]=m
        palette.append(h)
    return mats[h]
for h in teams[0]: material(h)
class Builder:
    def __init__(self):
        self.pts=[]; self.faces=[]; self.cols=[]
    def add(self,vs,fs,c):
        n=len(self.pts)
        self.pts.extend(vs)
        self.faces.extend(tuple(n+i for i in f) for f in fs)
        self.cols.extend([c]*len(fs))
m=Builder()
def make(name,world=False,shadow=True):
    global m
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([bz(p) for p in m.pts],[],m.faces)
    assert not mesh.validate(), name
    slot={h:i for i,h in enumerate(dict.fromkeys(m.cols))}
    for h in slot:mesh.materials.append(material(h))
    mesh.polygons.foreach_set('material_index',np.array([slot[h] for h in m.cols],dtype='i'))
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    (land if world else parts).objects.link(obj)
    obj['asset_key']=name
    obj['shadow']=shadow
    obj['world']=world
    models[name]=obj
    m=Builder()
    return obj
@lru_cache(maxsize=600)
def cuboid(w,h,d,b,segments):
    bm=bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    bmesh.ops.scale(bm,vec=(w,h,d),verts=bm.verts[:])
    if b:
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(b,.465*min(w,h,d)),segments=segments,profile=.5,affect='EDGES')
    bm.verts.index_update()
    vs=[tuple(v.co) for v in bm.verts]
    fs=[tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return vs,fs
def shape(vs,fs,x,y,z,c,rot=None):
    if rot:
        R=rot if isinstance(rot,Matrix) else Euler(rot,'ZXY').to_matrix()
        vs=[R@Vector(p) for p in vs]
    m.add([(p[0]+x,p[1]+y,p[2]+z) for p in vs],fs,c)
def box(x,y,z,w,h,d,c,b=0,rot=None,seg=1):
    shape(*cuboid(w,h,d,b,seg),x,y,z,c,rot)
def turn(y):return (0,y,0)
def tilt(x):return (x,0,0)
def roll(z):return (0,0,z)
Z=tilt(pi/2); X=roll(-pi/2)
def lathe(x,y,z,rings,c,n=12,rot=None,cap=True):
    vs=[(r*sin(tau*i/n),h,r*cos(tau*i/n)) for h,r in rings for i in range(n)]
    fs=[]
    for j in range(len(rings)-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n
            fs.append((a,b,b+n,a+n))
    if cap: fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
    shape(vs,fs,x,y,z,c,rot)
def cyl(x,y,z,r,h,c,rot=None,n=12,b=0):
    b=min(r*.65,h*.44,b)
    rings=[(-h/2,r),(h/2,r)] if not b else [(-h/2,r-b),(-h/2+b,r),(h/2-b,r),(h/2,r-b)]
    lathe(x,y,z,rings,c,n,rot)
def ring(x,y,z,r,inside,h,c,rot=None,n=16):
    lathe(x,y,z,[(-h/2,r),(h/2,r),(h/2,inside),(-h/2,inside),(-h/2,r)],c,n,rot,False)
def pipe(a,b,r,c,n=8):
    delta=Vector(b)-Vector(a)
    cyl(*((Vector(a)+Vector(b))*.5),r,delta.length,c,Vector((0,1,0)).rotation_difference(delta).to_matrix(),n)
def rivets(w,y,z,c=light,x=0,r=.04):
    for i in [-1,1]:cyl(x+i*w,y,z,r,.034,c,Z,6)
def lamp(x,y,z,w,h,c):
    box(x,y,z,w,h,.12,black,.035)
    box(x,y,z+.065,w*.8,h*.68,.04,c,.015)
def aerial(h):
    cyl(0,h*.48,0,.039,h*.96,night,n=7)
    cyl(0,.1,0,.106,.23,iron,n=9,b=.025)
    cyl(0,.23,0,.078,.076,black,n=9)
    cyl(0,h,0,.095,.18,red,n=10,b=.03)
    cyl(0,h+.071,0,.073,.043,ivory,n=10)
def warning(x,y,z,count,unit=.34):
    box(x,y,z,unit*(count+.22),unit*.92,.096,black,.025)
    for i in range(count):
        box(x+unit*(i-(count-1)*.5),y,z+.051,unit*.48,unit*.87,.035,gold,0,roll(-.39))
def jaws(t,tool):
    big=t==2
    cyl(0,0,0,.294 if big else .235,.48,night,X,b=.04)
    box(0,.038,0,.57 if big else .48,.51,.69,paint,.105,seg=2)
    box(0,.164,0,.60 if big else .50,.084,.5,ivory if t==1 else deep,.029)
    cyl(0,-.31,.063,.17,.42,slate,tilt(-.32),10)
    if tool:
        box(0,-.205,.54,.49,.5,1.08,blue,.075)
        box(0,-.058,.48,.52,.21,.76,slate,.033)
        for i in range(3): box(0,.046,.33+i*.15,.35,.035,.063,night)
        cyl(0,-.195,1.158,.173,.4,iron,Z,12,.013)
        cyl(0,-.195,1.327,.2,.17,night,Z,12,.02)
        ring(0,-.195,1.414,.162,.116,.032,trim,Z)
        cyl(0,-.195,1.419,.11,.015,black,Z)
    else:
        box(0,-.62,.16,.47,.42,.49,paint,.085,seg=2)
        cyl(0,-.81,.18,.224,.128,iron,b=.025)
        box(0,-.995,.185,.446,.317,.41,night,.085)
        for dx in [-.142,0,.142]:
            box(dx,-1.088,.32,.115,.245,.224,iron,.042)
for t in range(3):
    prefix='bot'+str(t)+'.'
    cyl(0,-.196,0,.138,.52,iron,n=10)
    cyl(0,-.219,0,.178,.1,night,n=10)
    box(0,-.461,.1,.567,.299,.83,black,.07)
    box(0,-.35,.122,.558,.245,.758,slate,.077)
    box(0,-.33,.306,.56,.132,.408,paint,.044)
    for z in [-.17,.064,.304]: box(0,-.525,z,.587,.121,.1,night,.017)
    make(prefix+'foot')
    box(0,.025,0,1.076,.781,.762,blue,.118,seg=2)
    box(0,.14,.088,1.072,.454,.84,paint,.102)
    box(0,-.2,.045,.926,.129,.791,black,.049)
    lamp(0,.16,.511,.53,.27,aqua if t==1 else yellow)
    rivets(.416,.136,.509)
    cyl(0,.47,0,.327,.247,iron,b=.032)
    box(0,.041,-.42,.84,.662,.353,night,.084)
    for j in range(3):box(0,-.106+.14*j,-.609,.58,.076,.065,iron,.019)
    for sign in [-1,1]:box(.437*sign,-.115,-.41,.112,.48,.285,deep,.045)
    make(prefix+'trunk')
    # A squarish helmet, a swept visor and a reinforced heavy's crown.
    wide=[1.57,1.61,1.693][t]
    box(0,.013,-.03,wide,1.14,1.244,paint,.225,seg=3)
    box(0,.007,-.373,wide*.947,.996,.611,deep,.171,seg=2)
    box(0,-.036,.448,1.49,.94,.46,night,.19,seg=3)
    box(0,-.061,.61,1.36,.764,.212,black,.105,seg=2)
    box(0,.204,.72,.925,.029,.019,'235073')
    box(0,-.401,.651,.646,.077,.102,iron,.031)
    for side in (-1,1):
        x=side*wide*.5
        cyl(x,-.036,-.02,.37,.242,night,X,16,.049)
        cyl(x+side*.124,-.036,-.02,.265,.097,slate,X,14,.034)
        cyl(x+side*.172,-.036,-.02,.157,.07,trim,X,12,.021)
        cyl(x+side*.219,-.036,-.02,.071,.036,black,X,6)
        for j in range(3):box(.365*side,-.197+j*.152,-.683,.414,.079,.062,black,.019)
    if t==0:
        for x,w in [(.256,.184),(.443,.054)]:box(x,.587,-.024,w,.036,.919,ivory,.015)
        box(0,.425,.541,1.311,.121,.273,trim,.055)
    if t==1:
        box(0,.531,-.293,2.033,.162,.494,night,.06)
        box(0,.473,.485,1.76,.151,.65,paint,.069,tilt(.105))
        box(0,.589,-.028,.24,.055,1.051,ivory,.02)
        for side in (-1,1):box(.825*side,.426,-.379,.143,.396,.565,trim,.052,tilt(-.25))
    if t==2:
        box(0,.516,-.021,1.73,.344,1.421,blue,.127,seg=2)
        for i in [-1,1]:
            box(.51*i,.684,-.029,.254,.067,1.158,gold,.027)
            box(.36*i,.34,.637,.739,.151,.155,slate,.047,roll(.18*i))
        for x in [-.19,0,.19]:box(x,.696,-.202,.09,.04,.48,black)
    make(prefix+'head')
    for s in [-1,1]:
        r=roll(-.32*s if t==2 else .0)
        box(.304*s,0,0,.432 if t==1 else .216,.192 if t==1 else .393,.073,aqua if t==1 else yellow,.032,r,2)
        box(.304*s,.02,.036,.35 if t==1 else .136,.102 if t==1 else .265,.018,white,.008,r)
    make(prefix+'eyes')
    aerial(.93 if t==1 else .703);make(prefix+'aerial')
    jaws(t,False);make(prefix+'arm')
    jaws(t,True);make(prefix+'tool')
print('Robot parts',len(models),flush=True)
# Chassis, suspension and crew are separate so they can be animated independently.
for bug in (True,False):
    code='true' if bug else 'false'
    box(0,.69,0,2.19,.76,3.54,night,.145)
    for sign in (-1,1):
        if bug:
            for z in (-1.325,1.325):
                cyl(sign*1.03,.69,z,.169,.62,iron,X)
            pipe((sign*.99,.496,-.67),(sign*.99,.496,.67),.097,light)
        else:
            box(sign*1.238,.623,0,.812,1.253,4.24,black,.278,seg=3)
            box(sign*1.26,1.226,0,.873,.252,4.09,slate,.091)
            for i in range(10):
                z=(i-4.5)*.381
                box(sign*1.29,1.328,z,.882,.116,.14,night,.019)
                box(sign*1.641,.153,z,.116,.195,.242,slate,.024)
            for f in (-1,1):
                for i in range(3):box(sign*1.251,.34+i*.29,2.116*f,.753,.127,.072,slate,.019)
    make('base-'+code)
    for s in (-1,1):
        r=.664 if bug else .461
        cyl(s*1.331,0,0,r,.818,black,X,16,.077)
        if bug:
            for i in range(14):
                a=tau*i/14
                box(s*1.329,.646*cos(a),.646*sin(a),.776,.073,.161,night,0,tilt(a))
        cyl(s*1.73,0,0,.474 if bug else .351,.099,iron,X,14,.034)
        cyl(s*1.791,0,0,.365 if bug else .283,.045,blue,X,14)
        cyl(s*1.835,0,0,.192 if bug else .134,.091,copper,X,10,.024)
        for i in range(5):
            a=tau*i/5;rad=.276 if bug else .208
            cyl(s*1.823,rad*sin(a),rad*cos(a),.049,.039,light,X,6)
    make('axle-'+code)
for t in range(3,6):
    bug=t==3
    box(0,1.058,0,2.446,.598,3.776,blue,.141)
    box(0,1.292,0,2.592,.61,3.669,paint,.157,seg=2)
    box(0,1.008,1.863,2.323,.236,.227,night,.064)
    box(0,1.211,1.86,1.147,.366,.132,black,.029)
    for i in range(6):box((i-2.5)*.171,1.224,1.937,.077,.264,.063,iron,.015)
    for s in (-1,1):
        lamp(.868*s,1.26,1.839,.432,.286,ivory)
        lamp(.936*s,1.207,-1.939,.285,.178,red)
        box(s*1.21,1.463,0,.606,.204,3.683,deep,.082)
        for j in range(4):
            box(s*1.287,1.546,(j-1.5)*.868,.531,.1,.765,paint,.048)
            box(s*1.378,1.599,(j-1.5)*.868,.057,.024,.493,trim)
        cyl(s*.85,1.36,-1.799,.138,.85,night,b=.047)
        ring(s*.85,1.801,-1.799,.157,.093,.091,iron,n=10)
    if bug:
        box(0,1.765,.19,2.165,.982,1.953,night,.191,seg=2)
        box(0,1.826,1.137,1.91,.567,.115,glass,.037,tilt(-.261))
        for s in (-1,1):
            box(s*.927,1.806,1.171,.152,.736,.141,iron,.052,tilt(-.261))
            box(s*1.069,1.815,.188,.107,.52,1.39,glass,.052)
            box(s*1.121,1.802,.149,.063,.563,.107,night)
            box(s*.68,1.586,1.497,.291,.045,.58,ivory,.015)
        box(0,2.165,.236,2.246,.221,1.949,paint,.094)
        box(0,1.629,-1.244,1.271,.302,.978,slate,.099)
        for j in range(5):box(0,1.797,-1.604+.174*j,1.04,.062,.1,night,.022)
    else:
        cyl(0,1.593,0,1.235,.351,night,n=16,b=.07)
        box(0,1.975,-.062,2.431,.921,2.464,deep,.212,seg=2)
        box(0,2.161,-.058,2.339,.823,2.445,paint,.201,seg=2)
        for side in (-1,1):
            box(1.13*side,2.109,-.046,.224,.506,1.62,blue,.092)
            for i in range(3):box(1.254*side,2.11,(i-1)*.43,.078,.297,.221,iron,.03,tilt(-.24))
            box(.861*side,2.573,-.087,.149,.038,1.729,ivory,.014)
        for x in ([-.399,.399] if t==5 else [0]):
            cyl(x,2.097,1.218,.324,.583,night,Z,12,.052)
            cyl(x,2.097,2.192,.201,2.171,slate,Z,12,.034)
            for z,c in [(1.558,iron),(2.251,black),(3.076,iron)]:
                cyl(x,2.097,z,.235,.139,c,Z)
            cyl(x,2.097,3.253,.294,.553,night,Z,12,.049)
            ring(x,2.097,3.528,.239,.167,.051,iron,Z,12)
        warning(0,2.08,-1.35,6,.22)
    scale={3:.89,4:1,5:1.18}[t]
    m.pts=[tuple(v*scale for v in p) for p in m.pts]
    make('vehicle'+str(t))
# Bevel and shade the fleet in the same local coordinates as its joints.
for name,shapes in layout['fleetParts'].items():
    for spec in shapes:
        shape_kind,x,y,z,w,h,d,c,b,yaw,pitch,bank=spec[:12]
        rot=(pitch,yaw,bank)
        if shape_kind=='box':box(x,y,z,w,h,d,c,b,rot,2 if b>.09 else 1)
        else:cyl(x,y,z,w,h,c,rot,spec[12],b)
    make(name)
cyl(0,.05,0,.914,.173,blue,n=20,b=.041)
cyl(0,.147,0,.767,.086,black,n=20)
for i in range(10):cyl(.834*sin(tau*i/10),.153,.834*cos(tau*i/10),.047,.062,light,n=6)
make('rim')
cyl(0,0,.82,.836,.151,night,n=18,b=.041)
cyl(0,.112,.82,.739,.146,paint,n=18,b=.042)
ring(0,-.106,.82,.66,.543,.1,iron,n=16)
cyl(0,-.091,.82,.558,.09,blue,n=16)
box(0,.191,.82,.226,.041,1.362,ivory,.014)
box(0,.226,.82,.645,.084,.173,blue,.025)
cyl(0,.012,0,.11,.868,slate,X)
make('lid')
aerial(1.46);make('vehicle-aerial')
# Small props for breaks
cyl(0,0,0,.339,.978,'195472',n=16,b=.073)
for s in (-1,1):
    cyl(0,s*.457,0,.365,.071,light,n=16,b=.018)
    cyl(0,s*.321,0,.349,.102,yellow,n=16)
cyl(0,.499,0,.313,.033,iron,n=16)
cyl(0,.52,-.126,.082,.022,black,n=10)
box(0,.534,.043,.115,.033,.183,light,.016)
for i in range(4):
    a=pi*.5*i
    for radius,z,c in [(.219,.337,gold),(.119,.358,night)]:
        cyl(z*sin(a),-.021,z*cos(a),radius,.029,c,(pi/2,a,0),12)
make('rest-oil')
ring(0,0,0,.309,.137,.35,slate,n=16)
for s in (-1,1):ring(0,s*.182,0,.249,.133,.037,copper,n=12)
for i in range(12):
    a=i*pi/6
    box(.342*sin(a),0,.342*cos(a),.109,.29,.135,iron if i%3 else gold,.016,turn(a))
make('rest-football')
for i in range(5):
    a=i*tau/5
    lathe(.132*sin(a),.132*cos(a),0,[(-.122,.132),(.156,.008)],yellow,6,roll(-a))
make('rest-star',shadow=False)
for s in (-1,1):box(0,s*.161,0,.375,.098,.083,white,.022)
box(0,0,0,.099,.462,.072,ivory,.024,roll(-.73));make('rest-sleep',shadow=False)
print('Vehicles and props',len(models),flush=True)
# Industrial landmarks. Courtyard markings, shutters and raised ventilation units.
def fan(x,y,z,r):
    cyl(x,y,z,r,.188,night,n=20)
    ring(x,y+.13,z,r*.995,r*.83,.132,iron,n=20)
    for i in range(7):
        a=i*tau/7
        box(x+.49*r*sin(a),y+.104,z+.49*r*cos(a),r*.237,.103,r*.537,slate,.027,turn(a+.36))
    cyl(x,y+.177,z,r*.23,.211,trim,n=10,b=.029)
def tower(x,y,z,h,r):
    cyl(x,y+.109,z,r*1.35,.324,black,n=16,b=.056)
    cyl(x,y+.5*h,z,r,h,slate,n=16)
    for k,color in enumerate([iron,paint,ivory,paint,iron]):
        cyl(x,y+h*(.15+k*.183),z,r*1.044,h*.147,color,n=16)
    ring(x,y+h,z,r*1.216,r*.787,.331,night,n=16)
    cyl(x,y+h+.035,z,r*.814,.086,black,n=16)
def star(x,y,z,r,c):
    for i in range(10):
        a=i*pi/5;b=a+pi/5
        u=r*(.447 if i%2 else 1);v=r*(1 if i%2 else .447)
        m.add([(x,y+.08,z),(x+sin(a)*u,y,z+cos(a)*u),(x+sin(b)*v,y,z+cos(b)*v)],[(0,1,2)],c)
for kind in ['hq','bot','car']:
    hq=kind=='hq'
    w,d,h=(9.85,7.36,3.98) if hq else (7.68,5.86,3.06)
    box(0,.188,0,w+.79,.492,d+.79,night,.179)
    box(0,.514,0,w+.446,.411,d+.446,iron,.152)
    box(0,h*.519,0,w-.607,h-.394,d-.485,slate,.243)
    box(0,h-.579,0,w-.088,.71,d-.052,paint,.154)
    box(0,h-.128,0,w,.293,d,black,.093)
    box(0,h+.197,0,w-.11,.454,d-.118,iron,.135)
    box(0,h+.441,0,w-.687,.161,d-.698,blue,.057)
    for side in (-1,1):
        for end in (-1,1):
            x=side*(w*.5-.506);z=end*(d*.5-.535)
            box(x,h*.538,z,1.457,h+.189,1.478,night,.225)
            box(x,h*.562,z,1.55,h*.725,1.588,deep,.186)
            box(x,h*.681,z,1.581,h*.435,1.621,paint,.167)
            box(x,.547,z,1.814,1.012,1.773,blue,.196)
            for i in [0,1]:
                box(x,.32+i*.362,z,1.817,.123,1.782,iron,.046)
            box(x,h+.192,z,1.612,.509,1.574,slate,.106)
            box(x,h+.503,z,1.38,.223,1.38,paint,.083)
            cyl(x,h+.657,z,.372,.128,night,n=8)
            cyl(x,h+.759,z,.232,.13,yellow,n=8,b=.036)
            for i in range(3):box(x,h*.707-.177*i,z+.81*end,.731,.088,.062,black)
        x=side*(w*.5-.183)
        for i in range(-3,4):
            box(x,h*.514,i*.44,.378,h*.532,.178,night,.032)
        box(x+side*.189,h*.512,0,.112,.187,2.994,trim,.04)
        z=side*d*.5
        box(0,h*.49,z,4.562,h*.859,.39,night,.119)
        for i in range(7):box(0,.64+(h-.817)/7*i,z+side*.201,3.727,(h-.845)*.119,.123,slate,.026)
        for f in [-1,1]:
            box(f*2,h*.492,z+side*.248,.329,h*.779,.588,iron,.085)
            box(f*1.702,h*.58,z+side*.318,.146,.496,.106,aqua,.028)
            box(f*1.91,.121,z+side*.92,.29,.237,1.616,gold,.058)
        box(0,.142,z+side*.938,3.528,.29,1.576,blue,.082)
        for j in range(6):box(0,.299,z+(j*.2+.363)*side,3.48,.083,.061,slate)
        box(0,h-.373,z+side*.354,4.825,.592,.551,iron,.084)
        warning(0,h-.368,z+side*.669,12,.351)
        box(0,h+.12,z+side*.144,3.012,.202,.263,ivory,.062)
    if hq:
        box(0,4.863,0,6.212,1.079,4.805,night,.272)
        box(0,5.523,0,5.737,1.359,4.086,paint,.311,seg=2)
        box(0,6.236,0,5.996,.298,4.324,blue,.109)
        box(0,6.479,0,5.688,.302,4.013,ivory,.123)
        for side in (-1,1):
            box(0,5.603,side*2.044,5.177,.703,.156,black,.065)
            for i in range(-2,3):
                box(i*.968,5.596,side*2.136,.821,.427,.054,glass)
                box(i*.968,5.732,side*2.168,.821,.104,.033,aqua)
            for j in range(3):box(side*2.882,5.616,(j-1)*1.038,.073,.452,.92,glass)
            for z in (-1.36,1.36):
                cyl(side*2.335,6.661,z,.169,.149,iron,n=8)
        cyl(0,6.664,0,1.628,.247,night,n=24,b=.066)
        cyl(0,6.81,0,1.364,.134,paint,n=24,b=.046)
        star(0,6.89,0,1.222,ivory)
        for j in [0,1]:
            x=-3.875;z=1.054-j*2.021
            cyl(x,5.486,z,.18,2.295+j*1.751,iron)
            cyl(x,6.726+.824*j,z,.208,.273,red)
            fan(x,4.556,z,.695)
        cyl(3.783,5.103,0,.324,1.36,blue)
        lathe(3.783,5.89,0,[(-.33,.266),(.24,1.26),(.348,1.251),(-.116,.397)],ivory,20,(.48,.04,-.42),False)
        pipe((3.78,5.799,0),(4.343,6.86,.557),.061,night)
        cyl(4.343,6.86,.557,.218,.204,gold)
    else:
        box(-.637,h+.794,0,3.918,.665,3.988,paint,.196)
        for z in (-.98,.98):fan(-.433,h+1.195,z,.893)
        for i in range(8):box(-1.938,h+1.154,-1.34+.384*i,.589,.093,.149,night)
        for i in (0,1):
            x,z=2,-1.193+2.291*i
            tower(x,h+.476,z,3.698-i*1.207,.539)
            pipe((x,h+1.126,z),(1.028,h+1.126,z),.181,copper)
        if kind=='car':
            for j in (-1,1):
                cyl(-2.976,h+1.004,j*.85,.548,1.62,copper,Z,12,.114)
                for k in (-1,1):cyl(-2.976,h+1.004,j*.85+k*.478,.574,.14,blue,Z)
        else:
            for j in range(3):cyl(-2.887,h+1.075,.756*j-.81,.286,1.193,light,n=10,b=.053)
    make(kind)
# Capture pylons and wind-shaped pennants
cyl(0,.14,0,1.87,.304,night,n=16,b=.073)
cyl(0,.309,0,1.683,.169,paint,n=16)
cyl(0,.476,0,1.42,.221,slate,n=16,b=.062)
for i in range(8):
    a=i*pi/4
    box(1.49*sin(a),.515,1.49*cos(a),.596,.407,.457,night,.083,turn(a))
    box(1.49*sin(a),.742,1.49*cos(a),.378,.083,.212,gold,.018,turn(a))
cyl(0,.899,0,.746,.683,night,n=12,b=.096)
cyl(0,1.13,0,.757,.192,paint,n=12)
cyl(0,3.094,0,.116,4.228,slate)
cyl(0,5.249,0,.193,.368,trim,n=10,b=.071)
for j in range(17):
    def banner(k,v):
        t=k/17
        return (.075+t*2.60,5.015-.143*t+.087*sin(t*8)-v*(1.553-.18*t),.259*sin(7*t))
    for sign in (-1,1):
        ps=[banner(j,0),banner(j+1,0),banner(j+1,1),banner(j,1)]
        m.add([(x,y,z+.031*sign) for x,y,z in ps],[(0,1,2,3) if sign<0 else (3,2,1,0)],ivory if j in (3,4) else paint)
make('flag')
for alive in [True,False]:
    for s in (-1,1):
        for f in (-1,1):
            x,z=4.47*s,2.875*f
            box(x,-.244,z,1.097,2.31,.971,slate,.102)
            box(x,.784,z,1.086,.468,1.082,gold,.082)
            box(x,1.115,z,.865,.234,.856,night,.056)
            cyl(x,1.323,z,.175,.192,red,n=8)
        if alive:
            box(0,.39,s*2.883,9.276,.61,.452,night,.078)
            box(0,1.47,s*2.883,9.369,.216,.312,gold,.059)
            for i in range(-4,5):box(i,.923,s*2.883,.193,1.434,.194,iron,.026,roll(.69*(-1)**i))
            warning(0,.47,s*3.114,21,.367)
        else:
            for i in range(5):box((4.6-.42*i)*s,.157-i*.135,0,.462,.218,5.64,slate,.021,(0,.07*i*s,.238*s))
    if alive:
        box(0,-.071,0,10.05,.44,5.846,night)
        for i in range(-9,10):
            box(i*.52,.169,0,.481,.136,5.629,slate if i%2 else '596d7b',.025)
            for s in (-1,1):box(i*.52,.244,s*2.298,.435,.048,.207,gold)
            if i%3==0:box(i*.52,.244,0,.696,.03,.106,ivory)
    else:
        for i in range(9):box(1.69*sin(i),-.75,2*cos(3*i),.43,.28,2.23,iron,0,(.39,i,.32))
    make('b'+str(alive).lower())
print('Architecture',len(models),flush=True)
# Landscape meshes use exactly the same river centre lines as the navigation map.
random.seed(72)
U=random.uniform; pick=random.choice
def river(z,s):
    if volcanic:return s*(36+4.4*sin(z*s*pi/36)**3)
    if jungle:
        u=(s*z-6)*pi/42
        return s*(32+4*sin(u)**3+1.5*sin(u*.5)**3)
    if frost:return 7*z/52+9*sin(pi*z/52)**3
    return s*(25.2+1.725*sin(z*s*.19/1.5)+2.325*cos(z*s*.35/1.5))
def wet(x,z,pad=0):
    return any((frost or s*z>first*.75-pad) and abs(x-river(z,s))<3.65+pad for s in channels)
def quad(a,b,c,d,clr):
    m.add([a,b,c,d],[(0,1,2,3)],clr)
for j in range(-224,224):
    z=j*.75;z2=z+.75
    def sections(q):
        edges=[-204]
        for s in channels:
            if frost or (z+.375)*s>first*.75:
                x=river(q,s)
                edges.extend([x-3.65,x+3.65])
        return edges+[204]
    a,b=sections(z),sections(z2)
    for k in range(0,len(a),2):
        quad((a[k],0,z),(b[k],0,z2),(b[k+1],0,z2),(a[k+1],0,z),white)
earth=make('Sand',True,False)
occlusion=[]
for s in channels:
    for j in range(-224 if frost else first,224):
        z=j*.75*s; z2=z+.75*s
        for sign in (-1,1):
            for i,(r,h,r2,h2,c) in enumerate([(3.65,0,3.54,-.22,'b9683c'),(3.54,-.22,3.06,-.53,'91492f'),(3.06,-.53,2.77,-1.09,'592d2d')]):
                ps=[(river(z,s)+r*sign,h,z),(river(z,s)+r2*sign,h2,z),(river(z2,s)+r2*sign,h2,z2),(river(z2,s)+r*sign,h,z2)]
                m.add(ps,[(0,1,2,3) if sign*s>0 else (3,2,1,0)], ['422934','8c2f24','fe4d11'][i] if volcanic else ['e8faff','8aaec7','375472'][i] if frost else ['757947','714128','3c3525'][i] if jungle else c)
        if not frost and j==first:box(river(z,s),-.555,z,7.36,1.104,.126,'a45b33')
make('Ufer',True)
for s in channels:
    for j in range(-224 if frost else first,224):
        z=j*.75*s; z2=z+.75*s
        bands=[-3.36,-2.62,-2.24,-1.83,-1.05,1.05,1.83,2.24,2.62,3.36]
        def xz(q,r):return (river(q,s)+r+.159*cos(q*2+r)+.106*sin(q*.76),-.811,q)
        for k,r in enumerate(bands[:-1]):
            r2=bands[k+1]
            ps=[xz(z,r),xz(z2,r),xz(z2,r2),xz(z,r2)]
            m.add(ps,[(0,1,2,3) if s>0 else (3,2,1,0)],(['ff3506','ff6506','f24101','ff8402','ffad0a'] if volcanic else ['baeeff','6bc8e6','2897c5','166b9a','124677'] if frost else ['69d4c2','34b7b3','1c9da7','138899','107689'])[min(k,8-k)])
        if volcanic:continue
        for k in [-1,1]:
            box(river(z,s)+k*U(2.42,2.85),-.782,z,U(.064,.211),.026,U(.144,.872),pick(['92e1d4','b4f7dc','67d5c7']),0,turn(U(-.42,.42)))
        if j%2==0:box(river(z,s)+U(-2,2),-.797,z,.047,.015,U(.173,.961),'4abad0',0,turn(.269))
        if frost and j%4==0:
            side=pick([-1,1])
            lathe(river(z,s)+side*U(2.17,2.77),-.79,z,[(0,.63),(.18,.48),(.26,.26)],pick(['bdedff','9fd9f7','defbff']),6)
make('Fluss',True,False)
if volcanic:
    for vertices,faces,color in layout['cones']:m.add(vertices,faces,color)
    make('Vulkane',True,False)
    for p in layout['vents']:occlusion.append((p['x'],p['z'],p['r']*1.14,.91))
def stone(x,y,z,r,h,c,n=6):
    if volcanic:c=pick(['685765','392e42','4e4354','78616c'])
    if jungle:c=pick(['6e7653','858066','8a9e49','51953f'])
    if frost:c=pick(['526883','728caa','a8c7de','cadfec'])
    pts=[];fs=[]
    for q in range(n):
        a=tau*q/n;w=U(.79,1.19)*r
        pts.append((x+sin(a)*w,y-.06,z+cos(a)*w*.864))
    pts+= [(x+.68*(p[0]-x)+r*.14,y+h*U(.78,1.12),z+.68*(p[2]-z)) for p in pts]
    for i in range(n):fs.append((i,(i+1)%n,(i+1)%n+n,i+n))
    fs.append(tuple(range(n,n*2)))
    m.add(pts,fs,c)
def mesa(x,z,r,h):
    if frost or jungle or volcanic:
        # Fractured blue slate with overhanging layers of fresh snow.
        n=random.randrange(7,11)
        edge=[(sin(i*tau/n)*U(.85,1.08),cos(i*tau/n)*U(.85,1.08),U(-.065,.065)) for i in range(n)]
        prev=None
        for lv,w,c in [(-.1,1,'293d56'),(.22,.96,'3c536c'),(.47,.86,'617893'),(.52,.9,'a8cdea'),(.59,.83,'d9f3ff'),(.85,.76,'4a607d'),(.91,.8,'8eb0cf'),(1,.7,'e7f6ff')]:
            if volcanic:c={'293d56':'392839','3c536c':'59404b','617893':'745763','a8cdea':'9b5650','d9f3ff':'704148','4a607d':'443442','8eb0cf':'734d58','e7f6ff':'94727a'}[c]
            if jungle:c={'293d56':'383b30','3c536c':'615248','617893':'756854','a8cdea':'466536','d9f3ff':'629130','4a607d':'645e49','8eb0cf':'567638','e7f6ff':'86ad3b'}[c]
            ps=[(x+r*(a*w+.094*lv),h*(lv+e),z+r*(b*w-.12*lv)) for a,b,e in edge]
            if prev:
                for i in range(n):
                    j=(i+1)%n
                    quad(prev[i],prev[j],ps[j],ps[i],c)
            prev=ps
        for i in range(n):m.add([prev[i],prev[(i+1)%n],(x,h*1.065,z) ],[(0,1,2)],'796273' if volcanic else '84b342' if jungle else 'e7f6ff')
        return
    n=random.randrange(8,13)
    footprint=[(sin(i*tau/n)*U(.84,1.15),cos(i*tau/n)*U(.82,1.09)) for i in range(n)]
    prev=None
    for level,w,c in [(-.024,1.04,'6b3730'),(.19,.984,'9c472d'),(.23,.94,'f8ac62'),(.41,.933,'b94d2b'),(.455,.851,'de7239'),(.62,.834,'883828'),(.659,.82,'f5a257'),(.84,.775,'c15c38'),(.92,.813,'a64b34'),(1,.714,'f69e53')]:
        ps=[(x+r*(a*w+.094*level),h*level+.025*r*sin(i*1.73+.33*level),z+r*(b*w-.159*level)) for i,(a,b) in enumerate(footprint)]
        if prev:
            for i in range(n):
                j=(i+1)%n
                quad(prev[i],prev[j],ps[j],ps[i],c)
        prev=ps
    m.add(prev,[tuple(range(n))],'e78646')
    for j in range(3):
        q=U(0,tau);rr=U(.08,.51)*r
        stone(x+r*.086+rr*sin(q),h-.042,z-r*.13+rr*cos(q),r*.122,r*.065,'ec9951',5)
for p in layout['rocks']:
    x,z,r=p['x'],p['z'],p['r']
    mesa(x,z,r,r*U(.91,1.48))
    occlusion.append((x,z,r*1.29,.35))
    for j in range(5):
        a=tau*j/5+U(-.19,.19)
        mesa(x+r*.804*sin(a),z+r*.844*cos(a),r*U(.201,.37),r*U(.28,.65))
    for j in range(int(r*5)):
        a=U(0,tau);rr=U(.92,1.4)*r
        stone(x+rr*sin(a),0,z+rr*cos(a),U(.125,.64),U(.111,.593),pick(['b25332','954533','cc6934']))
    m.pts=[(xx-x,yy,zz-z) for xx,yy,zz in m.pts]
    part=make(p['mesh'])
    parts.objects.unlink(part);land.objects.link(part)
    part.location=bz((x,0,z))
for j in range(168):
    x=U(-175,175);z=U(-132,132)
    if abs(x)<127 and abs(z)<92 or abs(x)<36: continue
    mesa(x,z,U(2.37,7.86),U(4.62,10.8))
make('Horizont',True)
def blocked(x,z):
    return wet(x,z,1.6) or any((x-p['x'])**2+(z-p['z'])**2<(p.get('r',3)+1.2)**2 for p in layout['rocks']+layout['units']+layout['flags']+layout['buildings'])
def cactus(x,z,s):
    lathe(x,0,z,[(0,.267*s),(2.09*s,.338*s),(2.35*s,.236*s),(2.44*s,.082*s)],'328069',9)
    for i in (-1,1):
        a=U(.79,1.321)
        pipe((x, s*a,z),(x+.554*s*i,(a+.146)*s,z),.182*s,'266153')
        cyl(x+.543*s*i,(a+.482)*s,z,.184*s,.883*s,'4c9f69',n=8,b=.091*s)
    for i in range(5):cyl(x+.113*s*sin(tau*i/5),s*2.445,z+.113*s*cos(tau*i/5),.091*s,.137*s,'f55336',n=5)
    for i in range(3):stone(x+U(-.4,.4),0,z+U(-.39,.39),s*.25,.20*s,'9b5833')
def crate(x,z,s):
    y=.488*s
    box(x,y,z,1.165*s,.94*s,1.06*s,'97502d',.077)
    for j in (-1,1):box(x+j*.327*s,y,z,.114*s,1.027*s,1.123*s,slate)
    box(x,y+.479*s,z,.386*s,.054,.612*s,gold)
def barrel(x,z,s,c):
    cyl(x,.549*s,z,.427*s,1.089*s,c,n=10,b=.063)
    for y in (.11,.782,1.06):cyl(x,y*s,z,.446*s,.072*s,night,n=10)
    cyl(x,.541*s,z,.435*s,.267*s,ivory,n=10)
    cyl(x,1.111*s,z,.31*s,.039,iron,n=10)
# Dynamic props use local geometry. Each may disappear independently.
if jungle:
    for key,pieces in layout['plants'].items():
        for vertices,faces,color in pieces:m.add(vertices,faces,color)
        make(key)
elif frost:
    cyl(0,.61,0,.181,1.22,'533f47',n=7)
    for i,(y,r,h) in enumerate([(.66,1.12,1.5),(1.3,.91,1.42),(1.99,.655,1.63)]):
        lathe(0,y,0,[(-.22,r*.84),(0,r),(h,.033)],['173646','175461','206775'][i],8,turn(i*.33))
        lathe(0,y,0,[(h*.19,r*.79),(h*.26,r*.84),(h*1.035,.037)],'d8f3ff',8,turn(i*.33))
    lathe(0,.01,0,[(0,.77),(.17,.48)],'dfedfa',7)
else:cactus(0,0,1)
if not jungle:make(plant)
crate(-.44,0,1.18);crate(.83,0,.98)
barrel(-1.06,.73,.941,'27787f');barrel(.25,.85,.77,rust)
make('scrap')
for i in [-1,0,1]:
    box(i*1.94,.72,0,.203,1.44,.207,night,.03)
    box(i*1.94,1.43,0,.236,.195,.242,gold,.021)
    if i: 
        for h in (.475,.98):box(i*.97,h,0,1.949,.247,.155,copper,.035)
make('fence')
# Salvage-yard crash rail with high-visibility warning paint on both faces.
box(0,.255,0,3.98,.52,1.84,blue,.12)
box(0,1.13,0,3.858,1.78,1.303,rust,.15)
box(0,1.256,0,3.61,1.275,1.44,night,.092)
for s in [-1,1]:
    for j in range(7):box((j-3)*.463,1.26,s*.728,.23,1.09,.062,gold,.02,roll(-.408))
    box(s*1.721,1.123,0,.41,2.225,1.738,slate,.071)
    box(s*1.721,2.257,0,.32,.16,1.496,gold,.046)
    for t in [-1,1]:
        for h in [.56,1.747]:cyl(s*1.721,h,t*.876,.083,.073,iron,Z,6)
    box(s*1.244,2.217,0,.355,.214,.355,night,.03)
    cyl(s*1.244,2.471,0,.116,.269,red,n=8,b=.036)
box(0,2.009,0,3.141,.267,1.349,blue,.059)
for j in range(7):box((j-3)*.408,2.147,0,.22,.025,1.019,gold,.01,turn(.337))
make('wall')
for i in range(32):
    a=U(0,tau);r=U(.12,1.16)
    stone(sin(a)*r,0,cos(a)*r,U(.065,.254),U(.056,.319),pick(['a95036','e67840','934129','ed8c46','c66037']))
make('rock-pile',shadow=False)
for i in range(14):
    box(U(-1.94,1.94),U(.018,.09),U(-.89,.89),U(.23,.89),.132,U(.12,.43),pick([iron,blue,rust,slate,copper]),.023,(U(-.28,.28),U(0,tau),U(-.24,.24)))
for x in [-1.57,1.58]:
    box(x,.16,0,.42,.3,1.59,night,.062)
    box(x,.313,0,.3,.035,.49,gold)
make('metal-pile',shadow=False)
def basin(x,z):
    best=-1
    for px,pz,w,d,a in layout['delta']['basins']:
        for side in (-1,1):
            u,v=x*side-px,z*side-pz
            if abs(u)>16 or abs(v)>16:continue
            f=1-((u*cos(a)+v*sin(a))/w)**2-((v*cos(a)-u*sin(a))/d)**2+.13*cos(u*.75+v*.14)+.087*sin(v*1.13-u*.43)+.038*cos(v*2.7+u*1.8)
            best=max(best,f)
    return best
for j in range(960):
    x,z=U(-132,132),U(-91,91)
    if blocked(x,z) or jungle and basin(x,z)>-.1:continue
    if j%3 or volcanic:
        for i in range(3):
            s=U(.062,.353)
            stone(x+U(-.637,.637),0,z+U(-.364,.364),s,s*U(.337,.941),pick(['b36744','c37a46','953f31','eea954']),5)
    else:
        for i in range(7):
            a=tau*i/7; r=U(.234,.62);h=U(.265,.793)
            m.add([(x-.118*cos(a),0,z+.118*sin(a)),(x+.5*r*sin(a),h*.514,z+.5*r*cos(a)),(x+.118*cos(a),0,z-.118*sin(a)),(x+r*sin(a),h,z+r*cos(a))],[(0,1,3),(3,1,2)],pick(['a5cada','668ba0','dbefff'] if frost else ['157841','7cae2e','8eca30','36a556'] if jungle else ['81994b','607339','a48936','628250']))
make('Basaltsplitter' if volcanic else 'Farne und Kies' if jungle else 'Eiskristalle und Kies' if frost else 'Agaven und Kies',True)
for p in layout['flags']+layout['buildings']:
    occlusion.append((p['x'],p['z'],2.99 if p['kind']=='flag' else 7.177,.52))
print('Landscape',len(models), flush=True)
# Base terrain only. The game and the editable Blender material share a separate road layer.
tw,th=2560,1920
span=288; res=tw/span
def terrain_map():
    tex=root/('basalt.jpg' if volcanic else 'jungle.jpg' if jungle else 'snow.jpg' if frost else 'sand.jpg')
    if not tex.exists():
        r=np.random.default_rng(815)
        X=np.arange(tw,dtype='f')[None,:];Y=np.arange(th,dtype='f')[:,None]
        def noise(w,h):
            u,v=X/w,Y/h
            grid=r.standard_normal((int(th/h)+3,int(tw/w)+3),dtype='f')
            i,j=u.astype('i'),v.astype('i')
            a,b=(u%1),(v%1)
            a=a*a*(3-2*a);b=b*b*(3-2*b)
            return (grid[j,i]*(1-a)+grid[j,i+1]*a)*(1-b)+(grid[j+1,i]*(1-a)+grid[j+1,i+1]*a)*b
        large=noise(146,93)
        medium=noise(47,32)
        bands=noise(21,6)
        dry=noise(61,56)
        lightmap=large*7.9+medium*5.7+bands*2.94+noise(4,3)*2.34+noise(11,10)*3+r.standard_normal((th,tw),dtype='f')*3.93
        dunes=np.cos(Y*.98+X*.24+bands*.74+medium*5.33)
        lightmap+=np.maximum(0,dunes)**2*np.clip((dry+.68)*2.42,0,6)
        lightmap+=np.floor((large+.39*medium)*2.4)*1.99
        lightmap+=np.clip(1-abs(medium+large*.51)*5,0,1)*5
        col=lightmap[:,:,None]*np.array([.899,1,.821],'f') + np.array([222,154,90],'f')
        col[:,:,2]+=dry*6;col[:,:,1]+=dry*4.12
        if jungle:
            col=lightmap[:,:,None]*np.array([.92,.94,.44],'f')+np.array([130,165,73],'f')
            col[:,:,0]+=dry*10
            col[:,:,1]+=dry*4
            col[:,:,2]+=dry*3
        if frost:
            col=lightmap[:,:,None]*np.array([.78,.74,.56],'f') + np.array([185,208,226],'f')
            col[:,:,0]+=dry*5
            col+=np.maximum(0,(noise(6,5)-1.4))[:,:,None]*12
        if volcanic:
            col=lightmap[:,:,None]*np.array([.89,.78,.85],'f')+np.array([126,104,111],'f')
            col[:,:,0]+=dry*15
            col[:,:,2]-=dry*9
            cracks=np.clip(.09-abs(medium+bands*.35+noise(4,6)*.05),0,1)*np.clip(dry+.7,0,1)
            col+=cracks[:,:,None]*np.array([410,-225,-320],'f')
        def patch(x,z,radius):
            xx,yy=tw*.5+x*res, th*.5-z*res
            i,j=max(0,int(xx-radius*res)),min(tw,int(xx+radius*res)+1)
            k,l=max(0,int(yy-radius*res)),min(th,int(yy+radius*res)+1)
            return (slice(k,l),slice(i,j)), (X[:,i:j]-xx)/res,(yy-Y[k:l])/res
        if jungle:
            # The same basins are also painted into the editable .blend.
            marsh=np.full((th,tw),-1,dtype='f')
            for px,pz,w,d,a in layout['delta']['basins']:
                for side in (-1,1):
                    box2,u,v=patch(px*side,pz*side,16)
                    u=u*side;v=v*side
                    f=1-((u*cos(a)+v*sin(a))/w)**2-((v*cos(a)-u*sin(a))/d)**2+.13*np.cos(u*.75+v*.14)+.087*np.sin(v*1.13-u*.43)+.038*np.cos(v*2.7+u*1.8)
                    np.maximum(marsh[box2],f,out=marsh[box2])
            col=np.where((marsh>0)[:,:,None],np.array([55,115,98],'f')+lightmap[:,:,None]*.63,col)
        for x,z,d,strength in occlusion:
            region,u,v=patch(x+.148*d,z-.071*d,d*1.67)
            oc=np.maximum(0,1-(np.hypot(u,v)/d)*.72)**1.39
            col[region]*=(1-oc*strength)[:,:,None]
        for i in range(29000):
            x,z=r.uniform(-135,135),r.uniform(-96,96)
            radius=r.uniform(.066,.273)
            region,u,v=patch(x,z,radius)
            col[region]+=np.clip(1-np.hypot(u,v*1.64)/radius,0,1)[:,:,None]*r.uniform(-62,38)
        img=bpy.data.images.new(title+' | Boden',width=tw,height=th,alpha=False)
        pixels=np.ones((th,tw,4),dtype='f')
        pixels[:,:,:3]=np.clip(col/255,0,1)
        img.pixels.foreach_set(pixels.ravel())
        img.update()
        img.file_format='JPEG'
        img.filepath_raw=str(tex)
        img.save(quality=94)
        bpy.data.images.remove(img)
    im=bpy.data.images.load(str(tex))
    im.pack()
    return im
sand=terrain_map()
surface=bpy.data.materials.new('Asche und Basalt' if volcanic else 'Dschungel und Sumpf' if jungle else 'Schnee und Fahrspuren' if frost else 'Wüstensand und Fahrspuren')
surface.diffuse_color=srgb('7e686f' if volcanic else '7ba843' if jungle else 'b9d0e2' if frost else 'd99456')
surface.use_nodes=True
nodes=surface.node_tree.nodes
sampler=nodes.new('ShaderNodeTexImage');sampler.image=sand;sampler.extension='EXTEND'
sampler.location=(-850,440)
# Keep the roads editable and avoid baking a second set of tracks into the
# browser's base texture. The PNG is packed in the project for offline use.
def road_image(layer):
    w,h=layer['width'],layer['height']
    data=np.fromfile(root/layer['file'],dtype='u1').reshape((h,w,4))
    img=bpy.data.images.new(title+' | Pisten',width=w,height=h,alpha=True)
    img.alpha_mode='STRAIGHT'
    img.pixels.foreach_set((data[::-1].astype('f')/255).ravel())
    img.update()
    img.file_format='PNG'
    img.pack()
    return img
layer=layout['roadLayer']
roads=nodes.new('ShaderNodeTexImage')
roads.location=(-850,90);roads.label='Pisten und Fahrspuren'
roads.image=road_image(layer);roads.extension='CLIP'
mix=nodes.new('ShaderNodeMixRGB')
mix.location=(-420,240);mix.label='Pisten auf Gelände'
links=surface.node_tree.links
links.new(roads.outputs['Alpha'],mix.inputs[0])
links.new(sampler.outputs['Color'],mix.inputs[1])
links.new(roads.outputs['Color'],mix.inputs[2])
links.new(mix.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
earth.data.materials[0]=surface
earth.data.uv_layers.new(name='Valley')
earth.data.uv_layers.new(name='Pisten')
for name,tex_node,span_x,span_y in [
    ('Valley',sampler,288,216),
    ('Pisten',roads,layer['width']/layer['resolution'],layer['height']/layer['resolution'])]:
    uv=earth.data.uv_layers[name]
    coords=nodes.new('ShaderNodeUVMap')
    coords.location=(-1110,tex_node.location.y);coords.uv_map=name
    links.new(coords.outputs[0],tex_node.inputs['Vector'])
    for loop in earth.data.loops:
        a=earth.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv=(a.x/span_x+.5,a.y/span_y+.5)
print('Ground map ready',flush=True)
# Smoke uses the same instancing path as the original particle system.
lathe(0,0,0,[(-.527,.108),(-.28,.422),(.003,.533),(.321,.426),(.547,.122)],ivory,8)
make('smoke',shadow=False)
# Arrange the editable masters as assembled rows in a separate workshop.
def loc(obj,xyz,yaw=0,scale=1):
    obj.location=bz(xyz)
    obj.rotation_euler[2]=yaw
    obj.scale=(scale,scale,scale)
    return obj
def copyobj(name,parent,p,team=1,yaw=0,scale=1,label=None):
    original=models[name]
    obj=original.copy()
    obj.name=label or name+' • Modell'
    parent.objects.link(obj)
    loc(obj,p,yaw,scale)
    if team!=1:
        for slot in obj.material_slots:
            for i,h in enumerate(teams[0]):
                if slot.material==mats[h]:
                    slot.link='OBJECT'
                    slot.material=material('fff8d8' if team==0 and name=='flag' and i==0 else teams[1 if team==2 else 2][i])
            if team==0 and name=='flag' and slot.material==mats[ivory]:
                slot.link='OBJECT'
                slot.material=material('304055')
    return obj
def bot_parts(t):
    return {'foot':(-.32,.61,0),'trunk':(0,.85,0),'head':(0,1.89,0),'eyes':(0,1.84,.753),'aerial':(-.52,2.29,-.31),'arm':(-.76,1.02,.04),'tool':(.76,1.02,.04)}
for t in range(3):
    prefix='bot'+str(t)+'.'
    s=[1,.85,1.14][t]
    x=-7+t*4
    for key,p in bot_parts(t).items():
        loc(models[prefix+key],(x+p[0]*s,p[1]*s,8+p[2]*s),scale=s)
    copyobj(prefix+'foot',parts,(x+.32*s,.61*s,8),scale=s)
for key,x,z in [('rest-star',5,8),('rest-sleep',6,8),('rest-oil',7,8),('rest-football',8,8),('smoke',10,8)]:
    loc(models[key],(x,.6,z))
used=set()
def build_car(t,centre,yaw,team,col,masters=False):
    s={3:.89,5:1.18}.get(t,1);bug=t in (3,6,7)
    x,y,z=centre
    def add(key,xx=0,yy=0,zz=0,scale=1):
        p=(x+s*(xx*cos(yaw)+zz*sin(yaw)),y+s*yy,z+s*(zz*cos(yaw)-xx*sin(yaw)))
        if masters and key not in used:
            used.add(key)
            return loc(models[key],p,yaw,scale)
        return copyobj(key,col,p,team,yaw,scale)
    add('vehicle'+str(t))
    if t>=9:
        key='plinth'+str(t)
        if masters:loc(models[key],centre)
        else:copyobj(key,col,centre,1,0,1)
    else:add('base-'+str(bug).lower(),scale=s)
    for wheel in ([] if t>=9 else [-1.4,0,1.4] if t==6 else [-1.325,1.325] if bug else [-1.5,-.5,.5,1.5]):
        add('axle-'+str(bug).lower(),0,.685 if bug else .65,wheel,s)
    if t<9:add('vehicle-aerial',-.9,1.44,-1.27,s)
    add('rim',0,2.22 if t==3 else 2.52,.22 if t==3 else -.19,s)
    lid=add('lid',0,2.455 if t==3 else 2.755,-.60 if t==3 else -1.01,s)
    if not masters and t>=9:lid.rotation_euler[0]=-1.98
for t in range(6,11):build_car(t,((t-8)*6,0,14),0,1,parts,True)
for t in [3,4,5]:build_car(t,((t-4)*6,0,2),0,1,parts,True)
for key,x,z in [('bot',-10,-6),('car',0,-6),('hq',11,-6),('flag',8,5),('btrue',-6,-16),('bfalse',6,-16)]:
    loc(models[key],(x,0,z))
loc(models['radar'],(-18,0,-18))
loc(models['scanner'],(-18,4.74,-18))
loc(models['workshop'],(18,0,-18))
places=collection(sc.collection,'Bauwerke und Fahnen')
for p in layout['facilities']:
    copyobj(p['kind'],places,(p['x'],0,p['z']),p['team'])
    if p['kind']=='radar':copyobj('scanner',places,(p['x'],4.74,p['z']),p['team'],.42)
units=collection(sc.collection,'Startaufstellung')
for key,x,z in [(plant,-14,4),('scrap',-14,1),('fence',12,4),('wall',12,1),('rock-pile',-13,8),('metal-pile',13,8)]:
    loc(models[key],(x,0,z))
if jungle:
    loc(models['palm'],(-10,0,3))
    loc(models['stump'],(-10,0,1))
scenery=collection(sc.collection,'Bäume und Hindernisse' if jungle else 'Barrikaden und Kleinteile')
for p in layout['props']:
    copyobj(p.get('mesh',p['kind']),scenery,(p['x'],0,p['z']),1,p['angle'],p['scale'])
for key in ['buildings','flags','bridges']:
    for i,p in enumerate(layout[key]):
        k='btrue' if key=='bridges' else p['kind']
        copyobj(k,places,(p['x'],0,p['z']),p['team'])
for i,p in enumerate(layout['units']):
    x,z,t,a=p['x'],p['z'],p['t'],p['yaw']
    if t<3:
        s=[1,.85,1.14][t]
        for key,(xx,yy,zz) in list(bot_parts(t).items())+[('foot',(.32,.61,0))]:
            copyobj('bot'+str(t)+'.'+key,units,(x+s*(xx*cos(a)+zz*sin(a)),yy*s,z+s*(zz*cos(a)-xx*sin(a))),p['team'],a,s)
    else:build_car(t,(x,0,z),a,0,units)
# Extra linked models, their scene instances and a dedicated staging area.
import runpy
depot=runpy.run_path(str(root/'details.py'),init_globals=globals())['depot']
def light_scene(scene,centre,size):
    obs=collection(scene.collection,'Beleuchtung und Kamera')
    world=bpy.data.worlds.new(scene.name+' | Himmel')
    world.color=(.49,.62,.75)
    scene.world=world
    for power,vector,c in [(2.43,(.55,-.33,-1),(1,.855,.682)),(1.11,(-.5,.5,-1),(.67,.817,1))]:
        sun=bpy.data.lights.new('Sonne','SUN');sun.energy=power;sun.angle=.125;sun.color=c
        o=bpy.data.objects.new('Sonne',sun)
        o.rotation_euler=Vector(vector).to_track_quat('-Z','Y').to_euler()
        obs.objects.link(o)
    camera=bpy.data.cameras.new('Diorama')
    cam=bpy.data.objects.new('Diorama',camera);obs.objects.link(cam);scene.camera=cam
    centre=Vector(centre)
    cam.location=centre+Vector((.29,-1,1.26))*size
    cam.rotation_euler=(centre-cam.location).to_track_quat('-Z','Y').to_euler()
    camera.type='ORTHO';camera.ortho_scale=size;camera.clip_end=1600
    scene.render.engine='CYCLES';scene.cycles.samples=32
    scene.cycles.use_denoising=False
    for layer in scene.view_layers:layer.cycles.use_denoising=False
    scene.render.resolution_x=1440;scene.render.resolution_y=900;scene.render.resolution_percentage=100
light_scene(sc,(-58,0,0),95)
light_scene(kit,(0,0,1),66)
light_scene(depot,(0,0,1.3),35)
depot.view_settings.view_transform='Standard'
depot.camera.location=(6,-36,38)
depot.camera.rotation_euler=(Vector((0,0,1.28))-depot.camera.location).to_track_quat('-Z','Y').to_euler()
depot.render.resolution_y=1000
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        v=area.spaces.active
        v.overlay.show_overlays=False
        v.shading.color_type='MATERIAL'
        v.shading.show_cavity=True
        v.region_3d.view_perspective='CAMERA'
# Only masters carry this flag. Map instances share their mesh data.
for obj in models.values():obj['master']=True
for i,h in enumerate(palette):mats[h]['paint_id']=i
sc['export_settings']=json.dumps(dict(teams=teams,meshes=list(models),wetlands=layout['wetlands'],frost=frost,jungle=jungle,volcanic=volcanic))
import runpy
runpy.run_path(str(root/'export.py'))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/('Feuerschlund.blend' if volcanic else 'Smaragddelta.blend' if jungle else 'Frostwerk.blend' if frost else 'Rust-Valley.blend')),compress=True)
