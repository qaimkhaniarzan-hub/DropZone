import bpy, bmesh, math, random, os
from mathutils import Vector, noise

SEED=73021
random.seed(SEED)

def srgb(c):
    return tuple((v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4) for v in c)

def fbm(x,y,octaves=4):
    amp=0.5; freq=1.0; total=0.0; norm=0.0
    for _ in range(octaves):
        total += amp*noise.noise(Vector((x*freq, y*freq, 0.371)) )
        norm += amp
        amp *= 0.5; freq *= 2.03
    return total/max(norm,1e-6)

def smooth(a,b,x):
    t=max(0.0,min(1.0,(x-a)/(b-a)))
    return t*t*(3-2*t)

CLIFF=-2300.0
def canyon_x(z):
    return 22.0*math.sin((z-CLIFF)*0.0065)+8.0*math.sin((z-CLIFF)*0.017)

def canyon_half(z):
    return 86.0+18.0*smooth(0.0,300.0,CLIFF-z)+8.0*math.sin((z-CLIFF)*0.004)+4.0*math.sin((z-CLIFF)*0.031)+2.0*math.sin((z-CLIFF)*0.077)

def rim_h(z):
    ramp=3.5*max(0.0,min(1.0,(-2230.0-z)/70.0))**1.6
    return 8.0+ramp+0.22*fbm(z*0.02, 9.0, 3)

def ground_h(x,z):
    cx=canyon_x(z); half=canyon_half(z); edge=abs(x-cx); rim=rim_h(z)
    if z>=CLIFF or edge>=half+3.0:
        return rim
    t=max(0.0,min(1.0,(half-edge)/half))
    drop=124.0*(t**0.48)
    # stepped strata / benches carved into both walls
    drop += (2.6*math.sin(t*17.0 + z*0.035)+1.5*math.sin(t*43.0-z*0.061))*smooth(0.0,0.16,t)
    detail=(3.1*fbm(x*0.095,z*0.095,4)+0.9*fbm(x*0.46,z*0.46,3))*smooth(0.0,0.10,t)
    y=rim-drop+detail
    # a deep, dark slot at the centre; the game fails the player long before this
    y -= 10.0*smooth(0.78,1.0,t)
    return y

def clear():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for block in list(bpy.data.meshes)+list(bpy.data.materials):
        if block.users==0:
            try: block.user_clear()
            except: pass

def rock_material():
    mat=bpy.data.materials.new('M_Canyon_Sandstone')
    mat.use_nodes=True
    nt=mat.node_tree; nt.nodes.clear()
    out=nt.nodes.new('ShaderNodeOutputMaterial'); out.location=(420,0)
    bsdf=nt.nodes.new('ShaderNodeBsdfPrincipled'); bsdf.location=(120,0)
    vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Col'; vc.location=(-220,40)
    nt.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value=0.93
    bsdf.inputs['Metallic'].default_value=0.0
    bsdf.inputs['Specular IOR Level'].default_value=0.28
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat

def abyss_material():
    mat=bpy.data.materials.new('M_Canyon_Abyss')
    mat.use_nodes=True
    nt=mat.node_tree; nt.nodes.clear()
    out=nt.nodes.new('ShaderNodeOutputMaterial'); out.location=(420,0)
    bsdf=nt.nodes.new('ShaderNodeBsdfPrincipled'); bsdf.location=(120,0)
    bsdf.inputs['Base Color'].default_value=(0.006,0.005,0.004,1)
    bsdf.inputs['Roughness'].default_value=1.0
    bsdf.inputs['Metallic'].default_value=0.0
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat

def color_for(y,z,t,rim):
    # banded sandstone: warm rim, rust mid-wall, almost black in the slot
    band=0.5+0.5*math.sin((rim-y)*0.42 + z*0.055)
    deep=max(0.0,min(1.0,(rim-y)/105.0))
    base=[0.49-0.20*deep, 0.34-0.18*deep, 0.23-0.13*deep]
    base[0]+=0.10*band*(1.0-deep*0.6)
    base[1]+=0.055*band*(1.0-deep*0.7)
    base[2]+=0.025*band*(1.0-deep*0.8)
    if y< -58.0:
        k=min(1.0,(-58.0-y)/38.0)
        base=[base[0]*(1-0.82*k),base[1]*(1-0.84*k),base[2]*(1-0.86*k)]
    n=0.88+0.12*fbm(z*0.18,y*0.11,2)
    return (max(0.004,base[0]*n),max(0.004,base[1]*n),max(0.004,base[2]*n))

