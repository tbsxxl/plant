# Blender (bpy, headless): das Skizzenbuch-Bild als Relief, Kamera kreist, Licht streift flach darüber ("raking light")
import bpy, json, math, sys, numpy as np
A = '/home/user/film/assets/'; OUT = sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else '/home/user/film/blender/frames/'
FR = [int(x) for x in sys.argv[sys.argv.index('--frames')+1].split(':')] if '--frames' in sys.argv else [1, 173]
RES = [int(x) for x in sys.argv[sys.argv.index('--res')+1].split('x')] if '--res' in sys.argv else [1920, 1080]
SAMPLES = int(sys.argv[sys.argv.index('--samples')+1]) if '--samples' in sys.argv else 32
meta = json.load(open(A + 'relief.json')); W, H, k = meta['W'], meta['H'], meta['k']
h = np.fromfile(A + 'relief-h.f32', dtype=np.float32).reshape(H, W)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
# Gitter: 4 px pro Masche, Höhe in cm (×1.6 überhöht, wie in der App), Einheit: 1 = 10 cm
step = 4; hs = h[::step, ::step]; ny, nx = hs.shape
wx, wz = meta['wcm']/10, meta['hcm']/10
xs = np.linspace(-wx/2, wx/2, nx); ys = np.linspace(wz/2, -wz/2, ny)
X, Y = np.meshgrid(xs, ys); Z = hs / k / 10 * 1.1
verts = np.stack([X, Y, Z], -1).reshape(-1, 3)
i = np.arange(nx*ny).reshape(ny, nx); a, b, c, d = i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]
faces = np.stack([a, b, c, d], -1).reshape(-1, 4)
me = bpy.data.meshes.new('relief'); me.vertices.add(len(verts)); me.vertices.foreach_set('co', verts.ravel())
me.loops.add(faces.size); me.loops.foreach_set('vertex_index', faces.ravel())
me.polygons.add(len(faces)); me.polygons.foreach_set('loop_start', np.arange(0, faces.size, 4)); me.polygons.foreach_set('loop_total', np.full(len(faces), 4))
uv = me.uv_layers.new(); U = (X - X.min())/(X.max()-X.min()); V = (Y - Y.min())/(Y.max()-Y.min()); uvv = np.stack([U, V], -1).reshape(-1, 2)
uv.data.foreach_set('uv', uvv[faces.ravel()].ravel())
me.update(); me.validate()
for p in me.polygons: p.use_smooth = True
ob = bpy.data.objects.new('relief', me); sc.collection.objects.link(ob)

# Material: die gerenderte Farbe der App (bereits mit Licht) als Albedo, etwas glänzend wie Acryl
mat = bpy.data.materials.new('paste'); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(A + 'relief-color.png'); tx.interpolation = 'Cubic'
nt.links.new(tx.outputs['Color'], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .42
bs.inputs['Coat Weight'].default_value = .25
ob.data.materials.append(mat)
# Leinwandkante
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -.19)); cube = bpy.context.object; cube.scale = (wx, wz, .38)
cm = bpy.data.materials.new('canvas'); cm.use_nodes = True; cm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.70, .64, .55, 1); cube.data.materials.append(cm)
# Tisch
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -.38)); tm = bpy.data.materials.new('desk'); tm.use_nodes = True
tm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.035, .028, .022, 1); tm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .8
bpy.context.object.data.materials.append(tm)

# Licht: Sonne von links oben, wird während der Fahrt flacher (Grate leuchten auf), dazu sanftes Füllicht
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun); sun.data.energy = 4.2; sun.data.angle = math.radians(1.5)
fill = bpy.data.objects.new('fill', bpy.data.lights.new('fill', 'AREA')); sc.collection.objects.link(fill); fill.data.energy = 700; fill.data.size = 8; fill.location = (3, -6, 6)
fill.rotation_euler = (math.radians(45), 0, math.radians(25))
wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs['Color'].default_value = (.02, .017, .014, 1); wd.node_tree.nodes['Background'].inputs['Strength'].default_value = .6

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 50
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 6
tgt = bpy.data.objects.new('tgt', None); sc.collection.objects.link(tgt)
tr = cam.constraints.new('TRACK_TO'); tr.target = tgt; tr.track_axis = 'TRACK_NEGATIVE_Z'; tr.up_axis = 'UP_Y'
cam.data.dof.focus_object = tgt

N = 173
def ease(t): return t*t*(3-2*t)
for f in range(1, N+1):
    t = (f-1)/(N-1); e = ease(t)
    # Macro-Fahrt über die Paste, dann Zug zurück auf das ganze Bild (Kamera-Grammatik "macro slide" → "pull-back")
    ang = math.radians(-118 + 70*e); dist = 1.4 + 9.6*ease(min(1, max(0, (t-.22)/.78))); elev = math.radians(16 + 44*ease(min(1, max(0, (t-.28)/.72))))
    cx, cy = -.6*(1-e) + 0, .9*(1-e)
    cam.location = (cx + dist*math.cos(elev)*math.cos(ang), cy + dist*math.cos(elev)*math.sin(ang), .05 + dist*math.sin(elev)); cam.keyframe_insert('location', frame=f)
    tgt.location = (cx, cy, .05); tgt.keyframe_insert('location', frame=f)
    sa = math.radians(9 + 22*(1-ease(min(1, t*1.4))) if t < .55 else 9 + 26*ease((t-.55)/.45))
    sun.rotation_euler = (math.radians(90) - sa, 0, math.radians(-35 + 25*e)); sun.keyframe_insert('rotation_euler', frame=f)
for fc in (cam.animation_data.action.fcurves if hasattr(cam.animation_data.action, 'fcurves') else []):
    for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = OUT + '####'
sc.frame_start, sc.frame_end = FR
bpy.ops.render.render(animation=True)
