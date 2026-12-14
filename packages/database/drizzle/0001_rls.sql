-- Organisationstrennung, Rechte der App-Rolle und unveränderbares Audit Log.
-- Die App verbindet sich als `solutioncontent_app` (ohne BYPASSRLS). Jede Abfrage
-- läuft in einer Transaktion mit `app.user_id` und `app.organization_id`
-- (siehe withOrganization()). Sichtbar ist nur die aktive Organisation, und nur,
-- wenn die Person dort aktives Mitglied ist.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'solutioncontent_app') THEN
    CREATE ROLE solutioncontent_app NOLOGIN NOBYPASSRLS;
  END IF;
END
$$;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO solutioncontent_app;
--> statement-breakpoint

-- Hilfsfunktionen -----------------------------------------------------------------

CREATE FUNCTION sc_user_id() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('app.user_id', true), '')::uuid $$;
--> statement-breakpoint
CREATE FUNCTION sc_org_id() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT nullif(current_setting('app.organization_id', true), '')::uuid $$;
--> statement-breakpoint
-- Ist die angemeldete Person aktives Mitglied der aktiven, aktiven Organisation?
CREATE FUNCTION sc_is_member() RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    SELECT EXISTS (
      SELECT 1 FROM membership m
      JOIN app_user u ON u.id = m.user_id
      JOIN organization o ON o.id = m.organization_id
      WHERE m.user_id = sc_user_id() AND m.organization_id = sc_org_id()
        AND m.status = 'active' AND u.status = 'active' AND o.status = 'active'
    )
  $$;
--> statement-breakpoint
CREATE FUNCTION sc_has_role(wanted role_key) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    SELECT sc_is_member() AND EXISTS (
      SELECT 1 FROM membership m JOIN membership_role r ON r.membership_id = m.id
      WHERE m.user_id = sc_user_id() AND m.organization_id = sc_org_id() AND r.role = wanted
    )
  $$;
--> statement-breakpoint
-- Schreiben dürfen nur Editor, Publisher und Administrator (Viewer liest nur).
CREATE FUNCTION sc_can_write() RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$ SELECT sc_has_role('editor') OR sc_has_role('publisher') OR sc_has_role('administrator') $$;
--> statement-breakpoint
CREATE FUNCTION sc_in_org(org uuid) RETURNS boolean
  LANGUAGE sql STABLE
  AS $$ SELECT org = sc_org_id() AND sc_is_member() $$;
