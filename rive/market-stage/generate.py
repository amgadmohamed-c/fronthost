#!/usr/bin/env python3
"""Generates scene.rml for the market "walk-out" stage (Rive CLI / RML source of truth, no scripting).

Run:  python3 rive/market-stage/generate.py && rive rive/market-stage --once && cp rive/market-stage/build/market-stage.riv public/rive/

A night pitch platform in perspective that the featured PlayerCard (HTML) stands on.
View model "Stage":
  position  string   ghost word behind the card ("MIDFIELDER")
  rating    number   0-10, fills the rating ring around the platform
  next/prev trigger  roster swap: tick ring whips round, platform pulses, ghost word slides in
  sign      trigger  selection burst: shockwave, rays and confetti
State machine "Stage": Idle (slow tick drift) / Swap / Burst layers.
"""
import math
import random
from pathlib import Path

# Night stage palette (mirrors tokens.css): the market is a night surface.
# turf = night (a dark plate on the night-raised arena disc), lines/ghost = night-line, gauge/rays = night-accent.
C = {
    "white": "FFF3EFE4", "line": "FF2C5A43", "lineStrong": "FFF3EFE4", "fg": "FF1F7A4D", "muted": "FFA9BDB0",
    "primary": "FF9FE0B8", "soft": "FF163B2A", "pitch": "FF0E2A1D", "pitchLine": "FF2C5A43", "shadow": "66000000",
}
W, H = 640, 400
PX, PY = 320, 318  # platform centre
TILT = 0.24
VM = "0:40"
P_POS, P_RATING, P_NEXT, P_PREV, P_SIGN = "0:41", "0:42", "0:43", "0:44", "0:45"
CONV_RATING = "0:60"
ID = {"ghost": "0:20", "spin": "0:21", "ticks": "0:22", "platform": "0:23", "wave": "0:24", "rays": "0:25"}
random.seed(7)


def stroke(col, w, extra=""):
    return f'<Stroke thickness="{w}" cap="round" join="round" name="S">{extra}<SolidColor colorValue="{col}" name="C"/></Stroke>'


def fill(col):
    return f'<Fill name="F"><SolidColor colorValue="{col}" name="C"/></Fill>'


def ell(w, h, x=0, y=0):
    return f'<Ellipse x="{x:.2f}" y="{y:.2f}" width="{w}" height="{h}" name="P"/>'


def rect(w, h, r=0, x=0, y=0, rot=0):
    return f'<Rectangle x="{x:.2f}" y="{y:.2f}" rotation="{rot:.4f}" width="{w}" height="{h}" cornerRadiusTL="{r}" name="P"/>'


def line(x0, y0, x1, y1):
    return f'<PointsPath isClosed="false" name="P"><StraightVertex x="{x0}" y="{y0}"/><StraightVertex x="{x1}" y="{y1}"/></PointsPath>'


def shape(name, paths, paint, x=0, y=0, extra=""):
    return f'<Shape x="{x:.2f}" y="{y:.2f}" name="{name}" {extra}>{"".join(paths)}{paint}</Shape>'


def bind(prop, key, conv=None):
    c = f' converterId="{conv}"' if conv else ""
    return f'<DataBindContext sourcePathIds="{VM}-{prop}" propertyKey="{key}"{c}/>'


X, Y, ROT, SX, SY, OP = 13, 14, 15, 16, 17, 18

# ---------- confetti ----------
BITS = []
for k in range(16):
    a = math.radians(-160 + k * (140 / 15) + random.uniform(-6, 6))
    dist = random.uniform(150, 250)
    BITS.append({
        "id": f"0:{120 + k}",
        "tx": math.cos(a) * dist, "ty": math.sin(a) * dist * 0.8,
        "fall": random.uniform(60, 120), "spin": random.uniform(-6, 6),
        "col": [C["primary"], C["fg"], C["lineStrong"], C["primary"]][k % 4],
        "w": random.choice([6, 8, 10]), "h": random.choice([4, 5]),
    })


