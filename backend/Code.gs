/**
 * ============================================================================
 * BiruMotion Studio — Backend Google Drive + Google Sheets ($0 Serverless)
 * ============================================================================
 * Penyimpanan Terpusat di Folder Google Drive Eksisting (DRIVE_FOLDER_ID)
 * & Mirror Audit Otomatis di Google Sheets (SPREADSHEET_ID):
 *   Google Drive:
 *     1. `birumotion_users.json`          — Registry akun Google + hak akses
 *     2. `birumotion_projects_index.json` — Indeks cepat daftar proyek
 *     3. `proj_<id>.birumotion.json`      — File proyek lengkap (kompatibel mundur dengan `.satset.json`)
 *   Google Sheets:
 *     1. Sheet `Users`    — Daftar akun Google (Admin / Approved / Pending / Blocked + Plan)
 *     2. Sheet `Projects` — Daftar metadata proyek + link file Google Drive
 *
 * PENGATURAN SCRIPT PROPERTIES (Project Settings → Script Properties):
 *   - DRIVE_FOLDER_ID        : (WAJIB) ID Folder Google Drive eksisting Anda
 *   - SPREADSHEET_ID         : (OPSIONAL) ID Google Spreadsheet (atau otomatis pakai active spreadsheet)
 *   - GOOGLE_CLIENT_ID       : (WAJIB untuk produksi) OAuth 2.0 Client ID Web (*.apps.googleusercontent.com)
 *   - ADMIN_EMAIL            : (WAJIB) Email Gmail utama Anda sebagai Super Admin pertama
 *   - GEMINI_API_KEY         : (OPSIONAL) API Key Google Gemini untuk proxy TTS & koreografi JSON backend
 *   - REQUIRE_ADMIN_APPROVAL : (OPSIONAL) Isi "true" jika akun baru harus menunggu persetujuan Admin (default: auto-approve Trial)
 *   - WEBHOOK_SECRET         : (OPSIONAL) Rahasia verifikasi webhook pembayaran Mayar/Lynk/Xendit/Midtrans
 *
 * ATURAN KEAMANAN:
 *   - Dilarang membuat folder Google Drive otomatis (`DriveApp.createFolder`).
 *   - Seluruh kredensial/API Key disimpan aman di Script Properties (zero hardcoded secrets).
 * ============================================================================
 */

var TIMEZONE = 'Asia/Makassar';
var USERS_FILENAME = 'birumotion_users.json';
var INDEX_FILENAME = 'birumotion_projects_index.json';
var SESSIONS_FILENAME = 'birumotion_sessions.json';
var SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 hari cache sesi login aman

function doGet(e) {
  return handleApiRequest(e);
}

function doPost(e) {
  return handleApiRequest(e);
}

function getSpreadsheetTimestamp(d) {
  return Utilities.formatDate(d || new Date(), TIMEZONE, 'dd/MM/yyyy HH:mm:ss');
}

function getAppDate(d) {
  return Utilities.formatDate(d || new Date(), TIMEZONE, 'dd/MM/yyyy');
}

/**
 * Mengambil folder Google Drive eksisting dari Script Properties.
 * ATURAN MUTLAK: Tidak pernah membuat folder baru secara otomatis.
 */
function getTargetDriveFolder() {
  var folderId = PropertiesService.getScriptProperties().getProperty('DRIVE_FOLDER_ID');
  if (!folderId || String(folderId).trim() === '') {
    throw new Error(
      'DRIVE_FOLDER_ID belum dikonfigurasi di Script Properties Google Apps Script. Silakan tambahkan DRIVE_FOLDER_ID di Project Settings -> Script Properties.'
    );
  }
  return DriveApp.getFolderById(String(folderId).trim());
}

/**
 * Mengambil Google Spreadsheet target (dari SPREADSHEET_ID atau Active Spreadsheet jika bound).
 */
function getTargetSpreadsheet() {
  var sheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (sheetId && String(sheetId).trim() !== '') {
    return SpreadsheetApp.openById(String(sheetId).trim());
  }
  try {
    return SpreadsheetApp.getActiveSpreadsheet();
  } catch (err) {
    return null;
  }
}

/**
 * Sanitasi teks untuk mencegah Formula Injection di Google Sheets.
 */
function sanitizeSheetCell(val) {
  if (val === null || val === undefined) return '';
  var str = String(val);
  if (/^[=+\-@]/.test(str)) {
    return "'" + str;
  }
  return str;
}

/**
 * Membaca daftar Users dengan sinkronisasi 2-arah:
 * Jika tab `Users` di Google Sheets ada & berisi data, perubahan manual Admin di Sheet
 * (mis. mengubah kolom Status, Role, atau Plan) langsung terbaca!
 * Jika Sheet kosong/belum terhubung, fallback ke file `birumotion_users.json` di Google Drive.
 */
function normalizeRole(val) {
  return String(val || '').trim().toLowerCase() === 'admin' ? 'Admin' : 'User';
}