--> statement-breakpoint
-- Person ist Mitglied der aktiven Organisation (für die Sichtbarkeit von Personen).
CREATE FUNCTION sc_user_visible(person uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    SELECT person = sc_user_id() OR (sc_is_member() AND EXISTS (
      SELECT 1 FROM membership m WHERE m.user_id = person AND m.organization_id = sc_org_id()
    ))
  $$;
--> statement-breakpoint
-- Anmeldung: vor der Anmeldung gibt es keinen Kontext. Liefert nur ID, Name, Status.
CREATE FUNCTION sc_user_for_login(p_email text, p_entra_oid text)
  RETURNS TABLE (id uuid, name text, status user_status)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    SELECT u.id, u.name, u.status FROM app_user u
    WHERE (p_entra_oid IS NOT NULL AND u.entra_oid = p_entra_oid)
       OR lower(u.email) = lower(p_email)
    ORDER BY (u.entra_oid = p_entra_oid) DESC NULLS LAST
    LIMIT 1
  $$;
--> statement-breakpoint
-- Eigene aktive Mitgliedschaften (verlangt app.user_id im Kontext).
CREATE FUNCTION sc_my_memberships()
  RETURNS TABLE (organization_id uuid, slug text, name text, roles text[])
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    SELECT o.id, o.slug, o.name, array_agg(r.role::text ORDER BY r.role)
    FROM membership m
    JOIN app_user u ON u.id = m.user_id
    JOIN organization o ON o.id = m.organization_id
    JOIN membership_role r ON r.membership_id = m.id
    WHERE m.user_id = sc_user_id() AND m.status = 'active' AND u.status = 'active' AND o.status = 'active'
    GROUP BY o.id, o.slug, o.name
    ORDER BY o.name
  $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION sc_user_for_login(text, text), sc_my_memberships() FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION sc_user_for_login(text, text), sc_my_memberships() TO solutioncontent_app;
--> statement-breakpoint

-- Rechte der App-Rolle -------------------------------------------------------------

GRANT SELECT, UPDATE ON organization, brand_profile TO solutioncontent_app;
--> statement-breakpoint
GRANT INSERT ON brand_profile TO solutioncontent_app;
--> statement-breakpoint
GRANT SELECT ON workspace TO solutioncontent_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON app_user, membership TO solutioncontent_app;
--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON membership_role TO solutioncontent_app;
--> statement-breakpoint
-- Inhalte: kein DELETE (archivieren statt löschen). Versionen sind unveränderlich.
GRANT SELECT, INSERT, UPDATE ON content_item, event, media_asset, knowledge_entry TO solutioncontent_app;
--> statement-breakpoint
GRANT SELECT, INSERT ON content_version, approval, ai_execution TO solutioncontent_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON notification TO solutioncontent_app;
--> statement-breakpoint
GRANT SELECT, INSERT ON audit_log TO solutioncontent_app;
--> statement-breakpoint

-- Row Level Security ------------------------------------------------------------------

ALTER TABLE organization ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY organization_select ON organization FOR SELECT USING (sc_in_org(id));
--> statement-breakpoint
CREATE POLICY organization_update ON organization FOR UPDATE USING (sc_in_org(id) AND sc_has_role('administrator')) WITH CHECK (sc_in_org(id));
--> statement-breakpoint

ALTER TABLE workspace ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY workspace_select ON workspace FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint

ALTER TABLE app_user ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY app_user_select ON app_user FOR SELECT USING (sc_user_visible(id));
--> statement-breakpoint
-- Neue Personen legt nur ein Administrator an (Einladung).
CREATE POLICY app_user_insert ON app_user FOR INSERT WITH CHECK (sc_has_role('administrator'));
--> statement-breakpoint
-- Personen sind organisationsübergreifend: ändern darf man nur sich selbst.
-- Deaktivieren pro Organisation geschieht über membership.status.
CREATE POLICY app_user_update ON app_user FOR UPDATE USING (id = sc_user_id()) WITH CHECK (id = sc_user_id());
--> statement-breakpoint

ALTER TABLE membership ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY membership_select ON membership FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY membership_insert ON membership FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_has_role('administrator'));
--> statement-breakpoint
CREATE POLICY membership_update ON membership FOR UPDATE USING (sc_in_org(organization_id) AND sc_has_role('administrator')) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

ALTER TABLE membership_role ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY membership_role_select ON membership_role FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY membership_role_insert ON membership_role FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_has_role('administrator'));
--> statement-breakpoint
CREATE POLICY membership_role_delete ON membership_role FOR DELETE USING (sc_in_org(organization_id) AND sc_has_role('administrator'));
--> statement-breakpoint

ALTER TABLE brand_profile ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY brand_profile_select ON brand_profile FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY brand_profile_insert ON brand_profile FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_has_role('administrator'));
--> statement-breakpoint
CREATE POLICY brand_profile_update ON brand_profile FOR UPDATE USING (sc_in_org(organization_id) AND sc_has_role('administrator')) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

-- Redaktionelle Tabellen: lesen alle Mitglieder, schreiben Editor/Publisher/Admin.
ALTER TABLE content_item ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY content_item_select ON content_item FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY content_item_insert ON content_item FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_can_write());
--> statement-breakpoint
CREATE POLICY content_item_update ON content_item FOR UPDATE USING (sc_in_org(organization_id) AND sc_can_write()) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

