/**
 * Alla läsfrågor som klienten skickar till PostgREST, på ett ställe.
 * Röktestet (scripts/smoke) kör exakt samma frågor mot en riktig Supabase, så att ett fel som
 * en tvetydig relation upptäcks i CI och inte först i webbläsaren.
 */
export const Q = {
  account: "id, signum, adult_confirmed_at, conduct_accepted_at, is_guest",
  places: "id, slug, name, kind, is_elysium, mood, description, rules, area_id, map_x, map_y",
  observation: "id, scene_id, template, params, channel, observed_at, shown_persona_ids, read_at",
  characterNight: "hours_left, hours_max, night:night_id (date, closed_at)",
  responseWindow: "id, view, choices, default_choice, deadline",
  // persona når character både direkt och via recognition och scene_participant: relationen måste namnges.
  myCharacters:
    "id, chronicle_id, kind, status, true_clan, true_generation, disciplines_locked, court_standing, age_tier, concept, ambition, tie_name, tie_relation, tie_state, vows_chosen_at, " +
    "persona!persona_character_id_fkey (id, display_name, epithet, is_primary), " +
    "character_sheet (disciplines, blood_cur, willpower_cur, willpower_perm, humanity, xp_unspent), " +
    "chronicle:chronicle_id (era, name), created_at",
  sheet:
    "attributes, abilities, disciplines, backgrounds, virtues, humanity, willpower_perm, willpower_cur, " +
    "blood_cur, nature, demeanor, xp_unspent, health_bashing, health_lethal, health_agg",
  xpLedger: "type, amount, note, created_at",
  edicts: "id, issuer_label, title, body, effective_from",
  // area är stängd för spelare (Exponering är källdata); områdets namn kommer från hunting_grounds.
  haven:
    "id, name, area_id, security, discretion, daylight, storage, rooms, official_area_id, official_name, lie_found_at",
  routines: "id, kind, params, active, paused_reason",
  training: "ability, target_level, progress, threshold, met_at",
  lore: "lore_id, title, body, learned_at",
  purse: "capital, influence, intel, home_sphere, upkeep_warned",
  economyLedger: "kind, capital, influence, sphere, intel, note, created_at",
} as const;
