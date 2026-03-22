import { useState, useEffect, useCallback, useRef } from "react";

// ─────────────────────────────────────────────────────────────
//  DESIGN OF EXPERIMENTS — FACTOR MAP
//
//  4 Factors × 3 questions each = 12 items total
//
//  Factor   | DOE Range | Question Style
//  ─────────────────────────────────────
//  Audience   1–3         Relational / social witness
//  Basis      1–3         Theological / source of worth
//  Visibility 1–3         Somatic / embodied exposure
//  Intent     1–2         Narrative / origin of wound
//
//  Likert: 1 (Strongly Disagree) → 5 (Strongly Agree)
//  Reverse-scored items flagged with reverse: true
//  Factor mean (1–5) → DOE level via scaleToDoE()
//  Composite = weighted mean across all 4 factors (normalised 1–3)
//  Levi Path  = Basis DOE ≥ 2.6 AND Visibility DOE ≥ 2.6
// ─────────────────────────────────────────────────────────────

const STORAGE_KEY = "shame_arc_doe_v3";

const LIKERT_LABELS = [
  { value: 1, long: "Strongly Disagree" },
  { value: 2, long: "Disagree"          },
  { value: 3, long: "Neutral"           },
  { value: 4, long: "Agree"             },
  { value: 5, long: "Strongly Agree"    },
];

// ── FACTOR & QUESTION BANK ────────────────────────────────────

const FACTORS = [
  {
    key: "audience",
    label: "Audience",
    heb: "קָהָל",
    icon: "👥",
    phase: "The Weight of Witness",
    phaseSub: "Reflecting on who holds your story",
    intro: "These questions explore how the presence — or absence — of others shapes your experience of shame.",
    doeRange: [1, 3],
    questions: [
      { id: "a1", text: "When I feel ashamed, I am acutely aware of how others perceive me.", reverse: false },
      { id: "a2", text: "My shame is largely a private matter — it rarely involves how I appear to others.", reverse: true },
      { id: "a3", text: "The thought of my failures being known by a wider community intensifies my sense of shame.", reverse: false },
    ],
  },
  {
    key: "basis",
    label: "Basis",
    heb: "יְסוֹד",
    icon: "🕊️",
    phase: "The Source of Covering",
    phaseSub: "Exploring where you seek shelter and worth",
    intro: "These questions explore what you reach for when shame presses in — what covers you, justifies you, or restores your sense of worth.",
    doeRange: [1, 3],
    questions: [
      { id: "b1", text: "When I feel shame, I instinctively try to fix, improve, or justify myself rather than resting in God's acceptance.", reverse: true },
      { id: "b2", text: "I am able to receive God's forgiveness and love without needing to earn it first.", reverse: false },
      { id: "b3", text: "My sense of worth tends to rise and fall based on how well I am performing or behaving.", reverse: true },
    ],
  },
  {
    key: "visibility",
    label: "Visibility",
    heb: "גִּלּוּי",
    icon: "🌿",
    phase: "The Degree of Exposure",
    phaseSub: "Noticing how seen or hidden you feel",
    intro: "These questions invite you to notice how exposed your shame feels — both inwardly and outwardly.",
    doeRange: [1, 3],
    questions: [
      { id: "v1", text: "There are parts of my story I have never allowed anyone — including God — to fully see.", reverse: true },
      { id: "v2", text: "I am aware of a sense of being 'seen through' — as though my flaws are visible to others even when I try to conceal them.", reverse: false },
      { id: "v3", text: "I find it possible to be honest about my struggles with at least one other person.", reverse: false },
    ],
  },
  {
    key: "intent",
    label: "Intent",
    heb: "כַּוָּנָה",
    icon: "🌱",
    phase: "The Origin of the Wound",
    phaseSub: "Tracing where this began",
    intro: "These questions invite reflection on how your shame entered your story — not to assign blame, but to understand the nature of the wound.",
    doeRange: [1, 2],
    questions: [
      { id: "i1", text: "Much of the shame I carry was placed on me by others — through their words, actions, or treatment of me.", reverse: true },
      { id: "i2", text: "I recognise that my own choices have contributed to the shame I carry.", reverse: false },
      { id: "i3", text: "The shame I experience feels more like something that happened to me than something I caused.", reverse: true },
    ],
  },
];

const ALL_QUESTIONS = FACTORS.flatMap((f) =>
  f.questions.map((q) => ({ ...q, factor: f.key, factorDef: f }))
);

const FACTOR_LABEL = { audience: "Audience", basis: "Basis", visibility: "Visibility", intent: "Intent" };

// ─────────────────────────────────────────────────────────────
//  ARCHETYPES  (Guided Journey + Resource Library for each)
// ─────────────────────────────────────────────────────────────