function normalizeStatus(val) {
  var s = String(val || '').trim().toLowerCase();
  if (s === 'approved' || s === 'disetujui' || s === 'aktif' || s === 'active') return 'Approved';
  if (s === 'blocked' || s === 'diblokir' || s === 'ditolak' || s === 'nonaktif') return 'Blocked';
  return 'Pending';
}

function normalizePlan(val, role) {
  var s = String(val || '').trim().toLowerCase();
  if (s === 'agency' || s === 'reseller') return 'Agency';
  if (s === 'creator' || s === 'pro' || s === 'umkm') return 'Creator';
  if (!s && role === 'Admin') return 'Agency';
  return 'Trial';
}

function loadUsers(folder) {
  var ss = getTargetSpreadsheet();
  if (ss) {
    var sheet = ss.getSheetByName('Users');
    if (sheet && sheet.getLastRow() >= 2) {
      var values = sheet.getDataRange().getDisplayValues();
      var parsed = [];
      for (var i = 1; i < values.length; i++) {
        var row = values[i];
        var email = String(row[1] || '').trim().toLowerCase();
        if (!email || email.indexOf('@') === -1) continue;
        var role = normalizeRole(row[3]);
        parsed.push({
          id: String(row[0] || '').trim() || 'usr_' + Utilities.getUuid().slice(0, 8),
          email: email,
          name: String(row[2] || email.split('@')[0]).trim(),
          role: role,
          status: normalizeStatus(row[4]),
          picture: String(row[5] || '').trim(),
          createdAt: String(row[6] || getSpreadsheetTimestamp()).trim(),
          lastLoginAt: String(row[7] || '-').trim(),
          plan: normalizePlan(row[8], role),
        });
      }
      if (parsed.length > 0) {
        return parsed;
      }
    }
  }
  return readJsonFile(folder, USERS_FILENAME, []);
}

/**
 * Menyelaraskan array Users ke tab `Users` di Google Sheets secara batch (single setValues).
 */
function syncUsersToSheet(users) {
  var ss = getTargetSpreadsheet();
  if (!ss) return;
  var headers = ['ID', 'Email', 'Nama', 'Role', 'Status', 'FotoUrl', 'CreatedAt', 'LastLoginAt', 'Plan'];
  var sheet = ss.getSheetByName('Users');
  if (!sheet) {
    sheet = ss.insertSheet('Users');
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#E0F2FE');
    sheet.setFrozenRows(1);
  }

  var rows = [headers];
  (users || []).forEach(function (u) {
    var role = u.role || 'User';
    rows.push([
      sanitizeSheetCell(u.id || ''),
      sanitizeSheetCell(u.email || ''),
      sanitizeSheetCell(u.name || ''),
      sanitizeSheetCell(role),
      sanitizeSheetCell(u.status || 'Pending'),
      sanitizeSheetCell(u.picture || ''),
      sanitizeSheetCell(u.createdAt || ''),
      sanitizeSheetCell(u.lastLoginAt || ''),
      sanitizeSheetCell(normalizePlan(u.plan, role)),
    ]);
  });

  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, headers.length).setValues(rows);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#E0F2FE');
}

/**
 * Menyelaraskan indeks proyek ke tab `Projects` di Google Sheets secara batch (single setValues).
 */
function syncProjectsIndexToSheet(index) {
  var ss = getTargetSpreadsheet();
  if (!ss) return;
  var headers = ['ID', 'OwnerEmail', 'Title', 'StyleId', 'SceneCount', 'DriveFileId', 'UpdatedAt'];
  var sheet = ss.getSheetByName('Projects');
  if (!sheet) {
    sheet = ss.insertSheet('Projects');
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#E0F2FE');
    sheet.setFrozenRows(1);
  }

  var rows = [headers];
  (index || []).forEach(function (p) {
    rows.push([
      sanitizeSheetCell(p.id || ''),
      sanitizeSheetCell(p.ownerEmail || ''),
      sanitizeSheetCell(p.title || ''),
      sanitizeSheetCell(p.styleId || ''),
      Number(p.sceneCount || 0),
      sanitizeSheetCell(p.driveFileId || ''),
      sanitizeSheetCell(p.updatedAt || ''),
    ]);
  });

  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, headers.length).setValues(rows);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#E0F2FE');
}

/**
 * Mendukung satu atau banyak Admin Email di Script Property `ADMIN_EMAIL`,
 * dipisahkan dengan koma (contoh: `admin1@gmail.com, admin2@gmail.com`).
 */
