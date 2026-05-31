const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 80;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'client', 'dist')));

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'lapd_panel'
});

connection.connect((err) => {
  if (err) {
    console.error('Database connection error:', err);
    return;
  }
  console.log('Connected to MySQL database: lapd_panel');
});

const db = {
  run(sql, params, callback) {
    connection.query(sql, params, (err, results) => {
      if (callback) {
        if (err) return callback.call({ lastID: null, changes: 0 }, err);
        callback.call({ lastID: results ? results.insertId : null, changes: results ? results.affectedRows : 0 }, null);
      }
    });
  },
  get(sql, params, callback) {
    connection.query(sql, params, (err, rows) => {
      if (callback) callback(err, rows && rows.length ? rows[0] : null);
    });
  },
  all(sql, params, callback) {
    connection.query(sql, params, (err, rows) => {
      if (callback) callback(err, rows || []);
    });
  }
};

const {
  PERMISSIONS: P,
  getRankPermissions,
  clearPermissionCache,
  seedRankPermissionsIfEmpty,
  attachUserPermissions,
  requirePermission,
  requireReportAction,
  userCanManageRanks,
  userHasPermission,
  canEditReport,
  canApproveReport,
  isAdminUser,
  PERMISSION_CATALOG,
  PERMISSION_CATEGORY_ORDER,
  ALL_PERMISSION_IDS
} = require('./permissions');

const withPermissions = attachUserPermissions(db);

const REQUIRED_ARREST_REPORT_COLUMNS = [
  ['report_number', 'TEXT'],
  ['arrest_time', 'TEXT'],
  ['officer_name', 'TEXT'],
  ['incident_details', 'TEXT'],
  ['arresting_officer_signature', 'TEXT'],
  ['approving_officer_signature', 'TEXT'],
  ['mugshot_url', 'TEXT'],
  ['fingerprint_urls', 'TEXT'],
  ['seized_items', 'TEXT'],
  ['location', 'TEXT'],
  ['notes', 'TEXT'],
  ['approval_status', 'TEXT'],
  ['birth_date', 'TEXT'],
  ['age', 'TEXT'],
  ['phone', 'TEXT'],
  ['gender', 'TEXT'],
  ['race', 'TEXT'],
  ['height', 'TEXT'],
  ['weight', 'TEXT'],
  ['eye_color', 'TEXT'],
  ['hair_color', 'TEXT'],
  ['occupation', 'TEXT'],
  ['marks', 'TEXT'],
  ['station', 'TEXT'],
  ['vehicle_involved', 'TEXT'],
  ['vehicle_plate', 'TEXT'],
  ['vehicle_description', 'TEXT']
];

const REQUIRED_INCIDENT_REPORT_COLUMNS = [
  ['involved_persons', 'TEXT'],
  ['suspect_name', 'TEXT'],
  ['suspect_citizen_id', 'TEXT'],
  ['charges', 'TEXT'],
  ['officer_badge', 'TEXT'],
  ['officer_name', 'TEXT'],
  ['notes', 'TEXT'],
  ['arresting_officer_signature', 'TEXT'],
  ['arrest_date', 'DATETIME'],
  ['arrest_time', 'TEXT'],
  ['incident_details', 'TEXT'],
  ['mugshot_url', 'TEXT'],
  ['fingerprint_urls', 'TEXT'],
  ['seized_items', 'TEXT'],
  ['birth_date', 'TEXT'],
  ['age', 'TEXT'],
  ['phone', 'TEXT'],
  ['gender', 'TEXT'],
  ['race', 'TEXT'],
  ['height', 'TEXT'],
  ['weight', 'TEXT'],
  ['eye_color', 'TEXT'],
  ['hair_color', 'TEXT'],
  ['occupation', 'TEXT'],
  ['marks', 'TEXT'],
  ['station', 'TEXT'],
  ['vehicle_description', 'TEXT'],
  ['vehicle_involved', 'TEXT'],
  ['vehicle_plate', 'TEXT'],
  ['vehicle_model', 'TEXT'],
  ['report_number', 'VARCHAR(50)'],
  ['incident_time', 'VARCHAR(10)'],
  ['call_sign', 'VARCHAR(50)'],
  ['officers', 'TEXT'],
  ['reporting_officer_signature', 'TEXT'],
  ['approving_officer_signature', 'TEXT'],
  ['approval_status', "TEXT DEFAULT 'pending'"],
  ['related_arrest_id', 'INT']
];

const REQUIRED_STATEMENT_REPORT_COLUMNS = [
  ...REQUIRED_INCIDENT_REPORT_COLUMNS,
  ['statement_role', 'TEXT'],
  ['statement_text', 'TEXT'],
  ['statement_giver_signature', 'TEXT'],
  ['receiving_officer_signature', 'TEXT'],
  ['matched_arrest_id', 'INT'],
  ['matched_arrest_report_number', 'TEXT'],
  ['related_incident_id', 'INT'],
  ['related_incident_report_number', 'TEXT']
];

const REQUIRED_FORCE_REPORT_COLUMNS = [
  ['report_number', 'TEXT'],
  ['incident_date', 'DATE'],
  ['incident_time', 'TEXT'],
  ['location', 'TEXT'],
  ['station', 'TEXT'],
  ['officer_badge', 'TEXT'],
  ['officer_name', 'TEXT'],
  ['subject_name', 'TEXT'],
  ['subject_citizen_id', 'TEXT'],
  ['force_reason', 'TEXT'],
  ['force_types', 'TEXT'],
  ['notes', 'TEXT'],
  ['related_incident_id', 'INT'],
  ['related_incident_report_number', 'TEXT'],
  ['related_incident_subject_name', 'TEXT'],
  ['related_arrest_id', 'INT'],
  ['related_arrest_report_number', 'TEXT'],
  ['related_arrest_suspect_name', 'TEXT'],
  ['officer_signature', 'TEXT'],
  ['supervisor_signature', 'TEXT'],
  ['approval_status', 'TEXT DEFAULT \'pending\'']
];

const DEFAULT_APPLICATION_QUESTIONS = [
  {
    id: 'experience',
    label: 'Kolluk veya güvenlik tecrübenizi kısaca yazın',
    type: 'textarea',
    required: true
  },
  {
    id: 'motivation',
    label: 'Neden LAPD RMS ekibine katılmak istiyorsunuz?',
    type: 'textarea',
    required: true
  }
];

const ensureArrestReportColumns = (done) => {
  db.all('SHOW COLUMNS FROM arrest_reports', [], (pragmaErr, rows) => {
    if (pragmaErr) {
      console.error('Failed checking arrest_reports schema:', pragmaErr.message);
      if (done) done(pragmaErr);
      return;
    }

    const existingColumns = new Set(rows.map((row) => row.Field));
    const missingColumns = REQUIRED_ARREST_REPORT_COLUMNS.filter(([name]) => !existingColumns.has(name));

    if (missingColumns.length === 0) {
      if (done) done(null);
      return;
    }

    let remaining = missingColumns.length;
    let firstError = null;

    missingColumns.forEach(([name, type]) => {
      db.run(`ALTER TABLE arrest_reports ADD COLUMN ${name} ${type}`, (alterErr) => {
        if (alterErr) {
          console.error(`Failed adding column ${name}:`, alterErr.message);
          if (!firstError) firstError = alterErr;
        }

        remaining -= 1;
        if (remaining === 0 && done) {
          done(firstError);
        }
      });
    });
  });
};

const ensureForceReportColumns = (done) => {
  db.all('SHOW COLUMNS FROM use_of_force_reports', [], (pragmaErr, rows) => {
    if (pragmaErr) {
      console.error('Failed checking use_of_force_reports schema:', pragmaErr.message);
      if (done) done(pragmaErr);
      return;
    }

    const existingColumns = new Set(rows.map((row) => row.Field));
    const missingColumns = REQUIRED_FORCE_REPORT_COLUMNS.filter(([name]) => !existingColumns.has(name));

    if (missingColumns.length === 0) {
      if (done) done(null);
      return;
    }

    let remaining = missingColumns.length;
    let firstError = null;

    missingColumns.forEach(([name, type]) => {
      db.run(`ALTER TABLE use_of_force_reports ADD COLUMN ${name} ${type}`, (alterErr) => {
        if (alterErr) {
          console.error(`Failed adding force column ${name}:`, alterErr.message);
          if (!firstError) firstError = alterErr;
        }

        remaining -= 1;
        if (remaining === 0 && done) {
          done(firstError);
        }
      });
    });
  });
};

const ensureStatementReportColumns = (done) => {
  db.all('SHOW COLUMNS FROM statement_reports', [], (pragmaErr, rows) => {
    if (pragmaErr) {
      console.error('Failed checking statement_reports schema:', pragmaErr.message);
      if (done) done(pragmaErr);
      return;
    }

    const existingColumns = new Set(rows.map((row) => row.Field));
    const missingColumns = REQUIRED_STATEMENT_REPORT_COLUMNS.filter(([name]) => !existingColumns.has(name));

    if (missingColumns.length === 0) {
      if (done) done(null);
      return;
    }

    let remaining = missingColumns.length;
    let firstError = null;

    missingColumns.forEach(([name, type]) => {
      db.run(`ALTER TABLE statement_reports ADD COLUMN ${name} ${type}`, (alterErr) => {
        if (alterErr) {
          console.error(`Failed adding statement column ${name}:`, alterErr.message);
          if (!firstError) firstError = alterErr;
        }

        remaining -= 1;
        if (remaining === 0 && done) {
          done(firstError);
        }
      });
    });
  });
};

const ensureIncidentReportColumns = (done) => {
  db.all('SHOW COLUMNS FROM incident_reports', [], (pragmaErr, rows) => {
    if (pragmaErr) {
      console.error('Failed checking incident_reports schema:', pragmaErr.message);
      if (done) done(pragmaErr);
      return;
    }

    const existingColumns = new Set(rows.map((row) => row.Field));
    const missingColumns = REQUIRED_INCIDENT_REPORT_COLUMNS.filter(([name]) => !existingColumns.has(name));

    if (missingColumns.length === 0) {
      if (done) done(null);
      return;
    }

    let remaining = missingColumns.length;
    let firstError = null;

    missingColumns.forEach(([name, type]) => {
      db.run(`ALTER TABLE incident_reports ADD COLUMN ${name} ${type}`, (alterErr) => {
        if (alterErr) {
          console.error(`Failed adding incident column ${name}:`, alterErr.message);
          if (!firstError) firstError = alterErr;
        }

        remaining -= 1;
        if (remaining === 0 && done) {
          done(firstError);
        }
      });
    });
  });
};

const runAsync = (sql, params = []) => new Promise((resolve, reject) => {
  db.run(sql, params, (err) => err ? reject(err) : resolve());
});
const getAsync = (sql, params = []) => new Promise((resolve, reject) => {
  db.get(sql, params, (err, row) => err ? reject(err) : resolve(row));
});

