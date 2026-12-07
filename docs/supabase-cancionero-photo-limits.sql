-- Cancionero: sin cuota diaria ni acumulada de reconocimiento.
-- Conserva autenticación, deduplicación, registro de uso y protección por sesión.
CREATE OR REPLACE FUNCTION public.cancionero_ai_gate(
  p_token text, p_id uuid, p_hash text, p_action text DEFAULT 'claim'::text,
  p_input integer DEFAULT 0, p_output integer DEFAULT 0
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  auth jsonb;
  h text := pg_catalog.encode(extensions.digest(p_token, 'sha256'), 'hex');
BEGIN
  auth := public.cancionero_auth('verify', p_token);
  IF auth->>'ok' IS DISTINCT FROM 'true' THEN RETURN auth; END IF;

  IF p_action = 'claim' THEN
    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('cancionero_ai_gate:' || h, 0));
    IF EXISTS (
      SELECT 1 FROM cancionero_private.ai_jobs
      WHERE id = p_id OR (session_hash = h AND request_hash = p_hash
        AND status = 'processing' AND created_at > now() - interval '2 minutes')
    ) THEN
      RETURN jsonb_build_object('error','Esa solicitud ya fue procesada o sigue en curso. Revisa el resultado antes de repetirla.','status',409);
    END IF;

    IF (
      SELECT count(*) FROM (
        SELECT 1 FROM cancionero_private.ai_jobs
        WHERE session_hash = h AND created_at > now() - interval '1 minute'
        LIMIT 6
      ) AS recent
    ) >= 6 THEN
      RETURN jsonb_build_object('error','Se procesaron varias fotos seguidas. Espera hasta un minuto y vuelve a intentar.','status',429);
    END IF;

    INSERT INTO cancionero_private.ai_jobs(id, session_hash, request_hash)
      VALUES (p_id, h, p_hash) ON CONFLICT (id) DO NOTHING;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('error','Esa solicitud ya fue procesada o sigue en curso. Revisa el resultado antes de repetirla.','status',409);
    END IF;
  ELSIF p_action IN ('complete','failed') THEN
    UPDATE cancionero_private.ai_jobs
      SET status = p_action, input_tokens = greatest(0,p_input), output_tokens = greatest(0,p_output)
      WHERE id = p_id AND session_hash = h;
  END IF;
  RETURN jsonb_build_object('ok',true);
END
$function$;

REVOKE EXECUTE ON FUNCTION public.cancionero_ai_gate(text,uuid,text,text,integer,integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cancionero_ai_gate(text,uuid,text,text,integer,integer)
  TO service_role;
