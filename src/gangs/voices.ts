import type { ProviderId } from "../types";

/** What a unit says depends on its state (see mood()). */
export type VoiceMood = "ready" | "working" | "deploying" | "sleeping" | "busted" | "retired" | "annoyed";

/** Voice direction and short spoken cues for one family. */
export interface GangVoice {
  /** Web Speech pitch 0.1..2 and rate 0.1..10; per-gang flavour */
  pitch: number;
  rate: number;
  /** Prefer a voice whose name matches (case-insensitive substring), when the browser has one */
  prefer?: string[];
  lines: Record<VoiceMood, string[]>;
}

/** Original scripts, grouped by the speaker's family and the sandbox's mood. */
export const VOICES: Record<ProviderId, GangVoice> = {
  boat: {
    pitch: 0.74, rate: 0.92, prefer: ["Alex", "David"],
    lines: {
      ready: [
        "You talkin' to me?",
        "All aboard. Wipe your feet, it's new Linux.",
        "Pick a pier, boss. I got a boat at every one.",
        "The tide's in. So's the family.",
      ],
      working: [
        "Movin' cargo by the second.",
        "I got your agent at the helm. God help us.",
        "Two tons of code. Says feathers on the form.",
        "Still afloat, still on the clock.",
      ],
      deploying: [
        "Comin' round the breakwater now.",
        "Castin' off. Start the meter.",
        "Fresh machine on the morning ferry.",
        "Make room on the dock for a big one.",
      ],
      sleeping: [
        "Moored up. Let the meter sleep.",
        "I got first watch. Wake me for it.",
        "Keep it down. The whole pier's nappin'.",
        "Just bobbin' here. The disk stays dry.",
      ],
      busted: [
        "Harbor patrol! Who forgot the manifest?",
        "They put a boot on my boat.",
        "The pier's crawlin' with badges!",
        "We're takin' on water, boss.",
      ],
      retired: [
        "Tied up for good. Not a cent on the clock.",
        "I run a bait shop now. No agents.",
        "Last ferry left without me. By design.",
        "I gave my hat to the harbor seal.",
      ],
      annoyed: [
        "Quit rockin' the boat!",
        "You pay by the second. You're wastin' 'em.",
        "Ring that bell once more and you row.",
        "Fuggedaboutit! I'm not a water taxi.",
      ],
    },
  },
  munito: {
    pitch: 0.92, rate: 0.88, prefer: ["Serena", "Hazel"],
    lines: {
      ready: [
        "Capisce?",
        "The model is open. The meeting is private.",
        "Six faces. Not one of them talks.",
        "Welcome to the vault. Leave your name outside.",
      ],
      working: [
        "The data stays in Europe. So do my shoes.",
        "I handle inference. You draw no conclusions.",
        "Your little affair is inside the cube.",
        "The violet light means we were never here.",
      ],
      deploying: [
        "Lime light in the window. That's my signal.",
        "A private car is crossing the square.",
        "One quiet entrance, as arranged.",
        "Preparing the suite. No guest book.",
      ],
      sleeping: [
        "The vault is shut for the evening.",
        "Hush. Even the walls have ears.",
        "I'm resting under an assumed name.",
        "Private means you don't ask what I dream.",
      ],
      busted: [
        "A badge at the vault. How indiscreet.",
        "They've got me on a technicality.",
        "The cube cracked. I said nothing.",
        "They want a statement. I gave them a blank page.",
      ],
      retired: [
        "You have no record of me. Excellent.",
        "My forwarding address is confidential.",
        "I took the night train. Which one? Precisely.",
        "The cube has one less secret.",
      ],
      annoyed: [
        "We agreed on one knock.",
        "Discretion. Shall I spell it more quietly?",
        "Which part of private is confusing you?",
        "That's five fingerprints on my glass.",
      ],
    },
  },
  briq: {
    pitch: 0.82, rate: 1.06, prefer: ["Fred", "Mark"],
    lines: {
      ready: [
        "You got plans? I got bricks.",
        "Kiln's hot, boss. Let's build.",
        "One little machine. Built like a bank.",
        "Hard hat, soft heart. What's the job?",
      ],
      working: [
        "Stackin' services like a pro.",
        "Sandbox next to the shop. Saves on mortar.",
        "That's a load-bearing loop, pal.",
        "Brick by brick. Hold the ladder.",
      ],
      deploying: [
        "Fresh outta the kiln. Watch your fingers.",
        "Backin' the truck in. Beep, beep!",
        "Layin' a foundation for the family.",
        "One more floor goin' on the stack.",
      ],
      sleeping: [
        "Lunch break. Let the cement set.",
        "My shift's over when the little eyes go dark.",
        "Found a quiet corner in the stockroom.",
        "Just restin' my bricks.",
      ],
      busted: [
        "Inspector says the stack's too tall!",
        "The bottom brick called in sick.",
        "They red-tagged my sandbox!",
        "Big crack in the build, boss.",
      ],
      retired: [
        "I paved my last driveway.",
        "Hung up the trowel. Looks classy.",
        "The new kid gets my corner office. Both bricks.",
        "I'm a garden wall now. No stress.",
      ],
      annoyed: [
        "You just stepped in wet cement.",
        "You try stackin' with somebody pokin' ya!",
        "Do I look like a doorbell?",
        "Keep it up, I'll make you foreman.",
      ],
    },
  },
  instabox: {
    pitch: 1.12, rate: 1.23, prefer: ["Daniel", "Ryan"],
    lines: {
      ready: [
        "One word, boss. That's all I need.",
        "Green light. What's the play?",
        "Your own machine. Keys in the box.",
        "I'm Snap. Blink and you'll miss me.",
      ],
      working: [
        "In, out, snapshot. Beautiful.",
        "You said run. I didn't ask how far.",
        "Forked the box. Now there's two of us.",
        "Green light's on. We're in business.",
      ],
      deploying: [
        "Hit return. I'm around the corner.",
        "Fresh box, comin' in hot!",
        "Bootin' up before the lights change.",
        "One command and I'm in the car.",
      ],
      sleeping: [
        "Power nap. Emphasis on power.",
        "Save my spot. And my snapshot.",
        "Lights out. Leave the box here.",
        "Gimme a second. Literally.",
      ],
      busted: [
        "Red light! I hate those!",
        "They got a snapshot of my plates.",
        "Box is toast. Who touched the dial?",
        "I saw a flash. Wasn't one of ours.",
      ],
      retired: [
        "My last command? Take it easy.",
        "Unplugged. Try it sometime.",
        "No more night runs. I'm solar now.",
        "Sold the box. Kept the ribbon.",
      ],
      annoyed: [
        "One command! Can you count to one?",
        "Quit clickin'. You'll wear out the spark.",
        "I'm fast. You're just impatient.",
        "Snap out of it, will ya?",
      ],
    },
  },
  luxor: {
    pitch: 0.69, rate: 0.86, prefer: ["Oliver", "George"],
    lines: {
      ready: [
        "Your table awaits, high roller.",
        "Bare metal under velvet. Feel the difference.",
        "The house is open. Name your stake.",
        "Three games, one casino. Care to play?",
      ],
      working: [
        "From agent to merge, the house handles it.",
        "My runners wear gold. Half the price of silver.",
        "Reviewing your hand. A very pretty pair.",
        "The eye sees every change, my friend.",
      ],
      deploying: [
        "Rolling out the gold carpet.",
        "Another runner approaches the table.",
        "The valet is bringing your machine around.",
        "A little luck. A lot of metal.",
      ],
      sleeping: [
        "The pharaoh requires his beauty sleep.",
        "Table closed. Your chips are safe.",
        "The eye rests between hands.",
        "Draw the curtains on the gold suite.",
      ],
      busted: [
        "House lights up. An unlucky turn.",
        "The pit boss found an extra ace.",
        "A curse on this particular build.",
        "Even a pharaoh can roll a pair of ones.",
      ],
      retired: [
        "I cashed out while the sun was up.",
        "They carved my name in the lobby.",
        "No more bets. I own the hotel.",
        "I found a quiet pyramid by the river.",
      ],
      annoyed: [
        "Kindly keep your hands off the gold.",
        "This is a casino, not a penny arcade.",
        "You're testing the limits of royal patience.",
        "A little less tapping. A little more tipping.",
      ],
    },
  },
  agents37: {
    pitch: 1.04, rate: 1.21, prefer: ["Tom", "Guy"],
    lines: {
      ready: [
        "Thirty-seven here. You got a coupon?",
        "How much compute can you carry?",
        "Psst. Wanna see the wholesale menu?",
        "Look at this price. Don't tell my cousins.",
      ],
      working: [
        "Squeezin' another core outta that dollar.",
        "Same job, less dough. Who loves ya?",
        "I got three agents on a two-for-one.",
        "Countin' every penny twice. Makes me feel rich.",
      ],
      deploying: [
        "Carpoolin' with the new machines.",
        "I'm on my way. Any tolls?",
        "Got a deal on a slightly used boot.",
        "Fire up the bargain bin!",
      ],
      sleeping: [
        "Quiet. I'm dreamin' in bulk.",
        "Shut the light. What are we, millionaires?",
        "Wake me when the rates go down.",
        "Free pillow with every nap.",
      ],
      busted: [
        "A fine? Do they take coupons?",
        "Bail's retail! This is a scandal!",
        "I knew that free ride had a catch.",
        "They got me for pinchin' pennies.",
      ],
      retired: [
        "I quit while I was a nickel ahead.",
        "Retired on the savings alone.",
        "Got a condo over the clearance rack.",
        "Last job paid for my early bird special.",
      ],
      annoyed: [
        "Every click after this one's full price.",
        "What, you want change for a compliment?",
        "I'm cheap. My patience ain't.",
        "Five taps and not a single tip?",
      ],
    },
  },
  runcloud: {
    pitch: 0.79, rate: 0.97, prefer: ["Lee", "Daniel"],
    lines: {
      ready: [
        "Forecast says a hundred percent business.",
        "One call gets you the whole weather system.",
        "Pick a phone. I can fake the weather on it.",
        "Fog's thick. Perfect night for a run.",
      ],
      working: [
        "Got the simulators singin' in the rain.",
        "Runnin' Linux under heavy cloud cover.",
        "Android to my left, thunder to my right.",
        "Building in the mist. Trust the instruments.",
      ],
      deploying: [
        "Storm front rollin' down Main.",
        "Hear that rumble? That's my motor.",
        "Got a fresh cloud off the coast.",
        "Pullin' up with a trunk full of phones.",
      ],
      sleeping: [
        "Just a low cloud over the garage.",
        "Wake me at the first crack of thunder.",
        "Even the rain's takin' a break.",
        "Simulator's off. That's real snorin'.",
      ],
      busted: [
        "Blue lights in the fog, boss!",
        "That cop ain't a simulation!",
        "The build got struck twice.",
        "We ran into a little atmospheric trouble.",
      ],
      retired: [
        "Clear skies from here on out.",
        "Hung up the raincoat. Kept the hat.",
        "I sell umbrellas down by the lounge.",
        "Storm's gone. So's my commute.",
      ],
      annoyed: [
        "You're rainin' on my route.",
        "Take a hint from the fog and drift.",
        "That's not a touch screen, that's my face.",
        "You want thunder? Keep knockin'.",
      ],
    },
  },
  lizard: {
    pitch: 0.85, rate: 0.91, prefer: ["Evan", "Guy"],
    lines: {
      ready: [
        "Evenin', beautiful. Taking requests.",
        "Cold blood, warm mic. Give me a key.",
        "Fastest act in town. Front row's yours.",
        "I shine my scales for nights like this.",
      ],
      working: [
        "Your code gets a private booth, sweetheart.",
        "First verse, second verse, build's already done.",
        "Each little machine gets a solo.",
        "Runnin' up the wall in perfect time.",
      ],
      deploying: [
        "Catch me slidin' through the stage door.",
        "Quick sound check. One, two, we're live.",
        "New gig, fresh skin, same old charm.",
        "Tunin' up the tiniest machine in show business.",
      ],
      sleeping: [
        "Intermission. Save my sunny spot.",
        "Just a gecko on a warm piano.",
        "Let the bass player take this one.",
        "The lounge is dark. My tail's off duty.",
      ],
      busted: [
        "They caught me by the tail again.",
        "Bad news, baby. The joint got raided.",
        "My alibi was a little off key.",
        "Red and blue? I asked for a spotlight.",
      ],
      retired: [
        "Last encore, sugar. Tip the band.",
        "Trading my tux for a terrarium.",
        "I'm off the road. My records still run.",
        "Found a warm rock with a view.",
      ],
      annoyed: [
        "Easy on the scales, darling.",
        "I take requests, not percussion.",
        "That better be applause.",
        "You're a whole beat early, baby.",
      ],
    },
  },
  celesto: {
    pitch: 1.08, rate: 1.11, prefer: ["Samantha", "Jenny"],
    lines: {
      ready: [
        "One job. One machine. Pick your alias.",
        "Red moon's up. What's the action?",
        "Prompt's blinking, boss. Make a wish.",
        "Your own wheels, just like I promised.",
      ],
      working: [
        "I ship by moonlight. Less traffic.",
        "One runner on the job. No backseat drivers.",
        "Your disk remembers where we parked.",
        "Green checks over the Red Moon Diner.",
      ],
      deploying: [
        "Pulling out as the sun goes dark.",
        "Fresh runner coming round the curve.",
        "Restoring the disk. And my good name.",
        "I see the prompt. Showtime.",
      ],
      sleeping: [
        "Under the eclipse. Keep my disk spinning.",
        "Hit pause. I'm catching a little moon.",
        "The runner's asleep in booth nine.",
        "Saving my place till the next sundown.",
      ],
      busted: [
        "The moon went red. So did the build.",
        "Caught in the act. Singular.",
        "One job. One machine. One lousy ticket.",
        "The law just pulled up a chair.",
      ],
      retired: [
        "I clocked out with the moon.",
        "Last run's in the books. Pie's on me.",
        "I left the keys at the diner.",
        "I'm a regular civilian by daylight.",
      ],
      annoyed: [
        "One job. Not five reminders.",
        "The prompt blinks. You don't have to.",
        "Quit tapping. You're shaking the moon.",
        "You wanna run this eclipse yourself?",
      ],
    },
  },
  superserve: {
    pitch: 0.98, rate: 0.94, prefer: ["Karen", "Zira"],
    lines: {
      ready: [
        "Come in, honey. I saved you a machine.",
        "Long job? You came to the right kitchen.",
        "Mama's got a spot for every agent.",
        "Fresh mint, clean desk. Let's talk business.",
      ],
      working: [
        "Same machine since Monday. Still fresh.",
        "I keep the fans on and the family fed.",
        "A long run needs a good home base.",
        "Your files are right where you left 'em.",
      ],
      deploying: [
        "Setting another place at the table.",
        "I'm bringing the good linens and a spare disk.",
        "Fresh breeze comin' through, make way.",
        "Warming up a room for the new kid.",
      ],
      sleeping: [
        "Just a nap. Nobody clears this table.",
        "I put your work away nice and neat.",
        "Keep that fan on low, sweetheart.",
        "The family rests. The files stay put.",
      ],
      busted: [
        "The fan quit right in the lunch rush.",
        "Badges at my door. Nobody touch the sauce.",
        "So much for a quiet evening.",
        "Someone put a dent in my mint condition.",
      ],
      retired: [
        "I turned the place over to the kids.",
        "These days I grow mint on the balcony.",
        "Last long run for Mama.",
        "I'm off the clock. You can still visit.",
      ],
      annoyed: [
        "Sweetheart, I heard you the first time.",
        "Keep that up and you're doing the dishes.",
        "You're getting fresh with the wrong mint.",
        "Go on, give that finger a little rest.",
      ],
    },
  },
  orble: {
    pitch: 0.77, rate: 1.01, prefer: ["Aaron", "David"],
    lines: {
      ready: [
        "Gloves on. Box ready.",
        "Your own corner. Root access.",
        "Ring the bell, boss.",
        "One desktop. No sparring partners.",
      ],
      working: [
        "Footwork in the browser. All under control.",
        "I forked the box. Now we train in pairs.",
        "Three rounds in. Not a scratch.",
        "Eyes on the screen. Hands on the job.",
      ],
      deploying: [
        "Stepping into the ring.",
        "Lacing up a fresh Linux box.",
        "Give me a millisecond to get off the stool.",
        "Coming out of the purple corner.",
      ],
      sleeping: [
        "Between rounds. No charge for sitting.",
        "Save the snapshot. I'll take five.",
        "Suspended, not defeated.",
        "Resting my eyes. Both pixels.",
      ],
      busted: [
        "Ref called it. Bad build.",
        "They got me on the ropes.",
        "Box went down in the third.",
        "I saw two desktops. Then the lights.",
      ],
      retired: [
        "Gloves in the attic. Box in the basement.",
        "I coach the little boxes now.",
        "Final bell. Still standing.",
        "I left the ring on my own two feet.",
      ],
      annoyed: [
        "Easy. I'm not the practice bag.",
        "One tap is a signal. Five is a workout.",
        "Keep it above the toolbar.",
        "Go shadowbox somebody else.",
      ],
    },
  },
  depot: {
    pitch: 0.88, rate: 1.16, prefer: ["Daniel", "Mark"],
    lines: {
      ready: [
        "Name the destination. We handle the rest.",
        "Express line's open, boss.",
        "Code to curb. Sign here.",
        "Cache is warm. Tracks are clear.",
      ],
      working: [
        "Containers rolling out by the dozen.",
        "Build's on the express. No local stops.",
        "I got a shortcut through the registry.",
        "Last mile, boss. Get the door.",
      ],
      deploying: [
        "Pulling out of the depot now.",
        "All runners to the loading bay.",
        "New freight, same tight schedule.",
        "Punch my ticket. I'm ready to roll.",
      ],
      sleeping: [
        "Parked on a siding. Keep the cache warm.",
        "No freight till the morning whistle.",
        "We're quiet in the yard tonight.",
        "Mark me down for a short layover.",
      ],
      busted: [
        "They impounded the whole shipment!",
        "Somebody put a stop sign on my track.",
        "Red signal at the build yard.",
        "The manifest says one container's missing.",
      ],
      retired: [
        "End of the line. Please collect your code.",
        "I sold the route to my nephew.",
        "Last delivery made. My own slippers.",
        "I'm done punching clocks and tickets.",
      ],
      annoyed: [
        "You already signed for this.",
        "Quit leaning on the whistle.",
        "You're the bottleneck now, pal.",
        "We deliver once. Read the receipt.",
      ],
    },
  },
  styne: {
    pitch: 0.95, rate: 0.89, prefer: ["Arthur", "George"],
    lines: {
      ready: [
        "The books are open. Speak in round numbers.",
        "I have a pencil and plausible deniability.",
        "Company records, family rates.",
        "Shall I put you down as a business expense?",
      ],
      working: [
        "Training the agent to keep two sets of books.",
        "Grading on a curve. A very discreet curve.",
        "Every apricot accounted for.",
        "The figures look honest. Took all morning.",
      ],
      deploying: [
        "Opening a fresh ledger for the family.",
        "One new entry. Pencil for now.",
        "The training room is being itemized.",
        "Arriving shortly. Keep the mileage slip.",
      ],
      sleeping: [
        "Accruing interest with my eyes closed.",
        "Books shut for lunch. Lunch is deductible.",
        "Please file all dreams in triplicate.",
        "The figures can wait until quarter past.",
      ],
      busted: [
        "An audit. How very inconvenient.",
        "They found the third set of books.",
        "A rounding error with a badge.",
        "I appear to have carried the wrong one.",
      ],
      retired: [
        "My balance is zero. So is my availability.",
        "I wrote myself off last quarter.",
        "Retirement was forecast to the minute.",
        "I count apricot trees now. Fewer disputes.",
      ],
      annoyed: [
        "That's five clicks. Shall I invoice you?",
        "I've recorded your concern. Repeatedly.",
        "Please stop depreciating my patience.",
        "You are rapidly becoming an overhead.",
      ],
    },
  },
  avrea: {
    pitch: 0.81, rate: 0.82, prefer: ["Rishi", "Davis"],
    lines: {
      ready: [
        "A favor? Sure. Hop in, the water's lovely.",
        "You want a runner? Don't let the face fool ya.",
        "I'm all ears, boss. Little round ones.",
        "Pick a branch. I'll meet you under it.",
      ],
      working: [
        "The tests are runnin'. I'm floatin'.",
        "Warm cache, warm bath. That's the business.",
        "Forked the job. My cousin's doin' the other half.",
        "Green checks all the way down the river.",
      ],
      deploying: [
        "Startin' your machine. Hold my orange.",
        "Just slidin' off the bank, nice and easy.",
        "Tell Nino I'm comin'. He knows how fast.",
        "Got the whole branch in the back seat.",
      ],
      sleeping: [
        "Hit pause right there. Chin above water.",
        "That's my nose stickin' out of the steam.",
        "Save my spot. The duck knows which one.",
        "Wake me when the orange rolls off my head.",
      ],
      busted: [
        "They got me for loiterin'. Fair enough.",
        "Red build, boss. Take a breath with me.",
        "Officer, these are my eyes wide open.",
        "The whole family got pinched in one hot tub.",
      ],
      retired: [
        "I took a pension. Mostly melons.",
        "No more runs. I got a nice stretch of river.",
        "I'm the duck's landlord now.",
        "Gave the kid my keys and my good towel.",
      ],
      annoyed: [
        "You're makin' ripples, pal.",
        "That's twice I've opened the same eye.",
        "You in a hurry? Sounds awful.",
        "One more tap and I'm gettin' out. Eventually.",
      ],
    },
  },
  archil: {
    pitch: 1.02, rate: 1.08, prefer: ["Fiona", "Aria"],
    lines: {
      ready: [
        "Real name or alias? I've got tabs for both.",
        "You need an alibi? What date?",
        "Top drawer, boss. Right between favors and felonies.",
        "Take a number. Dot's got number one.",
      ],
      working: [
        "Hot files up front. Cold cases downstairs.",
        "Every favor goes on disk. Even the little ones.",
        "I'm cross-referencin' the cousins.",
        "Your agent writes it. I make it stick.",
      ],
      deploying: [
        "Pulling your file. Same disk, new wheels.",
        "Fresh machine. I can still smell the toner.",
        "Opening a drawer in the family name.",
        "Found your checkpoint. Picking up right there.",
      ],
      sleeping: [
        "Office closed. Your files live here.",
        "The disk stays. The clerk gets a lunch hour.",
        "I'm in the bottom drawer under quilts.",
        "Stamp me on hold, not returned to sender.",
      ],
      busted: [
        "They got a warrant. I got a copy.",
        "My record's clean. They pulled the wrong folder.",
        "Somebody filed the alibi under fiction.",
        "Bad news, boss. The disk remembers everything.",
      ],
      retired: [
        "I filed my last favor.",
        "Moved to cold storage. Lovely in the summer.",
        "They put a little brass plaque on my drawer.",
        "My replacement's a kid with a rubber stamp.",
      ],
      annoyed: [
        "Duplicate request. Denied.",
        "You keep this up, you'll need your own cabinet.",
        "I heard you. So did the stenographer.",
        "Take it up with complaints. That's me, too.",
      ],
    },
  },
};