async function initializeDatabase() {
  try {
    await runAsync(`
      CREATE TABLE IF NOT EXISTS application_settings (
        id INT PRIMARY KEY,
        questions_json TEXT NOT NULL DEFAULT '[]',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await runAsync(`
      CREATE TABLE IF NOT EXISTS rank_names (
        rank_id VARCHAR(50) PRIMARY KEY,
        custom_name VARCHAR(255) NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await runAsync(`
      CREATE TABLE IF NOT EXISTS rank_permissions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        rank_id VARCHAR(50) NOT NULL,
        permission VARCHAR(100) NOT NULL,
        UNIQUE KEY unique_rank_permission (rank_id, permission)
      )
    `);

    await runAsync(`
      CREATE TABLE IF NOT EXISTS roles (
        id INT PRIMARY KEY AUTO_INCREMENT,
        name VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        level INT DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await runAsync(`
      CREATE TABLE IF NOT EXISTS role_permissions (
        id INT PRIMARY KEY AUTO_INCREMENT,
        role_id INT NOT NULL,
        permission VARCHAR(100) NOT NULL,
        allowed BOOLEAN DEFAULT TRUE,
        FOREIGN KEY (role_id) REFERENCES roles(id),
        UNIQUE KEY unique_role_permission (role_id, permission)
      )
    `);

    await runAsync(`
      INSERT IGNORE INTO application_settings (id, questions_json)
      VALUES (1, ?)
    `, [JSON.stringify(DEFAULT_APPLICATION_QUESTIONS)]);

    await runAsync(`
      CREATE TABLE IF NOT EXISTS personnel_applications (
        id INT PRIMARY KEY AUTO_INCREMENT,
        full_name TEXT NOT NULL,
        badge_number TEXT,
        department TEXT,
        join_date TEXT,
        password TEXT NOT NULL,
        birth_date TEXT,
        answers_json TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        review_note TEXT,
        reviewed_by_user_id INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        reviewed_at DATETIME
      )
    `);

    try {
      await runAsync(`ALTER TABLE personnel_applications ADD COLUMN birth_date TEXT`);
    } catch (alterErr) {
      if (!alterErr.message.includes('duplicate column name') && !alterErr.message.includes('Duplicate column name')) {
        console.error('Migration error adding birth_date:', alterErr.message);
      }
    }

    try {
      await runAsync(`SET FOREIGN_KEY_CHECKS = 0`);
      await runAsync(`ALTER TABLE personnel_applications DROP COLUMN IF EXISTS username`);
      await runAsync(`ALTER TABLE personnel_applications DROP COLUMN IF EXISTS rank`);
      await runAsync(`SET FOREIGN_KEY_CHECKS = 1`);
      console.log('Username and rank columns dropped from personnel_applications table');
    } catch (dropErr) {
      console.error('Migration error dropping columns from personnel_applications:', dropErr.message);
    }

    await runAsync(`
      CREATE TABLE IF NOT EXISTS personnel (
        id INT PRIMARY KEY AUTO_INCREMENT,
        badge_number VARCHAR(255) UNIQUE NOT NULL,
        name TEXT NOT NULL,
        department TEXT NOT NULL,
        status TEXT DEFAULT 'active',
        join_date DATE,
        password TEXT,
        role VARCHAR(50) DEFAULT 'officer',
        rank VARCHAR(50) DEFAULT 'officer',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try {
      await runAsync(`ALTER TABLE personnel ADD COLUMN rank VARCHAR(50) DEFAULT 'officer'`);
      console.log('Rank column added to personnel table');
    } catch (alterErr) {
      if (!alterErr.message.includes('duplicate column name') && !alterErr.message.includes('Duplicate column name')) {
        console.error('Migration error adding rank:', alterErr.message);
      }
    }

    try {
      await runAsync(`SET FOREIGN_KEY_CHECKS = 0`);
      await runAsync(`ALTER TABLE personnel DROP COLUMN IF EXISTS username`);
      await runAsync(`ALTER TABLE personnel DROP COLUMN IF EXISTS roles`);
      await runAsync(`SET FOREIGN_KEY_CHECKS = 1`);
      console.log('Username and rank columns dropped from personnel table');
    } catch (dropErr) {
      console.error('Migration error dropping columns:', dropErr.message);
    }

    await runAsync(`
      CREATE TABLE IF NOT EXISTS arrest_reports (
        id INT PRIMARY KEY AUTO_INCREMENT,
        suspect_name TEXT NOT NULL,
        suspect_citizen_id TEXT,
        charges TEXT NOT NULL,
        officer_badge TEXT NOT NULL,
        officer_name TEXT,
        arrest_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        location TEXT,
        notes TEXT,
        incident_details TEXT,
        arresting_officer_signature TEXT,
        approving_officer_signature TEXT,
        mugshot_url TEXT,
        fingerprint_urls TEXT,
        seized_items TEXT,
        approval_status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (officer_badge) REFERENCES personnel(badge_number) ON UPDATE CASCADE
      )
    `);

    await new Promise((resolve, reject) => {
      ensureArrestReportColumns((err) => err ? reject(err) : resolve());
    });

    await runAsync(`
      CREATE TABLE IF NOT EXISTS incident_reports (
        id INT PRIMARY KEY AUTO_INCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        incident_type TEXT NOT NULL,
        location TEXT,
        incident_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        reporting_officer_badge TEXT NOT NULL,
        status TEXT DEFAULT 'open',
        approval_status TEXT DEFAULT 'pending',
        related_arrest_id INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (reporting_officer_badge) REFERENCES personnel(badge_number) ON UPDATE CASCADE,
        FOREIGN KEY (related_arrest_id) REFERENCES arrest_reports(id)
      )
    `);

    await new Promise((resolve, reject) => {
      ensureIncidentReportColumns((err) => err ? reject(err) : resolve());
    });

    await runAsync(`
      CREATE TABLE IF NOT EXISTS statement_reports (
        id INT PRIMARY KEY AUTO_INCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        incident_type TEXT NOT NULL,
        location TEXT,
        incident_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        reporting_officer_badge TEXT NOT NULL,
        status TEXT DEFAULT 'open',
        approval_status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await new Promise((resolve, reject) => {
      ensureStatementReportColumns((err) => err ? reject(err) : resolve());
    });

    await runAsync(`
      CREATE TABLE IF NOT EXISTS use_of_force_reports (
        id INT PRIMARY KEY AUTO_INCREMENT,
        report_number TEXT,
        incident_date DATE,
        incident_time TEXT,
        location TEXT,
        station TEXT,
        officer_badge TEXT,
        officer_name TEXT,
        subject_name TEXT,
        subject_citizen_id TEXT,
        force_reason TEXT,
        force_types TEXT,
        notes TEXT,
        related_incident_id INT,
        related_incident_report_number TEXT,
        related_incident_subject_name TEXT,
        related_arrest_id INT,
        related_arrest_report_number TEXT,
        related_arrest_suspect_name TEXT,
        officer_signature TEXT,
        supervisor_signature TEXT,
        approval_status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await new Promise((resolve, reject) => {
      ensureForceReportColumns((err) => err ? reject(err) : resolve());
    });

    try {
      await runAsync(`ALTER TABLE arrest_reports DROP FOREIGN KEY arrest_reports_ibfk_1`);
      await runAsync(`ALTER TABLE arrest_reports ADD CONSTRAINT arrest_reports_ibfk_1 FOREIGN KEY (officer_badge) REFERENCES personnel(badge_number) ON UPDATE CASCADE`);
      console.log('Added ON UPDATE CASCADE to arrest_reports foreign key');
    } catch (fkErr) {
      if (!fkErr.message.includes('foreign key constraint') && !fkErr.message.includes('Foreign key')) {
        console.error('Migration error for arrest_reports FK:', fkErr.message);
      }
    }

    try {
      await runAsync(`ALTER TABLE incident_reports DROP FOREIGN KEY incident_reports_ibfk_1`);
      await runAsync(`ALTER TABLE incident_reports ADD CONSTRAINT incident_reports_ibfk_1 FOREIGN KEY (reporting_officer_badge) REFERENCES personnel(badge_number) ON UPDATE CASCADE`);
      console.log('Added ON UPDATE CASCADE to incident_reports foreign key');
    } catch (fkErr) {
      if (!fkErr.message.includes('foreign key constraint') && !fkErr.message.includes('Foreign key')) {
        console.error('Migration error for incident_reports FK:', fkErr.message);
      }
    }

    await runAsync(`
      CREATE TABLE IF NOT EXISTS ftp_fto (
        badge_number VARCHAR(20) PRIMARY KEY,
        name TEXT,
        department TEXT,
        assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (badge_number) REFERENCES personnel(badge_number) ON UPDATE CASCADE
      )
    `);

    await runAsync(`
      CREATE TABLE IF NOT EXISTS ftp_fts (
        badge_number VARCHAR(20) PRIMARY KEY,
        name TEXT NOT NULL,
        fto_badge VARCHAR(20) NOT NULL,
        fto_name TEXT,
        department TEXT,
        assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (badge_number) REFERENCES personnel(badge_number) ON UPDATE CASCADE,
        FOREIGN KEY (fto_badge) REFERENCES personnel(badge_number) ON UPDATE CASCADE
      )
    `);

    await runAsync(`
      CREATE TABLE IF NOT EXISTS ftp_reports (
        id INT PRIMARY KEY AUTO_INCREMENT,
        report_number VARCHAR(50) NOT NULL,
        trainee_badge VARCHAR(20) NOT NULL,
        trainee_name TEXT NOT NULL,
        fto_badge VARCHAR(20) NOT NULL,
        fto_name TEXT NOT NULL,
        report_date DATE,
        shift_phase VARCHAR(50),
        patrol_district TEXT,
        performance_summary TEXT,
        strengths TEXT,
        areas_for_improvement TEXT,
        narrative TEXT,
        overall_rating VARCHAR(20) DEFAULT 'satisfactory',
        approval_status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (trainee_badge) REFERENCES personnel(badge_number) ON UPDATE CASCADE,
        FOREIGN KEY (fto_badge) REFERENCES personnel(badge_number) ON UPDATE CASCADE
      )
    `);

    await runAsync(`
      CREATE TABLE IF NOT EXISTS traffic_reports (
        id INT PRIMARY KEY AUTO_INCREMENT,
        citation_number TEXT,
        stop_location TEXT,
        stop_date TEXT,
        stop_time TEXT,
        officer_name TEXT,
        officer_badge TEXT,
        officer_shift TEXT,
        division TEXT,
        vehicle_type TEXT DEFAULT 'car',
        vehicle_plate TEXT,
        vehicle_year TEXT,
        vehicle_make TEXT,
        vehicle_model TEXT,
        vehicle_color TEXT,
        registration_status TEXT,
        driver_name TEXT,
        driver_license TEXT,
        license_status TEXT,
        primary_reason TEXT,
        diagram_marks TEXT,
        officer_notes TEXT,
        vehicle_condition TEXT,
        detention_outcome TEXT,
        fines TEXT,
        total_fine REAL DEFAULT 0,
        approval_status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    try {
      await runAsync(`ALTER TABLE traffic_reports ADD COLUMN vehicle_type TEXT DEFAULT 'car'`);
    } catch (trafficTypeErr) {
      if (!String(trafficTypeErr.message || '').includes('Duplicate column')) {
        console.error('traffic_reports vehicle_type migration:', trafficTypeErr.message);
      }
    }


    try {
      await runAsync(`SET FOREIGN_KEY_CHECKS = 0`);
      await runAsync(`DROP TABLE IF EXISTS users`);
      await runAsync(`SET FOREIGN_KEY_CHECKS = 1`);
      console.log('Users table dropped - migrated to personnel table');
    } catch (dropErr) {
      console.error('Error dropping users table:', dropErr.message);
    }

    console.log('Database initialized');

    seedPenalCodesIfEmpty((seedErr) => {
      if (seedErr) {
        console.error('Penal codes seed error:', seedErr.message);
      } else {
        console.log('Penal codes settings ready');
      }
    });

    seedRankPermissionsIfEmpty(db, (rankSeedErr) => {
      if (rankSeedErr) {
        console.error('Rank permissions seed error:', rankSeedErr.message);
      } else {
        console.log('Rank permissions ready');
      }
    });
  } catch (initErr) {
    console.error('Database initialization error:', initErr);
  }
}

initializeDatabase();

// Traffic Reports Routes
app.get('/api/traffic-reports', authenticateToken, withPermissions, requirePermission(P.VIEW_TRAFFIC_REPORTS), (req, res) => {
  db.all('SELECT * FROM traffic_reports ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.get('/api/traffic-reports/:id', authenticateToken, withPermissions, requirePermission(P.VIEW_TRAFFIC_REPORTS), (req, res) => {
  db.get('SELECT * FROM traffic_reports WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Traffic report not found' });
    }
    res.json(row);
  });
});

app.post('/api/traffic-reports', authenticateToken, withPermissions, requireReportAction('traffic', 'create'), (req, res) => {
  const {
    citation_number,
    stop_location,
    stop_date,
    stop_time,
    officer_name,
    officer_badge,
    officer_shift,
    division,
    vehicle_type,
    vehicle_plate,
    vehicle_year,
    vehicle_make,
    vehicle_model,
    vehicle_color,
    registration_status,
    driver_name,
    driver_license,
    license_status,
    primary_reason,
    diagram_marks,
    officer_notes,
    vehicle_condition,
    detention_outcome,
    fines,
    total_fine,
    approval_status
  } = req.body;

  const approvalStatusValue = req.user?.role === 'admin' ? (approval_status || 'pending') : 'pending';
  const vehicleTypeValue = vehicle_type === 'motorcycle' ? 'motorcycle' : 'car';

  db.run(`
    INSERT INTO traffic_reports (
      citation_number, stop_location, stop_date, stop_time, officer_name, officer_badge, officer_shift, division,
      vehicle_type, vehicle_plate, vehicle_year, vehicle_make, vehicle_model, vehicle_color, registration_status,
      driver_name, driver_license, license_status, primary_reason, diagram_marks, officer_notes,
      vehicle_condition, detention_outcome, fines, total_fine, approval_status
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    citation_number || null,
    stop_location || null,
    stop_date || null,
    stop_time || null,
    officer_name || null,
    officer_badge || null,
    officer_shift || null,
    division || null,
    vehicleTypeValue,
    vehicle_plate || null,
    vehicle_year || null,
    vehicle_make || null,
    vehicle_model || null,
    vehicle_color || null,
    registration_status || null,
    driver_name || null,
    driver_license || null,
    license_status || null,
    primary_reason || null,
    typeof diagram_marks === 'string' ? diagram_marks : JSON.stringify(diagram_marks || {}),
    officer_notes || null,
    vehicle_condition || null,
    detention_outcome || null,
    typeof fines === 'string' ? fines : JSON.stringify(fines || []),
    Number(total_fine) || 0,
    approvalStatusValue
  ], function(err) {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    res.json({ id: this.lastID, ...req.body });
  });
});

app.put('/api/traffic-reports/:id', authenticateToken, withPermissions, requireReportAction('traffic', 'edit'), (req, res) => {
  const { id } = req.params;
  const {
    citation_number,
    stop_location,
    stop_date,
    stop_time,
    officer_name,
    officer_badge,
    officer_shift,
    division,
    vehicle_type,
    vehicle_plate,
    vehicle_year,
    vehicle_make,
    vehicle_model,
    vehicle_color,
    registration_status,
    driver_name,
    driver_license,
    license_status,
    primary_reason,
    diagram_marks,
    officer_notes,
    vehicle_condition,
    detention_outcome,
    fines,
    total_fine,
    approval_status
  } = req.body;

  const approvalStatusValue = canApproveReport(req.user, 'traffic', req.permissions)
    ? (approval_status || null)
    : null;
  const vehicleTypeValue = vehicle_type === 'motorcycle' ? 'motorcycle' : 'car';

  db.run(`
    UPDATE traffic_reports
    SET citation_number = ?, stop_location = ?, stop_date = ?, stop_time = ?, officer_name = ?, officer_badge = ?, officer_shift = ?, division = ?,
        vehicle_type = ?, vehicle_plate = ?, vehicle_year = ?, vehicle_make = ?, vehicle_model = ?, vehicle_color = ?, registration_status = ?,
        driver_name = ?, driver_license = ?, license_status = ?, primary_reason = ?, diagram_marks = ?, officer_notes = ?,
        vehicle_condition = ?, detention_outcome = ?, fines = ?, total_fine = ?, approval_status = COALESCE(?, approval_status)
    WHERE id = ?
  `, [
    citation_number || null,
    stop_location || null,
    stop_date || null,
    stop_time || null,
    officer_name || null,
    officer_badge || null,
    officer_shift || null,
    division || null,
    vehicleTypeValue,
    vehicle_plate || null,
    vehicle_year || null,
    vehicle_make || null,
    vehicle_model || null,
    vehicle_color || null,
    registration_status || null,
    driver_name || null,
    driver_license || null,
    license_status || null,
    primary_reason || null,
    typeof diagram_marks === 'string' ? diagram_marks : JSON.stringify(diagram_marks || {}),
    officer_notes || null,
    vehicle_condition || null,
    detention_outcome || null,
    typeof fines === 'string' ? fines : JSON.stringify(fines || []),
    Number(total_fine) || 0,
    approvalStatusValue,
    id
  ], (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    res.json({ id: parseInt(id), ...req.body });
  });
});

app.put('/api/traffic-reports/:id/approve', authenticateToken, withPermissions, requireReportAction('traffic', 'approve'), (req, res) => {
  const { id } = req.params;
  const { approval_status } = req.body;

  db.run('UPDATE traffic_reports SET approval_status = ? WHERE id = ?', [approval_status, id], (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    res.json({ id: parseInt(id), approval_status });
  });
});

app.delete('/api/traffic-reports/:id', authenticateToken, withPermissions, requireReportAction('traffic', 'delete'), (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM traffic_reports WHERE id = ?', [id], (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: 'Traffic report deleted' });
  });
});

// JWT Secret
const JWT_SECRET = 'lapd-secret-key-change-in-production';

// Auth Routes
app.post('/api/login', (req, res) => {
  const { badge_number, password } = req.body;

  db.get("SELECT * FROM personnel WHERE badge_number = ?", [badge_number], (err, user) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const rank = user.rank || 'officer';

    getRankPermissions(db, rank).then((permissions) => {
      const token = jwt.sign({
        id: user.id,
        badge_number: user.badge_number,
        role: user.role,
        rank
      }, JWT_SECRET, { expiresIn: '24h' });

      res.json({
        token,
        user: {
          id: user.id,
          badge_number: user.badge_number,
          role: user.role,
          rank,
          name: user.name,
          permissions
        }
      });
    }).catch((permErr) => {
      res.status(500).json({ error: permErr.message || 'Yetkiler yüklenemedi' });
    });
  });
});

app.get('/api/me/permissions', authenticateToken, withPermissions, (req, res) => {
  res.json({ permissions: req.permissions || [] });
});

app.get('/api/permissions/catalog', authenticateToken, withPermissions, (req, res) => {
  if (!userCanManageRanks(req.user, req.permissions)) {
    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  }
  res.json({
    catalog: PERMISSION_CATALOG,
    categoryOrder: PERMISSION_CATEGORY_ORDER
  });
});

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ error: 'Token gerekli' });

  const token = authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token gerekli' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
}


