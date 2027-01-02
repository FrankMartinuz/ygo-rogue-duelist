"""The Synchro era's relics: 5 regular ones, 1 shadow relic, 2 fused relics and 2 boss curses. Synchron Workshop, the relic
that stocks Synchro cards, is an archetype relic (archetype_relics.DEFINITIONS).

- Engine Revs (Astra Voss's starting relic): each Synchro Summon adds a rev that lasts for the Duel; Synchro Monsters gain
  ATK for each rev.
- Free Gear: once per turn one of your monsters changes its Level by up to GEAR_REACH.
- Green Light: an additional Normal Summon after the turn's first Synchro Summon.
- Double Trail: once per turn a non-Tuner material comes back from the GY.
- Burning Exhaust: each Synchro Summon burns for the monster's Level.
- Souped-Up Engine (shadow relic): materials from the hand, at the cost of damage for each Synchro Summon.
- Beyond the Limit = Engine Revs + Free Gear + Green Light. Perpetual Motor = Double Trail + Burning Exhaust + Souped-Up
  Engine.

Balance (the user, 2027-01-02: strong enough to change how a run plays, but "not too broken, Synchros are already strong"):
every effect that gives cards, Summons or monsters back works once per turn, so no loop can come from these relics alone, and
the revs stop at MAX_REVS. tests/js/synchro_relics.test.mjs runs them in the real core.
"""

from game_types import Run

REV_ATK = 100  # ATK per rev with Engine Revs
LIMIT_REV_ATK = 150  # ATK per rev with Beyond the Limit
MAX_REVS = 6
GEAR_REACH = 2  # most Levels Free Gear adds or takes
EXHAUST_DAMAGE = 50  # damage per Level with Burning Exhaust
MOTOR_DAMAGE = 100  # damage per Level with Perpetual Motor
ENGINE_TOLL = 500  # damage you take for each Synchro Summon with Souped-Up Engine
LIMIT_DRAW = 1  # cards Beyond the Limit draws at the first Synchro Summon of a turn
HEAD_TO_HEAD_ATK = 400
# The relic button's text, "Activate: Free Gear" (assets/data/randomizer/prompt-strings.json).
FREE_GEAR_DESC = 1960009002
# System string "Use your additional Normal Summon?"
EXTRA_SUMMON_DESC = 91

# key, name, price, rules text, illustration (card name), tag
ROWS = [
    (
        "engine_revs",
        "Engine Revs",
        70,
        f"Each time you Synchro Summon: Gain 1 rev for the rest of the Duel (max. {MAX_REVS}). Synchro Monsters you control gain {REV_ATK} ATK for each rev.",
        "Turbo Synchron",
        "offense",
    ),
    (
        "free_gear",
        "Free Gear",
        100,
        f"Once per turn, during your Main Phase: You can increase or decrease the Level of 1 face-up monster you control by 1 or {GEAR_REACH}, until the end of the turn.",
        "Lightwave Tuning",
        "summon",
    ),
    (
        "green_light",
        "Green Light",
        90,
        "If you Synchro Summoned this turn: You can Normal Summon 1 additional time.",
        "Speed Warrior",
        "summon",
    ),
    (
        "double_trail",
        "Double Trail",
        110,
        "Once per turn, when you Synchro Summon: You can Special Summon 1 non-Tuner used as its Synchro Material from your GY. It cannot attack this turn.",
        "Quillbolt Hedgehog",
        "summon",
    ),
    (
        "burning_exhaust",
        "Burning Exhaust",
        100,
        f"Each time you Synchro Summon: Inflict damage to your opponent equal to that monster's Level × {EXHAUST_DAMAGE}.",
        "Nitro Synchron",
        "offense",
    ),
]
SOUPED_UP_ENGINE = "cursed_souped_up_engine"
# Shadow relics (approved_relics.CURSED rows: number, key, name, text, illustration).
CURSED = [
    (
        94,
        "souped_up_engine",
        "Souped-Up Engine",
        f"You can use monsters in your hand as Synchro Materials. Each time you Synchro Summon: Take {ENGINE_TOLL} damage.",
        "Junk Synchron",
    ),
]
CURSED_PARTS = {
    SOUPED_UP_ENGINE: (
        "You can use monsters in your hand as Synchro Materials.",
        f"Each time you Synchro Summon, you take {ENGINE_TOLL} damage.",
    ),
}
# key, name, rules text, illustration, pieces (relic_fusions.FUSED rows; the price is the sum of the pieces)
FUSED = [
    (
        "beyond_the_limit",
        "Beyond the Limit",
        f"Each time you Synchro Summon: Gain 1 rev for the rest of the Duel (max. {MAX_REVS}). Synchro Monsters you control gain {LIMIT_REV_ATK} ATK for each rev. The first time you Synchro Summon each turn: Draw {LIMIT_DRAW} card, and you can Normal Summon 1 additional time this turn. Once per turn, during your Main Phase: You can increase or decrease the Level of 1 face-up monster you control by 1 or {GEAR_REACH}, until the end of the turn.",
        "Stardust Dragon",
        ("engine_revs", "free_gear", "green_light"),
    ),
    (
        "perpetual_motor",
        "Perpetual Motor",
        f"You can use monsters in your hand as Synchro Materials. Each time you Synchro Summon: Inflict damage to your opponent equal to that monster's Level × {MOTOR_DAMAGE}. Once per turn, when you Synchro Summon: You can Special Summon as many of its Synchro Materials as possible from your GY. They cannot attack this turn.",
        "Turbo Warrior",
        ("double_trail", "burning_exhaust", SOUPED_UP_ENGINE),
    ),
]
KEYS = frozenset(key for key, *_ in ROWS)
FUSED_KEYS = frozenset(key for key, *_ in FUSED)

