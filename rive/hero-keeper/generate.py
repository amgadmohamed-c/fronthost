#!/usr/bin/env python3
"""Generates scene.rml for the landing hero's penalty keeper (Rive CLI / RML source of truth).

Run:  python3 rive/hero-keeper/generate.py && rive rive/hero-keeper --once && cp rive/hero-keeper/build/hero-keeper.riv public/rive/
Artboard "HeroKeeper" 720 x 320 = the goal mouth (posts at the artboard edges, goal line at y=315).
View model "HeroKeeper": lookX 0-100 (follows the aim), diveL, diveR, jump (triggers).
State machine "Penalty": Dive layer (Ready <-> DiveL / DiveR / Jump, back to Ready on exit time) + Blink.
Same rig and palette as rive/keeper (the login keeper), scaled to 0.67 inside a "Sway" node.
"""
import math
from pathlib import Path

C = {
    "skin": "FFE2AE86", "skinShade": "FFCB916A", "hair": "FF0E2A1D", "kit": "FFC77C1A", "kitLight": "FFE09A3E",
    "night": "FF0E2A1D", "glove": "FF1F7A4D", "cuff": "FFFFFFFF", "white": "FFFFFFFF", "ink": "FF111613",
    "cheek": "66E8957A", "shadow": "40000000", "boot": "FF111613",
}
VM, P_LOOK, P_L, P_R, P_JUMP = "0:40", "0:42", "0:43", "0:44", "0:45"
CONV_PUPIL, CONV_HEAD, CONV_SWAY = "0:50", "0:51", "0:52"
ID = {"sway": "0:9", "rig": "0:10", "upper": "0:11", "armL": "0:12", "armR": "0:13", "look": "0:16", "eyes": "0:17",
      "pupils": "0:18", "shadow": "0:19"}
READY, UP = 0.95, 2.85  # arm rotations (radians; arm points down at 0)


def shape(name, geom, fill=None, stroke=None, x=0, y=0, extra=""):
    paints = ""
    if stroke:
        col, w = stroke
        paints += f'<Stroke thickness="{w}" cap="round" join="round" name="S"><SolidColor colorValue="{col}" name="C"/></Stroke>'
    if fill:
        paints += f'<Fill name="F"><SolidColor colorValue="{fill}" name="C"/></Fill>'
    return f'<Shape x="{x}" y="{y}" name="{name}" {extra}>{geom}{paints}</Shape>'


def ell(w, h):
    return f'<Ellipse width="{w}" height="{h}" name="Path"/>'


def rect(w, h, r=0):
    return f'<Rectangle width="{w}" height="{h}" cornerRadiusTL="{r}" name="Path"/>'


def arm(side):
    s = -1 if side == "L" else 1
    rot = READY if side == "L" else -READY
    return f'''<Node x="{58 * s}" y="-18" rotation="{rot}" name="Arm{side}" id="{ID['arm' + side]}">
  {shape("Glove", rect(48, 50, 20), C["glove"], x=0, y=86)}
  {shape("Thumb", rect(14, 24, 7), C["glove"], x=-18 * s, y=76, extra='rotation="%s"' % (0.5 * s))}
  {shape("Cuff", rect(36, 12, 5), C["cuff"], x=0, y=62)}
  {shape("Forearm", rect(22, 34, 10), C["skin"], x=0, y=44)}
  {shape("Sleeve", rect(30, 48, 14), C["kit"], x=0, y=16)}
</Node>'''


def head():
    hair = '''<PointsPath isClosed="true" name="Path">
      <StraightVertex x="-55" y="-2" radius="6"/>
      <CubicMirroredVertex x="0" y="-58" rotation="0" distance="38"/>
      <StraightVertex x="55" y="-2" radius="6"/>
      <CubicMirroredVertex x="0" y="-30" rotation="3.14159265" distance="34"/>
    </PointsPath>'''
    mouth = '''<PointsPath isClosed="false" name="Path">
      <StraightVertex x="-10" y="2"/>
      <StraightVertex x="10" y="2"/>
    </PointsPath>'''
    return f'''<Node x="0" y="-85" name="Head">
  <Node name="HeadLook" id="{ID['look']}">
   <DataBindContext sourcePathIds="{VM}-{P_LOOK}" propertyKey="13" converterId="{CONV_HEAD}"/>
   {shape("BrowL", rect(18, 5, 2.5), C["hair"], x=-19, y=-19, extra='rotation="0.22"')}
   {shape("BrowR", rect(18, 5, 2.5), C["hair"], x=19, y=-19, extra='rotation="-0.22"')}
   <Node x="0" y="-2" name="Eyes" id="{ID['eyes']}">
    <Node name="Pupils" id="{ID['pupils']}">
     <DataBindContext sourcePathIds="{VM}-{P_LOOK}" propertyKey="13" converterId="{CONV_PUPIL}"/>
     {shape("PupilL", ell(11, 11), C["ink"], x=-18, y=1)}
     {shape("PupilR", ell(11, 11), C["ink"], x=18, y=1)}
    </Node>
    {shape("EyeL", ell(23, 24), C["white"], x=-18)}
    {shape("EyeR", ell(23, 24), C["white"], x=18)}
   </Node>
   {shape("Mouth", mouth, stroke=(C["ink"], 4), x=0, y=20)}
   {shape("Hair", hair, C["hair"])}
   {shape("Face", ell(104, 100), C["skin"])}
   {shape("EarL", ell(20, 24), C["skinShade"], x=-50, y=4)}
   {shape("EarR", ell(20, 24), C["skinShade"], x=50, y=4)}
  </Node>
</Node>'''