const normalizeQuestions = (rawQuestions) => {
  if (!Array.isArray(rawQuestions)) return [];

  return rawQuestions
    .map((question, index) => {
      const label = String(question?.label || '').trim();
      if (!label) return null;

      const idSeed = String(question?.id || `q_${index + 1}`).trim().toLowerCase();
      const safeId = idSeed.replace(/[^a-z0-9_\-]/g, '_') || `q_${index + 1}`;
      const type = ['text', 'textarea', 'select'].includes(question?.type) ? question.type : 'text';
      const options = Array.isArray(question?.options)
        ? question.options.map((option) => String(option || '').trim()).filter(Boolean)
        : [];

      return {
        id: safeId,
        label,
        type,
        required: Boolean(question?.required),
        options
      };
    })
    .filter(Boolean);
};

const PENAL_CODES_DOCS_PATH = path.join(__dirname, '..', 'docs', 'ceza-kanunu.json');

const normalizePenalCodes = (rawCodes) => {
  if (!Array.isArray(rawCodes)) return [];

  return rawCodes
    .map((entry) => {
      const code = String(entry?.code || '').trim().toUpperCase();
      const title = String(entry?.title || '').trim();
      if (!code || !title) return null;

      const fineMin = Math.max(0, Number(entry?.fine_min) || 0);
      const fineMax = Math.max(fineMin, Number(entry?.fine_max) || fineMin);
      const jailMin = Math.max(0, Number(entry?.jail_months_min) || 0);
      const jailMax = Math.max(jailMin, Number(entry?.jail_months_max) || jailMin);
      const severity = Math.min(10, Math.max(1, Number(entry?.severity) || 3));

      return {
        code,
        title,
        notes: String(entry?.notes || '').trim(),
        severity,
        fine_min: fineMin,
        fine_max: fineMax,
        jail_months_min: jailMin,
        jail_months_max: jailMax
      };
    })
    .filter(Boolean);
};

const loadPenalCodesFromDocs = () => {
  try {
    const raw = fs.readFileSync(PENAL_CODES_DOCS_PATH, 'utf8');
    return normalizePenalCodes(JSON.parse(raw));
  } catch (loadErr) {
    console.error('Failed to load docs/ceza-kanunu.json:', loadErr.message);
    return [];
  }
};

const parseStoredPenalCodes = (jsonValue) => {
  if (!jsonValue) return loadPenalCodesFromDocs();
  try {
    const parsed = normalizePenalCodes(JSON.parse(jsonValue));
    return parsed.length > 0 ? parsed : loadPenalCodesFromDocs();
  } catch {
    return loadPenalCodesFromDocs();
  }
};

const ensureApplicationSettingsPenalColumn = (done) => {
  db.all('SHOW COLUMNS FROM application_settings', [], (pragmaErr, rows) => {
    if (pragmaErr) {
      console.error('Failed checking application_settings schema:', pragmaErr.message);
      if (done) done(pragmaErr);
      return;
    }

    const existingColumns = new Set(rows.map((row) => row.Field));
    if (existingColumns.has('penal_codes_json')) {
      if (done) done(null);
      return;
    }

    db.run('ALTER TABLE application_settings ADD COLUMN penal_codes_json TEXT', (alterErr) => {
      if (alterErr) {
        console.error('Failed adding penal_codes_json column:', alterErr.message);
      }
      if (done) done(alterErr);
    });
  });
};

const seedPenalCodesIfEmpty = (done) => {
  ensureApplicationSettingsPenalColumn((columnErr) => {
    if (columnErr) {
      if (done) done(columnErr);
      return;
    }

    db.get('SELECT penal_codes_json FROM application_settings WHERE id = 1', [], (err, row) => {
      if (err) {
        if (done) done(err);
        return;
      }

      const hasStoredCodes = row?.penal_codes_json && String(row.penal_codes_json).trim() && String(row.penal_codes_json).trim() !== '[]';
      if (hasStoredCodes) {
        if (done) done(null);
        return;
      }

      const defaults = loadPenalCodesFromDocs();
      const jsonValue = JSON.stringify(defaults);
      db.run(
        'UPDATE application_settings SET penal_codes_json = ? WHERE id = 1',
        [jsonValue],
        (updateErr) => {
          if (updateErr) {
            db.run(
              'INSERT INTO application_settings (id, questions_json, penal_codes_json) VALUES (1, ?, ?)',
              [JSON.stringify(DEFAULT_APPLICATION_QUESTIONS), jsonValue],
              (insertErr) => {
                if (done) done(insertErr);
              }
            );
            return;
          }
          if (done) done(null);
        }
      );
    });
  });
};

app.get('/api/application-settings', (req, res) => {
  db.get('SELECT questions_json, updated_at FROM application_settings WHERE id = 1', [], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    let parsedQuestions = DEFAULT_APPLICATION_QUESTIONS;
    if (row?.questions_json) {
      try {
        parsedQuestions = normalizeQuestions(JSON.parse(row.questions_json));
      } catch {
        parsedQuestions = DEFAULT_APPLICATION_QUESTIONS;
      }
    }
    res.json({ questions: parsedQuestions, updated_at: row?.updated_at || null });
  });
});

app.put('/api/application-settings', authenticateToken, withPermissions, requirePermission(P.MANAGE_SETTINGS), (req, res) => {
  const normalized = normalizeQuestions(req.body?.questions || []);
  const jsonValue = JSON.stringify(normalized);
  db.run(
    'INSERT INTO application_settings (id, questions_json, updated_at) VALUES (1, ?, CURRENT_TIMESTAMP) ON DUPLICATE KEY UPDATE questions_json = VALUES(questions_json), updated_at = VALUES(updated_at)',
    [jsonValue],
    (err) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ questions: normalized });
    }
  );
});

app.get('/api/penal-codes', (req, res) => {
  db.get('SELECT penal_codes_json, updated_at FROM application_settings WHERE id = 1', [], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    const codes = parseStoredPenalCodes(row?.penal_codes_json);
    res.json({ codes, updated_at: row?.updated_at || null });
  });
});

app.put('/api/penal-codes', authenticateToken, withPermissions, requirePermission(P.MANAGE_PENAL_CODES), (req, res) => {
  if (req.user?.rank !== 'developer') {
    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  }

  const normalized = normalizePenalCodes(req.body?.codes || []);
  const jsonValue = JSON.stringify(normalized);

  ensureApplicationSettingsPenalColumn((columnErr) => {
    if (columnErr) {
      return res.status(500).json({ error: columnErr.message });
    }

    db.run(
      `UPDATE application_settings
       SET penal_codes_json = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = 1`,
      [jsonValue],
      function updateErr(err) {
        if (err) {
          return res.status(400).json({ error: err.message });
        }
        if (this.changes > 0) {
          return res.json({ codes: normalized });
        }

        db.run(
          'INSERT INTO application_settings (id, questions_json, penal_codes_json, updated_at) VALUES (1, ?, ?, CURRENT_TIMESTAMP)',
          [JSON.stringify(DEFAULT_APPLICATION_QUESTIONS), jsonValue],
          (insertErr) => {
            if (insertErr) {
              return res.status(400).json({ error: insertErr.message });
            }
            res.json({ codes: normalized });
          }
        );
      }
    );
  });
});