const ARCHETYPES = {

  // ── THE EXPOSED HIDER ──────────────────────────────────────
  hider: {
    key: "hider", name: "The Exposed Hider", icon: "🌿",
    tagline: "Covered in leaves, longing for light",
    color: "#4A7A56", soft: "#EDF5EE", border: "#BAD9C0",
    description: "You carry a deep instinct to conceal the parts of yourself that feel most vulnerable. Like Adam and Eve in the garden, you have woven your own covering — through silence, withdrawal, or careful performance — to protect what feels too tender to expose. But beneath the hiding is a profound longing: to be fully known and still fully loved. The good news is that God is not hunting you to condemn you. He is walking through the garden, calling your name.",
    journey: "Your path from shame to glory begins with the radical act of being seen — first by God, then slowly by one trusted other. Healing comes not by having your covering stripped away forcibly, but by discovering that the One who calls your name already holds the garments of grace. He clothed Adam and Eve before He sent them out. He will clothe you too.",
    guidedJourney: {
      arcTitle: "The Garden Arc: From Hiding to Being Named",
      arcPassages: [
        { ref: "Genesis 3:7–9",  label: "The Hiding",   text: "Then the eyes of both of them were opened, and they knew that they were naked; and they sewed fig leaves together and made themselves loin coverings. They heard the sound of the LORD God walking in the garden… and the man and his wife hid themselves from the presence of the LORD God. Then the LORD God called to the man, and said to him, 'Where are you?'" },
        { ref: "Genesis 3:21",   label: "The Covering",  text: "The LORD God made garments of skin for Adam and his wife, and clothed them." },
        { ref: "Isaiah 43:1",    label: "The Naming",    text: "Do not fear, for I have redeemed you; I have called you by name; you are Mine." },
      ],
      arcNarrative: "The movement of this arc is not from sin to punishment — it is from hiding to being named. God's first response to Adam's concealment is not condemnation but a question full of invitation: 'Where are you?' The question is not diagnostic — God knows. It is relational. He is opening a door for Adam to step out of the shadows and into conversation. The arc reaches its turning point not in Adam's confession, but in God's provision: He replaces the fig-leaf covering with something more durable. The garments of skin required a sacrifice Adam could not make for himself. This is the pattern of your restoration.",
      reflectivePrompts: [
        { factor: "visibility", prompt: "Your Visibility score reflects how exposed you allow yourself to be. When you sit with Genesis 3:9 — 'Where are you?' — does God's question feel like accusation, or invitation? What would it mean to answer Him honestly from exactly where you are today?" },
        { factor: "audience",   prompt: "Your Audience score reflects how much others' perception shapes your experience of shame. Adam hid from God and from Eve simultaneously. Which 'audience' feels most frightening to you — God, or the people in your life? What does that tell you about where your deepest shame is lodged?" },
        { factor: "basis",      prompt: "God replaced fig leaves with garments He made. Your Basis score reflects how much you are still constructing your own covering. What is the 'fig leaf' you reach for most readily — achievement, explanation, isolation, or something else? What would it feel like to let that covering go?" },
      ],
    },
    scriptures: [
      { ref: "Genesis 3:9",    text: "But the LORD God called to the man, 'Where are you?'" },
      { ref: "Psalm 139:7–10", text: "Where can I go from your Spirit? Where can I flee from your presence? If I go up to the heavens, you are there; if I make my bed in the depths, you are there." },
      { ref: "Isaiah 43:1",    text: "Do not fear, for I have redeemed you; I have called you by name; you are mine." },
      { ref: "1 John 4:18",    text: "There is no fear in love. But perfect love drives out fear, because fear has to do with punishment." },
    ],
    practice: "This week, write one true sentence about yourself that you have never said aloud. Bring it only to God in prayer. Let His response be the first voice that speaks over it.",
    resourceLibrary: {
      wordStudies: [
        { word: "בּוֹשׁ (Bosh)", pronunciation: "bōsh", definition: "The primary Hebrew word for shame, meaning literally 'to grow pale' or 'to become dry and withered.' It appears first in Genesis 2:25 ('they were not ashamed') — the condition before hiding was not merely the absence of guilt, but a vibrant, living lack of concealment. Bosh describes the collapse of that state: the draining of colour, warmth, and life-bearing exposure.", significance: "For the Hider, the movement from bosh back to wholeness is not a moral achievement but a biological one — like a plant returning to water. Restoration does not demand performance; it requires proximity to the source of life." },
        { word: "כָּבוֹד (Kavod)", pronunciation: "kā-vōd", definition: "Often translated 'glory,' kavod's root meaning is 'weight' or 'heaviness.' To have kavod is to have substance — to be someone whose presence registers. The opposite of shame (lightness, weightlessness, disappearance) is not pride, but kavod: the settled, gravitational weight of being known and present.", significance: "The Hider's journey is toward kavod — toward becoming someone whose true self has enough substance to remain in the room, to be seen without dissolving." },
      ],
      weeklyLiturgy: {
        title: "Liturgy of the Named",
        basisNote: "Your Basis score suggests you may still be constructing your own covering. This liturgy is designed to practise receiving rather than making.",
        morning: "Lord, You know where I am. I do not need to announce myself or justify my presence. I receive Your gaze this morning — not as examination, but as welcome. You called my name before I was born. You call it now. Here I am.",
        midday: "In this moment, I resist the urge to hide what is true of me. I am not fully known by others today — but I am fully known by You. That is enough. I step slightly further into the light.",
        evening: "Tonight I lay down the fig leaf of _________________ [name what you used today to cover yourself]. You have made a garment more durable than my self-construction. I receive it. I rest in it. I am clothed.",
      },
    },
    leviNote: null,
  },

  // ── THE STRIVING PENITENT ──────────────────────────────────
  striver: {
    key: "striver", name: "The Striving Penitent", icon: "⚖️",
    tagline: "Earning what has already been given",
    color: "#7A6038", soft: "#F6F1E7", border: "#DDD0B0",
    description: "You know grace theologically, but you live by a hidden ledger. Every failure must be balanced by effort. Every gift must be deserved before it can be received. This striving is not laziness — it comes from a sincere heart that genuinely wants to honour God. But somewhere, earning and belonging became confused. You are working to pay a bill that has already been stamped: Paid in Full.",
    journey: "Your path from shame to glory moves through the frightening territory of rest. You must practise receiving — gifts, love, forgiveness — without immediately converting them into obligation. The Sabbath is not a reward for the week's productivity. It is God's declaration that rest is built into the rhythm of being human. You are allowed to stop.",
    guidedJourney: {
      arcTitle: "The Prodigal Arc: From the Far Country to the Father's Robe",
      arcPassages: [
        { ref: "Luke 15:17–19", label: "The Ledger",       text: "When he came to his senses, he said, 'How many of my father's hired servants have food to spare, and here I am starving to death! I will set out and go back to my father and say to him: Father, I have sinned against heaven and against you. I am no longer worthy to be called your son; make me like one of your hired servants.'" },
        { ref: "Luke 15:20, 22", label: "The Interruption", text: "But while he was still a long way off, his father saw him and was filled with compassion for him; he ran to his son… But the father said to his servants, 'Quick! Bring the best robe and put it on him. Put a ring on his finger and sandals on his feet.'" },
        { ref: "Romans 8:1",    label: "The Verdict",       text: "Therefore, there is now no condemnation for those who are in Christ Jesus." },
      ],
      arcNarrative: "The Prodigal Son prepares a speech built around a transaction: 'Make me like one of your hired servants.' He has already converted his repentance into a work, a way of earning re-entry. But the father interrupts the speech mid-sentence. He does not wait for the terms to be negotiated. He runs — undignified, reckless — and dresses his son before the son can earn anything. The robe, the ring, and the sandals are not wages. They are identity markers. They declare who the son is before he has done a single thing to deserve them. The Striving Penitent's invitation is to let the father interrupt your speech.",
      reflectivePrompts: [
        { factor: "basis",      prompt: "Your Basis score reflects where you seek your worth. The Prodigal had a rehearsed speech ready to earn his way back. What is the speech you rehearse — the explanation, the track record, the improvement plan — that you bring to God as a form of payment? What would it mean to arrive without it?" },
        { factor: "intent",     prompt: "Your Intent score reflects the origin of your shame. The Prodigal's shame was tied to deliberate choices. How does knowing that the father ran toward his son before hearing any explanation change the weight of shame that is connected to your own choices?" },
        { factor: "visibility", prompt: "Your Visibility score reflects your openness to being seen. The Prodigal was 'still a long way off' when the father saw him — visible before he arrived. Where in your life are you still trying to make yourself presentable before allowing yourself to be seen? What would it mean to be seen from a distance, in your unfinished state?" },
      ],
    },
    scriptures: [
      { ref: "Romans 8:1",       text: "There is now no condemnation for those who are in Christ Jesus." },
      { ref: "Ephesians 2:8–9",  text: "For it is by grace you have been saved, through faith — and this is not from yourselves, it is the gift of God — not by works, so that no one can boast." },
      { ref: "Matthew 11:28–30", text: "Come to me, all you who are weary and burdened, and I will give you rest. Take my yoke upon you and learn from me, for I am gentle and humble in heart." },
      { ref: "Galatians 2:21",   text: "I do not set aside the grace of God, for if righteousness could be gained through the law, Christ died for nothing." },
    ],
    practice: "Choose one day this week to refuse one act of self-justification. When the urge to explain or prove yourself arises, breathe and say quietly: 'I am already accepted. I do not need to earn this moment.'",
    resourceLibrary: {
      wordStudies: [
        { word: "חֵן (Chen)", pronunciation: "khane", definition: "Often translated 'grace' or 'favour,' chen describes a quality of unearned delight. It is not a response to merit but a spontaneous movement of the giver toward the receiver. Chen is what the father felt when he saw the Prodigal from a distance — a welling-up of pleasure that preceded any accounting.", significance: "For the Striver, chen is the most disorienting of all divine attributes. It cannot be accrued or activated by performance. It is simply there, like sunlight — present whether you have earned it or not." },
        { word: "שׁוּב (Shuv)", pronunciation: "shoov", definition: "The Hebrew word for repentance, meaning literally 'to turn' or 'to return.' Critically, shuv is a movement, not a transaction. It does not mean 'to earn forgiveness through grief' but simply to change direction — to face the Father again. The Prodigal's shuv began the moment he 'came to his senses' and started walking.", significance: "For the Striver who has confused repentance with payment, shuv is liberating: it is a direction, not a currency. You do not need to feel sufficient grief. You only need to turn." },
      ],
      weeklyLiturgy: {
        title: "Liturgy of the Interrupted Speech",
        basisNote: "Your Basis score suggests you may be seeking worth through effort and justification. This liturgy practises being interrupted — receiving before you have finished earning.",
        morning: "Father, I arrive this morning with a speech half-formed in my mind. I lay it down. I do not come as a servant negotiating wages. I come as a child. You saw me from a distance. You ran. I receive the robe before I have done anything to deserve it today.",
        midday: "In this moment, I notice the ledger in my mind. I acknowledge it without obeying it. I am not behind. I am not ahead. I am held. The verdict has already been rendered: no condemnation. I release the next item on the list and rest, even briefly, in that.",
        evening: "Tonight I resist the need to review my performance for the day. I was not justified by what I accomplished or condemned by what I left undone. I lay down the ledger. I receive rest — not as reward, but as gift. I am loved in this unfinished state.",
      },
    },
    leviNote: null,
  },

  // ── THE WEIGHTLESS OUTCAST ─────────────────────────────────
  outcast: {
    key: "outcast", name: "The Weightless Outcast", icon: "🕊️",
    tagline: "Drifting at the edge, hoping to belong",
    color: "#3F6A9A", soft: "#EAF0F8", border: "#BAD0E8",
    description: "You have felt on the outside for so long that otherness has become your identity. Perhaps exclusion came from others, or from a deep sense of being fundamentally different — too marked, too broken for the table. You hover near community but rarely enter fully. This is not weakness; it is a wound. And it is one God takes personally. In the Hebrew tradition, the outcast was precisely the one the High Priest carried by name on his breastplate into the Holy of Holies.",
    journey: "Your path from shame to glory passes through the discovery that you were never invisible to God. You are named. You are carried. The belonging you ache for is not earned by becoming someone else — it is received by allowing yourself to be grafted in exactly as you are. The table was set before you arrived.",
    guidedJourney: {
      arcTitle: "The Mephibosheth Arc: From Lo-Debar to the King's Table",
      arcPassages: [
        { ref: "2 Samuel 9:3–4", label: "The Search",   text: "The king asked, 'Is there no one still alive from the house of Saul to whom I can show God's kindness?' Ziba answered the king, 'There is still a son of Jonathan; he is lame in both feet.' 'Where is he?' the king asked. Ziba answered, 'He is at the house of Makir son of Ammiel in Lo Debar.'" },
        { ref: "2 Samuel 9:7–8", label: "The Summons",  text: "David said to him, 'Don't be afraid, for I will surely show you kindness for the sake of your father Jonathan. I will restore to you all the land that belonged to your grandfather Saul, and you will always eat at my table.' Mephibosheth bowed down and said, 'What is your servant, that you should notice a dead dog like me?'" },
        { ref: "2 Samuel 9:13",  label: "The Seating",  text: "And Mephibosheth lived in Jerusalem, because he always ate at the king's table; he was lame in both feet." },
      ],
      arcNarrative: "Mephibosheth lived in Lo-Debar — a name meaning 'no thing' or 'no pasture.' It was the place where those without status, land, or belonging were warehoused. He had never sought the king. He had never presented himself as worthy. He had, in fact, defined himself as 'a dead dog' — someone of negative worth. The king sent for him not because of anything Mephibosheth had done, but because of a covenant David had made with Jonathan — a covenant Mephibosheth had no knowledge of and no hand in forming. The belonging that restored him predated his awareness of it. He sat at the king's table not because he had become whole, but because the king willed it. The narrator makes a point to tell us, at the end: he was lame in both feet. He was seated with his brokenness intact.",
      reflectivePrompts: [
        { factor: "audience",   prompt: "Your Audience score reflects how exposed and witnessed you feel. Mephibosheth had hidden in Lo-Debar, a place of non-existence. What is your 'Lo-Debar' — the place, posture, or pattern that keeps you at a safe distance from community? What has it cost you to live there?" },
        { factor: "basis",      prompt: "Your Basis score reflects where you derive your sense of worth. Mephibosheth called himself 'a dead dog.' How has the language you use about yourself — internally or openly — shaped the distance between you and belonging? What is the counter-declaration the King has already spoken over you?" },
        { factor: "visibility", prompt: "Your Visibility score reflects how seen you feel. The narrator tells us that Mephibosheth sat at the table 'lame in both feet' — his brokenness was visible and remained. His seating did not require his healing first. Where are you waiting to be whole before you allow yourself to be present? What would it mean to arrive lame and still sit down?" },
      ],
    },
    scriptures: [
      { ref: "Zephaniah 3:17", text: "The LORD your God is with you, the Mighty Warrior who saves. He will take great delight in you; in his love he will no longer rebuke you, but will rejoice over you with singing." },
      { ref: "Psalm 68:6",     text: "God sets the lonely in families." },
      { ref: "Ephesians 2:19", text: "You are no longer foreigners and strangers, but fellow citizens with God's people and also members of his household." },
      { ref: "Romans 15:7",    text: "Accept one another, then, just as Christ accepted you, in order to bring praise to God." },
    ],
    practice: "Find one small act of belonging this week — a shared meal, an honest conversation, a community gathering. Go not to perform but simply to be present. You belong before you contribute.",
    resourceLibrary: {
      wordStudies: [
        { word: "חֶסֶד (Hesed)", pronunciation: "kheh-sed", definition: "Often translated 'lovingkindness' or 'steadfast love,' hesed is the word David uses when he asks whether there is anyone to whom he can show 'God's kindness.' Hesed is covenantal loyalty — love that has been formally bound, that cannot be undone by failure, distance, or worthlessness. It is the love that sent for Mephibosheth while he was still in Lo-Debar.", significance: "For the Outcast, hesed is the antidote to the performance of worthiness. You do not need to become table-ready. The covenant preceded your arrival. Hesed does not wait for you to qualify — it sends for you." },
        { word: "לוֹ דְבָר (Lo-Debar)", pronunciation: "lō-deh-bar", definition: "The place where Mephibosheth was found. The Hebrew means 'no thing,' 'no word,' or 'no pasture' — a place without nourishment, speech, or substance. In the ancient world, to be in Lo-Debar was to be outside the story, outside the land, outside the community of meaning.", significance: "The Outcast's question is not 'am I good enough for the table?' — it is 'will anyone come to Lo-Debar for me?' The answer of the Mephibosheth arc is that the king's servants were already on their way." },
      ],
      weeklyLiturgy: {
        title: "Liturgy of the Summoned",
        basisNote: "Your Basis score reflects how you receive your worth. This liturgy practises responding to a summons rather than presenting qualifications.",
        morning: "King of the covenant, You have sent for me — not because I qualified, but because of a promise made before I knew to ask. I rise from Lo-Debar this morning. I do not arrive whole. I arrive summoned. That is enough to sit at Your table today.",
        midday: "In this moment, I release the belief that belonging requires performance. I was seated not because of my strength but because of the King's covenant. I am present, even imperfectly. I eat at the table. I belong to the household.",
        evening: "Tonight I acknowledge the ways I returned to Lo-Debar today — the withdrawal, the hovering at the edges, the belief that my lameness disqualifies me. I receive again the invitation. The table has not been cleared. My place is still set. I will come again tomorrow.",
      },
    },
    leviNote: null,
  },

  // ── THE LIMINAL PILGRIM ────────────────────────────────────
  pilgrim: {
    key: "pilgrim", name: "The Liminal Pilgrim", icon: "🌅",
    tagline: "Between the old country and the new",
    color: "#6A4E9A", soft: "#F2EEF8", border: "#D0C0E0",
    description: "You are on the move. You have tasted enough grace to know that shame does not have the final word, but you have not yet arrived at the place where that truth feels like home. You live in the holy in-between — the wilderness between Egypt and the Promised Land. This is not failure; this is the sacred space of formation. The Israelites spent forty years in the wilderness not because God forgot them, but because the wilderness was doing something that Canaan could not.",
    journey: "Your path from shame to glory is the path of faithful walking. You do not need to arrive today. You need to take the next step. The pillar of cloud and fire has not left you — it is simply moving, and it is inviting you to follow. The manna will be there in the morning.",
    guidedJourney: {
      arcTitle: "The Wilderness Arc: From Egypt's Shame to the Jordan Crossing",
      arcPassages: [
        { ref: "Exodus 16:2–3",       label: "The Complaint",  text: "In the desert the whole community grumbled against Moses and Aaron. The Israelites said to them, 'If only we had died by the LORD's hand in Egypt! There we sat around pots of meat and ate all the food we wanted, but you have brought us out into this desert to starve this entire assembly to death.'" },
        { ref: "Deuteronomy 8:2–3",   label: "The Purpose",    text: "Remember how the LORD your God led you all the way in the wilderness these forty years, to humble and test you in order to know what was in your heart… He humbled you, causing you to hunger and then feeding you with manna… to teach you that man does not live on bread alone but on every word that comes from the mouth of God." },
        { ref: "Joshua 3:17",         label: "The Crossing",   text: "The priests who carried the ark of the covenant of the LORD stopped in the middle of the Jordan and stood on dry ground, while all Israel passed by until the whole nation had completed the crossing on dry ground." },
      ],
      arcNarrative: "The wilderness is the most theologically dense landscape in the Hebrew Bible. It is the place where identity is stripped of its Egyptian props and rebuilt around a daily dependence on God's provision. The Israelites grumbled because the wilderness looked like abandonment. But Deuteronomy 8 offers a retrospective key: the wilderness was not punishment — it was pedagogy. The hunger was intentional. The manna was daily. The cloud moved slowly enough to follow. For the Liminal Pilgrim, the wilderness is not a detour from the story — it is the story. Formation takes time. The Jordan will part. But not before you have learned to live on manna.",
      reflectivePrompts: [
        { factor: "visibility", prompt: "Your Visibility score reflects how exposed your shame feels. The wilderness stripped the Israelites of the visible markers of identity they had in Egypt — their social position, their productivity, their knowable place. What Egyptian 'markers' have you lost or are losing? How are you relating to their absence?" },
        { factor: "basis",      prompt: "Your Basis score reflects what you are drawing your worth from. In the wilderness, Israel was taught to live on manna — a provision that could not be stored, hoarded, or controlled. It came daily. What would it mean to receive your sense of worth on a daily basis, rather than trying to accumulate a supply that would make you feel permanently secure?" },
        { factor: "audience",   prompt: "Your Audience score reflects how the witness of others shapes your shame. The Israelites grumbled in community — their wilderness shame was a collective experience. Who are the companions of your wilderness? Are you walking it alone, or have you allowed others to be present in the in-between place with you?" },
      ],
    },
    scriptures: [
      { ref: "Isaiah 43:18–19",      text: "Forget the former things; do not dwell on the past. See, I am doing a new thing! Now it springs up; do you not perceive it?" },
      { ref: "Philippians 3:13–14",  text: "Forgetting what is behind and straining toward what is ahead, I press on toward the goal to win the prize for which God has called me heavenward in Christ Jesus." },
      { ref: "Hebrews 12:1–2",       text: "Let us run with perseverance the race marked out for us, fixing our eyes on Jesus, the pioneer and perfecter of faith." },
      { ref: "Lamentations 3:22–23", text: "Because of the LORD's great love we are not consumed, for his compassions never fail. They are new every morning; great is your faithfulness." },
    ],
    practice: "Journal one paragraph: 'The shame I am leaving behind — and the identity I am walking toward.' Read it aloud as a declaration of direction, not arrival.",
    resourceLibrary: {
      wordStudies: [
        { word: "מִדְבָּר (Midbar)", pronunciation: "mid-bar", definition: "The Hebrew word for wilderness. Its root is דָּבַר (davar), meaning 'word' or 'speech.' The wilderness — mid-bar — can be read as 'the place where the Word speaks.' What looks like emptiness is, in the Hebrew imagination, the acoustically ideal environment to hear God's voice without the competing noise of Egypt.", significance: "For the Liminal Pilgrim, the wilderness is not a place of divine absence but of divine speech. The disorientation of the in-between is also the condition for hearing something that the busyness of the settled life drowns out." },
        { word: "מָן (Man / Manna)", pronunciation: "man", definition: "The word manna comes from the Hebrew question מָן הוּא — 'What is it?' It is the bread of question marks, of uncertainty, of daily dependence. It could not be stored. It came each morning. It was exactly enough for the day.", significance: "For the Pilgrim who is anxious about the future — who wants to know they will be all right before they can rest — manna is God's curriculum in daily trust. Sufficiency is a daily practice, not a permanent achievement." },
      ],
      weeklyLiturgy: {
        title: "Liturgy of the Daily Walker",
        basisNote: "Your Basis score suggests you may be seeking a foundation that feels more permanent than this season allows. This liturgy practises receiving daily rather than accumulating.",
        morning: "Lord of the wilderness road, I do not know the full length of this journey. I receive today's manna — today's grace, today's identity, today's sufficient portion. I do not need the full map. I need the next step and Your presence for the walking of it. I take it.",
        midday: "I am between the old and the new. I resist the pull back to Egypt — to what was familiar, even if it was bondage. I resist the anxiety of the Jordan not yet crossed. I am exactly where You have placed me. The cloud has not moved without me. I walk.",
        evening: "Tonight I review not what I accomplished, but where the Presence led me. I release what I tried to carry that was not mine to carry today. I rest in the wilderness, which is not abandonment but classroom. Tomorrow's manna will arrive. I do not need to collect tonight.",
      },
    },
    leviNote: null,
  },

  // ── THE RESTORED COVENANT-BEARER ──────────────────────────
  bearer: {
    key: "bearer", name: "The Restored Covenant-Bearer", icon: "✨",
    tagline: "Shame exchanged for a double portion",
    color: "#9A7010", soft: "#FBF6E8", border: "#E8D890",
    description: "You have walked through the fire and found that you were not consumed. The shame that once defined you has been transformed — not erased, but redeemed — into a source of compassion, authority, and testimony. You bear the marks of the journey, and those very marks are now your message. Like Joseph, what was meant to destroy you has been woven into provision for others. You are living proof that the arc of grace bends toward glory.",
    journey: "Your path is no longer simply away from shame but through it toward others. You are called not just to receive healing but to carry it. Your story — the real one, with all its wounds and wonder — is a garment of praise that others need to see worn with dignity. You are not done. You are a beginning for someone else.",
    guidedJourney: {
      arcTitle: "The Levi Arc: From Scattered Violence to Stationed Blessing",
      arcPassages: [
        { ref: "Genesis 49:5–7",     label: "The Scattering", text: "Simeon and Levi are brothers — their swords are weapons of violence… Cursed be their anger, so fierce, and their fury, so cruel! I will scatter them in Jacob and disperse them in Israel." },
        { ref: "Exodus 32:26–29",    label: "The Turning",    text: "Moses stood at the entrance to the camp and said, 'Whoever is for the LORD, come to me.' And all the Levites rallied to him… Moses said, 'You have been set apart to the LORD today, for you were against your own sons and brothers, and he has blessed you this day.'" },
        { ref: "Deuteronomy 33:8–10", label: "The Blessing",  text: "About Levi he said: 'Your Thummim and Urim belong to your faithful servant… He teaches your precepts to Jacob and your law to Israel. He offers incense before you and whole burnt offerings on your altar.'" },
      ],
      arcNarrative: "Levi's arc is one of the most dramatic reversals in the Hebrew canon. In Genesis 49, Jacob curses Levi by name for the violence of Shechem — the tribe will be scattered, dispersed, denied land. It reads as permanent shame inscribed into tribal identity. But between Genesis 49 and Deuteronomy 33, something transforms. At the golden calf crisis, when all of Israel has broken covenant, the Levites are the ones who cross over to stand with the LORD — even against their own families. The very intensity that once made them dangerous becomes, when submitted to God's purpose, the force of their priestly devotion. By Deuteronomy 33, Moses blesses the tribe he once named cursed: they carry the Urim and Thummim, they teach the law, they stand before the altar. Scattered becomes stationed. The wound becomes the qualification.",
      reflectivePrompts: [
        { factor: "basis",      prompt: "Your Basis score reflects that your covering is increasingly grounded in the Divine. Levi's zeal was the same capacity before and after his turning — only the source changed. What is the quality in you that, when grounded in self, caused harm or shame, but when surrendered to God, becomes a form of strength or ministry?" },
        { factor: "visibility", prompt: "Your Visibility score reflects a high degree of exposure — you are willing to be seen even in places of cost. The Levites crossed the camp in full view of all Israel. Where in your life is God calling you to make your turning visible — to bear your redeemed story not in private but before others who are still in the wilderness of theirs?" },
        { factor: "audience",   prompt: "Your Audience score reflects the communal dimension of your shame and restoration. Levi was scattered among the tribes — present everywhere, belonging nowhere exclusively, yet serving all. How might your own experience of shame-turned-testimony allow you to minister across different communities, rather than being rooted in just one?" },
      ],
    },
    scriptures: [
      { ref: "Isaiah 61:7",        text: "Instead of your shame you will receive a double portion, and instead of disgrace you will rejoice in your inheritance." },
      { ref: "Romans 8:28",        text: "And we know that in all things God works for the good of those who love him, who have been called according to his purpose." },
      { ref: "2 Corinthians 1:4",  text: "He comforts us in all our troubles, so that we can comfort those in any trouble with the comfort we ourselves receive from God." },
      { ref: "Revelation 12:11",   text: "They triumphed over him by the blood of the Lamb and by the word of their testimony." },
    ],
    practice: "Share one piece of your redeemed story with someone who needs it this week. Your testimony is not your past — it is your past held inside the hands of God.",
    resourceLibrary: {
      wordStudies: [
        { word: "כָּבוֹד (Kavod)", pronunciation: "kā-vōd", definition: "Translated 'glory,' kavod's root is 'weight' or 'heaviness.' The Restored Bearer carries kavod — a gravitas that comes not from the absence of wound but from the wound's redemption. The High Priest bore the names of the twelve tribes on his breastplate as he entered the Holy of Holies — he carried the weight of others' stories into the presence of God.", significance: "For the Bearer, kavod is not about impressive display but about becoming someone whose presence carries something substantial — whose redeemed story has enough weight to anchor others who are still being tossed." },
        { word: "עֵדוּת (Edut)", pronunciation: "ay-doot", definition: "Testimony or witness. The word used in Revelation 12:11 — 'the word of their testimony' — echoes the Hebrew edut, which was also the word for the tablets of the Law kept in the Ark. To bear edut is to carry the record of encounter — not a polished performance, but the truthful account of what God has done in the place of your specific shame.", significance: "Your edut is not your worst moment — it is your worst moment held inside the covenant faithfulness of God. The Bearer's calling is to speak edut with clarity and courage, because someone else's freedom is waiting on the other side of your honesty." },
      ],
      weeklyLiturgy: {
        title: "Liturgy of the Bearer",
        basisNote: "Your Basis score reflects deep Divine grounding. This liturgy is not about receiving but about carrying — stewarding the testimony entrusted to you.",
        morning: "Lord of the double portion, I receive today not only for myself but for those I will encounter. Make me aware of where my redeemed story intersects someone else's unredeemed shame. Give me words that are honest rather than polished, present rather than performed. I am a carrier, not a curator.",
        midday: "In this moment, I acknowledge both the wound and the wonder. I do not minimise the cost of the journey, nor exaggerate the distance I have come. I stand in the truth of what You have done. I am available to be used as a point of contact between Your grace and someone else's need.",
        evening: "Tonight I give thanks for the specific shape of my story — including the parts I once wished were different. They are not liabilities. They are the particular form of my edut. I offer them again to You, for Your purposes, in the lives of others I have not yet met. Nothing was wasted.",
      },
    },
    leviNote: "Your responses reflect what Scripture calls the Levi path — a high degree of Divine grounding (Basis) combined with full exposure (Visibility). This is the priestly arc: bearing the Name into the most exposed places without dissolution. Numbers 8:19 · Malachi 2:5",
  },
};