def keeper():
    return f'''<Node x="360" y="199" scaleX="0.67" scaleY="0.67" name="Sway" id="{ID['sway']}">
 <DataBindContext sourcePathIds="{VM}-{P_LOOK}" propertyKey="13" converterId="{CONV_SWAY}"/>
 <Node name="Rig" id="{ID['rig']}">
  <Node name="Upper" id="{ID['upper']}">
   {arm("L")}
   {arm("R")}
   {head()}
   {shape("Collar", ell(44, 16), C["night"], x=0, y=-36)}
   {shape("Number", rect(20, 34, 4), C["night"], x=0, y=26)}
   {shape("Stripe", rect(124, 14), C["kitLight"], x=0, y=-6)}
   {shape("Jersey", rect(124, 120, 40), C["kit"], x=0, y=22)}
  </Node>
  {shape("Shorts", rect(112, 40, 12), C["night"], x=0, y=92)}
  {shape("BootL", ell(46, 18), C["boot"], x=-34, y=164)}
  {shape("BootR", ell(46, 18), C["boot"], x=34, y=164)}
  {shape("SockL", rect(26, 32, 6), C["kit"], x=-30, y=146)}
  {shape("SockR", rect(26, 32, 6), C["kit"], x=30, y=146)}
  {shape("LegL", rect(24, 50, 8), C["skin"], x=-29, y=124, extra='rotation="0.12"')}
  {shape("LegR", rect(24, 50, 8), C["skin"], x=29, y=124, extra='rotation="-0.12"')}
 </Node>
 {shape("Shadow", ell(190, 22), C["shadow"], x=0, y=172, extra=f'id="{ID["shadow"]}"')}
</Node>'''


EASE_IO = '<CubicEaseInterpolator x1="0.42" y1="0" x2="0.58" y2="1"/>'
EASE_OUT = '<CubicEaseInterpolator x1="0.16" y1="1" x2="0.3" y2="1"/>'
EASE_IN = '<CubicEaseInterpolator x1="0.5" y1="0" x2="0.75" y2="0"/>'


def kf(frame, value, ease=None):
    if ease:
        return f'<KeyFrameDouble frame="{frame}" value="{value}" interpolationType="cubic">{ease}</KeyFrameDouble>'
    return f'<KeyFrameDouble frame="{frame}" value="{value}" interpolationType="linear"/>'


def keyed(obj, props):
    inner = "".join(f'<KeyedProperty propertyKey="{k}">{"".join(frames)}</KeyedProperty>' for k, frames in props.items())
    return f'<KeyedObject objectId="{ID[obj]}">{inner}</KeyedObject>'


def anim(aid, name, dur, loop, *objs):
    return f'<LinearAnimation loopValue="{loop}" duration="{dur}" name="{name}" id="{aid}">{"".join(objs)}</LinearAnimation>'


X, Y, ROT, SX, SY = 13, 14, 15, 16, 17


def dive(aid, name, s):
    """s = -1 left, +1 right: push off, fly flat with both gloves over the head, land, get back up."""
    return anim(aid, name, 100, "oneShot",
                keyed("rig", {
                    X: [kf(0, 0, EASE_OUT), kf(18, 250 * s), kf(62, 250 * s, EASE_IO), kf(96, 0)],
                    Y: [kf(0, 0, EASE_OUT), kf(12, -52, EASE_IN), kf(32, 46), kf(62, 46, EASE_IO), kf(96, 0)],
                    ROT: [kf(0, 0, EASE_OUT), kf(16, 1.32 * s), kf(62, 1.32 * s, EASE_IO), kf(96, 0)]}),
                keyed("armL", {ROT: [kf(0, READY, EASE_OUT), kf(10, UP), kf(62, UP, EASE_IO), kf(96, READY)]}),
                keyed("armR", {ROT: [kf(0, -READY, EASE_OUT), kf(10, -UP), kf(62, -UP, EASE_IO), kf(96, -READY)]}),
                keyed("shadow", {X: [kf(0, 0, EASE_OUT), kf(18, 250 * s), kf(62, 250 * s, EASE_IO), kf(96, 0)],
                                 SX: [kf(0, 1, EASE_OUT), kf(30, 1.7), kf(62, 1.7, EASE_IO), kf(96, 1)]}))