app.post('/api/penal-codes/reload-from-docs', authenticateToken, withPermissions, requirePermission(P.MANAGE_PENAL_CODES), (req, res) => {
  if (req.user?.rank !== 'developer') {
    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  }

  const defaults = loadPenalCodesFromDocs();
  if (defaults.length === 0) {
    return res.status(500).json({ error: 'docs/ceza-kanunu.json yüklenemedi' });
  }

  const jsonValue = JSON.stringify(defaults);
  ensureApplicationSettingsPenalColumn((columnErr) => {
    if (columnErr) {
      return res.status(500).json({ error: columnErr.message });
    }

    db.run(
      `UPDATE application_settings
       SET penal_codes_json = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = 1`,
      [jsonValue],
      function updateErr(err) {
        if (err) {
          return res.status(400).json({ error: err.message });
        }
        if (this.changes > 0) {
          return res.json({ codes: defaults });
        }

        db.run(
          'INSERT INTO application_settings (id, questions_json, penal_codes_json, updated_at) VALUES (1, ?, ?, CURRENT_TIMESTAMP)',
          [JSON.stringify(DEFAULT_APPLICATION_QUESTIONS), jsonValue],
          (insertErr) => {
            if (insertErr) {
              return res.status(400).json({ error: insertErr.message });
            }
            res.json({ codes: defaults });
          }
        );
      }
    );
  });
});


app.get('/api/ranks', authenticateToken, withPermissions, (req, res) => {
  if (!userCanManageRanks(req.user, req.permissions)) {
    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  }

  const ranks = [
    { id: 'officer_i', name: 'Officer I', level: 1 },
    { id: 'officer', name: 'Officer II', level: 2 },
    { id: 'senior_officer', name: 'Officer III', level: 3 },
    { id: 'corporal', name: 'Onbaşı', level: 4 },
    { id: 'sergeant', name: 'Çavuş', level: 5 },
    { id: 'lieutenant', name: 'Teğmen', level: 6 },
    { id: 'captain', name: 'Yüzbaşı', level: 7 },
    { id: 'commander', name: 'Komiser', level: 8 },
    { id: 'deputy_chief', name: 'Sergeant Yardımcısı', level: 9 },
    { id: 'developer', name: 'Sergeant', level: 10 }
  ]

  db.all('SELECT * FROM rank_names', [], (err, customNames) => {
    if (!err && customNames) {
      customNames.forEach(custom => {
        const rank = ranks.find(r => r.id === custom.rank_id)
        if (rank) {
          rank.name = custom.custom_name
        }
      })
    }
    res.json(ranks)
  })
})

app.get('/api/ranks/:rankId/permissions', authenticateToken, withPermissions, (req, res) => {
  const { rankId } = req.params;

  if (!userCanManageRanks(req.user, req.permissions)) {
    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  }

  db.all('SELECT permission FROM rank_permissions WHERE rank_id = ?', [rankId], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message })
    }
    res.json(rows.map(r => r.permission))
  })
})

app.put('/api/ranks/:rankId/permissions', authenticateToken, withPermissions, (req, res) => {
  const { rankId } = req.params;
  const { permissions } = req.body;

  if (!userCanManageRanks(req.user, req.permissions)) {
    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  }

  if (!Array.isArray(permissions)) {
    return res.status(400).json({ error: 'İzinler bir dizi olmalı' })
  }

  const allowedSet = new Set(ALL_PERMISSION_IDS);
  const sanitizedPermissions = permissions.filter((permission) => allowedSet.has(permission));

  db.run('DELETE FROM rank_permissions WHERE rank_id = ?', [rankId], (deleteErr) => {
    if (deleteErr) {
      return res.status(500).json({ error: deleteErr.message })
    }

    if (sanitizedPermissions.length === 0) {
      return res.json({ message: 'İzinler güncellendi' })
    }

    let remaining = sanitizedPermissions.length
    let firstError = null

    sanitizedPermissions.forEach((permission) => {
      db.run(
        'INSERT INTO rank_permissions (rank_id, permission) VALUES (?, ?)',
        [rankId, permission],
        (insertErr) => {
          if (insertErr && !firstError) {
            firstError = insertErr
          }

          remaining -= 1
          if (remaining === 0) {
            if (firstError) {
              return res.status(500).json({ error: firstError.message })
            }
            clearPermissionCache(rankId);
            res.json({ message: 'İzinler güncellendi' })
          }
        }
      )
    })
  })
})

app.put('/api/ranks/:rankId/name', authenticateToken, withPermissions, (req, res) => {
  const { rankId } = req.params;
  const { name } = req.body;

  if (!userCanManageRanks(req.user, req.permissions)) {
    return res.status(403).json({ error: 'Bu işlem için yetkiniz yok' });
  }

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Rütbe adı boş olamaz' })
  }

  db.run(
    'INSERT INTO rank_names (rank_id, custom_name) VALUES (?, ?) ON DUPLICATE KEY UPDATE custom_name = VALUES(custom_name)',
    [rankId, name.trim()],
    (err) => {
      if (err) {
        return res.status(500).json({ error: err.message })
      }
      res.json({ message: 'Rütbe adı güncellendi' })
    }
  )
})

app.post('/api/personnel-applications', (req, res) => {
  const {
    full_name,
    birth_date,
    password,
    answers
  } = req.body;

  if (!full_name || !password) {
    return res.status(400).json({ error: 'Ad soyad ve şifre zorunludur' });
  }

  const payload = {
    full_name: String(full_name).trim(),
    birth_date: birth_date ? String(birth_date).trim() : null,
    password: String(password),
    answers_json: JSON.stringify(answers || {})
  };

  db.run(
    `INSERT INTO personnel_applications
      (full_name, badge_number, department, join_date, birth_date, password, answers_json, status)
      VALUES (?, 'TBD', 'TBD', NULL, ?, ?, ?, 'pending')`,
    [
      payload.full_name,
      payload.birth_date,
      payload.password,
      payload.answers_json
    ],
    function(err) {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ id: this.lastID, status: 'pending' });
    }
  );
});

app.get('/api/personnel-applications', authenticateToken, withPermissions, requirePermission(P.VIEW_APPLICATIONS), (req, res) => {
  db.all(
    `SELECT id, full_name, birth_date, answers_json,
            status, review_note, reviewed_by_user_id, created_at, reviewed_at
       FROM personnel_applications
      ORDER BY created_at DESC`,
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  );
});

app.put('/api/personnel-applications/:id/review', authenticateToken, withPermissions, requirePermission(P.MANAGE_APPLICATIONS), (req, res) => {
  const { id } = req.params;
  const status = String(req.body?.status || '').trim();
  const reviewNote = req.body?.review_note ? String(req.body.review_note) : null;
  const badgeNumber = req.body?.badge_number ? String(req.body.badge_number).trim() : null;

  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Geçersiz başvuru durumu' });
  }

  if (status === 'approved' && !badgeNumber) {
    return res.status(400).json({ error: 'Onay için rozet numarası gereklidir' });
  }

  db.get('SELECT * FROM personnel_applications WHERE id = ?', [id], (fetchErr, application) => {
    if (fetchErr) {
      return res.status(500).json({ error: fetchErr.message });
    }

    if (!application) {
      return res.status(404).json({ error: 'Başvuru bulunamadı' });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({ error: 'Bu başvuru daha önce işlenmiş' });
    }

    if (status === 'rejected') {
      db.run(
        `UPDATE personnel_applications
            SET status = 'rejected', review_note = ?, reviewed_at = CURRENT_TIMESTAMP
          WHERE id = ?`,
        [reviewNote, id],
        (rejectErr) => {
          if (rejectErr) {
            return res.status(400).json({ error: rejectErr.message });
          }
          res.json({ id: Number(id), status: 'rejected' });
        }
      );
      return;
    }

    const hashedPassword = bcrypt.hashSync(application.password, 10);
    const uniqueBadge = badgeNumber || `TBD-${application.id}`;

    db.run(
      `INSERT INTO personnel (badge_number, name, department, status, join_date, password, role)
       VALUES (?, ?, ?, 'active', ?, ?, ?)`,
      [uniqueBadge, application.full_name, application.department || 'TBD', application.join_date || null, hashedPassword, 'officer'],
      function(personnelErr) {
        if (personnelErr) {
          return res.status(400).json({ error: personnelErr.message });
        }

        db.run(
          `UPDATE personnel_applications
              SET status = 'approved', review_note = ?, reviewed_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
          [reviewNote, id],
          (updateErr) => {
            if (updateErr) {
              return res.status(400).json({ error: updateErr.message });
            }

            res.json({ id: Number(id), status: 'approved' });
          }
        );
      }
    );
  });
});

// Personnel Routes
app.get('/api/personnel', authenticateToken, withPermissions, requirePermission(P.VIEW_PERSONNEL), (req, res) => {
  db.all("SELECT * FROM personnel ORDER BY created_at DESC", [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.get('/api/public/personnel', (req, res) => {
  db.all(
    "SELECT id, name, badge_number, department FROM personnel WHERE status = 'active' ORDER BY created_at DESC LIMIT 20",
    [],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows);
    }
  );
});

app.post('/api/personnel', authenticateToken, withPermissions, requirePermission(P.MANAGE_PERSONNEL), (req, res) => {
  const { badge_number, name, department, status, join_date, password, role, rank } = req.body;

  if (!String(badge_number || '').trim() || !String(name || '').trim() || !String(department || '').trim()) {
    return res.status(400).json({ error: 'Rozet no, isim ve departman zorunludur' });
  }

  if (!String(password || '').trim()) {
    return res.status(400).json({ error: 'Şifre zorunludur' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);

  db.run(`
    INSERT INTO personnel (badge_number, name, department, status, join_date, password, role, rank)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [badge_number, name, department, status, join_date, hashedPassword, role || 'officer', rank || 'officer'], function(err) {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: 'Bu rozet numarası zaten kullanılıyor' });
      }
      return res.status(400).json({ error: err.message });
    }
    res.json({ id: this.lastID, ...req.body });
  });
});

app.put('/api/personnel/:id', authenticateToken, withPermissions, requirePermission(P.MANAGE_PERSONNEL), (req, res) => {
  const { id } = req.params;
  const { badge_number, name, department, status, join_date, password, role, rank } = req.body;

  if (!String(badge_number || '').trim() || !String(name || '').trim() || !String(department || '').trim()) {
    return res.status(400).json({ error: 'Rozet no, isim ve departman zorunludur' });
  }

  db.get('SELECT * FROM personnel WHERE id = ?', [id], (err, person) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!person) {
      return res.status(404).json({ error: 'Personel bulunamadı' });
    }

    const updatePassword = password && password.trim() !== '';
    const hashedPassword = updatePassword ? bcrypt.hashSync(password, 10) : null;
    const roleChanged = role && role !== person.role;
    const rankChanged = rank && rank !== person.rank;

    db.run(`
      UPDATE personnel
      SET badge_number = ?, name = ?, department = ?, status = ?, join_date = ?,
          password = COALESCE(?, password), role = COALESCE(?, role), rank = COALESCE(?, rank)
      WHERE id = ?
    `, [badge_number, name, department, status, join_date, hashedPassword, role, rank, id], (err) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.status(400).json({ error: 'Bu rozet numarası zaten kullanılıyor' });
        }
        return res.status(400).json({ error: err.message });
      }
      
      // Eğer rol veya rütbe değiştiyse, yeni token gerektiğini belirt
      res.json({ 
        id: parseInt(id), 
        ...req.body,
        roleChanged: roleChanged,
        rankChanged: rankChanged,
        requiresReauth: roleChanged || rankChanged
      });
    });
  });
});

app.delete('/api/personnel/:id', authenticateToken, withPermissions, requirePermission(P.MANAGE_PERSONNEL), (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM personnel WHERE id = ?', [id], (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: 'Personnel deleted' });
  });
});

