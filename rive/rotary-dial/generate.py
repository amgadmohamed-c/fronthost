#!/usr/bin/env python3
"""Generates scene.rml for the league rotary dial (Rive CLI / RML source of truth, no scripting).

Run:  python3 rive/rotary-dial/generate.py && rive rive/rotary-dial --once && cp rive/rotary-dial/build/rotary-dial.riv public/rive/

Two artboards share one view model, so React picks the orientation:
  DialSide   - selection slot points east (desktop half-wheel on the left edge)
  DialBottom - selection slot points north (mobile thumb dome at the bottom)
View model "Dial" (React owns all physics and writes these every frame):
  angle      number, continuous item index (0 = first item at the slot)
  e0..e9     number 0-1, per-item emphasis (scale / fade / primary tint), computed in React
  dragging   boolean, selection window tightens while the finger is down
  click      trigger, detent "click" (fired when the dial crosses an item)
Item order MUST match DIAL_ITEMS in src/features/app-shell/domain/dial.ts. Geometry mirrors DIAL there.
"""
import math
from pathlib import Path

C = {
    "white": "FFFFFFFF", "paper": "FFF6F7F4", "line": "FFE4E7E1", "lineStrong": "FFCDD3CB", "fg": "FF111613",
    "muted": "FF5E6A62", "subtle": "FF8A948C", "primary": "FF1F7A4D", "soft": "FFE8F3EC", "pitch": "FFEAF4EC",
    "pitchLine": "FFCFE3D4",
}
SIZE = 600
CX = CY = SIZE / 2
N = 10  # overview, team, market, leaderboard, gameweeks, matches, players, meetups, cards, admin
VM = "0:40"
P_ANGLE, P_DRAG, P_CLICK = "0:41", "0:42", "0:43"
P_E = [f"0:{50 + i}" for i in range(N)]
CONV_SCALE, CONV_PRIM = "0:70", "0:71"

ORIENT = {
    # slot = direction of the selection window (radians); step = degrees between items
    "Side": {"slot": 0.0, "step": 22, "ring": 150, "disc": 296, "hub": 96},
    "Bottom": {"slot": -math.pi / 2, "step": 18, "ring": 240, "disc": 296, "hub": 170},
}

_ids = iter(range(1000, 9999))


def nid():
    return f"0:{next(_ids)}"


# ---------- primitives ----------
def stroke(col, w):
    return f'<Stroke thickness="{w}" cap="round" join="round" name="S"><SolidColor colorValue="{col}" name="C"/></Stroke>'


def fill(col):
    return f'<Fill name="F"><SolidColor colorValue="{col}" name="C"/></Fill>'


def ell(w, h, x=0, y=0):
    return f'<Ellipse x="{x:.2f}" y="{y:.2f}" width="{w}" height="{h}" name="P"/>'


def rect(w, h, r=0, x=0, y=0, rot=0):
    return f'<Rectangle x="{x:.2f}" y="{y:.2f}" rotation="{rot}" width="{w}" height="{h}" cornerRadiusTL="{r}" name="P"/>'


def poly(pts, closed=True, radius=0):
    vs = "".join(f'<StraightVertex x="{x:.2f}" y="{y:.2f}" radius="{radius}"/>' for x, y in pts)
    return f'<PointsPath isClosed="{str(closed).lower()}" name="P">{vs}</PointsPath>'


def shape(name, paths, paint, x=0, y=0, extra=""):
    return f'<Shape x="{x:.2f}" y="{y:.2f}" name="{name}" {extra}>{"".join(paths)}{paint}</Shape>'


