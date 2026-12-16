"""Export Scrap Wars meshes directly from the saved Blender project.
Run in Blender with --background <scene.blend> --python export.py.
Geometry is read in local Edit Mode coordinates, independently of display layout.
"""
import base64, json, gzip, bpy
from math import sin, cos, sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parent
config=json.loads(next(s['export_settings'] for s in bpy.data.scenes if 'export_settings' in s))
volcanic=config.get('volcanic',False)
frost=config.get('frost',False)
jungle=config.get('jungle',False)
teams=config['teams']
masters={obj['asset_key']:obj for obj in bpy.data.objects if obj.get('master')}
models={key:masters[key] for key in config['meshes']}
def hex_color(mat):
    def channel(v):
        v=max(0,min(v,1))
        return round(255*(v*12.92 if v<=.0031308 else 1.055*v**(1/2.4)-.055))
    return ''.join(f'{channel(v):02x}' for v in mat.diffuse_color[:3])
swatches=sorted((mat for mat in bpy.data.materials if 'paint_id' in mat),key=lambda mat:mat['paint_id'])
palette=[hex_color(mat) for mat in swatches]
mat_idx={mat:i for i,mat in enumerate(swatches)}
assert [mat['paint_id'] for mat in swatches[:3]]==[0,1,2], 'Missing team material'
teams[0]=palette[:3]
def paint_index(mat):
    assert mat, 'Remove unused empty material slots'
    if mat not in mat_idx:
        mat_idx[mat]=len(palette)
        palette.append(hex_color(mat))
    return mat_idx[mat]
# Each key exports one mesh in joint-local coordinates. Small integer tables
# keep the standalone offline build compact, including the complete valley.
def export_assets():
    binary=bytearray()
    shapes={}
    count=0
    for name,obj in models.items():
        mesh=obj.data
        mesh.calc_loop_triangles()
        world=obj['world']
        n=len(mesh.vertices);nt=len(mesh.loop_triangles)
        count+=nt
        assert len(palette)<256, name
        v=np.empty(n*3,dtype='f')
        mesh.vertices.foreach_get('co',v)
        v=v.reshape((n,3))[:,[0,2,1]]*[1,1,-1]
        q=128 if world else 2048
        packed=np.round(v*q)
        assert np.max(np.abs(packed))<32768
        f=np.empty(nt*3,dtype='i')
        mesh.loop_triangles.foreach_get('vertices',f)
        if name=='Sand':colors=np.zeros(nt,dtype='u1')
        else:
            c=np.array([paint_index(mat0) for mat0 in mesh.materials])
            assert len(palette)<256, 'Too many material slots'
            indices=np.empty(nt,dtype='i'); mesh.loop_triangles.foreach_get('material_index',indices)
            colors=c[indices].astype('u1')
        # Short-range occlusion rays darken recesses without affecting team colours.
        ao=bytearray([255]*n)
        if not world and name!='smoke':
            tree=BVHTree.FromPolygons([v.co[:] for v in mesh.vertices],f.reshape((nt,3)).tolist(),all_triangles=True)
            samples=[Vector((cos(i*2.4)*sqrt(1-((i+.5)/8)**2),sin(i*2.4)*sqrt(1-((i+.5)/8)**2),(i+.5)/8)) for i in range(8)]
            radius=.41 if name in ['hq','bot','car'] else .219
            for i,vert in enumerate(mesh.vertices):
                offset=vert.co+vert.normal*.008
                spin=Vector((0,0,1)).rotation_difference(vert.normal)
                damp=0
                for d in samples:
                    distance=tree.ray_cast(offset,spin@d,radius)[3]
                    if distance!=None: damp+=1-distance/radius
                ao[i]=int(255-13*damp)
        binary+=bytes(-len(binary)%4)
        offset=len(binary)
        binary+=packed.astype('<i2').tobytes()+bytes(-(n*6)%4)+f.astype('<u2' if n<65536 else '<u4').tobytes()+colors.tobytes()+ao
        binary+=bytes(-len(binary)%4)
        shapes[name]=[offset,n,nt,q,world,obj['shadow']]
    enc=lambda data:base64.b64encode(data).decode('ascii')
    compressed=gzip.compress(binary,compresslevel=7,mtime=0)
    pack=dict(wetlands=config.get("wetlands",[]),shapes=shapes,colors=palette,teams=teams,flagStripe=paint_index(bpy.data.materials['Elfenbein']),binary=enc(compressed),sand=enc((root/('basalt.jpg' if volcanic else 'jungle.jpg' if jungle else 'snow.jpg' if frost else 'sand.jpg')).read_bytes()))
    (root/('vulkan-assets.json' if volcanic else 'delta-assets.json' if jungle else 'winter-assets.json' if frost else 'assets.json')).write_text(json.dumps(pack,separators=(',',':')))
    print('Packed',len(shapes),'meshes,',count,'triangles,',len(compressed),'bytes',flush=True)

export_assets()
