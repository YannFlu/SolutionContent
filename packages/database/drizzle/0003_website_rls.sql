-- Website, Seiten, Versionen, Blöcke, Navigation, Weiterleitungen, Releases und
-- Publikationsaufträge: Rechte der App-Rolle und Row Level Security.

GRANT SELECT, INSERT, UPDATE ON website TO solutioncontent_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON website_page, page_version, website_release, publication_job TO solutioncontent_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON page_block, navigation_item, redirect TO solutioncontent_app;
--> statement-breakpoint

CREATE FUNCTION sc_can_publish() RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$ SELECT sc_has_role('publisher') OR sc_has_role('administrator') $$;
--> statement-breakpoint

ALTER TABLE website ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY website_select ON website FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY website_insert ON website FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_has_role('administrator'));
--> statement-breakpoint
CREATE POLICY website_update ON website FOR UPDATE USING (sc_in_org(organization_id) AND sc_has_role('administrator')) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

ALTER TABLE website_page ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY website_page_select ON website_page FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY website_page_insert ON website_page FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_can_write());
--> statement-breakpoint
CREATE POLICY website_page_update ON website_page FOR UPDATE USING (sc_in_org(organization_id) AND (sc_can_write() OR sc_can_publish())) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

ALTER TABLE page_version ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY page_version_select ON page_version FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY page_version_insert ON page_version FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_can_write());
--> statement-breakpoint
CREATE POLICY page_version_update ON page_version FOR UPDATE USING (sc_in_org(organization_id) AND (sc_can_write() OR sc_can_publish())) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

ALTER TABLE page_block ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY page_block_select ON page_block FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY page_block_insert ON page_block FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_can_write());
--> statement-breakpoint
CREATE POLICY page_block_update ON page_block FOR UPDATE USING (sc_in_org(organization_id) AND sc_can_write()) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY page_block_delete ON page_block FOR DELETE USING (sc_in_org(organization_id) AND sc_can_write());
--> statement-breakpoint

ALTER TABLE navigation_item ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY navigation_item_select ON navigation_item FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY navigation_item_write ON navigation_item FOR ALL USING (sc_in_org(organization_id) AND sc_has_role('administrator')) WITH CHECK (sc_in_org(organization_id) AND sc_has_role('administrator'));
--> statement-breakpoint

ALTER TABLE redirect ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY redirect_select ON redirect FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY redirect_write ON redirect FOR ALL USING (sc_in_org(organization_id) AND sc_has_role('administrator')) WITH CHECK (sc_in_org(organization_id) AND sc_has_role('administrator'));
--> statement-breakpoint

ALTER TABLE website_release ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY website_release_select ON website_release FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY website_release_insert ON website_release FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_can_publish());
--> statement-breakpoint
CREATE POLICY website_release_update ON website_release FOR UPDATE USING (sc_in_org(organization_id) AND sc_can_publish()) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

-- Publikationsaufträge: anlegen und abarbeiten nur mit Freigaberecht. Der Worker
-- arbeitet im Kontext der Person, die den Auftrag erteilt hat.
ALTER TABLE publication_job ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY publication_job_select ON publication_job FOR SELECT USING (sc_in_org(organization_id));
--> statement-breakpoint
CREATE POLICY publication_job_insert ON publication_job FOR INSERT WITH CHECK (sc_in_org(organization_id) AND sc_can_publish() AND created_by = sc_user_id());
--> statement-breakpoint
CREATE POLICY publication_job_update ON publication_job FOR UPDATE USING (sc_in_org(organization_id) AND sc_can_publish()) WITH CHECK (sc_in_org(organization_id));
--> statement-breakpoint

-- Fällige Aufträge finden, bevor ein Kontext existiert (Worker). Liefert nur IDs,
-- Organisation und auftraggebende Person; die Verarbeitung läuft danach unter RLS.
CREATE FUNCTION sc_due_jobs(max_count integer)
  RETURNS TABLE (id uuid, organization_id uuid, created_by uuid)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
  AS $$
    SELECT j.id, j.organization_id, j.created_by FROM publication_job j
    WHERE j.status = 'pending' AND j.run_at <= now()
    ORDER BY j.run_at
    LIMIT max_count
  $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION sc_due_jobs(integer) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION sc_due_jobs(integer) TO solutioncontent_app;
--> statement-breakpoint

-- Blöcke veröffentlichter oder eingereichter Versionen sind unveränderlich.
CREATE FUNCTION sc_page_block_draft_only() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
  AS $$
  DECLARE v_status page_version_status;
  BEGIN
    SELECT status INTO v_status FROM page_version WHERE id = coalesce(NEW.page_version_id, OLD.page_version_id);
    IF v_status IS DISTINCT FROM 'draft' THEN
      RAISE EXCEPTION 'Nur Entwürfe können bearbeitet werden.';
    END IF;
    RETURN coalesce(NEW, OLD);
  END $$;
--> statement-breakpoint
CREATE TRIGGER page_block_draft_only BEFORE INSERT OR UPDATE OR DELETE ON page_block FOR EACH ROW EXECUTE FUNCTION sc_page_block_draft_only();
--> statement-breakpoint

-- Titel und SEO einer Version ändern sich nur im Entwurf; danach nur noch der Status.
CREATE FUNCTION sc_page_version_content_lock() RETURNS trigger
  LANGUAGE plpgsql
  AS $$
  BEGIN
    IF OLD.status <> 'draft' AND (NEW.title IS DISTINCT FROM OLD.title OR NEW.seo IS DISTINCT FROM OLD.seo OR NEW.page_id IS DISTINCT FROM OLD.page_id) THEN
      RAISE EXCEPTION 'Nur Entwürfe können bearbeitet werden.';
    END IF;
    RETURN NEW;
  END $$;
--> statement-breakpoint
CREATE TRIGGER page_version_content_lock BEFORE UPDATE ON page_version FOR EACH ROW EXECUTE FUNCTION sc_page_version_content_lock();
