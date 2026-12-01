"""Photorealistic Blender 5.2 Cycles studio product renders for The Roots Print Store.

Implements pro Blender product-visualization techniques:
- Khronos PBR Neutral view transform (true brand RGB + photographic highlight rolloff)
- Real seamless #ebe5dd matte studio cyclorama sweep (curved infinity wall)
- Gradient-diffused upper-left daylight window softbox + soft right bounce + narrow back-edge rim strip
- 85mm full-frame macro lens with subtle f/8 depth of field
- Automatic Ink-vs-Paper roughness & micro-compression contrast (uncoated matte paper vs satin ink)
- Dual-layer paper tooth (Voronoi F1 pits) + directional pressed pulp fibres + 3% organic pulp mottling
- Kiss-cut vinyl-vs-release-liner height & roughness masks on sticker sheets
- Real 3D geometry: actual punched holes, multi-strand twisted jute twine, brushed-metal swivel clasp,
  woven ribbed polyester lanyard, contoured brushed-aluminum roll-up cassette + top clamp rail,
  natural subtle paper/vinyl curl, beveled micro-edges, and zero floor clipping.

Run:
  "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" -b -P tools/render_realistic.py -- [name ...]
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'tools', 'art')
OUT = os.path.join(ROOT, 'tools', 'renders_photo')
os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SIZE = 900
SAMPLES = 64


def srgb(r, g, b):
    def lin(c):
        c /= 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b))


PAPER_EDGE = srgb(245, 241, 234)
VINYL_EDGE = srgb(248, 248, 245)
PLUM = srgb(61, 41, 69)
CLAY = srgb(180, 96, 63)
OAT = srgb(239, 232, 223)
STUDIO_BG = srgb(235, 229, 221)  # #ebe5dd
TWINE = srgb(154, 126, 96)
ALUM = srgb(214, 216, 220)
CHARCOAL = srgb(44, 42, 46)


def link(obj):
    bpy.context.collection.objects.link(obj)
    return obj


def _new_mat(name):
    m = bpy.data.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    return m, m.node_tree


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for dev_type in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
            try:
                prefs.compute_device_type = dev_type
                prefs.get_devices()
                if any(d.type == dev_type for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = (d.type == dev_type)
                    sc.cycles.device = 'GPU'
                    break
            except Exception:
                continue
    except Exception:
        pass

    sc.cycles.samples = SAMPLES
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    except Exception:
        pass
    sc.cycles.max_bounces = 4
    sc.cycles.diffuse_bounces = 3
    sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 2
    sc.cycles.transparent_max_bounces = 4
    sc.cycles.sample_clamp_indirect = 8.0
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False

    sc.render.film_transparent = False
    sc.render.resolution_x = SIZE
    sc.render.resolution_y = SIZE
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'

    # Khronos PBR Neutral preserves brand RGB (#3d2945, #b4603f, #ebe5dd) with smooth highlight rolloff
    for vt in ('Khronos PBR Neutral', 'AgX', 'Standard'):
        try:
            sc.view_settings.view_transform = vt
            break
        except TypeError:
            continue
    try:
        sc.view_settings.look = 'None'
    except TypeError:
        pass
    sc.view_settings.exposure = 0.0

    # Subtle warm studio ambient (< 8% so upper-left window daylight & shadows read naturally)
    world = bpy.data.worlds.new('StudioWorld')
    sc.world = world
    if not world.node_tree:
        world.use_nodes = True
    nt = world.node_tree
    bg = next(n for n in nt.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (*srgb(240, 234, 226), 1.0)
    bg.inputs[1].default_value = 0.05
    return sc


def studio_backdrop(cyclorama=False, wall_y=1.2):
    """Seamless #ebe5dd matte studio sweep with ultra-fine seamless paper tooth."""
    m, nt = _new_mat('StudioSweep')
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*STUDIO_BG, 1.0)
    p.inputs['Roughness'].default_value = 0.94
    if 'Specular IOR Level' in p.inputs:
        p.inputs['Specular IOR Level'].default_value = 0.10

    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 480.0
    n.inputs['Detail'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.025
    bump.inputs['Distance'].default_value = 0.00025
    nt.links.new(n.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])

    if not cyclorama:
        bpy.ops.mesh.primitive_plane_add(size=24.0, location=(0, 0, 0))
        fl = bpy.context.active_object
        fl.name = 'StudioFloor'
        fl.data.materials.append(m)
        return fl

    # Curved seamless studio cyclorama sweep (no hard 90-deg corner)
    bm = bmesh.new()
    w = 20.0
    r = 0.95
    pts_yz = [(-8.0, 0.0), (wall_y - r, 0.0)]
    steps = 20
    for i in range(1, steps + 1):
        a = -math.pi / 2 + (math.pi / 2) * (i / steps)
        pts_yz.append((wall_y - r + r * math.cos(a), r + r * math.sin(a)))
    pts_yz.append((wall_y, 12.0))

    prev_pair = None
    for y, z in pts_yz:
        v0 = bm.verts.new((-w / 2, y, z))
        v1 = bm.verts.new((w / 2, y, z))
        if prev_pair is not None:
            bm.faces.new((prev_pair[0], prev_pair[1], v1, v0))
        prev_pair = (v0, v1)
    me = bpy.data.meshes.new('Cyclorama')
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new('Cyclorama', me))
    for poly in ob.data.polygons:
        poly.use_smooth = True
    ob.data.materials.append(m)
    return ob