ANIMS = [
    anim("0:80", "Ready", 72, "loop",
         keyed("rig", {X: [kf(0, 0)], ROT: [kf(0, 0)], Y: [kf(0, 0, EASE_IO), kf(36, 6, EASE_IO), kf(72, 0)]}),
         keyed("armL", {ROT: [kf(0, READY, EASE_IO), kf(36, READY + 0.08, EASE_IO), kf(72, READY)]}),
         keyed("armR", {ROT: [kf(0, -READY, EASE_IO), kf(36, -READY - 0.08, EASE_IO), kf(72, -READY)]}),
         keyed("shadow", {X: [kf(0, 0)], SX: [kf(0, 1)]})),
    dive("0:81", "DiveL", -1),
    dive("0:82", "DiveR", 1),
    anim("0:83", "Jump", 84, "oneShot",
         keyed("rig", {Y: [kf(0, 0, EASE_OUT), kf(16, -78, EASE_IN), kf(36, 0), kf(84, 0)]}),
         keyed("armL", {ROT: [kf(0, READY, EASE_OUT), kf(8, UP - 0.12), kf(44, UP - 0.12, EASE_IO), kf(76, READY)]}),
         keyed("armR", {ROT: [kf(0, -READY, EASE_OUT), kf(8, -UP + 0.12), kf(44, -UP + 0.12, EASE_IO), kf(76, -READY)]}),
         keyed("shadow", {SX: [kf(0, 1, EASE_OUT), kf(16, 0.7, EASE_IN), kf(36, 1)]})),
    anim("0:84", "Blink", 200, "loop", keyed("eyes", {SY: [kf(0, 1), kf(180, 1), kf(185, 0.1), kf(191, 1)]})),
]


def trig_cond(prop):
    return f'''<TransitionViewModelCondition><TransitionPropertyViewModelComparator><BindablePropertyTrigger>
<DataBindContext sourcePathIds="{VM}-{prop}" propertyKey="686"/></BindablePropertyTrigger></TransitionPropertyViewModelComparator>
<TransitionValueTriggerComparator/></TransitionViewModelCondition>'''


def tr(to, conds="", dur=0, extra=""):
    e = f' interpolationType="cubic"' if dur else ""
    inner = (EASE_OUT if dur else "") + conds
    return f'<StateTransition stateToId="{to}" duration="{dur}"{e} {extra}>{inner}</StateTransition>'


EXIT_DONE = 'enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"'


def state(sid, aid, x, y, *transitions, extra=""):
    return f'<AnimationState x="{x}" y="{y}" animationId="{aid}" id="{sid}" {extra}>{"".join(transitions)}</AnimationState>'


def layer(lid, name, entry_to, states):
    return f'''<StateMachineLayer name="{name}" id="{lid}"><AnyState x="0" y="-140"/><ExitState x="520" y="-140"/>
<EntryState x="0" y="0"><StateTransition stateToId="{entry_to}"/></EntryState>{"".join(states)}</StateMachineLayer>'''


SM = f'''<StateMachine name="Penalty" id="0:7">
{layer("0:60", "Dive", "0:61", [
    state("0:61", "0:80", 160, 0, tr("0:62", trig_cond(P_L), 60), tr("0:63", trig_cond(P_R), 60), tr("0:64", trig_cond(P_JUMP), 60)),
    state("0:62", "0:81", 360, -80, tr("0:61", "", 240, EXIT_DONE), extra='reset="true"'),
    state("0:63", "0:82", 360, 0, tr("0:61", "", 240, EXIT_DONE), extra='reset="true"'),
    state("0:64", "0:83", 360, 80, tr("0:61", "", 240, EXIT_DONE), extra='reset="true"'),
])}
{layer("0:70", "Blink", "0:71", [state("0:71", "0:84", 160, 200)])}
</StateMachine>'''

VIEWMODEL = f'''<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="-5" maxOutput="5" clampLower="true" clampUpper="true" name="LookToPupil" id="{CONV_PUPIL}"/>
<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="-7" maxOutput="7" clampLower="true" clampUpper="true" name="LookToHead" id="{CONV_HEAD}"/>
<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="320" maxOutput="400" clampLower="true" clampUpper="true" name="LookToSway" id="{CONV_SWAY}"/>
<ViewModel defaultInstanceId="0:41" name="HeroKeeper" id="{VM}">
  <ViewModelPropertyNumber name="lookX" id="{P_LOOK}"/>
  <ViewModelPropertyTrigger name="diveL" id="{P_L}"/>
  <ViewModelPropertyTrigger name="diveR" id="{P_R}"/>
  <ViewModelPropertyTrigger name="jump" id="{P_JUMP}"/>
  <ViewModelInstance exports="true" name="Default" id="0:41">
    <ViewModelInstanceNumber propertyValue="50" viewModelPropertyId="{P_LOOK}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="{P_L}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="{P_R}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="{P_JUMP}"/>
  </ViewModelInstance>
</ViewModel>'''

rml = f'''<Rive version="1" kind="fragment">
<Artboard defaultStateMachineId="0:7" viewModelId="{VM}" viewModelInstanceId="0:41" width="720" height="320" styleId="0:5" name="HeroKeeper" id="0:2">
<LayoutComponentStyle name="Artboard Style" id="0:5"/>
{keeper()}
{SM}
{"".join(ANIMS)}
</Artboard>
{VIEWMODEL}
</Rive>
'''
Path(__file__).with_name("scene.rml").write_text(rml)
print("wrote scene.rml", len(rml), "bytes")
