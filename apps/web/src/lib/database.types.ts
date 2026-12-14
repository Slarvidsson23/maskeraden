
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "account": {
                  Row: {
                    "adult_confirmed_at": string | null,"birthdate_verified": boolean,"chapters_played": number,"conduct_accepted_at": string | null,"created_at": string,"deleted_at": string | null,"id": string,"is_guest": boolean,"locale": string,"player_tier": string,"signum": string | null,"status": string,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "adult_confirmed_at"?: string | null,"birthdate_verified"?: boolean,"chapters_played"?: number,"conduct_accepted_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id": string,"is_guest"?: boolean,"locale"?: string,"player_tier"?: string,"signum"?: string | null,"status"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "adult_confirmed_at"?: string | null,"birthdate_verified"?: boolean,"chapters_played"?: number,"conduct_accepted_at"?: string | null,"created_at"?: string,"deleted_at"?: string | null,"id"?: string,"is_guest"?: boolean,"locale"?: string,"player_tier"?: string,"signum"?: string | null,"status"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"account_block": {
                  Row: {
                    "blocked_account_id": string,"blocker_account_id": string,"created_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_account_id": string,"blocker_account_id": string,"created_at"?: string
                  }
                  Update: {
                    "blocked_account_id"?: string,"blocker_account_id"?: string,"created_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "account_block_blocked_account_id_fkey"
      columns: ["blocked_account_id"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "account_block_blocker_account_id_fkey"
      columns: ["blocker_account_id"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    }
                  ]
                },"action": {
                  Row: {
                    "actor_character_id": string,"actor_persona_id": string,"card_id": string,"card_version": string,"choices": NonNullable<Json>,"created_at": string,"engine_version": string,"id": string,"idempotency_key": string,"profile_version": string,"reserved": NonNullable<Json>,"resolved_at": string | null,"result_view": Json | null,"scene_id": string | null,"status": string,"targets": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_character_id": string,"actor_persona_id": string,"card_id": string,"card_version"?: string,"choices"?: NonNullable<Json>,"created_at"?: string,"engine_version": string,"id"?: string,"idempotency_key": string,"profile_version": string,"reserved"?: NonNullable<Json>,"resolved_at"?: string | null,"result_view"?: Json | null,"scene_id"?: string | null,"status"?: string,"targets"?: NonNullable<Json>
                  }
                  Update: {
                    "actor_character_id"?: string,"actor_persona_id"?: string,"card_id"?: string,"card_version"?: string,"choices"?: NonNullable<Json>,"created_at"?: string,"engine_version"?: string,"id"?: string,"idempotency_key"?: string,"profile_version"?: string,"reserved"?: NonNullable<Json>,"resolved_at"?: string | null,"result_view"?: Json | null,"scene_id"?: string | null,"status"?: string,"targets"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "action_actor_character_id_fkey"
      columns: ["actor_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "action_actor_persona_id_fkey"
      columns: ["actor_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "action_scene_id_fkey"
      columns: ["scene_id"]
isOneToOne: false
      referencedRelation: "scene"
      referencedColumns: ["id"]
    }
                  ]
                },"appearance": {
                  Row: {
                    "active_from": string,"active_until": string | null,"character_id": string,"created_at": string,"description": string,"id": string,"kind": string,"strength": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active_from"?: string,"active_until"?: string | null,"character_id": string,"created_at"?: string,"description": string,"id"?: string,"kind"?: string,"strength"?: number
                  }
                  Update: {
                    "active_from"?: string,"active_until"?: string | null,"character_id"?: string,"created_at"?: string,"description"?: string,"id"?: string,"kind"?: string,"strength"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "appearance_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"area": {
                  Row: {
                    "capacity_left": number,"control": number,"description": string,"district_id": string,"exposure": number,"holder_character_id": string | null,"holder_persona_id": string | null,"hunt_capacity": number,"hunt_difficulty": number,"id": string,"last_exposure_at": string | null,"map_x": number | null,"map_y": number | null,"name": string,"recognized_at": string | null,"slug": string,"status": string,"upkeep_missed": number
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity_left"?: number,"control"?: number,"description"?: string,"district_id": string,"exposure"?: number,"holder_character_id"?: string | null,"holder_persona_id"?: string | null,"hunt_capacity"?: number,"hunt_difficulty"?: number,"id"?: string,"last_exposure_at"?: string | null,"map_x"?: number | null,"map_y"?: number | null,"name": string,"recognized_at"?: string | null,"slug": string,"status"?: string,"upkeep_missed"?: number
                  }
                  Update: {
                    "capacity_left"?: number,"control"?: number,"description"?: string,"district_id"?: string,"exposure"?: number,"holder_character_id"?: string | null,"holder_persona_id"?: string | null,"hunt_capacity"?: number,"hunt_difficulty"?: number,"id"?: string,"last_exposure_at"?: string | null,"map_x"?: number | null,"map_y"?: number | null,"name"?: string,"recognized_at"?: string | null,"slug"?: string,"status"?: string,"upkeep_missed"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "area_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "district"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "area_holder_character_id_fkey"
      columns: ["holder_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "area_holder_persona_id_fkey"
      columns: ["holder_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"asset": {
                  Row: {
                    "area_id": string,"id": string,"kind": string,"level": number,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id": string,"id"?: string,"kind": string,"level": number,"name": string
                  }
                  Update: {
                    "area_id"?: string,"id"?: string,"kind"?: string,"level"?: number,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "asset_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "area"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "account_id": string | null,"action": string,"created_at": string,"id": number,"reason": string,"target": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id"?: string | null,"action": string,"created_at"?: string,"id"?: never,"reason": string,"target"?: NonNullable<Json>
                  }
                  Update: {
                    "account_id"?: string | null,"action"?: string,"created_at"?: string,"id"?: never,"reason"?: string,"target"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"blackmail": {
                  Row: {
                    "amount": number,"answered_at": string | null,"chronicle_id": string,"created_at": string,"due_at": string,"field": string,"from_character_id": string,"from_persona_id": string,"id": string,"secret": string,"status": string,"to_character_id": string,"to_persona_id": string,"words": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"answered_at"?: string | null,"chronicle_id": string,"created_at"?: string,"due_at": string,"field": string,"from_character_id": string,"from_persona_id": string,"id"?: string,"secret": string,"status"?: string,"to_character_id": string,"to_persona_id": string,"words": string
                  }
                  Update: {
                    "amount"?: number,"answered_at"?: string | null,"chronicle_id"?: string,"created_at"?: string,"due_at"?: string,"field"?: string,"from_character_id"?: string,"from_persona_id"?: string,"id"?: string,"secret"?: string,"status"?: string,"to_character_id"?: string,"to_persona_id"?: string,"words"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blackmail_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blackmail_from_character_id_fkey"
      columns: ["from_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blackmail_from_persona_id_fkey"
      columns: ["from_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blackmail_to_character_id_fkey"
      columns: ["to_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blackmail_to_persona_id_fkey"
      columns: ["to_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"board_post": {
                  Row: {
                    "body": string,"character_id": string,"chronicle_id": string,"created_at": string,"id": string,"persona_id": string,"place_id": string,"removed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"character_id": string,"chronicle_id": string,"created_at"?: string,"id"?: string,"persona_id": string,"place_id": string,"removed_at"?: string | null
                  }
                  Update: {
                    "body"?: string,"character_id"?: string,"chronicle_id"?: string,"created_at"?: string,"id"?: string,"persona_id"?: string,"place_id"?: string,"removed_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "board_post_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "board_post_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "board_post_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "board_post_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    }
                  ]
                },"boon": {
                  Row: {
                    "chronicle_id": string,"created_at": string,"creditor_character_id": string,"creditor_persona_id": string,"deadline": string | null,"debtor_character_id": string,"debtor_persona_id": string,"history": NonNullable<Json>,"id": string,"level": string,"limits": string,"proposed_by": string,"request": string | null,"response": string | null,"secret": boolean,"status": string,"terms": string,"transferable": boolean,"trigger_text": string,"updated_at": string,"witness_character_id": string | null,"witness_persona_id": string | null,"witness_status": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"created_at"?: string,"creditor_character_id": string,"creditor_persona_id": string,"deadline"?: string | null,"debtor_character_id": string,"debtor_persona_id": string,"history"?: NonNullable<Json>,"id"?: string,"level": string,"limits"?: string,"proposed_by": string,"request"?: string | null,"response"?: string | null,"secret"?: boolean,"status"?: string,"terms": string,"transferable"?: boolean,"trigger_text"?: string,"updated_at"?: string,"witness_character_id"?: string | null,"witness_persona_id"?: string | null,"witness_status"?: string | null
                  }
                  Update: {
                    "chronicle_id"?: string,"created_at"?: string,"creditor_character_id"?: string,"creditor_persona_id"?: string,"deadline"?: string | null,"debtor_character_id"?: string,"debtor_persona_id"?: string,"history"?: NonNullable<Json>,"id"?: string,"level"?: string,"limits"?: string,"proposed_by"?: string,"request"?: string | null,"response"?: string | null,"secret"?: boolean,"status"?: string,"terms"?: string,"transferable"?: boolean,"trigger_text"?: string,"updated_at"?: string,"witness_character_id"?: string | null,"witness_persona_id"?: string | null,"witness_status"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "boon_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "boon_creditor_character_id_fkey"
      columns: ["creditor_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "boon_creditor_persona_id_fkey"
      columns: ["creditor_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "boon_debtor_character_id_fkey"
      columns: ["debtor_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "boon_debtor_persona_id_fkey"
      columns: ["debtor_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "boon_witness_character_id_fkey"
      columns: ["witness_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "boon_witness_persona_id_fkey"
      columns: ["witness_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"bug_report": {
                  Row: {
                    "account_id": string | null,"agent": string | null,"body": string,"created_at": string,"id": string,"status": string,"view": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id"?: string | null,"agent"?: string | null,"body": string,"created_at"?: string,"id"?: string,"status"?: string,"view": string
                  }
                  Update: {
                    "account_id"?: string | null,"agent"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"status"?: string,"view"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bug_report_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    }
                  ]
                },"business": {
                  Row: {
                    "acquired_at": string | null,"area_id": string,"blood": number,"chronicle_id": string,"clans": (string)[],"extraction": string,"extraction_chapters": number,"hunt": number,"hunted_night": string | null,"id": string,"keeper_contact": string | null,"keeper_knows": string,"keeper_loyalty": number,"keeper_raised": string | null,"keeper_reacted": string | null,"keeper_threat": number,"keeper_trust": number,"kind": string,"level": number,"name": string,"owner_character_id": string | null,"owner_persona_id": string | null,"rumored_level": number,"slug": string,"staff_reacted": string | null,"staff_turnover": number,"starved_chapter": string | null,"tended_chapter": string | null,"visibility": number
                  }
                  ComputedFields: never
                  Insert: {
                    "acquired_at"?: string | null,"area_id": string,"blood"?: number,"chronicle_id": string,"clans"?: (string)[],"extraction"?: string,"extraction_chapters"?: number,"hunt"?: number,"hunted_night"?: string | null,"id"?: string,"keeper_contact"?: string | null,"keeper_knows"?: string,"keeper_loyalty"?: number,"keeper_raised"?: string | null,"keeper_reacted"?: string | null,"keeper_threat"?: number,"keeper_trust"?: number,"kind": string,"level": number,"name": string,"owner_character_id"?: string | null,"owner_persona_id"?: string | null,"rumored_level"?: number,"slug": string,"staff_reacted"?: string | null,"staff_turnover"?: number,"starved_chapter"?: string | null,"tended_chapter"?: string | null,"visibility"?: number
                  }
                  Update: {
                    "acquired_at"?: string | null,"area_id"?: string,"blood"?: number,"chronicle_id"?: string,"clans"?: (string)[],"extraction"?: string,"extraction_chapters"?: number,"hunt"?: number,"hunted_night"?: string | null,"id"?: string,"keeper_contact"?: string | null,"keeper_knows"?: string,"keeper_loyalty"?: number,"keeper_raised"?: string | null,"keeper_reacted"?: string | null,"keeper_threat"?: number,"keeper_trust"?: number,"kind"?: string,"level"?: number,"name"?: string,"owner_character_id"?: string | null,"owner_persona_id"?: string | null,"rumored_level"?: number,"slug"?: string,"staff_reacted"?: string | null,"staff_turnover"?: number,"starved_chapter"?: string | null,"tended_chapter"?: string | null,"visibility"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "area"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_hunted_night_fkey"
      columns: ["hunted_night"]
isOneToOne: false
      referencedRelation: "night"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_owner_character_id_fkey"
      columns: ["owner_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_owner_persona_id_fkey"
      columns: ["owner_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_starved_chapter_fkey"
      columns: ["starved_chapter"]
isOneToOne: false
      referencedRelation: "chapter"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_tended_chapter_fkey"
      columns: ["tended_chapter"]
isOneToOne: false
      referencedRelation: "chapter"
      referencedColumns: ["id"]
    }
                  ]
                },"business_challenge": {
                  Row: {
                    "attack": number,"attacker_character_id": string | null,"business_id": string,"chronicle_id": string,"defense": number,"id": string,"kind": string,"opened_at": string,"opened_chapter": string,"owner_character_id": string,"resolved_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attack": number,"attacker_character_id"?: string | null,"business_id": string,"chronicle_id": string,"defense"?: number,"id"?: string,"kind": string,"opened_at"?: string,"opened_chapter": string,"owner_character_id": string,"resolved_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "attack"?: number,"attacker_character_id"?: string | null,"business_id"?: string,"chronicle_id"?: string,"defense"?: number,"id"?: string,"kind"?: string,"opened_at"?: string,"opened_chapter"?: string,"owner_character_id"?: string,"resolved_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_challenge_attacker_character_id_fkey"
      columns: ["attacker_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_challenge_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_challenge_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_challenge_opened_chapter_fkey"
      columns: ["opened_chapter"]
isOneToOne: false
      referencedRelation: "chapter"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_challenge_owner_character_id_fkey"
      columns: ["owner_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"business_knowledge": {
                  Row: {
                    "business_id": string,"character_id": string,"learned_at": string,"level": number,"persona_id": string | null,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"character_id": string,"learned_at"?: string,"level": number,"persona_id"?: string | null,"source"?: string
                  }
                  Update: {
                    "business_id"?: string,"character_id"?: string,"learned_at"?: string,"level"?: number,"persona_id"?: string | null,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_knowledge_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_knowledge_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_knowledge_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"business_seen": {
                  Row: {
                    "business_id": string,"character_id": string,"how": string,"seen_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_id": string,"character_id": string,"how"?: string,"seen_at"?: string
                  }
                  Update: {
                    "business_id"?: string,"character_id"?: string,"how"?: string,"seen_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_seen_business_id_fkey"
      columns: ["business_id"]
isOneToOne: false
      referencedRelation: "business"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "business_seen_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"chapter": {
                  Row: {
                    "chronicle_id": string,"ends_at": string,"id": string,"kind": string,"number": number,"starts_at": string,"status": string,"title": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"ends_at": string,"id"?: string,"kind"?: string,"number": number,"starts_at": string,"status"?: string,"title"?: string | null
                  }
                  Update: {
                    "chronicle_id"?: string,"ends_at"?: string,"id"?: string,"kind"?: string,"number"?: number,"starts_at"?: string,"status"?: string,"title"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "chapter_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"character": {
                  Row: {
                    "account_id": string | null,"active_persona_id": string | null,"age_tier": string,"ambition": string | null,"chronicle_id": string,"concept": string | null,"consequence_from": string | null,"consequence_level": number,"consequence_pending": number | null,"content_limits": NonNullable<Json>,"convictions": NonNullable<Json>,"court_standing": string,"created_at": string,"disciplines_locked": boolean,"domitor_character_id": string | null,"estate": string | null,"gender": string | null,"guest_until": string | null,"id": string,"is_npc": boolean,"kind": string,"languages": (string)[],"literate": boolean,"origin": Json | null,"previous_character_id": string | null,"sire_label": string | null,"status": string,"temp_generation": number | null,"temp_generation_until": string | null,"tie_name": string | null,"tie_relation": string | null,"tie_state": string | null,"tie_threat": boolean,"true_clan": string | null,"true_generation": number | null,"true_sect": string | null,"updated_at": string,"vows_chosen_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id"?: string | null,"active_persona_id"?: string | null,"age_tier"?: string,"ambition"?: string | null,"chronicle_id": string,"concept"?: string | null,"consequence_from"?: string | null,"consequence_level"?: number,"consequence_pending"?: number | null,"content_limits"?: NonNullable<Json>,"convictions"?: NonNullable<Json>,"court_standing"?: string,"created_at"?: string,"disciplines_locked"?: boolean,"domitor_character_id"?: string | null,"estate"?: string | null,"gender"?: string | null,"guest_until"?: string | null,"id"?: string,"is_npc"?: boolean,"kind": string,"languages"?: (string)[],"literate"?: boolean,"origin"?: Json | null,"previous_character_id"?: string | null,"sire_label"?: string | null,"status"?: string,"temp_generation"?: number | null,"temp_generation_until"?: string | null,"tie_name"?: string | null,"tie_relation"?: string | null,"tie_state"?: string | null,"tie_threat"?: boolean,"true_clan"?: string | null,"true_generation"?: number | null,"true_sect"?: string | null,"updated_at"?: string,"vows_chosen_at"?: string | null
                  }
                  Update: {
                    "account_id"?: string | null,"active_persona_id"?: string | null,"age_tier"?: string,"ambition"?: string | null,"chronicle_id"?: string,"concept"?: string | null,"consequence_from"?: string | null,"consequence_level"?: number,"consequence_pending"?: number | null,"content_limits"?: NonNullable<Json>,"convictions"?: NonNullable<Json>,"court_standing"?: string,"created_at"?: string,"disciplines_locked"?: boolean,"domitor_character_id"?: string | null,"estate"?: string | null,"gender"?: string | null,"guest_until"?: string | null,"id"?: string,"is_npc"?: boolean,"kind"?: string,"languages"?: (string)[],"literate"?: boolean,"origin"?: Json | null,"previous_character_id"?: string | null,"sire_label"?: string | null,"status"?: string,"temp_generation"?: number | null,"temp_generation_until"?: string | null,"tie_name"?: string | null,"tie_relation"?: string | null,"tie_state"?: string | null,"tie_threat"?: boolean,"true_clan"?: string | null,"true_generation"?: number | null,"true_sect"?: string | null,"updated_at"?: string,"vows_chosen_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "character_active_persona_id_fkey"
      columns: ["active_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "character_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "character_domitor_character_id_fkey"
      columns: ["domitor_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "character_previous_character_id_fkey"
      columns: ["previous_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"character_condition": {
                  Row: {
                    "by_label": string | null,"character_id": string,"ended_at": string | null,"id": number,"kind": string,"started_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "by_label"?: string | null,"character_id": string,"ended_at"?: string | null,"id"?: never,"kind": string,"started_at"?: string
                  }
                  Update: {
                    "by_label"?: string | null,"character_id"?: string,"ended_at"?: string | null,"id"?: never,"kind"?: string,"started_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_condition_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"character_empire": {
                  Row: {
                    "character_id": string,"heat": number,"last_pressure": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"heat"?: number,"last_pressure"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "character_id"?: string,"heat"?: number,"last_pressure"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_empire_character_id_fkey"
      columns: ["character_id"]
isOneToOne: true
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"character_flag": {
                  Row: {
                    "character_id": string,"key": string,"set_at": string,"value": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"key": string,"set_at"?: string,"value": boolean
                  }
                  Update: {
                    "character_id"?: string,"key"?: string,"set_at"?: string,"value"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_flag_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"character_night": {
                  Row: {
                    "blood_paid": boolean,"character_id": string,"exposure": number | null,"first_active_at": string,"hours_left": number,"hours_max": number,"humanity": number | null,"hunt_failures": NonNullable<Json>,"night_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blood_paid"?: boolean,"character_id": string,"exposure"?: number | null,"first_active_at"?: string,"hours_left"?: number,"hours_max"?: number,"humanity"?: number | null,"hunt_failures"?: NonNullable<Json>,"night_id": string
                  }
                  Update: {
                    "blood_paid"?: boolean,"character_id"?: string,"exposure"?: number | null,"first_active_at"?: string,"hours_left"?: number,"hours_max"?: number,"humanity"?: number | null,"hunt_failures"?: NonNullable<Json>,"night_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_night_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "character_night_night_id_fkey"
      columns: ["night_id"]
isOneToOne: false
      referencedRelation: "night"
      referencedColumns: ["id"]
    }
                  ]
                },"character_sheet": {
                  Row: {
                    "abilities": NonNullable<Json>,"attributes": NonNullable<Json>,"backgrounds": NonNullable<Json>,"blood_cur": number,"character_id": string,"demeanor": string | null,"disciplines": NonNullable<Json>,"flaws": NonNullable<Json>,"health": NonNullable<Json>,"health_agg": number,"health_bashing": number,"health_lethal": number,"humanity": number,"merits": NonNullable<Json>,"nature": string | null,"profile_version": string,"specialties": NonNullable<Json>,"updated_at": string,"version": number,"virtues": NonNullable<Json>,"willpower_cur": number,"willpower_perm": number,"xp_unspent": number
                  }
                  ComputedFields: never
                  Insert: {
                    "abilities"?: NonNullable<Json>,"attributes"?: NonNullable<Json>,"backgrounds"?: NonNullable<Json>,"blood_cur"?: number,"character_id": string,"demeanor"?: string | null,"disciplines"?: NonNullable<Json>,"flaws"?: NonNullable<Json>,"health"?: NonNullable<Json>,"health_agg"?: number,"health_bashing"?: number,"health_lethal"?: number,"humanity"?: number,"merits"?: NonNullable<Json>,"nature"?: string | null,"profile_version"?: string,"specialties"?: NonNullable<Json>,"updated_at"?: string,"version"?: number,"virtues"?: NonNullable<Json>,"willpower_cur"?: number,"willpower_perm"?: number,"xp_unspent"?: number
                  }
                  Update: {
                    "abilities"?: NonNullable<Json>,"attributes"?: NonNullable<Json>,"backgrounds"?: NonNullable<Json>,"blood_cur"?: number,"character_id"?: string,"demeanor"?: string | null,"disciplines"?: NonNullable<Json>,"flaws"?: NonNullable<Json>,"health"?: NonNullable<Json>,"health_agg"?: number,"health_bashing"?: number,"health_lethal"?: number,"humanity"?: number,"merits"?: NonNullable<Json>,"nature"?: string | null,"profile_version"?: string,"specialties"?: NonNullable<Json>,"updated_at"?: string,"version"?: number,"virtues"?: NonNullable<Json>,"willpower_cur"?: number,"willpower_perm"?: number,"xp_unspent"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_sheet_character_id_fkey"
      columns: ["character_id"]
isOneToOne: true
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"character_story": {
                  Row: {
                    "character_id": string,"official": string,"true_story": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"official"?: string,"true_story"?: string,"updated_at"?: string
                  }
                  Update: {
                    "character_id"?: string,"official"?: string,"true_story"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "character_story_character_id_fkey"
      columns: ["character_id"]
isOneToOne: true
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"choice_event": {
                  Row: {
                    "at": string,"beast": string | null,"blood": number,"character_id": string,"choice_id": string,"clan": string | null,"conscience": string | null,"difficulty": number | null,"era": string,"expected": number | null,"game": string,"humanity": number,"id": number,"kind": string,"next_node": string | null,"node_id": string,"options": NonNullable<Json>,"outcome": string,"pool": number | null,"run_id": string,"story_id": string,"story_version": number,"successes": number | null,"willpower": number
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"beast"?: string | null,"blood"?: number,"character_id": string,"choice_id": string,"clan"?: string | null,"conscience"?: string | null,"difficulty"?: number | null,"era": string,"expected"?: number | null,"game": string,"humanity"?: number,"id"?: never,"kind": string,"next_node"?: string | null,"node_id": string,"options"?: NonNullable<Json>,"outcome": string,"pool"?: number | null,"run_id": string,"story_id": string,"story_version"?: number,"successes"?: number | null,"willpower"?: number
                  }
                  Update: {
                    "at"?: string,"beast"?: string | null,"blood"?: number,"character_id"?: string,"choice_id"?: string,"clan"?: string | null,"conscience"?: string | null,"difficulty"?: number | null,"era"?: string,"expected"?: number | null,"game"?: string,"humanity"?: number,"id"?: never,"kind"?: string,"next_node"?: string | null,"node_id"?: string,"options"?: NonNullable<Json>,"outcome"?: string,"pool"?: number | null,"run_id"?: string,"story_id"?: string,"story_version"?: number,"successes"?: number | null,"willpower"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "choice_event_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "choice_event_run_id_fkey"
      columns: ["run_id"]
isOneToOne: false
      referencedRelation: "story_run"
      referencedColumns: ["id"]
    }
                  ]
                },"chronicle": {
                  Row: {
                    "created_at": string,"era": string,"id": string,"mode": string,"name": string,"open_clans": (string)[],"slug": string,"solo_date": string | null,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"era"?: string,"id"?: string,"mode"?: string,"name": string,"open_clans"?: (string)[],"slug": string,"solo_date"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"era"?: string,"id"?: string,"mode"?: string,"name"?: string,"open_clans"?: (string)[],"slug"?: string,"solo_date"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chronicle_era_fkey"
      columns: ["era"]
isOneToOne: false
      referencedRelation: "era"
      referencedColumns: ["slug"]
    }
                  ]
                },"clan_prestige": {
                  Row: {
                    "character_id": string,"updated_at": string,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"updated_at"?: string,"value"?: number
                  }
                  Update: {
                    "character_id"?: string,"updated_at"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "clan_prestige_character_id_fkey"
      columns: ["character_id"]
isOneToOne: true
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"conflict": {
                  Row: {
                    "a_character_id": string,"a_persona_id": string,"a_state": NonNullable<Json>,"a_weapon": string,"b_character_id": string,"b_persona_id": string,"b_state": NonNullable<Json>,"b_weapon": string,"chronicle_id": string,"created_at": string,"ended_at": string | null,"goal": string,"id": string,"reason": string | null,"scene_id": string,"status": string,"stop_limit": number,"turn": number,"window_ends_at": string,"winner": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "a_character_id": string,"a_persona_id": string,"a_state": NonNullable<Json>,"a_weapon"?: string,"b_character_id": string,"b_persona_id": string,"b_state": NonNullable<Json>,"b_weapon"?: string,"chronicle_id": string,"created_at"?: string,"ended_at"?: string | null,"goal": string,"id"?: string,"reason"?: string | null,"scene_id": string,"status"?: string,"stop_limit": number,"turn"?: number,"window_ends_at": string,"winner"?: string | null
                  }
                  Update: {
                    "a_character_id"?: string,"a_persona_id"?: string,"a_state"?: NonNullable<Json>,"a_weapon"?: string,"b_character_id"?: string,"b_persona_id"?: string,"b_state"?: NonNullable<Json>,"b_weapon"?: string,"chronicle_id"?: string,"created_at"?: string,"ended_at"?: string | null,"goal"?: string,"id"?: string,"reason"?: string | null,"scene_id"?: string,"status"?: string,"stop_limit"?: number,"turn"?: number,"window_ends_at"?: string,"winner"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "conflict_a_character_id_fkey"
      columns: ["a_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conflict_a_persona_id_fkey"
      columns: ["a_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conflict_b_character_id_fkey"
      columns: ["b_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conflict_b_persona_id_fkey"
      columns: ["b_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conflict_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conflict_scene_id_fkey"
      columns: ["scene_id"]
isOneToOne: false
      referencedRelation: "scene"
      referencedColumns: ["id"]
    }
                  ]
                },"conflict_declaration": {
                  Row: {
                    "conflict_id": string,"created_at": string,"declaration": NonNullable<Json>,"side": string,"turn": number
                  }
                  ComputedFields: never
                  Insert: {
                    "conflict_id": string,"created_at"?: string,"declaration": NonNullable<Json>,"side": string,"turn": number
                  }
                  Update: {
                    "conflict_id"?: string,"created_at"?: string,"declaration"?: NonNullable<Json>,"side"?: string,"turn"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "conflict_declaration_conflict_id_fkey"
      columns: ["conflict_id"]
isOneToOne: false
      referencedRelation: "conflict"
      referencedColumns: ["id"]
    }
                  ]
                },"court_case": {
                  Row: {
                    "chronicle_id": string,"claim": NonNullable<Json>,"created_at": string,"deadline": string | null,"decided_at": string | null,"decided_by_label": string | null,"decision": string | null,"id": string,"kind": string,"opened_by_character_id": string | null,"opened_by_label": string | null,"status": string,"subject_character_id": string,"subject_persona_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"claim"?: NonNullable<Json>,"created_at"?: string,"deadline"?: string | null,"decided_at"?: string | null,"decided_by_label"?: string | null,"decision"?: string | null,"id"?: string,"kind"?: string,"opened_by_character_id"?: string | null,"opened_by_label"?: string | null,"status"?: string,"subject_character_id": string,"subject_persona_id": string
                  }
                  Update: {
                    "chronicle_id"?: string,"claim"?: NonNullable<Json>,"created_at"?: string,"deadline"?: string | null,"decided_at"?: string | null,"decided_by_label"?: string | null,"decision"?: string | null,"id"?: string,"kind"?: string,"opened_by_character_id"?: string | null,"opened_by_label"?: string | null,"status"?: string,"subject_character_id"?: string,"subject_persona_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "court_case_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_case_opened_by_character_id_fkey"
      columns: ["opened_by_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_case_subject_character_id_fkey"
      columns: ["subject_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "court_case_subject_persona_id_fkey"
      columns: ["subject_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"deed_log": {
                  Row: {
                    "character_id": string,"circles": (string)[],"created_at": string,"deed": string,"id": number,"night": string,"source": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"circles"?: (string)[],"created_at"?: string,"deed": string,"id"?: never,"night": string,"source"?: string | null
                  }
                  Update: {
                    "character_id"?: string,"circles"?: (string)[],"created_at"?: string,"deed"?: string,"id"?: never,"night"?: string,"source"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "deed_log_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"delayed_consequence": {
                  Row: {
                    "area_slug": string | null,"blood_max": number,"character_id": string,"done_at": string | null,"effects": NonNullable<Json>,"id": string,"note": string,"run_at": string,"source": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "area_slug"?: string | null,"blood_max"?: number,"character_id": string,"done_at"?: string | null,"effects": NonNullable<Json>,"id"?: string,"note"?: string,"run_at": string,"source"?: string,"title"?: string
                  }
                  Update: {
                    "area_slug"?: string | null,"blood_max"?: number,"character_id"?: string,"done_at"?: string | null,"effects"?: NonNullable<Json>,"id"?: string,"note"?: string,"run_at"?: string,"source"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "delayed_consequence_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"district": {
                  Row: {
                    "chronicle_id": string,"description": string,"id": string,"name": string,"region_id": string | null,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"description"?: string,"id"?: string,"name": string,"region_id"?: string | null,"slug": string
                  }
                  Update: {
                    "chronicle_id"?: string,"description"?: string,"id"?: string,"name"?: string,"region_id"?: string | null,"slug"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "district_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "district_region_id_fkey"
      columns: ["region_id"]
isOneToOne: false
      referencedRelation: "region"
      referencedColumns: ["id"]
    }
                  ]
                },"domain_event": {
                  Row: {
                    "actor": NonNullable<Json>,"aggregate_id": string,"aggregate_type": string,"caused_by_action_id": string | null,"chapter_id": string | null,"chronicle_id": string,"created_at": string,"id": number,"night_id": string | null,"payload": NonNullable<Json>,"type": string,"uuid": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor"?: NonNullable<Json>,"aggregate_id": string,"aggregate_type": string,"caused_by_action_id"?: string | null,"chapter_id"?: string | null,"chronicle_id": string,"created_at"?: string,"id"?: never,"night_id"?: string | null,"payload"?: NonNullable<Json>,"type": string,"uuid"?: string
                  }
                  Update: {
                    "actor"?: NonNullable<Json>,"aggregate_id"?: string,"aggregate_type"?: string,"caused_by_action_id"?: string | null,"chapter_id"?: string | null,"chronicle_id"?: string,"created_at"?: string,"id"?: never,"night_id"?: string | null,"payload"?: NonNullable<Json>,"type"?: string,"uuid"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "domain_event_caused_by_action_id_fkey"
      columns: ["caused_by_action_id"]
isOneToOne: false
      referencedRelation: "action"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "domain_event_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "domain_event_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "domain_event_night_id_fkey"
      columns: ["night_id"]
isOneToOne: false
      referencedRelation: "night"
      referencedColumns: ["id"]
    }
                  ]
                },"economy_ledger": {
                  Row: {
                    "capital": number,"chapter_id": string | null,"character_id": string,"created_at": string,"id": string,"influence": number,"intel": number,"kind": string,"note": string,"sphere": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "capital"?: number,"chapter_id"?: string | null,"character_id": string,"created_at"?: string,"id"?: string,"influence"?: number,"intel"?: number,"kind": string,"note"?: string,"sphere"?: string | null
                  }
                  Update: {
                    "capital"?: number,"chapter_id"?: string | null,"character_id"?: string,"created_at"?: string,"id"?: string,"influence"?: number,"intel"?: number,"kind"?: string,"note"?: string,"sphere"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "economy_ledger_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "economy_ledger_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"economy_settlement": {
                  Row: {
                    "chapter_id": string,"settled_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id": string,"settled_at"?: string
                  }
                  Update: {
                    "chapter_id"?: string,"settled_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "economy_settlement_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: true
      referencedRelation: "chapter"
      referencedColumns: ["id"]
    }
                  ]
                },"edict": {
                  Row: {
                    "body": string,"chronicle_id": string,"created_at": string,"effective_from": string,"id": string,"issuer_label": string,"revoked_at": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"chronicle_id": string,"created_at"?: string,"effective_from"?: string,"id"?: string,"issuer_label": string,"revoked_at"?: string | null,"title": string
                  }
                  Update: {
                    "body"?: string,"chronicle_id"?: string,"created_at"?: string,"effective_from"?: string,"id"?: string,"issuer_label"?: string,"revoked_at"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "edict_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"ending_archive": {
                  Row: {
                    "account_id": string,"character_id": string | null,"first_at": string,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"character_id"?: string | null,"first_at"?: string,"key": string
                  }
                  Update: {
                    "account_id"?: string,"character_id"?: string | null,"first_at"?: string,"key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ending_archive_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ending_archive_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"ensemble_fate": {
                  Row: {
                    "changed_at": string,"chronicle_id": string,"ensemble": string,"fate": string,"member": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"chronicle_id": string,"ensemble": string,"fate"?: string,"member": string
                  }
                  Update: {
                    "changed_at"?: string,"chronicle_id"?: string,"ensemble"?: string,"fate"?: string,"member"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ensemble_fate_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"ensemble_seen": {
                  Row: {
                    "character_id": string,"ensemble": string,"member": string,"named": boolean,"seen_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"ensemble": string,"member": string,"named"?: boolean,"seen_at"?: string
                  }
                  Update: {
                    "character_id"?: string,"ensemble"?: string,"member"?: string,"named"?: boolean,"seen_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ensemble_seen_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"epithet_record": {
                  Row: {
                    "character_id": string,"epithet": string,"reinforced": string,"since": string,"state": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"epithet": string,"reinforced": string,"since": string,"state": string
                  }
                  Update: {
                    "character_id"?: string,"epithet"?: string,"reinforced"?: string,"since"?: string,"state"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "epithet_record_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"era": {
                  Row: {
                    "default_modules": NonNullable<Json>,"name": string,"slug": string,"year": number
                  }
                  ComputedFields: never
                  Insert: {
                    "default_modules": NonNullable<Json>,"name": string,"slug": string,"year": number
                  }
                  Update: {
                    "default_modules"?: NonNullable<Json>,"name"?: string,"slug"?: string,"year"?: number
                  }
                  Relationships: [
                    
                  ]
                },"event": {
                  Row: {
                    "cancelled_at": string | null,"chronicle_id": string,"created_at": string,"description": string,"ends_at": string,"host_character_id": string,"host_persona_id": string,"id": string,"kind": string,"place_id": string,"starts_at": string,"title": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancelled_at"?: string | null,"chronicle_id": string,"created_at"?: string,"description"?: string,"ends_at": string,"host_character_id": string,"host_persona_id": string,"id"?: string,"kind"?: string,"place_id": string,"starts_at": string,"title": string,"visibility"?: string
                  }
                  Update: {
                    "cancelled_at"?: string | null,"chronicle_id"?: string,"created_at"?: string,"description"?: string,"ends_at"?: string,"host_character_id"?: string,"host_persona_id"?: string,"id"?: string,"kind"?: string,"place_id"?: string,"starts_at"?: string,"title"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_host_character_id_fkey"
      columns: ["host_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_host_persona_id_fkey"
      columns: ["host_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    }
                  ]
                },"event_invite": {
                  Row: {
                    "character_id": string,"event_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"event_id": string
                  }
                  Update: {
                    "character_id"?: string,"event_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_invite_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_invite_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event"
      referencedColumns: ["id"]
    }
                  ]
                },"event_rsvp": {
                  Row: {
                    "character_id": string,"event_id": string,"note": string,"proposed_at": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"event_id": string,"note"?: string,"proposed_at"?: string | null,"status": string,"updated_at"?: string
                  }
                  Update: {
                    "character_id"?: string,"event_id"?: string,"note"?: string,"proposed_at"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_rsvp_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_rsvp_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "event"
      referencedColumns: ["id"]
    }
                  ]
                },"evidence": {
                  Row: {
                    "area_id": string | null,"body": string | null,"chronicle_id": string,"created_at": string,"found_by_character_id": string | null,"holder_character_id": string,"id": string,"points_to_persona_id": string | null,"source": string,"story_key": string | null,"summary": string,"trace_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: string | null,"body"?: string | null,"chronicle_id": string,"created_at"?: string,"found_by_character_id"?: string | null,"holder_character_id": string,"id"?: string,"points_to_persona_id"?: string | null,"source": string,"story_key"?: string | null,"summary": string,"trace_id"?: string | null
                  }
                  Update: {
                    "area_id"?: string | null,"body"?: string | null,"chronicle_id"?: string,"created_at"?: string,"found_by_character_id"?: string | null,"holder_character_id"?: string,"id"?: string,"points_to_persona_id"?: string | null,"source"?: string,"story_key"?: string | null,"summary"?: string,"trace_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "evidence_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "area"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_found_by_character_id_fkey"
      columns: ["found_by_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_holder_character_id_fkey"
      columns: ["holder_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_points_to_persona_id_fkey"
      columns: ["points_to_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"evidence_offer": {
                  Row: {
                    "chronicle_id": string,"counter_text": string | null,"created_at": string,"decided_at": string | null,"evidence_id": string,"expiry_noticed": boolean,"from_character_id": string,"from_persona_id": string,"id": string,"respond_by": string,"status": string,"terms": string,"to_character_id": string,"to_persona_id": string,"offer_state": string | null
                  }
                  ComputedFields: "offer_state"
                  Insert: {
                    "chronicle_id": string,"counter_text"?: string | null,"created_at"?: string,"decided_at"?: string | null,"evidence_id": string,"expiry_noticed"?: boolean,"from_character_id": string,"from_persona_id": string,"id"?: string,"respond_by": string,"status"?: string,"terms": string,"to_character_id": string,"to_persona_id": string
                  }
                  Update: {
                    "chronicle_id"?: string,"counter_text"?: string | null,"created_at"?: string,"decided_at"?: string | null,"evidence_id"?: string,"expiry_noticed"?: boolean,"from_character_id"?: string,"from_persona_id"?: string,"id"?: string,"respond_by"?: string,"status"?: string,"terms"?: string,"to_character_id"?: string,"to_persona_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "evidence_offer_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_offer_evidence_id_fkey"
      columns: ["evidence_id"]
isOneToOne: false
      referencedRelation: "evidence"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_offer_from_character_id_fkey"
      columns: ["from_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_offer_from_persona_id_fkey"
      columns: ["from_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_offer_to_character_id_fkey"
      columns: ["to_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_offer_to_persona_id_fkey"
      columns: ["to_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"haven": {
                  Row: {
                    "area_id": string,"character_id": string,"created_at": string,"daylight": number,"discretion": number,"id": string,"lie_found_at": string | null,"name": string,"official_area_id": string | null,"official_name": string | null,"rooms": (string)[],"security": number,"storage": number
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id": string,"character_id": string,"created_at"?: string,"daylight"?: number,"discretion"?: number,"id"?: string,"lie_found_at"?: string | null,"name": string,"official_area_id"?: string | null,"official_name"?: string | null,"rooms"?: (string)[],"security"?: number,"storage"?: number
                  }
                  Update: {
                    "area_id"?: string,"character_id"?: string,"created_at"?: string,"daylight"?: number,"discretion"?: number,"id"?: string,"lie_found_at"?: string | null,"name"?: string,"official_area_id"?: string | null,"official_name"?: string | null,"rooms"?: (string)[],"security"?: number,"storage"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "haven_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "area"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "haven_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "haven_official_area_id_fkey"
      columns: ["official_area_id"]
isOneToOne: false
      referencedRelation: "area"
      referencedColumns: ["id"]
    }
                  ]
                },"hound": {
                  Row: {
                    "chronicle_id": string,"created_at": string,"district_id": string,"id": string,"sheriff_character_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"created_at"?: string,"district_id": string,"id"?: string,"sheriff_character_id": string
                  }
                  Update: {
                    "chronicle_id"?: string,"created_at"?: string,"district_id"?: string,"id"?: string,"sheriff_character_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hound_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hound_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "district"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hound_sheriff_character_id_fkey"
      columns: ["sheriff_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"hunt": {
                  Row: {
                    "announcement": string,"chronicle_id": string,"closes_at": string,"giver_label": string,"giver_npc": string | null,"id": string,"opens_at": string,"prize_boon": string | null,"prize_capital": number,"prize_text": string,"reveal_key": string | null,"reveal_text": string | null,"reveal_title": string | null,"slug": string,"status": string,"title": string,"winner_character_id": string | null,"won_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "announcement": string,"chronicle_id": string,"closes_at": string,"giver_label": string,"giver_npc"?: string | null,"id"?: string,"opens_at"?: string,"prize_boon"?: string | null,"prize_capital"?: number,"prize_text": string,"reveal_key"?: string | null,"reveal_text"?: string | null,"reveal_title"?: string | null,"slug": string,"status"?: string,"title": string,"winner_character_id"?: string | null,"won_at"?: string | null
                  }
                  Update: {
                    "announcement"?: string,"chronicle_id"?: string,"closes_at"?: string,"giver_label"?: string,"giver_npc"?: string | null,"id"?: string,"opens_at"?: string,"prize_boon"?: string | null,"prize_capital"?: number,"prize_text"?: string,"reveal_key"?: string | null,"reveal_text"?: string | null,"reveal_title"?: string | null,"slug"?: string,"status"?: string,"title"?: string,"winner_character_id"?: string | null,"won_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "hunt_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hunt_winner_character_id_fkey"
      columns: ["winner_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"hunt_clue": {
                  Row: {
                    "hunt_id": string,"n": number,"place_id": string,"text": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hunt_id": string,"n": number,"place_id": string,"text": string,"title": string
                  }
                  Update: {
                    "hunt_id"?: string,"n"?: number,"place_id"?: string,"text"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "hunt_clue_hunt_id_fkey"
      columns: ["hunt_id"]
isOneToOne: false
      referencedRelation: "hunt"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hunt_clue_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    }
                  ]
                },"hunt_find": {
                  Row: {
                    "character_id": string,"found_at": string,"hunt_id": string,"n": number
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"found_at"?: string,"hunt_id": string,"n": number
                  }
                  Update: {
                    "character_id"?: string,"found_at"?: string,"hunt_id"?: string,"n"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "hunt_find_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "hunt_find_hunt_id_fkey"
      columns: ["hunt_id"]
isOneToOne: false
      referencedRelation: "hunt"
      referencedColumns: ["id"]
    }
                  ]
                },"insight": {
                  Row: {
                    "character_id": string,"created_at": string,"key": string,"text": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"created_at"?: string,"key": string,"text": string,"title": string
                  }
                  Update: {
                    "character_id"?: string,"created_at"?: string,"key"?: string,"text"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "insight_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"item": {
                  Row: {
                    "chronicle_id": string,"description": string,"holder_character_id": string | null,"id": string,"key": string,"name": string,"place_id": string | null,"state": string,"updated_at": string,"wear": number
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"description"?: string,"holder_character_id"?: string | null,"id"?: string,"key": string,"name": string,"place_id"?: string | null,"state"?: string,"updated_at"?: string,"wear"?: number
                  }
                  Update: {
                    "chronicle_id"?: string,"description"?: string,"holder_character_id"?: string | null,"id"?: string,"key"?: string,"name"?: string,"place_id"?: string | null,"state"?: string,"updated_at"?: string,"wear"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "item_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "item_holder_character_id_fkey"
      columns: ["holder_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "item_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    }
                  ]
                },"knowledge_entry": {
                  Row: {
                    "certainty": string,"field": string,"id": string,"learned_at": string,"observer_character_id": string,"persona_id": string,"source": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "certainty": string,"field": string,"id"?: string,"learned_at"?: string,"observer_character_id": string,"persona_id": string,"source": string,"value": string
                  }
                  Update: {
                    "certainty"?: string,"field"?: string,"id"?: string,"learned_at"?: string,"observer_character_id"?: string,"persona_id"?: string,"source"?: string,"value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "knowledge_entry_observer_character_id_fkey"
      columns: ["observer_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "knowledge_entry_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"knowledge_item": {
                  Row: {
                    "body": string,"certainty": string,"character_id": string,"created_at": string,"id": string,"key": string,"source_label": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"certainty"?: string,"character_id": string,"created_at"?: string,"id"?: string,"key": string,"source_label"?: string,"title": string
                  }
                  Update: {
                    "body"?: string,"certainty"?: string,"character_id"?: string,"created_at"?: string,"id"?: string,"key"?: string,"source_label"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "knowledge_item_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"legacy_key": {
                  Row: {
                    "account_id": string,"character_id": string,"id": number,"key": string,"recorded_at": string,"sealed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"character_id": string,"id"?: never,"key": string,"recorded_at"?: string,"sealed_at"?: string | null
                  }
                  Update: {
                    "account_id"?: string,"character_id"?: string,"id"?: never,"key"?: string,"recorded_at"?: string,"sealed_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "legacy_key_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "legacy_key_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"letter": {
                  Row: {
                    "body": string,"chronicle_id": string,"deliver_at": string,"delivered_at": string | null,"from_character_id": string,"from_persona_id": string,"id": string,"sent_at": string,"to_character_id": string,"to_persona_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"chronicle_id": string,"deliver_at": string,"delivered_at"?: string | null,"from_character_id": string,"from_persona_id": string,"id"?: string,"sent_at"?: string,"to_character_id": string,"to_persona_id": string
                  }
                  Update: {
                    "body"?: string,"chronicle_id"?: string,"deliver_at"?: string,"delivered_at"?: string | null,"from_character_id"?: string,"from_persona_id"?: string,"id"?: string,"sent_at"?: string,"to_character_id"?: string,"to_persona_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "letter_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "letter_from_character_id_fkey"
      columns: ["from_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "letter_from_persona_id_fkey"
      columns: ["from_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "letter_to_character_id_fkey"
      columns: ["to_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "letter_to_persona_id_fkey"
      columns: ["to_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"lore_fragment": {
                  Row: {
                    "body": string,"character_id": string,"learned_at": string,"lore_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"character_id": string,"learned_at"?: string,"lore_id": string,"title": string
                  }
                  Update: {
                    "body"?: string,"character_id"?: string,"learned_at"?: string,"lore_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lore_fragment_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"mandate": {
                  Row: {
                    "holder_character_id": string,"holder_persona_id": string,"id": string,"office_id": string,"revoked_at": string | null,"valid_from": string
                  }
                  ComputedFields: never
                  Insert: {
                    "holder_character_id": string,"holder_persona_id": string,"id"?: string,"office_id": string,"revoked_at"?: string | null,"valid_from"?: string
                  }
                  Update: {
                    "holder_character_id"?: string,"holder_persona_id"?: string,"id"?: string,"office_id"?: string,"revoked_at"?: string | null,"valid_from"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mandate_holder_character_id_fkey"
      columns: ["holder_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mandate_holder_persona_id_fkey"
      columns: ["holder_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mandate_office_id_fkey"
      columns: ["office_id"]
isOneToOne: false
      referencedRelation: "office"
      referencedColumns: ["id"]
    }
                  ]
                },"news_item": {
                  Row: {
                    "area_id": string | null,"body": string,"chronicle_id": string,"created_at": string,"headline": string,"id": string,"medium": string,"trace_id": string | null,"truth": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: string | null,"body"?: string,"chronicle_id": string,"created_at"?: string,"headline": string,"id"?: string,"medium": string,"trace_id"?: string | null,"truth"?: NonNullable<Json>
                  }
                  Update: {
                    "area_id"?: string | null,"body"?: string,"chronicle_id"?: string,"created_at"?: string,"headline"?: string,"id"?: string,"medium"?: string,"trace_id"?: string | null,"truth"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "news_item_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "area"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "news_item_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"night": {
                  Row: {
                    "chapter_id": string,"chronicle_id": string,"closed_at": string | null,"date": string,"ends_at": string,"id": string,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id": string,"chronicle_id": string,"closed_at"?: string | null,"date": string,"ends_at": string,"id"?: string,"starts_at": string
                  }
                  Update: {
                    "chapter_id"?: string,"chronicle_id"?: string,"closed_at"?: string | null,"date"?: string,"ends_at"?: string,"id"?: string,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "night_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "night_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"npc": {
                  Row: {
                    "chronicle_id": string,"id": string,"kind": string,"name": string,"persona_id": string | null,"short_desc": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"id"?: string,"kind": string,"name": string,"persona_id"?: string | null,"short_desc"?: string,"slug": string
                  }
                  Update: {
                    "chronicle_id"?: string,"id"?: string,"kind"?: string,"name"?: string,"persona_id"?: string | null,"short_desc"?: string,"slug"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "npc_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "npc_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"npc_dossier_fact": {
                  Row: {
                    "body": string,"character_id": string,"field": string,"gives": string | null,"learned_at": string,"npc_id": string,"secret_key": string,"used": string | null,"value": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"character_id": string,"field": string,"gives"?: string | null,"learned_at"?: string,"npc_id": string,"secret_key"?: string,"used"?: string | null,"value"?: number | null
                  }
                  Update: {
                    "body"?: string,"character_id"?: string,"field"?: string,"gives"?: string | null,"learned_at"?: string,"npc_id"?: string,"secret_key"?: string,"used"?: string | null,"value"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "npc_dossier_fact_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "npc_dossier_fact_npc_id_fkey"
      columns: ["npc_id"]
isOneToOne: false
      referencedRelation: "npc"
      referencedColumns: ["id"]
    }
                  ]
                },"npc_memory": {
                  Row: {
                    "attitude": number,"beliefs": (string)[],"character_id": string,"first_met_at": string,"history": NonNullable<Json>,"looked_into": string | null,"loyalty": number,"marks": (string)[],"npc_id": string,"respect": number,"trust": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attitude"?: number,"beliefs"?: (string)[],"character_id": string,"first_met_at"?: string,"history"?: NonNullable<Json>,"looked_into"?: string | null,"loyalty"?: number,"marks"?: (string)[],"npc_id": string,"respect"?: number,"trust"?: number,"updated_at"?: string
                  }
                  Update: {
                    "attitude"?: number,"beliefs"?: (string)[],"character_id"?: string,"first_met_at"?: string,"history"?: NonNullable<Json>,"looked_into"?: string | null,"loyalty"?: number,"marks"?: (string)[],"npc_id"?: string,"respect"?: number,"trust"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "npc_memory_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "npc_memory_npc_id_fkey"
      columns: ["npc_id"]
isOneToOne: false
      referencedRelation: "npc"
      referencedColumns: ["id"]
    }
                  ]
                },"npc_presence": {
                  Row: {
                    "from_hour": number,"npc_id": string,"place_id": string,"to_hour": number
                  }
                  ComputedFields: never
                  Insert: {
                    "from_hour": number,"npc_id": string,"place_id": string,"to_hour": number
                  }
                  Update: {
                    "from_hour"?: number,"npc_id"?: string,"place_id"?: string,"to_hour"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "npc_presence_npc_id_fkey"
      columns: ["npc_id"]
isOneToOne: false
      referencedRelation: "npc"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "npc_presence_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    }
                  ]
                },"observation": {
                  Row: {
                    "channel": string,"event_id": number,"id": string,"learned_at": string,"observed_at": string,"params": NonNullable<Json>,"read_at": string | null,"recipient_character_id": string,"scene_id": string | null,"shown_persona_ids": (string)[],"template": string
                  }
                  ComputedFields: never
                  Insert: {
                    "channel"?: string,"event_id": number,"id"?: string,"learned_at"?: string,"observed_at"?: string,"params"?: NonNullable<Json>,"read_at"?: string | null,"recipient_character_id": string,"scene_id"?: string | null,"shown_persona_ids"?: (string)[],"template": string
                  }
                  Update: {
                    "channel"?: string,"event_id"?: number,"id"?: string,"learned_at"?: string,"observed_at"?: string,"params"?: NonNullable<Json>,"read_at"?: string | null,"recipient_character_id"?: string,"scene_id"?: string | null,"shown_persona_ids"?: (string)[],"template"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "observation_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "domain_event"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "observation_recipient_character_id_fkey"
      columns: ["recipient_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "observation_scene_id_fkey"
      columns: ["scene_id"]
isOneToOne: false
      referencedRelation: "scene"
      referencedColumns: ["id"]
    }
                  ]
                },"office": {
                  Row: {
                    "chronicle_id": string,"id": string,"kind": string,"name": string,"piece": string,"scope_clan": string | null,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"id"?: string,"kind": string,"name": string,"piece"?: string,"scope_clan"?: string | null,"sort"?: number
                  }
                  Update: {
                    "chronicle_id"?: string,"id"?: string,"kind"?: string,"name"?: string,"piece"?: string,"scope_clan"?: string | null,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "office_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"office_race": {
                  Row: {
                    "chronicle_id": string,"closes_at": string,"decided_at": string | null,"id": string,"npc_candidate": string | null,"npc_weight": number,"office_kind": string,"slug": string,"status": string,"title": string,"winner_character_id": string | null,"winner_label": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"closes_at": string,"decided_at"?: string | null,"id"?: string,"npc_candidate"?: string | null,"npc_weight"?: number,"office_kind": string,"slug": string,"status"?: string,"title": string,"winner_character_id"?: string | null,"winner_label"?: string | null
                  }
                  Update: {
                    "chronicle_id"?: string,"closes_at"?: string,"decided_at"?: string | null,"id"?: string,"npc_candidate"?: string | null,"npc_weight"?: number,"office_kind"?: string,"slug"?: string,"status"?: string,"title"?: string,"winner_character_id"?: string | null,"winner_label"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "office_race_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "office_race_winner_character_id_fkey"
      columns: ["winner_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"ooc_post": {
                  Row: {
                    "account_id": string,"body": string,"channel": string,"created_at": string,"id": string,"removed_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"body": string,"channel": string,"created_at"?: string,"id"?: string,"removed_at"?: string | null
                  }
                  Update: {
                    "account_id"?: string,"body"?: string,"channel"?: string,"created_at"?: string,"id"?: string,"removed_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "ooc_post_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    }
                  ]
                },"opening": {
                  Row: {
                    "body": string,"chronicle_id": string,"cost_hours": number,"created_at": string,"created_by_character_id": string | null,"deadline": string,"from_label": string,"id": string,"key": string,"npc_id": string | null,"place_id": string | null,"scenario_id": string | null,"source": string,"thanks": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"chronicle_id": string,"cost_hours"?: number,"created_at"?: string,"created_by_character_id"?: string | null,"deadline": string,"from_label": string,"id"?: string,"key": string,"npc_id"?: string | null,"place_id"?: string | null,"scenario_id"?: string | null,"source": string,"thanks"?: string | null,"title": string
                  }
                  Update: {
                    "body"?: string,"chronicle_id"?: string,"cost_hours"?: number,"created_at"?: string,"created_by_character_id"?: string | null,"deadline"?: string,"from_label"?: string,"id"?: string,"key"?: string,"npc_id"?: string | null,"place_id"?: string | null,"scenario_id"?: string | null,"source"?: string,"thanks"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "opening_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "opening_created_by_character_id_fkey"
      columns: ["created_by_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "opening_npc_id_fkey"
      columns: ["npc_id"]
isOneToOne: false
      referencedRelation: "npc"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "opening_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "opening_scenario_id_fkey"
      columns: ["scenario_id"]
isOneToOne: false
      referencedRelation: "scenario"
      referencedColumns: ["id"]
    }
                  ]
                },"opening_recipient": {
                  Row: {
                    "answer": string | null,"answered_at": string | null,"character_id": string,"created_at": string,"opening_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer"?: string | null,"answered_at"?: string | null,"character_id": string,"created_at"?: string,"opening_id": string,"status"?: string
                  }
                  Update: {
                    "answer"?: string | null,"answered_at"?: string | null,"character_id"?: string,"created_at"?: string,"opening_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "opening_recipient_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "opening_recipient_opening_id_fkey"
      columns: ["opening_id"]
isOneToOne: false
      referencedRelation: "opening"
      referencedColumns: ["id"]
    }
                  ]
                },"person_trace": {
                  Row: {
                    "character_id": string,"created_at": string,"id": number,"key": string,"kind": string,"note": string,"person": string,"place": string,"source": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"created_at"?: string,"id"?: never,"key": string,"kind": string,"note": string,"person": string,"place": string,"source"?: string | null
                  }
                  Update: {
                    "character_id"?: string,"created_at"?: string,"id"?: never,"key"?: string,"kind"?: string,"note"?: string,"person"?: string,"place"?: string,"source"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "person_trace_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"persona": {
                  Row: {
                    "appearance_id": string | null,"character_id": string,"claimed_clan": string | null,"claimed_title": string | null,"created_at": string,"display_name": string,"epithet": string | null,"id": string,"is_primary": boolean,"portrait_path": string | null,"retired_at": string | null,"short_desc": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "appearance_id"?: string | null,"character_id": string,"claimed_clan"?: string | null,"claimed_title"?: string | null,"created_at"?: string,"display_name": string,"epithet"?: string | null,"id"?: string,"is_primary"?: boolean,"portrait_path"?: string | null,"retired_at"?: string | null,"short_desc"?: string,"updated_at"?: string
                  }
                  Update: {
                    "appearance_id"?: string | null,"character_id"?: string,"claimed_clan"?: string | null,"claimed_title"?: string | null,"created_at"?: string,"display_name"?: string,"epithet"?: string | null,"id"?: string,"is_primary"?: boolean,"portrait_path"?: string | null,"retired_at"?: string | null,"short_desc"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "persona_appearance_id_fkey"
      columns: ["appearance_id"]
isOneToOne: false
      referencedRelation: "appearance"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "persona_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"persona_block": {
                  Row: {
                    "character_id": string,"created_at": string,"persona_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"created_at"?: string,"persona_id": string
                  }
                  Update: {
                    "character_id"?: string,"created_at"?: string,"persona_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "persona_block_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "persona_block_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"persona_link": {
                  Row: {
                    "certainty": string,"created_at": string,"id": string,"observer_character_id": string,"persona_a": string,"persona_b": string,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "certainty"?: string,"created_at"?: string,"id"?: string,"observer_character_id": string,"persona_a": string,"persona_b": string,"source": string
                  }
                  Update: {
                    "certainty"?: string,"created_at"?: string,"id"?: string,"observer_character_id"?: string,"persona_a"?: string,"persona_b"?: string,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "persona_link_observer_character_id_fkey"
      columns: ["observer_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "persona_link_persona_a_fkey"
      columns: ["persona_a"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "persona_link_persona_b_fkey"
      columns: ["persona_b"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"phone_message": {
                  Row: {
                    "body": string,"character_id": string,"created_at": string,"from_me": boolean,"id": string,"npc_id": string,"read_at": string | null,"via": string,"visible_on": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"character_id": string,"created_at"?: string,"from_me": boolean,"id"?: string,"npc_id": string,"read_at"?: string | null,"via"?: string,"visible_on"?: string | null
                  }
                  Update: {
                    "body"?: string,"character_id"?: string,"created_at"?: string,"from_me"?: boolean,"id"?: string,"npc_id"?: string,"read_at"?: string | null,"via"?: string,"visible_on"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "phone_message_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "phone_message_npc_id_fkey"
      columns: ["npc_id"]
isOneToOne: false
      referencedRelation: "npc"
      referencedColumns: ["id"]
    }
                  ]
                },"place": {
                  Row: {
                    "area_id": string | null,"chronicle_id": string,"closes_at": string | null,"created_at": string,"description": string,"host_character_id": string | null,"id": string,"is_elysium": boolean,"kind": string,"map_x": number | null,"map_y": number | null,"mood": string,"name": string,"region_id": string | null,"rules": NonNullable<Json>,"slug": string,"visibility": string,"witness_sensitivity": number
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: string | null,"chronicle_id": string,"closes_at"?: string | null,"created_at"?: string,"description"?: string,"host_character_id"?: string | null,"id"?: string,"is_elysium"?: boolean,"kind": string,"map_x"?: number | null,"map_y"?: number | null,"mood"?: string,"name": string,"region_id"?: string | null,"rules"?: NonNullable<Json>,"slug": string,"visibility"?: string,"witness_sensitivity"?: number
                  }
                  Update: {
                    "area_id"?: string | null,"chronicle_id"?: string,"closes_at"?: string | null,"created_at"?: string,"description"?: string,"host_character_id"?: string | null,"id"?: string,"is_elysium"?: boolean,"kind"?: string,"map_x"?: number | null,"map_y"?: number | null,"mood"?: string,"name"?: string,"region_id"?: string | null,"rules"?: NonNullable<Json>,"slug"?: string,"visibility"?: string,"witness_sensitivity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "area"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_host_character_id_fkey"
      columns: ["host_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "place_region_id_fkey"
      columns: ["region_id"]
isOneToOne: false
      referencedRelation: "region"
      referencedColumns: ["id"]
    }
                  ]
                },"place_event_seen": {
                  Row: {
                    "character_id": string,"event_key": string,"seen_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"event_key": string,"seen_at"?: string
                  }
                  Update: {
                    "character_id"?: string,"event_key"?: string,"seen_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "place_event_seen_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"platform_role": {
                  Row: {
                    "account_id": string,"created_at": string,"role": string,"scope": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"created_at"?: string,"role": string,"scope"?: NonNullable<Json>
                  }
                  Update: {
                    "account_id"?: string,"created_at"?: string,"role"?: string,"scope"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "platform_role_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    }
                  ]
                },"player_request": {
                  Row: {
                    "chronicle_id": string,"counter_text": string | null,"created_at": string,"decided_at": string | null,"expiry_noticed": boolean,"from_character_id": string,"from_persona_id": string,"id": string,"kind": string,"respond_by": string,"status": string,"text": string,"to_character_id": string,"to_persona_id": string,"vouch_called": boolean,"vouch_until": string | null,"witness_key": string | null,"request_state": string | null
                  }
                  ComputedFields: "request_state"
                  Insert: {
                    "chronicle_id": string,"counter_text"?: string | null,"created_at"?: string,"decided_at"?: string | null,"expiry_noticed"?: boolean,"from_character_id": string,"from_persona_id": string,"id"?: string,"kind": string,"respond_by": string,"status"?: string,"text": string,"to_character_id": string,"to_persona_id": string,"vouch_called"?: boolean,"vouch_until"?: string | null,"witness_key"?: string | null
                  }
                  Update: {
                    "chronicle_id"?: string,"counter_text"?: string | null,"created_at"?: string,"decided_at"?: string | null,"expiry_noticed"?: boolean,"from_character_id"?: string,"from_persona_id"?: string,"id"?: string,"kind"?: string,"respond_by"?: string,"status"?: string,"text"?: string,"to_character_id"?: string,"to_persona_id"?: string,"vouch_called"?: boolean,"vouch_until"?: string | null,"witness_key"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_request_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_request_from_character_id_fkey"
      columns: ["from_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_request_from_persona_id_fkey"
      columns: ["from_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_request_to_character_id_fkey"
      columns: ["to_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_request_to_persona_id_fkey"
      columns: ["to_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"post": {
                  Row: {
                    "addressed_to": (string)[] | null,"author_character_id": string,"author_persona_id": string,"body": string,"created_at": string,"edited_at": string | null,"id": string,"mode": string,"scene_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "addressed_to"?: (string)[] | null,"author_character_id": string,"author_persona_id": string,"body": string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"mode": string,"scene_id": string
                  }
                  Update: {
                    "addressed_to"?: (string)[] | null,"author_character_id"?: string,"author_persona_id"?: string,"body"?: string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"mode"?: string,"scene_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "post_author_character_id_fkey"
      columns: ["author_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_author_persona_id_fkey"
      columns: ["author_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "post_scene_id_fkey"
      columns: ["scene_id"]
isOneToOne: false
      referencedRelation: "scene"
      referencedColumns: ["id"]
    }
                  ]
                },"progeny": {
                  Row: {
                    "character_id": string,"clan": string | null,"created_at": string,"fate": string,"id": string,"name": string,"note": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"clan"?: string | null,"created_at"?: string,"fate"?: string,"id"?: string,"name": string,"note"?: string
                  }
                  Update: {
                    "character_id"?: string,"clan"?: string | null,"created_at"?: string,"fate"?: string,"id"?: string,"name"?: string,"note"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "progeny_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"purse": {
                  Row: {
                    "capital": number,"character_id": string,"home_sphere": string,"influence": NonNullable<Json>,"intel": number,"updated_at": string,"upkeep_warned": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "capital"?: number,"character_id": string,"home_sphere"?: string,"influence"?: NonNullable<Json>,"intel"?: number,"updated_at"?: string,"upkeep_warned"?: boolean
                  }
                  Update: {
                    "capital"?: number,"character_id"?: string,"home_sphere"?: string,"influence"?: NonNullable<Json>,"intel"?: number,"updated_at"?: string,"upkeep_warned"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "purse_character_id_fkey"
      columns: ["character_id"]
isOneToOne: true
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"race_candidate": {
                  Row: {
                    "character_id": string,"declared_at": string,"persona_id": string,"race_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"declared_at"?: string,"persona_id": string,"race_id": string
                  }
                  Update: {
                    "character_id"?: string,"declared_at"?: string,"persona_id"?: string,"race_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "race_candidate_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "race_candidate_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "race_candidate_race_id_fkey"
      columns: ["race_id"]
isOneToOne: false
      referencedRelation: "office_race"
      referencedColumns: ["id"]
    }
                  ]
                },"race_pledge": {
                  Row: {
                    "candidate_character_id": string | null,"level": number,"npc": string,"pledged_at": string,"race_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "candidate_character_id"?: string | null,"level": number,"npc": string,"pledged_at"?: string,"race_id": string
                  }
                  Update: {
                    "candidate_character_id"?: string | null,"level"?: number,"npc"?: string,"pledged_at"?: string,"race_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "race_pledge_candidate_character_id_fkey"
      columns: ["candidate_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "race_pledge_race_id_fkey"
      columns: ["race_id"]
isOneToOne: false
      referencedRelation: "office_race"
      referencedColumns: ["id"]
    }
                  ]
                },"recognition": {
                  Row: {
                    "face_known": boolean,"faded": boolean,"last_seen_at": string | null,"level": number,"name_known": boolean,"nickname": string | null,"nights_count": number,"note": string | null,"noted": boolean,"observer_character_id": string,"persona_id": string,"scenes_count": number,"updated_at": string,"voice_known": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "face_known"?: boolean,"faded"?: boolean,"last_seen_at"?: string | null,"level"?: number,"name_known"?: boolean,"nickname"?: string | null,"nights_count"?: number,"note"?: string | null,"noted"?: boolean,"observer_character_id": string,"persona_id": string,"scenes_count"?: number,"updated_at"?: string,"voice_known"?: boolean
                  }
                  Update: {
                    "face_known"?: boolean,"faded"?: boolean,"last_seen_at"?: string | null,"level"?: number,"name_known"?: boolean,"nickname"?: string | null,"nights_count"?: number,"note"?: string | null,"noted"?: boolean,"observer_character_id"?: string,"persona_id"?: string,"scenes_count"?: number,"updated_at"?: string,"voice_known"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "recognition_observer_character_id_fkey"
      columns: ["observer_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recognition_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"region": {
                  Row: {
                    "chronicle_id": string,"description": string,"id": string,"kind": string,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"description"?: string,"id"?: string,"kind": string,"name": string,"slug": string
                  }
                  Update: {
                    "chronicle_id"?: string,"description"?: string,"id"?: string,"kind"?: string,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "region_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"report": {
                  Row: {
                    "created_at": string,"id": string,"note": string | null,"observation_id": string,"reason": string,"reporter_account_id": string,"resolved_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"note"?: string | null,"observation_id": string,"reason": string,"reporter_account_id": string,"resolved_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"note"?: string | null,"observation_id"?: string,"reason"?: string,"reporter_account_id"?: string,"resolved_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "report_observation_id_fkey"
      columns: ["observation_id"]
isOneToOne: false
      referencedRelation: "observation"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "report_reporter_account_id_fkey"
      columns: ["reporter_account_id"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    }
                  ]
                },"response_window": {
                  Row: {
                    "action_id": string,"answered_at": string | null,"character_id": string,"choice": string | null,"choices": (string)[],"created_at": string,"deadline": string,"default_choice": string,"id": string,"status": string,"view": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "action_id": string,"answered_at"?: string | null,"character_id": string,"choice"?: string | null,"choices": (string)[],"created_at"?: string,"deadline": string,"default_choice": string,"id"?: string,"status"?: string,"view": NonNullable<Json>
                  }
                  Update: {
                    "action_id"?: string,"answered_at"?: string | null,"character_id"?: string,"choice"?: string | null,"choices"?: (string)[],"created_at"?: string,"deadline"?: string,"default_choice"?: string,"id"?: string,"status"?: string,"view"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "response_window_action_id_fkey"
      columns: ["action_id"]
isOneToOne: false
      referencedRelation: "action"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "response_window_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"retainer": {
                  Row: {
                    "approved": boolean,"character_id": string,"created_at": string,"fed_on": string | null,"id": string,"key": string,"kind": string,"last_report": string | null,"loyalty": number,"name": string,"skills": NonNullable<Json>,"status": string,"target": string | null,"task": string | null,"who": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved"?: boolean,"character_id": string,"created_at"?: string,"fed_on"?: string | null,"id"?: string,"key": string,"kind": string,"last_report"?: string | null,"loyalty"?: number,"name": string,"skills"?: NonNullable<Json>,"status"?: string,"target"?: string | null,"task"?: string | null,"who"?: string
                  }
                  Update: {
                    "approved"?: boolean,"character_id"?: string,"created_at"?: string,"fed_on"?: string | null,"id"?: string,"key"?: string,"kind"?: string,"last_report"?: string | null,"loyalty"?: number,"name"?: string,"skills"?: NonNullable<Json>,"status"?: string,"target"?: string | null,"task"?: string | null,"who"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "retainer_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"ripple_mark": {
                  Row: {
                    "character_id": string,"marked_at": string,"note": string,"ripple_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"marked_at"?: string,"note"?: string,"ripple_id": string
                  }
                  Update: {
                    "character_id"?: string,"marked_at"?: string,"note"?: string,"ripple_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ripple_mark_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ripple_mark_ripple_id_fkey"
      columns: ["ripple_id"]
isOneToOne: false
      referencedRelation: "scenario_ripple"
      referencedColumns: ["id"]
    }
                  ]
                },"roll": {
                  Row: {
                    "action_id": string,"created_at": string,"dice": (number)[],"difficulty": number | null,"id": string,"pool": number,"result": NonNullable<Json>,"rng_ref": string,"roller_character_id": string,"specialty": boolean,"willpower": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "action_id": string,"created_at"?: string,"dice": (number)[],"difficulty"?: number | null,"id"?: string,"pool": number,"result": NonNullable<Json>,"rng_ref": string,"roller_character_id": string,"specialty"?: boolean,"willpower"?: boolean
                  }
                  Update: {
                    "action_id"?: string,"created_at"?: string,"dice"?: (number)[],"difficulty"?: number | null,"id"?: string,"pool"?: number,"result"?: NonNullable<Json>,"rng_ref"?: string,"roller_character_id"?: string,"specialty"?: boolean,"willpower"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "roll_action_id_fkey"
      columns: ["action_id"]
isOneToOne: false
      referencedRelation: "action"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "roll_roller_character_id_fkey"
      columns: ["roller_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"room": {
                  Row: {
                    "id": string,"name": string,"place_id": string,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string,"place_id": string,"visibility"?: string
                  }
                  Update: {
                    "id"?: string,"name"?: string,"place_id"?: string,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "room_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    }
                  ]
                },"route": {
                  Row: {
                    "both_ways": boolean,"chronicle_id": string,"danger": number,"from_place_id": string,"hours": number,"id": string,"knowledge_key": string | null,"nights": number,"slug": string,"to_place_id": string,"transport": string,"travel_story": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "both_ways"?: boolean,"chronicle_id": string,"danger"?: number,"from_place_id": string,"hours"?: number,"id"?: string,"knowledge_key"?: string | null,"nights"?: number,"slug": string,"to_place_id": string,"transport"?: string,"travel_story"?: string | null
                  }
                  Update: {
                    "both_ways"?: boolean,"chronicle_id"?: string,"danger"?: number,"from_place_id"?: string,"hours"?: number,"id"?: string,"knowledge_key"?: string | null,"nights"?: number,"slug"?: string,"to_place_id"?: string,"transport"?: string,"travel_story"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "route_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "route_from_place_id_fkey"
      columns: ["from_place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "route_to_place_id_fkey"
      columns: ["to_place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    }
                  ]
                },"routine": {
                  Row: {
                    "active": boolean,"character_id": string,"created_at": string,"id": string,"kind": string,"last_run_night": string | null,"params": NonNullable<Json>,"paused_reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"character_id": string,"created_at"?: string,"id"?: string,"kind": string,"last_run_night"?: string | null,"params"?: NonNullable<Json>,"paused_reason"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"character_id"?: string,"created_at"?: string,"id"?: string,"kind"?: string,"last_run_night"?: string | null,"params"?: NonNullable<Json>,"paused_reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "routine_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "routine_last_run_night_fkey"
      columns: ["last_run_night"]
isOneToOne: false
      referencedRelation: "night"
      referencedColumns: ["id"]
    }
                  ]
                },"rule_profile": {
                  Row: {
                    "chronicle_id": string,"modules": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"modules"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "chronicle_id"?: string,"modules"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rule_profile_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: true
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"rumor": {
                  Row: {
                    "chronicle_id": string,"created_at": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"created_at"?: string,"id"?: string
                  }
                  Update: {
                    "chronicle_id"?: string,"created_at"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rumor_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"rumor_hearing": {
                  Row: {
                    "character_id": string,"heard_at": string,"version_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"heard_at"?: string,"version_id": string
                  }
                  Update: {
                    "character_id"?: string,"heard_at"?: string,"version_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rumor_hearing_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rumor_hearing_version_id_fkey"
      columns: ["version_id"]
isOneToOne: false
      referencedRelation: "rumor_version"
      referencedColumns: ["id"]
    }
                  ]
                },"rumor_version": {
                  Row: {
                    "claim": string,"created_at": string,"id": string,"parent_id": string | null,"rumor_id": string,"source_claim": string,"teller_character_id": string | null,"teller_label": string | null,"teller_persona_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "claim": string,"created_at"?: string,"id"?: string,"parent_id"?: string | null,"rumor_id": string,"source_claim"?: string,"teller_character_id"?: string | null,"teller_label"?: string | null,"teller_persona_id"?: string | null
                  }
                  Update: {
                    "claim"?: string,"created_at"?: string,"id"?: string,"parent_id"?: string | null,"rumor_id"?: string,"source_claim"?: string,"teller_character_id"?: string | null,"teller_label"?: string | null,"teller_persona_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "rumor_version_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "rumor_version"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rumor_version_rumor_id_fkey"
      columns: ["rumor_id"]
isOneToOne: false
      referencedRelation: "rumor"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rumor_version_teller_character_id_fkey"
      columns: ["teller_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rumor_version_teller_persona_id_fkey"
      columns: ["teller_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"salon": {
                  Row: {
                    "chronicle_id": string,"created_at": string,"host_character_id": string,"host_persona_id": string,"id": string,"kind": string,"night_date": string,"place_id": string,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"created_at"?: string,"host_character_id": string,"host_persona_id": string,"id"?: string,"kind": string,"night_date": string,"place_id": string,"status"?: string,"title": string
                  }
                  Update: {
                    "chronicle_id"?: string,"created_at"?: string,"host_character_id"?: string,"host_persona_id"?: string,"id"?: string,"kind"?: string,"night_date"?: string,"place_id"?: string,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_host_character_id_fkey"
      columns: ["host_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_host_persona_id_fkey"
      columns: ["host_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    }
                  ]
                },"salon_invitation": {
                  Row: {
                    "answer": string,"answered_at": string | null,"guest_character_id": string,"guest_persona_id": string,"salon_id": string,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer"?: string,"answered_at"?: string | null,"guest_character_id": string,"guest_persona_id": string,"salon_id": string,"text": string
                  }
                  Update: {
                    "answer"?: string,"answered_at"?: string | null,"guest_character_id"?: string,"guest_persona_id"?: string,"salon_id"?: string,"text"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "salon_invitation_guest_character_id_fkey"
      columns: ["guest_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_invitation_guest_persona_id_fkey"
      columns: ["guest_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "salon_invitation_salon_id_fkey"
      columns: ["salon_id"]
isOneToOne: false
      referencedRelation: "salon"
      referencedColumns: ["id"]
    }
                  ]
                },"sanction": {
                  Row: {
                    "account_id": string,"created_at": string,"created_by": string,"id": string,"kind": string,"lifted_at": string | null,"lifted_by": string | null,"reason": string,"until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_id": string,"created_at"?: string,"created_by": string,"id"?: string,"kind": string,"lifted_at"?: string | null,"lifted_by"?: string | null,"reason": string,"until"?: string | null
                  }
                  Update: {
                    "account_id"?: string,"created_at"?: string,"created_by"?: string,"id"?: string,"kind"?: string,"lifted_at"?: string | null,"lifted_by"?: string | null,"reason"?: string,"until"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sanction_account_id_fkey"
      columns: ["account_id"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sanction_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sanction_lifted_by_fkey"
      columns: ["lifted_by"]
isOneToOne: false
      referencedRelation: "account"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario": {
                  Row: {
                    "chapters_run": number,"chronicle_id": string,"created_at": string,"end_proposal": string | null,"ended_at": string | null,"fallback_outcome": string | null,"follows": string | null,"id": string,"is_public": boolean,"kind": string,"max_chapters": number,"outcome_id": string | null,"phase": number,"premise": string,"public_summary": string,"question": string,"resolution_text": string | null,"season_id": string | null,"slug": string,"started_at": string | null,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapters_run"?: number,"chronicle_id": string,"created_at"?: string,"end_proposal"?: string | null,"ended_at"?: string | null,"fallback_outcome"?: string | null,"follows"?: string | null,"id"?: string,"is_public"?: boolean,"kind"?: string,"max_chapters"?: number,"outcome_id"?: string | null,"phase"?: number,"premise"?: string,"public_summary"?: string,"question"?: string,"resolution_text"?: string | null,"season_id"?: string | null,"slug": string,"started_at"?: string | null,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "chapters_run"?: number,"chronicle_id"?: string,"created_at"?: string,"end_proposal"?: string | null,"ended_at"?: string | null,"fallback_outcome"?: string | null,"follows"?: string | null,"id"?: string,"is_public"?: boolean,"kind"?: string,"max_chapters"?: number,"outcome_id"?: string | null,"phase"?: number,"premise"?: string,"public_summary"?: string,"question"?: string,"resolution_text"?: string | null,"season_id"?: string | null,"slug"?: string,"started_at"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scenario_season_id_fkey"
      columns: ["season_id"]
isOneToOne: false
      referencedRelation: "season"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario_agenda": {
                  Row: {
                    "actor_label": string,"after_nights": number | null,"done_at": string | null,"due_at": string | null,"effects": NonNullable<Json>,"id": string,"intent": string,"move_key": string | null,"npc_slug": string | null,"quiet_nights": number | null,"scenario_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_label": string,"after_nights"?: number | null,"done_at"?: string | null,"due_at"?: string | null,"effects"?: NonNullable<Json>,"id"?: string,"intent": string,"move_key"?: string | null,"npc_slug"?: string | null,"quiet_nights"?: number | null,"scenario_id": string,"status"?: string
                  }
                  Update: {
                    "actor_label"?: string,"after_nights"?: number | null,"done_at"?: string | null,"due_at"?: string | null,"effects"?: NonNullable<Json>,"id"?: string,"intent"?: string,"move_key"?: string | null,"npc_slug"?: string | null,"quiet_nights"?: number | null,"scenario_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_agenda_scenario_id_fkey"
      columns: ["scenario_id"]
isOneToOne: false
      referencedRelation: "scenario"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario_clock": {
                  Row: {
                    "id": string,"is_public": boolean,"key": string,"label": string,"per_chapter": number,"scenario_id": string,"steps": number,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"is_public"?: boolean,"key": string,"label": string,"per_chapter"?: number,"scenario_id": string,"steps": number,"value"?: number
                  }
                  Update: {
                    "id"?: string,"is_public"?: boolean,"key"?: string,"label"?: string,"per_chapter"?: number,"scenario_id"?: string,"steps"?: number,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_clock_scenario_id_fkey"
      columns: ["scenario_id"]
isOneToOne: false
      referencedRelation: "scenario"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario_clue": {
                  Row: {
                    "body": string,"hint": string,"id": string,"phase": number,"place_id": string,"requirement": NonNullable<Json>,"scenario_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"hint"?: string,"id"?: string,"phase"?: number,"place_id": string,"requirement"?: NonNullable<Json>,"scenario_id": string,"title": string
                  }
                  Update: {
                    "body"?: string,"hint"?: string,"id"?: string,"phase"?: number,"place_id"?: string,"requirement"?: NonNullable<Json>,"scenario_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_clue_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scenario_clue_scenario_id_fkey"
      columns: ["scenario_id"]
isOneToOne: false
      referencedRelation: "scenario"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario_clue_found": {
                  Row: {
                    "character_id": string,"clue_id": string,"found_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"clue_id": string,"found_at"?: string
                  }
                  Update: {
                    "character_id"?: string,"clue_id"?: string,"found_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_clue_found_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scenario_clue_found_clue_id_fkey"
      columns: ["clue_id"]
isOneToOne: false
      referencedRelation: "scenario_clue"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario_contribution": {
                  Row: {
                    "character_id": string,"created_at": string,"kind": string,"note": string,"scenario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"created_at"?: string,"kind": string,"note"?: string,"scenario_id": string
                  }
                  Update: {
                    "character_id"?: string,"created_at"?: string,"kind"?: string,"note"?: string,"scenario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_contribution_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scenario_contribution_scenario_id_fkey"
      columns: ["scenario_id"]
isOneToOne: false
      referencedRelation: "scenario"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario_hook": {
                  Row: {
                    "body": string,"from_label": string,"id": string,"legacy_when": string | null,"phase": number,"scenario_id": string,"sent_at": string | null,"target_kind": string,"target_value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"from_label": string,"id"?: string,"legacy_when"?: string | null,"phase"?: number,"scenario_id": string,"sent_at"?: string | null,"target_kind": string,"target_value"?: string
                  }
                  Update: {
                    "body"?: string,"from_label"?: string,"id"?: string,"legacy_when"?: string | null,"phase"?: number,"scenario_id"?: string,"sent_at"?: string | null,"target_kind"?: string,"target_value"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_hook_scenario_id_fkey"
      columns: ["scenario_id"]
isOneToOne: false
      referencedRelation: "scenario"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario_outcome": {
                  Row: {
                    "description": string,"effects": NonNullable<Json>,"id": string,"key": string,"scenario_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string,"effects"?: NonNullable<Json>,"id"?: string,"key": string,"scenario_id": string,"title": string
                  }
                  Update: {
                    "description"?: string,"effects"?: NonNullable<Json>,"id"?: string,"key"?: string,"scenario_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_outcome_scenario_id_fkey"
      columns: ["scenario_id"]
isOneToOne: false
      referencedRelation: "scenario"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario_ripple": {
                  Row: {
                    "area_slug": string | null,"body": string,"effects": NonNullable<Json>,"fired_at": string | null,"headline": string | null,"id": string,"key": string,"medium": string,"receipt": string,"rumor_claim": string | null,"rumor_reach": number,"rumor_teller": string | null,"scenario_id": string,"threshold": number
                  }
                  ComputedFields: never
                  Insert: {
                    "area_slug"?: string | null,"body"?: string,"effects"?: NonNullable<Json>,"fired_at"?: string | null,"headline"?: string | null,"id"?: string,"key": string,"medium"?: string,"receipt": string,"rumor_claim"?: string | null,"rumor_reach"?: number,"rumor_teller"?: string | null,"scenario_id": string,"threshold"?: number
                  }
                  Update: {
                    "area_slug"?: string | null,"body"?: string,"effects"?: NonNullable<Json>,"fired_at"?: string | null,"headline"?: string | null,"id"?: string,"key"?: string,"medium"?: string,"receipt"?: string,"rumor_claim"?: string | null,"rumor_reach"?: number,"rumor_teller"?: string | null,"scenario_id"?: string,"threshold"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_ripple_scenario_id_fkey"
      columns: ["scenario_id"]
isOneToOne: false
      referencedRelation: "scenario"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario_search": {
                  Row: {
                    "character_id": string,"clue_id": string,"night_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"clue_id": string,"night_id": string
                  }
                  Update: {
                    "character_id"?: string,"clue_id"?: string,"night_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_search_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scenario_search_clue_id_fkey"
      columns: ["clue_id"]
isOneToOne: false
      referencedRelation: "scenario_clue"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scenario_search_night_id_fkey"
      columns: ["night_id"]
isOneToOne: false
      referencedRelation: "night"
      referencedColumns: ["id"]
    }
                  ]
                },"scenario_turn": {
                  Row: {
                    "at": number,"clock_key": string,"direction": string,"effects": NonNullable<Json>,"fired_at": string | null,"id": string,"key": string,"public_text": string,"scenario_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at": number,"clock_key": string,"direction"?: string,"effects"?: NonNullable<Json>,"fired_at"?: string | null,"id"?: string,"key": string,"public_text"?: string,"scenario_id": string,"title": string
                  }
                  Update: {
                    "at"?: number,"clock_key"?: string,"direction"?: string,"effects"?: NonNullable<Json>,"fired_at"?: string | null,"id"?: string,"key"?: string,"public_text"?: string,"scenario_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scenario_turn_scenario_id_fkey"
      columns: ["scenario_id"]
isOneToOne: false
      referencedRelation: "scenario"
      referencedColumns: ["id"]
    }
                  ]
                },"scene": {
                  Row: {
                    "chronicle_id": string,"closed_at": string | null,"created_at": string,"fiction_time": string | null,"host_persona_id": string | null,"id": string,"night_id": string | null,"pace": string,"place_id": string,"room_id": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"closed_at"?: string | null,"created_at"?: string,"fiction_time"?: string | null,"host_persona_id"?: string | null,"id"?: string,"night_id"?: string | null,"pace"?: string,"place_id": string,"room_id"?: string | null,"status"?: string
                  }
                  Update: {
                    "chronicle_id"?: string,"closed_at"?: string | null,"created_at"?: string,"fiction_time"?: string | null,"host_persona_id"?: string | null,"id"?: string,"night_id"?: string | null,"pace"?: string,"place_id"?: string,"room_id"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scene_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scene_host_persona_id_fkey"
      columns: ["host_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scene_night_id_fkey"
      columns: ["night_id"]
isOneToOne: false
      referencedRelation: "night"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scene_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scene_room_id_fkey"
      columns: ["room_id"]
isOneToOne: false
      referencedRelation: "room"
      referencedColumns: ["id"]
    }
                  ]
                },"scene_invite": {
                  Row: {
                    "character_id": string,"expires_at": string,"from_persona_id": string,"place_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"expires_at": string,"from_persona_id": string,"place_id": string
                  }
                  Update: {
                    "character_id"?: string,"expires_at"?: string,"from_persona_id"?: string,"place_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scene_invite_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scene_invite_from_persona_id_fkey"
      columns: ["from_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scene_invite_place_id_fkey"
      columns: ["place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    }
                  ]
                },"scene_participant": {
                  Row: {
                    "character_id": string,"hidden_level": number,"joined_at": string,"left_at": string | null,"persona_id": string,"scene_id": string,"seen_by": (string)[],"visible_to": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"hidden_level"?: number,"joined_at"?: string,"left_at"?: string | null,"persona_id": string,"scene_id": string,"seen_by"?: (string)[],"visible_to"?: NonNullable<Json>
                  }
                  Update: {
                    "character_id"?: string,"hidden_level"?: number,"joined_at"?: string,"left_at"?: string | null,"persona_id"?: string,"scene_id"?: string,"seen_by"?: (string)[],"visible_to"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "scene_participant_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scene_participant_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scene_participant_scene_id_fkey"
      columns: ["scene_id"]
isOneToOne: false
      referencedRelation: "scene"
      referencedColumns: ["id"]
    }
                  ]
                },"scene_summary": {
                  Row: {
                    "body": string,"character_id": string,"created_at": string,"id": string,"persona_id": string,"scene_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"character_id": string,"created_at"?: string,"id"?: string,"persona_id": string,"scene_id": string
                  }
                  Update: {
                    "body"?: string,"character_id"?: string,"created_at"?: string,"id"?: string,"persona_id"?: string,"scene_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scene_summary_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scene_summary_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scene_summary_scene_id_fkey"
      columns: ["scene_id"]
isOneToOne: false
      referencedRelation: "scene"
      referencedColumns: ["id"]
    }
                  ]
                },"season": {
                  Row: {
                    "chronicle_id": string,"ended_at": string | null,"epilogue": string | null,"id": string,"legacy": NonNullable<Json>,"number": number,"public_summary": string,"started_at": string | null,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"ended_at"?: string | null,"epilogue"?: string | null,"id"?: string,"legacy"?: NonNullable<Json>,"number": number,"public_summary"?: string,"started_at"?: string | null,"status"?: string,"title": string
                  }
                  Update: {
                    "chronicle_id"?: string,"ended_at"?: string | null,"epilogue"?: string | null,"id"?: string,"legacy"?: NonNullable<Json>,"number"?: number,"public_summary"?: string,"started_at"?: string | null,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "season_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"shadowing": {
                  Row: {
                    "created_at": string,"learned": number,"night_date": string,"observer_character_id": string,"persona_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"learned"?: number,"night_date": string,"observer_character_id": string,"persona_id": string
                  }
                  Update: {
                    "created_at"?: string,"learned"?: number,"night_date"?: string,"observer_character_id"?: string,"persona_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shadowing_observer_character_id_fkey"
      columns: ["observer_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shadowing_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"side_room_invite": {
                  Row: {
                    "answered_at": string | null,"created_at": string,"from_character_id": string,"from_persona_id": string,"group_id": string,"id": string,"name": string,"room_scene_id": string | null,"scene_id": string,"status": string,"to_character_id": string,"to_persona_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answered_at"?: string | null,"created_at"?: string,"from_character_id": string,"from_persona_id": string,"group_id": string,"id"?: string,"name": string,"room_scene_id"?: string | null,"scene_id": string,"status"?: string,"to_character_id": string,"to_persona_id": string
                  }
                  Update: {
                    "answered_at"?: string | null,"created_at"?: string,"from_character_id"?: string,"from_persona_id"?: string,"group_id"?: string,"id"?: string,"name"?: string,"room_scene_id"?: string | null,"scene_id"?: string,"status"?: string,"to_character_id"?: string,"to_persona_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "side_room_invite_from_character_id_fkey"
      columns: ["from_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "side_room_invite_from_persona_id_fkey"
      columns: ["from_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "side_room_invite_room_scene_id_fkey"
      columns: ["room_scene_id"]
isOneToOne: false
      referencedRelation: "scene"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "side_room_invite_scene_id_fkey"
      columns: ["scene_id"]
isOneToOne: false
      referencedRelation: "scene"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "side_room_invite_to_character_id_fkey"
      columns: ["to_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "side_room_invite_to_persona_id_fkey"
      columns: ["to_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"staff_invite": {
                  Row: {
                    "created_at": string,"email_sha256": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email_sha256": string,"role": string
                  }
                  Update: {
                    "created_at"?: string,"email_sha256"?: string,"role"?: string
                  }
                  Relationships: [
                    
                  ]
                },"staff_resolution": {
                  Row: {
                    "kind": string,"note": string,"ref_id": string,"resolved_at": string,"resolved_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "kind": string,"note": string,"ref_id": string,"resolved_at"?: string,"resolved_by": string
                  }
                  Update: {
                    "kind"?: string,"note"?: string,"ref_id"?: string,"resolved_at"?: string,"resolved_by"?: string
                  }
                  Relationships: [
                    
                  ]
                },"status_effect": {
                  Row: {
                    "caused_by_action_id": string | null,"character_id": string,"duration": string,"ends_at": string | null,"id": string,"kind": string,"params": NonNullable<Json>,"scene_id": string | null,"source_persona_id": string | null,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "caused_by_action_id"?: string | null,"character_id": string,"duration": string,"ends_at"?: string | null,"id"?: string,"kind": string,"params"?: NonNullable<Json>,"scene_id"?: string | null,"source_persona_id"?: string | null,"starts_at"?: string
                  }
                  Update: {
                    "caused_by_action_id"?: string | null,"character_id"?: string,"duration"?: string,"ends_at"?: string | null,"id"?: string,"kind"?: string,"params"?: NonNullable<Json>,"scene_id"?: string | null,"source_persona_id"?: string | null,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "status_effect_caused_by_action_id_fkey"
      columns: ["caused_by_action_id"]
isOneToOne: false
      referencedRelation: "action"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "status_effect_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "status_effect_scene_id_fkey"
      columns: ["scene_id"]
isOneToOne: false
      referencedRelation: "scene"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "status_effect_source_persona_id_fkey"
      columns: ["source_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"status_marker": {
                  Row: {
                    "chronicle_id": string,"circle": string,"contest_reason": string | null,"created_at": string,"event_key": string,"event_text": string,"expires_at": string | null,"id": string,"issuer_character_id": string | null,"issuer_label": string,"label": string,"positive": boolean,"status": string,"subject_character_id": string,"subject_persona_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"circle"?: string,"contest_reason"?: string | null,"created_at"?: string,"event_key": string,"event_text": string,"expires_at"?: string | null,"id"?: string,"issuer_character_id"?: string | null,"issuer_label": string,"label": string,"positive": boolean,"status"?: string,"subject_character_id": string,"subject_persona_id": string
                  }
                  Update: {
                    "chronicle_id"?: string,"circle"?: string,"contest_reason"?: string | null,"created_at"?: string,"event_key"?: string,"event_text"?: string,"expires_at"?: string | null,"id"?: string,"issuer_character_id"?: string | null,"issuer_label"?: string,"label"?: string,"positive"?: boolean,"status"?: string,"subject_character_id"?: string,"subject_persona_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "status_marker_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "status_marker_issuer_character_id_fkey"
      columns: ["issuer_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "status_marker_subject_character_id_fkey"
      columns: ["subject_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "status_marker_subject_persona_id_fkey"
      columns: ["subject_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"story_run": {
                  Row: {
                    "chapter_id": string | null,"character_id": string,"ended_at": string | null,"id": string,"locked": boolean,"log": NonNullable<Json>,"node_id": string,"revision": number,"started_at": string,"status": string,"story_id": string,"story_version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id"?: string | null,"character_id": string,"ended_at"?: string | null,"id"?: string,"locked"?: boolean,"log"?: NonNullable<Json>,"node_id": string,"revision"?: number,"started_at"?: string,"status"?: string,"story_id": string,"story_version": number
                  }
                  Update: {
                    "chapter_id"?: string | null,"character_id"?: string,"ended_at"?: string | null,"id"?: string,"locked"?: boolean,"log"?: NonNullable<Json>,"node_id"?: string,"revision"?: number,"started_at"?: string,"status"?: string,"story_id"?: string,"story_version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "story_run_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "story_run_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"thread": {
                  Row: {
                    "chronicle_id": string,"clan": string | null,"created_at": string,"id": string,"kind": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"clan"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"name": string
                  }
                  Update: {
                    "chronicle_id"?: string,"clan"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "thread_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    }
                  ]
                },"thread_member": {
                  Row: {
                    "character_id": string,"joined_at": string,"muted": boolean,"persona_id": string,"role": string,"thread_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"joined_at"?: string,"muted"?: boolean,"persona_id": string,"role"?: string,"thread_id": string
                  }
                  Update: {
                    "character_id"?: string,"joined_at"?: string,"muted"?: boolean,"persona_id"?: string,"role"?: string,"thread_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "thread_member_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "thread_member_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "thread_member_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "thread"
      referencedColumns: ["id"]
    }
                  ]
                },"thread_post": {
                  Row: {
                    "body": string,"character_id": string,"created_at": string,"id": string,"persona_id": string,"removed_at": string | null,"thread_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"character_id": string,"created_at"?: string,"id"?: string,"persona_id": string,"removed_at"?: string | null,"thread_id": string
                  }
                  Update: {
                    "body"?: string,"character_id"?: string,"created_at"?: string,"id"?: string,"persona_id"?: string,"removed_at"?: string | null,"thread_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "thread_post_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "thread_post_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "thread_post_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "thread"
      referencedColumns: ["id"]
    }
                  ]
                },"tip": {
                  Row: {
                    "anonymous": boolean,"body": string,"chronicle_id": string,"created_at": string,"from_character_id": string | null,"from_persona_id": string | null,"handled_at": string | null,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "anonymous"?: boolean,"body": string,"chronicle_id": string,"created_at"?: string,"from_character_id"?: string | null,"from_persona_id"?: string | null,"handled_at"?: string | null,"id"?: string
                  }
                  Update: {
                    "anonymous"?: boolean,"body"?: string,"chronicle_id"?: string,"created_at"?: string,"from_character_id"?: string | null,"from_persona_id"?: string | null,"handled_at"?: string | null,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tip_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tip_from_character_id_fkey"
      columns: ["from_character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "tip_from_persona_id_fkey"
      columns: ["from_persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"training_progress": {
                  Row: {
                    "ability": string,"character_id": string,"met_at": string | null,"progress": number,"target_level": number,"threshold": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ability": string,"character_id": string,"met_at"?: string | null,"progress"?: number,"target_level": number,"threshold": number
                  }
                  Update: {
                    "ability"?: string,"character_id"?: string,"met_at"?: string | null,"progress"?: number,"target_level"?: number,"threshold"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "training_progress_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"travel_run": {
                  Row: {
                    "character_id": string,"ended_at": string | null,"from_place_id": string,"id": string,"outcome": string | null,"route_id": string,"started_at": string,"to_place_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "character_id": string,"ended_at"?: string | null,"from_place_id": string,"id"?: string,"outcome"?: string | null,"route_id": string,"started_at"?: string,"to_place_id": string
                  }
                  Update: {
                    "character_id"?: string,"ended_at"?: string | null,"from_place_id"?: string,"id"?: string,"outcome"?: string | null,"route_id"?: string,"started_at"?: string,"to_place_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "travel_run_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "travel_run_from_place_id_fkey"
      columns: ["from_place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "travel_run_route_id_fkey"
      columns: ["route_id"]
isOneToOne: false
      referencedRelation: "route"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "travel_run_to_place_id_fkey"
      columns: ["to_place_id"]
isOneToOne: false
      referencedRelation: "place"
      referencedColumns: ["id"]
    }
                  ]
                },"usage_view": {
                  Row: {
                    "at": string,"id": number,"solo": boolean,"view": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"id"?: never,"solo"?: boolean,"view": string
                  }
                  Update: {
                    "at"?: string,"id"?: never,"solo"?: boolean,"view"?: string
                  }
                  Relationships: [
                    
                  ]
                },"vow": {
                  Row: {
                    "broken_at": string | null,"broken_line": string | null,"character_id": string,"key": string,"made_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "broken_at"?: string | null,"broken_line"?: string | null,"character_id": string,"key": string,"made_at"?: string
                  }
                  Update: {
                    "broken_at"?: string | null,"broken_line"?: string | null,"character_id"?: string,"key"?: string,"made_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vow_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                },"wanted": {
                  Row: {
                    "chronicle_id": string,"created_at": string,"id": string,"issued_by_label": string,"level": number,"lifted_at": string | null,"persona_id": string,"reason": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chronicle_id": string,"created_at"?: string,"id"?: string,"issued_by_label": string,"level": number,"lifted_at"?: string | null,"persona_id": string,"reason": string
                  }
                  Update: {
                    "chronicle_id"?: string,"created_at"?: string,"id"?: string,"issued_by_label"?: string,"level"?: number,"lifted_at"?: string | null,"persona_id"?: string,"reason"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wanted_chronicle_id_fkey"
      columns: ["chronicle_id"]
isOneToOne: false
      referencedRelation: "chronicle"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wanted_persona_id_fkey"
      columns: ["persona_id"]
isOneToOne: false
      referencedRelation: "persona"
      referencedColumns: ["id"]
    }
                  ]
                },"world_template": {
                  Row: {
                    "era": string,"id_prefix": string,"script": string,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "era": string,"id_prefix": string,"script": string,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "era"?: string,"id_prefix"?: string,"script"?: string,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "world_template_era_fkey"
      columns: ["era"]
isOneToOne: false
      referencedRelation: "era"
      referencedColumns: ["slug"]
    }
                  ]
                },"xp_ledger": {
                  Row: {
                    "amount": number,"chapter_id": string | null,"character_id": string,"created_at": string,"id": string,"note": string,"part": number | null,"source": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"chapter_id"?: string | null,"character_id": string,"created_at"?: string,"id"?: string,"note"?: string,"part"?: number | null,"source"?: string | null,"type": string
                  }
                  Update: {
                    "amount"?: number,"chapter_id"?: string | null,"character_id"?: string,"created_at"?: string,"id"?: string,"note"?: string,"part"?: number | null,"source"?: string | null,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "xp_ledger_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapter"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "xp_ledger_character_id_fkey"
      columns: ["character_id"]
isOneToOne: false
      referencedRelation: "character"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "abandon_conflict":
{ Args: { "p_character": string }; Returns: undefined
                           },
"account_blocked":
{ Args: { "p_account": string }; Returns: string
                           },
"accuse":
{ Args: { "p_evidence": string,"p_sheriff": string,"p_text": string }; Returns: string
                           },
"active_participants":
{ Args: { "p_scene": string }; Returns: {
              "character_id": string,"persona_id": string
            }[]
                           },
"active_persona":
{ Args: { "p_character": string }; Returns: string
                           },
"add_haven_room":
{ Args: { "p_character": string,"p_room": string }; Returns: (string)[]
                           },
"add_knowledge":
{ Args: { "p_certainty": string,"p_field": string,"p_observer": string,"p_persona": string,"p_source": string,"p_value": string }; Returns: undefined
                           },
"advance_time":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"advance_time_all":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"answer_offer":
{ Args: { "p_answer": string,"p_character": string,"p_offer": string,"p_text": string }; Returns: string
                           },
"answer_opening":
{ Args: { "p_character": string,"p_opening": string,"p_text": string }; Returns: undefined
                           },
"answer_response_window":
{ Args: { "p_character": string,"p_resolution": Json,"p_window": string }; Returns: undefined
                           },
"answer_side_room":
{ Args: { "p_accept": boolean,"p_character": string,"p_invite": string }; Returns: string
                           },
"answer_summons":
{ Args: { "p_case": string,"p_character": string,"p_text": string }; Returns: undefined
                           },
"answer_thread":
{ Args: { "p_action": string,"p_character": string,"p_thread": string }; Returns: undefined
                           },
"apply_markers":
{ Args: { "p_circle": string,"p_subject": string }; Returns: number
                           },
"apply_story_effects":
{ Args: { "p_area_slug": string,"p_blood_max": number,"p_character": string,"p_effects": Json,"p_source": string,"p_title": string }; Returns: Json
                           },
"apply_story_effects_base":
{ Args: { "p_area_slug": string,"p_blood_max": number,"p_character": string,"p_effects": Json,"p_source": string,"p_title": string }; Returns: Json
                           },
"apply_story_effects_fore_arv":
{ Args: { "p_area_slug": string,"p_blood_max": number,"p_character": string,"p_effects": Json,"p_source": string,"p_title": string }; Returns: Json
                           },
"apply_story_effects_fore_erfarenhet":
{ Args: { "p_area_slug": string,"p_blood_max": number,"p_character": string,"p_effects": Json,"p_source": string,"p_title": string }; Returns: Json
                           },
"apply_story_effects_fore_forvandlingen":
{ Args: { "p_area_slug": string,"p_blood_max": number,"p_character": string,"p_effects": Json,"p_source": string,"p_title": string }; Returns: Json
                           },
"apply_story_effects_fore_middagen":
{ Args: { "p_area_slug": string,"p_blood_max": number,"p_character": string,"p_effects": Json,"p_source": string,"p_title": string }; Returns: Json
                           },
"apply_story_effects_fore_resor":
{ Args: { "p_area_slug": string,"p_blood_max": number,"p_character": string,"p_effects": Json,"p_source": string,"p_title": string }; Returns: Json
                           },
"apply_world_effects":
{ Args: { "p_effects": Json,"p_label": string,"p_scenario": string }; Returns: Json
                           },
"appoint_office":
{ Args: { "p_character": string,"p_office": string }; Returns: string
                           },
"archive_endings":
{ Args: { "p_character": string,"p_keys": (string)[] }; Returns: number
                           },
"asset_yield":
{ Args: { "p_kind": string }; Returns: {
              "capital": number,"influence": number,"intel": number,"sphere": string
            }[]
                           },
"award_chronicle_xp":
{ Args: { "p_character": string,"p_note": string,"p_part": number,"p_reason": string,"p_source": string }; Returns: number
                           },
"backfill_harpies":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"blackmail_answer":
{ Args: { "p_character": string,"p_id": string,"p_pay": boolean }; Returns: string
                           },
"blackmail_reveal":
{ Args: { "p_character": string,"p_id": string }; Returns: undefined
                           },
"blackmail_send":
{ Args: { "p_amount_k": number,"p_character": string,"p_entry": string,"p_words": string }; Returns: string
                           },
"block_persona":
{ Args: { "p_block": boolean,"p_character": string,"p_persona": string }; Returns: undefined
                           },
"blood_pool_max":
{ Args: { "p_character": string }; Returns: number
                           },
"board":
{ Args: { "p_character": string,"p_place": string }; Returns: {
              "author": string,"body": string,"created_at": string,"id": string,"mine": boolean
            }[]
                           },
"boon_act":
{ Args: { "p_action": string,"p_boon": string,"p_character": string,"p_from": string,"p_negative_marker": boolean,"p_text": string,"p_to": string,"p_transfer_persona": string }; Returns: Json
                           },
"build_world":
{ Args: { "p_template"?: string }; Returns: string
                           },
"business_acquire":
{ Args: { "p_character": string,"p_slug": string }; Returns: Json
                           },
"business_attack":
{ Args: { "p_character": string,"p_kind": string,"p_points": number,"p_slug": string }; Returns: Json
                           },
"business_boast":
{ Args: { "p_body": string,"p_character": string,"p_slug": string }; Returns: Json
                           },
"business_chains":
{ Args: Record<PropertyKey, never>; Returns: {
              "a": string,"b": string,"key": string,"label": string
            }[]
                           },
"business_defend":
{ Args: { "p_challenge": string,"p_character": string,"p_points": number }; Returns: Json
                           },
"business_hunt":
{ Args: { "p_character": string,"p_slug": string }; Returns: Json
                           },
"business_keeper_act":
{ Args: { "p_act": string,"p_character": string,"p_deed": string,"p_knows": string,"p_loyalty": number,"p_slug": string,"p_threat": number,"p_trust": number }; Returns: Json
                           },
"business_keeper_react":
{ Args: { "p_character": string,"p_deed": string,"p_kind": string,"p_slug": string,"p_text": string }; Returns: undefined
                           },
"business_learn":
{ Args: { "p_business": string,"p_character": string,"p_level": number,"p_persona": string,"p_source": string }; Returns: undefined
                           },
"business_list":
{ Args: { "p_character": string }; Returns: Json
                           },
"business_rumors":
{ Args: { "p_chronicle": string }; Returns: number
                           },
"business_set_extraction":
{ Args: { "p_character": string,"p_level": string,"p_slug": string }; Returns: string
                           },
"business_staff_react":
{ Args: { "p_character": string,"p_left": boolean,"p_slug": string,"p_text": string }; Returns: undefined
                           },
"business_story_effect":
{ Args: { "p_capital": number,"p_character": string,"p_level": number,"p_loyalty": number,"p_note": string,"p_slug": string,"p_visibility": number }; Returns: boolean
                           },
"business_tend":
{ Args: { "p_action": string,"p_character": string,"p_slug": string }; Returns: Json
                           },
"buy_trait":
{ Args: { "p_character": string,"p_cost": number,"p_from": number,"p_group": string,"p_key": string,"p_to": number }; Returns: Json
                           },
"calendar":
{ Args: { "p_character": string }; Returns: {
              "answers": Json,"description": string,"ends_at": string,"going": number,"host": string,"id": string,"is_host": boolean,"kind": string,"maybe": number,"my_status": string,"place": string,"place_id": string,"starts_at": string,"title": string,"visibility": string
            }[]
                           },
"call_council":
{ Args: { "p_character": string,"p_place": string,"p_starts": string,"p_topic": string }; Returns: string
                           },
"can_enter_place":
{ Args: { "p_character": string,"p_place": string }; Returns: boolean
                           },
"can_listen":
{ Args: { "p_topic": string }; Returns: boolean
                           },
"can_read_thread":
{ Args: { "p_character": string,"p_thread": string }; Returns: boolean
                           },
"carry_character":
{ Args: { "p_age_tier": string,"p_chronicle": string,"p_languages": (string)[],"p_old": string,"p_sheet": Json,"p_years": number }; Returns: string
                           },
"chapter_contributions":
{ Args: { "p_character": string,"p_from": string,"p_to": string }; Returns: {
              "at": string,"kind": string,"ref": string
            }[]
                           },
"character_date":
{ Args: { "p_character": string }; Returns: string
                           },
"choose_ambition":
{ Args: { "p_ambition": string,"p_character": string,"p_tie_name": string,"p_tie_relation": string }; Returns: undefined
                           },
"choose_vows":
{ Args: { "p_character": string,"p_keys": (string)[] }; Returns: undefined
                           },
"chronicle_date":
{ Args: { "p_chronicle": string }; Returns: string
                           },
"chronicle_for_new_character":
{ Args: { "p_template"?: string }; Returns: string
                           },
"chronicle_modules":
{ Args: { "p_chronicle": string }; Returns: Json
                           },
"chronicle_xp_rule":
{ Args: { "p_reason": string }; Returns: {
              "amount": number,"per_part": number
            }[]
                           },
"city_hour":
{ Args: { "p_at"?: string }; Returns: number
                           },
"city_map":
{ Args: { "p_character": string }; Returns: Json
                           },
"claim_night_work":
{ Args: { "p_character"?: string,"p_limit"?: number }; Returns: {
              "character_id": string,"hours": number,"night_id": string
            }[]
                           },
"clan_members":
{ Args: { "p_character": string }; Returns: {
              "label": string,"persona_id": string,"prestige": number
            }[]
                           },
"close_meetings":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"close_season":
{ Args: { "p_chronicle": string,"p_epilogue": string }; Returns: Json
                           },
"complete_onboarding":
{ Args: { "p_account": string,"p_signum": string }; Returns: undefined
                           },
"configure_night_worker":
{ Args: { "p_url": string }; Returns: string
                           },
"confirm_link":
{ Args: { "p_a": string,"p_b": string,"p_observer": string,"p_source": string }; Returns: undefined
                           },
"conflict_write_sheet":
{ Args: { "p_character": string,"p_state": Json }; Returns: undefined
                           },
"contest_status_marker":
{ Args: { "p_harpy": string,"p_marker": string,"p_reason": string }; Returns: undefined
                           },
"convictions_save":
{ Args: { "p_character": string,"p_convictions": Json,"p_events": Json,"p_willpower": number }; Returns: undefined
                           },
"court_absent":
{ Args: { "p_character": string }; Returns: undefined
                           },
"court_board":
{ Args: { "p_character": string }; Returns: {
              "holder_epithet": string,"holder_name": string,"holder_persona_id": string,"kind": string,"name": string,"office_id": string,"piece": string,"scope_clan": string
            }[]
                           },
"court_inbox":
{ Args: { "p_character": string }; Returns: {
              "case_id": string,"claim": Json,"created_at": string,"kind": string,"name": string,"opened_by": string,"persona_id": string,"short_desc": string
            }[]
                           },
"court_pending":
{ Args: { "p_character": string }; Returns: boolean
                           },
"create_alias":
{ Args: { "p_character": string,"p_description": string,"p_kind": string,"p_name": string,"p_short_desc": string,"p_strength": number }; Returns: string
                           },
"create_character":
{ Args: { "p_account": string,"p_chronicle": string,"p_data": Json }; Returns: string
                           },
"create_coterie":
{ Args: { "p_character": string,"p_name": string }; Returns: string
                           },
"create_event":
{ Args: { "p_character": string,"p_description": string,"p_ends": string,"p_invite": (string)[],"p_place": string,"p_starts": string,"p_title": string,"p_visibility": string }; Returns: string
                           },
"create_haven":
{ Args: { "p_area": string,"p_character": string,"p_name": string }; Returns: string
                           },
"create_meeting":
{ Args: { "p_character": string,"p_description": string,"p_hours": number,"p_invite": (string)[],"p_mood": string,"p_new_place": string,"p_place": string,"p_starts": string,"p_title": string,"p_visibility": string }; Returns: Json
                           },
"create_opening":
{ Args: { "p_audience": string,"p_body": string,"p_chronicle": string,"p_creator": string,"p_deadline": string,"p_from": string,"p_key": string,"p_npc_slug": string,"p_place": string,"p_scenario_slug": string,"p_source": string,"p_thanks": string,"p_title": string }; Returns: string
                           },
"create_side_room":
{ Args: { "p_character": string,"p_name": string,"p_personas": (string)[],"p_scene": string }; Returns: string
                           },
"current_chapter":
{ Args: { "p_chronicle": string }; Returns: string
                           },
"current_night":
{ Args: { "p_chronicle": string }; Returns: string
                           },
"current_season":
{ Args: { "p_character": string }; Returns: {
              "chapter": number,"number": number,"summary": string,"title": string
            }[]
                           },
"decide_case":
{ Args: { "p_by_label": string,"p_case": string,"p_decision": string,"p_note": string }; Returns: undefined
                           },
"decide_domain":
{ Args: { "p_by_label": string,"p_case": string,"p_decision": string,"p_note": string }; Returns: undefined
                           },
"decide_hearing":
{ Args: { "p_by_label": string,"p_case": string,"p_decision": string,"p_note": string }; Returns: undefined
                           },
"decide_marker_contest":
{ Args: { "p_marker": string,"p_uphold": boolean }; Returns: undefined
                           },
"decide_merit":
{ Args: { "p_approved": boolean,"p_character": string,"p_id": string }; Returns: undefined
                           },
"decide_presentation":
{ Args: { "p_by_label": string,"p_case": string,"p_decision": string,"p_note": string }; Returns: undefined
                           },
"declare_in_conflict":
{ Args: { "p_character": string,"p_conflict": string,"p_declaration": Json,"p_turn": number }; Returns: Json
                           },
"decline_opening":
{ Args: { "p_character": string,"p_opening": string }; Returns: undefined
                           },
"delete_routine":
{ Args: { "p_character": string,"p_routine": string }; Returns: undefined
                           },
"deliver_letters":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"deliver_scenario_hooks":
{ Args: { "p_phase": number,"p_scenario": string }; Returns: number
                           },
"discipline_blood":
{ Args: { "p_actor": string,"p_cost": number,"p_drain": Json }; Returns: undefined
                           },
"discipline_level":
{ Args: { "p_character": string,"p_discipline": string }; Returns: number
                           },
"discover_area":
{ Args: { "p_area": string,"p_character": string,"p_how": string }; Returns: number
                           },
"discover_area_slug":
{ Args: { "p_area_slug": string,"p_character": string,"p_how": string }; Returns: number
                           },
"domain_register":
{ Args: { "p_character": string }; Returns: {
              "area": string,"area_id": string,"assets": Json,"district": string,"holder": string,"mine": boolean,"status": string
            }[]
                           },
"dossier_known":
{ Args: { "p_character": string,"p_npc": string }; Returns: Json
                           },
"dossier_learn":
{ Args: { "p_body": string,"p_character": string,"p_field": string,"p_gives": string,"p_hours": number,"p_npc": string,"p_secret_key": string,"p_value": number }; Returns: undefined
                           },
"email_sha256":
{ Args: { "p_email": string }; Returns: string
                           },
"emit":
{ Args: { "p_channel"?: string,"p_event": number,"p_params": Json,"p_recipient": string,"p_scene": string,"p_shown"?: (string)[],"p_template": string }; Returns: string
                           },
"empire_bump":
{ Args: { "p_character": string,"p_n": number }; Returns: undefined
                           },
"empire_chains":
{ Args: { "p_character": string }; Returns: {
              "a": string,"b": string,"key": string,"label": string
            }[]
                           },
"empire_pressure":
{ Args: { "p_character": string }; Returns: Json
                           },
"enqueue_night_work":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"ensemble_for":
{ Args: { "p_character": string }; Returns: Json
                           },
"enter_side_room":
{ Args: { "p_character": string,"p_name": string,"p_room_scene": string,"p_scene": string }; Returns: undefined
                           },
"epithet_save":
{ Args: { "p_character": string,"p_clear_epithet": string,"p_events": Json,"p_persona_epithet": string,"p_records": Json }; Returns: undefined
                           },
"eval_curves":
{ Args: { "p_clan"?: string,"p_days": number,"p_era"?: string,"p_game"?: string,"p_kind"?: string }; Returns: Json
                           },
"eval_events":
{ Args: { "p_clan": string,"p_days": number,"p_era": string,"p_game": string,"p_kind": string }; Returns: {
              "at": string,
"beast": string | null,
"blood": number,
"character_id": string,
"choice_id": string,
"clan": string | null,
"conscience": string | null,
"difficulty": number | null,
"era": string,
"expected": number | null,
"game": string,
"humanity": number,
"id": number,
"kind": string,
"next_node": string | null,
"node_id": string,
"options": NonNullable<Json>,
"outcome": string,
"pool": number | null,
"run_id": string,
"story_id": string,
"story_version": number,
"successes": number | null,
"willpower": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "choice_event"
        isOneToOne: false
        isSetofReturn: true
      } },
"eval_guard":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"eval_overview":
{ Args: { "p_clan"?: string,"p_days": number,"p_era"?: string,"p_game"?: string,"p_group"?: string,"p_kind"?: string }; Returns: Json
                           },
"eval_profiles":
{ Args: { "p_clan": string,"p_days": number,"p_era": string,"p_game": string,"p_kind": string }; Returns: {
              "character_id": string,"key": string
            }[]
                           },
"eval_pseudonym":
{ Args: { "p_character": string }; Returns: string
                           },
"eval_rolls":
{ Args: { "p_clan"?: string,"p_days": number,"p_era"?: string,"p_game"?: string,"p_kind"?: string }; Returns: Json
                           },
"eval_run":
{ Args: { "p_run": string }; Returns: Json
                           },
"eval_runs":
{ Args: { "p_clan"?: string,"p_days": number,"p_era"?: string,"p_game"?: string,"p_kind"?: string,"p_story"?: string }; Returns: Json
                           },
"eval_story":
{ Args: { "p_clan"?: string,"p_days": number,"p_era"?: string,"p_game"?: string,"p_kind"?: string,"p_story": string }; Returns: Json
                           },
"evidence_betray":
{ Args: { "p_character": string,"p_offer": string,"p_persona": string }; Returns: undefined
                           },
"expire_boon_invocations":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"expire_openings":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"expire_response_windows":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"expire_summons":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"finish_night_work":
{ Args: { "p_character": string,"p_lines": Json,"p_night": string,"p_pause": Json }; Returns: boolean
                           },
"finish_routines":
{ Args: { "p_character": string,"p_lines": Json,"p_night": string,"p_pause": Json }; Returns: undefined
                           },
"game_date":
{ Args: { "p_at"?: string }; Returns: string
                           },
"game_mode":
{ Args: { "p_character"?: string }; Returns: string
                           },
"game_of":
{ Args: { "p_chronicle": string }; Returns: string
                           },
"generate_news":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"give_capital":
{ Args: { "p_amount": number,"p_character": string,"p_note": string,"p_to_persona": string }; Returns: undefined
                           },
"give_evidence":
{ Args: { "p_character": string,"p_evidence": string,"p_persona": string }; Returns: undefined
                           },
"give_receipt":
{ Args: { "p_character": string,"p_chronicle"?: string,"p_text": string }; Returns: undefined
                           },
"give_status_marker":
{ Args: { "p_circle": string,"p_event_key": string,"p_event_text": string,"p_issuer": string,"p_issuer_label": string,"p_label": string,"p_positive": boolean,"p_subject_persona": string }; Returns: string
                           },
"guests_last_hour":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"harpy_ledger":
{ Args: { "p_character": string }; Returns: Json
                           },
"haven_lie_found":
{ Args: { "p_character": string }; Returns: undefined
                           },
"haven_official":
{ Args: { "p_area": string,"p_character": string,"p_name": string }; Returns: undefined
                           },
"heal_wounds":
{ Args: { "p_character": string,"p_levels": number }; Returns: Json
                           },
"hear_rumor":
{ Args: { "p_character": string,"p_claim": string,"p_source": string,"p_teller_label": string }; Returns: string
                           },
"hide_in_scene":
{ Args: { "p_character": string,"p_scene": string }; Returns: undefined
                           },
"holds_office":
{ Args: { "p_character": string,"p_kinds": (string)[] }; Returns: boolean
                           },
"hunt_claim":
{ Args: { "p_character": string,"p_slug": string }; Returns: Json
                           },
"hunt_replay":
{ Args: { "p_character": string,"p_key": string }; Returns: Json
                           },
"hunt_rights":
{ Args: { "p_area": string,"p_character": string }; Returns: string
                           },
"hunt_view":
{ Args: { "p_character": string }; Returns: Json
                           },
"hunting_grounds":
{ Args: { "p_character": string }; Returns: {
              "area_id": string,"calm": string,"description": string,"district": string,"failures_tonight": number,"name": string,"plenty": string,"rights": string
            }[]
                           },
"improve_haven":
{ Args: { "p_character": string,"p_field": string,"p_haven": string,"p_hours": number,"p_roll": Json,"p_success": boolean }; Returns: Json
                           },
"in_scene":
{ Args: { "p_character_id": string,"p_scene_id": string }; Returns: boolean
                           },
"intrigue_draw":
{ Args: { "p_character": string,"p_draw": Json }; Returns: Json
                           },
"invite_staff":
{ Args: { "p_email_sha256": string,"p_role": string }; Returns: undefined
                           },
"invite_to_scene":
{ Args: { "p_character": string,"p_persona": string,"p_scene": string }; Returns: undefined
                           },
"invite_to_thread":
{ Args: { "p_character": string,"p_persona": string,"p_thread": string }; Returns: undefined
                           },
"is_blocked":
{ Args: { "p_persona": string,"p_recipient": string }; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"issue_wanted":
{ Args: { "p_level": number,"p_persona": string,"p_reason": string,"p_sheriff": string }; Returns: string
                           },
"join_scene":
{ Args: { "p_character": string,"p_hidden"?: boolean,"p_place": string }; Returns: string
                           },
"kick_night_worker":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"known_facts":
{ Args: { "p_character": string }; Returns: {
              "body": string,"certainty": string,"created_at": string,"id": string,"source": string,"title": string
            }[]
                           },
"labels_for":
{ Args: { "p_observer": string,"p_personas": (string)[] }; Returns: Json
                           },
"learning_met":
{ Args: { "p_ability": string,"p_character": string,"p_target": number }; Returns: boolean
                           },
"leave_scene":
{ Args: { "p_character": string,"p_scene": string }; Returns: undefined
                           },
"legacy_for":
{ Args: { "p_character": string }; Returns: Json
                           },
"legacy_keys":
{ Args: { "p_chronicle": string }; Returns: Json
                           },
"lift_wanted":
{ Args: { "p_sheriff": string,"p_wanted": string }; Returns: undefined
                           },
"log_choice_event":
{ Args: { "p": Json }; Returns: undefined
                           },
"log_view":
{ Args: { "p_solo": boolean,"p_view": string }; Returns: undefined
                           },
"mark_guest":
{ Args: { "p_account": string,"p_signum": string }; Returns: undefined
                           },
"mark_read":
{ Args: { "p_channels": (string)[],"p_character": string }; Returns: number
                           },
"mark_read_ids":
{ Args: { "p_character": string,"p_ids": (string)[] }; Returns: number
                           },
"move_character":
{ Args: { "p_character": string,"p_note"?: string,"p_place": string,"p_reason": string }; Returns: string
                           },
"my_attention":
{ Args: { "p_character": string }; Returns: {
              "detail": string,"due_at": string,"key": string,"kind": string,"ref": string,"tab": string,"title": string,"view": string
            }[]
                           },
"my_blackmail":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_boons":
{ Args: { "p_character": string }; Returns: {
              "deadline": string,"id": string,"level": string,"limits": string,"my_role": string,"other_label": string,"other_persona_id": string,"proposed_by": string,"request": string,"response": string,"secret": boolean,"status": string,"terms": string,"transferable": boolean,"trigger_text": string,"updated_at": string,"witness_label": string,"witness_status": string
            }[]
                           },
"my_chronicle_xp":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_chronicles":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"my_clues":
{ Args: { "p_character": string }; Returns: {
              "body": string,"found_at": string,"place": string,"scenario": string,"title": string
            }[]
                           },
"my_conflict":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_contacts":
{ Args: { "p_character_id": string }; Returns: {
              "display_name": string,"epithet": string,"last_seen_at": string,"level": number,"name_known": boolean,"nickname": string,"note": string,"persona_id": string,"short_desc": string
            }[]
                           },
"my_court":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_data_export":
{ Args: { "p_account": string }; Returns: Json
                           },
"my_dossiers":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_empire":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_ensemble":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_evidence":
{ Args: { "p_character": string }; Returns: {
              "body": string,"created_at": string,"id": string,"points_to": string,"source": string,"summary": string
            }[]
                           },
"my_feats":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_flags":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_items":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_knowledge":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_legacy":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_letters":
{ Args: { "p_character": string }; Returns: {
              "body": string,"delivered_at": string,"direction": string,"id": string,"other_label": string,"other_persona_id": string,"sent_at": string
            }[]
                           },
"my_npcs":
{ Args: { "p_character": string }; Returns: {
              "attitude": number,"history": Json,"name": string,"short_desc": string,"updated_at": string,"word": string
            }[]
                           },
"my_offers":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_openings":
{ Args: { "p_character": string }; Returns: {
              "body": string,"cost_hours": number,"deadline": string,"from_label": string,"id": string,"place": string,"title": string
            }[]
                           },
"my_part_done":
{ Args: { "p_character": string }; Returns: number
                           },
"my_personas":
{ Args: { "p_character": string }; Returns: {
              "active": boolean,"display_name": string,"id": string,"is_primary": boolean,"kind": string,"short_desc": string,"strength": number
            }[]
                           },
"my_private_places":
{ Args: { "p_character": string }; Returns: {
              "closes_at": string,"id": string,"is_elysium": boolean,"kind": string,"mood": string,"name": string,"rules": Json,"slug": string
            }[]
                           },
"my_profile":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_progeny":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_promises":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_requests":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_retainers":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_routes":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_rule_profile":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_rumors":
{ Args: { "p_character": string }; Returns: {
              "claim": string,"happened_at": string,"rumor_id": string,"source_claim": string,"teller": string,"told_by_me": boolean,"version_id": string
            }[]
                           },
"my_salons":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_sanctions":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"kind": string,"reason": string,"until": string
            }[]
                           },
"my_scene":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_settings":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_side_room_invites":
{ Args: { "p_character": string }; Returns: {
              "created_at": string,"from_label": string,"id": string,"room": string
            }[]
                           },
"my_standing":
{ Args: { "p_character": string }; Returns: Json
                           },
"my_summons":
{ Args: { "p_character": string }; Returns: {
              "by_label": string,"case_id": string,"deadline": string,"reason": string
            }[]
                           },
"my_threads":
{ Args: { "p_character": string }; Returns: {
              "id": string,"invited_by": string,"kind": string,"last_post_at": string,"muted": boolean,"name": string,"role": string
            }[]
                           },
"new_event":
{ Args: { "p_action"?: string,"p_actor": Json,"p_aggregate_id": string,"p_aggregate_type": string,"p_chronicle": string,"p_payload": Json,"p_type": string }; Returns: number
                           },
"news_feed":
{ Args: { "p_character": string }; Returns: {
              "area": string,"body": string,"created_at": string,"headline": string,"medium": string
            }[]
                           },
"night_budget":
{ Args: { "p_blood": number,"p_blood_max": number,"p_willpower": number,"p_willpower_perm": number }; Returns: number
                           },
"night_compass":
{ Args: { "p_character": string }; Returns: Json
                           },
"note_knowledge":
{ Args: { "p_certainty": string,"p_character": string,"p_field": string,"p_persona": string,"p_value": string }; Returns: undefined
                           },
"npc_here":
{ Args: { "p_from": number,"p_hour": number,"p_to": number }; Returns: boolean
                           },
"npc_memories":
{ Args: { "p_chronicle": string }; Returns: Json
                           },
"npc_move":
{ Args: { "p_blood_max": number,"p_character": string,"p_effects": Json,"p_key": string,"p_npc": string,"p_sms": string,"p_text": string }; Returns: undefined
                           },
"npc_press":
{ Args: { "p_character": string,"p_npc": string,"p_pays_k": number,"p_retaliates": boolean,"p_secret": string,"p_tells": Json,"p_yields": boolean }; Returns: undefined
                           },
"npc_sell_secret":
{ Args: { "p_character": string,"p_npc": string,"p_price_k": number,"p_secret": string }; Returns: boolean
                           },
"npc_strike_back":
{ Args: { "p_character": string }; Returns: number
                           },
"offer_evidence":
{ Args: { "p_character": string,"p_evidence": string,"p_hours": number,"p_persona": string,"p_terms": string }; Returns: string
                           },
"offer_fallback":
{ Args: { "p_character": string,"p_offer": string }; Returns: undefined
                           },
"offer_state":
{ Args: { "o": Omit<Database["public"]['Tables']["evidence_offer"]['Row'], Database["public"]['Tables']["evidence_offer"]['ComputedFields']> }; Returns: string
                           },
"ooc_feed":
{ Args: { "p_channel": string }; Returns: {
              "body": string,"created_at": string,"id": string,"mine": boolean,"signum": string
            }[]
                           },
"open_clans":
{ Args: { "p_character"?: string }; Returns: (string)[]
                           },
"open_conflict_of":
{ Args: { "p_character": string }; Returns: string
                           },
"open_next_clan":
{ Args: { "p_chronicle": string }; Returns: string
                           },
"owns_character":
{ Args: { "p_character_id": string }; Returns: boolean
                           },
"pending_detections":
{ Args: { "p_scene": string }; Returns: {
              "hidden_character_id": string,"observer_character_id": string
            }[]
                           },
"pending_recognitions":
{ Args: { "p_scene": string }; Returns: {
              "bearer_character_id": string,"cover": string,"level": number,"linked_persona_id": string,"observer_character_id": string,"persona_id": string,"same_face": boolean,"strength": number
            }[]
                           },
"pending_trace_checks":
{ Args: { "p_character": string }; Returns: {
              "area_id": string,"hound": boolean,"severity": number,"trace_id": string
            }[]
                           },
"perceives":
{ Args: { "p_observer": string,"p_scene": string,"p_target": string }; Returns: boolean
                           },
"persona_label":
{ Args: { "p_observer": string,"p_persona": string }; Returns: string
                           },
"persona_official":
{ Args: { "p_character": string,"p_persona": string }; Returns: string
                           },
"persona_standing":
{ Args: { "p_character": string,"p_persona": string }; Returns: Json
                           },
"phone_exchange":
{ Args: { "p_body": string,"p_character": string,"p_npc_slug": string,"p_reply": string,"p_via"?: string }; Returns: string
                           },
"phone_read":
{ Args: { "p_character": string,"p_npc_slug": string }; Returns: undefined
                           },
"phone_thread":
{ Args: { "p_character": string,"p_npc_slug": string }; Returns: Json
                           },
"phone_threads":
{ Args: { "p_character": string }; Returns: Json
                           },
"place_events_seen":
{ Args: { "p_character": string }; Returns: (string)[]
                           },
"place_hints":
{ Args: { "p_character": string,"p_place": string }; Returns: {
              "hint": string
            }[]
                           },
"place_hound":
{ Args: { "p_district": string,"p_remove": boolean,"p_sheriff": string }; Returns: number
                           },
"place_of":
{ Args: { "p_character": string }; Returns: string
                           },
"place_register":
{ Args: { "p_place": string,"p_sheriff": string }; Returns: {
              "label": string,"last_seen": string
            }[]
                           },
"place_wait":
{ Args: { "p_area_slug": string,"p_blood_max": number,"p_character": string,"p_effects": Json,"p_event": string,"p_title": string }; Returns: Json
                           },
"pledge_blocked":
{ Args: { "p_character": string,"p_npc": string,"p_race": string }; Returns: string
                           },
"populate_place":
{ Args: { "p_place": string }; Returns: number
                           },
"post_board":
{ Args: { "p_body": string,"p_character": string,"p_place": string }; Returns: string
                           },
"post_in_scene":
{ Args: { "p_body": string,"p_character": string,"p_mode": string,"p_scene": string,"p_to_persona"?: string }; Returns: string
                           },
"post_ooc":
{ Args: { "p_account": string,"p_body": string,"p_channel": string }; Returns: string
                           },
"post_thread":
{ Args: { "p_body": string,"p_character": string,"p_thread": string }; Returns: string
                           },
"profile_key":
{ Args: { "p_beast": number,"p_blood_spent": number,"p_choices": number,"p_held": number,"p_humanity_lost": number,"p_rolls": number }; Returns: string
                           },
"propose_boon":
{ Args: { "p_character": string,"p_level": string,"p_limits": string,"p_my_role": string,"p_other_persona": string,"p_secret": boolean,"p_terms": string,"p_transferable": boolean,"p_trigger": string,"p_witness_persona": string }; Returns: string
                           },
"propose_side_room":
{ Args: { "p_character": string,"p_name": string,"p_personas": (string)[],"p_scene": string }; Returns: Json
                           },
"publish_daily_news":
{ Args: { "p_chronicle": string,"p_items": Json }; Returns: number
                           },
"publish_edict":
{ Args: { "p_body": string,"p_chronicle": string,"p_label": string,"p_title": string }; Returns: string
                           },
"purge_account":
{ Args: { "p_account": string }; Returns: undefined
                           },
"purse_add":
{ Args: { "p_capital": number,"p_chapter": string,"p_character": string,"p_influence": number,"p_intel": number,"p_kind": string,"p_note": string,"p_sphere": string }; Returns: undefined
                           },
"race_declare":
{ Args: { "p_character": string,"p_slug": string }; Returns: Json
                           },
"race_pledge":
{ Args: { "p_candidate_key": string,"p_character": string,"p_npc": string,"p_slug": string }; Returns: Json
                           },
"race_view":
{ Args: { "p_character": string }; Returns: Json
                           },
"raise_recognition":
{ Args: { "p_face": boolean,"p_level": number,"p_name": boolean,"p_observer": string,"p_persona": string }; Returns: undefined
                           },
"recent_scenes":
{ Args: { "p_character": string }; Returns: {
              "left_at": string,"place": string,"scene_id": string
            }[]
                           },
"record_clue_search":
{ Args: { "p_character": string,"p_results": Json }; Returns: Json
                           },
"record_detection":
{ Args: { "p_hidden": string,"p_observer": string,"p_roll": Json,"p_scene": string,"p_success": boolean }; Returns: undefined
                           },
"record_discipline_use":
{ Args: { "p": Json }; Returns: Json
                           },
"record_hunt":
{ Args: { "p": Json }; Returns: Json
                           },
"record_investigation":
{ Args: { "p_area": string,"p_found": number,"p_identify": boolean,"p_sheriff": string }; Returns: Json
                           },
"record_recognition":
{ Args: { "p_linked": string,"p_observer": string,"p_persona": string,"p_recognized": boolean,"p_scene": string,"p_through_mask": boolean }; Returns: undefined
                           },
"record_trace_check":
{ Args: { "p_character": string,"p_found": boolean,"p_hound": boolean,"p_trace": string }; Returns: undefined
                           },
"record_training":
{ Args: { "p_ability": string,"p_character": string,"p_gained": number,"p_hours": number,"p_roll": Json,"p_target": number,"p_threshold": number,"p_via_routine": boolean }; Returns: Json
                           },
"relate":
{ Args: { "p_belief": string,"p_character": string,"p_loyalty"?: number,"p_note": string,"p_npc": string,"p_respect"?: number,"p_trust": number }; Returns: undefined
                           },
"remember":
{ Args: { "p_character": string,"p_delta": number,"p_mark": string,"p_note": string,"p_npc": string }; Returns: undefined
                           },
"remove_board_post":
{ Args: { "p_character": string,"p_post": string }; Returns: undefined
                           },
"report_bug":
{ Args: { "p_account": string,"p_agent": string,"p_body": string,"p_view": string }; Returns: string
                           },
"request_answer":
{ Args: { "p_answer": string,"p_character": string,"p_knowledge": string,"p_request": string,"p_text": string }; Returns: string
                           },
"request_audience":
{ Args: { "p_character": string,"p_text": string }; Returns: string
                           },
"request_domain":
{ Args: { "p_area": string,"p_character": string,"p_text": string }; Returns: string
                           },
"request_presentation":
{ Args: { "p_character": string,"p_claim": Json }; Returns: string
                           },
"request_send":
{ Args: { "p_character": string,"p_hours": number,"p_kind": string,"p_persona": string,"p_text": string }; Returns: string
                           },
"request_state":
{ Args: { "r": Omit<Database["public"]['Tables']["player_request"]['Row'], Database["public"]['Tables']["player_request"]['ComputedFields']> }; Returns: string
                           },
"resolve_business_challenges":
{ Args: { "p_chapter": string }; Returns: number
                           },
"resolve_conflict_turn":
{ Args: { "p_a_state": Json,"p_a_weapon": string,"p_b_state": Json,"p_b_weapon": string,"p_conflict": string,"p_lines": Json,"p_reason": string,"p_turn": number,"p_winner": string }; Returns: undefined
                           },
"resolve_office_races":
{ Args: { "p_chronicle": string }; Returns: number
                           },
"resolve_salons":
{ Args: { "p_chronicle": string,"p_date": string }; Returns: number
                           },
"rest":
{ Args: { "p_character": string }; Returns: Json
                           },
"resume_routine":
{ Args: { "p_character": string,"p_routine": string }; Returns: undefined
                           },
"retainer_assign":
{ Args: { "p_character": string,"p_id": string,"p_target": string,"p_task": string }; Returns: undefined
                           },
"retainer_feed":
{ Args: { "p_character": string,"p_id": string }; Returns: undefined
                           },
"retainer_recruit":
{ Args: { "p_approved": boolean,"p_character": string,"p_key": string,"p_kind": string,"p_name": string,"p_skills": Json,"p_wage_k": number,"p_who": string }; Returns: string
                           },
"retainer_report":
{ Args: { "p_blood": number,"p_blood_max": number,"p_capital_k": number,"p_character": string,"p_dossier": Json,"p_id": string,"p_lost": boolean,"p_loyalty": number,"p_noticed": boolean,"p_text": string }; Returns: undefined
                           },
"retainer_start":
{ Args: { "p_character": string,"p_key": string,"p_name": string,"p_skills": Json,"p_who": string }; Returns: string
                           },
"retire_character":
{ Args: { "p_character": string }; Returns: undefined
                           },
"reveal_in_scene":
{ Args: { "p_character": string,"p_scene": string }; Returns: undefined
                           },
"round_open":
{ Args: { "p_character": string }; Returns: boolean
                           },
"routine_business":
{ Args: { "p_capital": number,"p_character": string,"p_line": Json,"p_night": string,"p_pause": string,"p_routine": string }; Returns: boolean
                           },
"routine_step_done":
{ Args: { "p_character": string,"p_line": Json,"p_night": string,"p_pause": string,"p_routine": string }; Returns: boolean
                           },
"routine_step_get":
{ Args: { "p_character": string,"p_night": string,"p_routine": string }; Returns: Json
                           },
"routine_training":
{ Args: { "p_ability": string,"p_character": string,"p_gained": number,"p_line": Json,"p_night": string,"p_pause": string,"p_roll": Json,"p_routine": string,"p_target": number,"p_threshold": number }; Returns: boolean
                           },
"rsvp_event":
{ Args: { "p_character": string,"p_event": string,"p_status": string }; Returns: undefined
                           },
"rsvp_event_full":
{ Args: { "p_character": string,"p_event": string,"p_note": string,"p_proposed": string,"p_status": string }; Returns: undefined
                           },
"run_delayed_consequences":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"run_ripples":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"run_scenario_agendas":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"salon_answer":
{ Args: { "p_answer": string,"p_character": string,"p_salon": string }; Returns: undefined
                           },
"salon_host":
{ Args: { "p_character": string,"p_date": string,"p_kind": string,"p_place": string,"p_title": string }; Returns: string
                           },
"salon_invite":
{ Args: { "p_character": string,"p_persona": string,"p_salon": string,"p_text": string }; Returns: undefined
                           },
"save_routine":
{ Args: { "p_character": string,"p_kind": string,"p_params": Json }; Returns: string
                           },
"scenario_chapter_tick":
{ Args: { "p_chronicle": string }; Returns: undefined
                           },
"scenario_follow_on":
{ Args: { "p_chronicle": string }; Returns: number
                           },
"scenario_resolve":
{ Args: { "p_label": string,"p_outcome": string,"p_scenario": string,"p_text": string }; Returns: Json
                           },
"scenario_set_phase":
{ Args: { "p_phase": number,"p_scenario": string }; Returns: number
                           },
"scenario_set_status":
{ Args: { "p_scenario": string,"p_status": string }; Returns: undefined
                           },
"scenarios_public":
{ Args: { "p_character": string }; Returns: {
              "clocks": Json,"id": string,"question": string,"status": string,"summary": string,"title": string
            }[]
                           },
"scene_traces":
{ Args: { "p_area": string,"p_sheriff": string }; Returns: {
              "created_at": string,"trace_id": string
            }[]
                           },
"search_mine":
{ Args: { "p_character": string,"p_query": string }; Returns: {
              "at": string,"kind": string,"snippet": string,"title": string
            }[]
                           },
"season_legacy":
{ Args: { "p_season": string }; Returns: Json
                           },
"seed_later_acts":
{ Args: { "p_chronicle": string }; Returns: boolean
                           },
"seed_rumor":
{ Args: { "p_chronicle": string,"p_claim": string,"p_reach": number,"p_skip": string,"p_teller": string }; Returns: number
                           },
"seekable_clues":
{ Args: { "p_character": string,"p_place": string }; Returns: {
              "clue_id": string,"requirement": Json,"scenario_id": string,"searched_tonight": boolean
            }[]
                           },
"send_letter":
{ Args: { "p_body": string,"p_character": string,"p_delay": string,"p_to_persona": string }; Returns: string
                           },
"send_tip":
{ Args: { "p_anonymous": boolean,"p_body": string,"p_character": string }; Returns: string
                           },
"set_character_story":
{ Args: { "p_character": string,"p_official": string,"p_true": string }; Returns: undefined
                           },
"set_clan_prestige":
{ Args: { "p_delta": number,"p_primogen": string,"p_subject_persona": string }; Returns: number
                           },
"set_consequence_level":
{ Args: { "p_character": string,"p_level": number }; Returns: Json
                           },
"set_home_sphere":
{ Args: { "p_character": string,"p_sphere": string }; Returns: undefined
                           },
"settle_businesses":
{ Args: { "p_chapter": string }; Returns: number
                           },
"settle_economy":
{ Args: { "p_chapter": string,"p_chronicle": string }; Returns: number
                           },
"settle_empire":
{ Args: { "p_chapter": string }; Returns: number
                           },
"settle_npcs":
{ Args: { "p_scene": string }; Returns: undefined
                           },
"shadow_apply":
{ Args: { "p_character": string,"p_learned": Json,"p_noticed": string,"p_persona": string }; Returns: undefined
                           },
"shadow_setup":
{ Args: { "p_character": string,"p_persona": string }; Returns: Json
                           },
"share_knowledge":
{ Args: { "p_character": string,"p_item": string,"p_persona": string }; Returns: undefined
                           },
"sheriff_desk":
{ Args: { "p_character": string }; Returns: Json
                           },
"sheriff_of":
{ Args: { "p_chronicle": string }; Returns: string
                           },
"solo_resolve_scenarios":
{ Args: { "p_character": string }; Returns: number
                           },
"spend_hours":
{ Args: { "p_character": string,"p_hours": number }; Returns: undefined
                           },
"staff_action_outcomes":
{ Args: { "p_ids": (string)[] }; Returns: {
              "action_id": string,"hidden_inputs": Json,"internal_reason": string,"outcome": Json
            }[]
                           },
"staff_queue":
{ Args: { "p_chronicle": string }; Returns: Json
                           },
"staff_test_next_night":
{ Args: { "p_account": string }; Returns: Json
                           },
"stale_guests":
{ Args: { "p_limit": number }; Returns: string[]
                           },
"start_capital":
{ Args: { "p_resources": number }; Returns: number
                           },
"start_character":
{ Args: { "p_character": string,"p_dossier": Json,"p_facts": Json,"p_gender": string,"p_knows": Json }; Returns: undefined
                           },
"start_conflict":
{ Args: { "p_a_state": Json,"p_b_state": Json,"p_character": string,"p_declaration": Json,"p_goal": string,"p_limit": number,"p_scene": string,"p_target_persona": string,"p_weapon": string }; Returns: string
                           },
"start_story":
{ Args: { "p_character": string,"p_cooldown": string,"p_entry": string,"p_hours": number,"p_story": string,"p_version": number }; Returns: string
                           },
"story_back":
{ Args: { "p_character": string,"p_run": string }; Returns: string
                           },
"story_load":
{ Args: { "p_character": string }; Returns: Json
                           },
"story_locked":
{ Args: { "p_character": string }; Returns: boolean
                           },
"story_step":
{ Args: { "p_area_slug": string,"p_blood_max": number,"p_character": string,"p_effects": Json,"p_from"?: string,"p_key"?: string,"p_next": string,"p_revision"?: number,"p_roll": Json,"p_run": string,"p_text": string,"p_title": string }; Returns: Json
                           },
"story_world":
{ Args: { "p_character": string }; Returns: Json
                           },
"summon":
{ Args: { "p_by": string,"p_persona": string,"p_reason": string }; Returns: string
                           },
"switch_persona":
{ Args: { "p_character": string,"p_persona": string }; Returns: string
                           },
"tell_rumor":
{ Args: { "p_character": string,"p_claim": string,"p_parent": string,"p_scene": string,"p_source": string,"p_to_persona": string }; Returns: string
                           },
"thread_posts":
{ Args: { "p_character": string,"p_thread": string }; Returns: {
              "author": string,"body": string,"created_at": string,"id": string,"mine": boolean
            }[]
                           },
"touch_night":
{ Args: { "p_character": string }; Returns: Json
                           },
"travel":
{ Args: { "p_character": string,"p_entry"?: string,"p_route": string,"p_story_hours"?: number,"p_story_version"?: number }; Returns: Json
                           },
"unread_counts":
{ Args: { "p_character": string }; Returns: Json
                           },
"usage_summary":
{ Args: { "p_days": number }; Returns: Json
                           },
"uuid_v7":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"vacate_office":
{ Args: { "p_office": string }; Returns: undefined
                           },
"wanted_list":
{ Args: { "p_character": string }; Returns: {
              "created_at": string,"id": string,"issued_by": string,"label": string,"level": number,"reason": string
            }[]
                           },
"window_pending_effect":
{ Args: { "p_window": string }; Returns: Json
                           },
"witness_boon":
{ Args: { "p_accept": boolean,"p_boon": string,"p_harpy": string }; Returns: undefined
                           },
"write_summary":
{ Args: { "p_body": string,"p_character": string,"p_scene": string }; Returns: string
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