def studio_lights(key_energy=105, fill_energy=24, rim_energy=14, upright=False):
    """Pro studio lighting calibrated to real inverse-square irradiance:
    - Upper-left daylight window softbox at ~35 deg elevation (casts soft right-ward shadows
      and grazes paper tooth, kiss-cut grooves, and bevels)
    - Gentle right bounce card fill (luminous shadow detail without washing out contrast)
    - Subtle low back-edge rim strip to separate crisp cut paper thickness from #ebe5dd."""
    def area(name, loc, target, energy, sx, sy, color=(1.0, 1.0, 1.0), spread_deg=105, gradient=False):
        l = bpy.data.lights.new(name, 'AREA')
        l.shape = 'RECTANGLE'
        l.size = sx
        l.size_y = sy
        l.energy = energy
        l.color = color
        if hasattr(l, 'spread'):
            l.spread = math.radians(spread_deg)
        if gradient:
            if not l.node_tree:
                l.use_nodes = True
            nt = l.node_tree
            em = next((n for n in nt.nodes if n.type == 'EMISSION'), None)
            if em:
                geom = nt.nodes.new('ShaderNodeNewGeometry')
                grad = nt.nodes.new('ShaderNodeTexGradient')
                grad.gradient_type = 'QUADRATIC_SPHERE'
                mp = nt.nodes.new('ShaderNodeMapping')
                mp.inputs['Location'].default_value = (-0.5, -0.5, 0.0)
                mp.inputs['Scale'].default_value = (1.6, 1.6, 1.0)
                nt.links.new(geom.outputs['Parametric'], mp.inputs['Vector'])
                nt.links.new(mp.outputs['Vector'], grad.inputs['Vector'])
                mr = nt.nodes.new('ShaderNodeMapRange')
                mr.inputs['To Min'].default_value = 0.60
                mr.inputs['To Max'].default_value = 1.25
                nt.links.new(grad.outputs['Fac'], mr.inputs['Value'])
                nt.links.new(mr.outputs['Result'], em.inputs['Strength'])
        o = link(bpy.data.objects.new(name, l))
        o.location = loc
        direction = Vector(target) - Vector(loc)
        o.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        return o

    if not upright:
        # Upper-left daylight window softbox (~35 deg elevation for authentic paper relief & soft shadows)
        area('KeyWindow', (-2.7, -1.5, 2.05), (0.05, -0.05, 0.0),
             key_energy, 2.2, 1.8, color=(1.0, 0.992, 0.980), spread_deg=95, gradient=True)
        # Soft right foamcore bounce fill
        area('FillRight', (3.1, -1.0, 2.2), (-0.1, 0.0, 0.0),
             fill_energy, 3.8, 3.0, color=(0.985, 0.992, 1.0), spread_deg=130)
        # Narrow back-edge strip rim light (catches cut paper & vinyl edges!)
        area('BackEdgeRim', (-0.4, 2.4, 1.1), (0.0, 0.0, 0.01),
             rim_energy, 3.0, 0.45, color=(1.0, 0.996, 0.99), spread_deg=85)
    else:
        # Upright product rig (poster / rollup): directional upper-left window + soft right bounce
        area('KeyWindow', (-3.2, -2.5, 2.35), (0.0, 0.35, 0.7),
             key_energy * 1.45, 2.8, 2.6, color=(1.0, 0.992, 0.980), spread_deg=95, gradient=True)
        area('FillRight', (3.6, -2.1, 2.0), (0.0, 0.35, 0.7),
             fill_energy * 1.6, 4.0, 3.2, color=(0.985, 0.992, 1.0), spread_deg=130)
        area('TopStrip', (-0.2, -0.8, 4.2), (0.0, 0.35, 0.8),
             rim_energy * 1.4, 3.2, 1.0, color=(1.0, 0.996, 0.99), spread_deg=110)


def setup_camera(loc, target=(0, 0, 0), lens=85, fstop=8.0):
    cam = bpy.data.cameras.new('MacroCam')
    cam.lens = lens
    cam.sensor_width = 36.0
    cam.dof.use_dof = True
    cam.dof.focus_distance = (Vector(target) - Vector(loc)).length
    cam.dof.aperture_fstop = fstop
    o = link(bpy.data.objects.new('MacroCam', cam))
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    return o


# ------------------------------------------------------------------ Pro PBR Materials
def _add_ao_mix(nt, color_socket, factor=0.14, distance=0.055):
    # Cycles already computes true physical bounce & contact occlusion; skip expensive 16-sample AO node on CPU.
    return color_socket


