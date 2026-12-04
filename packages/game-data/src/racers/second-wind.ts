import type { CardSource, RacerDefinition, RacerId } from "./types";

const source = (page: number) =>
  ({
    document: "magical-athlete-second-wind.pdf",
    page
  }) as const;

const verified = {
  verificationStatus: "VERIFIED",
  implementationStatus: "NOT_STARTED" as const,
  enabled: false
} as const;

/**
 * Second Wind expansion racers (36 cards).
 * Card text transcribed from the Second Wind rulebook and card images.
 * Ability handlers are NOT_STARTED - they will be implemented incrementally.
 */
export const SECOND_WIND_RACERS: Record<string, RacerDefinition> = {
  hotel: {
    id: "hotel",
    name: "Hotel",
    abilityId: "hotel_monopolize",
    abilityName: "Monopolize",
    summary: "When a racer stops on my space, they pay me 1 point. If they can't, they trip.",
    source: source(1),
    ...verified
  },
  le_saboteur: {
    id: "le_saboteur",
    name: "Le Saboteur",
    abilityId: "le_saboteur_trois_de_mauvais",
    abilityName: "Trois De Mauvais",
    summary: "When other racers roll a 3 for their main move, they move backwards instead.",
    source: source(1),
    ...verified
  },
  icarus: {
    id: "icarus",
    name: "Icarus",
    abilityId: "icarus_flight_risk",
    abilityName: "Flight Risk",
    summary: "I get +3 to my main move. If I roll a 6 for my main move, I'm eliminated.",
    source: source(1),
    ...verified
  },
  diva: {
    id: "diva",
    name: "Diva",
    abilityId: "diva_guelle_dramatique",
    abilityName: "Guelle Dramatique",
    summary: "If I'm in last place at the start of my turn, I swap spaces with the lead racer, then I swap with the 1st-place racer.",
    source: source(1),
    ...verified
  },
  blunderdog: {
    id: "blunderdog",
    name: "Blunderdog",
    abilityId: "blunderdog_blundertrail",
    abilityName: "Blundertrail",
    summary: "When I'm in last place, trip my own main move roll. If I'm not, I move backwards instead.",
    source: source(1),
    ...verified
  },
  doppelgangster: {
    id: "doppelgangster",
    name: "Doppelgangster",
    abilityId: "doppelgangster_take_a_dive",
    abilityName: "Take A Dive",
    summary: "The racer who finishes 1st is eliminated instead. I get their power.",
    source: source(1),
    ...verified
  },
  cheetah: {
    id: "cheetah",
    name: "Cheetah",
    abilityId: "cheetah_sleight_of_paw",
    abilityName: "Sleight Of Paw",
    summary: "Instead of rolling for my main move, I secretly set my die to any number I choose. If I do, the player to my right guesses the number. If correct, I don't move.",
    source: source(1),
    ...verified
  },
  critic: {
    id: "critic",
    name: "Critic",
    abilityId: "critic_bon_mots",
    abilityName: "Bon Mots",
    summary: "I can make racers ahead of me reroll their main move once per turn.",
    source: source(1),
    ...verified
  },
  bite_mark: {
    id: "bite_mark",
    name: "Bite Mark",
    abilityId: "bite_mark_huaaarrghhh",
    abilityName: "Huaaarrghhh!!!",
    summary: "When I roll a 1 or 2 for my main move, I transform into a W.E.R.E.M.O.U.T.H., which eliminates any racers I pass.",
    source: source(1),
    ...verified
  },
  stunner: {
    id: "stunner",
    name: "Stunner",
    abilityId: "stunner_stop_traffic",
    abilityName: "Stop Traffic",
    summary: "Other racers within 1 space of me roll a 1 for all rolls.",
    source: source(1),
    ...verified
  },
  party_pooper: {
    id: "party_pooper",
    name: "Party Pooper",
    abilityId: "party_pooper_noise_complaint",
    abilityName: "Noise Complaint",
    summary: "All sixes must be rerolled. When they are, I am moved 1.",
    source: source(1),
    ...verified
  },
  nepo_baby: {
    id: "nepo_baby",
    name: "Nepo Baby",
    abilityId: "nepo_baby_hugely_rich",
    abilityName: "Hugely Rich",
    summary: "I start the race on the first corner of the track.",
    source: source(2),
    ...verified
  },
  soulmate: {
    id: "soulmate",
    name: "Soulmate",
    abilityId: "soulmate_twin_flame",
    abilityName: "Twin Flame",
    summary: "Before my race, I pick any opposing racer. When I start my turn within 5 spaces of them, I warp to their space.",
    source: source(2),
    ...verified
  },
  hog_knight: {
    id: "hog_knight",
    name: "Hog Knight",
    abilityId: "hog_knight_piggyback",
    abilityName: "Piggyback",
    summary: "I start my race on a hog mount that gives +2 to its rider's main move. If I end my turn alone, the hog stops on the hog's space, they take it.",
    source: source(2),
    ...verified
  },
  penguin: {
    id: "penguin",
    name: "Penguin",
    abilityId: "penguin_tummy_time",
    abilityName: "Tummy Time",
    summary: "Whenever a racer passes me, I trip them. If I'm tripled, I move twice instead of skipping it.",
    source: source(2),
    ...verified
  },
  null_racer: {
    id: "null_racer",
    name: "<NULL>",
    abilityId: "null_racer_void",
    abilityName: "[VOID]",
    summary: "Racers ahead of me get -1 to their main move and have no powers.",
    source: source(2),
    ...verified
  },
  magical_athlete: {
    id: "magical_athlete",
    name: "Magical Athlete",
    abilityId: "magical_athlete_flexibility",
    abilityName: "Flexibility",
    summary: "When I roll this for my main move, I can choose any other result instead.",
    source: source(2),
    ...verified
  },
  kingtripper: {
    id: "kingtripper",
    name: "Kingtripper",
    abilityId: "kingtripper_reglide",
    abilityName: "Reglide",
    summary: "At the start of my turn, I can trip the lead racer.",
    source: source(2),
    ...verified
  },
  kraken: {
    id: "kraken",
    name: "Kraken",
    abilityId: "kraken_get_over_here",
    abilityName: "Get Over Here",
    summary: "Once per race, at the start of my turn, I can warp all other racers to my space.",
    source: source(2),
    ...verified
  },
  spoilsport: {
    id: "spoilsport",
    name: "Spoilsport",
    abilityId: "spoilsport_crib_foul",
    abilityName: "Crib Foul",
    summary: "If all other racers are 5+ spaces ahead of me at the start of my turn, I can warp all other racers to my space.",
    source: source(2),
    ...verified
  },
  switcharoo: {
    id: "switcharoo",
    name: "Switcharoo",
    abilityId: "switcharoo_marshal",
    abilityName: "Marshal",
    summary: "1 space behind my turn, within 1 space of another racer, I can swap who controls which card and take theirs.",
    source: source(3),
    ...verified
  },
  stepdad: {
    id: "stepdad",
    name: "Stepdad",
    abilityId: "stepdad_step_up",
    abilityName: "Step Up",
    summary: "The racer to my left gets -2 to their main move. If they finish 1st, I get 3 points.",
    source: source(3),
    ...verified
  },
  show_off: {
    id: "show_off",
    name: "Show-Off",
    abilityId: "show_off_guess_watch",
    abilityName: "Guess Watch",
    summary: "After I roll for my main move, I can keep rolling and adding each amount to my move. If I ever roll the same or lower, I don't move.",
    source: source(3),
    ...verified
  },
  understudy: {
    id: "understudy",
    name: "Understudy",
    abilityId: "understudy_the_method",
    abilityName: "The Method",
    summary: "Before my race, I copy an opposing racer's player card.",
    source: source(3),
    ...verified
  },
  overtaker: {
    id: "overtaker",
    name: "Overtaker",
    abilityId: "overtaker_skulldiggery",
    abilityName: "Skulldiggery",
    summary: "I get +1 to my main move for each racer ahead of me.",
    source: source(3),
    ...verified
  },
  nemesis: {
    id: "nemesis",
    name: "Nemesis",
    abilityId: "nemesis_grudge_match",
    abilityName: "Grudge Match",
    summary: "When other racers roll for their main move, they roll two dice and take the lowest. If I roll that same amount, I move that amount.",
    source: source(3),
    ...verified
  },
  streaker: {
    id: "streaker",
    name: "Streaker",
    abilityId: "streaker_exhibit_b",
    abilityName: "Exhibit B",
    summary: "When I pass any number of racers during my main move, I get +1 point.",
    source: source(3),
    ...verified
  },
  speed_demon: {
    id: "speed_demon",
    name: "Speed Demon",
    abilityId: "speed_demon_terminal_velocity",
    abilityName: "Terminal Velocity",
    summary: "I get +1 to my main move for each player who has been eliminated if I'm eliminated. If I'm 4+ spaces ahead in the lead, I start my turn early.",
    source: source(3),
    ...verified
  },
  hopfrog: {
    id: "hopfrog",
    name: "Hopfrog",
    abilityId: "hopfrog_doorIng",
    abilityName: "Dooring",
    summary: "When I end my turn 1 space behind a racer, I take an extra turn.",
    source: source(3),
    ...verified
  },
  the_hose: {
    id: "the_hose",
    name: "The Hose",
    abilityId: "the_hose_power_wash",
    abilityName: "Power Wash",
    summary: "At the end of my turn, roll a die and move any racer within that many spaces ahead of me.",
    source: source(3),
    ...verified
  },
  tail: {
    id: "tail",
    name: "Tail",
    abilityId: "tail_rear_end",
    abilityName: "Rear End",
    summary: "At the start of my turn, I can warp to the space behind the next racer ahead.",
    source: source(4),
    ...verified
  },
  mr_dice_guy: {
    id: "mr_dice_guy",
    name: "Mr. Dice Guy",
    abilityId: "mr_dice_guy_yes_more",
    abilityName: "Yes More!",
    summary: "I roll all six dice for my main move and pick any number that was rolled more than once.",
    source: source(4),
    ...verified
  },
  mush: {
    id: "mush",
    name: "Mush",
    abilityId: "mush_globster_mash",
    abilityName: "Globster Mash",
    summary: "When I roll a 1 or 2 for my main move, I draw a racer card and get its power for the rest of the race.",
    source: source(4),
    ...verified
  },
  re_runner: {
    id: "re_runner",
    name: "Re-Runner",
    abilityId: "re_runner_run_it_back",
    abilityName: "Run It Back",
    summary: "After my first race, I race as an extra racer for my next race in all remaining players.",
    source: source(4),
    ...verified
  },
  gloth: {
    id: "gloth",
    name: "Gloth",
    abilityId: "gloth_glopor",
    abilityName: "Gloppor",
    summary: "I get +1 to my main move. When the race ends, I get 3 points if I'm not past the second corner.",
    source: source(4),
    ...verified
  },
  mole: {
    id: "mole",
    name: "Mole",
    abilityId: "mole_tunnel_in",
    abilityName: "Tunnel In",
    summary: "If there aren't any racers within 1 space of me, I can skip rolling for my main move and move 6 instead.",
    source: source(4),
    ...verified
  }
};

export const SECOND_WIND_RACER_IDS = Object.keys(
  SECOND_WIND_RACERS
) as RacerId[];