// Arrest Reports Routes
app.get('/api/arrest-reports', authenticateToken, withPermissions, requirePermission(P.VIEW_ARREST_REPORTS), (req, res) => {
  db.all("SELECT * FROM arrest_reports ORDER BY created_at DESC", [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.post('/api/arrest-reports', authenticateToken, withPermissions, requireReportAction('arrest', 'create'), (req, res) => {
  const {
    report_number,
    suspect_name,
    suspect_citizen_id,
    charges,
    officer_badge,
    officer_name,
    location,
    notes,
    incident_details,
    arresting_officer_signature,
    approving_officer_signature,
    mugshot_url,
    fingerprint_urls,
    seized_items,
    arrest_date,
    arrest_time,
    birth_date,
    age,
    phone,
    gender,
    race,
    height,
    weight,
    eye_color,
    hair_color,
    occupation,
    marks,
    station,
    vehicle_involved,
    vehicle_plate,
    vehicle_description
  } = req.body;

  ensureArrestReportColumns((schemaErr) => {
    if (schemaErr) {
      return res.status(500).json({ error: schemaErr.message || 'Schema migration failed' });
    }

    db.run(`
      INSERT INTO arrest_reports (
        report_number, suspect_name, suspect_citizen_id, charges, officer_badge, officer_name,
        location, notes, incident_details, arresting_officer_signature, approving_officer_signature,
        mugshot_url, fingerprint_urls, seized_items, arrest_date, arrest_time, birth_date, age, phone, gender,
        race, height, weight, eye_color, hair_color, occupation, marks, station,
        vehicle_involved, vehicle_plate, vehicle_description
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      report_number || null,
      suspect_name,
      suspect_citizen_id,
      charges,
      officer_badge,
      officer_name,
      location,
      notes,
      incident_details || null,
      arresting_officer_signature || null,
      approving_officer_signature || null,
      mugshot_url || null,
      JSON.stringify(fingerprint_urls || []),
      typeof seized_items === 'string' ? seized_items : JSON.stringify(seized_items || []),
      arrest_date || null,
      arrest_time || null,
      birth_date || null,
      age || null,
      phone || null,
      gender || null,
      race || null,
      height || null,
      weight || null,
      eye_color || null,
      hair_color || null,
      occupation || null,
      marks || null,
      station || null,
      vehicle_involved || 'no',
      vehicle_plate || null,
      vehicle_description || null
    ], function(err) {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ id: this.lastID, ...req.body });
    });
  });
});

app.get('/api/arrest-reports/:id', authenticateToken, withPermissions, requirePermission(P.VIEW_ARREST_REPORTS), (req, res) => {
  db.get("SELECT * FROM arrest_reports WHERE id = ?", [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Report not found' });
    }
    res.json(row);
  });
});

app.put('/api/arrest-reports/:id', authenticateToken, withPermissions, requireReportAction('arrest', 'edit'), (req, res) => {
  const { id } = req.params;
  const {
    report_number,
    suspect_name,
    suspect_citizen_id,
    charges,
    officer_badge,
    officer_name,
    location,
    notes,
    incident_details,
    arresting_officer_signature,
    approving_officer_signature,
    mugshot_url,
    fingerprint_urls,
    seized_items,
    approval_status,
    arrest_date,
    arrest_time,
    birth_date,
    age,
    phone,
    gender,
    race,
    height,
    weight,
    eye_color,
    hair_color,
    occupation,
    marks,
    station,
    vehicle_involved,
    vehicle_plate,
    vehicle_description
  } = req.body;
  const approvalStatusValue = canApproveReport(req.user, 'arrest', req.permissions)
    ? (approval_status || null)
    : null;

  ensureArrestReportColumns((schemaErr) => {
    if (schemaErr) {
      return res.status(500).json({ error: schemaErr.message || 'Schema migration failed' });
    }

    db.run(`
      UPDATE arrest_reports 
      SET report_number = ?, suspect_name = ?, suspect_citizen_id = ?, charges = ?, officer_badge = ?, officer_name = ?, location = ?, notes = ?, incident_details = ?, arresting_officer_signature = ?, approving_officer_signature = ?, mugshot_url = ?, fingerprint_urls = ?, seized_items = ?, approval_status = COALESCE(?, approval_status), arrest_date = ?, arrest_time = ?, birth_date = ?, age = ?, phone = ?, gender = ?, race = ?, height = ?, weight = ?, eye_color = ?, hair_color = ?, occupation = ?, marks = ?, station = ?, vehicle_involved = ?, vehicle_plate = ?, vehicle_description = ?
      WHERE id = ?
    `, [
      report_number || null,
      suspect_name,
      suspect_citizen_id,
      charges,
      officer_badge,
      officer_name,
      location,
      notes,
      incident_details,
      arresting_officer_signature,
      approving_officer_signature,
      mugshot_url,
      JSON.stringify(fingerprint_urls || []),
      typeof seized_items === 'string' ? seized_items : JSON.stringify(seized_items || []),
      approvalStatusValue,
      arrest_date || null,
      arrest_time || null,
      birth_date || null,
      age || null,
      phone || null,
      gender || null,
      race || null,
      height || null,
      weight || null,
      eye_color || null,
      hair_color || null,
      occupation || null,
      marks || null,
      station || null,
      vehicle_involved || 'no',
      vehicle_plate || null,
      vehicle_description || null,
      id
    ], (err) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ id: parseInt(id), ...req.body });
    });
  });
});

app.put('/api/arrest-reports/:id/approve', authenticateToken, withPermissions, requireReportAction('arrest', 'approve'), (req, res) => {
  const { id } = req.params;
  const { approval_status } = req.body;
  
  db.run(`
    UPDATE arrest_reports 
    SET approval_status = ?
    WHERE id = ?
  `, [approval_status, id], (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    res.json({ id: parseInt(id), approval_status });
  });
});

app.delete('/api/arrest-reports/:id', authenticateToken, withPermissions, requireReportAction('arrest', 'delete'), (req, res) => {
  const { id } = req.params;

  db.run('DELETE FROM arrest_reports WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }
    res.json({ message: 'Arrest report deleted', id: parseInt(id) });
  });
});

// Incident Reports Routes
app.get('/api/incident-reports', authenticateToken, withPermissions, requirePermission(P.VIEW_INCIDENT_REPORTS), (req, res) => {
  db.all("SELECT * FROM incident_reports ORDER BY created_at DESC", [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.get('/api/incident-reports/:id', authenticateToken, withPermissions, requirePermission(P.VIEW_INCIDENT_REPORTS), (req, res) => {
  db.get(`
    SELECT ir.*,
      ar.report_number AS related_arrest_report_number,
      ar.suspect_name AS related_arrest_suspect_name
    FROM incident_reports ir
    LEFT JOIN arrest_reports ar ON ir.related_arrest_id = ar.id
    WHERE ir.id = ?
  `, [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Incident report not found' });
    }
    res.json(row);
  });
});

app.post('/api/incident-reports', authenticateToken, withPermissions, requireReportAction('incident', 'create'), (req, res) => {
  const {
    report_number,
    involved_persons,
    suspect_name,
    suspect_citizen_id,
    charges,
    officer_badge,
    officer_name,
    location,
    notes,
    incident_details,
    arresting_officer_signature,
    approving_officer_signature,
    mugshot_url,
    fingerprint_urls,
    seized_items,
    arrest_date,
    arrest_time,
    birth_date,
    age,
    phone,
    gender,
    race,
    height,
    weight,
    eye_color,
    hair_color,
    occupation,
    marks,
    station,
    vehicle_involved,
    vehicle_plate,
    vehicle_description,
    related_arrest_id
  } = req.body;

  const linkedArrestId = related_arrest_id ? parseInt(related_arrest_id, 10) : null;
  const incidentTypeLabel = linkedArrestId ? 'Olay Raporu — Tutuklama Raporu' : 'Olay Raporu';

  ensureIncidentReportColumns((schemaErr) => {
    if (schemaErr) {
      return res.status(500).json({ error: schemaErr.message || 'Schema migration failed' });
    }

    db.run(`
      INSERT INTO incident_reports (
        title, description, incident_type, location, reporting_officer_badge, status,
        report_number, involved_persons, suspect_name, suspect_citizen_id, charges, officer_badge, officer_name,
        notes, incident_details, arresting_officer_signature, approving_officer_signature,
        mugshot_url, fingerprint_urls, seized_items, arrest_date, arrest_time, birth_date, age, phone, gender,
        race, height, weight, eye_color, hair_color, occupation, marks, station,
        vehicle_involved, vehicle_plate, vehicle_description, approval_status, related_arrest_id
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      suspect_name || report_number || 'Olay Raporu',
      incident_details || notes || charges || 'Olay raporu',
      incidentTypeLabel,
      location || '',
      officer_badge || '',
      'open',
      report_number || null,
      typeof involved_persons === 'string' ? involved_persons : JSON.stringify(involved_persons || []),
      suspect_name,
      suspect_citizen_id,
      charges,
      officer_badge,
      officer_name,
      notes,
      incident_details || null,
      arresting_officer_signature || null,
      approving_officer_signature || null,
      mugshot_url || null,
      JSON.stringify(fingerprint_urls || []),
      typeof seized_items === 'string' ? seized_items : JSON.stringify(seized_items || []),
      arrest_date || null,
      arrest_time || null,
      birth_date || null,
      age || null,
      phone || null,
      gender || null,
      race || null,
      height || null,
      weight || null,
      eye_color || null,
      hair_color || null,
      occupation || null,
      marks || null,
      station || null,
      vehicle_involved || 'no',
      vehicle_plate || null,
      vehicle_description || null,
      'pending',
      linkedArrestId
    ], function(err) {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ id: this.lastID, ...req.body });
    });
  });
});

app.put('/api/incident-reports/:id', authenticateToken, withPermissions, requireReportAction('incident', 'edit'), (req, res) => {
  const { id } = req.params;
  const {
    report_number,
    involved_persons,
    suspect_name,
    suspect_citizen_id,
    charges,
    officer_badge,
    officer_name,
    location,
    notes,
    incident_details,
    arresting_officer_signature,
    approving_officer_signature,
    mugshot_url,
    fingerprint_urls,
    seized_items,
    approval_status,
    arrest_date,
    arrest_time,
    birth_date,
    age,
    phone,
    gender,
    race,
    height,
    weight,
    eye_color,
    hair_color,
    occupation,
    marks,
    station,
    vehicle_involved,
    vehicle_plate,
    vehicle_description,
    related_arrest_id
  } = req.body;
  const approvalStatusValue = canApproveReport(req.user, 'incident', req.permissions)
    ? (approval_status || null)
    : null;
  const linkedArrestId = related_arrest_id ? parseInt(related_arrest_id, 10) : null;
  const incidentTypeLabel = linkedArrestId ? 'Olay Raporu — Tutuklama Raporu' : 'Olay Raporu';

  ensureIncidentReportColumns((schemaErr) => {
    if (schemaErr) {
      return res.status(500).json({ error: schemaErr.message || 'Schema migration failed' });
    }

    db.run(`
      UPDATE incident_reports 
      SET title = ?, description = ?, incident_type = ?, location = ?, reporting_officer_badge = ?,
          report_number = ?, involved_persons = ?, suspect_name = ?, suspect_citizen_id = ?, charges = ?, officer_badge = ?, officer_name = ?,
          notes = ?, incident_details = ?, arresting_officer_signature = ?, approving_officer_signature = ?,
          mugshot_url = ?, fingerprint_urls = ?, seized_items = ?, approval_status = COALESCE(?, approval_status),
          arrest_date = ?, arrest_time = ?, birth_date = ?, age = ?, phone = ?, gender = ?, race = ?, height = ?,
          weight = ?, eye_color = ?, hair_color = ?, occupation = ?, marks = ?, station = ?,
          vehicle_involved = ?, vehicle_plate = ?, vehicle_description = ?, related_arrest_id = ?
      WHERE id = ?
    `, [
      suspect_name || report_number || 'Olay Raporu',
      incident_details || notes || charges || 'Olay raporu',
      incidentTypeLabel,
      location || '',
      officer_badge || '',
      report_number || null,
      typeof involved_persons === 'string' ? involved_persons : JSON.stringify(involved_persons || []),
      suspect_name,
      suspect_citizen_id,
      charges,
      officer_badge,
      officer_name,
      notes,
      incident_details,
      arresting_officer_signature,
      approving_officer_signature || null,
      mugshot_url,
      JSON.stringify(fingerprint_urls || []),
      typeof seized_items === 'string' ? seized_items : JSON.stringify(seized_items || []),
      approvalStatusValue,
      arrest_date || null,
      arrest_time || null,
      birth_date || null,
      age || null,
      phone || null,
      gender || null,
      race || null,
      height || null,
      weight || null,
      eye_color || null,
      hair_color || null,
      occupation || null,
      marks || null,
      station || null,
      vehicle_involved || 'no',
      vehicle_plate || null,
      vehicle_description || null,
      linkedArrestId,
      id
    ], (err) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ id: parseInt(id), ...req.body });
    });
  });
});

