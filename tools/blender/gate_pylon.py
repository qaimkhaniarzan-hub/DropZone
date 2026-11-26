import bpy, os
def mat(n,c,emit=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*c,1); b.inputs["Roughness"].default_value=.85
    if emit: b.inputs["Emission Color"].default_value=(*emit,1); b.inputs["Emission Strength"].default_value=5.0
    return m
def cube(n,s,loc,m,bev=.05):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
    o=bpy.context.active_object; o.name=n; o.scale=(s[0]/2,s[1]/2,s[2]/2)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    md=o.modifiers.new("b","BEVEL"); md.width=bev; md.segments=2; bpy.ops.object.modifier_apply(modifier=md.name)
    o.data.materials.append(m); return o
C=mat("conc",(0.42,0.43,0.45)); H=mat("haz",(0.75,0.32,0.05)); CY=mat("cyan",(0.2,0.8,0.9),(0.27,0.88,1.0))
cube("base",(2.8,2.0,1.2),(0,0,0.6),C)
cube("shaft",(1.9,1.1,14.0),(0,0,8.2),C,.04)
cube("head",(2.4,1.4,1.1),(0,0,15.7),C)
for k,z in enumerate((3.0,6.0,9.0,12.0)): cube("band%d"%k,(2.0,1.2,0.28),(0,0,z),H,.01)
cube("lamp",(0.5,0.5,0.22),(0,-0.62,15.95),CY,.02)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath="C:/Users/Laptop/Downloads/dropzone/assets/models/gate_pylon.glb",export_format="GLB",use_selection=True)
print("PYLON_OK")