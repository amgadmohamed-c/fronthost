#!/usr/bin/env python3
"""Generates scene.rml for the Hoomies login goalkeeper (Rive CLI / RML source of truth).

Run:  python3 rive/keeper/generate.py && rive rive/keeper --once
View model "Keeper": lookX 0-100, isTyping, isHiding, isPeeking (bools), success, fail (triggers).
State machine "Login" layers (later layers override earlier on shared properties):
  Body (idle breath <-> lean-in), Arms (down / hide / peek), Reactions (rest / celebrate / shake), Blink.
"""
import math
from pathlib import Path

C = {
    "skin": "FFE2AE86", "skinShade": "FFCB916A", "hair": "FF0E2A1D", "kit": "FFC77C1A", "kitLight": "FFE09A3E",
    "night": "FF0E2A1D", "glove": "FF1F7A4D", "cuff": "FFFFFFFF", "white": "FFFFFFFF", "ink": "FF111613",
    "cheek": "66E8957A", "shadow": "1F0E2A1D", "boot": "FF111613",
}
VM, P_LOOK, P_TYPING, P_HIDING, P_PEEK, P_SUCCESS, P_FAIL = "0:40", "0:42", "0:43", "0:44", "0:45", "0:46", "0:47"
CONV_PUPIL, CONV_HEAD = "0:50", "0:51"
ID = {"ball": "0:30", "rig": "0:10", "upper": "0:11", "armL": "0:12", "armR": "0:13", "lean": "0:14", "shake": "0:15", "look": "0:16", "eyes": "0:17", "pupils": "0:18", "mouth": "0:19"}

# arm poses (radians). Arm points down (+y) at rotation 0; glove centre is 84 below the shoulder.
POSE = {"down": 0.18, "hide": math.pi - 0.525, "peek": math.pi - 0.187, "catch": 1.0}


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
    rot = -POSE["down"] if side == "R" else POSE["down"]
    return f'''<Node x="{58 * s}" y="-18" rotation="{rot}" name="Arm{side}" id="{ID['arm' + side]}">
  {shape("Glove", rect(44, 46, 18), C["glove"], x=0, y=86)}
  {shape("Thumb", rect(14, 24, 7), C["glove"], x=-18 * s, y=76, extra='rotation="%s"' % (0.5 * s))}
  {shape("Cuff", rect(34, 12, 5), C["cuff"], x=0, y=62)}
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
    smile = '''<PointsPath isClosed="false" name="Path">
      <StraightVertex x="-12" y="0"/>
      <CubicMirroredVertex x="0" y="8" rotation="0" distance="7"/>
      <StraightVertex x="12" y="0"/>
    </PointsPath>'''
    return f'''<Node x="0" y="-85" name="HeadLean" id="{ID['lean']}">
 <Node name="HeadShake" id="{ID['shake']}">
  <Node name="HeadLook" id="{ID['look']}">
   <DataBindContext sourcePathIds="{VM}-{P_LOOK}" propertyKey="13" converterId="{CONV_HEAD}"/>
   {shape("BrowL", rect(16, 5, 2.5), C["hair"], x=-19, y=-20, extra='rotation="-0.12"')}
   {shape("BrowR", rect(16, 5, 2.5), C["hair"], x=19, y=-20, extra='rotation="0.12"')}
   <Node x="0" y="-2" name="Eyes" id="{ID['eyes']}">
    <Node name="Pupils" id="{ID['pupils']}">
     <DataBindContext sourcePathIds="{VM}-{P_LOOK}" propertyKey="13" converterId="{CONV_PUPIL}"/>
     {shape("PupilL", ell(11, 11), C["ink"], x=-18, y=1)}
     {shape("PupilR", ell(11, 11), C["ink"], x=18, y=1)}
    </Node>
    {shape("EyeL", ell(23, 24), C["white"], x=-18)}
    {shape("EyeR", ell(23, 24), C["white"], x=18)}
   </Node>
   {shape("Mouth", smile, stroke=(C["ink"], 4), x=0, y=20, extra=f'id="{ID["mouth"]}"')}
   {shape("CheekL", ell(14, 10), C["cheek"], x=-32, y=14)}
   {shape("CheekR", ell(14, 10), C["cheek"], x=32, y=14)}
   {shape("Hair", hair, C["hair"])}
   {shape("Face", ell(104, 100), C["skin"])}
   {shape("EarL", ell(20, 24), C["skinShade"], x=-50, y=4)}
   {shape("EarR", ell(20, 24), C["skinShade"], x=50, y=4)}
  </Node>
 </Node>
</Node>'''


def ball():
    pts = "".join(
        f'<StraightVertex x="{7 * math.cos(math.radians(-90 + k * 72)):.2f}" y="{7 * math.sin(math.radians(-90 + k * 72)):.2f}"/>' for k in range(5)
    )
    return f'''<Node x="0" y="-190" opacity="0" name="Ball" id="{ID['ball']}">
  {shape("Patch", f'<PointsPath isClosed="true" name="Path">{pts}</PointsPath>', C["night"])}
  {shape("Leather", ell(34, 34), C["white"], stroke=(C["night"], 2.5))}