def add_color_attr(obj,name='Col'):
    attr=obj.data.color_attributes.new(name=name,type='FLOAT_COLOR',domain='POINT')
    return attr

def make_main():
    xs=[-520.0+i*2.75 for i in range(379)]
    zs=[-2775.0+i*2.75 for i in range(180)]
    verts=[]; cols=[]; faces=[]
    for z in zs:
        cx=canyon_x(z); half=canyon_half(z); rim=rim_h(z)
        for x in xs:
            y=ground_h(x,z)
            edge=abs(x-cx)
            t=max(0.0,min(1.0,(half-edge)/half)) if z<CLIFF else 0.0
            verts.append((x,-z,y))
            cols.append(color_for(y,z,t,rim))
    nx=len(xs)
    for j in range(len(zs)-1):
        for i in range(nx-1):
            a=j*nx+i; b=a+1; c=a+nx+1; d=c-1
            faces.append((a,b,c,d))
    mesh=bpy.data.meshes.new('SM_RavineCanyon')
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj=bpy.data.objects.new('SM_RavineCanyon',mesh)
    bpy.context.collection.objects.link(obj)
    attr=add_color_attr(obj)
    for i,c in enumerate(cols):
        attr.data[i].color=(c[0],c[1],c[2],1.0)
    obj.data.materials.append(rock_material())
    for p in mesh.polygons: p.use_smooth=True
    bm=bmesh.new(); bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.to_mesh(mesh); bm.free(); mesh.update()
    return obj

def add_rock(name,x,z,base,rad,h,seed):
    random.seed(seed)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1.0,location=(0,0,0))
    obj=bpy.context.object; obj.name=name
    me=obj.data
    for v in me.vertices:
        n=0.72+0.36*fbm(v.co.x*1.7+seed*0.13,v.co.z*1.7,3)
        v.co.x*=rad*(0.78+0.30*fbm(v.co.y*2.1+seed,v.co.z*2.1,2))
        v.co.y*=rad*0.82*n
        v.co.z=(v.co.z*0.5+0.5)*h
        v.co.x+=0.55*rad*fbm(v.co.x*2.4+9,v.co.z*2.4,2)
        v.co.y+=0.55*rad*fbm(v.co.x*2.4+19,v.co.z*2.4,2)
    me.update()
    attr=add_color_attr(obj)
    for i,v in enumerate(me.vertices):
        c=color_for(base+v.co.z,z,0.25,rim_h(z))
        attr.data[i].color=(c[0]*0.82,c[1]*0.80,c[2]*0.78,1.0)
    me.materials.append(rock_material())
    for p in me.polygons: p.use_smooth=True
    obj.location=(x,-z,base)
    return obj

def make_rocks():
    obs=[]
    # rim teeth and isolated hoodoos
    for i in range(14):
        z=-2335.0-i*27.0-random.random()*8.0
        side=-1 if i%2==0 else 1
        x=canyon_x(z)+side*(canyon_half(z)+random.uniform(10,34))
        base=ground_h(x,z)-0.5
        obs.append(add_rock('SM_Canyon_Hoodoo_%02d'%i,x,z,base,random.uniform(3.2,7.5),random.uniform(10,26),100+i))
    # fallen slabs and boulders on the upper benches
    for i in range(26):
        z=-2310.0-random.random()*195.0
        side=-1 if i%2==0 else 1
        x=canyon_x(z)+side*random.uniform(canyon_half(z)*0.48,canyon_half(z)*0.88)
        base=ground_h(x,z)+0.2
        obs.append(add_rock('SM_Canyon_Boulder_%02d'%i,x,z,base,random.uniform(1.2,4.2),random.uniform(1.0,3.0),300+i))
    return obs

def make_abyss():
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,0))
    obj=bpy.context.object; obj.name='SM_Canyon_Abyss'
    obj.scale=(540,300,1)
    obj.location=(0,2520,-122)
    obj.data.materials.append(abyss_material())
    return obj

clear()
main=make_main()
rocks=make_rocks()
abyss=make_abyss()

for o in [main]+rocks+[abyss]:
    o.select_set(True)
bpy.context.view_layer.objects.active=main

os.makedirs('assets/models/world',exist_ok=True)
os.makedirs('assets/model/world',exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('assets/model/world/ravine_canyon.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('assets/models/world/ravine_canyon.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_cameras=False,export_lights=False)
print('CANYON_EXPORTED',len(main.data.vertices),len(main.data.polygons))