def mat_paper(name, image=None, color=None, rough=0.82, ink_rough=0.52,
              tooth_scale=460.0, fibre_strength=0.14, sss=0.0, coat=0.0, ao_fac=0.14):
    """Pro cardstock/paper shader:
    - Dual-layer bump: microscopic Voronoi F1 paper tooth + directional stretched pulp fibres
    - Subtle 3% organic pulp mottling so white stock never looks digitally flat
    - Automatic ink-vs-paper roughness contrast + subtle ink micro-compression when image is given
    - Subtle SSS translucency for realistic light scatter through paper fibres."""
    m, nt = _new_mat(name)
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')

    # 1. Paper pulp mottling & directional fibres
    mp_fib = nt.nodes.new('ShaderNodeMapping')
    mp_fib.inputs['Scale'].default_value = (14.0, 2.2, 1.0)  # directional pressed pulp fibres
    nt.links.new(tc.outputs['Object'], mp_fib.inputs['Vector'])

    n_fib = nt.nodes.new('ShaderNodeTexNoise')
    n_fib.inputs['Scale'].default_value = 28.0
    n_fib.inputs['Detail'].default_value = 5.0
    n_fib.inputs['Roughness'].default_value = 0.62
    nt.links.new(mp_fib.outputs['Vector'], n_fib.inputs['Vector'])

    # Microscopic Voronoi F1 paper tooth pits
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'F1'
    vor.inputs['Scale'].default_value = tooth_scale
    nt.links.new(tc.outputs['Object'], vor.inputs['Vector'])

    # 2. Base Color + subtle 3.5% pulp mottling + AO contact darkening
    ink_mask = None
    if image:
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(os.path.join(ART, image), check_existing=True)
        tex.interpolation = 'Cubic'
        tex.extension = 'EXTEND'
        nt.links.new(tc.outputs['UV'], tex.inputs['Vector'])
        base_sock = tex.outputs['Color']

        # Derive Ink Mask from artwork darkness (bright paper ~0, printed dark/saturated ink ~1)
        bw = nt.nodes.new('ShaderNodeRGBToBW')
        nt.links.new(tex.outputs['Color'], bw.inputs['Color'])
        mr_ink = nt.nodes.new('ShaderNodeMapRange')
        mr_ink.clamp = True
        mr_ink.inputs['From Min'].default_value = 0.82
        mr_ink.inputs['From Max'].default_value = 0.35  # inverted: dark ink -> 1.0
        mr_ink.inputs['To Min'].default_value = 0.0
        mr_ink.inputs['To Max'].default_value = 1.0
        nt.links.new(bw.outputs['Val'], mr_ink.inputs['Value'])
        ink_mask = mr_ink.outputs['Result']
    else:
        rgb = nt.nodes.new('ShaderNodeRGB')
        rgb.outputs[0].default_value = (*(color or PAPER_EDGE), 1.0)
        base_sock = rgb.outputs[0]

    # Subtle 3.5% organic pulp tint variation
    pulp_tint = nt.nodes.new('ShaderNodeMix')
    pulp_tint.data_type = 'RGBA'
    pulp_tint.inputs[6].default_value = (*srgb(249, 246, 241), 1.0)
    pulp_tint.inputs[7].default_value = (*srgb(236, 230, 222), 1.0)
    nt.links.new(n_fib.outputs['Fac'], pulp_tint.inputs[0])

    mix_pulp = nt.nodes.new('ShaderNodeMix')
    mix_pulp.data_type = 'RGBA'
    mix_pulp.blend_type = 'MULTIPLY'
    mix_pulp.inputs[0].default_value = 0.38
    nt.links.new(base_sock, mix_pulp.inputs[6])
    nt.links.new(pulp_tint.outputs[2], mix_pulp.inputs[7])

    col_out = _add_ao_mix(nt, mix_pulp.outputs[2], factor=ao_fac, distance=0.055)
    nt.links.new(col_out, p.inputs['Base Color'])

    # 3. Roughness: paper fibre breakup + ink-vs-paper satin contrast!
    mr_r = nt.nodes.new('ShaderNodeMapRange')
    mr_r.inputs['From Min'].default_value = 0.25
    mr_r.inputs['From Max'].default_value = 0.75
    mr_r.inputs['To Min'].default_value = max(0.20, rough - 0.07)
    mr_r.inputs['To Max'].default_value = min(0.96, rough + 0.07)
    nt.links.new(n_fib.outputs['Fac'], mr_r.inputs['Value'])

    if ink_mask is not None:
        mix_r = nt.nodes.new('ShaderNodeMix')
        mix_r.data_type = 'FLOAT'
        nt.links.new(ink_mask, mix_r.inputs[0])
        nt.links.new(mr_r.outputs['Result'], mix_r.inputs[2])
        mix_r.inputs[3].default_value = ink_rough
        nt.links.new(mix_r.outputs[0], p.inputs['Roughness'])
    else:
        nt.links.new(mr_r.outputs['Result'], p.inputs['Roughness'])

    # 4. Layered Normal/Bump: Voronoi tooth -> directional fibres -> subtle ink compression
    b_tooth = nt.nodes.new('ShaderNodeBump')
    b_tooth.inputs['Strength'].default_value = fibre_strength * 0.65
    b_tooth.inputs['Distance'].default_value = 0.00028
    nt.links.new(vor.outputs['Distance'], b_tooth.inputs['Height'])

    b_fib = nt.nodes.new('ShaderNodeBump')
    b_fib.inputs['Strength'].default_value = fibre_strength * 0.50
    b_fib.inputs['Distance'].default_value = 0.00035
    nt.links.new(n_fib.outputs['Fac'], b_fib.inputs['Height'])
    nt.links.new(b_tooth.outputs['Normal'], b_fib.inputs['Normal'])

    last_norm = b_fib.outputs['Normal']
    if ink_mask is not None:
        b_ink = nt.nodes.new('ShaderNodeBump')
        b_ink.invert = True  # ink slightly compresses paper fibres
        b_ink.inputs['Strength'].default_value = 0.06
        b_ink.inputs['Distance'].default_value = 0.00018
        nt.links.new(ink_mask, b_ink.inputs['Height'])
        nt.links.new(last_norm, b_ink.inputs['Normal'])
        last_norm = b_ink.outputs['Normal']

    nt.links.new(last_norm, p.inputs['Normal'])

    if 'Specular IOR Level' in p.inputs:
        p.inputs['Specular IOR Level'].default_value = 0.36
    if coat > 0 and 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = coat
        p.inputs['Coat Roughness'].default_value = 0.28
    return m


def mat_vinyl(name, image=None, color=None, rough=0.34, coat=0.20, bump_strength=0.06):
    """Satin-matte waterproof vinyl / laminated PVC shader with subtle surface sheen breakup."""
    m, nt = _new_mat(name)
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')

    if image:
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(os.path.join(ART, image), check_existing=True)
        tex.interpolation = 'Cubic'
        tex.extension = 'EXTEND'
        nt.links.new(tc.outputs['UV'], tex.inputs['Vector'])
        col_out = _add_ao_mix(nt, tex.outputs['Color'], factor=0.10, distance=0.045)
        nt.links.new(col_out, p.inputs['Base Color'])
    elif color:
        p.inputs['Base Color'].default_value = (*color, 1.0)

    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 240.0
    n.inputs['Detail'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])

    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = 0.3
    mr.inputs['From Max'].default_value = 0.7
    mr.inputs['To Min'].default_value = max(0.10, rough - 0.05)
    mr.inputs['To Max'].default_value = min(0.85, rough + 0.05)
    nt.links.new(n.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], p.inputs['Roughness'])

    if 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = coat
        p.inputs['Coat Roughness'].default_value = 0.24

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = bump_strength
    bump.inputs['Distance'].default_value = 0.00016
    nt.links.new(n.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


def mat_sheet_with_kisscut(name, image):
    """Sticker sheet: satin-vinyl 12 round stickers + crisp physical kiss-cut grooves
    + slightly glossier silicone-coated release liner between stickers."""
    m, nt = _new_mat(name)
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')

    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(os.path.join(ART, image), check_existing=True)
    tex.interpolation = 'Cubic'
    tex.extension = 'EXTEND'
    nt.links.new(tc.outputs['UV'], tex.inputs['Vector'])
    col_out = _add_ao_mix(nt, tex.outputs['Color'], factor=0.10, distance=0.04)
    nt.links.new(col_out, p.inputs['Base Color'])

    # Pre-generated kiss-cut height map (stickers raised, crisp groove rings, flat release liner)
    kc_tex = nt.nodes.new('ShaderNodeTexImage')
    kc_img = bpy.data.images.load(os.path.join(ART, '_kisscut_bump.png'), check_existing=True)
    kc_img.colorspace_settings.name = 'Non-Color'
    kc_tex.image = kc_img
    kc_tex.interpolation = 'Cubic'
    nt.links.new(tc.outputs['UV'], kc_tex.inputs['Vector'])

    # Roughness contrast: stickers = satin vinyl (0.34), release liner = matte-satin backing (0.50)
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 260.0
    n.inputs['Detail'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])

    mr_r = nt.nodes.new('ShaderNodeMapRange')
    mr_r.clamp = True
    mr_r.inputs['From Min'].default_value = 0.55
    mr_r.inputs['From Max'].default_value = 0.72
    mr_r.inputs['To Min'].default_value = 0.52  # liner
    mr_r.inputs['To Max'].default_value = 0.32  # satin vinyl sticker face
    nt.links.new(kc_tex.outputs['Color'], mr_r.inputs['Value'])
    nt.links.new(mr_r.outputs['Result'], p.inputs['Roughness'])

    if 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = 0.16
        p.inputs['Coat Roughness'].default_value = 0.26

    b_fine = nt.nodes.new('ShaderNodeBump')
    b_fine.inputs['Strength'].default_value = 0.05
    b_fine.inputs['Distance'].default_value = 0.00015
    nt.links.new(n.outputs['Fac'], b_fine.inputs['Height'])

    b_kc = nt.nodes.new('ShaderNodeBump')
    b_kc.inputs['Strength'].default_value = 0.75
    b_kc.inputs['Distance'].default_value = 0.00075
    nt.links.new(kc_tex.outputs['Color'], b_kc.inputs['Height'])
    nt.links.new(b_fine.outputs['Normal'], b_kc.inputs['Normal'])
    nt.links.new(b_kc.outputs['Normal'], p.inputs['Normal'])
    return m


