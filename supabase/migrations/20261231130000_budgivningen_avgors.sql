-- Budgivningen avgörs av furstinnan själv om ingen annan går i borgen, i alla städer som redan finns.
update public.scenario set fallback_outcome = 'court' where slug = 'budgivningen' and fallback_outcome is null;