function getAdminEmails() {
  var raw = String(PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL') || '');
  return raw
    .split(/[,;\n]+/)
    .map(function (e) {
      return e.trim().toLowerCase();
    })
    .filter(function (e) {
      return e.length > 0 && e.indexOf('@') !== -1;
    });
}

function isSuperAdminEmail(email) {
  var clean = String(email || '').trim().toLowerCase();
  return getAdminEmails().indexOf(clean) !== -1;
}

/**
 * Inisialisasi otomatis Google Drive JSON + Tab Google Sheets (`Users` & `Projects`) + Admin pertama.
 */
function setupDatabase() {
  var folder = getTargetDriveFolder();
  var adminEmails = getAdminEmails();

  var users = loadUsers(folder);
  var changed = false;

  adminEmails.forEach(function (adminEmail) {
    var existingIdx = -1;
    for (var i = 0; i < users.length; i++) {
      if (String(users[i].email || '').toLowerCase() === adminEmail) {
        existingIdx = i;
        break;
      }
    }
    if (existingIdx === -1) {
      users.push({
        id: 'usr_' + Utilities.getUuid().slice(0, 8),
        email: adminEmail,
        name: 'Admin Utama',
        picture: '',
        role: 'Admin',
        status: 'Approved',
        plan: 'Agency',
        createdAt: getSpreadsheetTimestamp(),
        lastLoginAt: '-',
      });
      changed = true;
    } else if (
      users[existingIdx].role !== 'Admin' ||
      users[existingIdx].status !== 'Approved' ||
      users[existingIdx].plan !== 'Agency'
    ) {
      users[existingIdx].role = 'Admin';
      users[existingIdx].status = 'Approved';
      users[existingIdx].plan = 'Agency';
      changed = true;
    }
  });

  if (changed || !findFileInFolder(folder, USERS_FILENAME)) {
    writeJsonFile(folder, USERS_FILENAME, users);
  }

  var index = readJsonFile(folder, INDEX_FILENAME, []);
  if (!findFileInFolder(folder, INDEX_FILENAME)) {
    writeJsonFile(folder, INDEX_FILENAME, index);
  }

  // Sinkronkan juga struktur tabel ke Google Sheets
  syncUsersToSheet(users);
  syncProjectsIndexToSheet(index);

  var ss = getTargetSpreadsheet();
  return {
    ok: true,
    message: 'Inisialisasi Google Drive & Google Sheets BiruMotion berhasil!',
    folderName: folder.getName(),
    spreadsheetName: ss ? ss.getName() : '(tidak terhubung)',
    totalUsers: users.length,
    totalProjects: index.length,
    server_time: getSpreadsheetTimestamp(),
  };
}

function handleApiRequest(e) {
  var output = {};
  try {
    var payload = {};
    if (e && e.postData && e.postData.contents) {
      try {
        payload = JSON.parse(e.postData.contents);
      } catch (err) {
        payload = e.parameter || {};
      }
    } else if (e && e.parameter) {
      payload = e.parameter;
      if (typeof payload.args === 'string') {
        try {
          payload.args = JSON.parse(payload.args);
        } catch (err2) {}
      }
    }

    var action = payload.action;
    var args = payload.args || [];
    if (!Array.isArray(args)) args = [args];

    // Direct webhook payload detection (Mayar.id / Lynk.id / Xendit / Midtrans)
    if (
      !action &&
      (payload.event || payload.data || payload.customer_email || payload.buyer_email || payload.external_id)
    ) {
      var secretFromReq =
        (e && e.parameter && e.parameter.secret) ||
        payload.secret ||
        payload.webhook_token ||
        '';
      return jsonOut(paymentWebhook(payload, secretFromReq));
    }

    if (!action || action === 'ping') {
      var folder = getTargetDriveFolder();
      var ss = getTargetSpreadsheet();
      return jsonOut({
        ok: true,
        message: 'BiruMotion Google Drive & Sheets Backend Aktif!',
        folderName: folder.getName(),
        spreadsheetName: ss ? ss.getName() : null,
        server_time: getSpreadsheetTimestamp(),
      });
    }

    var handlers = {
      setupDatabase: setupDatabase,
      verifyGoogleLogin: verifyGoogleLogin,
      checkMyStatus: checkMyStatus,
      checkSession: checkSession,
      logoutSession: logoutSession,
      listUsers: listUsers,
      preApproveUser: preApproveUser,
      updateUserAccess: updateUserAccess,
      deleteUser: deleteUser,
      listProjects: listProjects,
      getProjectDetail: getProjectDetail,
      saveProject: saveProject,
      deleteProject: deleteProject,
      generateGeminiTts: generateGeminiTts,
      generateGeminiJson: generateGeminiJson,
      paymentWebhook: paymentWebhook,
    };

    if (handlers[action] && typeof handlers[action] === 'function') {
      output = handlers[action].apply(null, args);
    } else {
      output = { ok: false, message: 'Action API tidak dikenal: ' + action };
    }
  } catch (err) {
    output = { ok: false, message: 'Kesalahan Server: ' + err.message };
  }

  return jsonOut(output);
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

// ============================================================================
// GOOGLE DRIVE JSON FILE HELPERS
// ============================================================================

function findFileInFolder(folder, fileName) {
  var files = folder.getFilesByName(fileName);
  if (files.hasNext()) return files.next();
  return null;
}

function readJsonFile(folder, fileName, fallbackValue) {
  var file = findFileInFolder(folder, fileName);
  if (!file) return fallbackValue;
  try {
    var content = file.getBlob().getDataAsString('UTF-8');
    if (!content || !content.trim()) return fallbackValue;
    return JSON.parse(content);
  } catch (err) {
    return fallbackValue;
  }
}

function writeJsonFile(folder, fileName, dataObj) {
  var content = JSON.stringify(dataObj, null, 2);
  var existing = findFileInFolder(folder, fileName);
  if (existing) {
    existing.setContent(content);
    return existing.getId();
  }
  var created = folder.createFile(fileName, content, MimeType.PLAIN_TEXT);
  return created.getId();
}

function withScriptLock(fn) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(12000);
    return fn();
  } catch (err) {
    return { ok: false, message: 'Server Drive sedang sibuk, silakan coba beberapa saat lagi.' };
  } finally {
    lock.releaseLock();
  }
}