ALTER TABLE content_version ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY content_version_select ON content_version FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY content_version_insert ON content_version FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_can_write());
--> statement-breakpoint

ALTER TABLE event ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY event_select ON event FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY event_insert ON event FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_can_write());
--> statement-breakpoint
CREATE POLICY event_update ON event FOR UPDATE USING (sc_in_org(organization_id) AND sc_can_write()) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

ALTER TABLE media_asset ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY media_asset_select ON media_asset FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY media_asset_insert ON media_asset FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_can_write());
--> statement-breakpoint
CREATE POLICY media_asset_update ON media_asset FOR UPDATE USING (sc_in_org(organization_id) AND sc_can_write()) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

ALTER TABLE knowledge_entry ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY knowledge_entry_select ON knowledge_entry FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY knowledge_entry_insert ON knowledge_entry FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_can_write());
--> statement-breakpoint
CREATE POLICY knowledge_entry_update ON knowledge_entry FOR UPDATE USING (sc_in_org(organization_id) AND sc_can_write()) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

ALTER TABLE approval ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY approval_select ON approval FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY approval_insert ON approval FOR INSERT WITH CHECK (
  sc_in_org(organization_id) AND decided_by = sc_user_id() AND (sc_has_role('publisher') OR sc_has_role('administrator'))
);
--> statement-breakpoint

-- KI-Protokoll: jede Person schreibt nur im eigenen Namen; lesen alle Mitglieder (Kostenübersicht).
ALTER TABLE ai_execution ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY ai_execution_select ON ai_execution FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY ai_execution_insert ON ai_execution FOR INSERT WITH CHECK (sc_in_org(organization_id) AND user_id = sc_user_id());
--> statement-breakpoint

-- Benachrichtigungen: lesen und als gelesen markieren nur die Empfängerin.
ALTER TABLE notification ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY notification_select ON notification FOR SELECT USING (sc_in_org(organization_id) AND user_id = sc_user_id());
--> statement-breakpoint
CREATE POLICY notification_insert ON notification FOR INSERT WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY notification_update ON notification FOR UPDATE USING (sc_in_org(organization_id) AND user_id = sc_user_id()) WITH CHECK (user_id = sc_user_id());
--> statement-breakpoint

-- Audit Log: anfügen nur im eigenen Namen, lesen nur Administratoren der Organisation.
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY audit_log_insert ON audit_log FOR INSERT WITH CHECK (
  user_id = sc_user_id() AND (organization_id IS NULL OR organization_id = sc_org_id())
);
--> statement-breakpoint
CREATE POLICY audit_log_select ON audit_log FOR SELECT USING (sc_in_org(organization_id) AND sc_has_role('administrator'));
--> statement-breakpoint
CREATE FUNCTION sc_audit_log_immutable() RETURNS trigger
  LANGUAGE plpgsql
  AS $$ BEGIN RAISE EXCEPTION 'Das Audit Log kann nicht verändert oder gelöscht werden.'; END $$;
--> statement-breakpoint
CREATE TRIGGER audit_log_no_update BEFORE UPDATE OR DELETE ON audit_log FOR EACH ROW EXECUTE FUNCTION sc_audit_log_immutable();
--> statement-breakpoint
CREATE TRIGGER audit_log_no_truncate BEFORE TRUNCATE ON audit_log FOR EACH STATEMENT EXECUTE FUNCTION sc_audit_log_immutable();
--> statement-breakpoint

-- Versionen sind unveränderlich, auch für Eigentümer der Tabelle.
CREATE FUNCTION sc_version_immutable() RETURNS trigger
  LANGUAGE plpgsql
  AS $$ BEGIN RAISE EXCEPTION 'Versionen sind unveränderlich.'; END $$;
--> statement-breakpoint
CREATE TRIGGER content_version_immutable BEFORE UPDATE OR DELETE ON content_version FOR EACH ROW EXECUTE FUNCTION sc_version_immutable();
