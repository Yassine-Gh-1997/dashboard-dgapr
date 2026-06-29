-- function to send notify with payload (table:op:id)
CREATE OR REPLACE FUNCTION notify_resource_sync() RETURNS trigger AS $$
DECLARE
    payload text;
    rec_id text;
BEGIN
    IF (TG_OP = 'DELETE') THEN
        rec_id := OLD.id::text;
        payload := TG_TABLE_NAME || ':' || TG_OP || ':' || rec_id;
        PERFORM pg_notify('resource_sync_channel', payload);
        RETURN OLD;
    ELSE
        rec_id := NEW.id::text;
        payload := TG_TABLE_NAME || ':' || TG_OP || ':' || rec_id;
        PERFORM pg_notify('resource_sync_channel', payload);
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- triggers for all relevant tables
DROP TRIGGER IF EXISTS trg_notify_resources ON resources;
CREATE TRIGGER trg_notify_resources
AFTER INSERT OR UPDATE OR DELETE ON resources
FOR EACH ROW EXECUTE FUNCTION notify_resource_sync();

DROP TRIGGER IF EXISTS trg_notify_groups ON groups;
CREATE TRIGGER trg_notify_groups
AFTER INSERT OR UPDATE OR DELETE ON groups
FOR EACH ROW EXECUTE FUNCTION notify_resource_sync();

DROP TRIGGER IF EXISTS trg_notify_group_resource ON group_resource;
CREATE TRIGGER trg_notify_group_resource
AFTER INSERT OR UPDATE OR DELETE ON group_resource
FOR EACH ROW EXECUTE FUNCTION notify_resource_sync();

DROP TRIGGER IF EXISTS trg_notify_resource_page_rel ON resource_page_rel;
CREATE TRIGGER trg_notify_resource_page_rel
AFTER INSERT OR UPDATE OR DELETE ON resource_page_rel
FOR EACH ROW EXECUTE FUNCTION notify_resource_sync();
