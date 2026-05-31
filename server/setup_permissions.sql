-- Tüm rollere tüm erişimleri ver (geçici)
INSERT INTO role_permissions (role_id, permission, allowed)
SELECT r.id, p.permission, 1
FROM roles r
CROSS JOIN (
    SELECT 'create_arrest_reports' as permission UNION ALL
    SELECT 'edit_arrest_reports' UNION ALL
    SELECT 'delete_arrest_reports' UNION ALL
    SELECT 'approve_arrest_reports' UNION ALL
    SELECT 'create_incident_reports' UNION ALL
    SELECT 'edit_incident_reports' UNION ALL
    SELECT 'delete_incident_reports' UNION ALL
    SELECT 'approve_incident_reports' UNION ALL
    SELECT 'create_traffic_reports' UNION ALL
    SELECT 'edit_traffic_reports' UNION ALL
    SELECT 'delete_traffic_reports' UNION ALL
    SELECT 'approve_traffic_reports' UNION ALL
    SELECT 'manage_personnel' UNION ALL
    SELECT 'view_personnel' UNION ALL
    SELECT 'manage_applications' UNION ALL
    SELECT 'view_applications' UNION ALL
    SELECT 'manage_settings'
) p
WHERE NOT EXISTS (
    SELECT 1 FROM role_permissions rp2 
    WHERE rp2.role_id = r.id AND rp2.permission = p.permission
);