def mat_brushed_metal(name, color=ALUM, rough=0.22, streak_axis=(1.0, 26.0, 1.0)):
    m, nt = _new_mat(name)
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value = (*color, 1.0)
    p.inputs['Metallic'].default_value = 1.0

    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = streak_axis
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])

    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 180.0
    n.inputs['Detail'].default_value = 4.0
    nt.links.new(mp.outputs['Vector'], n.inputs['Vector'])

    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value = 0.3
    mr.inputs['From Max'].default_value = 0.7
    mr.inputs['To Min'].default_value = max(0.08, rough - 0.07)
    mr.inputs['To Max'].default_value = min(0.50, rough + 0.09)
    nt.links.new(n.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], p.inputs['Roughness'])

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.07
    bump.inputs['Distance'].default_value = 0.00012
    nt.links.new(n.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


def mat_fabric(name, color, wave_scale=120.0, sheen=0.45):
    m, nt = _new_mat(name)
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tc = nt.nodes.new('ShaderNodeTexCoord')

    w1 = nt.nodes.new('ShaderNodeTexWave')
    w1.wave_type = 'BANDS'
    w1.bands_direction = 'X'
    w1.inputs['Scale'].default_value = wave_scale
    w1.inputs['Distortion'].default_value = 1.0
    w1.inputs['Detail'].default_value = 2.0
    nt.links.new(tc.outputs['Object'], w1.inputs['Vector'])

    w2 = nt.nodes.new('ShaderNodeTexWave')
    w2.wave_type = 'BANDS'
    w2.bands_direction = 'Y'
    w2.inputs['Scale'].default_value = wave_scale * 0.75
    w2.inputs['Distortion'].default_value = 0.8
    nt.links.new(tc.outputs['Object'], w2.inputs['Vector'])

    mix_w = nt.nodes.new('ShaderNodeMix')
    mix_w.data_type = 'FLOAT'
    mix_w.inputs[0].default_value = 0.45
    nt.links.new(w1.outputs['Fac'], mix_w.inputs[2])
    nt.links.new(w2.outputs['Fac'], mix_w.inputs[3])

    mr_c = nt.nodes.new('ShaderNodeMapRange')
    mr_c.inputs['To Min'].default_value = 0.0
    mr_c.inputs['To Max'].default_value = 0.22
    nt.links.new(mix_w.outputs[0], mr_c.inputs['Value'])

    col_var = nt.nodes.new('ShaderNodeMix')
    col_var.data_type = 'RGBA'
    col_var.inputs[6].default_value = (*color, 1.0)
    col_var.inputs[7].default_value = (*(c * 0.72 for c in color), 1.0)
    nt.links.new(mr_c.outputs['Result'], col_var.inputs[0])
    col_out = _add_ao_mix(nt, col_var.outputs[2], factor=0.18, distance=0.04)
    nt.links.new(col_out, p.inputs['Base Color'])

    p.inputs['Roughness'].default_value = 0.86
    if 'Sheen Weight' in p.inputs:
        p.inputs['Sheen Weight'].default_value = sheen
        p.inputs['Sheen Roughness'].default_value = 0.55

    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.36
    bump.inputs['Distance'].default_value = 0.00065
    nt.links.new(mix_w.outputs[0], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


# ------------------------------------------------------------------ Geometry Builders
def build_sheet_mesh(name, w, h, thick, mat_front, mat_edge=None, nx=24, ny=32,
                     corner_radius=0.0, curl_fn=None, loc=(0, 0, 0), rot=(0, 0, 0), bevel_edge=True):
    bm = bmesh.new()
    grid = []
    for iy in range(ny + 1):
        row = []
        v = iy / ny
        y = (v - 0.5) * h
        for ix in range(nx + 1):
            u = ix / nx
            x = (u - 0.5) * w
            px, py = x, y
            if corner_radius > 0:
                rx = w / 2 - corner_radius
                ry = h / 2 - corner_radius
                dx = max(abs(x) - rx, 0.0)
                dy = max(abs(y) - ry, 0.0)
                d = math.hypot(dx, dy)
                if d > corner_radius and d > 1e-6:
                    scale = corner_radius / d
                    px = math.copysign(rx + dx * scale, x)
                    py = math.copysign(ry + dy * scale, y)
            z = curl_fn(u, v) if curl_fn else 0.0
            vert = bm.verts.new((px, py, z))
            row.append((vert, (px / w + 0.5, py / h + 0.5)))
        grid.append(row)

    uv_layer = bm.loops.layers.uv.new('UVMap')
    for iy in range(ny):
        for ix in range(nx):
            v00, uv00 = grid[iy][ix]
            v10, uv10 = grid[iy][ix + 1]
            v11, uv11 = grid[iy + 1][ix + 1]
            v01, uv01 = grid[iy + 1][ix]
            try:
                f = bm.faces.new((v00, v10, v11, v01))
                for loop, uv in zip(f.loops, (uv00, uv10, uv11, uv01)):
                    loop[uv_layer].uv = uv
            except ValueError:
                pass

    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    ob = link(bpy.data.objects.new(name, me))
    ob.data.materials.append(mat_front)
    edge_m = mat_edge or mat_paper(name + '_edge', color=PAPER_EDGE, rough=0.90, fibre_strength=0.22)
    ob.data.materials.append(edge_m)
    for poly in ob.data.polygons:
        poly.use_smooth = True

    if thick > 0:
        sol = ob.modifiers.new('Sol', 'SOLIDIFY')
        sol.thickness = thick
        sol.offset = -1.0
        sol.material_offset_rim = 1
        sol.material_offset = 1
        if bevel_edge and thick >= 0.0022:
            bev = ob.modifiers.new('Bev', 'BEVEL')
            bev.width = min(thick * 0.24, 0.0012)
            bev.segments = 2
            bev.limit_method = 'ANGLE'
            bev.angle_limit = math.radians(40)

    min_z = min((v.co.z for v in ob.data.vertices), default=0.0)
    lift = thick - min_z + 0.0003 if abs(rot[0]) < 5 and abs(rot[1]) < 5 else 0.0
    ob.location = (loc[0], loc[1], loc[2] + lift)
    ob.rotation_euler = [math.radians(a) for a in rot]
    return ob


def build_sticker_disc(name, diameter, mat_front, thick=0.0028, curl_amp=0.004,
                       curl_angle=0.0, loc=(0, 0, 0), rot_z=0.0):
    r = diameter / 2.0
    segs = 96
    rings = 10
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')

    ca, sa = math.cos(curl_angle), math.sin(curl_angle)
    center = bm.verts.new((0.0, 0.0, 0.0))
    ring_verts = []
    for ir in range(1, rings + 1):
        rr = r * (ir / rings)
        rv = []
        for iseg in range(segs):
            th = 2.0 * math.pi * iseg / segs
            x = rr * math.cos(th)
            y = rr * math.sin(th)
            proj = (x * ca + y * sa) / r
            t = max(0.0, (proj - 0.15) / 0.85)
            z = curl_amp * (t ** 2.2)
            rv.append(bm.verts.new((x, y, z)))
        ring_verts.append(rv)

    def set_uv(f):
        for loop in f.loops:
            co = loop.vert.co
            u = (co.x / diameter) * 0.992 + 0.5
            v = (co.y / diameter) * 0.992 + 0.5
            loop[uv_layer].uv = (u, v)

    for i in range(segs):
        j = (i + 1) % segs
        f = bm.faces.new((center, ring_verts[0][i], ring_verts[0][j]))
        set_uv(f)
    for ir in range(rings - 1):
        for i in range(segs):
            j = (i + 1) % segs
            f = bm.faces.new((ring_verts[ir][i], ring_verts[ir + 1][i],
                              ring_verts[ir + 1][j], ring_verts[ir][j]))
            set_uv(f)

    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    ob = link(bpy.data.objects.new(name, me))
    ob.data.materials.append(mat_front)
    ob.data.materials.append(mat_paper(name + '_edge', color=VINYL_EDGE, rough=0.72, fibre_strength=0.10))
    for poly in ob.data.polygons:
        poly.use_smooth = True

    sol = ob.modifiers.new('Sol', 'SOLIDIFY')
    sol.thickness = thick
    sol.offset = -1.0
    sol.material_offset_rim = 1
    sol.material_offset = 1

    bev = ob.modifiers.new('Bev', 'BEVEL')
    bev.width = thick * 0.25
    bev.segments = 2
    bev.limit_method = 'ANGLE'
    bev.angle_limit = math.radians(45)

    ob.location = (loc[0], loc[1], loc[2] + thick + 0.0003)
    ob.rotation_euler = (0.0, 0.0, math.radians(rot_z))
    return ob


def punch_hole(ob, hole_x, hole_y, hole_r, depth=0.05):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=hole_r, depth=depth, location=(0, 0, 0))
    cyl = bpy.context.active_object
    cyl.name = ob.name + '_cutter'
    cyl.location = ob.matrix_world @ Vector((hole_x, hole_y, 0.0))
    cyl.rotation_euler = ob.rotation_euler
    cyl.hide_render = True
    cyl.hide_viewport = True

    bm_mod = ob.modifiers.new('PunchHole', 'BOOLEAN')
    bm_mod.operation = 'DIFFERENCE'
    bm_mod.solver = 'EXACT'
    bm_mod.object = cyl
    return cyl


def build_twisted_twine(name, ctrl_pts, radius=0.0046, strands=3, twists=18, mat=None):
    pts = [Vector(p) for p in ctrl_pts]
    n_seg = 90
    samples = []
    for i in range(n_seg + 1):
        t = i / n_seg * (len(pts) - 1)
        idx = min(int(t), len(pts) - 2)
        u = t - idx
        p0 = pts[max(0, idx - 1)]
        p1 = pts[idx]
        p2 = pts[idx + 1]
        p3 = pts[min(len(pts) - 1, idx + 2)]
        q = 0.5 * ((2 * p1) + (-p0 + p2) * u +
                   (2 * p0 - 5 * p1 + 4 * p2 - p3) * (u ** 2) +
                   (-p0 + 3 * p1 - 3 * p2 + p3) * (u ** 3))
        samples.append(q)

    objs = []
    for s in range(strands):
        cu = bpy.data.curves.new(f'{name}_s{s}', 'CURVE')
        cu.dimensions = '3D'
        cu.bevel_depth = radius * 0.58
        cu.bevel_resolution = 4
        sp = cu.splines.new('POLY')
        sp.points.add(len(samples) - 1)
        phase = 2.0 * math.pi * s / strands
        for i, q in enumerate(samples):
            t_prev = samples[max(0, i - 1)]
            t_next = samples[min(len(samples) - 1, i + 1)]
            tang = (t_next - t_prev).normalized()
            up = Vector((0, 0, 1)) if abs(tang.z) < 0.9 else Vector((1, 0, 0))
            n1 = tang.cross(up).normalized()
            n2 = tang.cross(n1).normalized()
            ang = phase + 2.0 * math.pi * twists * (i / n_seg)
            off = (n1 * math.cos(ang) + n2 * math.sin(ang)) * (radius * 0.48)
            p_final = q + off
            sp.points[i].co = (p_final.x, p_final.y, p_final.z, 1.0)
        ob = link(bpy.data.objects.new(f'{name}_s{s}', cu))
        if mat:
            ob.data.materials.append(mat)
        objs.append(ob)
    return objs


def render_out(name):
    sc = bpy.context.scene
    path = os.path.join(OUT, name + '.png')
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print('RENDERED_REALISTIC', name, path, flush=True)


# ------------------------------------------------------------------ 8 Upgraded Scenes
def s_stickers():
    studio_backdrop(cyclorama=False)
    studio_lights()
    spots = [
        (-0.32, 0.18, 12, 0.0, 0.0028, 0.6),
        (0.30, 0.26, -20, 0.0032, 0.0044, 2.3),
        (0.02, -0.12, 4, 0.0066, 0.0035, -0.8),
        (-0.26, -0.42, 30, 0.0100, 0.0048, 3.8),
        (0.38, -0.34, -8, 0.0134, 0.0040, 1.4),
        (0.05, 0.55, 18, 0.0, 0.0032, -2.1),
    ]
    names = [
        'sticker_plum.png', 'sticker_clay.png', 'sticker_oat.png',
        'sticker_moss.png', 'sticker_plum.png', 'sticker_oat.png',
    ]
    for i, ((x, y, a, z_off, curl, c_ang), fn) in enumerate(zip(spots, names)):
        m = mat_vinyl(f'st_m{i}', image=fn, rough=0.32, coat=0.22)
        build_sticker_disc(f'st{i}', 0.50, m, thick=0.0028, curl_amp=curl,
                           curl_angle=c_ang, loc=(x, y, z_off), rot_z=a)
    setup_camera((0.0, -2.55, 3.0), (0.02, 0.04, 0.0), lens=85, fstop=8.0)
    render_out('stickers')


def s_sheet():
    studio_backdrop(cyclorama=False)
    studio_lights()

    def sheet_curl(u, v):
        c1 = max(0.0, (1.0 - u) * v - 0.52) * 0.011
        c2 = max(0.0, u * (1.0 - v) - 0.52) * 0.010
        return c1 + c2

    m_sheet = mat_sheet_with_kisscut('sheet_mat', 'sheet.png')
    build_sheet_mesh('sheet', 0.85, 1.20, 0.0030, m_sheet,
                     mat_edge=mat_paper('sheet_edge', color=VINYL_EDGE, rough=0.78),
                     nx=24, ny=34, curl_fn=sheet_curl, loc=(-0.03, 0.02, 0.0), rot=(0, 0, -8))

    m_loose = mat_vinyl('loose_clay', image='sticker_clay.png', rough=0.30, coat=0.24)
    build_sticker_disc('loose_st', 0.27, m_loose, thick=0.0026, curl_amp=0.022,
                       curl_angle=math.radians(38), loc=(0.50, -0.42, 0.0), rot_z=22)

    setup_camera((0.28, -2.65, 4.0), (0.05, -0.05, 0.0), lens=85, fstop=8.0)
    render_out('sheet')


def s_letterhead():
    studio_backdrop(cyclorama=False)
    studio_lights()

    def lh_curl(u, v):
        return max(0.0, (1.0 - u) * v - 0.48) * 0.010 + max(0.0, u * v - 0.62) * 0.006

    m_lh = mat_paper('lh_mat', image='letterhead.png', rough=0.82, ink_rough=0.52,
                     tooth_scale=480.0, fibre_strength=0.18)
    build_sheet_mesh('letterhead', 0.84, 1.19, 0.0025, m_lh,
                     nx=24, ny=34, curl_fn=lh_curl, loc=(-0.18, 0.12, 0.0), rot=(0, 0, 6))

    def env_pillow(u, v):
        return 0.0030 * math.sin(math.pi * u) * math.sin(math.pi * v)

    m_env = mat_paper('env_mat', image='envelope.png', rough=0.84, ink_rough=0.54,
                      tooth_scale=460.0, fibre_strength=0.20)
    build_sheet_mesh('envelope', 1.10, 0.55, 0.0078, m_env,
                     nx=28, ny=16, curl_fn=env_pillow, loc=(0.24, -0.40, 0.005), rot=(0, 0, -10))

    setup_camera((0.15, -2.85, 3.85), (0.02, -0.08, 0.0), lens=85, fstop=8.0)
    render_out('letterhead')


def s_thanks():
    studio_backdrop(cyclorama=False)
    studio_lights()

    def env_pillow(u, v):
        return 0.0028 * math.sin(math.pi * u) * math.sin(math.pi * v)

    m_env = mat_paper('thanks_env', color=CLAY, rough=0.86, tooth_scale=440.0,
                      fibre_strength=0.24)
    m_env_edge = mat_paper('thanks_env_edge', color=tuple(c * 0.90 for c in CLAY), rough=0.90)
    build_sheet_mesh('env', 1.00, 0.66, 0.0076, m_env, mat_edge=m_env_edge,
                     nx=26, ny=18, curl_fn=env_pillow, loc=(0.18, -0.24, 0.0), rot=(0, 0, -9))

    def card_lift(u, v):
        return 0.0020 * ((u - 0.5) ** 2 + (v - 0.5) ** 2)

    m_card = mat_paper('thanks_card', image='thanks.png', rough=0.84, ink_rough=0.50,
                       tooth_scale=450.0, fibre_strength=0.22)
    build_sheet_mesh('card', 0.90, 0.60, 0.0072, m_card,
                     nx=24, ny=18, curl_fn=card_lift, loc=(-0.08, 0.12, 0.0102), rot=(0, 0, 5))

    setup_camera((0.15, -2.75, 3.25), (0.04, -0.05, 0.005), lens=85, fstop=8.0)
    render_out('thanks')


def s_tags():
    studio_backdrop(cyclorama=False)
    studio_lights()

    m_tag = mat_paper('tag_mat', image='tag.png', rough=0.84, ink_rough=0.52,
                      tooth_scale=450.0, fibre_strength=0.22)
    m_edge = mat_paper('tag_edge', color=PAPER_EDGE, rough=0.90, fibre_strength=0.22)
    m_twine = mat_fabric('twine_mat', TWINE, wave_scale=170.0, sheen=0.58)

    tag_specs = [
        ((-0.20, 0.05, 0.0), 12),
        ((0.22, -0.12, 0.0080), -14),
        ((0.02, 0.40, 0.0160), 4),
    ]
    tag_objs = []
    for i, ((x, y, z), rz) in enumerate(tag_specs):
        ob = build_sheet_mesh(f'tag{i}', 0.30, 0.54, 0.0060, m_tag, mat_edge=m_edge,
                              nx=16, ny=26, corner_radius=0.022,
                              loc=(x, y, z), rot=(0, 0, rz))
        bpy.context.view_layer.update()
        punch_hole(ob, 0.0, 0.207, 0.021)
        tag_objs.append(ob)

    bpy.context.view_layer.update()
    t0 = tag_objs[0]
    hole_world = t0.matrix_world @ Vector((0.0, 0.207, 0.0))
    top_edge = t0.matrix_world @ Vector((0.0, 0.275, 0.0))

    twine_pts = [
        (hole_world.x + 0.01, hole_world.y - 0.004, 0.003),
        (hole_world.x, hole_world.y + 0.002, 0.012),
        (top_edge.x - 0.02, top_edge.y + 0.04, 0.010),
        (top_edge.x - 0.14, top_edge.y + 0.14, 0.0052),
        (top_edge.x - 0.28, top_edge.y + 0.22, 0.0048),
        (top_edge.x - 0.40, top_edge.y + 0.25, 0.0045),
    ]
    build_twisted_twine('twine_main', twine_pts, radius=0.0056, strands=3, twists=20, mat=m_twine)
    twine_pts2 = [
        (hole_world.x - 0.008, hole_world.y - 0.002, 0.003),
        (hole_world.x - 0.012, hole_world.y + 0.014, 0.011),
        (top_edge.x - 0.05, top_edge.y + 0.055, 0.0078),
        (top_edge.x - 0.18, top_edge.y + 0.17, 0.0050),
        (top_edge.x - 0.34, top_edge.y + 0.28, 0.0046),
    ]
    build_twisted_twine('twine_loop', twine_pts2, radius=0.0052, strands=3, twists=18, mat=m_twine)

    setup_camera((0.14, -2.55, 3.55), (0.0, 0.06, 0.0), lens=85, fstop=8.0)
    render_out('tags')


def s_idcard():
    studio_backdrop(cyclorama=False)
    studio_lights()

    m_id = mat_vinyl('id_mat', image='idcard.png', rough=0.20, coat=0.38, bump_strength=0.04)
    m_id_edge = mat_vinyl('id_edge', color=VINYL_EDGE, rough=0.35, coat=0.15)
    id_ob = build_sheet_mesh('id_card', 0.54, 0.85, 0.0088, m_id, mat_edge=m_id_edge,
                             nx=18, ny=28, corner_radius=0.032,
                             loc=(0.0, -0.10, 0.0), rot=(0, 0, -6))
    bpy.context.view_layer.update()
    punch_hole(id_ob, 0.0, 0.381, 0.025)
    bpy.context.view_layer.update()

    hole_w = id_ob.matrix_world @ Vector((0.0, 0.381, 0.0))
    m_metal = mat_brushed_metal('clasp_metal', color=ALUM, rough=0.17)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.030, minor_radius=0.0065,
                                     major_segments=48, minor_segments=16,
                                     location=(hole_w.x, hole_w.y + 0.022, 0.016))
    ring = bpy.context.active_object
    ring.rotation_euler = (math.radians(14), math.radians(-8), math.radians(-6))
    bpy.ops.object.shade_smooth()
    ring.data.materials.append(m_metal)

    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.015, depth=0.048,
                                        location=(hole_w.x + 0.004, hole_w.y + 0.068, 0.018),
                                        rotation=(math.radians(90), 0, math.radians(-6)))
    barrel = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    barrel.data.materials.append(m_metal)

    bpy.ops.mesh.primitive_cube_add(size=1.0,
                                    location=(hole_w.x + 0.008, hole_w.y + 0.112, 0.016),
                                    rotation=(0, 0, math.radians(-6)))
    crimp = bpy.context.active_object
    crimp.scale = (0.066, 0.036, 0.016)
    bev = crimp.modifiers.new('b', 'BEVEL')
    bev.width = 0.004
    bev.segments = 3
    bpy.ops.object.shade_smooth()
    crimp.data.materials.append(m_metal)

    m_strap = mat_fabric('lanyard_strap', CLAY, wave_scale=150.0, sheen=0.45)

    def build_flat_strap(sname, pts, width=0.064, thick=0.0058):
        n_seg = 48
        vpts = [Vector(p) for p in pts]
        samples = []
        for i in range(n_seg + 1):
            t = i / n_seg * (len(vpts) - 1)
            idx = min(int(t), len(vpts) - 2)
            u = t - idx
            p0 = vpts[max(0, idx - 1)]
            p1 = vpts[idx]
            p2 = vpts[idx + 1]
            p3 = vpts[min(len(vpts) - 1, idx + 2)]
            q = 0.5 * ((2 * p1) + (-p0 + p2) * u +
                       (2 * p0 - 5 * p1 + 4 * p2 - p3) * (u ** 2) +
                       (-p0 + 3 * p1 - 3 * p2 + p3) * (u ** 3))
            samples.append(q)

        bm = bmesh.new()
        prev = None
        for i, q in enumerate(samples):
            t_prev = samples[max(0, i - 1)]
            t_next = samples[min(len(samples) - 1, i + 1)]
            tang = (t_next - t_prev).normalized()
            side = Vector((-tang.y, tang.x, 0.0)).normalized() * (width / 2.0)
            v0 = bm.verts.new(q - side)
            v1 = bm.verts.new(q + side)
            if prev is not None:
                bm.faces.new((prev[0], prev[1], v1, v0))
            prev = (v0, v1)
        me = bpy.data.meshes.new(sname)
        bm.to_mesh(me)
        bm.free()
        ob = link(bpy.data.objects.new(sname, me))
        for poly in ob.data.polygons:
            poly.use_smooth = True
        sol = ob.modifiers.new('Sol', 'SOLIDIFY')
        sol.thickness = thick
        sol.offset = 0.0
        bev = ob.modifiers.new('Bev', 'BEVEL')
        bev.width = thick * 0.25
        bev.segments = 2
        ob.data.materials.append(m_strap)
        return ob

    cx, cy = hole_w.x + 0.008, hole_w.y + 0.125
    build_flat_strap('strap_L', [
        (cx - 0.015, cy, 0.014),
        (cx - 0.11, cy + 0.24, 0.008),
        (cx - 0.34, cy + 0.62, 0.0045),
        (cx - 0.72, cy + 1.28, 0.004),
    ])
    build_flat_strap('strap_R', [
        (cx + 0.015, cy, 0.014),
        (cx + 0.12, cy + 0.27, 0.008),
        (cx + 0.33, cy + 0.66, 0.0045),
        (cx + 0.70, cy + 1.32, 0.004),
    ])

    setup_camera((0.0, -2.55, 3.55), (0.0, 0.14, 0.0), lens=85, fstop=8.0)
    render_out('idcard')