# ---------- glyphs (24 x 24, centred) ----------
def glyph(i):
    if i == 0:  # overview: 2x2 tiles
        return [rect(8, 8, 2, x, y) for x in (-5, 5) for y in (-5, 5)]
    if i == 1:  # my team: shirt
        return [poly([(-4, -10), (0, -7), (4, -10), (11, -6), (8.5, -0.5), (6, -2), (6, 10), (-6, 10), (-6, -2), (-8.5, -0.5), (-11, -6)], radius=1.2)]
    if i == 2:  # market: price tag
        return [poly([(-10, -10), (1, -10), (10, -1), (-1, 10), (-10, 1)], radius=1.6), ell(3.6, 3.6, -5, -5)]
    if i == 3:  # leaderboard: podium
        return [rect(6, 10, 1.4, -7, 5), rect(6, 18, 1.4, 0, 1), rect(6, 7, 1.4, 7, 6.5)]
    if i == 4:  # gameweeks: calendar
        return [rect(20, 18, 3, 0, 1), poly([(-10, -3), (10, -3)], False), poly([(-5, -11), (-5, -6)], False), poly([(5, -11), (5, -6)], False), rect(3, 3, 0.8, -4, 4)]
    if i == 5:  # matches: football
        pent = [(4.2 * math.cos(math.radians(-90 + k * 72)), 4.2 * math.sin(math.radians(-90 + k * 72))) for k in range(5)]
        spokes = [poly([(x, y), (x * 2.3, y * 2.3)], False) for x, y in pent]
        return [ell(21, 21), poly(pent, radius=0.4), *spokes]
    if i == 6:  # players: person
        return [ell(9, 9, 0, -5), poly([(-9, 10), (-7.5, 4.5), (-3.5, 1.5), (3.5, 1.5), (7.5, 4.5), (9, 10)], False, radius=3)]
    if i == 7:  # meetups: map pin
        return [poly([(0, 11), (-7.5, 1), (-8, -4), (-4.5, -9.5), (0, -11), (4.5, -9.5), (8, -4), (7.5, 1)], radius=3.5), ell(5, 5, 0, -3)]
    if i == 8:  # cards: two cards
        return [rect(12, 16, 2, -3, 0, -0.22), rect(12, 16, 2, 3.5, 1, 0.22)]
    # admin: shield + check
    return [poly([(0, -11), (9, -7.5), (9, 0), (0, 11), (-9, 0), (-9, -7.5)], radius=2.5), poly([(-4, 0), (-1, 3), (4.5, -3)], False)]


# ---------- converters ----------
CONVERTERS = [
    f'<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0.62" maxOutput="1.3" clampLower="true" clampUpper="true" name="EmphToScale" id="{CONV_SCALE}"/>',
    f'<DataConverterRangeMapper minInput="0.8" maxInput="1" minOutput="0" maxOutput="1" clampLower="true" clampUpper="true" name="EmphToPrimary" id="{CONV_PRIM}"/>',
]


def bind(prop, key, conv=None):
    c = f' converterId="{conv}"' if conv else ""
    return f'<DataBindContext sourcePathIds="{VM}-{prop}" propertyKey="{key}"{c}/>'


ROT, SX, SY, OP = 15, 16, 17, 18