app.put('/api/incident-reports/:id/approve', authenticateToken, withPermissions, requireReportAction('incident', 'approve'), (req, res) => {
  const { id } = req.params;
  const { approval_status } = req.body;
  
  db.run(`
    UPDATE incident_reports 
    SET approval_status = ?
    WHERE id = ?
  `, [approval_status, id], (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    res.json({ id: parseInt(id), approval_status });
  });
});

app.delete('/api/incident-reports/:id', authenticateToken, withPermissions, requireReportAction('incident', 'delete'), (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM incident_reports WHERE id = ?', [id], (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: 'Incident report deleted' });
  });
});

const getStatementTypeLabel = (role, relatedIncidentNumber) => {
  const labels = {
    witness: 'Tanık',
    victim: 'Mağdur',
    suspect: 'Şüpheli',
    other: 'Diğer'
  };
  const base = `İfade Raporu — ${labels[role] || 'Kayıt'}`;
  if (relatedIncidentNumber) {
    return `${base} · Olay ${relatedIncidentNumber}`;
  }
  return base;
};

// Statement Reports Routes
app.get('/api/statement-reports', authenticateToken, withPermissions, requirePermission(P.VIEW_STATEMENT_REPORTS), (req, res) => {
  db.all('SELECT * FROM statement_reports ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.get('/api/statement-reports/:id', authenticateToken, withPermissions, requirePermission(P.VIEW_STATEMENT_REPORTS), (req, res) => {
  db.get(`
    SELECT sr.*,
      ar.report_number AS matched_arrest_report_number,
      ar.suspect_name AS matched_arrest_suspect_name,
      ir.report_number AS related_incident_report_number,
      ir.suspect_name AS related_incident_suspect_name,
      ir.title AS related_incident_title
    FROM statement_reports sr
    LEFT JOIN arrest_reports ar ON sr.matched_arrest_id = ar.id
    LEFT JOIN incident_reports ir ON sr.related_incident_id = ir.id
    WHERE sr.id = ?
  `, [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Statement report not found' });
    }
    if (!row.statement_text && row.incident_details) {
      row.statement_text = row.incident_details;
    }
    res.json(row);
  });
});

app.post('/api/statement-reports', authenticateToken, withPermissions, requireReportAction('statement', 'create'), (req, res) => {
  const {
    report_number,
    involved_persons,
    suspect_name,
    suspect_citizen_id,
    charges,
    officer_badge,
    officer_name,
    location,
    notes,
    statement_text,
    statement_giver_signature,
    receiving_officer_signature,
    arresting_officer_signature,
    approving_officer_signature,
    mugshot_url,
    fingerprint_urls,
    seized_items,
    arrest_date,
    arrest_time,
    birth_date,
    age,
    phone,
    gender,
    race,
    height,
    weight,
    eye_color,
    hair_color,
    occupation,
    marks,
    station,
    vehicle_involved,
    vehicle_plate,
    vehicle_description,
    statement_role,
    matched_arrest_id,
    matched_arrest_report_number,
    related_incident_id,
    related_incident_report_number
  } = req.body;

  const linkedArrestId = matched_arrest_id ? parseInt(matched_arrest_id, 10) : null;
  const linkedIncidentId = related_incident_id ? parseInt(related_incident_id, 10) : null;
  const statementTypeLabel = getStatementTypeLabel(statement_role, related_incident_report_number || null);
  const narrative = statement_text || notes || '';
  const receivingSignature = receiving_officer_signature || arresting_officer_signature || null;

  ensureStatementReportColumns((schemaErr) => {
    if (schemaErr) {
      return res.status(500).json({ error: schemaErr.message || 'Schema migration failed' });
    }

    db.run(`
      INSERT INTO statement_reports (
        title, description, incident_type, location, reporting_officer_badge, status,
        report_number, involved_persons, suspect_name, suspect_citizen_id, charges, officer_badge, officer_name,
        notes, incident_details, statement_text,
        statement_giver_signature, receiving_officer_signature, arresting_officer_signature, approving_officer_signature,
        mugshot_url, fingerprint_urls, seized_items, arrest_date, arrest_time, birth_date, age, phone, gender,
        race, height, weight, eye_color, hair_color, occupation, marks, station,
        vehicle_involved, vehicle_plate, vehicle_description, approval_status,
        statement_role, matched_arrest_id, matched_arrest_report_number,
        related_incident_id, related_incident_report_number
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      suspect_name || report_number || 'İfade Raporu',
      narrative || 'İfade raporu',
      statementTypeLabel,
      location || '',
      officer_badge || '',
      'open',
      report_number || null,
      typeof involved_persons === 'string' ? involved_persons : JSON.stringify(involved_persons || []),
      suspect_name,
      suspect_citizen_id,
      charges,
      officer_badge,
      officer_name,
      notes,
      narrative || null,
      narrative || null,
      statement_giver_signature || null,
      receivingSignature,
      receivingSignature,
      approving_officer_signature || null,
      mugshot_url || null,
      JSON.stringify(fingerprint_urls || []),
      typeof seized_items === 'string' ? seized_items : JSON.stringify(seized_items || []),
      arrest_date || null,
      arrest_time || null,
      birth_date || null,
      age || null,
      phone || null,
      gender || null,
      race || null,
      height || null,
      weight || null,
      eye_color || null,
      hair_color || null,
      occupation || null,
      marks || null,
      station || null,
      vehicle_involved || 'no',
      vehicle_plate || null,
      vehicle_description || null,
      'pending',
      statement_role || 'witness',
      linkedArrestId,
      matched_arrest_report_number || null,
      linkedIncidentId,
      related_incident_report_number || null
    ], function(err) {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ id: this.lastID, ...req.body });
    });
  });
});

app.put('/api/statement-reports/:id', authenticateToken, withPermissions, requireReportAction('statement', 'edit'), (req, res) => {
  const { id } = req.params;
  const {
    report_number,
    involved_persons,
    suspect_name,
    suspect_citizen_id,
    charges,
    officer_badge,
    officer_name,
    location,
    notes,
    statement_text,
    statement_giver_signature,
    receiving_officer_signature,
    arresting_officer_signature,
    approving_officer_signature,
    mugshot_url,
    fingerprint_urls,
    seized_items,
    approval_status,
    arrest_date,
    arrest_time,
    birth_date,
    age,
    phone,
    gender,
    race,
    height,
    weight,
    eye_color,
    hair_color,
    occupation,
    marks,
    station,
    vehicle_involved,
    vehicle_plate,
    vehicle_description,
    statement_role,
    matched_arrest_id,
    matched_arrest_report_number,
    related_incident_id,
    related_incident_report_number
  } = req.body;
  const approvalStatusValue = canApproveReport(req.user, 'statement', req.permissions)
    ? (approval_status || null)
    : null;
  const linkedArrestId = matched_arrest_id ? parseInt(matched_arrest_id, 10) : null;
  const linkedIncidentId = related_incident_id ? parseInt(related_incident_id, 10) : null;
  const statementTypeLabel = getStatementTypeLabel(statement_role, related_incident_report_number || null);
  const narrative = statement_text || notes || '';
  const receivingSignature = receiving_officer_signature || arresting_officer_signature || null;

  ensureStatementReportColumns((schemaErr) => {
    if (schemaErr) {
      return res.status(500).json({ error: schemaErr.message || 'Schema migration failed' });
    }

    db.run(`
      UPDATE statement_reports 
      SET title = ?, description = ?, incident_type = ?, location = ?, reporting_officer_badge = ?,
          report_number = ?, involved_persons = ?, suspect_name = ?, suspect_citizen_id = ?, charges = ?, officer_badge = ?, officer_name = ?,
          notes = ?, incident_details = ?, statement_text = ?,
          statement_giver_signature = ?, receiving_officer_signature = ?, arresting_officer_signature = ?, approving_officer_signature = ?,
          mugshot_url = ?, fingerprint_urls = ?, seized_items = ?, approval_status = COALESCE(?, approval_status),
          arrest_date = ?, arrest_time = ?, birth_date = ?, age = ?, phone = ?, gender = ?, race = ?, height = ?,
          weight = ?, eye_color = ?, hair_color = ?, occupation = ?, marks = ?, station = ?,
          vehicle_involved = ?, vehicle_plate = ?, vehicle_description = ?,
          statement_role = ?, matched_arrest_id = ?, matched_arrest_report_number = ?,
          related_incident_id = ?, related_incident_report_number = ?
      WHERE id = ?
    `, [
      suspect_name || report_number || 'İfade Raporu',
      narrative || 'İfade raporu',
      statementTypeLabel,
      location || '',
      officer_badge || '',
      report_number || null,
      typeof involved_persons === 'string' ? involved_persons : JSON.stringify(involved_persons || []),
      suspect_name,
      suspect_citizen_id,
      charges,
      officer_badge,
      officer_name,
      notes,
      narrative || null,
      narrative || null,
      statement_giver_signature || null,
      receivingSignature,
      receivingSignature,
      approving_officer_signature || null,
      mugshot_url,
      JSON.stringify(fingerprint_urls || []),
      typeof seized_items === 'string' ? seized_items : JSON.stringify(seized_items || []),
      approvalStatusValue,
      arrest_date || null,
      arrest_time || null,
      birth_date || null,
      age || null,
      phone || null,
      gender || null,
      race || null,
      height || null,
      weight || null,
      eye_color || null,
      hair_color || null,
      occupation || null,
      marks || null,
      station || null,
      vehicle_involved || 'no',
      vehicle_plate || null,
      vehicle_description || null,
      statement_role || 'witness',
      linkedArrestId,
      matched_arrest_report_number || null,
      linkedIncidentId,
      related_incident_report_number || null,
      id
    ], (err) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ id: parseInt(id), ...req.body });
    });
  });
});

app.put('/api/statement-reports/:id/approve', authenticateToken, withPermissions, requireReportAction('statement', 'approve'), (req, res) => {
  const { id } = req.params;
  const { approval_status } = req.body;

  db.run(`
    UPDATE statement_reports 
    SET approval_status = ?
    WHERE id = ?
  `, [approval_status, id], (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    res.json({ id: parseInt(id), approval_status });
  });
});

app.delete('/api/statement-reports/:id', authenticateToken, withPermissions, requireReportAction('statement', 'delete'), (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM statement_reports WHERE id = ?', [id], (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: 'Statement report deleted' });
  });
});

// Use of Force Reports Routes
app.get('/api/force-reports', authenticateToken, withPermissions, requirePermission(P.VIEW_FORCE_REPORTS), (req, res) => {
  db.all('SELECT * FROM use_of_force_reports ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

app.get('/api/force-reports/:id', authenticateToken, withPermissions, requirePermission(P.VIEW_FORCE_REPORTS), (req, res) => {
  db.get(`
    SELECT uof.*,
      ir.report_number AS joined_incident_report_number,
      ir.suspect_name AS joined_incident_suspect_name,
      ir.title AS joined_incident_title,
      ar.report_number AS joined_arrest_report_number,
      ar.suspect_name AS joined_arrest_suspect_name
    FROM use_of_force_reports uof
    LEFT JOIN incident_reports ir ON uof.related_incident_id = ir.id
    LEFT JOIN arrest_reports ar ON uof.related_arrest_id = ar.id
    WHERE uof.id = ?
  `, [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Force report not found' });
    }
    if (!row.related_incident_report_number && row.joined_incident_report_number) {
      row.related_incident_report_number = row.joined_incident_report_number;
    }
    if (!row.related_incident_subject_name) {
      row.related_incident_subject_name = row.joined_incident_suspect_name || row.joined_incident_title || '';
    }
    if (!row.related_arrest_report_number && row.joined_arrest_report_number) {
      row.related_arrest_report_number = row.joined_arrest_report_number;
    }
    if (!row.related_arrest_suspect_name && row.joined_arrest_suspect_name) {
      row.related_arrest_suspect_name = row.joined_arrest_suspect_name;
    }
    res.json(row);
  });
});

const normalizeForceTypes = (value) => {
  if (!value) return '[]';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
};

app.post('/api/force-reports', authenticateToken, withPermissions, requireReportAction('force', 'create'), (req, res) => {
  const {
    report_number,
    incident_date,
    incident_time,
    location,
    station,
    officer_badge,
    officer_name,
    subject_name,
    subject_citizen_id,
    force_reason,
    force_types,
    notes,
    related_incident_id,
    related_incident_report_number,
    related_incident_subject_name,
    related_arrest_id,
    related_arrest_report_number,
    related_arrest_suspect_name,
    officer_signature,
    supervisor_signature
  } = req.body;

  const linkedIncidentId = related_incident_id ? parseInt(related_incident_id, 10) : null;
  const linkedArrestId = related_arrest_id ? parseInt(related_arrest_id, 10) : null;

  ensureForceReportColumns((schemaErr) => {
    if (schemaErr) {
      return res.status(500).json({ error: schemaErr.message || 'Schema migration failed' });
    }

    db.run(`
      INSERT INTO use_of_force_reports (
        report_number, incident_date, incident_time, location, station,
        officer_badge, officer_name, subject_name, subject_citizen_id,
        force_reason, force_types, notes,
        related_incident_id, related_incident_report_number, related_incident_subject_name,
        related_arrest_id, related_arrest_report_number, related_arrest_suspect_name,
        officer_signature, supervisor_signature, approval_status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      report_number || null,
      incident_date || null,
      incident_time || null,
      location || '',
      station || '',
      officer_badge || '',
      officer_name || '',
      subject_name || '',
      subject_citizen_id || '',
      force_reason || '',
      normalizeForceTypes(force_types),
      notes || '',
      linkedIncidentId,
      related_incident_report_number || null,
      related_incident_subject_name || null,
      linkedArrestId,
      related_arrest_report_number || null,
      related_arrest_suspect_name || null,
      officer_signature || null,
      supervisor_signature || null,
      'pending'
    ], function(insertErr) {
      if (insertErr) {
        return res.status(400).json({ error: insertErr.message });
      }
      res.json({ id: this.lastID, ...req.body });
    });
  });
});