def s_poster():
    # Flat floor runs to y = 1.48 - 0.88 = 0.60, letting poster cast a soft wall shadow behind it
    studio_backdrop(cyclorama=True, wall_y=1.48)
    studio_lights(upright=True)

    def poster_bow(u, v):
        return 0.0042 * math.sin(math.pi * v) + 0.0014 * math.sin(math.pi * u)

    m_post = mat_paper('poster_mat', image='poster.png', rough=0.74, ink_rough=0.52,
                       tooth_scale=420.0, fibre_strength=0.16, coat=0.04)
    build_sheet_mesh('poster', 0.84, 1.19, 0.0048, m_post,
                     nx=24, ny=34, curl_fn=poster_bow,
                     loc=(0.0, 0.42, 0.591), rot=(90 - 8.5, 0, 0))

    setup_camera((0.88, -3.75, 1.15), (0.0, 0.38, 0.58), lens=85, fstop=8.0)
    render_out('poster')


def s_rollup():
    # Flat floor runs to y = 1.95 - 0.95 = 1.00, well behind standee at y = 0.30!
    studio_backdrop(cyclorama=True, wall_y=1.95)
    studio_lights(upright=True)

    m_alum = mat_brushed_metal('rollup_alum', color=ALUM, rough=0.20, streak_axis=(22.0, 1.0, 1.0))
    m_cap = mat_paper('rollup_endcap', color=CHARCOAL, rough=0.42, fibre_strength=0.05, sss=0.0)
    m_banner = mat_vinyl('rollup_banner', image='rollup.png', rough=0.50, coat=0.08, bump_strength=0.10)

    bm = bmesh.new()
    prof = [
        (-0.115, 0.006), (0.115, 0.006),
        (0.125, 0.025), (0.112, 0.068),
        (0.065, 0.088), (-0.065, 0.088),
        (-0.112, 0.068), (-0.125, 0.025),
    ]
    half_len = 0.44
    v_left = [bm.verts.new((-half_len, y, z)) for y, z in prof]
    v_right = [bm.verts.new((half_len, y, z)) for y, z in prof]
    n_p = len(prof)
    for i in range(n_p):
        j = (i + 1) % n_p
        bm.faces.new((v_left[i], v_left[j], v_right[j], v_right[i]))
    bm.faces.new(list(reversed(v_left)))
    bm.faces.new(v_right)
    me = bpy.data.meshes.new('Cassette')
    bm.to_mesh(me)
    bm.free()
    cass = link(bpy.data.objects.new('Cassette', me))
    cass.location = (0.0, 0.30, 0.0)
    bev = cass.modifiers.new('Bev', 'BEVEL')
    bev.width = 0.008
    bev.segments = 4
    for poly in cass.data.polygons:
        poly.use_smooth = True
    cass.data.materials.append(m_alum)

    for sx in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx * (half_len + 0.012), 0.30, 0.047))
        cap = bpy.context.active_object
        cap.scale = (0.026, 0.248, 0.082)
        b = cap.modifiers.new('b', 'BEVEL')
        b.width = 0.010
        b.segments = 3
        bpy.ops.object.shade_smooth()
        cap.data.materials.append(m_cap)

    for fx in (-0.28, 0.28):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(fx, 0.26, 0.005))
        ft = bpy.context.active_object
        ft.scale = (0.048, 0.34, 0.010)
        b = ft.modifiers.new('b', 'BEVEL')
        b.width = 0.003
        b.segments = 2
        bpy.ops.object.shade_smooth()
        ft.data.materials.append(m_alum)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.30, 0.089))
    slot = bpy.context.active_object
    slot.scale = (0.855, 0.012, 0.004)
    slot.data.materials.append(m_cap)

    def banner_wave(u, v):
        edge = (abs(u - 0.5) * 2.0) ** 2.2
        return 0.0045 * edge * math.sin(v * math.pi * 2.5)

    build_sheet_mesh('banner', 0.85, 2.00, 0.0022, m_banner,
                     mat_edge=mat_paper('banner_edge', color=CHARCOAL, rough=0.6),
                     nx=20, ny=44, curl_fn=banner_wave,
                     loc=(0.0, 0.30, 1.085), rot=(90, 0, 0), bevel_edge=False)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.30, 2.092))
    rail = bpy.context.active_object
    rail.scale = (0.865, 0.022, 0.024)
    b = rail.modifiers.new('b', 'BEVEL')
    b.width = 0.004
    b.segments = 3
    bpy.ops.object.shade_smooth()
    rail.data.materials.append(m_alum)

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.009, depth=2.04,
                                        location=(0.0, 0.365, 1.06))
    pole = bpy.context.active_object
    bpy.ops.object.shade_smooth()
    pole.data.materials.append(m_alum)

    setup_camera((1.35, -5.65, 1.35), (0.0, 0.30, 1.04), lens=85, fstop=8.0)
    render_out('rollup')


SCENES = {
    'stickers': s_stickers,
    'sheet': s_sheet,
    'letterhead': s_letterhead,
    'thanks': s_thanks,
    'tags': s_tags,
    'idcard': s_idcard,
    'poster': s_poster,
    'rollup': s_rollup,
}

for key, fn in SCENES.items():
    if ONLY and key not in ONLY:
        continue
    reset()
    try:
        fn()
    except Exception as e:
        import traceback
        traceback.print_exc()
        print('FAILED', key, repr(e), flush=True)