def artboard(name, o, ab_id, sm_id, anims_ids):
    step = math.radians(o["step"])
    ring, disc, hub, slot = o["ring"], o["disc"], o["hub"], o["slot"]

    wheel_conv = nid()
    CONVERTERS.append(f'<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="0" maxOutput="{-step:.6f}" name="{name}AngleToRot" id="{wheel_conv}"/>')

    # items: Arm_i (fixed polar angle) > Item_i at (ring, 0), counter-rotated so glyphs stay upright
    items = []
    for i in range(N):
        base = slot + i * step
        conv = nid()
        # item rotation = angle*step - base  (cancels wheel rotation and the arm angle)
        CONVERTERS.append(
            f'<DataConverterRangeMapper minInput="0" maxInput="1" minOutput="{-base:.6f}" maxOutput="{step - base:.6f}" name="{name}Upright{i}" id="{conv}"/>'
        )
        g = glyph(i)
        items.append(f'''<Node rotation="{base:.6f}" name="Arm{i}">
 <Node x="{ring}" y="0" name="Item{i}">
  {bind(P_ANGLE, ROT, conv)}{bind(P_E[i], SX, CONV_SCALE)}{bind(P_E[i], SY, CONV_SCALE)}{bind(P_E[i], OP)}
  <Node name="Primary{i}">{bind(P_E[i], OP, CONV_PRIM)}{shape("GlyphP", g, stroke(C["primary"], 2.4))}</Node>
  {shape("GlyphInk", g, stroke(C["muted"], 2.2))}
 </Node>
</Node>''')

    # rim ticks over the items' arc (+ margin), majors on items: they rotate with the wheel
    ticks = []
    for k in range(-6, 2 * (N - 1) + 7):
        a = slot + k * step / 2
        major = k % 2 == 0 and 0 <= k // 2 < N
        ln = 16 if major else 9
        r0 = disc - 8
        x0, y0 = (r0 - ln) * math.cos(a), (r0 - ln) * math.sin(a)
        x1, y1 = r0 * math.cos(a), r0 * math.sin(a)
        ticks.append(poly([(x0, y0), (x1, y1)], False))
    tick_major = [p for p in ticks]  # same stroke; majors are just longer

    # hub = pitch centre circle (rotates, so the drag reads as turning the pitch)
    halfway = poly([(-hub, 0), (hub, 0)], False)
    hub_shape = shape("Hub", [ell(hub * 2, hub * 2)], fill(C["pitch"]))
    hub_lines = shape("HubLines", [ell(hub * 1.25, hub * 1.25), halfway], stroke(C["pitchLine"], 2))
    spot = shape("Spot", [ell(8, 8)], fill(C["pitchLine"]))

    sx, sy = ring * math.cos(slot), ring * math.sin(slot)
    nx, ny = (disc - 2) * math.cos(slot), (disc - 2) * math.sin(slot)
    # notch: triangle on the rim pointing at the slot
    tri = poly([(0, -9), (0, 9), (-13, 0)], radius=2)

    wid, nid_, flash = nid(), nid(), nid()
    return wid, nid_, flash, f'''<Artboard defaultStateMachineId="{sm_id}" viewModelId="{VM}" viewModelInstanceId="0:49" width="{SIZE}" height="{SIZE}" styleId="{ab_id}5" name="Dial{name}" id="{ab_id}">
<LayoutComponentStyle name="Artboard Style" id="{ab_id}5"/>
<Node x="{CX}" y="{CY}" name="Centre">
 <Node x="{nx:.2f}" y="{ny:.2f}" rotation="{slot:.6f}" name="Notch" id="{nid_}">{shape("Tri", [tri], fill(C["primary"]))}</Node>
 <Node name="Wheel">
  {bind(P_ANGLE, ROT, wheel_conv)}
  {"".join(items)}
  {shape("Ticks", tick_major, stroke(C["lineStrong"], 2))}
  {spot}{hub_lines}{hub_shape}
 </Node>
 <Node x="{sx:.2f}" y="{sy:.2f}" name="Window" id="{wid}">
  <Node name="Flash" opacity="0" id="{flash}">{shape("Ring", [rect(64, 64, 20)], stroke(C["primary"], 2))}</Node>
  {shape("Pane", [rect(58, 58, 18)], fill(C["soft"]))}
 </Node>
 {shape("RimInner", [ell((disc - 30) * 2, (disc - 30) * 2)], stroke(C["line"], 1.5))}
 {shape("Disc", [ell(disc * 2, disc * 2)], fill(C["white"]) + stroke(C["line"], 2))}
</Node>
{sm(sm_id, anims_ids)}
{anims(anims_ids, wid, nid_, flash)}
</Artboard>'''


# ---------- animations + state machine ----------
EASE_OUT = '<CubicEaseInterpolator x1="0.16" y1="1" x2="0.3" y2="1"/>'
EASE_IO = '<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>'


def kf(frame, value, ease=None):
    if ease:
        return f'<KeyFrameDouble frame="{frame}" value="{value}" interpolationType="cubic">{ease}</KeyFrameDouble>'
    return f'<KeyFrameDouble frame="{frame}" value="{value}" interpolationType="linear"/>'


def keyed(oid, props):
    inner = "".join(f'<KeyedProperty propertyKey="{k}">{"".join(f)}</KeyedProperty>' for k, f in props.items())
    return f'<KeyedObject objectId="{oid}">{inner}</KeyedObject>'


def anim(aid, name, dur, loop, *objs):
    return f'<LinearAnimation loopValue="{loop}" duration="{dur}" name="{name}" id="{aid}">{"".join(objs)}</LinearAnimation>'


def anims(a, wid, notch, flash):
    rest, drag, still, click = a
    return "".join([
        anim(rest, "WindowRest", 1, "oneShot", keyed(wid, {SX: [kf(0, 1)], SY: [kf(0, 1)]})),
        anim(drag, "WindowDrag", 1, "oneShot", keyed(wid, {SX: [kf(0, 0.88)], SY: [kf(0, 0.88)]})),
        anim(still, "Still", 1, "oneShot", keyed(notch, {SX: [kf(0, 1)], SY: [kf(0, 1)]}), keyed(flash, {OP: [kf(0, 0)]})),
        anim(click, "Click", 14, "oneShot",
             keyed(notch, {SX: [kf(0, 1.45, EASE_OUT), kf(14, 1)], SY: [kf(0, 0.7, EASE_OUT), kf(14, 1)]}),
             keyed(flash, {OP: [kf(0, 0.55, EASE_OUT), kf(14, 0)], SX: [kf(0, 0.92, EASE_OUT), kf(14, 1.14)], SY: [kf(0, 0.92, EASE_OUT), kf(14, 1.14)]})),
    ])