</Node>'''


def body():
    return f'''<Node x="200" y="250" name="Rig" id="{ID['rig']}">
 <Node name="Upper" id="{ID['upper']}">
  {arm("L")}
  {arm("R")}
  {ball()}
  {head()}
  {shape("Collar", ell(44, 16), C["night"], x=0, y=-36)}
  {shape("Stripe", rect(124, 14), C["kitLight"], x=0, y=30)}
  {shape("Jersey", rect(124, 120, 40), C["kit"], x=0, y=22)}
 </Node>
 {shape("Shorts", rect(112, 40, 12), C["night"], x=0, y=92)}
 {shape("BootL", ell(46, 18), C["boot"], x=-30, y=164)}
 {shape("BootR", ell(46, 18), C["boot"], x=30, y=164)}
 {shape("SockL", rect(26, 32, 6), C["kit"], x=-26, y=146)}
 {shape("SockR", rect(26, 32, 6), C["kit"], x=26, y=146)}
 {shape("LegL", rect(24, 50, 8), C["skin"], x=-26, y=124)}
 {shape("LegR", rect(24, 50, 8), C["skin"], x=26, y=124)}
</Node>
{shape("Shadow", ell(176, 18), C["shadow"], x=200, y=422)}'''


# ---------- animation helpers ----------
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


X, Y, ROT, SX, SY, OP = 13, 14, 15, 16, 17, 18


def pose(aid, name, l, r):
    return anim(aid, name, 1, "oneShot", keyed("armL", {ROT: [kf(0, l)]}), keyed("armR", {ROT: [kf(0, r)]}))


ANIMS = [
    anim("0:80", "Idle", 180, "loop",
         keyed("upper", {Y: [kf(0, 0, EASE_IO), kf(90, -3, EASE_IO), kf(180, 0)]}),
         keyed("lean", {Y: [kf(0, -85)], ROT: [kf(0, 0)]})),
    anim("0:81", "Lean", 180, "loop",
         keyed("upper", {Y: [kf(0, 5, EASE_IO), kf(90, 3, EASE_IO), kf(180, 5)]}),
         keyed("lean", {Y: [kf(0, -76)], ROT: [kf(0, 0.07)]})),
    pose("0:82", "ArmsDown", POSE["down"], -POSE["down"]),
    pose("0:83", "ArmsHide", -POSE["hide"], POSE["hide"]),
    pose("0:84", "ArmsPeek", -POSE["peek"], POSE["peek"]),
    anim("0:85", "Rest", 1, "oneShot", keyed("ball", {OP: [kf(0, 0)]})),
    anim("0:86", "Celebrate", 84, "oneShot",
         keyed("ball", {OP: [kf(0, 1)], X: [kf(0, 0)], Y: [kf(0, -190, EASE_OUT), kf(18, 10)],
                        SX: [kf(0, 0.35, EASE_OUT), kf(18, 1)], SY: [kf(0, 0.35, EASE_OUT), kf(18, 1)]}),
         keyed("armL", {ROT: [kf(0, POSE["down"], EASE_OUT), kf(14, -POSE["catch"])]}),
         keyed("armR", {ROT: [kf(0, -POSE["down"], EASE_OUT), kf(14, POSE["catch"])]}),
         keyed("rig", {Y: [kf(0, 250), kf(18, 250, EASE_OUT), kf(32, 222, EASE_IN), kf(46, 250, EASE_OUT), kf(54, 242, EASE_IN), kf(62, 250)]})),
    anim("0:87", "Shake", 66, "oneShot",
         keyed("ball", {OP: [kf(0, 1), kf(24, 1), kf(26, 0)], X: [kf(0, 0, EASE_IN), kf(24, 220)], Y: [kf(0, -210, EASE_IN), kf(24, 230)],
                        SX: [kf(0, 0.35, EASE_IN), kf(24, 1.6)], SY: [kf(0, 0.35, EASE_IN), kf(24, 1.6)]}),
         keyed("shake", {ROT: [kf(0, 0), kf(20, 0, EASE_IO), kf(27, -0.17, EASE_IO), kf(34, 0.17, EASE_IO), kf(41, -0.12, EASE_IO), kf(48, 0.08, EASE_IO), kf(56, 0)]}),
         keyed("mouth", {SY: [kf(0, 1), kf(16, 1, EASE_OUT), kf(24, -0.8), kf(58, -0.8, EASE_IO), kf(66, 1)]})),
    anim("0:88", "Blink", 240, "loop", keyed("eyes", {SY: [kf(0, 1), kf(220, 1), kf(225, 0.1), kf(231, 1)]})),
]


# ---------- state machine ----------
def bool_cond(prop, value):
    return f'''<TransitionViewModelCondition opValue="equal"><TransitionPropertyViewModelComparator><BindablePropertyBoolean>
<DataBindContext sourcePathIds="{VM}-{prop}" propertyKey="634"/></BindablePropertyBoolean></TransitionPropertyViewModelComparator>
<TransitionValueBooleanComparator value="{str(value).lower()}"/></TransitionViewModelCondition>'''


def trig_cond(prop):
    return f'''<TransitionViewModelCondition><TransitionPropertyViewModelComparator><BindablePropertyTrigger>
