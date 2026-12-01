"""Headless Blender product mockups for The Roots print store.

Run: blender -b -P tools/render_products.py -- [name ...]
Writes transparent PNGs (soft shadow on a shadow catcher) to tools/renders/. Every model is built
here from primitives; every print texture comes from tools/make_art.py.
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'tools', 'art')
OUT = os.path.join(ROOT, 'tools', 'renders')
os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SIZE = 900


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 48
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x = SIZE
    sc.render.resolution_y = SIZE
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    try:
        sc.view_settings.view_transform = 'Standard'
    except TypeError:
        pass
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (0.9, 0.88, 0.86, 1)
    bg.inputs[1].default_value = 0.35
    return sc


def material(name, color=None, image=None, rough=0.55, metal=0.0, alpha_from_image=False, transmission=0.0, emission=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if transmission:
        for key in ('Transmission Weight', 'Transmission'):
            if key in p.inputs:
                p.inputs[key].default_value = transmission
                break
        p.inputs['IOR'].default_value = 1.45
    if color:
        p.inputs['Base Color'].default_value = (*color, 1)
    if image:
        tex = nt.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(os.path.join(ART, image), check_existing=True)
        tex.interpolation = 'Cubic'
        nt.links.new(tex.outputs['Color'], p.inputs['Base Color'])
        if alpha_from_image:
            nt.links.new(tex.outputs['Alpha'], p.inputs['Alpha'])
    return m


def srgb(r, g, b):
    def lin(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (lin(r), lin(g), lin(b))


PAPER = srgb(248, 246, 242)
PLUM = srgb(61, 41, 69)
CLAY = srgb(180, 96, 63)
KRAFT = srgb(196, 160, 118)


def link(obj):
    bpy.context.collection.objects.link(obj)
    return obj


def card(name, w, h, thick, mat_front, mat_edge=None, radius=0.0, loc=(0, 0, 0), rot=(0, 0, 0)):
    """A flat printed piece: textured top face, paper edges, optional rounded corners."""
    bm = bmesh.new()
    verts = [bm.verts.new(v) for v in ((-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0))]
    f = bm.faces.new(verts)
    uv = bm.loops.layers.uv.new()
    for loop, (u, v) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop[uv].uv = (u, v)
    if radius:
        bmesh.ops.bevel(bm, geom=list(f.verts), offset=radius, segments=8, affect='VERTICES')
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.data.materials.append(mat_front)
    ob.data.materials.append(mat_edge or material(name + '_edge', PAPER, rough=0.8))
    # flat pieces grow downward from their top face, so lift them clear of the shadow floor
    lift = thick + 0.0006 if abs(rot[0]) < 1 and abs(rot[1]) < 1 else 0
    ob.location = (loc[0], loc[1], loc[2] + lift)
    ob.rotation_euler = [math.radians(a) for a in rot]
    if thick <= 0:
        return ob
    sol = ob.modifiers.new('sol', 'SOLIDIFY')
    sol.thickness = thick
    sol.offset = -1
    sol.material_offset_rim = 1
    sol.material_offset = 1
    bpy.context.view_layer.objects.active = ob
    for poly in ob.data.polygons:
        poly.use_smooth = False
    return ob


def disc(name, d, mat, loc=(0, 0, 0), rot=(0, 0, 0)):
    """Round sticker: a square plane whose texture alpha cuts the circle."""
    return card(name, d, d, 0, mat, loc=loc, rot=rot)


def floor():
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
    f = bpy.context.active_object
    f.is_shadow_catcher = True
    return f


def lights(key=220, fill=70, rim=110):
    def area(name, loc, energy, size):
        l = bpy.data.lights.new(name, 'AREA')
        l.energy = energy
        l.size = size
        o = link(bpy.data.objects.new(name, l))
        o.location = loc
        direction = Vector((0, 0, 0)) - Vector(loc)
        o.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        return o
    area('key', (-2.2, -2.6, 3.6), key, 2.2)
    area('fill', (3.0, -1.6, 2.2), fill, 3.0)
    area('rim', (0.5, 3.2, 2.6), rim, 2.0)


def camera(loc, target=(0, 0, 0), lens=60):
    cam = bpy.data.cameras.new('cam')
    cam.lens = lens
    o = link(bpy.data.objects.new('cam', cam))
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    return o


def render(name):
    sc = bpy.context.scene
    sc.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('RENDERED', name)


def tex(img, **kw):
    return material(img, image=img, **kw)


# ---------------------------------------------------------------- scenes
def s_stickers():
    floor(); lights()
    r = random.Random(4)
    spots = [(-0.32, 0.18, 12), (0.3, 0.26, -20), (0.02, -0.12, 4), (-0.26, -0.42, 30), (0.38, -0.34, -8), (0.05, 0.55, 18)]
    names = ['sticker_plum.png', 'sticker_clay.png', 'sticker_oat.png', 'sticker_moss.png', 'sticker_plum.png', 'sticker_oat.png']
    for i, ((x, y, a), n) in enumerate(zip(spots, names)):
        disc('st%d' % i, 0.5, tex(n, alpha_from_image=True, rough=0.35), loc=(x, y, 0.002 + i * 0.0012), rot=(0, 0, a))
    camera((0.0, -1.7, 2.0), (0, 0.05, 0), lens=55)
    render('stickers')


def s_diecut():
    floor(); lights()
    disc('a', 0.9, tex('sticker_clay.png', alpha_from_image=True, rough=0.3), loc=(-0.05, 0.05, 0.004), rot=(0, 0, -10))
    disc('b', 0.55, tex('sticker_moss.png', alpha_from_image=True, rough=0.3), loc=(0.48, -0.35, 0.006), rot=(6, -4, 25))
    disc('c', 0.45, tex('sticker_oat.png', alpha_from_image=True, rough=0.3), loc=(-0.5, -0.42, 0.003), rot=(0, 0, 15))
    camera((0.3, -1.9, 2.3), (0, -0.05, 0), lens=55)
    render('diecut')


def s_sheet():
    floor(); lights()
    card('sheet', 0.85, 1.2, 0.002, tex('sheet.png', rough=0.4), loc=(0, 0, 0), rot=(0, 0, -8))
    disc('loose', 0.26, tex('sticker_clay.png', alpha_from_image=True, rough=0.3), loc=(0.55, -0.45, 0.012), rot=(8, -6, 20))
    camera((0.2, -1.7, 2.6), (0.05, -0.05, 0), lens=50)
    render('sheet')


def cyl_uv(ob, z0, z1):
    me = ob.data
    uvl = me.uv_layers.new(name='UVMap')
    for poly in me.polygons:
        for li in poly.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            a = (math.atan2(v.y, v.x) + math.pi) / (2 * math.pi)
            uvl.data[li].uv = (a, (v.z - z0) / (z1 - z0))
    # fix the seam so the wrap does not smear
    for poly in me.polygons:
        us = [uvl.data[li].uv.x for li in poly.loop_indices]
        if max(us) - min(us) > 0.5:
            for li in poly.loop_indices:
                if uvl.data[li].uv.x < 0.5:
                    uvl.data[li].uv.x += 1.0


def s_jar():
    floor(); lights(key=260)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.34, depth=0.78, location=(0, 0, 0.39))
    jar = bpy.context.active_object
    jar.data.materials.append(material('glass', (0.95, 0.85, 0.6), rough=0.05, transmission=0.9))
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.37, depth=0.14, location=(0, 0, 0.85))
    lid = bpy.context.active_object
    lid.data.materials.append(material('lid', PLUM, rough=0.35, metal=0.3))
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.3405, depth=0.42, end_fill_type='NOTHING', location=(0, 0, 0))
    lab = bpy.context.active_object
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    cyl_uv(lab, -0.21, 0.21)
    lab.location = (0, 0, 0.4)
    lab.rotation_euler = (0, 0, math.radians(-90))
    lab.data.materials.append(tex('label.png', rough=0.6))
    bpy.ops.object.shade_smooth()
    camera((0.0, -2.6, 1.25), (0, 0, 0.45), lens=60)
    render('labels')


def s_cards():
    floor(); lights()
    mf = tex('card_front.png', rough=0.45)
    mb = tex('card_back.png', rough=0.5)
    for i in range(7):
        card('c%d' % i, 0.9, 0.514, 0.006, mf, radius=0.02, loc=(-0.15, 0.1, i * 0.0062), rot=(0, 0, 6 + random.Random(i).uniform(-2, 2)))
    card('back', 0.9, 0.514, 0.006, mb, radius=0.02, loc=(0.25, -0.38, 0.06), rot=(-14, 0, -12))
    camera((0.1, -1.9, 2.0), (0.05, -0.1, 0), lens=55)
    render('cards')


def s_letterhead():
    floor(); lights()
    card('lh', 0.84, 1.19, 0.002, tex('letterhead.png', rough=0.7), loc=(-0.18, 0.12, 0), rot=(0, 0, 6))
    card('env', 1.1, 0.55, 0.006, tex('envelope.png', rough=0.7), loc=(0.25, -0.42, 0.01), rot=(0, 0, -10))
    camera((0.1, -1.8, 2.4), (0.02, -0.08, 0), lens=48)
    render('letterhead')


def ribbon(name, pts, width, mat):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    cu.extrude = width / 2
    ob = link(bpy.data.objects.new(name, cu))
    ob.data.materials.append(mat)
    return ob


def s_idcard():
    floor(); lights()
    card('id', 0.54, 0.85, 0.008, tex('idcard.png', rough=0.25), radius=0.03, loc=(0, -0.1, 0.004), rot=(0, 0, -6))
    strap = material('strap', CLAY, rough=0.7)
    ribbon('l1', [(-0.02, 0.33, 0.012), (-0.12, 0.6, 0.012), (-0.35, 0.95, 0.01), (-0.6, 1.3, 0.008)], 0.06, strap)
    ribbon('l2', [(0.03, 0.33, 0.012), (0.12, 0.65, 0.012), (0.3, 1.0, 0.01), (0.55, 1.35, 0.008)], 0.06, strap)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.035, minor_radius=0.008, location=(0.0, 0.33, 0.02))
    bpy.context.active_object.data.materials.append(material('clip', (0.8, 0.8, 0.82), rough=0.2, metal=1.0))
    camera((0.0, -1.6, 2.2), (0, 0.15, 0), lens=50)
    render('idcard')


def s_booklet():
    floor(); lights()
    card('bk1', 0.7, 0.99, 0.03, tex('booklet.png', rough=0.4), loc=(-0.12, 0.1, 0), rot=(0, 0, 8))
    card('bk2', 0.7, 0.99, 0.03, tex('booklet.png', rough=0.4), loc=(0.22, -0.18, 0.032), rot=(0, 0, -10))
    camera((0.1, -1.8, 2.3), (0.05, -0.05, 0), lens=50)
    render('booklet')


def s_badge():
    floor(); lights(key=260)
    for i, (x, y, d) in enumerate(((-0.25, 0.1, 0.6), (0.35, -0.2, 0.42))):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=d / 2, depth=0.04, location=(x, y, 0.02))
        rim = bpy.context.active_object
        rim.data.materials.append(material('rim%d' % i, (0.82, 0.82, 0.84), rough=0.18, metal=1.0))
        bpy.ops.object.shade_smooth()
        disc('face%d' % i, d * 0.995, tex('badge.png', alpha_from_image=True, rough=0.15), loc=(x, y, 0.0415))
    camera((0.1, -1.6, 1.9), (0.05, -0.05, 0), lens=55)
    render('badges')


def wall():
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0.5, 10), rotation=(math.radians(90), 0, 0))
    w = bpy.context.active_object
    w.is_shadow_catcher = True


def s_poster():
    floor(); wall(); lights()
    card('poster', 0.84, 1.19, 0.004, tex('poster.png', rough=0.55), loc=(0, 0.45, 0.62), rot=(90 - 8, 0, 0))
    camera((0.6, -2.6, 1.0), (0, 0.4, 0.6), lens=55)
    render('poster')


def s_rollup():
    floor(); wall(); lights()
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0.3, 0.04))
    base = bpy.context.active_object
    base.scale = (0.9, 0.22, 0.08)
    base.data.materials.append(material('base', (0.7, 0.7, 0.72), rough=0.3, metal=0.8))
    card('banner', 0.85, 2.0, 0.002, tex('rollup.png', rough=0.6), loc=(0, 0.3, 1.08), rot=(90, 0, 0))
    camera((0.9, -3.6, 1.2), (0, 0.3, 1.0), lens=50)
    render('rollup')


def s_bag():
    floor(); lights()
    w, d, h = 0.75, 0.32, 0.9
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0, 0, h / 2), verts=bm.verts)
    top = [f for f in bm.faces if f.normal.z > 0.9]
    bmesh.ops.delete(bm, geom=top, context='FACES')
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            if abs(f.normal.y) > 0.9:
                loop[uv].uv = ((co.x + w / 2) / w, co.z / h)
            else:
                loop[uv].uv = (0.05, 0.05)
    me = bpy.data.meshes.new('bag')
    bm.to_mesh(me)
    bm.free()
    bag = link(bpy.data.objects.new('bag', me))
    bag.data.materials.append(tex('bag.png', rough=0.85))
    sol = bag.modifiers.new('s', 'SOLIDIFY')
    sol.thickness = 0.004
    for sx in (-0.17, 0.17):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.12, minor_radius=0.008, location=(0, -d / 2 - 0.002, h), rotation=(math.radians(90), 0, 0))
        hdl = bpy.context.active_object
        hdl.location.x = sx * 0
        hdl.scale = (1, 1.4, 1)
        hdl.data.materials.append(material('rope', srgb(150, 110, 80), rough=0.9))
        break
    bag.rotation_euler = (0, 0, math.radians(-18))
    camera((0.9, -2.4, 1.5), (0, 0, 0.5), lens=50)
    render('bag')


def s_box():
    floor(); lights()
    def box(name, size, loc, rz):
        sx, sy, sz = size
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=size, verts=bm.verts)
        uv = bm.loops.layers.uv.new()
        for f in bm.faces:
            for loop in f.loops:
                co = loop.vert.co
                if f.normal.z > 0.9:
                    loop[uv].uv = (co.x / sx + 0.5, co.y / sy + 0.5)
                else:
                    loop[uv].uv = (0.02, 0.02)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        ob = link(bpy.data.objects.new(name, me))
        ob.data.materials.append(tex('box.png', rough=0.6))
        bev = ob.modifiers.new('b', 'BEVEL')
        bev.width = 0.008
        bev.segments = 3
        ob.location = (loc[0], loc[1], sz / 2)
        ob.rotation_euler = (0, 0, math.radians(rz))
        return ob
    box('b1', (0.95, 0.7, 0.24), (-0.1, 0.1, 0), 12)
    box('b2', (0.6, 0.45, 0.16), (0.42, -0.42, 0), -16)
    camera((0.5, -2.2, 1.9), (0.08, -0.08, 0.1), lens=50)
    render('box')


def s_tags():
    floor(); lights()
    for i, (x, y, rz) in enumerate(((-0.2, 0.05, 12), (0.22, -0.12, -14), (0.0, 0.42, 4))):
        card('tag%d' % i, 0.3, 0.54, 0.004, tex('tag.png', rough=0.7), radius=0.02, loc=(x, y, 0.004 + i * 0.005), rot=(0, 0, rz))
    ribbon('string', [(-0.2, 0.29, 0.012), (-0.35, 0.5, 0.01), (-0.55, 0.6, 0.008)], 0.012, material('str', srgb(120, 96, 80), rough=0.9))
    camera((0.1, -1.6, 2.2), (0, 0.05, 0), lens=50)
    render('tags')


def s_thanks():
    floor(); lights()
    card('t1', 0.9, 0.6, 0.006, tex('thanks.png', rough=0.6), loc=(-0.08, 0.12, 0.004), rot=(0, 0, 5))
    card('env', 1.0, 0.66, 0.006, material('env', srgb(180, 96, 63), rough=0.7), loc=(0.18, -0.25, 0.0), rot=(0, 0, -9))
    camera((0.1, -1.8, 2.1), (0.05, -0.05, 0), lens=55)
    render('thanks')


# --- single floating objects for the hero (no shadow catcher)
def hero(name, build, camloc, target=(0, 0, 0), lens=60):
    lights()
    build()
    camera(camloc, target, lens)
    render('hero_' + name)


SCENES = {
    'stickers': s_stickers, 'diecut': s_diecut, 'sheet': s_sheet, 'labels': s_jar, 'cards': s_cards,
    'letterhead': s_letterhead, 'idcard': s_idcard, 'booklet': s_booklet, 'badges': s_badge,
    'poster': s_poster, 'rollup': s_rollup, 'bag': s_bag, 'box': s_box, 'tags': s_tags, 'thanks': s_thanks,
    'hero_sticker': lambda: hero('sticker', lambda: disc('s', 1.0, tex('sticker_clay.png', alpha_from_image=True, rough=0.3), rot=(18, -10, 12)), (0, -2.4, 0.6)),
    'hero_card': lambda: hero('card', lambda: card('c', 1.0, 0.57, 0.008, tex('card_front.png', rough=0.4), radius=0.02, rot=(60, 8, -14)), (0, -2.4, 0.4)),
    'hero_idcard': lambda: hero('idcard', lambda: card('i', 0.55, 0.87, 0.008, tex('idcard.png', rough=0.25), radius=0.03, rot=(75, -6, 10)), (0, -2.2, 0.2)),
    'hero_badge': lambda: hero('badge', lambda: disc('b', 0.8, tex('badge.png', alpha_from_image=True, rough=0.15), rot=(65, 12, -8)), (0, -2.2, 0.3)),
    'hero_sheet': lambda: hero('sheet', lambda: card('sh', 0.7, 0.99, 0.002, tex('sheet.png', rough=0.4), rot=(70, -14, 18)), (0, -2.6, 0.3)),
}

for key, fn in SCENES.items():
    if ONLY and key not in ONLY:
        continue
    reset()
    try:
        fn()
    except Exception as e:  # keep going so one bad scene does not stop the batch
        print('FAILED', key, repr(e))