def bool_cond(prop, value):
    return f'''<TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean>
<DataBindContext sourcePathIds="{VM}-{prop}" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator>
<TransitionValueBooleanComparator value="{str(value).lower()}"/></TransitionViewModelCondition>'''


def trig_cond(prop):
    return f'''<TransitionViewModelCondition><TransitionPropertyViewModelComparator><BindablePropertyTrigger>
<DataBindContext sourcePathIds="{VM}-{prop}" propertyKey="686"/></BindablePropertyTrigger></TransitionPropertyViewModelComparator>
<TransitionValueTriggerComparator/></TransitionViewModelCondition>'''


def tr(to, conds="", dur=200, extra=""):
    e = f' interpolationType="cubic"' if dur else ""
    return f'<StateTransition stateToId="{to}" duration="{dur}"{e} {extra}>{EASE_OUT if dur else ""}{conds}</StateTransition>'


def layer(name, entry, states):
    lid = nid()
    return f'''<StateMachineLayer name="{name}" id="{lid}"><AnyState x="0" y="-140"/><ExitState x="520" y="-140"/>
<EntryState x="0" y="0"><StateTransition stateToId="{entry}"/></EntryState>{"".join(states)}</StateMachineLayer>'''


def st(sid, aid, x, y, *trs, extra=""):
    return f'<AnimationState x="{x}" y="{y}" animationId="{aid}" id="{sid}" {extra}>{"".join(trs)}</AnimationState>'


def sm(sm_id, a):
    rest, drag, still, click = a
    s_rest, s_drag, s_still, s_click = nid(), nid(), nid(), nid()
    return f'''<StateMachine name="Dial" id="{sm_id}">
{layer("Drag", s_rest, [
    st(s_rest, rest, 160, 0, tr(s_drag, bool_cond(P_DRAG, True), 160)),
    st(s_drag, drag, 360, 0, tr(s_rest, bool_cond(P_DRAG, False), 260)),
])}
{layer("Click", s_still, [
    st(s_still, still, 160, 160, tr(s_click, trig_cond(P_CLICK), 0)),
    st(s_click, click, 360, 160, tr(s_click, trig_cond(P_CLICK), 0), tr(s_still, "", 0, 'enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"'), extra='reset="true"'),
])}
</StateMachine>'''


boards = []
for idx, (name, o) in enumerate(ORIENT.items()):
    ab = f"0:{200 + idx * 100}"
    sm_id = f"0:{210 + idx * 100}"
    a_ids = [f"0:{220 + idx * 100 + k}" for k in range(4)]
    boards.append(artboard(name, o, ab, sm_id, a_ids)[3])

props = "".join(f'<ViewModelPropertyNumber name="e{i}" id="{p}"/>' for i, p in enumerate(P_E))
vals = "".join(f'<ViewModelInstanceNumber propertyValue="{1 if i == 0 else max(0, 1 - i / 3):.2f}" viewModelPropertyId="{p}"/>' for i, p in enumerate(P_E))
VIEWMODEL = f'''<ViewModel defaultInstanceId="0:49" name="Dial" id="{VM}">
  <ViewModelPropertyNumber name="angle" id="{P_ANGLE}"/>
  <ViewModelPropertyBoolean name="dragging" id="{P_DRAG}"/>
  <ViewModelPropertyTrigger name="click" id="{P_CLICK}"/>
  {props}
  <ViewModelInstance exports="true" name="Default" id="0:49">
    <ViewModelInstanceNumber propertyValue="0" viewModelPropertyId="{P_ANGLE}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="{P_DRAG}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="{P_CLICK}"/>
    {vals}
  </ViewModelInstance>
</ViewModel>'''

rml = f'''<Rive version="1" kind="fragment">
{"".join(boards)}
{"".join(CONVERTERS)}
{VIEWMODEL}
</Rive>
'''
Path(__file__).with_name("scene.rml").write_text(rml)
print("wrote scene.rml", len(rml), "bytes")