// ============================================================================
// VERIFIKASI GOOGLE ID TOKEN (SIGN IN WITH GOOGLE / GIS)
// ============================================================================

function verifyIdTokenWithGoogle(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    throw new Error('Token login Google tidak ditemukan.');
  }

  var url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken);
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) {
    throw new Error('Token Google tidak valid atau sudah kedaluwarsa. Silakan login ulang.');
  }

  var claims = JSON.parse(res.getContentText());
  var expectedClientId = String(
    PropertiesService.getScriptProperties().getProperty('GOOGLE_CLIENT_ID') || ''
  ).trim();

  if (expectedClientId && claims.aud !== expectedClientId) {
    throw new Error('Audience token Google tidak cocok dengan GOOGLE_CLIENT_ID aplikasi.');
  }
  if (claims.email_verified !== 'true' && claims.email_verified !== true) {
    throw new Error('Email Google belum terverifikasi.');
  }

  return {
    email: String(claims.email || '').trim().toLowerCase(),
    name: String(claims.name || claims.email || 'Pengguna Google').trim(),
    picture: String(claims.picture || '').trim(),
    sub: String(claims.sub || '').trim(),
  };
}

/**
 * Menerbitkan token sesi server (berlaku 7 hari) agar browser tidak perlu menyimpan JWT Google mentah
 * dan pengguna tetap login lintas refresh halaman!
 */
function issueServerSession(folder, email) {
  var sessions = readJsonFile(folder, SESSIONS_FILENAME, []);
  var nowMs = Date.now();
  var cleanEmail = String(email || '').trim().toLowerCase();

  // Bersihkan sesi kedaluwarsa & batasi maks 2000 sesi aktif
  var active = sessions.filter(function (s) {
    return s && s.token && Number(s.expiresAt || 0) > nowMs;
  });

  var token = 'bm_sess_' + Utilities.getUuid().replace(/-/g, '') + '_' + Utilities.getUuid().slice(0, 8);
  var expiresAt = nowMs + SESSION_TTL_MS;
  active.unshift({
    token: token,
    email: cleanEmail,
    createdAt: getSpreadsheetTimestamp(),
    expiresAt: expiresAt,
  });

  if (active.length > 2000) active = active.slice(0, 2000);
  writeJsonFile(folder, SESSIONS_FILENAME, active);
  return { token: token, expiresAt: expiresAt };
}

/**
 * Menerima token sesi server (`bm_sess_...`) ATAU Google ID Token JWT.
 */
function resolveAuthenticatedUser(folder, token) {
  var raw = String(token || '').trim();
  if (!raw) {
    throw new Error('Sesi login tidak ditemukan. Silakan login ulang.');
  }

  if (raw.indexOf('bm_sess_') === 0) {
    var sessions = readJsonFile(folder, SESSIONS_FILENAME, []);
    var nowMs = Date.now();
    var matched = null;
    for (var i = 0; i < sessions.length; i++) {
      if (sessions[i] && sessions[i].token === raw) {
        matched = sessions[i];
        break;
      }
    }
    if (!matched || Number(matched.expiresAt || 0) <= nowMs) {
      throw new Error('Sesi login sudah berakhir. Silakan masuk ulang dengan akun Google.');
    }
    return {
      email: String(matched.email || '').trim().toLowerCase(),
      name: '',
      picture: '',
      sub: '',
    };
  }

  return verifyIdTokenWithGoogle(raw);
}

function ensureAdminSession(token) {
  var folder = getTargetDriveFolder();
  var tokenUser = resolveAuthenticatedUser(folder, token);
  var users = loadUsers(folder);
  var found = users.filter(function (u) {
    return String(u.email || '').toLowerCase() === tokenUser.email;
  })[0];

  if (!found || found.role !== 'Admin' || found.status !== 'Approved') {
    throw new Error('Akses ditolak. Hanya akun Admin yang dapat mengelola daftar pengguna.');
  }
  return { tokenUser: tokenUser, folder: folder, users: users, adminRecord: found };
}