# Boss curses (content.CURSES): key -> (name, rules text).
HEAD_TO_HEAD = "head_to_head"
HANDBRAKE = "handbrake"
CURSES = {
    HEAD_TO_HEAD: (
        "Head to Head",
        f"Synchro Monsters your opponent controls gain {HEAD_TO_HEAD_ATK} ATK.",
    ),
    HANDBRAKE: ("Handbrake", "You can only Synchro Summon once per turn."),
}

TYPE_MONSTER, TYPE_TUNER, TYPE_SYNCHRO = 0x1, 0x1000, 0x2000
# Cards without the Tuner or Synchro type that Synchron Workshop also stocks.
SUPPORT = frozenset(
    {
        "Quillbolt Hedgehog",
        "Speed Warrior",
        "Emergency Teleport",
        "De-Synchro",
        "Lightwave Tuning",
        "Battle Tuned",
        "Revival Gift",
        "Synch Blast Wave",
        "Synch Realm",
        "Synchro Deflector",
        "Synchro Strike",
        "Urgent Tuning",
    }
)


def is_synchro_card(card) -> bool:
    """A Tuner or a Synchro Monster."""
    return bool(
        card["data"]["type"] & TYPE_MONSTER
        and card["data"]["type"] & (TYPE_TUNER | TYPE_SYNCHRO)
    )


def in_workshop(card) -> bool:
    """A card of Synchron Workshop's pool (archetype_relics.matches)."""
    return is_synchro_card(card) or card["name"] in SUPPORT


# Shop offers: only once the card pool holds a Tuner or a Synchro Monster (archetype_relics.CARD_THEMES).
THEMES = {key: is_synchro_card for key in KEYS}


def install(artifact) -> None:
    """Register the relics of ROWS with the relic table (artifact is the relic builder it is given)."""
    for key, name, price, text, art, tag in ROWS:
        artifact(key, name, price, text, art, "synchro_" + key, 0, tag)


def eligible(run: Run, key: str):
    """False when the shadow relic cannot be offered (a run without Tuners or Synchro Monsters), None for other keys."""
    if key != SOUPED_UP_ENGINE:
        return None
    import campaign as g

    return any(is_synchro_card(g.BY_ID[cid]) for cid in run["pool"] if cid in g.BY_ID)


def curse_block(run: Run, boss_deck=()) -> set:
    """The Synchro curses this boss never rolls: Head to Head when its deck has no Tuner, Handbrake when the run owns no
    Synchro Monster."""
    import campaign as g

    def holds(ids, bit: int) -> bool:
        return any(g.BY_ID[cid]["data"]["type"] & bit for cid in ids if cid in g.BY_ID)

    out = set()
    if not holds(boss_deck, TYPE_TUNER):
        out.add(HEAD_TO_HEAD)
    if not holds(run.get("pool", []), TYPE_SYNCHRO):
        out.add(HANDBRAKE)
    return out


# ---- duel scripts ------------------------------------------------------------------------------------------------------
# Lua test of c: a monster you just Synchro Summoned.
SYNCHRO = (
    "function(c) return c:IsSummonType(SUMMON_TYPE_SYNCHRO) and c:IsSummonPlayer(0) end"
)


def on_synchro(body: str, condition: str = "true") -> str:
    """Lua that runs `body` (the Synchro Monster is `fc`) each time you Synchro Summon while `condition` holds."""
    from approved_relic_effects import event

    return event(
        "EVENT_SPSUMMON_SUCCESS",
        f"for fc in eg:Filter({SYNCHRO},nil):Iter() do {body} end",
        f"eg:IsExists({SYNCHRO},1,nil) and ({condition})",
    )