<DataBindContext sourcePathIds="{VM}-{prop}" propertyKey="686"/></BindablePropertyTrigger></TransitionPropertyViewModelComparator>
<TransitionValueTriggerComparator/></TransitionViewModelCondition>'''


def tr(to, conds="", dur=300, ease=EASE_OUT, extra=""):
    e = f' interpolationType="cubic"' if ease and dur else ""
    inner = (ease if ease and dur else "") + conds
    return f'<StateTransition stateToId="{to}" duration="{dur}"{e} {extra}>{inner}</StateTransition>'


EXIT_DONE = 'enableExitTime="true" exitTimeIsPercetange="true" exitTime="100"'


def layer(lid, name, entry_to, states):
    return f'''<StateMachineLayer name="{name}" id="{lid}"><AnyState x="0" y="-140"/><ExitState x="520" y="-140"/>
<EntryState x="0" y="0"><StateTransition stateToId="{entry_to}"/></EntryState>{"".join(states)}</StateMachineLayer>'''


def state(sid, aid, x, y, *transitions, extra=""):
    return f'<AnimationState x="{x}" y="{y}" animationId="{aid}" id="{sid}" {extra}>{"".join(transitions)}</AnimationState>'


SM = f'''<StateMachine name="Login" id="0:7">
{layer("0:60", "Body", "0:61", [
    state("0:61", "0:80", 160, 0, tr("0:62", bool_cond(P_TYPING, True), 280)),
    state("0:62", "0:81", 360, 0, tr("0:61", bool_cond(P_TYPING, False), 360)),
])}
{layer("0:63", "Arms", "0:64", [
    state("0:64", "0:82", 160, 120,
          tr("0:65", bool_cond(P_HIDING, True) + bool_cond(P_PEEK, False), 340),
          tr("0:66", bool_cond(P_HIDING, True) + bool_cond(P_PEEK, True), 340)),
    state("0:65", "0:83", 360, 60, tr("0:66", bool_cond(P_PEEK, True), 260), tr("0:64", bool_cond(P_HIDING, False), 380)),
    state("0:66", "0:84", 360, 180, tr("0:65", bool_cond(P_PEEK, False), 260), tr("0:64", bool_cond(P_HIDING, False), 380)),
])}
{layer("0:67", "Reactions", "0:68", [
    state("0:68", "0:85", 160, 260, tr("0:69", trig_cond(P_SUCCESS), 0), tr("0:70", trig_cond(P_FAIL), 0)),
    state("0:69", "0:86", 360, 220, tr("0:68", "", 200, extra=EXIT_DONE), extra='reset="true"'),
    state("0:70", "0:87", 360, 300, tr("0:68", "", 200, extra=EXIT_DONE), extra='reset="true"'),
])}
{layer("0:71", "Blink", "0:72", [state("0:72", "0:88", 160, 380)])}
</StateMachine>'''

VIEWMODEL = f'''<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="-5" maxOutput="5" clampLower="true" clampUpper="true" name="LookToPupil" id="{CONV_PUPIL}"/>
<DataConverterRangeMapper minInput="0" maxInput="100" minOutput="-7" maxOutput="7" clampLower="true" clampUpper="true" name="LookToHead" id="{CONV_HEAD}"/>
<ViewModel defaultInstanceId="0:41" name="Keeper" id="{VM}">
  <ViewModelPropertyNumber name="lookX" id="{P_LOOK}"/>
  <ViewModelPropertyBoolean name="isTyping" id="{P_TYPING}"/>
  <ViewModelPropertyBoolean name="isHiding" id="{P_HIDING}"/>
  <ViewModelPropertyBoolean name="isPeeking" id="{P_PEEK}"/>
  <ViewModelPropertyTrigger name="success" id="{P_SUCCESS}"/>
  <ViewModelPropertyTrigger name="fail" id="{P_FAIL}"/>
  <ViewModelInstance exports="true" name="Default" id="0:41">
    <ViewModelInstanceNumber propertyValue="50" viewModelPropertyId="{P_LOOK}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="{P_TYPING}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="{P_HIDING}"/>
    <ViewModelInstanceBoolean propertyValue="false" viewModelPropertyId="{P_PEEK}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="{P_SUCCESS}"/>
    <ViewModelInstanceTrigger viewModelPropertyId="{P_FAIL}"/>
  </ViewModelInstance>
</ViewModel>'''

rml = f'''<Rive version="1" kind="fragment">
<Artboard defaultStateMachineId="0:7" viewModelId="{VM}" viewModelInstanceId="0:41" width="400" height="440" styleId="0:5" name="Keeper" id="0:2">
<LayoutComponentStyle name="Artboard Style" id="0:5"/>
{body()}
{SM}
{"".join(ANIMS)}
</Artboard>
{VIEWMODEL}
</Rive>
'''
Path(__file__).with_name("scene.rml").write_text(rml)
print("wrote scene.rml", len(rml), "bytes")