function ensureApprovedSession(token) {
  var folder = getTargetDriveFolder();
  var tokenUser = resolveAuthenticatedUser(folder, token);
  var users = loadUsers(folder);
  var found = users.filter(function (u) {
    return String(u.email || '').toLowerCase() === tokenUser.email;
  })[0];

  if (!found || found.status !== 'Approved') {
    throw new Error('Akun Anda belum disetujui oleh Admin.');
  }
  return { tokenUser: tokenUser, folder: folder, userRecord: found };
}

// ============================================================================
// AUTH & ADMIN ALLOWLIST HANDLERS
// ============================================================================

function verifyGoogleLogin(idToken) {
  return withScriptLock(function () {
    var tokenUser = verifyIdTokenWithGoogle(idToken);
    var folder = getTargetDriveFolder();
    var users = loadUsers(folder);
    var adminEmails = getAdminEmails();
    var isSuperAdmin = isSuperAdminEmail(tokenUser.email);
    var now = getSpreadsheetTimestamp();

    var idx = -1;
    for (var i = 0; i < users.length; i++) {
      if (String(users[i].email || '').toLowerCase() === tokenUser.email) {
        idx = i;
        break;
      }
    }

    var record;
    var requireApproval =
      String(PropertiesService.getScriptProperties().getProperty('REQUIRE_ADMIN_APPROVAL') || '')
        .trim()
        .toLowerCase() === 'true';
    if (idx === -1) {
      var isFirstAdmin = isSuperAdmin || (adminEmails.length === 0 && users.length === 0);
      record = {
        id: 'usr_' + Utilities.getUuid().slice(0, 8),
        email: tokenUser.email,
        name: tokenUser.name,
        picture: tokenUser.picture,
        role: isFirstAdmin ? 'Admin' : 'User',
        status: isFirstAdmin || !requireApproval ? 'Approved' : 'Pending',
        plan: isFirstAdmin ? 'Agency' : 'Trial',
        createdAt: now,
        lastLoginAt: now,
      };
      users.push(record);
    } else {
      record = users[idx];
      record.name = tokenUser.name || record.name;
      record.picture = tokenUser.picture || record.picture;
      record.lastLoginAt = now;
      record.plan = normalizePlan(record.plan, record.role);
      if (isSuperAdmin) {
        record.role = 'Admin';
        record.status = 'Approved';
        record.plan = 'Agency';
      }
      users[idx] = record;
    }

    writeJsonFile(folder, USERS_FILENAME, users);
    syncUsersToSheet(users);

    var issued = issueServerSession(folder, record.email);

    var pendingCount = users.filter(function (u) {
      return u.status === 'Pending';
    }).length;

    return {
      ok: true,
      user: record,
      sessionToken: issued.token,
      expiresAt: issued.expiresAt,
      pendingCount: record.role === 'Admin' ? pendingCount : 0,
      message:
        record.status === 'Approved'
          ? 'Login berhasil! Selamat datang, ' + record.name
          : record.status === 'Pending'
          ? 'Akun Anda terdaftar dan menunggu persetujuan Admin.'
          : 'Akses akun Anda sedang dinonaktifkan oleh Admin.',
    };
  });
}

function checkSession(token) {
  var folder = getTargetDriveFolder();
  var tokenUser = resolveAuthenticatedUser(folder, token);
  var users = loadUsers(folder);
  var record = users.filter(function (u) {
    return String(u.email || '').toLowerCase() === tokenUser.email;
  })[0];

  if (!record) {
    return { ok: false, message: 'Akun tidak ditemukan. Silakan login ulang.' };
  }

  record.plan = normalizePlan(record.plan, record.role);
  if (isSuperAdminEmail(record.email)) {
    record.role = 'Admin';
    record.status = 'Approved';
    record.plan = 'Agency';
  }

  var pendingCount = users.filter(function (u) {
    return u.status === 'Pending';
  }).length;

  return {
    ok: true,
    user: record,
    pendingCount: record.role === 'Admin' ? pendingCount : 0,
  };
}

function logoutSession(token) {
  return withScriptLock(function () {
    var raw = String(token || '').trim();
    if (!raw || raw.indexOf('bm_sess_') !== 0) return { ok: true };
    var folder = getTargetDriveFolder();
    var sessions = readJsonFile(folder, SESSIONS_FILENAME, []);
    var next = sessions.filter(function (s) {
      return s && s.token !== raw;
    });
    writeJsonFile(folder, SESSIONS_FILENAME, next);
    return { ok: true, message: 'Sesi keluar berhasil.' };
  });
}

function checkMyStatus(token) {
  if (String(token || '').indexOf('bm_sess_') === 0) {
    return checkSession(token);
  }
  return verifyGoogleLogin(token);
}

function listUsers(idToken) {
  var ctx = ensureAdminSession(idToken);
  return {
    ok: true,
    users: ctx.users,
  };
}