def engine_revs(attack: int) -> str:
    """One rev per Synchro Summon, up to MAX_REVS, and `attack` ATK for each on your Synchro Monsters."""
    from approved_relic_effects import stat

    count = on_synchro(
        f"if revs<{MAX_REVS} then revs=revs+1 --[[relic-hint]] end",
    )
    boost = stat(
        "EFFECT_UPDATE_ATTACK",
        f"function() return revs*{attack} end",
        "c:IsType(TYPE_SYNCHRO)",
    )
    return f"do local revs=0 {count} {boost} end"


def free_gear() -> str:
    """An Ignition Effect on each of your monsters, shared once per turn: announce the Level it has until the turn ends."""
    from approved_relic_effects import each_card

    start, finish = each_card(
        "c",
        "Duel.GetMatchingGroup(Card.IsMonster,0,LOCATION_HAND|LOCATION_DECK|LOCATION_EXTRA|LOCATION_GRAVE|LOCATION_REMOVED|LOCATION_MZONE,0,nil)",
    )
    return f"""do local used=-1
{start}
 local s=Effect.CreateEffect(c) s:SetDescription({FREE_GEAR_DESC}) s:SetType(EFFECT_TYPE_IGNITION) s:SetProperty(EFFECT_FLAG_UNCOPYABLE) s:SetRange(LOCATION_MZONE)
 s:SetCondition(function(e,tp) return tp==0 and used~=Duel.GetTurnCount() end)
 s:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk) local h=e:GetHandler() if chk==0 then return h:IsFaceup() and h:HasLevel() end used=Duel.GetTurnCount() end)
 s:SetOperation(function(e) local h=e:GetHandler() if not h:IsRelateToEffect(e) or h:IsFacedown() or not h:HasLevel() then return end
  local now,levels=h:GetLevel(),{{}} for lv=math.max(1,now-{GEAR_REACH}),now+{GEAR_REACH} do if lv~=now then levels[#levels+1]=lv end end
  local lv=Duel.AnnounceNumber(0,table.unpack(levels)) --[[relic-hint]]
  local x=Effect.CreateEffect(h) x:SetType(EFFECT_TYPE_SINGLE) x:SetCode(EFFECT_CHANGE_LEVEL) x:SetValue(lv) x:SetReset(RESET_EVENT|RESETS_STANDARD|RESET_PHASE|PHASE_END) h:RegisterEffect(x) end)
 c:RegisterEffect(s){finish} end"""


def green_light() -> str:
    """The additional Normal Summon of a turn with a Synchro Summon (EFFECT_EXTRA_SUMMON_COUNT is once per turn by its
    nature)."""
    return f"""do local turn=-1 {on_synchro("turn=Duel.GetTurnCount()")}
local e=Effect.GlobalEffect() e:SetDescription({EXTRA_SUMMON_DESC}) e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_EXTRA_SUMMON_COUNT) e:SetTargetRange(LOCATION_HAND|LOCATION_MZONE,0)
e:SetCondition(function() return turn==Duel.GetTurnCount() end) Duel.RegisterEffect(e,0) end"""


def materials_back(every: bool) -> str:
    """Once per turn: 1 non-Tuner material, or as many materials as possible with `every`, back from the GY; they cannot
    attack this turn."""
    kind = "" if every else "and not m:IsType(TYPE_TUNER) "
    most = "math.min(#g,Duel.GetLocationCount(0,LOCATION_MZONE))" if every else "1"
    return f"""do local used=-1 {on_synchro(f'''if used~=Duel.GetTurnCount() then
 local g=fc:GetMaterial():Filter(function(m) return m:IsLocation(LOCATION_GRAVE) and m:IsControler(0) {kind}and m:IsCanBeSpecialSummoned(e,0,0,false,false) end,nil)
 local most=Duel.GetLocationCount(0,LOCATION_MZONE)>0 and {most} or 0
 if #g>0 and most>0 then
  --[[relic-ask]] if Duel.SelectYesNo(0,94) then used=Duel.GetTurnCount()
   if #g>most then Duel.Hint(HINT_SELECTMSG,0,HINTMSG_SPSUMMON) g=g:Select(0,most,most,nil) end --[[relic-hint]]
   for m in g:Iter() do if Duel.SpecialSummonStep(m,0,0,0,false,false,POS_FACEUP) then
    local x=Effect.CreateEffect(m) x:SetType(EFFECT_TYPE_SINGLE) x:SetCode(EFFECT_CANNOT_ATTACK) x:SetReset(RESET_EVENT|RESETS_STANDARD|RESET_PHASE|PHASE_END) m:RegisterEffect(x) end end
   Duel.SpecialSummonComplete() end end end''', "used~=Duel.GetTurnCount()")} end"""


