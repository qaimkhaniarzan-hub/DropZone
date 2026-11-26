import bpy, math, os
OUT="C:/Users/Laptop/Downloads/dropzone/assets/models"
def reset():
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
    for m in list(bpy.data.materials): bpy.data.materials.remove(m)
def mat(n,c,metal=.25,rough=.65,emit=None,es=4.0):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*c,1); b.inputs["Metallic"].default_value=metal; b.inputs["Roughness"].default_value=rough
    if emit: b.inputs["Emission Color"].default_value=(*emit,1); b.inputs["Emission Strength"].default_value=es
    return m
def cube(n,s,loc,m,bev=.05,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot)
    o=bpy.context.active_object; o.name=n; o.scale=(s[0]/2,s[1]/2,s[2]/2)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bev>0:
        md=o.modifiers.new("b","BEVEL"); md.width=bev; md.segments=2; bpy.ops.object.modifier_apply(modifier=md.name)
    o.data.materials.append(m); return o
def export(n):
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.context.scene.objects: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,n),export_format="GLB",use_selection=True)
STEEL=mat("steel",(0.16,0.17,0.19),.7,.45); HAZ=mat("haz",(0.75,0.32,0.05),.2,.7); CY=mat("cyan",(0.2,0.8,0.9),0,.3,(0.27,0.88,1.0),6.0); CONC=mat("conc",(0.42,0.43,0.45),.05,.9)
reset(); STEEL=mat("steel",(0.16,0.17,0.19),.7,.45); HAZ=mat("haz",(0.75,0.32,0.05),.2,.7); CY=mat("cyan",(0.2,0.8,0.9),0,.3,(0.27,0.88,1.0),6.0)
cube("body",(5.2,2.8,3.0),(0,0,1.5),STEEL,.06)
for i in range(7):
    x=-2.1+i*0.7
    cube("ribL%d"%i,(0.14,0.26,2.86),(x,-1.42,1.5),STEEL,.02)
    cube("ribR%d"%i,(0.14,0.26,2.86),(x,1.42,1.5),STEEL,.02)
for sx in (-1,1):
    cube("post%d"%sx,(0.3,0.3,3.02),(sx*2.55,-1.3,1.5),HAZ,.03)
    cube("postb%d"%sx,(0.3,0.3,3.02),(sx*2.55,1.3,1.5),HAZ,.03)
cube("top",(5.3,2.9,0.18),(0,0,3.02),STEEL,.03)
cube("hatch",(2.2,1.0,0.2),(-0.6,0,3.16),HAZ,.03)
cube("stripL",(4.8,0.12,0.34),(0,-1.47,0.42),HAZ,.01); cube("stripR",(4.8,0.12,0.34),(0,1.47,0.42),HAZ,.01)
bpy.ops.mesh.primitive_torus_add(major_radius=0.62,minor_radius=0.09,location=(2.63,0,1.55),rotation=(0,math.pi/2,0))
r=bpy.context.active_object; r.name="socket"; r.data.materials.append(CY)
export("train_crate.glb")
reset(); CONC=mat("conc",(0.42,0.43,0.45),.05,.9); HAZ=mat("haz",(0.75,0.32,0.05),.2,.7); CY=mat("cyan",(0.2,0.8,0.9),0,.3,(0.27,0.88,1.0),5.0)
cube("base",(2.8,2.0,1.2),(0,0,0.6),CONC,.05)
cube("shaft",(1.9,1.1,14.0),(0,0,8.2),CONC,.04)
cube("head",(2.4,1.4,1.1),(0,0,15.7),CONC,.05)
for k,z in enumerate((3.0,6.0,9.0,12.0)): cube("band%d"%k,(2.0,1.2,0.28),(0,0,z),HAZ,.01)
cube("lamp",(0.5,0.5,0.22),(0,-0.62,15.95),CY,.02)
export("gate_pylon.glb")
print("DONE")