function preApproveUser(idToken, email, name, role, plan) {
  return withScriptLock(function () {
    var ctx = ensureAdminSession(idToken);
    var cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || cleanEmail.indexOf('@') === -1) {
      return { ok: false, message: 'Alamat email Google tidak valid.' };
    }
    var cleanRole = role === 'Admin' ? 'Admin' : 'User';
    var cleanPlan = normalizePlan(plan, cleanRole);
    var cleanName = String(name || cleanEmail.split('@')[0]).trim();
    var now = getSpreadsheetTimestamp();

    var idx = -1;
    for (var i = 0; i < ctx.users.length; i++) {
      if (String(ctx.users[i].email || '').toLowerCase() === cleanEmail) {
        idx = i;
        break;
      }
    }

    if (idx === -1) {
      ctx.users.push({
        id: 'usr_' + Utilities.getUuid().slice(0, 8),
        email: cleanEmail,
        name: cleanName,
        picture: '',
        role: cleanRole,
        status: 'Approved',
        plan: cleanPlan,
        createdAt: now,
        lastLoginAt: '-',
      });
    } else {
      ctx.users[idx].status = 'Approved';
      ctx.users[idx].role = cleanRole;
      ctx.users[idx].plan = cleanPlan;
      if (cleanName) ctx.users[idx].name = cleanName;
    }

    writeJsonFile(ctx.folder, USERS_FILENAME, ctx.users);
    syncUsersToSheet(ctx.users);

    return {
      ok: true,
      users: ctx.users,
      message: 'Akun ' + cleanEmail + ' berhasil disetujui!',
    };
  });
}

function updateUserAccess(idToken, targetEmail, patch) {
  return withScriptLock(function () {
    var ctx = ensureAdminSession(idToken);
    var cleanTarget = String(targetEmail || '').trim().toLowerCase();

    if (isSuperAdminEmail(cleanTarget) && patch && (patch.status === 'Blocked' || patch.role === 'User')) {
      return { ok: false, message: 'Admin Utama di Script Properties tidak dapat diblokir atau diturunkan hak aksesnya.' };
    }

    var updated = false;
    for (var i = 0; i < ctx.users.length; i++) {
      if (String(ctx.users[i].email || '').toLowerCase() === cleanTarget) {
        if (patch && (patch.status === 'Approved' || patch.status === 'Pending' || patch.status === 'Blocked')) {
          ctx.users[i].status = patch.status;
        }
        if (patch && (patch.role === 'Admin' || patch.role === 'User')) {
          ctx.users[i].role = patch.role;
        }
        if (patch && (patch.plan === 'Trial' || patch.plan === 'Creator' || patch.plan === 'Agency')) {
          ctx.users[i].plan = patch.plan;
        }
        updated = true;
        break;
      }
    }

    if (!updated) {
      return { ok: false, message: 'Akun tidak ditemukan di daftar pengguna.' };
    }

    writeJsonFile(ctx.folder, USERS_FILENAME, ctx.users);
    syncUsersToSheet(ctx.users);

    return {
      ok: true,
      users: ctx.users,
      message: 'Status akses & paket untuk ' + cleanTarget + ' berhasil diperbarui.',
    };
  });
}

function deleteUser(idToken, targetEmail) {
  return withScriptLock(function () {
    var ctx = ensureAdminSession(idToken);
    var cleanTarget = String(targetEmail || '').trim().toLowerCase();
    if (cleanTarget === ctx.tokenUser.email) {
      return { ok: false, message: 'Anda tidak dapat menghapus akun Anda sendiri.' };
    }
    var next = ctx.users.filter(function (u) {
      return String(u.email || '').toLowerCase() !== cleanTarget;
    });
    writeJsonFile(ctx.folder, USERS_FILENAME, next);
    syncUsersToSheet(next);

    return {
      ok: true,
      users: next,
      message: 'Akun ' + cleanTarget + ' berhasil dihapus dari daftar.',
    };
  });
}

// ============================================================================
// GOOGLE DRIVE CLOUD PROJECT STORAGE + SHEET MIRROR
// ============================================================================

function listProjects(idToken) {
  var ctx = ensureApprovedSession(idToken);
  var index = readJsonFile(ctx.folder, INDEX_FILENAME, []);
  var myEmail = ctx.tokenUser.email;

  var mine = index.filter(function (item) {
    return String(item.ownerEmail || '').toLowerCase() === myEmail;
  });

  var projects = [];
  mine.slice(0, 50).forEach(function (meta) {
    var primaryName = 'proj_' + meta.id + '.birumotion.json';
    var legacyName = 'proj_' + meta.id + '.satset.json';
    var data = readJsonFile(ctx.folder, primaryName, null) || readJsonFile(ctx.folder, legacyName, null);
    if (data && Array.isArray(data.scenes)) {
      projects.push(data);
    }
  });

  return {
    ok: true,
    projects: projects,
    indexCount: mine.length,
  };
}

function getProjectDetail(idToken, projectId) {
  var ctx = ensureApprovedSession(idToken);
  var safeId = String(projectId || '').replace(/[^\w-]/g, '');
  var data =
    readJsonFile(ctx.folder, 'proj_' + safeId + '.birumotion.json', null) ||
    readJsonFile(ctx.folder, 'proj_' + safeId + '.satset.json', null);
  if (!data) {
    return { ok: false, message: 'Proyek tidak ditemukan di Google Drive.' };
  }
  if (
    data.ownerEmail &&
    String(data.ownerEmail).toLowerCase() !== ctx.tokenUser.email &&
    ctx.userRecord.role !== 'Admin'
  ) {
    return { ok: false, message: 'Anda tidak memiliki izin membuka proyek ini.' };
  }
  return { ok: true, project: data };
}