def scene():
    ticks = [rect(14, 5, 2.5, 200 * math.cos(math.radians(d)), 200 * math.sin(math.radians(d)), math.radians(d) + math.pi / 2) for d in range(0, 360, 10)]
    rays = [rect(5, 30, 2.5, 140 * math.cos(math.radians(d)), 140 * math.sin(math.radians(d)), math.radians(d) + math.pi / 2) for d in range(0, 360, 30)]
    bits = "".join(
        f'<Node opacity="0" name="Bit{i}" id="{b["id"]}">{shape("B", [rect(b["w"], b["h"], 1.2)], fill(b["col"]))}</Node>' for i, b in enumerate(BITS)
    )
    return f'''
<Node x="{PX}" y="200" name="Burst">
 {bits}
 <Node opacity="0" name="Rays" id="{ID['rays']}">{shape("R", rays, fill(C["primary"]))}</Node>
</Node>
<Node x="{PX}" y="{PY}" name="Platform" id="{ID['platform']}">
 {shape("Contact", [ell(170, 30, 0, -2)], fill(C["shadow"]))}
 <Node scaleY="{TILT}" name="Tilt">
  <Node opacity="0" name="Wave" id="{ID['wave']}">{shape("W", [ell(400, 400)], stroke(C["primary"], 4))}</Node>
  <Node rotation="2.35619" name="Gauge">
   {shape("Fill", [ell(470, 470)], stroke(C["primary"], 9, f'<TrimPath start="0" end="0.75" offset="0" modeValue="sequential" name="Trim">{bind(P_RATING, 115, CONV_RATING)}</TrimPath>'))}
   {shape("Track", [ell(470, 470)], stroke(C["line"], 9))}
  </Node>
  <Node name="Spin" id="{ID['spin']}"><Node name="Ticks" id="{ID['ticks']}">{shape("T", ticks, fill(C["pitchLine"]))}</Node></Node>
  {shape("Spot", [ell(10, 10)], fill(C["pitchLine"]))}
  {shape("Lines", [ell(150, 150), line(-176, 0, 176, 0)], stroke(C["pitchLine"], 3))}
  {shape("Turf", [ell(360, 360)], fill(C["pitch"]) + stroke(C["pitchLine"], 3))}
 </Node>
</Node>
<Text x="{W / 2}" y="112" width="440" height="110" sizingValue="fixed" alignValue="center" verticalAlignValue="middle" overflowValue="fitFontSize" wrapValue="noWrap" originX="0.5" originY="0.5" name="Ghost" id="{ID['ghost']}">
 <TextStylePaint fontSize="118" letterSpacing="-3" fontAssetId="0:90" name="Ghost" id="0:91">{fill(C["line"])}</TextStylePaint>
 <TextValueRun styleId="0:91" text="MIDFIELDER" name="Word">{bind(P_POS, 268)}</TextValueRun>
</Text>'''


EASE_OUT = '<CubicEaseInterpolator x1="0.16" y1="1" x2="0.3" y2="1"/>'
EASE_IN = '<CubicEaseInterpolator x1="0.55" y1="0" x2="1" y2="0.45"/>'


def kf(frame, value, ease=None):
    if ease:
        return f'<KeyFrameDouble frame="{frame}" value="{value:.4f}" interpolationType="cubic">{ease}</KeyFrameDouble>'
    return f'<KeyFrameDouble frame="{frame}" value="{value:.4f}" interpolationType="linear"/>'


def keyed(oid, props):
    inner = "".join(f'<KeyedProperty propertyKey="{k}">{"".join(f)}</KeyedProperty>' for k, f in props.items())
    return f'<KeyedObject objectId="{oid}">{inner}</KeyedObject>'


def anim(aid, name, dur, loop, *objs):
    return f'<LinearAnimation loopValue="{loop}" duration="{dur}" name="{name}" id="{aid}">{"".join(objs)}</LinearAnimation>'


def swap(aid, name, d):
    return anim(aid, name, 36, "oneShot",
                keyed(ID["spin"], {ROT: [kf(0, 0, EASE_OUT), kf(36, d * math.radians(60))]}),
                keyed(ID["platform"], {SX: [kf(0, 0.94, EASE_OUT), kf(30, 1)], SY: [kf(0, 0.94, EASE_OUT), kf(30, 1)]}),
                keyed(ID["ghost"], {X: [kf(0, W / 2 + d * 70, EASE_OUT), kf(30, W / 2)], OP: [kf(0, 0, EASE_OUT), kf(24, 1)]}))


def burst_bits():
    out = []
    for b in BITS:
        out.append(keyed(b["id"], {
            X: [kf(0, 0, EASE_OUT), kf(30, b["tx"])],
            Y: [kf(0, 0, EASE_OUT), kf(30, b["ty"], EASE_IN), kf(70, b["ty"] + b["fall"])],
            ROT: [kf(0, 0), kf(70, b["spin"])],
            OP: [kf(0, 1), kf(48, 1), kf(70, 0)],
        }))
    return out