// ─────────────────────────────────────────────────────────────
//  DOE SCORING ENGINE
// ─────────────────────────────────────────────────────────────

function applyScore(raw, isReverse) { return isReverse ? 6 - raw : raw; }

function scaleToDoE(mean, doeMin, doeMax) {
  return +(doeMin + ((mean - 1) / 4) * (doeMax - doeMin)).toFixed(3);
}

function computeFactorStats(answers) {
  const stats = {};
  FACTORS.forEach((f) => {
    const scored = f.questions
      .map((q) => (answers[q.id] != null ? applyScore(answers[q.id], q.reverse) : null))
      .filter((v) => v !== null);
    if (!scored.length) { stats[f.key] = null; return; }
    const n = scored.length;
    const mean = scored.reduce((a, b) => a + b, 0) / n;
    const variance = scored.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
    stats[f.key] = { raw: scored, n, mean: +mean.toFixed(3), variance: +variance.toFixed(3), std: +Math.sqrt(variance).toFixed(3), doeLevel: scaleToDoE(mean, f.doeRange[0], f.doeRange[1]), doeMin: f.doeRange[0], doeMax: f.doeRange[1] };
  });
  return stats;
}

function determineArchetype(stats) {
  if (!stats.audience || !stats.basis || !stats.visibility || !stats.intent) return null;
  const A = stats.audience.doeLevel, B = stats.basis.doeLevel, V = stats.visibility.doeLevel, I = stats.intent.doeLevel;
  const leviPath = B >= 2.6 && V >= 2.6;
  const profiles = { hider: { A:1.2,B:1.5,V:1.2,I:1.2 }, striver: { A:2.0,B:1.3,V:2.0,I:1.7 }, outcast: { A:2.8,B:1.4,V:1.5,I:1.2 }, pilgrim: { A:2.0,B:2.0,V:2.0,I:1.5 }, bearer: { A:2.5,B:2.8,V:2.8,I:1.8 } };
  const W = { A:1.0, B:1.4, V:1.2, I:0.8 };
  const distances = Object.entries(profiles).map(([key,p]) => ({ key, dist: W.A*(A-p.A)**2+W.B*(B-p.B)**2+W.V*(V-p.V)**2+W.I*(I-p.I)**2 })).sort((a,b) => a.dist-b.dist);
  const intentNorm = 1 + ((I-1)/(2-1))*2;
  const composite = +((A+B+V+intentNorm)/4).toFixed(3);
  return { primary: distances[0].key, secondary: distances[1].key, distances, leviPath, composite };
}