function saveProject(idToken, projectObj) {
  return withScriptLock(function () {
    var ctx = ensureApprovedSession(idToken);
    if (!projectObj || !projectObj.id) {
      return { ok: false, message: 'Data proyek tidak valid.' };
    }

    var safeId = String(projectObj.id).replace(/[^\w-]/g, '');
    var fileName = 'proj_' + safeId + '.birumotion.json';
    var legacyName = 'proj_' + safeId + '.satset.json';
    var now = getSpreadsheetTimestamp();

    projectObj.ownerEmail = ctx.tokenUser.email;
    projectObj.updatedAt = now;
    projectObj.updatedTs = Date.now();

    var driveFileId = writeJsonFile(ctx.folder, fileName, projectObj);
    // Clean up legacy filename on upgrade save if present
    var legacyFiles = ctx.folder.getFilesByName(legacyName);
    while (legacyFiles.hasNext()) {
      legacyFiles.next().setTrashed(true);
    }

    var index = readJsonFile(ctx.folder, INDEX_FILENAME, []);
    var meta = {
      id: safeId,
      ownerEmail: ctx.tokenUser.email,
      title: String(projectObj.title || 'Proyek Tanpa Judul'),
      styleId: String(projectObj.styleId || 'blueprint'),
      sceneCount: Array.isArray(projectObj.scenes) ? projectObj.scenes.length : 0,
      driveFileId: driveFileId,
      updatedAt: now,
      updatedTs: Date.now(),
    };

    var replaced = false;
    for (var i = 0; i < index.length; i++) {
      if (index[i].id === safeId) {
        index[i] = meta;
        replaced = true;
        break;
      }
    }
    if (!replaced) {
      index.unshift(meta);
    }

    writeJsonFile(ctx.folder, INDEX_FILENAME, index);
    syncProjectsIndexToSheet(index);

    return {
      ok: true,
      driveFileId: driveFileId,
      savedAt: now,
      message: 'Proyek "' + meta.title + '" tersimpan ke Google Drive & Sheets!',
    };
  });
}

function deleteProject(idToken, projectId) {
  return withScriptLock(function () {
    var ctx = ensureApprovedSession(idToken);
    var safeId = String(projectId || '').replace(/[^\w-]/g, '');
    if (!safeId) {
      return { ok: false, message: 'ID proyek tidak valid.' };
    }

    var index = readJsonFile(ctx.folder, INDEX_FILENAME, []);
    var targetMeta = null;
    for (var i = 0; i < index.length; i++) {
      if (index[i].id === safeId) {
        targetMeta = index[i];
        break;
      }
    }

    if (
      targetMeta &&
      targetMeta.ownerEmail &&
      String(targetMeta.ownerEmail).toLowerCase() !== ctx.tokenUser.email &&
      ctx.userRecord.role !== 'Admin'
    ) {
      return { ok: false, message: 'Anda tidak memiliki izin menghapus proyek milik akun lain.' };
    }

    // Trash both new & legacy matching project JSON files in the folder
    ['proj_' + safeId + '.birumotion.json', 'proj_' + safeId + '.satset.json'].forEach(function (name) {
      var files = ctx.folder.getFilesByName(name);
      while (files.hasNext()) {
        files.next().setTrashed(true);
      }
    });
    if (targetMeta && targetMeta.driveFileId) {
      try {
        DriveApp.getFileById(targetMeta.driveFileId).setTrashed(true);
      } catch (err) {
        // Already trashed or removed
      }
    }

    var next = index.filter(function (item) {
      return item.id !== safeId;
    });
    writeJsonFile(ctx.folder, INDEX_FILENAME, next);
    syncProjectsIndexToSheet(next);

    return {
      ok: true,
      message: 'Proyek berhasil dihapus dari Google Drive & Sheets.',
    };
  });
}

// ============================================================================
// SERVER-SIDE GEMINI TTS & JSON CHOREOGRAPHY PROXY (API KEY AMAN DI SCRIPT PROPERTIES)
// ============================================================================

function generateGeminiTts(idToken, scriptText, voiceId, speakingStyle) {
  ensureApprovedSession(idToken);
  var apiKey = String(PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY') || '').trim();
  if (!apiKey) {
    return { ok: false, message: 'GEMINI_API_KEY belum diisi di Script Properties Apps Script.' };
  }

  var prompt = speakingStyle
    ? speakingStyle + '\n\nBacakan naskah berikut dengan natural:\n' + scriptText
    : String(scriptText || '');

  var endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=' +
    encodeURIComponent(apiKey);

  var payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: voiceId || 'Charon',
          },
        },
      },
    },
  };

  var res = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });

  if (res.getResponseCode() !== 200) {
    return {
      ok: false,
      message: 'Gemini TTS gagal (' + res.getResponseCode() + '): ' + res.getContentText().slice(0, 200),
    };
  }

  var json = JSON.parse(res.getContentText());
  var inline = json && json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts && json.candidates[0].content.parts[0] && json.candidates[0].content.parts[0].inlineData;
  if (!inline || !inline.data) {
    return { ok: false, message: 'Gemini TTS tidak mengembalikan data audio.' };
  }

  return {
    ok: true,
    mimeType: inline.mimeType || 'audio/pcm',
    data: inline.data,
  };
}