ANIMS = [
    anim("0:80", "Drift", 1440, "loop", keyed(ID["ticks"], {ROT: [kf(0, 0), kf(1440, math.pi * 2)]})),
    anim("0:81", "SwapRest", 1, "oneShot", keyed(ID["spin"], {ROT: [kf(0, 0)]}), keyed(ID["ghost"], {X: [kf(0, W / 2)], OP: [kf(0, 1)]})),
    swap("0:82", "SwapNext", 1),
    swap("0:83", "SwapPrev", -1),
    anim("0:84", "BurstRest", 1, "oneShot", keyed(ID["wave"], {OP: [kf(0, 0)]}), keyed(ID["rays"], {OP: [kf(0, 0)]}),
         *[keyed(b["id"], {OP: [kf(0, 0)]}) for b in BITS]),
    anim("0:85", "Burst", 72, "oneShot",
         keyed(ID["wave"], {OP: [kf(0, 1), kf(40, 0)], SX: [kf(0, 0.45, EASE_OUT), kf(40, 1.5)], SY: [kf(0, 0.45, EASE_OUT), kf(40, 1.5)]}),
         keyed(ID["rays"], {OP: [kf(0, 1), kf(22, 0)], SX: [kf(0, 0.55, EASE_OUT), kf(22, 1.35)], SY: [kf(0, 0.55, EASE_OUT), kf(22, 1.35)]}),
         keyed(ID["platform"], {Y: [kf(0, PY + 6, EASE_OUT), kf(24, PY)]}),
         *burst_bits()),
]


def trig(prop):
    return f'''<TransitionViewModelCondition><TransitionPropertyViewModelComparator><BindablePropertyTrigger>
<DataBindContext sourcePathIds="{VM}-{prop}" propertyKey="686"/></BindablePropertyTrigger></TransitionPropertyViewModelComparator>
<TransitionValueTriggerComparator/></TransitionViewModelCondition>'''


DONE = 'enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"'


def tr(to, cond="", extra=""):
    return f'<StateTransition stateToId="{to}" duration="0" {extra}>{cond}</StateTransition>'


def layer(lid, name, entry, states):
    return f'''<StateMachineLayer name="{name}" id="{lid}"><AnyState x="0" y="-140"/><ExitState x="520" y="-140"/>
<EntryState x="0" y="0"><StateTransition stateToId="{entry}"/></EntryState>{"".join(states)}</StateMachineLayer>'''


def st(sid, aid, x, y, *trs, extra=""):
    return f'<AnimationState x="{x}" y="{y}" animationId="{aid}" id="{sid}" {extra}>{"".join(trs)}</AnimationState>'


swap_out = lambda: tr("0:64", trig(P_NEXT)) + tr("0:65", trig(P_PREV))
SM = f'''<StateMachine name="Stage" id="0:7">
{layer("0:61", "Idle", "0:62", [st("0:62", "0:80", 160, 0)])}
{layer("0:66", "Swap", "0:63", [
    st("0:63", "0:81", 160, 120, swap_out()),
    st("0:64", "0:82", 360, 80, swap_out(), tr("0:63", "", DONE), extra='reset="true"'),
    st("0:65", "0:83", 360, 160, swap_out(), tr("0:63", "", DONE), extra='reset="true"'),
])}
{layer("0:67", "Burst", "0:68", [
    st("0:68", "0:84", 160, 260, tr("0:69", trig(P_SIGN))),
    st("0:69", "0:85", 360, 260, tr("0:69", trig(P_SIGN)), tr("0:68", "", DONE), extra='reset="true"'),
])}
</StateMachine>'''

VIEWMODEL = f'''<DataConverterRangeMapper minInput="0" maxInput="10" minOutput="0" maxOutput="1" clampLower="true" clampUpper="true" name="RatingToTrim" id="{CONV_RATING}"/>
<ViewModel defaultInstanceId="0:49" name="Stage" id="{VM}">
  <ViewModelPropertyString name="position" id="{P_POS}"/>
  <ViewModelPropertyNumber name="rating" id="{P_RATING}"/>
  <ViewModelPropertyTrigger name="next" id="{P_NEXT}"/>
  <ViewModelPropertyTrigger name="prev" id="{P_PREV}"/>
  <ViewModelPropertyTrigger name="sign" id="{P_SIGN}"/>
  <ViewModelInstance exports="true" name="Default" id="0:49">
    <ViewModelInstanceString propertyValue="MIDFIELDER" viewModelPropertyId="{P_POS}"/>
    <ViewModelInstanceNumber propertyValue="7.5" viewModelPropertyId="{P_RATING}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="{P_NEXT}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="{P_PREV}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="{P_SIGN}"/>
  </ViewModelInstance>
</ViewModel>'''

rml = f'''<Rive version="1" kind="fragment">
<Artboard defaultStateMachineId="0:7" viewModelId="{VM}" viewModelInstanceId="0:49" width="{W}" height="{H}" styleId="0:5" name="Stage" id="0:2">
<LayoutComponentStyle name="Artboard Style" id="0:5"/>
{scene()}
{SM}
{"".join(ANIMS)}
</Artboard>
<FontAsset file="fonts/SpaceGrotesk-Bold.ttf" name="SpaceGrotesk" id="0:90"/>
{VIEWMODEL}
</Rive>
'''
Path(__file__).with_name("scene.rml").write_text(rml)
print("wrote scene.rml", len(rml), "bytes")