def exhaust(damage: int) -> str:
    """`damage` for each Level of the Synchro Monster."""
    return on_synchro(f"Duel.Damage(1,fc:GetLevel()*{damage},REASON_EFFECT)")


# The rules' own search for Synchro Materials tries every order of every monster, which froze the game with a hand full of
# them. This wrapper asks the same question with two shortcuts: it drops a branch once the Levels exceed the Synchro
# Monster's, and it tries each set in one order only. The first two picks stay free, because the player chooses in any order.
MATERIAL_SEARCH = """do local old,depth,picked=Synchro.CheckP42,0,{}
local function low(c,sc) local l=c:GetSynchroLevel(sc) local a,b=l&0xffff,l>>16 return b>0 and b<a and b or a end
Synchro.CheckP42=function(c,ntg,tsg,ntsg,sg,min2,max2,req2,reqm,lv,sc,...)
 local id,sum=c:GetFieldID(),low(c,sc) for x in sg:Iter() do sum=sum+low(x,sc) end
 if sum>lv or (depth>1 and id<picked[depth]) then return false end
 depth=depth+1 picked[depth]=id local res=old(c,ntg,tsg,ntsg,sg,min2,max2,req2,reqm,lv,sc,...) depth=depth-1 return res end end"""


def hand_materials() -> str:
    """Your hand counts as Synchro Material (Synchro.Condition and Synchro.Target read this effect)."""
    return (
        MATERIAL_SEARCH
        + """
do local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_SYNCHRO_MAT_FROM_HAND) e:SetTargetRange(LOCATION_HAND,0)
e:SetTarget(function(e,c) return c:IsMonster() end) e:SetValue(function(e,mc,sc) return sc~=nil and sc:IsControler(0) end) Duel.RegisterEffect(e,0) end"""
    )


def limit_draw() -> str:
    """Beyond the Limit's card, at the first Synchro Summon of each turn."""
    return f"""do local drawn=-1 {on_synchro(f"if drawn~=Duel.GetTurnCount() then drawn=Duel.GetTurnCount() Duel.Draw(0,{LIMIT_DRAW},REASON_EFFECT) end")} end"""


def effect(kind: str):
    """Lua for one of this file's relics, None when the kind is not one of this file's."""
    if kind == "approved_souped_up_engine":
        toll = on_synchro(f"Duel.Damage(0,{ENGINE_TOLL},REASON_EFFECT)")
        return hand_materials() + "\n" + toll
    return {
        "synchro_engine_revs": lambda: engine_revs(REV_ATK),
        "synchro_free_gear": free_gear,
        "synchro_green_light": green_light,
        "synchro_double_trail": lambda: materials_back(every=False),
        "synchro_burning_exhaust": lambda: exhaust(EXHAUST_DAMAGE),
    }.get(kind, lambda: None)()


def fused(key: str):
    """The fused relics' rules (relic_fusions.effect hands their keys here)."""
    if key == "beyond_the_limit":
        parts = (engine_revs(LIMIT_REV_ATK), free_gear(), green_light(), limit_draw())
    elif key == "perpetual_motor":
        parts = (hand_materials(), exhaust(MOTOR_DAMAGE), materials_back(every=True))
    else:
        return None
    return "\n".join(parts)


def curse_script(curses, amplified: bool) -> str:
    """Lua for this file's boss curses among `curses`. Amplified (Challenge Level 2): Head to Head doubles, and Handbrake's
    Synchro Monster cannot attack the turn it is Summoned."""
    from approved_relic_effects import stat

    out = []
    if HEAD_TO_HEAD in curses:
        gain = HEAD_TO_HEAD_ATK * curses.count(HEAD_TO_HEAD) * (2 if amplified else 1)
        out.append(
            stat("EFFECT_UPDATE_ATTACK", gain, "c:IsType(TYPE_SYNCHRO)", enemy=True)
        )
    if HANDBRAKE in curses:
        stop = (
            "local x=Effect.CreateEffect(fc) x:SetType(EFFECT_TYPE_SINGLE) x:SetCode(EFFECT_CANNOT_ATTACK) x:SetReset(RESET_EVENT|RESETS_STANDARD|RESET_PHASE|PHASE_END) fc:RegisterEffect(x)"
            if amplified
            else ""
        )
        out.append(
            f"""do local turn=-1 {on_synchro(f"turn=Duel.GetTurnCount() {stop}")}
local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_CANNOT_SPECIAL_SUMMON) e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(1,0)
e:SetTarget(function(e,c,sump,sumtype) return turn==Duel.GetTurnCount() and sumtype and sumtype&SUMMON_TYPE_SYNCHRO==SUMMON_TYPE_SYNCHRO end) Duel.RegisterEffect(e,0) end"""
        )
    return "\n".join(out)