app.put('/api/force-reports/:id', authenticateToken, withPermissions, requireReportAction('force', 'edit'), (req, res) => {
  const { id } = req.params;
  const {
    report_number,
    incident_date,
    incident_time,
    location,
    station,
    officer_badge,
    officer_name,
    subject_name,
    subject_citizen_id,
    force_reason,
    force_types,
    notes,
    related_incident_id,
    related_incident_report_number,
    related_incident_subject_name,
    related_arrest_id,
    related_arrest_report_number,
    related_arrest_suspect_name,
    officer_signature,
    supervisor_signature,
    approval_status
  } = req.body;

  const linkedIncidentId = related_incident_id ? parseInt(related_incident_id, 10) : null;
  const linkedArrestId = related_arrest_id ? parseInt(related_arrest_id, 10) : null;
  const approvalStatusValue = canApproveReport(req.user, 'force', req.permissions)
    ? (approval_status || null)
    : null;

  ensureForceReportColumns((schemaErr) => {
    if (schemaErr) {
      return res.status(500).json({ error: schemaErr.message || 'Schema migration failed' });
    }

    db.run(`
      UPDATE use_of_force_reports
      SET report_number = ?, incident_date = ?, incident_time = ?, location = ?, station = ?,
          officer_badge = ?, officer_name = ?, subject_name = ?, subject_citizen_id = ?,
          force_reason = ?, force_types = ?, notes = ?,
          related_incident_id = ?, related_incident_report_number = ?, related_incident_subject_name = ?,
          related_arrest_id = ?, related_arrest_report_number = ?, related_arrest_suspect_name = ?,
          officer_signature = ?, supervisor_signature = ?,
          approval_status = COALESCE(?, approval_status)
      WHERE id = ?
    `, [
      report_number || null,
      incident_date || null,
      incident_time || null,
      location || '',
      station || '',
      officer_badge || '',
      officer_name || '',
      subject_name || '',
      subject_citizen_id || '',
      force_reason || '',
      normalizeForceTypes(force_types),
      notes || '',
      linkedIncidentId,
      related_incident_report_number || null,
      related_incident_subject_name || null,
      linkedArrestId,
      related_arrest_report_number || null,
      related_arrest_suspect_name || null,
      officer_signature || null,
      supervisor_signature || null,
      approvalStatusValue,
      id
    ], (updateErr) => {
      if (updateErr) {
        return res.status(400).json({ error: updateErr.message });
      }
      res.json({ id: parseInt(id, 10), ...req.body });
    });
  });
});

app.put('/api/force-reports/:id/approve', authenticateToken, withPermissions, requireReportAction('force', 'approve'), (req, res) => {
  const { id } = req.params;
  const { approval_status } = req.body;

  db.run(`
    UPDATE use_of_force_reports
    SET approval_status = ?
    WHERE id = ?
  `, [approval_status, id], (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    res.json({ id: parseInt(id, 10), approval_status });
  });
});

app.delete('/api/force-reports/:id', authenticateToken, withPermissions, requireReportAction('force', 'delete'), (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM use_of_force_reports WHERE id = ?', [id], (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: 'Force report deleted' });
  });
});

const RANK_LEVELS = {
  cadet: 1,
  officer_i: 2,
  officer: 2,
  senior_officer: 3,
  corporal: 4,
  sergeant: 5,
  lieutenant: 6,
  captain: 7,
  commander: 8,
  deputy_chief: 9,
  developer: 10
};

const FTP_TRAINEE_RANKS = new Set(['officer_i']);
const FTP_FTO_MIN_LEVEL = 3;

const getPersonRankLevel = (rankId) => RANK_LEVELS[rankId] || 2;

const isFtpTraineeRank = (rankId) => {
  if (!rankId) return false;
  if (FTP_TRAINEE_RANKS.has(rankId)) return true;
  return String(rankId).toLowerCase() === 'officer_i';
};

const isFtoEligibleRank = (rankId) => getPersonRankLevel(rankId) >= FTP_FTO_MIN_LEVEL;

const canManageFtpPersonnel = (user) =>
  user?.role === 'admin' || isFtoEligibleRank(user?.rank);

const isAssignedFto = (badgeNumber, callback) => {
  db.get('SELECT badge_number FROM ftp_fto WHERE badge_number = ?', [badgeNumber], (err, row) => {
    callback(err, Boolean(row));
  });
};

const userCanWriteFtpReport = (user, callback) => {
  if (user?.role === 'admin') {
    callback(null, true);
    return;
  }
  isAssignedFto(user.badge_number, (err, assigned) => {
    if (err) return callback(err);
    callback(null, assigned);
  });
};

// FTP Program Routes
app.get('/api/ftp/trainees', authenticateToken, (req, res) => {
  db.all(`
    SELECT fts.badge_number, fts.name, fts.department, fts.fto_badge, fts.fto_name,
      p.rank, p.status, p.join_date, p.id
    FROM ftp_fts fts
    LEFT JOIN personnel p ON fts.badge_number = p.badge_number
    WHERE p.status = 'active' OR p.status IS NULL
    ORDER BY fts.name ASC
  `, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows || []);
  });
});

app.get('/api/ftp/fto', authenticateToken, (req, res) => {
  db.all(`
    SELECT f.badge_number, f.name, f.department, f.assigned_at,
      p.rank, p.status
    FROM ftp_fto f
    LEFT JOIN personnel p ON f.badge_number = p.badge_number
    ORDER BY f.name ASC
  `, [], (ftoErr, ftoRows) => {
    if (ftoErr) {
      return res.status(500).json({ error: ftoErr.message });
    }

    db.all('SELECT badge_number, name, fto_badge FROM ftp_fts ORDER BY name ASC', [], (ftsErr, ftsRows) => {
      if (ftsErr) {
        return res.status(500).json({ error: ftsErr.message });
      }

      const ftsByFto = (ftsRows || []).reduce((acc, fts) => {
        if (!acc[fts.fto_badge]) acc[fts.fto_badge] = [];
        acc[fts.fto_badge].push(fts);
        return acc;
      }, {});

      const result = (ftoRows || []).map((fto) => ({
        ...fto,
        assigned_fts: ftsByFto[fto.badge_number] || []
      }));

      res.json(result);
    });
  });
});

app.post('/api/ftp/fto', authenticateToken, (req, res) => {
  const user = req.user || {};
  if (!canManageFtpPersonnel(user)) {
    return res.status(403).json({ error: 'FTO atamak için yetkiniz yok' });
  }

  const { badge_number } = req.body;
  if (!badge_number) {
    return res.status(400).json({ error: 'Personel seçilmelidir' });
  }

  db.get("SELECT badge_number, name, department, status FROM personnel WHERE badge_number = ?", [badge_number], (personErr, person) => {
    if (personErr) return res.status(500).json({ error: personErr.message });
    if (!person || person.status !== 'active') {
      return res.status(400).json({ error: 'Aktif personel bulunamadı' });
    }

    db.get('SELECT badge_number FROM ftp_fts WHERE badge_number = ?', [badge_number], (ftsErr, asFts) => {
      if (ftsErr) return res.status(500).json({ error: ftsErr.message });
      if (asFts) {
        return res.status(400).json({ error: 'Bu personel zaten FTS olarak kayıtlı' });
      }

      db.run(
        `INSERT INTO ftp_fto (badge_number, name, department) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), department = VALUES(department)`,
        [person.badge_number, person.name, person.department],
        function(insertErr) {
          if (insertErr) return res.status(400).json({ error: insertErr.message });
          res.json({ badge_number: person.badge_number, name: person.name, department: person.department, assigned_fts: [] });
        }
      );
    });
  });
});

app.delete('/api/ftp/fto/:badge', authenticateToken, (req, res) => {
  const user = req.user || {};
  if (!canManageFtpPersonnel(user)) {
    return res.status(403).json({ error: 'FTO kaldırmak için yetkiniz yok' });
  }

  const badge = req.params.badge;
  db.get('SELECT COUNT(*) AS cnt FROM ftp_fts WHERE fto_badge = ?', [badge], (countErr, countRow) => {
    if (countErr) return res.status(500).json({ error: countErr.message });
    if (countRow?.cnt > 0) {
      return res.status(400).json({ error: 'Bu FTO\'ya atanmış FTS var. Önce FTS atamalarını kaldırın.' });
    }

    db.run('DELETE FROM ftp_fto WHERE badge_number = ?', [badge], (deleteErr) => {
      if (deleteErr) return res.status(500).json({ error: deleteErr.message });
      res.json({ message: 'FTO kaldırıldı' });
    });
  });
});

app.get('/api/ftp/fts', authenticateToken, (req, res) => {
  db.all(`
    SELECT fts.*, p.rank, p.status
    FROM ftp_fts fts
    LEFT JOIN personnel p ON fts.badge_number = p.badge_number
    ORDER BY fts.name ASC
  `, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows || []);
  });
});

app.post('/api/ftp/fts', authenticateToken, (req, res) => {
  const user = req.user || {};
  if (!canManageFtpPersonnel(user)) {
    return res.status(403).json({ error: 'FTS atamak için yetkiniz yok' });
  }

  const { badge_number, fto_badge } = req.body;
  if (!badge_number || !fto_badge) {
    return res.status(400).json({ error: 'Personel ve sorumlu FTO seçilmelidir' });
  }

  db.get('SELECT badge_number FROM ftp_fto WHERE badge_number = ?', [fto_badge], (ftoErr, ftoRow) => {
    if (ftoErr) return res.status(500).json({ error: ftoErr.message });
    if (!ftoRow) {
      return res.status(400).json({ error: 'Seçilen FTO listede bulunamadı. Önce FTO ekleyin.' });
    }

    db.get("SELECT badge_number, name, department, status FROM personnel WHERE badge_number = ?", [badge_number], (personErr, person) => {
      if (personErr) return res.status(500).json({ error: personErr.message });
      if (!person || person.status !== 'active') {
        return res.status(400).json({ error: 'Aktif personel bulunamadı' });
      }

      if (badge_number === fto_badge) {
        return res.status(400).json({ error: 'Aynı kişi hem FTO hem FTS olamaz' });
      }

      db.get('SELECT badge_number FROM ftp_fto WHERE badge_number = ?', [badge_number], (asFtoErr, asFto) => {
        if (asFtoErr) return res.status(500).json({ error: asFtoErr.message });
        if (asFto) {
          return res.status(400).json({ error: 'Bu personel zaten FTO olarak kayıtlı' });
        }

        db.get('SELECT name FROM personnel WHERE badge_number = ?', [fto_badge], (ftoNameErr, ftoPerson) => {
          if (ftoNameErr) return res.status(500).json({ error: ftoNameErr.message });

          db.run(
            `INSERT INTO ftp_fts (badge_number, name, fto_badge, fto_name, department)
             VALUES (?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE fto_badge = VALUES(fto_badge), fto_name = VALUES(fto_name),
               name = VALUES(name), department = VALUES(department)`,
            [person.badge_number, person.name, fto_badge, ftoPerson?.name || '', person.department],
            function(insertErr) {
              if (insertErr) return res.status(400).json({ error: insertErr.message });

              db.run("UPDATE personnel SET rank = 'officer_i' WHERE badge_number = ? AND rank NOT IN ('officer_i')", [badge_number], () => {
                res.json({
                  badge_number: person.badge_number,
                  name: person.name,
                  fto_badge,
                  fto_name: ftoPerson?.name || ''
                });
              });
            }
          );
        });
      });
    });
  });
});