function buildReplicate(answers, factorStats, archResult) {
  return { sessionId: Math.random().toString(36).slice(2,10), timestamp: new Date().toISOString(), date: new Date().toISOString().split("T")[0], rawAnswers: answers, factors: factorStats, composite: archResult?.composite??null, leviPath: archResult?.leviPath??false, archetype: archResult?.primary??null, archetypeSecondary: archResult?.secondary??null };
}

function persistReplicate(rep) {
  try { const arr = JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]"); arr.push(rep); localStorage.setItem(STORAGE_KEY,JSON.stringify(arr)); } catch(_) {}
}

// ─────────────────────────────────────────────────────────────
//  DESIGN TOKENS
// ─────────────────────────────────────────────────────────────

const T = { bg:"#F7F4F0", surface:"#FFFFFF", textDark:"#352A3B", textMid:"#5E5468", textSoft:"#9A8FA8", accent:"#6B4FA0", accentMid:"#9B7DAB", accentSoft:"#EDE8F6", border:"#E4DCF0", borderSoft:"#F0EBF8", goldSoft:"#FBF6E8", shadow:"rgba(80,60,110,0.07)" };

// ─────────────────────────────────────────────────────────────
//  LIKERT ROW
// ─────────────────────────────────────────────────────────────

function LikertRow({ questionId, value, onChange }) {
  return (
    <div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:4, marginBottom:10 }}>
        {LIKERT_LABELS.map((l) => (
          <div key={l.value} style={{ textAlign:"center", fontSize:10, lineHeight:1.3, color:value===l.value?T.accent:T.textSoft, fontFamily:"Georgia,serif", transition:"color 0.2s" }}>{l.long}</div>
        ))}
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:4, position:"relative" }}>
        <div style={{ position:"absolute", top:"50%", left:"10%", right:"10%", height:2, background:T.border, transform:"translateY(-50%)", zIndex:0, borderRadius:1 }} />
        {LIKERT_LABELS.map((l) => {
          const active = value === l.value;
          return (
            <button key={l.value} onClick={() => onChange(questionId, l.value)} aria-label={l.long}
              style={{ position:"relative", zIndex:1, width:"100%", aspectRatio:"1", maxWidth:52, margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"center", borderRadius:"50%", border:`2px solid ${active?T.accent:T.border}`, background:active?`linear-gradient(135deg,${T.accent},${T.accentMid})`:T.surface, cursor:"pointer", boxShadow:active?"0 2px 14px rgba(107,79,160,0.32)":"none", transition:"all 0.18s ease" }}
              onMouseOver={(e) => { if(!active){e.currentTarget.style.background=T.accentSoft;e.currentTarget.style.borderColor=T.accentMid;}}}
              onMouseOut={(e)  => { if(!active){e.currentTarget.style.background=T.surface;e.currentTarget.style.borderColor=T.border;}}}
            >
              {active ? <span style={{ width:10, height:10, borderRadius:"50%", background:"#FFF", display:"block" }} /> : <span style={{ fontSize:12, color:T.textSoft, fontFamily:"Georgia,serif", fontWeight:700 }}>{l.value}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  QUESTION CARD
// ─────────────────────────────────────────────────────────────

function QuestionCard({ question, value, onChange, index }) {
  return (
    <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:"28px 26px", boxShadow:`0 3px 18px ${T.shadow}` }}>
      <div style={{ fontSize:10, letterSpacing:3, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:16 }}>Question {index+1} of {ALL_QUESTIONS.length}</div>
      <p style={{ fontSize:"clamp(14px,2.5vw,17px)", lineHeight:1.8, color:T.textDark, fontFamily:"Georgia,serif", fontStyle:"italic", marginBottom:30 }}>"{question.text}"</p>
      <LikertRow questionId={question.id} value={value} onChange={onChange} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  FACTOR TRANSITION
// ─────────────────────────────────────────────────────────────

function FactorTransition({ factor, onContinue }) {
  const [vis, setVis] = useState(false);
  useEffect(() => { setTimeout(() => setVis(true), 60); }, []);
  return (
    <div style={{ opacity:vis?1:0, transform:vis?"translateY(0)":"translateY(14px)", transition:"all 0.5s ease" }}>
      <div style={{ background:T.surface, borderTop:`3px solid ${T.accent}`, border:`1px solid ${T.border}`, borderRadius:16, padding:"44px 32px", textAlign:"center", boxShadow:`0 4px 26px ${T.shadow}` }}>
        <div style={{ fontSize:36, marginBottom:14 }}>{factor.icon}</div>
        <div style={{ fontSize:10, letterSpacing:3, textTransform:"uppercase", color:T.accentMid, fontFamily:"Georgia,serif", marginBottom:8 }}>{factor.heb} · {factor.label}</div>
        <h2 style={{ fontFamily:"Georgia,serif", fontSize:"clamp(18px,4vw,24px)", color:T.textDark, fontWeight:700, marginBottom:6 }}>{factor.phase}</h2>
        <p style={{ fontStyle:"italic", color:T.textSoft, fontSize:14, fontFamily:"Georgia,serif", marginBottom:22 }}>{factor.phaseSub}</p>
        <div style={{ width:40, height:1, background:`linear-gradient(to right,transparent,${T.accent},transparent)`, margin:"0 auto 22px" }} />
        <p style={{ fontSize:14, lineHeight:1.85, color:T.textMid, fontFamily:"Georgia,serif", maxWidth:460, margin:"0 auto 34px" }}>{factor.intro}</p>
        <button onClick={onContinue} style={{ background:`linear-gradient(135deg,${T.accent},${T.accentMid})`, color:"#FFF", border:"none", borderRadius:10, padding:"13px 46px", fontSize:11, letterSpacing:2, textTransform:"uppercase", cursor:"pointer", fontFamily:"Georgia,serif", boxShadow:"0 4px 18px rgba(107,79,160,0.28)", transition:"box-shadow 0.2s" }} onMouseOver={(e)=>e.currentTarget.style.boxShadow="0 6px 26px rgba(107,79,160,0.42)"} onMouseOut={(e)=>e.currentTarget.style.boxShadow="0 4px 18px rgba(107,79,160,0.28)"}>Continue →</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  PROGRESS BAR
// ─────────────────────────────────────────────────────────────

const answers_ref = { current: {} };

function ProgressBar({ answered, total }) {
  const pct = Math.round((answered / total) * 100);
  return (
    <div style={{ marginBottom:30 }}>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:T.textSoft, fontFamily:"Georgia,serif", letterSpacing:1, marginBottom:8 }}>
        <span style={{ textTransform:"uppercase", letterSpacing:2 }}>Progress</span>
        <span>{pct}%</span>
      </div>
      <div style={{ height:4, background:T.borderSoft, borderRadius:4, overflow:"hidden" }}>
        <div style={{ height:"100%", width:`${pct}%`, background:`linear-gradient(to right,${T.accent},${T.accentMid})`, borderRadius:4, transition:"width 0.5s ease" }} />
      </div>
      <div style={{ display:"flex", justifyContent:"space-around", marginTop:10 }}>
        {FACTORS.map((f) => {
          const done = f.questions.every((q) => answers_ref.current?.[q.id] != null);
          return (
            <div key={f.key} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
              <div style={{ width:8, height:8, borderRadius:"50%", background:done?T.accent:T.border, transition:"background 0.4s" }} />
              <span style={{ fontSize:9, color:done?T.accent:T.textSoft, fontFamily:"Georgia,serif", letterSpacing:1, textTransform:"uppercase" }}>{f.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  SHARED ACCORDION
// ─────────────────────────────────────────────────────────────

function Accordion({ items, color, soft, border, renderTrigger, renderContent }) {
  const [open, setOpen] = useState(null);
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
      {items.map((item, i) => (
        <div key={i} style={{ borderRadius:8, overflow:"hidden", border:`1px solid ${open===i?border:T.border}`, transition:"border-color 0.2s" }}>
          <button onClick={() => setOpen(open===i?null:i)} style={{ width:"100%", textAlign:"left", background:open===i?soft:T.borderSoft, padding:"13px 18px", border:"none", cursor:"pointer", display:"flex", justifyContent:"space-between", alignItems:"center", transition:"background 0.2s" }} onMouseOver={(e)=>{ if(open!==i)e.currentTarget.style.background=T.accentSoft; }} onMouseOut={(e)=>{ if(open!==i)e.currentTarget.style.background=T.borderSoft; }}>
            {renderTrigger(item, i, open===i)}
            <span style={{ color, fontSize:20, lineHeight:1, display:"inline-block", transform:open===i?"rotate(90deg)":"none", transition:"transform 0.2s" }}>›</span>
          </button>
          {open===i && (
            <div style={{ padding:"16px 20px", background:soft, borderTop:`1px solid ${border}`, animation:"fadeSlide 0.25s ease" }}>
              {renderContent(item, i)}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  GUIDED JOURNEY SECTION
// ─────────────────────────────────────────────────────────────

function GuidedJourneySection({ archetype }) {
  const { guidedJourney: gj, color, soft, border } = archetype;
  const [openPassage, setOpenPassage] = useState(null);
  const [openPrompt,  setOpenPrompt]  = useState(null);

  return (
    <div style={{ marginBottom:24 }}>
      {/* Section header */}
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:20 }}>
        <div style={{ width:3, height:36, background:color, borderRadius:2, flexShrink:0 }} />
        <div>
          <div style={{ fontSize:10, letterSpacing:3, textTransform:"uppercase", color, fontFamily:"Georgia,serif", marginBottom:3 }}>Guided Journey</div>
          <h3 style={{ fontFamily:"Georgia,serif", fontSize:16, color:T.textDark, fontWeight:700 }}>{gj.arcTitle}</h3>
        </div>
      </div>

      {/* Central Arc Passages */}
      <div style={{ marginBottom:20 }}>
        <div style={{ fontSize:10, letterSpacing:2, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:12 }}>Central Arc Passages</div>
        <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
          {gj.arcPassages.map((p, i) => {
            const isOpen = openPassage === i;
            return (
              <div key={i} style={{ borderRadius:8, overflow:"hidden", border:`1px solid ${isOpen?border:T.border}`, transition:"border-color 0.2s" }}>
                <button onClick={() => setOpenPassage(isOpen?null:i)} style={{ width:"100%", textAlign:"left", background:isOpen?soft:T.borderSoft, padding:"12px 16px", border:"none", cursor:"pointer", display:"flex", justifyContent:"space-between", alignItems:"center", transition:"background 0.2s" }} onMouseOver={(e)=>{ if(!isOpen)e.currentTarget.style.background=T.accentSoft; }} onMouseOut={(e)=>{ if(!isOpen)e.currentTarget.style.background=T.borderSoft; }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <span style={{ fontSize:10, fontFamily:"Georgia,serif", color:T.textSoft, letterSpacing:1 }}>{String(i+1).padStart(2,"0")}</span>
                    <span style={{ fontFamily:"Georgia,serif", fontSize:13, color, fontWeight:700 }}>{p.ref}</span>
                    <span style={{ fontSize:11, fontStyle:"italic", color:T.textSoft, fontFamily:"Georgia,serif" }}>— {p.label}</span>
                  </div>
                  <span style={{ color, fontSize:20, display:"inline-block", transform:isOpen?"rotate(90deg)":"none", transition:"transform 0.2s" }}>›</span>
                </button>
                {isOpen && (
                  <div style={{ padding:"16px 20px", background:soft, borderTop:`1px solid ${border}`, animation:"fadeSlide 0.25s ease" }}>
                    <p style={{ fontStyle:"italic", fontSize:14, lineHeight:1.9, color:T.textMid, fontFamily:"Georgia,serif" }}>"{p.text}"</p>
                    <p style={{ fontSize:11, color, fontFamily:"Georgia,serif", marginTop:8, textAlign:"right" }}>— {p.ref}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Arc Narrative */}
      <div style={{ background:soft, borderRadius:10, padding:"18px 20px", borderLeft:`3px solid ${color}`, marginBottom:20 }}>
        <div style={{ fontSize:10, letterSpacing:2, textTransform:"uppercase", color, fontFamily:"Georgia,serif", marginBottom:10 }}>Reading the Arc</div>
        <p style={{ fontSize:14, lineHeight:1.95, color:T.textMid, fontFamily:"Georgia,serif" }}>{gj.arcNarrative}</p>
      </div>

      {/* Reflective Prompts */}
      <div>
        <div style={{ fontSize:10, letterSpacing:2, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:12 }}>Socratic Reflective Prompts</div>
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {gj.reflectivePrompts.map((rp, i) => {
            const isOpen = openPrompt === i;
            return (
              <div key={i} style={{ borderRadius:10, overflow:"hidden", border:`1px solid ${isOpen?border:T.border}`, transition:"border-color 0.2s" }}>
                <button onClick={() => setOpenPrompt(isOpen?null:i)} style={{ width:"100%", textAlign:"left", background:isOpen?soft:"#FAFAF8", padding:"14px 18px", border:"none", cursor:"pointer", display:"flex", justifyContent:"space-between", alignItems:"center", gap:12, transition:"background 0.2s" }} onMouseOver={(e)=>{ if(!isOpen)e.currentTarget.style.background=T.accentSoft; }} onMouseOut={(e)=>{ if(!isOpen)e.currentTarget.style.background="#FAFAF8"; }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <span style={{ width:24, height:24, borderRadius:"50%", background:isOpen?color:T.border, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, transition:"background 0.2s" }}>
                      <span style={{ fontSize:11, color:isOpen?"#FFF":T.textSoft, fontFamily:"Georgia,serif", fontWeight:700 }}>{i+1}</span>
                    </span>
                    <span style={{ fontSize:13, color:T.textMid, fontFamily:"Georgia,serif", fontStyle:"italic" }}>
                      Reflecting on your <strong style={{ color }}>{FACTOR_LABEL[rp.factor]}</strong> score…
                    </span>
                  </div>
                  <span style={{ color, fontSize:20, flexShrink:0, display:"inline-block", transform:isOpen?"rotate(90deg)":"none", transition:"transform 0.2s" }}>›</span>
                </button>
                {isOpen && (
                  <div style={{ padding:"16px 20px 18px", background:soft, borderTop:`1px solid ${border}`, animation:"fadeSlide 0.25s ease" }}>
                    <p style={{ fontSize:14, lineHeight:1.9, color:T.textMid, fontFamily:"Georgia,serif" }}>{rp.prompt}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  RESOURCE LIBRARY SECTION
// ─────────────────────────────────────────────────────────────

function ResourceLibrarySection({ archetype }) {
  const { resourceLibrary: rl, color, soft, border } = archetype;
  const [libOpen,      setLibOpen]      = useState(false);
  const [openWord,     setOpenWord]     = useState(null);
  const [liturgyOpen,  setLiturgyOpen]  = useState(false);

  return (
    <div style={{ marginTop:8 }}>
      <button onClick={() => setLibOpen(!libOpen)} style={{ width:"100%", textAlign:"left", background:libOpen?soft:T.borderSoft, border:`1px solid ${libOpen?border:T.border}`, borderRadius:10, padding:"16px 20px", cursor:"pointer", display:"flex", justifyContent:"space-between", alignItems:"center", transition:"all 0.2s" }} onMouseOver={(e)=>{ if(!libOpen)e.currentTarget.style.background=T.accentSoft; }} onMouseOut={(e)=>{ if(!libOpen)e.currentTarget.style.background=T.borderSoft; }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:18 }}>📚</span>
          <div>
            <div style={{ fontFamily:"Georgia,serif", fontSize:13, color:T.textDark, fontWeight:700 }}>Resource Library</div>
            <div style={{ fontSize:11, fontStyle:"italic", color:T.textSoft, fontFamily:"Georgia,serif" }}>Hebrew word studies & weekly liturgy</div>
          </div>
        </div>
        <span style={{ color:T.textSoft, fontSize:20, display:"inline-block", transform:libOpen?"rotate(90deg)":"none", transition:"transform 0.2s" }}>›</span>
      </button>

      {libOpen && (
        <div style={{ border:`1px solid ${border}`, borderTop:"none", borderRadius:"0 0 10px 10px", padding:"24px 20px", background:T.surface, animation:"fadeSlide 0.3s ease" }}>

          {/* ── Hebrew Word Studies ── */}
          <div style={{ marginBottom:28 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
              <span style={{ fontSize:16 }}>🔤</span>
              <div style={{ fontSize:10, letterSpacing:3, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif" }}>Hebrew Word Studies</div>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {rl.wordStudies.map((ws, i) => {
                const isOpen = openWord === i;
                return (
                  <div key={i} style={{ borderRadius:8, overflow:"hidden", border:`1px solid ${isOpen?border:T.border}`, transition:"border-color 0.2s" }}>
                    <button onClick={() => setOpenWord(isOpen?null:i)} style={{ width:"100%", textAlign:"left", background:isOpen?soft:T.borderSoft, padding:"14px 18px", border:"none", cursor:"pointer", display:"flex", justifyContent:"space-between", alignItems:"center", transition:"background 0.2s" }} onMouseOver={(e)=>{ if(!isOpen)e.currentTarget.style.background=T.accentSoft; }} onMouseOut={(e)=>{ if(!isOpen)e.currentTarget.style.background=T.borderSoft; }}>
                      <div>
                        <span style={{ fontFamily:"Georgia,serif", fontSize:14, color, fontWeight:700 }}>{ws.word}</span>
                        <span style={{ fontSize:12, color:T.textSoft, fontFamily:"Georgia,serif", fontStyle:"italic", marginLeft:8 }}>/{ws.pronunciation}/</span>
                      </div>
                      <span style={{ color, fontSize:20, display:"inline-block", transform:isOpen?"rotate(90deg)":"none", transition:"transform 0.2s" }}>›</span>
                    </button>
                    {isOpen && (
                      <div style={{ padding:"16px 20px", background:soft, borderTop:`1px solid ${border}`, animation:"fadeSlide 0.25s ease" }}>
                        <p style={{ fontSize:14, lineHeight:1.9, color:T.textMid, fontFamily:"Georgia,serif", marginBottom:14 }}>{ws.definition}</p>
                        <div style={{ borderTop:`1px solid ${border}`, paddingTop:12 }}>
                          <div style={{ fontSize:10, letterSpacing:2, textTransform:"uppercase", color, fontFamily:"Georgia,serif", marginBottom:6 }}>For This Archetype</div>
                          <p style={{ fontSize:13, lineHeight:1.8, color:T.textMid, fontFamily:"Georgia,serif", fontStyle:"italic" }}>{ws.significance}</p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Weekly Liturgy ── */}
          <div>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
              <span style={{ fontSize:16 }}>🕯️</span>
              <div style={{ fontSize:10, letterSpacing:3, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif" }}>Weekly Liturgy</div>
            </div>
            <div style={{ background:soft, borderRadius:10, padding:"16px 20px", border:`1px solid ${border}`, marginBottom:12 }}>
              <div style={{ fontFamily:"Georgia,serif", fontSize:15, color, fontWeight:700, marginBottom:4 }}>{rl.weeklyLiturgy.title}</div>
              <p style={{ fontSize:12, fontStyle:"italic", color:T.textSoft, fontFamily:"Georgia,serif", lineHeight:1.65 }}>{rl.weeklyLiturgy.basisNote}</p>
            </div>
            <button onClick={() => setLiturgyOpen(!liturgyOpen)} style={{ width:"100%", textAlign:"left", background:liturgyOpen?soft:T.borderSoft, border:`1px solid ${liturgyOpen?border:T.border}`, borderRadius:8, padding:"12px 16px", cursor:"pointer", display:"flex", justifyContent:"space-between", alignItems:"center", transition:"all 0.2s" }} onMouseOver={(e)=>{ if(!liturgyOpen)e.currentTarget.style.background=T.accentSoft; }} onMouseOut={(e)=>{ if(!liturgyOpen)e.currentTarget.style.background=T.borderSoft; }}>
              <span style={{ fontFamily:"Georgia,serif", fontSize:13, color, fontWeight:700 }}>Open Daily Liturgy</span>
              <span style={{ color, fontSize:18, display:"inline-block", transform:liturgyOpen?"rotate(180deg)":"none", transition:"transform 0.2s" }}>⌄</span>
            </button>
            {liturgyOpen && (
              <div style={{ padding:"0 4px", animation:"fadeSlide 0.3s ease" }}>
                {[{ label:"🌄 Morning", text:rl.weeklyLiturgy.morning }, { label:"☀️ Midday", text:rl.weeklyLiturgy.midday }, { label:"🌙 Evening", text:rl.weeklyLiturgy.evening }].map((part, i) => (
                  <div key={i} style={{ marginTop:10, background:soft, borderRadius:8, padding:"16px 18px", borderLeft:`3px solid ${color}` }}>
                    <div style={{ fontSize:11, letterSpacing:2, textTransform:"uppercase", color, fontFamily:"Georgia,serif", marginBottom:10 }}>{part.label}</div>
                    <p style={{ fontSize:14, lineHeight:1.9, color:T.textMid, fontFamily:"Georgia,serif", fontStyle:"italic" }}>{part.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ANALYST PANEL  (hidden modal — gear icon or ⌘⌥A)
// ─────────────────────────────────────────────────────────────

function AnalystPanel({ onClose }) {
  const [replicates, setReplicates] = useState([]);
  useEffect(() => {
    try { setReplicates(JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]")); } catch { setReplicates([]); }
  }, []);

  const archetypeCounts = replicates.reduce((acc, r) => { if(r.archetype) acc[r.archetype]=(acc[r.archetype]||0)+1; return acc; }, {});
  const avgComposite = replicates.length ? (replicates.reduce((a,r)=>a+(r.composite||0),0)/replicates.length).toFixed(2) : "—";

  const handleClear = () => {
    if (window.confirm("Permanently delete all stored replicates? This cannot be undone.")) { clearReplicates(); setReplicates([]); }
  };

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(30,20,45,0.55)", zIndex:999, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }} onClick={(e) => { if(e.target===e.currentTarget)onClose(); }}>
      <div style={{ background:T.surface, borderRadius:16, padding:"32px 28px", maxWidth:560, width:"100%", maxHeight:"85vh", overflowY:"auto", boxShadow:"0 16px 64px rgba(30,20,45,0.28)", border:`1px solid ${T.border}`, animation:"rise 0.3s ease" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:24 }}>
          <div>
            <div style={{ fontSize:10, letterSpacing:3, textTransform:"uppercase", color:T.accent, fontFamily:"Georgia,serif", marginBottom:6 }}>⚙ Analyst Mode</div>
            <h2 style={{ fontFamily:"Georgia,serif", fontSize:20, color:T.textDark, fontWeight:700 }}>DOE Replicate Data</h2>
            <p style={{ fontSize:12, color:T.textSoft, fontFamily:"Georgia,serif", marginTop:4 }}>Stored locally in this browser. Not visible to participants.</p>
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none", fontSize:22, cursor:"pointer", color:T.textSoft, padding:"0 4px", lineHeight:1 }}>✕</button>
        </div>

        {/* Summary stats */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:24 }}>
          {[{ label:"Total Sessions", value:replicates.length }, { label:"Levi Path", value:replicates.filter(r=>r.leviPath).length }, { label:"Avg Composite", value:avgComposite }].map((s) => (
            <div key={s.label} style={{ background:T.accentSoft, borderRadius:8, padding:"14px 12px", textAlign:"center", border:`1px solid ${T.border}` }}>
              <div style={{ fontFamily:"Georgia,serif", fontSize:22, color:T.accent, fontWeight:700 }}>{s.value}</div>
              <div style={{ fontSize:10, color:T.textSoft, letterSpacing:1, textTransform:"uppercase", marginTop:4, fontFamily:"Georgia,serif" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Archetype distribution */}
        {replicates.length > 0 && (
          <div style={{ marginBottom:24 }}>
            <div style={{ fontSize:10, letterSpacing:2, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:12 }}>Archetype Distribution</div>
            {Object.entries(ARCHETYPES).map(([key,arch]) => {
              const count = archetypeCounts[key]||0;
              const pct   = replicates.length ? Math.round((count/replicates.length)*100) : 0;
              return (
                <div key={key} style={{ marginBottom:10 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, fontFamily:"Georgia,serif", marginBottom:4 }}>
                    <span style={{ color:T.textMid }}>{arch.icon} {arch.name}</span>
                    <span style={{ color:arch.color }}>{count} ({pct}%)</span>
                  </div>
                  <div style={{ height:5, background:T.borderSoft, borderRadius:3, overflow:"hidden" }}>
                    <div style={{ height:"100%", width:`${pct}%`, background:arch.color, borderRadius:3, transition:"width 0.6s ease" }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recent sessions */}
        {replicates.length > 0 && (
          <div style={{ marginBottom:24 }}>
            <div style={{ fontSize:10, letterSpacing:2, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:12 }}>Recent Sessions (last 5)</div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {[...replicates].reverse().slice(0,5).map((r,i) => {
                const arch = ARCHETYPES[r.archetype];
                return (
                  <div key={i} style={{ background:T.borderSoft, borderRadius:8, padding:"10px 14px", display:"flex", justifyContent:"space-between", alignItems:"center", border:`1px solid ${T.border}` }}>
                    <div>
                      <span style={{ fontSize:12, fontFamily:"Georgia,serif", color:arch?.color||T.textMid, fontWeight:700 }}>{arch?.icon} {arch?.name||r.archetype}</span>
                      <div style={{ fontSize:10, color:T.textSoft, fontFamily:"Georgia,serif", marginTop:2 }}>{r.date} · {r.sessionId}</div>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <div style={{ fontSize:13, fontFamily:"Georgia,serif", color:T.accent }}>{r.composite?.toFixed(2)??"—"}</div>
                      <div style={{ fontSize:9, color:T.textSoft, fontFamily:"Georgia,serif" }}>composite</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Factor means summary */}
        {replicates.length > 0 && (
          <div style={{ marginBottom:24 }}>
            <div style={{ fontSize:10, letterSpacing:2, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:12 }}>Mean Factor DOE Levels (all sessions)</div>
            {FACTORS.map((f) => {
              const vals = replicates.map(r=>r.factors?.[f.key]?.doeLevel).filter(v=>v!=null);
              const avg  = vals.length ? (vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(2) : "—";
              const pct  = vals.length ? ((+avg-f.doeRange[0])/(f.doeRange[1]-f.doeRange[0]))*100 : 0;
              return (
                <div key={f.key} style={{ marginBottom:10 }}>
                  <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, fontFamily:"Georgia,serif", marginBottom:4 }}>
                    <span style={{ color:T.textMid }}>{f.icon} {f.label}</span>
                    <span style={{ color:T.accent }}>{avg} / {f.doeRange[1]}</span>
                  </div>
                  <div style={{ height:5, background:T.borderSoft, borderRadius:3, overflow:"hidden" }}>
                    <div style={{ height:"100%", width:`${pct}%`, background:T.accent, borderRadius:3, transition:"width 0.6s ease" }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Actions */}
        <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
          <button onClick={() => exportCSV()} disabled={replicates.length===0} style={{ flex:1, background:replicates.length>0?`linear-gradient(135deg,${T.accent},${T.accentMid})`:T.borderSoft, color:replicates.length>0?"#FFF":T.textSoft, border:"none", borderRadius:8, padding:"12px 20px", fontFamily:"Georgia,serif", fontSize:11, letterSpacing:2, textTransform:"uppercase", cursor:replicates.length>0?"pointer":"not-allowed", boxShadow:replicates.length>0?"0 3px 14px rgba(107,79,160,0.28)":"none", transition:"all 0.2s" }}>↓ Download CSV</button>
          <button onClick={handleClear} disabled={replicates.length===0} style={{ background:"none", border:"1px solid #C04040", borderRadius:8, padding:"12px 20px", fontFamily:"Georgia,serif", fontSize:11, letterSpacing:2, textTransform:"uppercase", color:replicates.length>0?"#C04040":T.textSoft, cursor:replicates.length>0?"pointer":"not-allowed", opacity:replicates.length>0?1:0.4, transition:"all 0.2s" }}>Clear Data</button>
        </div>
        {replicates.length===0 && <p style={{ textAlign:"center", fontSize:13, fontStyle:"italic", color:T.textSoft, fontFamily:"Georgia,serif", marginTop:16 }}>No replicates stored yet. Data appears here after participants complete the questionnaire.</p>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  SCRIPTURE ACCORDION  (result page supporting scriptures)
// ─────────────────────────────────────────────────────────────

function ScriptureAccordion({ scriptures, color, soft, border }) {
  const [open, setOpen] = useState(null);
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
      {scriptures.map((s, i) => (
        <div key={i} style={{ borderRadius:8, overflow:"hidden", border:`1px solid ${open===i?border:T.border}`, transition:"border-color 0.2s" }}>
          <button onClick={() => setOpen(open===i?null:i)} style={{ width:"100%", textAlign:"left", background:open===i?soft:T.borderSoft, padding:"13px 18px", border:"none", cursor:"pointer", display:"flex", justifyContent:"space-between", alignItems:"center", transition:"background 0.2s" }} onMouseOver={(e)=>{ if(open!==i)e.currentTarget.style.background=T.accentSoft; }} onMouseOut={(e)=>{ if(open!==i)e.currentTarget.style.background=T.borderSoft; }}>
            <span style={{ fontFamily:"Georgia,serif", fontSize:13, color, fontWeight:700 }}>{s.ref}</span>
            <span style={{ color, fontSize:20, lineHeight:1, display:"inline-block", transform:open===i?"rotate(90deg)":"none", transition:"transform 0.2s" }}>›</span>
          </button>
          {open===i && (
            <div style={{ padding:"16px 20px", background:soft, borderTop:`1px solid ${border}`, animation:"fadeSlide 0.25s ease" }}>
              <p style={{ fontStyle:"italic", fontSize:14, lineHeight:1.9, color:T.textMid, fontFamily:"Georgia,serif" }}>"{s.text}"</p>
              <p style={{ fontSize:11, color, fontFamily:"Georgia,serif", marginTop:10, textAlign:"right", letterSpacing:1 }}>— {s.ref}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  RESULT SCREEN
// ─────────────────────────────────────────────────────────────

function ResultScreen({ archResult, onRestart, onOpenAnalyst }) {
  const [vis, setVis]             = useState(false);
  const [analystClicks, setClicks] = useState(0);
  const clickTimer = useRef(null);
  useEffect(() => { setTimeout(() => setVis(true), 120); }, []);

  // Triple-click the footer ✦ to open analyst panel
  const handleFooterClick = () => {
    setClicks((n) => n + 1);
    clearTimeout(clickTimer.current);
    clickTimer.current = setTimeout(() => setClicks(0), 1200);
  };
  useEffect(() => { if (analystClicks >= 3) { setClicks(0); onOpenAnalyst(); } }, [analystClicks, onOpenAnalyst]);

  const primary  = ARCHETYPES[archResult.primary];
  const secondary = ARCHETYPES[archResult.secondary];
  const showLevi = archResult.leviPath && archResult.primary === "bearer";

  return (
    <div style={{ opacity:vis?1:0, transform:vis?"translateY(0)":"translateY(16px)", transition:"all 0.7s ease" }}>

      {/* Levi Banner */}
      {showLevi && (
        <div style={{ background:"linear-gradient(135deg,#EEF7EE,#EEF2F8)", border:"1px solid #A8C8B0", borderRadius:14, padding:"22px 24px", marginBottom:28, textAlign:"center", boxShadow:"0 0 28px rgba(100,170,120,0.1)" }}>
          <div style={{ fontSize:28, marginBottom:10 }}>✡️</div>
          <div style={{ fontSize:11, letterSpacing:3, textTransform:"uppercase", color:"#4A8A6A", fontFamily:"Georgia,serif", marginBottom:10 }}>The Levi Path</div>
          <p style={{ fontSize:14, fontStyle:"italic", color:T.textMid, lineHeight:1.8, fontFamily:"Georgia,serif", maxWidth:460, margin:"0 auto" }}>{primary.leviNote}</p>
        </div>
      )}

      {/* Hero */}
      <div style={{ textAlign:"center", marginBottom:32 }}>
        <div style={{ fontSize:56, marginBottom:16 }}>{primary.icon}</div>
        <div style={{ fontSize:10, letterSpacing:5, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:10 }}>Your Archetype</div>
        <h2 style={{ fontFamily:"Georgia,serif", fontSize:"clamp(22px,5vw,30px)", color:T.textDark, fontWeight:700, marginBottom:8 }}>{primary.name}</h2>
        <p style={{ fontStyle:"italic", color:primary.color, fontSize:15, fontFamily:"Georgia,serif" }}>"{primary.tagline}"</p>
        <div style={{ width:44, height:2, background:primary.color, margin:"18px auto 0", borderRadius:2 }} />
      </div>

      {/* Primary card */}
      <div style={{ background:T.surface, borderRadius:18, padding:"32px 28px", border:`1px solid ${primary.border}`, borderTop:`3px solid ${primary.color}`, marginBottom:20, boxShadow:"0 6px 32px rgba(80,60,110,0.08)" }}>

        <p style={{ fontSize:15, lineHeight:1.95, color:T.textMid, marginBottom:24, fontFamily:"Georgia,serif" }}>{primary.description}</p>

        <div style={{ background:primary.soft, borderRadius:10, padding:"20px 22px", marginBottom:28, borderLeft:`3px solid ${primary.color}` }}>
          <div style={{ fontSize:10, letterSpacing:3, textTransform:"uppercase", color:primary.color, fontFamily:"Georgia,serif", marginBottom:10 }}>Your Journey Forward</div>
          <p style={{ fontSize:14, lineHeight:1.9, color:T.textMid, fontFamily:"Georgia,serif" }}>{primary.journey}</p>
        </div>

        <div style={{ height:1, background:T.border, margin:"0 0 28px" }} />

        {/* Guided Journey */}
        <GuidedJourneySection archetype={primary} />

        <div style={{ height:1, background:T.border, margin:"28px 0" }} />

        {/* Supporting Scriptures */}
        <div style={{ marginBottom:26 }}>
          <div style={{ fontSize:10, letterSpacing:3, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:14 }}>Supporting Scriptures</div>
          <ScriptureAccordion scriptures={primary.scriptures} color={primary.color} soft={primary.soft} border={primary.border} />
        </div>

        <div style={{ height:1, background:T.border, margin:"0 0 24px" }} />

        {/* Practice */}
        <div style={{ background:T.borderSoft, borderRadius:10, padding:"18px 20px", border:`1px solid ${T.border}`, marginBottom:24 }}>
          <div style={{ fontSize:10, letterSpacing:3, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:10 }}>A Practice This Week</div>
          <p style={{ fontSize:14, lineHeight:1.9, color:T.textMid, fontStyle:"italic", fontFamily:"Georgia,serif" }}>{primary.practice}</p>
        </div>

        {/* Resource Library */}
        <ResourceLibrarySection archetype={primary} />
      </div>

      {/* Secondary resonance */}
      {secondary && secondary.key !== primary.key && (
        <div style={{ background:"#FAFAF8", borderRadius:14, padding:"26px 24px", border:`1px solid ${T.border}`, borderTop:`2px solid ${secondary.color}`, marginBottom:20 }}>
          <div style={{ fontSize:10, letterSpacing:3, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:16 }}>Secondary Resonance</div>
          <div style={{ display:"flex", gap:14, alignItems:"flex-start", marginBottom:16 }}>
            <span style={{ fontSize:28, background:secondary.soft, borderRadius:10, padding:"8px 10px", flexShrink:0 }}>{secondary.icon}</span>
            <div>
              <h3 style={{ fontFamily:"Georgia,serif", fontSize:17, color:T.textDark, fontWeight:700, marginBottom:4 }}>{secondary.name}</h3>
              <p style={{ fontStyle:"italic", color:secondary.color, fontSize:13, fontFamily:"Georgia,serif" }}>{secondary.tagline}</p>
            </div>
          </div>
          <p style={{ fontSize:14, lineHeight:1.85, color:T.textMid, fontFamily:"Georgia,serif", marginBottom:18 }}>{secondary.description.slice(0,280)}…</p>
          <ScriptureAccordion scriptures={secondary.scriptures.slice(0,2)} color={secondary.color} soft={secondary.soft} border={secondary.border} />
        </div>
      )}

      {/* Grace anchor */}
      <div style={{ textAlign:"center", padding:"30px 24px", borderRadius:14, background:`linear-gradient(135deg,${T.accentSoft},${T.goldSoft})`, border:`1px solid ${T.border}`, marginBottom:32 }}>
        <p style={{ fontStyle:"italic", fontSize:15, lineHeight:1.95, color:T.textMid, fontFamily:"Georgia,serif" }}>"He who began a good work in you will bring it to completion<br />at the day of Jesus Christ."</p>
        <p style={{ fontSize:12, color:T.textSoft, marginTop:14, fontFamily:"Georgia,serif", letterSpacing:1 }}>— Philippians 1:6</p>
      </div>

      <div style={{ textAlign:"center" }}>
        <button onClick={onRestart} style={{ background:"none", border:`1px solid ${T.border}`, borderRadius:10, padding:"12px 36px", color:T.textSoft, cursor:"pointer", fontFamily:"Georgia,serif", fontSize:11, letterSpacing:2, textTransform:"uppercase", transition:"all 0.2s" }} onMouseOver={(e)=>{ e.currentTarget.style.background=T.accentSoft; e.currentTarget.style.color=T.accent; }} onMouseOut={(e)=>{ e.currentTarget.style.background="none"; e.currentTarget.style.color=T.textSoft; }}>Begin Again</button>
        {/* Triple-click hidden analyst trigger */}
        <div onClick={handleFooterClick} style={{ marginTop:32, fontSize:10, color:T.borderSoft, fontFamily:"Georgia,serif", cursor:"default", userSelect:"none", letterSpacing:2 }}>✦</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  STEP BUILDER
// ─────────────────────────────────────────────────────────────

const STEPS = FACTORS.flatMap((f) => [
  { type:"intro", factor:f },
  ...f.questions.map((q) => ({ type:"question", question:{ ...q, factor:f.key, factorDef:f } })),
]);

// ─────────────────────────────────────────────────────────────
//  MAIN APP
// ─────────────────────────────────────────────────────────────

export default function ShameToGloryDOE() {
  const [phase, setPhase]           = useState("intro");
  const [stepIdx, setStepIdx]       = useState(0);
  const [answers, setAnswers]       = useState({});
  const [archResult, setArchResult] = useState(null);
  const [mounted, setMounted]       = useState(false);
  const [analystOpen, setAnalystOpen] = useState(false);

  useEffect(() => { setTimeout(() => setMounted(true), 60); }, []);

  // Keyboard shortcut: Cmd/Ctrl + Alt + A
  useEffect(() => {
    const handler = (e) => { if ((e.metaKey||e.ctrlKey) && e.altKey && e.key==="a") { e.preventDefault(); setAnalystOpen((o)=>!o); } };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  answers_ref.current = answers;

  const step          = STEPS[stepIdx];
  const answeredCount = Object.keys(answers).length;
  const canAdvance    = step?.type==="intro" || (step?.type==="question" && answers[step?.question?.id] != null);

  const handleAnswer = useCallback((qid, val) => { setAnswers((p) => ({ ...p, [qid]:val })); }, []);

  const handleNext = () => {
    if (step.type==="question" && answers[step.question.id]==null) return;
    if (stepIdx < STEPS.length-1) { setStepIdx(stepIdx+1); }
    else {
      const fStats = computeFactorStats(answers);
      const arch   = determineArchetype(fStats);
      persistReplicate(buildReplicate(answers, fStats, arch));
      setArchResult(arch);
      setPhase("result");
    }
  };

  const handleBack    = () => { if (stepIdx>0) setStepIdx(stepIdx-1); };
  const handleRestart = () => { setPhase("intro"); setStepIdx(0); setAnswers({}); setArchResult(null); };

  return (
    <div style={{ minHeight:"100vh", background:`linear-gradient(170deg,${T.bg} 0%,#EBE8F5 55%,#F0ECE8 100%)`, fontFamily:"Georgia,'Times New Roman',serif", opacity:mounted?1:0, transition:"opacity 0.5s ease" }}>
      <style>{`*{box-sizing:border-box;margin:0;padding:0} @keyframes rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}} @keyframes fadeSlide{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}} button:focus-visible{outline:2px solid #6B4FA0;outline-offset:3px}`}</style>

      {analystOpen && <AnalystPanel onClose={() => setAnalystOpen(false)} />}

      {/* Subtle gear icon */}
      <button onClick={() => setAnalystOpen(true)} title="Analyst Mode (⌘⌥A)" style={{ position:"fixed", top:18, right:18, zIndex:50, background:"none", border:"none", cursor:"pointer", opacity:0.18, fontSize:18, color:T.textDark, transition:"opacity 0.2s", padding:6 }} onMouseOver={(e)=>e.currentTarget.style.opacity="0.55"} onMouseOut={(e)=>e.currentTarget.style.opacity="0.18"} aria-label="Open analyst panel">⚙</button>

      <div style={{ maxWidth:640, margin:"0 auto", padding:"48px 20px 80px" }}>

        {/* Global Header */}
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <div style={{ fontSize:10, letterSpacing:5, textTransform:"uppercase", color:T.textSoft, fontFamily:"Georgia,serif", marginBottom:12 }}>A Journey of Restoration</div>
          <h1 style={{ fontFamily:"Georgia,serif", fontSize:"clamp(22px,5vw,30px)", color:T.textDark, fontWeight:700, lineHeight:1.2, marginBottom:10 }}>From Shame to Glory</h1>
          <div style={{ width:40, height:2, background:"linear-gradient(to right,#C4B4D4,#E8D8B0)", margin:"0 auto 14px", borderRadius:2 }} />
          <p style={{ fontSize:14, color:T.textSoft, fontStyle:"italic", fontFamily:"Georgia,serif", lineHeight:1.7, maxWidth:440, margin:"0 auto" }}>Discover your Hebraic archetype and the scriptures that speak to your specific journey home.</p>
        </div>

        {/* ══ INTRO ══ */}
        {phase==="intro" && (
          <div style={{ animation:"rise 0.5s ease" }}>
            <div style={{ background:T.surface, borderRadius:18, padding:"36px 32px", marginBottom:20, border:`1px solid ${T.border}`, boxShadow:`0 4px 24px ${T.shadow}` }}>
              <p style={{ fontSize:15, lineHeight:1.95, color:T.textMid, marginBottom:18, fontFamily:"Georgia,serif" }}>Shame is one of the oldest wounds in the human story. It entered in a garden, and it has wound its way through every generation since — shaping how we hide, how we strive, how we connect, and how we hear the voice of God.</p>
              <p style={{ fontSize:15, lineHeight:1.95, color:T.textMid, marginBottom:18, fontFamily:"Georgia,serif" }}>But Scripture is the story of a God who moves <em>relentlessly toward</em> the ashamed — calling, covering, restoring, and crowning with glory those who thought they were beyond reach.</p>
              <p style={{ fontSize:15, lineHeight:1.95, color:T.textMid, fontFamily:"Georgia,serif" }}>This questionnaire will help you identify your <strong style={{ color:T.accent }}>Hebraic shame archetype</strong> — and offer you a guided scripture arc, Socratic reflections, and a practical step toward wholeness.</p>
            </div>
            <div style={{ background:T.accentSoft, borderRadius:12, padding:"18px 22px", marginBottom:26, border:`1px solid ${T.border}`, display:"flex", gap:14, alignItems:"flex-start" }}>
              <span style={{ fontSize:20, flexShrink:0, marginTop:2 }}>🕊️</span>
              <div>
                <p style={{ fontSize:14, lineHeight:1.8, color:T.textMid, fontStyle:"italic", fontFamily:"Georgia,serif", marginBottom:6 }}>For each statement, indicate how strongly you agree or disagree using the 1–5 scale.</p>
                <p style={{ fontSize:13, color:T.textSoft, fontFamily:"Georgia,serif" }}>Answer with what is most honestly true of you — not what you aspire to be. There are no wrong answers.</p>
              </div>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:30 }}>
              {FACTORS.map((f) => (
                <div key={f.key} style={{ background:T.surface, borderRadius:10, padding:"14px 16px", border:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap:10 }}>
                  <span style={{ fontSize:20 }}>{f.icon}</span>
                  <div>
                    <div style={{ fontSize:12, fontFamily:"Georgia,serif", color:T.textDark, fontWeight:700, marginBottom:2 }}>{f.label}</div>
                    <div style={{ fontSize:11, fontStyle:"italic", color:T.textSoft, fontFamily:"Georgia,serif" }}>{f.phaseSub}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:14 }}>
              <div style={{ display:"flex", gap:22, fontSize:12, color:T.textSoft, fontFamily:"Georgia,serif" }}>
                <span>✦ {ALL_QUESTIONS.length} questions</span><span>✦ 4 factors</span><span>✦ 8–12 minutes</span>
              </div>
              <button onClick={() => setPhase("survey")} style={{ background:`linear-gradient(135deg,${T.accent},${T.accentMid})`, color:"#FFF", border:"none", borderRadius:10, padding:"16px 52px", fontSize:12, letterSpacing:2, textTransform:"uppercase", cursor:"pointer", fontFamily:"Georgia,serif", boxShadow:"0 4px 20px rgba(107,79,160,0.28)", transition:"box-shadow 0.2s" }} onMouseOver={(e)=>e.currentTarget.style.boxShadow="0 6px 28px rgba(107,79,160,0.42)"} onMouseOut={(e)=>e.currentTarget.style.boxShadow="0 4px 20px rgba(107,79,160,0.28)"}>Begin the Journey</button>
            </div>
          </div>
        )}

        {/* ══ SURVEY ══ */}
        {phase==="survey" && step && (
          <div key={`step-${stepIdx}`} style={{ animation:"rise 0.35s ease" }}>
            <ProgressBar answered={answeredCount} total={ALL_QUESTIONS.length} />
            {step.type==="intro" ? (
              <FactorTransition factor={step.factor} onContinue={handleNext} />
            ) : (
              <>
                <QuestionCard question={step.question} value={answers[step.question.id]??null} onChange={handleAnswer} index={ALL_QUESTIONS.findIndex((q)=>q.id===step.question.id)} />
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:18 }}>
                  <button onClick={handleBack} disabled={stepIdx===0} style={{ background:"none", border:`1px solid ${T.border}`, borderRadius:8, padding:"10px 24px", color:T.textSoft, cursor:stepIdx===0?"not-allowed":"pointer", opacity:stepIdx===0?0.35:1, fontFamily:"Georgia,serif", fontSize:12, letterSpacing:1, transition:"all 0.2s" }}>← Back</button>
                  <button onClick={handleNext} disabled={!canAdvance} style={{ background:canAdvance?`linear-gradient(135deg,${T.accent},${T.accentMid})`:T.border, color:canAdvance?"#FFF":T.textSoft, border:"none", borderRadius:10, padding:"12px 40px", fontSize:11, letterSpacing:2, textTransform:"uppercase", cursor:canAdvance?"pointer":"not-allowed", fontFamily:"Georgia,serif", boxShadow:canAdvance?"0 4px 16px rgba(107,79,160,0.28)":"none", transition:"all 0.25s" }}>
                    {stepIdx===STEPS.length-1?"Reveal Archetype →":"Next →"}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ══ RESULT ══ */}
        {phase==="result" && archResult && (
          <ResultScreen archResult={archResult} onRestart={handleRestart} onOpenAnalyst={() => setAnalystOpen(true)} />
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  ANALYST UTILITIES  (importable — never rendered to participants)
//
//  import { getReplicates, exportCSV, clearReplicates } from './ShameToGloryDOE';
// ─────────────────────────────────────────────────────────────

export function getReplicates() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)||"[]"); } catch { return []; }
}

export function clearReplicates() {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}

export function exportCSV() {
  const rows = getReplicates();
  if (!rows.length) { alert("No replicates recorded yet."); return; }
  const itemHeaders = ALL_QUESTIONS.map((q) => `${q.id}${q.reverse?"_r":""}_scored`);
  const headers = ["sessionId","date","timestamp","audience_mean","audience_variance","audience_std","audience_doeLevel","basis_mean","basis_variance","basis_std","basis_doeLevel","visibility_mean","visibility_variance","visibility_std","visibility_doeLevel","intent_mean","intent_variance","intent_std","intent_doeLevel","composite","leviPath","archetype","archetypeSecondary",...itemHeaders];
  const lines = [
    headers.join(","),
    ...rows.map((r) => {
      const f = r.factors||{};
      const itemScores = ALL_QUESTIONS.map((q) => { const raw = r.rawAnswers?.[q.id]; return raw!=null?applyScore(raw,q.reverse):""; });
      return [r.sessionId,r.date,r.timestamp,f.audience?.mean??"",f.audience?.variance??"",f.audience?.std??"",f.audience?.doeLevel??"",f.basis?.mean??"",f.basis?.variance??"",f.basis?.std??"",f.basis?.doeLevel??"",f.visibility?.mean??"",f.visibility?.variance??"",f.visibility?.std??"",f.visibility?.doeLevel??"",f.intent?.mean??"",f.intent?.variance??"",f.intent?.std??"",f.intent?.doeLevel??"",r.composite??"",r.leviPath?"TRUE":"FALSE",r.archetype??"",r.archetypeSecondary??"",...itemScores].join(",");
    }),
  ];
  const blob = new Blob([lines.join("\n")],{type:"text/csv"});
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href=url; a.download=`shame_arc_replicates_${new Date().toISOString().split("T")[0]}.csv`; a.click(); URL.revokeObjectURL(url);
}