function generateGeminiJson(idToken, promptText) {
  ensureApprovedSession(idToken);
  var apiKey = String(PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY') || '').trim();
  if (!apiKey) {
    return { ok: false, message: 'GEMINI_API_KEY belum diisi di Script Properties Apps Script.' };
  }
  if (!promptText || String(promptText).trim().length < 3) {
    return { ok: false, message: 'Prompt kosong.' };
  }

  var endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=' +
    encodeURIComponent(apiKey);

  var payload = {
    contents: [{ role: 'user', parts: [{ text: String(promptText) }] }],
    generationConfig: {
      temperature: 0.65,
      responseMimeType: 'application/json',
    },
  };

  var res = UrlFetchApp.fetch(endpoint, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });

  if (res.getResponseCode() !== 200) {
    return {
      ok: false,
      message: 'Gemini JSON gagal (' + res.getResponseCode() + '): ' + res.getContentText().slice(0, 200),
    };
  }

  var json = JSON.parse(res.getContentText());
  var text =
    json &&
    json.candidates &&
    json.candidates[0] &&
    json.candidates[0].content &&
    json.candidates[0].content.parts &&
    json.candidates[0].content.parts[0] &&
    json.candidates[0].content.parts[0].text;

  if (!text) {
    return { ok: false, message: 'Gemini tidak mengembalikan teks JSON.' };
  }
  return { ok: true, text: text };
}

// ============================================================================
// PAYMENT GATEWAY WEBHOOK (Mayar.id / Lynk.id / Xendit / Midtrans)
// ============================================================================

function paymentWebhook(webhookPayload, providedSecret) {
  return withScriptLock(function () {
    var expectedSecret = String(
      PropertiesService.getScriptProperties().getProperty('WEBHOOK_SECRET') || ''
    ).trim();
    var incomingSecret = String(providedSecret || '').trim();

    if (!expectedSecret || incomingSecret !== expectedSecret) {
      return { ok: false, message: 'WEBHOOK_SECRET tidak valid atau belum dikonfigurasi.' };
    }

    var p = webhookPayload || {};
    var nested = p.data || p.payload || {};
    var rawEmail =
      p.customer_email ||
      p.buyer_email ||
      p.email ||
      nested.customer_email ||
      nested.buyer_email ||
      nested.email ||
      (nested.customer && nested.customer.email) ||
      '';
    var email = String(rawEmail || '').trim().toLowerCase();
    if (!email || email.indexOf('@') === -1) {
      return { ok: false, message: 'Email pembeli tidak ditemukan di payload webhook.' };
    }

    var name = String(
      p.customer_name ||
        p.buyer_name ||
        nested.customer_name ||
        (nested.customer && nested.customer.name) ||
        email.split('@')[0]
    ).trim();

    var productLabel = String(
      p.product_name ||
        p.plan ||
        nested.product_name ||
        nested.productName ||
        nested.description ||
        p.external_id ||
        ''
    ).toLowerCase();
    var amount = Number(
      p.amount || nested.amount || nested.gross_amount || nested.total_amount || 0
    );

    var targetPlan =
      amount >= 150000 ||
      productLabel.indexOf('agency') !== -1 ||
      productLabel.indexOf('reseller') !== -1
        ? 'Agency'
        : 'Creator';

    var folder = getTargetDriveFolder();
    var users = loadUsers(folder);
    var now = getSpreadsheetTimestamp();
    var idx = -1;
    for (var i = 0; i < users.length; i++) {
      if (String(users[i].email || '').toLowerCase() === email) {
        idx = i;
        break;
      }
    }

    if (idx === -1) {
      users.push({
        id: 'usr_' + Utilities.getUuid().slice(0, 8),
        email: email,
        name: name,
        picture: '',
        role: 'User',
        status: 'Approved',
        plan: targetPlan,
        createdAt: now,
        lastLoginAt: '-',
      });
    } else {
      users[idx].status = 'Approved';
      users[idx].plan = targetPlan;
      if (name && (!users[idx].name || users[idx].name === email.split('@')[0])) {
        users[idx].name = name;
      }
    }

    writeJsonFile(folder, USERS_FILENAME, users);
    syncUsersToSheet(users);

    return {
      ok: true,
      email: email,
      plan: targetPlan,
      message: 'Paket ' + targetPlan + ' berhasil diaktifkan untuk ' + email,
    };
  });
}