app.delete('/api/ftp/fts/:badge', authenticateToken, (req, res) => {
  const user = req.user || {};
  if (!canManageFtpPersonnel(user)) {
    return res.status(403).json({ error: 'FTS kaldırmak için yetkiniz yok' });
  }

  db.run('DELETE FROM ftp_fts WHERE badge_number = ?', [req.params.badge], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'FTS kaldırıldı' });
  });
});

app.get('/api/ftp/personnel-picker', authenticateToken, (req, res) => {
  const { type } = req.query;

  db.all("SELECT badge_number, name, department, rank, status FROM personnel WHERE status = 'active' ORDER BY name ASC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });

    db.all('SELECT badge_number FROM ftp_fto', [], (ftoErr, ftoRows) => {
      if (ftoErr) return res.status(500).json({ error: ftoErr.message });
      db.all('SELECT badge_number FROM ftp_fts', [], (ftsErr, ftsRows) => {
        if (ftsErr) return res.status(500).json({ error: ftsErr.message });

        const ftoSet = new Set((ftoRows || []).map((r) => r.badge_number));
        const ftsSet = new Set((ftsRows || []).map((r) => r.badge_number));

        let available = rows || [];

        if (type === 'fto') {
          available = available.filter((p) => !ftoSet.has(p.badge_number) && !ftsSet.has(p.badge_number));
        } else if (type === 'fts') {
          available = available.filter((p) => !ftsSet.has(p.badge_number) && !ftoSet.has(p.badge_number));
        }

        res.json(available);
      });
    });
  });
});

app.get('/api/ftp/me', authenticateToken, (req, res) => {
  const user = req.user || {};

  isAssignedFto(user.badge_number, (ftoErr, isFtoAssigned) => {
    if (ftoErr) return res.status(500).json({ error: ftoErr.message });

    db.get('SELECT * FROM ftp_fts WHERE badge_number = ?', [user.badge_number], (ftsErr, ftsRow) => {
      if (ftsErr) return res.status(500).json({ error: ftsErr.message });

      res.json({
        is_fto: isFtoAssigned || isFtoEligibleRank(user.rank),
        is_fto_assigned: isFtoAssigned,
        is_fts: Boolean(ftsRow),
        fts_assignment: ftsRow || null,
        is_trainee: Boolean(ftsRow) || isFtpTraineeRank(user.rank),
        rank: user.rank,
        rank_level: getPersonRankLevel(user.rank)
      });
    });
  });
});

app.get('/api/ftp-reports', authenticateToken, (req, res) => {
  const user = req.user || {};
  const { trainee_badge, fto_badge, fts_badge, overall_rating, approval_status, date_from, date_to } = req.query;

  const filters = [];
  const params = [];

  if (trainee_badge || fts_badge) {
    filters.push('fr.trainee_badge = ?');
    params.push(trainee_badge || fts_badge);
  }
  if (fto_badge) {
    filters.push('fr.fto_badge = ?');
    params.push(fto_badge);
  }
  if (overall_rating) {
    filters.push('fr.overall_rating = ?');
    params.push(overall_rating);
  }
  if (approval_status) {
    filters.push('fr.approval_status = ?');
    params.push(approval_status);
  }
  if (date_from) {
    filters.push('fr.report_date >= ?');
    params.push(date_from);
  }
  if (date_to) {
    filters.push('fr.report_date <= ?');
    params.push(date_to);
  }

  userCanWriteFtpReport(user, (accessErr, canWrite) => {
    if (accessErr) return res.status(500).json({ error: accessErr.message });

    const canViewAll = canWrite && (isFtoEligibleRank(user.rank) || user.role === 'admin');

    if (!canViewAll) {
      filters.push('(fr.trainee_badge = ? OR fr.fto_badge = ?)');
      params.push(user.badge_number, user.badge_number);
    }

    const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

    db.all(`
      SELECT fr.*, p.rank AS trainee_rank, fts.fto_badge AS assigned_fto_badge, fts.fto_name AS assigned_fto_name
      FROM ftp_reports fr
      LEFT JOIN personnel p ON fr.trainee_badge = p.badge_number
      LEFT JOIN ftp_fts fts ON fr.trainee_badge = fts.badge_number
      ${whereClause}
      ORDER BY fr.created_at DESC
    `, params, (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(rows || []);
    });
  });
});

app.get('/api/ftp-reports/:id', authenticateToken, (req, res) => {
  db.get('SELECT * FROM ftp_reports WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'FTP report not found' });
    }

    const user = req.user || {};
    const canViewAll = isFtoEligibleRank(user.rank) || user.role === 'admin';
    const isParticipant = row.trainee_badge === user.badge_number || row.fto_badge === user.badge_number;

    if (!canViewAll && !isParticipant) {
      return res.status(403).json({ error: 'Bu raporu görüntüleme yetkiniz yok' });
    }

    res.json(row);
  });
});

app.post('/api/ftp-reports', authenticateToken, (req, res) => {
  const user = req.user || {};

  userCanWriteFtpReport(user, (accessErr, canWrite) => {
    if (accessErr) return res.status(500).json({ error: accessErr.message });
    if (!canWrite) {
      return res.status(403).json({ error: 'FTP raporu yazmak için FTO listesinde kayıtlı olmanız gerekir' });
    }

    const {
      report_number,
      trainee_badge,
      trainee_name,
      report_date,
      shift_phase,
      patrol_district,
      performance_summary,
      strengths,
      areas_for_improvement,
      narrative,
      overall_rating
    } = req.body;

    if (!trainee_badge) {
      return res.status(400).json({ error: 'FTS (stajyer) seçilmelidir' });
    }

    db.get('SELECT * FROM ftp_fts WHERE badge_number = ?', [trainee_badge], (ftsErr, ftsRow) => {
      if (ftsErr) return res.status(500).json({ error: ftsErr.message });
      if (!ftsRow) {
        return res.status(400).json({ error: 'Seçilen personel FTP FTS listesinde değil' });
      }

      if (user.role !== 'admin' && ftsRow.fto_badge !== user.badge_number) {
        return res.status(403).json({ error: 'Bu FTS size atanmamış. Yalnızca kendi FTS\'leriniz için rapor yazabilirsiniz.' });
      }

      const ftoBadge = user.badge_number;
      const ftoName = user.name || req.body.fto_name || '';

      db.run(`
        INSERT INTO ftp_reports (
          report_number, trainee_badge, trainee_name, fto_badge, fto_name,
          report_date, shift_phase, patrol_district, performance_summary,
          strengths, areas_for_improvement, narrative, overall_rating, approval_status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
      `, [
        report_number || `FTP-${Date.now()}`,
        trainee_badge,
        trainee_name || ftsRow.name,
        ftoBadge,
        ftoName,
        report_date || null,
        shift_phase || null,
        patrol_district || null,
        performance_summary || null,
        strengths || null,
        areas_for_improvement || null,
        narrative || null,
        overall_rating || 'satisfactory'
      ], function(insertErr) {
        if (insertErr) {
          return res.status(400).json({ error: insertErr.message });
        }
        res.json({ id: this.lastID, ...req.body, fto_badge: ftoBadge, fto_name: ftoName });
      });
    });
  });
});

app.put('/api/ftp-reports/:id', authenticateToken, (req, res) => {
  const user = req.user || {};
  const { id } = req.params;

  const {
    report_number,
    trainee_badge,
    trainee_name,
    report_date,
    shift_phase,
    patrol_district,
    performance_summary,
    strengths,
    areas_for_improvement,
    narrative,
    overall_rating,
    approval_status
  } = req.body;

  db.get('SELECT * FROM ftp_reports WHERE id = ?', [id], (fetchErr, existing) => {
    if (fetchErr) {
      return res.status(500).json({ error: fetchErr.message });
    }
    if (!existing) {
      return res.status(404).json({ error: 'FTP report not found' });
    }

    if (existing.approval_status === 'approved' && user.role !== 'admin') {
      return res.status(400).json({ error: 'Onaylanmış FTP raporu düzenlenemez' });
    }

    userCanWriteFtpReport(user, (writeErr, canWrite) => {
      if (writeErr) return res.status(500).json({ error: writeErr.message });
      if (!canWrite && user.role !== 'admin') {
        return res.status(403).json({ error: 'FTP raporu düzenleme yetkiniz yok' });
      }
      if (existing.fto_badge !== user.badge_number && user.role !== 'admin') {
        return res.status(403).json({ error: 'Yalnızca kendi yazdığınız FTP raporlarını düzenleyebilirsiniz' });
      }

    db.run(`
      UPDATE ftp_reports SET
        report_number = ?, trainee_badge = ?, trainee_name = ?,
        report_date = ?, shift_phase = ?, patrol_district = ?,
        performance_summary = ?, strengths = ?, areas_for_improvement = ?,
        narrative = ?, overall_rating = ?, approval_status = COALESCE(?, approval_status)
      WHERE id = ?
    `, [
      report_number || existing.report_number,
      trainee_badge || existing.trainee_badge,
      trainee_name || existing.trainee_name,
      report_date || existing.report_date,
      shift_phase || existing.shift_phase,
      patrol_district || existing.patrol_district,
      performance_summary || existing.performance_summary,
      strengths || existing.strengths,
      areas_for_improvement || existing.areas_for_improvement,
      narrative || existing.narrative,
      overall_rating || existing.overall_rating,
      approval_status || null,
      id
    ], (updateErr) => {
      if (updateErr) {
        return res.status(400).json({ error: updateErr.message });
      }
      res.json({ id: parseInt(id, 10), ...req.body });
    });
    });
  });
});

app.put('/api/ftp-reports/:id/approve', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { approval_status } = req.body;

  if (!approval_status || !['approved', 'rejected', 'pending'].includes(approval_status)) {
    return res.status(400).json({ error: 'Geçersiz onay durumu' });
  }

  db.run(
    'UPDATE ftp_reports SET approval_status = ? WHERE id = ?',
    [approval_status, id],
    (err) => {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.json({ id: parseInt(id, 10), approval_status });
    }
  );
});

app.delete('/api/ftp-reports/:id', authenticateToken, (req, res) => {
  const user = req.user || {};
  if (!isFtoEligibleRank(user.rank) && user.role !== 'admin') {
    return res.status(403).json({ error: 'FTP raporu silmek için FTO yetkisi gerekir' });
  }

  db.run('DELETE FROM ftp_reports WHERE id = ?', [req.params.id], (err) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: 'FTP report deleted' });
  });
});

// Dashboard Stats
app.get('/api/stats', authenticateToken, (req, res) => {
  db.get('SELECT COUNT(*) as count FROM personnel', [], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    const personnelCount = row.count;
    
    db.get('SELECT COUNT(*) as count FROM arrest_reports', [], (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      const arrestCount = row.count;
      
      db.get('SELECT COUNT(*) as count FROM incident_reports', [], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        const incidentCount = row.count;
        
        db.get("SELECT COUNT(*) as count FROM personnel WHERE status = 'active'", [], (err, row) => {
          if (err) return res.status(500).json({ error: err.message });
          const activePersonnel = row.count;

          db.get('SELECT COUNT(*) as count FROM traffic_reports', [], (trafficErr, trafficRow) => {
            if (trafficErr) return res.status(500).json({ error: trafficErr.message });
            const trafficCount = trafficRow.count;

            res.json({
              personnelCount,
              arrestCount,
              incidentCount,
              trafficCount,
              activePersonnel
            });
          });
        });
      });
    });
  });
});

app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  res.sendFile(path.join(__dirname, '..', 'client', 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Cloudflare SSL enabled - no server-side SSL certificate needed');
});
